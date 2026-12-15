using System.Data;
using System.Text.Json;
using EcoElement.Application.Common;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace EcoElement.Infrastructure.Persistence;

public static partial class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var configuration = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var environment = scope.ServiceProvider.GetRequiredService<IHostEnvironment>();

        await db.Database.EnsureCreatedAsync();
        await EnsureOperationalSchemaAsync(db);
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "PasswordResetTokens" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_PasswordResetTokens" PRIMARY KEY AUTOINCREMENT,
                "UserId" INTEGER NOT NULL,
                "TokenHash" TEXT NOT NULL,
                "ExpiresAtUtc" TEXT NOT NULL,
                "UsedAtUtc" TEXT NULL,
                "CreatedAtUtc" TEXT NOT NULL,
                CONSTRAINT "FK_PasswordResetTokens_Users_UserId" FOREIGN KEY ("UserId") REFERENCES "Users" ("Id") ON DELETE CASCADE
            );
            CREATE UNIQUE INDEX IF NOT EXISTS "IX_PasswordResetTokens_TokenHash" ON "PasswordResetTokens" ("TokenHash");
            CREATE INDEX IF NOT EXISTS "IX_PasswordResetTokens_UserId_ExpiresAtUtc" ON "PasswordResetTokens" ("UserId", "ExpiresAtUtc");
            """);
        await EnsureEmailSchemaAsync(db);
        await EnsureBlogArticlesTableAsync(db);
        // Imported reviews reference products, so the initial catalog must exist first.
        await SeedInitialCatalogAsync(db);
        await SeedCatalogUpdatesAsync(db);
        await SeedBlogArticlesAsync(db);
        await SeedDoctorResourcesAsync(db);
        await SeedImportedReviewsAsync(db);
        await SeedImportedReviewPhotosAsync(db);
        await SeedImportedReviewGroupsAsync(db);
        await SeedImportedDoctorMaterialsAsync(db);
        await SeedInformationSourcesAsync(db);
        await SeedSiteTextsAsync(db);

        // Seed admin user. Password must be configured (Admin:Password) outside Development —
        // never fall back to a weak default that would create a trivially-guessable admin.
        if (!await db.Users.AnyAsync())
        {
            var adminEmail = configuration["Admin:Email"] ?? "admin@ecoelement.ru";
            var adminPassword = configuration["Admin:Password"];
            if (string.IsNullOrWhiteSpace(adminPassword))
            {
                if (!environment.IsDevelopment())
                    throw new InvalidOperationException(
                        "Admin:Password is not configured — refusing to seed a default-password admin outside Development.");
                adminPassword = "admin123";
            }
            db.Users.Add(new User
            {
                Email = adminEmail,
                PasswordHash = PasswordHasher.Hash(adminPassword),
                FirstName = "Администратор",
                Role = UserRole.Admin,
            });
            await db.SaveChangesAsync();
        }

    }

    private static async Task SeedInitialCatalogAsync(AppDbContext db)
    {
        if (await db.Products.AnyAsync())
            return;

        db.Products.AddRange(
            new Product
            {
                Name = "Энтеросорбент-регенерант, 600 мл",
                Slug = "sorbent-600",
                ShortDescription = "Большая упаковка натурального энтеросорбента на основе хитозана. Выводит токсины и поддерживает регенерацию органов ЖКТ.",
                Description = "Энтеросорбент-регенерант в большой упаковке 600 мл — оптимальный объём для длительных курсов детоксикации, снижения веса или поддержки при хронической интоксикации. Натуральные амино-сахара низкой и высокой молекулярной массы обволакивают слизистую желудка, нормализуют кислотность и связывают вредные вещества по всему ЖКТ. При ферментативном распаде образуется глюкозамин — строительный материал для восстановления тканей и органов. Безопасен для беременных и детей с 1 года.",
                Category = ProductCategory.Health,
                ActionDescription = "Хитозан и амино-сахары обволакивают слизистую желудочно-кишечного тракта, связывают и выводят экзо- и эндотоксины, соли тяжёлых металлов и продукты метаболизма, не нарушая полезную микрофлору. При ферментативном распаде образуется глюкозамин — строительный материал для восстановления тканей.",
                Indications = "• острая и хроническая интоксикация;\n• острая кишечная инфекция;\n• пищевая и лекарственная аллергия;\n• заболевания печени и почек;\n• профилактика при неблагоприятной экологии.",
                Ingredients = "Питьевая вода, хитозан (гликозаминогликаны), карбонат кальция, карбонат магния, пектин, бета-глюкан, растительные пищевые волокна, фруктовые органические кислоты",
                UsageInstructions = "Концентрат разводят в тёплой воде. Для детокса и иммунитета — 15–20 мл дважды в день курсом 30 дней. При хронической интоксикации — 20 мл 3 раза в день 2 месяца и более.",
                ImageUrls = new List<string> { "/products/sorbent-600.jpg" },
                Price = 3900,
                SortOrder = 1,
            },
            new Product
            {
                Name = "Энтеросорбент-регенерант, 300 мл",
                Slug = "sorbent-300",
                ShortDescription = "Малая упаковка натурального энтеросорбента на основе хитозана. Удобный формат для пробного курса или поездок.",
                Description = "Энтеросорбент-регенерант в упаковке 300 мл — компактный формат для знакомства с продуктом, профилактических курсов или ситуативного применения при отравлениях, аллергии и алкогольной интоксикации. Хитозан и натуральные пищевые волокна связывают токсины по всему пищеварительному тракту, а после ферментативного распада образуют глюкозамин для регенерации тканей. Безопасен для беременных и детей с 1 года.",
                Category = ProductCategory.Health,
                Ingredients = "Питьевая вода, хитозан (гликозаминогликаны), карбонат кальция, карбонат магния, пектин, бета-глюкан, растительные пищевые волокна",
                UsageInstructions = "Концентрат разводят в тёплой воде. При острых отравлениях — концентрированные дозы 3 дня. При ОРВИ — 20 мл каждые 2–2,5 часа в первые сутки. Профилактика — 15–20 мл 2 раза в день.",
                ImageUrls = new List<string> { "/products/sorbent-300.jpg" },
                Price = 1950,
                SortOrder = 2,
            },
            new Product
            {
                Name = "Гель-бальзам для мышц и суставов",
                Slug = "gel-balzam",
                ShortDescription = "Гель-бальзам с глюкозамином, хондроитином и гиалуроновой кислотой. Снимает боль, воспаление и восстанавливает суставы.",
                Description = "Гель-бальзам предназначен для лечения и профилактики проблем с мышцами, суставами и связками. Снимает воспаление, боль и отёк, способствует восстановлению хрящевой ткани. Помогает при болях в спине, коленных суставах, растяжениях и хронических нагрузках. Формула из 13 активных компонентов включает глюкозамин, хондроитин, гиалуроновую кислоту, экстракты сабельника и коры белой ивы, коллоидное серебро и золото.",
                Category = ProductCategory.Health,
                Ingredients = "Глюкозамина гидрохлорид, гидролизат гиалуроновой кислоты, коллоидное серебро, хондроитин сульфат, витамины B5 и E, янтарная кислота, экстракт сабельника, экстракт коры белой ивы, мелитин, коллоидное золото",
                UsageInstructions = "Наносить на кожу в области боли и растирать массажными движениями до полного впитывания. Двойное нанесение 3–4 раза в день.",
                ImageUrls = new List<string> { "/products/gel-balzam.jpg" },
                Price = 1025,
                SortOrder = 3,
            },
            new Product
            {
                Name = "Ангирин — спрей гигиенический",
                Slug = "angirin",
                ShortDescription = "Гигиенический спрей для носа и полости рта на основе хитозана и коллоидного серебра. Восстанавливает защитный слой слизистой и повышает иммунитет.",
                Description = "Ангирин — спрей для увлажнения и защиты слизистых оболочек верхних дыхательных путей и ротовой полости. Биополимер низкомолекулярного хитозана схож с природным муцином и формирует естественный защитный барьер против вирусов и бактерий. Коллоидное серебро усиливает противовоспалительное действие. Помогает при заложенности носа, аллергическом рините, першении и боли в горле.",
                Category = ProductCategory.Health,
                Ingredients = "Вода деионизированная, биополимер низкомолекулярного хитозана, коллоидное серебро",
                UsageInstructions = "Профилактика: 1 впрыскивание в каждый носовой ход и 2 впрыскивания в полость рта 2–3 раза в день. При симптомах: 2 впрыскивания в каждый носовой ход и 2 в полость рта 3–4 раза в день. Для детей с 14 лет и взрослых.",
                ImageUrls = new List<string> { "/products/angirin.jpg" },
                Price = 600,
                SortOrder = 4,
            },
            new Product
            {
                Name = "Сублимированный экстракт ЧАГА + ХИТОЗАН",
                Slug = "chaga",
                ShortDescription = "Сублимированный экстракт берёзовой чаги, усиленный низкомолекулярным хитозаном. Природный антиоксидант и иммуномодулятор.",
                Description = "Уникальный продукт, объединяющий сублимированный экстракт берёзовой чаги с низкомолекулярным хитозаном для многократного усиления биологической активности. Технология низкотемпературной сублимации в глубоком вакууме сохраняет все биологически активные вещества чаги в максимальной концентрации — более 30% меланина, бетулин, полифенолы, бета-глюканы и аминокислоты. Поддерживает иммунитет, обладает выраженным антиоксидантным и противоопухолевым действием.",
                Category = ProductCategory.Health,
                Ingredients = "Сублимированный экстракт чаги, низкомолекулярный хитозан; микроэлементы (Mn, K, Zn, Fe, Co, Na, Cu, Mg, Ca, Si); витамины D, C, группы B; полифенолы; аминокислоты; бета-глюканы; бетулин; меланин (более 30%)",
                UsageInstructions = "Одну чайную ложку (0,25 г) растворить в 100–200 мл тёплой воды (не выше 50 °C). Принимать дважды в день за 30 минут до еды или через 1,5 часа после. Курс 1–2 месяца с перерывами 10–15 дней.",
                ImageUrls = new List<string> { "/products/chaga.jpg" },
                Price = 3690,
                SortOrder = 5,
            },
            new Product
            {
                Name = "Пастила Классика",
                Slug = "pastila-klassika",
                ShortDescription = "Классическая веганская яблочная пастила с Кордицепсом и хитозаном. Натуральный вкус яблока без добавок.",
                Description = "Классический вариант хрустящей пастилы — чистый яблочный вкус без дополнительных фруктовых нот. На упаковку 100 г уходит более 500 г отборных яблок. Кордицепс и низкомолекулярный хитозан обеспечивают иммуномодулирующее, антиоксидантное и пребиотическое действие. Без сахара, консервантов, ароматизаторов и ГМО. Подходит веганам.",
                Category = ProductCategory.Health,
                Ingredients = "Яблоки, клюквенный сок, экстракт солодки, гриб Кордицепс, низкомолекулярный полимер хитозана",
                UsageInstructions = "Для профилактики — до ½ пачки в день. Для лечебного эффекта — 1 пачка в день во время активного заболевания.",
                ImageUrls = new List<string> { "/products/pastila-klassika.jpg" },
                Price = 599,
                SortOrder = 6,
            },
            new Product
            {
                Name = "Пастила Малина",
                Slug = "pastila-malina",
                ShortDescription = "Веганская яблочно-малиновая пастила с Кордицепсом и хитозаном. Без сахара, консервантов и красителей.",
                Description = "Хрустящая пастила со вкусом малины — натуральный иммуномодулятор и антиоксидант, особенно полезный при боли в горле и температуре. На одну упаковку идёт более 500 г отборных яблок и натуральный малиновый сок. Тонкие пластинки тают во рту. Кордицепс и хитозан усиливают противовирусное и противовоспалительное действие.",
                Category = ProductCategory.Health,
                Ingredients = "Яблоки, малиновый сок, клюквенный сок, экстракт солодки, гриб Кордицепс, низкомолекулярный полимер хитозана",
                UsageInstructions = "Для профилактики — до ½ пачки в день. Для лечебного эффекта — 1 пачка в день. При боли в горле и температуре особенно эффективна.",
                ImageUrls = new List<string> { "/products/pastila-malina.jpg" },
                Price = 599,
                SortOrder = 7,
            },
            new Product
            {
                Name = "Пастила Имбирь",
                Slug = "pastila-imbir",
                ShortDescription = "Веганская яблочная пастила с имбирём, Кордицепсом и хитозаном. Согревающий вкус для иммунитета в холодный сезон.",
                Description = "Хрустящая пастила со вкусом имбиря — мощная природная поддержка иммунитета в сезон простуд. Имбирь оказывает согревающее действие, а сочетание Кордицепса и хитозана усиливает противовирусные и антибактериальные свойства. На одну упаковку идёт более 500 г отборных яблок. Без сахара, консервантов, ароматизаторов и ГМО.",
                Category = ProductCategory.Health,
                Ingredients = "Яблоки, имбирь, клюквенный сок, экстракт солодки, гриб Кордицепс, низкомолекулярный полимер хитозана",
                UsageInstructions = "Для профилактики — до ½ пачки в день. Для лечебного эффекта — 1 пачка в день. При простуде рекомендован комбинированный приём ½ пачки имбиря и ½ пачки малины.",
                ImageUrls = new List<string> { "/products/pastila-imbir.jpg" },
                Price = 599,
                SortOrder = 8,
            },
            new Product
            {
                Name = "Пастила Клубника",
                Slug = "pastila-klubnika",
                ShortDescription = "Веганская яблочно-клубничная пастила с Кордицепсом и хитозаном. Любимый вкус детей и взрослых.",
                Description = "Хрустящая пастила со вкусом клубники — самый сладкий и ароматный вариант линейки. Подходит детям и тем, кто хочет полезный десерт без сахара. На упаковку 100 г уходит более 500 г отборных яблок. Сочетание Кордицепса и низкомолекулярного хитозана работает как природный иммуномодулятор и антиоксидант.",
                Category = ProductCategory.Health,
                Ingredients = "Яблоки, клубничный сок, клюквенный сок, экстракт солодки, гриб Кордицепс, низкомолекулярный полимер хитозана",
                UsageInstructions = "Для профилактики — до ½ пачки в день. Для лечебного эффекта — 1 пачка в день во время активного заболевания.",
                ImageUrls = new List<string> { "/products/pastila-klubnika.jpg" },
                Price = 599,
                SortOrder = 9,
            },
            new Product
            {
                Name = "Пастила Смородина",
                Slug = "pastila-smorodina",
                ShortDescription = "Веганская яблочно-смородиновая пастила с Кордицепсом и хитозаном. Высокое содержание витамина C.",
                Description = "Хрустящая пастила со вкусом чёрной смородины — кисло-сладкий вариант с высоким содержанием витамина C. Смородина усиливает антиоксидантное действие Кордицепса и хитозана, повышая защитные силы организма. На упаковку 100 г уходит более 500 г отборных яблок. Идеально подходит для поддержки иммунитета в межсезонье.",
                Category = ProductCategory.Health,
                Ingredients = "Яблоки, сок чёрной смородины, клюквенный сок, экстракт солодки, гриб Кордицепс, низкомолекулярный полимер хитозана",
                UsageInstructions = "Для профилактики — до ½ пачки в день. Для лечебного эффекта — 1 пачка в день во время активного заболевания.",
                ImageUrls = new List<string> { "/products/pastila-smorodina.jpg" },
                Price = 599,
                SortOrder = 10,
            },
            new Product
            {
                Name = "Пастила Мята",
                Slug = "pastila-myata",
                ShortDescription = "Веганская яблочно-мятная пастила с Кордицепсом и хитозаном. Освежает дыхание и поддерживает пищеварение.",
                Description = "Хрустящая пастила со вкусом мяты — освежающий вариант с лёгким холодком. Мята способствует пищеварению и освежает дыхание, а Кордицепс с низкомолекулярным хитозаном работают как природный иммуномодулятор и антиоксидант. На упаковку 100 г уходит более 500 г отборных яблок.",
                Category = ProductCategory.Health,
                Ingredients = "Яблоки, мята, клюквенный сок, экстракт солодки, гриб Кордицепс, низкомолекулярный полимер хитозана",
                UsageInstructions = "Для профилактики — до ½ пачки в день. Для лечебного эффекта — 1 пачка в день во время активного заболевания.",
                ImageUrls = new List<string> { "/products/pastila-myata.jpg" },
                Price = 599,
                SortOrder = 11,
            },
            new Product
            {
                Name = "Пастила Лемонграсс",
                Slug = "pastila-lemongrass",
                ShortDescription = "Веганская яблочная пастила с лемонграссом, Кордицепсом и хитозаном. Свежий цитрусово-травяной вкус.",
                Description = "Хрустящая пастила со вкусом лемонграсса — освежающий травяной вариант с лёгкими цитрусовыми нотами. Лемонграсс обладает тонизирующим и антибактериальным действием, а Кордицепс и низкомолекулярный хитозан усиливают иммуномодулирующий эффект. На упаковку 100 г уходит более 500 г отборных яблок.",
                Category = ProductCategory.Health,
                Ingredients = "Яблоки, лемонграсс, клюквенный сок, экстракт солодки, гриб Кордицепс, низкомолекулярный полимер хитозана",
                UsageInstructions = "Для профилактики — до ½ пачки в день. Для лечебного эффекта — 1 пачка в день во время активного заболевания.",
                ImageUrls = new List<string> { "/products/pastila-lemongrass.jpg" },
                Price = 599,
                SortOrder = 12,
            },
            new Product
            {
                Name = "ЭКО-ЭЛЕМЕНТ DAY — дневной крем-гель",
                Slug = "krem-dnevnoy",
                ShortDescription = "Дневной крем-гель с лифтинг-эффектом и трансдермальной доставкой швейцарских anti-age активов. Подходит любому типу кожи.",
                Description = "Дневной гель ЭКО-ЭЛЕМЕНТ DAY уменьшает видимые признаки старения, повышает упругость и эластичность кожи, выравнивает цвет лица и замедляет образование морщин. Защищает кожу от избыточной потери влаги в течение дня и оказывает выраженное антиоксидантное действие. Формула с гиалуроновой кислотой высокой и низкой молекулярной массы, NeoDermyl и NovHyal обеспечивает глубокое восстановление.",
                Category = ProductCategory.Beauty,
                Ingredients = "Дистиллированная вода, хитозан, гиалуроновая кислота высоко- и низкомолекулярная, NeoDermyl, NovHyal, N-ацетил-глюкозамин-6-фосфат, экстракты моркови и петрушки, ксантановая камедь, коллоидное серебро",
                UsageInstructions = "Нанести небольшое количество на чистую увлажнённую кожу лица и шеи по массажным линиям утром. После впитывания при необходимости увлажнить термальной водой.",
                ImageUrls = new List<string> { "/products/krem-dnevnoy.jpg" },
                Price = 4620,
                SortOrder = 13,
            },
            new Product
            {
                Name = "ЭКО-ЭЛЕМЕНТ NIGHT — ночной крем-гель",
                Slug = "krem-nochnoy",
                ShortDescription = "Ночной крем-гель для интенсивного восстановления кожи лица и шеи. Борется с морщинами, потерей упругости и неровным тоном.",
                Description = "Ночной крем-гель Эко-Элемент NIGHT работает во время сна, когда регенерация кожи максимальна. Эффективно борется с морщинами, потерей коллагена и эластина, неровным цветом лица и расширенными порами. Хитозан низкомолекулярный, лецитиновый гелеобразователь, биофлавоноиды черники, гвоздики и чабреца обеспечивают глубокое питание и антиоксидантную защиту.",
                Category = ProductCategory.Beauty,
                Ingredients = "Хитозан низкомолекулярный, лецитиновый гелеобразователь, биофлавоноиды черники, гвоздики и чабреца, масло виноградных косточек, ликопин, бета-глюкан, янтарная кислота, коллоидное серебро",
                UsageInstructions = "Наносить вечером на предварительно очищенную кожу лица и шеи. Допустимо нанесение на подвижное и нижнее веко до зоны роста ресниц.",
                ImageUrls = new List<string> { "/products/krem-nochnoy.jpg" },
                Price = 4050,
                SortOrder = 14,
            }
        );

        await db.SaveChangesAsync();

        db.Reviews.AddRange(
            new Review { AuthorName = "Елена М.", Text = "Использую энтеросорбент уже полгода. Заметила значительное улучшение пищеварения и общего самочувствия.", Rating = 5, ProductId = 1, IsApproved = true, CreatedAt = new DateTime(2026, 2, 15, 0, 0, 0, DateTimeKind.Utc) },
            new Review { AuthorName = "Андрей К.", Text = "Гель-бальзам помог при болях в суставах после тренировок. Эффект чувствуется уже через 15 минут.", Rating = 5, ProductId = 3, IsApproved = true, CreatedAt = new DateTime(2026, 1, 28, 0, 0, 0, DateTimeKind.Utc) },
            new Review { AuthorName = "Ирина В.", Text = "Дневной крем — это невероятно! Кожа стала заметно более увлажнённой и упругой уже через 2 недели.", Rating = 5, ProductId = 13, IsApproved = true, CreatedAt = new DateTime(2026, 1, 10, 0, 0, 0, DateTimeKind.Utc) },
            new Review { AuthorName = "Мария П.", Text = "Пастила малиновая — вкуснотища! Дети едят как конфетки, а пользы вагон.", Rating = 5, ProductId = 7, IsApproved = true, CreatedAt = new DateTime(2026, 3, 5, 0, 0, 0, DateTimeKind.Utc) },
            new Review { AuthorName = "Сергей Л.", Text = "Ангирин помог при заложенности носа во время простуды. Натуральный состав — большой плюс.", Rating = 4, ProductId = 4, IsApproved = true, CreatedAt = new DateTime(2026, 3, 12, 0, 0, 0, DateTimeKind.Utc) }
        );

        db.Certificates.AddRange(
            new Certificate { Title = "Сертификат соответствия ТР ТС", ImageUrl = "/images/cert-1.jpg" },
            new Certificate { Title = "Заключение СО РАН", ImageUrl = "/images/cert-2.jpg" }
        );

        await db.SaveChangesAsync();
    }

    private static async Task EnsureOperationalSchemaAsync(AppDbContext db)
    {
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "Users" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_Users" PRIMARY KEY AUTOINCREMENT,
                "Email" TEXT NOT NULL,
                "PasswordHash" TEXT NOT NULL,
                "FirstName" TEXT NOT NULL,
                "LastName" TEXT NULL,
                "Phone" TEXT NULL,
                "Role" INTEGER NOT NULL DEFAULT 0,
                "RefreshToken" TEXT NULL,
                "RefreshTokenExpiresAt" TEXT NULL,
                "CreatedAt" TEXT NOT NULL,
                "BonusBalance" decimal(10,2) NOT NULL DEFAULT 0
            );
            """);
        await db.Database.ExecuteSqlRawAsync("""CREATE UNIQUE INDEX IF NOT EXISTS "IX_Users_Email" ON "Users" ("Email");""");

        await EnsureColumnAsync(db, "Users", "LastName", "TEXT NULL");
        await EnsureColumnAsync(db, "Users", "Phone", "TEXT NULL");
        await EnsureColumnAsync(db, "Users", "Role", "INTEGER NOT NULL DEFAULT 0");
        await EnsureColumnAsync(db, "Users", "RefreshToken", "TEXT NULL");
        await EnsureColumnAsync(db, "Users", "RefreshTokenExpiresAt", "TEXT NULL");
        await EnsureColumnAsync(db, "Users", "CreatedAt", "TEXT NOT NULL DEFAULT '2026-01-01T00:00:00Z'");
        await EnsureColumnAsync(db, "Users", "BonusBalance", "decimal(10,2) NOT NULL DEFAULT 0");

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "Reviews" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_Reviews" PRIMARY KEY AUTOINCREMENT,
                "AuthorName" TEXT NOT NULL,
                "Text" TEXT NOT NULL,
                "Rating" INTEGER NOT NULL,
                "ProductId" INTEGER NULL,
                "UserId" INTEGER NULL,
                "IsApproved" INTEGER NOT NULL DEFAULT 1,
                "CreatedAt" TEXT NOT NULL,
                "VideoUrl" TEXT NULL,
                "ImageUrls" TEXT NULL
            );
            """);
        await EnsureColumnAsync(db, "Reviews", "UserId", "INTEGER NULL");
        await EnsureColumnAsync(db, "Reviews", "VideoUrl", "TEXT NULL");
        await EnsureColumnAsync(db, "Reviews", "ImageUrls", "TEXT NULL");
        await EnsureColumnAsync(db, "Reviews", "ProductGroupKeys", "TEXT NOT NULL DEFAULT '[]'");
        await EnsureColumnAsync(db, "Reviews", "IsApproved", "INTEGER NOT NULL DEFAULT 1");
        await EnsureColumnAsync(db, "Reviews", "CreatedAt", "TEXT NOT NULL DEFAULT '2026-01-01T00:00:00Z'");

        // Products is EF EnsureCreated-managed; add v2 detail columns for existing DBs.
        await EnsureColumnAsync(db, "Products", "ActionDescription", "TEXT NULL");
        await EnsureColumnAsync(db, "Products", "Indications", "TEXT NULL");
        await EnsureColumnAsync(db, "Products", "ActionTitle", "TEXT NULL");
        await EnsureColumnAsync(db, "Products", "IndicationsTitle", "TEXT NULL");
        await EnsureColumnAsync(db, "Products", "IngredientsTitle", "TEXT NULL");
        await EnsureColumnAsync(db, "Products", "UsageTitle", "TEXT NULL");
        await EnsureColumnAsync(db, "Products", "DiscountPrice", "decimal(10,2) NULL");
        await EnsureColumnAsync(db, "Products", "PackagePrice", "decimal(10,2) NULL");
        await EnsureColumnAsync(db, "Products", "CertificateImageUrl", "TEXT NULL");

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "SiteTexts" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_SiteTexts" PRIMARY KEY AUTOINCREMENT,
                "Key" TEXT NOT NULL,
                "Value" TEXT NOT NULL,
                "Description" TEXT NULL,
                "UpdatedAt" TEXT NOT NULL
            );
            """);
        await db.Database.ExecuteSqlRawAsync("""CREATE UNIQUE INDEX IF NOT EXISTS "IX_SiteTexts_Key" ON "SiteTexts" ("Key");""");

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "Orders" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_Orders" PRIMARY KEY AUTOINCREMENT,
                "UserId" INTEGER NULL,
                "Status" INTEGER NOT NULL DEFAULT 0,
                "TotalAmount" decimal(10,2) NOT NULL DEFAULT 0,
                "DeliveryCost" decimal(10,2) NOT NULL DEFAULT 0,
                "ShippingAddress" TEXT NULL,
                "Phone" TEXT NULL,
                "Comment" TEXT NULL,
                "GuestName" TEXT NULL,
                "GuestEmail" TEXT NULL,
                "BonusUsed" decimal(10,2) NOT NULL DEFAULT 0,
                "BonusEarned" decimal(10,2) NOT NULL DEFAULT 0,
                "AgreePersonalData" INTEGER NOT NULL DEFAULT 0,
                "AgreeOffer" INTEGER NOT NULL DEFAULT 0,
                "ConsentGivenAt" TEXT NULL,
                "CreatedAt" TEXT NOT NULL,
                "UpdatedAt" TEXT NULL
            );
            """);
        await EnsureColumnAsync(db, "Orders", "GuestName", "TEXT NULL");
        await EnsureColumnAsync(db, "Orders", "GuestEmail", "TEXT NULL");
        await EnsureColumnAsync(db, "Orders", "BonusUsed", "decimal(10,2) NOT NULL DEFAULT 0");
        await EnsureColumnAsync(db, "Orders", "BonusEarned", "decimal(10,2) NOT NULL DEFAULT 0");
        await EnsureColumnAsync(db, "Orders", "DeliveryCost", "decimal(10,2) NOT NULL DEFAULT 0");
        await EnsureColumnAsync(db, "Orders", "PackagingCost", "decimal(10,2) NOT NULL DEFAULT 0");
        await EnsureColumnAsync(db, "Orders", "AgreePersonalData", "INTEGER NOT NULL DEFAULT 0");
        await EnsureColumnAsync(db, "Orders", "AgreeOffer", "INTEGER NOT NULL DEFAULT 0");
        await EnsureColumnAsync(db, "Orders", "ConsentGivenAt", "TEXT NULL");
        await EnsureColumnAsync(db, "Orders", "UpdatedAt", "TEXT NULL");
        // 0 = ManagerConfirmation (legacy flow), 1 = Online (YooKassa).
        await EnsureColumnAsync(db, "Orders", "PaymentMethod", "INTEGER NOT NULL DEFAULT 0");
        await EnsureColumnAsync(db, "Orders", "PaymentAccessTokenHash", "TEXT NULL");
        await EnsureColumnAsync(db, "Orders", "InformationSource", "TEXT NULL");
        await EnsureColumnAsync(db, "Orders", "PromoCode", "TEXT NULL");
        await EnsureColumnAsync(db, "Orders", "DiscountAmount", "decimal(10,2) NOT NULL DEFAULT 0");

        // Existing orders deliberately have no delivery row: only checkouts with a
        // verified CDEK selection can enter automatic shipment submission.
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "OrderDeliveries" (
                "OrderId" INTEGER NOT NULL CONSTRAINT "PK_OrderDeliveries" PRIMARY KEY,
                "TariffCode" INTEGER NOT NULL,
                "DeliveryMode" INTEGER NOT NULL,
                "CityCode" INTEGER NOT NULL,
                "PointCode" TEXT NULL,
                "RecipientName" TEXT NULL,
                "Address" TEXT NOT NULL,
                "ShipmentPoint" TEXT NOT NULL,
                "WeightGrams" INTEGER NOT NULL,
                "LengthCm" INTEGER NOT NULL,
                "WidthCm" INTEGER NOT NULL,
                "HeightCm" INTEGER NOT NULL,
                "Cost" decimal(10,2) NOT NULL,
                "Status" TEXT NOT NULL,
                "RequestJson" TEXT NULL,
                "Uuid" TEXT NULL,
                "TrackingNumber" TEXT NULL,
                "LastError" TEXT NULL,
                "Attempts" INTEGER NOT NULL DEFAULT 0,
                "NextAttemptAt" TEXT NULL,
                "LeaseUntil" TEXT NULL,
                "UpdatedAt" TEXT NOT NULL,
                CONSTRAINT "FK_OrderDeliveries_Orders_OrderId" FOREIGN KEY ("OrderId")
                    REFERENCES "Orders" ("Id") ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS "IX_OrderDeliveries_Status_NextAttemptAt"
                ON "OrderDeliveries" ("Status", "NextAttemptAt");
            """);
        await EnsureColumnAsync(db, "OrderDeliveries", "RecipientName", "TEXT NULL");
        await EnsureColumnAsync(db, "OrderDeliveries", "Provider", "TEXT NOT NULL DEFAULT 'cdek'");

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "OrderItems" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_OrderItems" PRIMARY KEY AUTOINCREMENT,
                "OrderId" INTEGER NOT NULL,
                "ProductId" INTEGER NOT NULL,
                "Quantity" INTEGER NOT NULL,
                "UnitPrice" decimal(10,2) NOT NULL
            );
            """);

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "BonusTransactions" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_BonusTransactions" PRIMARY KEY AUTOINCREMENT,
                "UserId" INTEGER NOT NULL,
                "Amount" decimal(10,2) NOT NULL,
                "Type" INTEGER NOT NULL,
                "OrderId" INTEGER NULL,
                "Description" TEXT NULL,
                "CreatedAt" TEXT NOT NULL
            );
            """);

        // Online payments (YooKassa). One row per gateway payment; an order may gain a
        // replacement row when a previous payment was abandoned and canceled.
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "Payments" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_Payments" PRIMARY KEY AUTOINCREMENT,
                "OrderId" INTEGER NOT NULL,
                "GatewayPaymentId" TEXT NOT NULL,
                "Status" INTEGER NOT NULL DEFAULT 0,
                "Amount" decimal(10,2) NOT NULL DEFAULT 0,
                "ConfirmationUrl" TEXT NULL,
                "PaidAt" TEXT NULL,
                "CreatedAt" TEXT NOT NULL,
                "UpdatedAt" TEXT NULL,
                CONSTRAINT "FK_Payments_Orders_OrderId" FOREIGN KEY ("OrderId")
                    REFERENCES "Orders" ("Id") ON DELETE CASCADE
            );
            """);
        await db.Database.ExecuteSqlRawAsync("""CREATE UNIQUE INDEX IF NOT EXISTS "IX_Payments_GatewayPaymentId" ON "Payments" ("GatewayPaymentId");""");
        await db.Database.ExecuteSqlRawAsync("""CREATE INDEX IF NOT EXISTS "IX_Payments_OrderId" ON "Payments" ("OrderId");""");
        await EnsureColumnAsync(db, "Payments", "IdempotenceKey", "TEXT NULL");
        await EnsureColumnAsync(db, "Payments", "RequestJson", "TEXT NULL");
        await db.Database.ExecuteSqlRawAsync("""CREATE UNIQUE INDEX IF NOT EXISTS "IX_Payments_IdempotenceKey" ON "Payments" ("IdempotenceKey");""");

        // Indexes on FK / hot-filter columns — the EF model auto-creates these, but the
        // raw-SQL path (used for DBs bootstrapped before a table joined the model) omits
        // them, leaving GetByUserId / GetApproved / category filters as full scans.
        // "Подходит каждому": which products each audience card links to. Seeded
        // empty on purpose — the admin fills it, and a card with no products
        // renders exactly as before.
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "AudienceProducts" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_AudienceProducts" PRIMARY KEY AUTOINCREMENT,
                "AudienceKey" TEXT NOT NULL,
                "ProductId" INTEGER NOT NULL,
                "SortOrder" INTEGER NOT NULL DEFAULT 0,
                CONSTRAINT "FK_AudienceProducts_Products_ProductId" FOREIGN KEY ("ProductId")
                    REFERENCES "Products" ("Id") ON DELETE CASCADE
            );
            """);
        await db.Database.ExecuteSqlRawAsync("""CREATE UNIQUE INDEX IF NOT EXISTS "IX_AudienceProducts_AudienceKey_ProductId" ON "AudienceProducts" ("AudienceKey", "ProductId");""");

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "InformationSources" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_InformationSources" PRIMARY KEY AUTOINCREMENT,
                "Name" TEXT NOT NULL,
                "SortOrder" INTEGER NOT NULL DEFAULT 0,
                "IsActive" INTEGER NOT NULL DEFAULT 1
            );
            """);
        await db.Database.ExecuteSqlRawAsync("""CREATE UNIQUE INDEX IF NOT EXISTS "IX_InformationSources_Name" ON "InformationSources" ("Name");""");

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "PromoCodes" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_PromoCodes" PRIMARY KEY AUTOINCREMENT,
                "Code" TEXT NOT NULL,
                "Description" TEXT NULL,
                "DiscountPercent" decimal(5,2) NULL,
                "DiscountAmount" decimal(10,2) NULL,
                "MinimumOrderAmount" decimal(10,2) NOT NULL DEFAULT 0,
                "StartsAt" TEXT NULL,
                "EndsAt" TEXT NULL,
                "IsActive" INTEGER NOT NULL DEFAULT 1,
                "AppliesToPromotionalProducts" INTEGER NOT NULL DEFAULT 0,
                "UsageLimit" INTEGER NULL,
                "UsedCount" INTEGER NOT NULL DEFAULT 0
            );
            """);
        await db.Database.ExecuteSqlRawAsync("""CREATE UNIQUE INDEX IF NOT EXISTS "IX_PromoCodes_Code" ON "PromoCodes" ("Code");""");
        await EnsureColumnAsync(db, "PromoCodes", "AppliesToPromotionalProducts", "INTEGER NOT NULL DEFAULT 0");

        // Markers for one-shot data imports: an import that already ran must not
        // run again, or content the admin deleted would come back on every boot.
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "ImportMarkers" (
                "Key" TEXT NOT NULL CONSTRAINT "PK_ImportMarkers" PRIMARY KEY,
                "AppliedAt" TEXT NOT NULL
            );
            """);

        await db.Database.ExecuteSqlRawAsync("""CREATE INDEX IF NOT EXISTS "IX_Products_Category" ON "Products" ("Category");""");
        await db.Database.ExecuteSqlRawAsync("""CREATE INDEX IF NOT EXISTS "IX_Reviews_ProductId_IsApproved" ON "Reviews" ("ProductId", "IsApproved");""");
        await db.Database.ExecuteSqlRawAsync("""CREATE INDEX IF NOT EXISTS "IX_Orders_UserId" ON "Orders" ("UserId");""");
        await db.Database.ExecuteSqlRawAsync("""CREATE INDEX IF NOT EXISTS "IX_Orders_Status" ON "Orders" ("Status");""");
        await db.Database.ExecuteSqlRawAsync("""CREATE INDEX IF NOT EXISTS "IX_OrderItems_OrderId" ON "OrderItems" ("OrderId");""");
        await db.Database.ExecuteSqlRawAsync("""CREATE INDEX IF NOT EXISTS "IX_BonusTransactions_UserId" ON "BonusTransactions" ("UserId");""");
    }

    private static async Task EnsureColumnAsync(AppDbContext db, string table, string column, string definition)
    {
        if (await ColumnExistsAsync(db, table, column))
            return;

        var sql = "ALTER TABLE \"" + table + "\" ADD COLUMN \"" + column + "\" " + definition + ";";
        await db.Database.ExecuteSqlRawAsync(sql);
    }

    private static async Task<bool> ColumnExistsAsync(AppDbContext db, string table, string column)
    {
        var connection = db.Database.GetDbConnection();
        var shouldClose = connection.State == ConnectionState.Closed;

        if (shouldClose)
            await connection.OpenAsync();

        try
        {
            await using var command = connection.CreateCommand();
            command.CommandText = $"""PRAGMA table_info("{table}");""";

            await using var reader = await command.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                if (string.Equals(reader.GetString(1), column, StringComparison.OrdinalIgnoreCase))
                    return true;
            }

            return false;
        }
        finally
        {
            if (shouldClose)
                await connection.CloseAsync();
        }
    }

    private static async Task EnsureBlogArticlesTableAsync(AppDbContext db)
    {
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "BlogArticles" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_BlogArticles" PRIMARY KEY AUTOINCREMENT,
                "Title" TEXT NOT NULL,
                "Slug" TEXT NOT NULL,
                "Excerpt" TEXT NOT NULL,
                "ContentHtml" TEXT NULL,
                "CoverImageUrl" TEXT NULL,
                "Category" INTEGER NOT NULL,
                "Subcategory" TEXT NULL,
                "VideoUrl" TEXT NULL,
                "Tags" TEXT NOT NULL,
                "SourceUrl" TEXT NULL,
                "SourceName" TEXT NULL,
                "IsPublished" INTEGER NOT NULL,
                "PublishedAt" TEXT NULL,
                "CreatedAt" TEXT NOT NULL,
                "UpdatedAt" TEXT NULL
            );
            """);

        await db.Database.ExecuteSqlRawAsync("""CREATE UNIQUE INDEX IF NOT EXISTS "IX_BlogArticles_Slug" ON "BlogArticles" ("Slug");""");
        await db.Database.ExecuteSqlRawAsync("""CREATE INDEX IF NOT EXISTS "IX_BlogArticles_IsPublished" ON "BlogArticles" ("IsPublished");""");
        await db.Database.ExecuteSqlRawAsync("""CREATE INDEX IF NOT EXISTS "IX_BlogArticles_Category" ON "BlogArticles" ("Category");""");
        await EnsureColumnAsync(db, "BlogArticles", "Subcategory", "TEXT NULL");
        await EnsureColumnAsync(db, "BlogArticles", "VideoUrl", "TEXT NULL");
    }

    private static async Task SeedBlogArticlesAsync(AppDbContext db)
    {
        if (await db.BlogArticles.AnyAsync())
            return;

        db.BlogArticles.AddRange(
            new BlogArticle
            {
                Title = "Что такое хитозан и почему он работает мягко",
                Slug = "chto-takoe-hitozan",
                Excerpt = "Коротко разбираем, как хитозан взаимодействует со слизистыми, связывает лишнее и почему его ценят в курсах поддержки пищеварения.",
                ContentHtml = "<p>Хитозан — природный биополимер, который получают из панцирей ракообразных. В препаратах EcoElement он используется как мягкая поддержка пищеварительного тракта и естественных процессов очищения.</p><h2>Как действует хитозан</h2><p>Молекулы хитозана образуют защитную плёнку, помогают связывать часть нежелательных веществ и поддерживают комфорт слизистой. Такой формат подходит для курсового применения, когда важна деликатность и предсказуемость.</p><h2>Когда обратить внимание</h2><p>Материалы блога не заменяют консультацию врача, но помогают разобраться в механике продукта и подготовить вопросы специалисту.</p>",
                CoverImageUrl = "/products/sorbent-600.jpg",
                Category = BlogArticleCategory.UsefulMaterials,
                Tags = ["Хитозан", "Пищеварение", "Детоксикация"],
                IsPublished = true,
                PublishedAt = new DateTime(2026, 5, 1, 0, 0, 0, DateTimeKind.Utc),
                CreatedAt = new DateTime(2026, 5, 1, 0, 0, 0, DateTimeKind.Utc),
            },
            new BlogArticle
            {
                Title = "Как подобрать курс энтеросорбента",
                Slug = "kak-podobrat-kurs-enterosorbenta",
                Excerpt = "Разбор базовых сценариев: профилактический курс, восстановление после нагрузки и поддержка организма в период сезонных факторов.",
                ContentHtml = "<p>Курс лучше подбирать под задачу: краткий формат для знакомства с продуктом, более длинный — для системной поддержки. Важно учитывать самочувствие, возраст и рекомендации специалиста.</p><h2>На что смотреть</h2><ul><li>цель курса и длительность;</li><li>удобный объём упаковки;</li><li>совместимость с текущим режимом питания.</li></ul><p>Если есть хронические состояния или регулярный приём лекарств, лучше заранее обсудить курс с врачом.</p>",
                CoverImageUrl = "/products/sorbent-300.jpg",
                Category = BlogArticleCategory.Experts,
                Tags = ["Эксперт", "Пищеварение", "Курс"],
                IsPublished = true,
                PublishedAt = new DateTime(2026, 5, 3, 0, 0, 0, DateTimeKind.Utc),
                CreatedAt = new DateTime(2026, 5, 3, 0, 0, 0, DateTimeKind.Utc),
            },
            new BlogArticle
            {
                Title = "Чага, антиоксиданты и ежедневная поддержка",
                Slug = "chaga-antioksidanty-podderzhka",
                Excerpt = "Почему сублимированный экстракт чаги интересен как мягкая поддержка иммунитета и антиоксидантной защиты.",
                ContentHtml = "<p>Чага содержит природные полифенолы, бета-глюканы и меланин. В сочетании с низкомолекулярным хитозаном продукт становится удобным вариантом ежедневной поддержки.</p><h2>Преимущество формата</h2><p>Сублимация помогает сохранить активные вещества, а порошковая форма легко вписывается в утренний или дневной ритуал.</p>",
                CoverImageUrl = "/products/chaga.jpg",
                Category = BlogArticleCategory.UsefulMaterials,
                Tags = ["Иммунитет", "Чага", "Антиоксиданты"],
                IsPublished = true,
                PublishedAt = new DateTime(2026, 5, 6, 0, 0, 0, DateTimeKind.Utc),
                CreatedAt = new DateTime(2026, 5, 6, 0, 0, 0, DateTimeKind.Utc),
            },
            new BlogArticle
            {
                Title = "Почему коже важна трансдермальная доставка",
                Slug = "kozha-transdermalnaya-dostavka",
                Excerpt = "Объясняем, как активные компоненты в крем-гелях EcoElement помогают коже получать поддержку глубже поверхностного ухода.",
                ContentHtml = "<p>Трансдермальный формат нужен там, где важно не только смягчить кожу, но и доставить активные компоненты в рабочий слой ухода. В дневном и ночном крем-геле EcoElement эта логика объединена с антиоксидантной поддержкой.</p><blockquote>Регулярность ухода важнее разовых интенсивных процедур: кожа лучше отвечает на понятный ритм.</blockquote><p>Для устойчивого эффекта дневной и ночной средства лучше использовать курсом, наблюдая за реакцией кожи.</p>",
                CoverImageUrl = "/products/krem-dnevnoy.jpg",
                Category = BlogArticleCategory.Experts,
                Tags = ["Кожа", "Косметология", "Эксперт"],
                IsPublished = true,
                PublishedAt = new DateTime(2026, 5, 8, 0, 0, 0, DateTimeKind.Utc),
                CreatedAt = new DateTime(2026, 5, 8, 0, 0, 0, DateTimeKind.Utc),
            });

        await db.SaveChangesAsync();
    }

    private static async Task SeedDoctorResourcesAsync(AppDbContext db)
    {
        var resources = new[]
        {
            new BlogArticle
            {
                Title = "Как NFO «Липид Баланс» помогает бороться с «плохим» холестерином",
                Slug = "nfo-lipid-balans-video-dlya-vrachey",
                Excerpt = "Видео для профессиональной аудитории: кардиолог Леонид Ворслов разбирает липидный обмен, факторы риска и подходы к поддержке нормального уровня холестерина.",
                ContentHtml = "<p>Материал добавлен в раздел для врачей как пример профессионального видеоформата: короткая карточка, источник и ссылка на оригинальный ролик NFO.</p><p>Перед публикацией на EcoElement текст можно дополнить собственным комментарием эксперта, тезисами и связать с релевантными продуктами.</p>",
                CoverImageUrl = "/products/chaga.jpg",
                Category = BlogArticleCategory.Doctors,
                Subcategory = "Видео",
                VideoUrl = "https://nfo.ru/blog/video/unikalnyy-produkt-nfo-lipid-balans-vorslov-leonid-olegovich-rasskazyvaet-chto-takoe-lipidnyy-obmen-v/",
                SourceUrl = "https://nfo.ru/blog/video/unikalnyy-produkt-nfo-lipid-balans-vorslov-leonid-olegovich-rasskazyvaet-chto-takoe-lipidnyy-obmen-v/",
                SourceName = "NFO",
                Tags = ["Для врачей", "Видео", "Кардиология", "Холестерин"],
                IsPublished = true,
                PublishedAt = new DateTime(2026, 5, 10, 0, 0, 0, DateTimeKind.Utc),
                CreatedAt = new DateTime(2026, 5, 10, 0, 0, 0, DateTimeKind.Utc),
            },
            new BlogArticle
            {
                Title = "Роль полиненасыщенных жирных кислот в практике врача",
                Slug = "rol-pnzhk-v-praktike-vracha",
                Excerpt = "Профессиональный материал NFO о клиническом значении Омега-3 ПНЖК, механизмах действия и роли в профилактике сердечно-сосудистых рисков.",
                ContentHtml = "<p>Материал подходит для раздела врачей: он содержит клинический контекст, ссылки на исследования и профессиональную терминологию.</p><p>В админке его можно использовать как основу для собственной редакционной версии EcoElement.</p>",
                CoverImageUrl = "/products/sorbent-600.jpg",
                Category = BlogArticleCategory.Doctors,
                Subcategory = "Клинические материалы",
                SourceUrl = "https://nfo.ru/blog/stati-i-publikacii/rol-polinenasyshchennykh-zhirnykh-kislot-v-praktike-vracha/",
                SourceName = "NFO",
                Tags = ["Для врачей", "Клинические материалы", "Омега-3", "Исследования"],
                IsPublished = true,
                PublishedAt = new DateTime(2026, 5, 11, 0, 0, 0, DateTimeKind.Utc),
                CreatedAt = new DateTime(2026, 5, 11, 0, 0, 0, DateTimeKind.Utc),
            },
        };

        foreach (var resource in resources)
        {
            if (!await db.BlogArticles.AnyAsync(article => article.Slug == resource.Slug))
                db.BlogArticles.Add(resource);
        }

        await db.SaveChangesAsync();
    }

    /// <summary>
    /// Imports the reviews carried over from the previous WordPress site
    /// (eco-element10.ru), including the four video reviews.
    /// Runs exactly once: guarded by a row in ImportMarkers, so reviews the
    /// admin later deletes are not resurrected on the next restart.
    /// </summary>
    private static async Task SeedImportedReviewsAsync(AppDbContext db)
    {
        const string marker = "reviews.eco-element10.v1";

        var alreadyApplied = await db.Database
            .SqlQueryRaw<int>("""SELECT COUNT(*) AS "Value" FROM "ImportMarkers" WHERE "Key" = {0}""", marker)
            .SingleAsync();
        if (alreadyApplied > 0)
            return;

        var assembly = typeof(DbSeeder).Assembly;
        await using var stream = assembly.GetManifestResourceStream(
            "EcoElement.Infrastructure.Persistence.Data.imported-reviews.json");
        if (stream is null)
            return;

        var imported = await JsonSerializer.DeserializeAsync<List<ImportedReview>>(stream, JsonOptions);
        if (imported is null or { Count: 0 })
            return;

        // Existing rows are matched on author + timestamp so a partially applied
        // import (marker missing, rows present) does not duplicate them.
        var existing = await db.Reviews
            .Select(r => new { r.AuthorName, r.CreatedAt })
            .ToListAsync();
        var seen = existing
            .Select(r => $"{r.AuthorName}|{r.CreatedAt:O}")
            .ToHashSet(StringComparer.Ordinal);

        foreach (var row in imported)
        {
            var createdAt = DateTime.SpecifyKind(row.CreatedAt, DateTimeKind.Utc);
            if (!seen.Add($"{row.AuthorName}|{createdAt:O}"))
                continue;

            db.Reviews.Add(new Review
            {
                AuthorName = row.AuthorName,
                Text = row.Text,
                Rating = row.Rating,
                ProductId = row.ProductId,
                VideoUrl = row.VideoUrl,
                IsApproved = true,
                CreatedAt = createdAt,
            });
        }

        await db.SaveChangesAsync();
        await db.Database.ExecuteSqlRawAsync(
            """INSERT OR IGNORE INTO "ImportMarkers" ("Key", "AppliedAt") VALUES ({0}, {1})""",
            marker, DateTime.UtcNow.ToString("O"));
    }

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    /// <summary>
    /// Ten case-study reviews ("Убедитесь в эффективности" block) that the previous
    /// site showed with a before/after photo each. Inserted as approved reviews
    /// carrying ImageUrls; photos ship with the SPA from client/public/reviews/photos.
    /// </summary>
    private static async Task SeedImportedReviewPhotosAsync(AppDbContext db)
    {
        const string marker = "reviews.eco-element10.photos.v1";

        var alreadyApplied = await db.Database
            .SqlQueryRaw<int>("""SELECT COUNT(*) AS "Value" FROM "ImportMarkers" WHERE "Key" = {0}""", marker)
            .SingleAsync();
        if (alreadyApplied > 0)
            return;

        var assembly = typeof(DbSeeder).Assembly;
        await using var stream = assembly.GetManifestResourceStream(
            "EcoElement.Infrastructure.Persistence.Data.imported-review-photos.json");
        if (stream is null)
            return;

        var imported = await JsonSerializer.DeserializeAsync<List<ImportedReviewPhoto>>(stream, JsonOptions);
        if (imported is null or { Count: 0 })
            return;

        // Same duplicate guard as the text import: author + UTC timestamp.
        var seen = (await db.Reviews
            .Select(r => new { r.AuthorName, r.CreatedAt })
            .ToListAsync())
            .Select(r => $"{r.AuthorName}|{r.CreatedAt:O}")
            .ToHashSet(StringComparer.Ordinal);

        var productIdsBySlug = await db.Products
            .ToDictionaryAsync(p => p.Slug, p => (int?)p.Id);

        foreach (var row in imported)
        {
            var createdAt = DateTime.SpecifyKind(row.CreatedAt, DateTimeKind.Utc);
            if (!seen.Add($"{row.AuthorName}|{createdAt:O}"))
                continue;

            db.Reviews.Add(new Review
            {
                AuthorName = row.AuthorName,
                Text = row.Text,
                Rating = 0,
                ProductId = row.ProductSlug is not null && productIdsBySlug.TryGetValue(row.ProductSlug, out var pid)
                    ? pid
                    : null,
                ImageUrls = row.ImageUrls,
                IsApproved = true,
                CreatedAt = createdAt,
            });
        }

        await db.SaveChangesAsync();
        await db.Database.ExecuteSqlRawAsync(
            """INSERT OR IGNORE INTO "ImportMarkers" ("Key", "AppliedAt") VALUES ({0}, {1})""",
            marker, DateTime.UtcNow.ToString("O"));
    }

    private sealed record ImportedReview(
        string AuthorName,
        string Text,
        int Rating,
        int? ProductId,
        DateTime CreatedAt,
        string? VideoUrl);

    private sealed record ImportedReviewPhoto(
        string AuthorName,
        string Text,
        DateTime CreatedAt,
        string? ProductSlug,
        List<string> ImageUrls);

    private static async Task SeedSiteTextsAsync(AppDbContext db)
    {
        if (await db.SiteTexts.AnyAsync())
            return;

        db.SiteTexts.AddRange(
            new SiteText { Key = "hero.badge", Value = "Из глубин океана — для вашего здоровья", Description = "Бейдж над заголовком в Hero" },
            new SiteText { Key = "hero.title", Value = "Безопасные хитозановые", Description = "Главный заголовок (1-я строка)" },
            new SiteText { Key = "hero.titleAccent", Value = "препараты для здоровья", Description = "Главный заголовок (2-я строка, акцент)" },
            new SiteText { Key = "hero.description", Value = "Трансдермальная доставка активных веществ на клеточном уровне. Разработано учёными Сибирского отделения РАН.", Description = "Описание под заголовком" },
            new SiteText { Key = "consultation.title", Value = "Не знаете, какой продукт выбрать?", Description = "Заголовок секции консультации" },
            new SiteText { Key = "consultation.description", Value = "Наши специалисты помогут подобрать оптимальный курс с учётом ваших индивидуальных потребностей.", Description = "Описание секции консультации" },
            new SiteText { Key = "footer.about", Value = "Фармацевтическая компания, Новосибирск. Хитозановые препараты с трансдермальной доставкой.", Description = "Текст в футере о компании" });

        await db.SaveChangesAsync();
    }

    private static async Task SeedInformationSourcesAsync(AppDbContext db)
    {
        if (await db.InformationSources.AnyAsync())
            return;

        db.InformationSources.AddRange(
            new InformationSource { Name = "Рекомендация знакомых", SortOrder = 10 },
            new InformationSource { Name = "Врач или специалист", SortOrder = 20 },
            new InformationSource { Name = "Социальные сети", SortOrder = 30 },
            new InformationSource { Name = "Поиск в интернете", SortOrder = 40 },
            new InformationSource { Name = "Уже пользовался(ась) продуктами EcoElement", SortOrder = 50 },
            new InformationSource { Name = "Другое", SortOrder = 60 });
        await db.SaveChangesAsync();
    }
}
