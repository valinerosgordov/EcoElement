# EcoElement — CLAUDE.md

> Shared context: `C:\ObsidianVault\_Claude\README.md` (read first per global instructions)
> Project details: `C:\ObsidianVault\_Claude\projects.md` → секция `## EcoElement` (client Aleksandra, prod, status)
> .NET KB: `C:\ObsidianVault\C# and NET\CLAUDE.md` (pre-write checklist обязателен для backend-работы)

## Project

Production e-commerce + content website для бизнеса EcoElement (клиент Aleksandra). .NET 10 Clean-Architecture backend (Domain → Application → Infrastructure → Api) обслуживает React 19 + Vite SPA: товары, отзывы, заявки, заказы (включая гостевой checkout), JWT-auth с refresh, бонусная программа, админ-панель, блог (с HTML-парсером статей), редактируемые тексты сайта, расчёт доставки через CDEK / Boxberry / Yandex Delivery. Live: http://72.56.250.141.

### Constraints (LOCKED)
- **Datastore:** SQLite single-file (`Data Source=ecoelement.db`) через EF Core 10 (`Microsoft.EntityFrameworkCore.Sqlite` 10.0.4). **Без EF migrations.**
- **API:** Minimal API, feature-based `*Endpoints.cs` + `Map*Endpoints` (no controllers, no MediatR).
- **Auth:** JWT bearer, access + refresh rotation; `Admin` role policy.
- **Co-deploy:** backend и SPA — один ASP.NET host (SPA из `wwwroot`), не раздельные деплои.
- **Frontend:** React 19 + Vite 7 + Tailwind v4 (`@tailwindcss/vite`) + zustand 5; 3D — `three` (Chitosan3D), `framer-motion`, `lenis`.
- **Observability:** OpenTelemetry/OTLP вшит в API (service name `eco-element`).
- **Solution:** новый `.slnx` формат (`EcoElement.slnx`).

## Conventions

Baseline = global `~/.claude/CLAUDE.md` (always in context — not restated). EcoElement-specific deltas only:

- **Схема БД — НЕ через migrations.** Bootstrap в `DbSeeder.SeedAsync`: `db.Database.EnsureCreatedAsync()` + рукописный идемпотентный raw SQL (`ExecuteSqlRawAsync`: `CREATE TABLE/INDEX IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN`). Изменения схемы добавлять туда, **не** `dotnet ef migrations` (несмотря на ссылку на `Microsoft.EntityFrameworkCore.Design`).
- **Secrets только в `src/EcoElement.Api/appsettings.json`** — файл **gitignored** (строка `appsettings.json` в `.gitignore`). Локально содержит реальные CDEK ClientId/Secret, Boxberry/Yandex токены, JWT key. **Не коммитить и не копировать в репо.**
- **Deploy НЕ использует репозиторный appsettings.json:** workflow бэкапит prod `/opt/EcoElement/publish/appsettings.json` в `/tmp` перед publish и восстанавливает после — prod-конфиг переживает деплои. `Program.cs` имеет небезопасные inline-fallback (default JWT key, default OTLP endpoint) — срабатывают только при отсутствии конфига.
- **Два разных prod-хоста:** приложение/сайт — `72.56.250.141` (CORS allow-list + deploy target); OTLP collector — **отдельный** `http://72.56.9.91:4317`. Не путать.
- **CORS allow-list захардкожен** в `Program.cs`: `http://localhost:5173` + `http://72.56.250.141`.
- **`List<string>` колонки** (`Product.ImageUrls`, `BlogArticle.Tags`) хранятся как JSON через `HasConversion` + общий `ValueComparer` (`StringListComparer` в `AppDbContext`) — при правках сохранять comparer, иначе ломается change-tracking.
- **Все `.cs` — UTF-8** (последний коммит = «encoding all cs files»); держать UTF-8, чтобы не плодить encoding-churn.
- **Blog import:** `Infrastructure/Parsing/BlogArticleParser` (typed `HttpClient`) тянет внешние статьи; `PageContentExtractor` — статический regex-процессор HTML (чистит уже полученный контент, сам не качает). `Application/Common/HtmlSanitizer` применяется к imported HTML в `BlogArticleService`.
- **`.crab-candidates`** — local-only (gitignored) превью иллюстраций для hero, не коммитить. HeroSection использует comment-placeholder под баннер дизайнера (`/public/images/hero-banner.jpg`, 1920x900 desktop / 750x750 mobile).

## Architecture

```
EcoElement.slnx                  XML solution (.slnx), 4 src-проекта + 1 tests-проект
src/EcoElement.Domain            Entities (Product, Order, OrderItem, User, Review, Inquiry,
                                 BonusTransaction, BlogArticle, SiteText, Certificate, Promotion),
                                 Enums, repository interfaces — без зависимостей
src/EcoElement.Application        Services (Product/Order/Auth/Bonus/Blog/Content/Inquiry/Review/SiteText),
                                 DTOs, Common (Result, HtmlSanitizer, SlugHelper)
src/EcoElement.Infrastructure     AppDbContext + DbSeeder (raw-SQL schema), repositories, JwtTokenService,
                                 delivery (Cdek/Boxberry/YandexDelivery), blog parser, AddInfrastructure DI
src/EcoElement.Api                Minimal-API host: Program.cs (JWT/CORS/OTLP), *Endpoints.cs,
                                 UseStaticFiles + MapFallbackToFile (SPA), /health, runs DbSeeder on boot
tests/EcoElement.Tests            xUnit: Common/Result, Services (Auth, Bonus), Infra (BlogArticleParser), TestBuilders
client                           React 19 SPA: pages, sections, zustand stores (auth/cart/texts/ui),
                                 services/api.ts, Three.js Chitosan3D
.github/workflows/deploy.yml     CI/CD: на push в main — SSH на prod (git pull, dotnet publish API, npm build → wwwroot, restart systemd)
```

**Seam:** клиентские роуты работают только за счёт SPA-fallback (`MapFallbackToFile("index.html")`); deploy копирует `client/dist/*` → `/opt/EcoElement/publish/wwwroot`.

**Build / run / test:**
- Backend build: `dotnet build EcoElement.slnx`
- API: `dotnet run --project src/EcoElement.Api` (локально слушает `:5050`; DbSeeder сам создаёт/сидит `ecoelement.db` на старте)
- Tests: `dotnet test` (xUnit, `tests/EcoElement.Tests`, ~35 тестов; FluentAssertions + NSubstitute + Mvc.Testing + EFCore.InMemory)
- Frontend (из `client/`): `npm install` → `npm run dev` (Vite `:5173`, proxy `/api` → `http://localhost:5050`); prod build `npm run build` (`tsc -b && vite build` → `client/dist`); `npm run lint` (eslint); `npm run preview`
- Prod build/deploy — автоматом через GitHub Actions на push в main: workflow по SSH делает `git pull`, `dotnet publish`, `npm ci && npm run build` прямо на сервере (ручного шага нет).
