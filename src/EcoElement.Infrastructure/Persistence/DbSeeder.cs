using System.Security.Cryptography;
using System.Text;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace EcoElement.Infrastructure.Persistence;

public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        await db.Database.EnsureCreatedAsync();

        // Seed admin user
        if (!await db.Users.AnyAsync())
        {
            var adminHash = Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes("admin123")));
            db.Users.Add(new User
            {
                Email = "admin@ecoelement.ru",
                PasswordHash = adminHash,
                FirstName = "Администратор",
                Role = UserRole.Admin,
            });
            await db.SaveChangesAsync();
        }

        if (await db.Products.AnyAsync())
            return;

        db.Products.AddRange(
            new Product
            {
                Name = "Энтеросорбент-регенерант",
                Slug = "enterosorbent-regenerant",
                ShortDescription = "Интеллектуальный детокс на основе хитозана. Выводит токсины, восстанавливает микрофлору кишечника, укрепляет иммунитет.",
                Description = "Инновационный энтеросорбент на основе хитозана с уникальной формулой, которая не только выводит токсины из организма, но и способствует восстановлению микрофлоры кишечника. Благодаря трансдермальной системе доставки, активные компоненты работают на клеточном уровне, обеспечивая глубокую детоксикацию без побочных эффектов.",
                Category = ProductCategory.Health,
                Ingredients = "Хитозан высокомолекулярный, экстракт расторопши, инулин, витамин С, цинк, пребиотический комплекс",
                UsageInstructions = "Принимать по 2 капсулы 2 раза в день за 30 минут до еды. Курс приёма — 21 день. Рекомендуется повторять курс каждые 3 месяца.",
                ImageUrls = new List<string> { "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&h=600&fit=crop&q=80" },
                Price = 2490,
                SortOrder = 1,
            },
            new Product
            {
                Name = "Гель-бальзам для мышц и суставов",
                Slug = "gel-balm-muscles-joints",
                ShortDescription = "Трансдермальная формула для глубокого проникновения активных веществ. Снимает боль и воспаление, восстанавливает подвижность.",
                Description = "Гель-бальзам с трансдермальной системой доставки активных веществ прямо к очагу боли. Хитозановая основа обеспечивает глубокое проникновение через кожный барьер, снимая воспаление и восстанавливая подвижность суставов. Эффект ощущается уже через 15 минут после нанесения.",
                Category = ProductCategory.Health,
                Ingredients = "Хитозан, глюкозамин, хондроитин, экстракт сабельника, масло эвкалипта, ментол, камфора",
                UsageInstructions = "Нанести тонким слоем на проблемную область и втереть массажными движениями до полного впитывания. Применять 2-3 раза в день.",
                ImageUrls = new List<string> { "https://images.unsplash.com/photo-1600428877878-1a0fd85beda8?w=600&h=600&fit=crop&q=80" },
                Price = 1890,
                SortOrder = 2,
            },
            new Product
            {
                Name = "Крем интенсивного питания",
                Slug = "intensive-nutrition-cream",
                ShortDescription = "Глубокое питание и увлажнение на клеточном уровне. Восстанавливает защитный барьер кожи.",
                Description = "Интеллектуальная космецевтика нового поколения. Крем на основе хитозана с трансдермальной доставкой питательных веществ в глубокие слои кожи. Восстанавливает защитный барьер, стимулирует выработку коллагена и эластина, возвращает коже молодость и сияние.",
                Category = ProductCategory.Beauty,
                Ingredients = "Хитозан, гиалуроновая кислота, коллаген, витамин E, масло жожоба, экстракт алоэ вера, коэнзим Q10",
                UsageInstructions = "Нанести на чистую кожу лица и шеи утром и вечером. Для лучшего эффекта использовать в комплексе с кремом интенсивного увлажнения.",
                ImageUrls = new List<string> { "https://images.unsplash.com/photo-1570194065650-d99fb4ee3313?w=600&h=600&fit=crop&q=80" },
                Price = 3290,
                SortOrder = 3,
            },
            new Product
            {
                Name = "Крем интенсивного увлажнения",
                Slug = "intensive-hydration-cream",
                ShortDescription = "Мгновенное и пролонгированное увлажнение. Разглаживает мелкие морщины, придаёт сияние.",
                Description = "Крем обеспечивает мгновенное увлажнение и удерживает влагу в коже на протяжении 24 часов. Хитозановая формула с трансдермальной доставкой позволяет активным компонентам проникать в глубокие слои эпидермиса, разглаживая мелкие морщины и придавая коже естественное сияние.",
                Category = ProductCategory.Beauty,
                Ingredients = "Хитозан, гиалуроновая кислота низкомолекулярная, сквалан, масло ши, пантенол, аллантоин, экстракт зелёного чая",
                UsageInstructions = "Нанести на чистую кожу лица и шеи после тоника. Использовать утром под макияж и вечером перед сном.",
                ImageUrls = new List<string> { "https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?w=600&h=600&fit=crop&q=80" },
                Price = 3290,
                SortOrder = 4,
            }
        );

        db.Reviews.AddRange(
            new Review { AuthorName = "Елена М.", Text = "Использую энтеросорбент уже полгода. Заметила значительное улучшение пищеварения и общего самочувствия.", Rating = 5, ProductId = 1, IsApproved = true, CreatedAt = new DateTime(2026, 2, 15, 0, 0, 0, DateTimeKind.Utc) },
            new Review { AuthorName = "Андрей К.", Text = "Гель-бальзам помог при болях в суставах после тренировок. Эффект чувствуется уже через 15 минут.", Rating = 5, ProductId = 2, IsApproved = true, CreatedAt = new DateTime(2026, 1, 28, 0, 0, 0, DateTimeKind.Utc) },
            new Review { AuthorName = "Ирина В.", Text = "Космецевтика от EcoElement — это невероятно! Кожа стала заметно более увлажнённой и упругой уже через 2 недели.", Rating = 5, ProductId = 3, IsApproved = true, CreatedAt = new DateTime(2026, 1, 10, 0, 0, 0, DateTimeKind.Utc) }
        );

        db.Certificates.AddRange(
            new Certificate { Title = "Сертификат соответствия ТР ТС", ImageUrl = "/images/cert-1.jpg" },
            new Certificate { Title = "Заключение СО РАН", ImageUrl = "/images/cert-2.jpg" }
        );

        // Seed editable site texts (CMS)
        if (!await db.SiteTexts.AnyAsync())
        {
            db.SiteTexts.AddRange(
                new SiteText { Key = "hero.badge", Value = "Из глубин океана — для вашего здоровья", Description = "Бейдж над заголовком в Hero" },
                new SiteText { Key = "hero.title", Value = "Безопасные хитозановые", Description = "Главный заголовок (1-я строка)" },
                new SiteText { Key = "hero.titleAccent", Value = "препараты для здоровья", Description = "Главный заголовок (2-я строка, акцент)" },
                new SiteText { Key = "hero.description", Value = "Трансдермальная доставка активных веществ на клеточном уровне. Разработано учёными Сибирского отделения РАН.", Description = "Описание под заголовком" },
                new SiteText { Key = "consultation.title", Value = "Не знаете, какой продукт выбрать?", Description = "Заголовок секции консультации" },
                new SiteText { Key = "consultation.description", Value = "Наши специалисты помогут подобрать оптимальный курс с учётом ваших индивидуальных потребностей.", Description = "Описание секции консультации" },
                new SiteText { Key = "footer.about", Value = "Фармацевтическая компания, Новосибирск. Хитозановые препараты с трансдермальной доставкой.", Description = "Текст в футере о компании" }
            );
        }

        await db.SaveChangesAsync();
    }
}
