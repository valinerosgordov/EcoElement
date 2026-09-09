# EcoElement — Аудит качества кода (CODE-AUDIT)

**Дата аудита:** 2026-07-12
**Методика:** независимые проходы по 11 участкам кодовой базы → адверсариальная верификация каждой находки против живого кода и git-истории → синтез. Все severity ниже — **скорректированные после верификации**.

## Executive Summary

Кодовая база стилистически зрелая: идиоматичный C# 14 (sealed, primary constructors, `CancellationToken` везде, Result-паттерн), strict TypeScript, аккуратная структура Clean Architecture — «поверхность» кода выглядит образцово. Однако production-готовность подорвана системными проблемами: **реальные прод-секреты (JWT-ключ, креды CDEK/Boxberry/Yandex) закоммичены и запушены в git-историю** вопреки `.gitignore`, пароли хэшируются несолёным одиночным SHA256, а сидер поставляет дефолтного админа `admin@ecoelement.ru / admin123`. Денежные контуры (заказы, бонусный ledger) не имеют ни транзакций, ни защиты от гонок — баланс и ledger могут молча разойтись. Checkout-путь хрупок с обеих сторон: на бэкенде падение одного из трёх delivery-провайдеров превращает весь расчёт доставки в 500 (без таймаутов, ретраев и глобального exception handler), на фронтенде `Promise.all` и гонка refresh-ротации токенов дают тихий разлогин и блокировку оформления заказа. Тестовый слой декоративен: ~35 юнит-тестов не покрывают ни денежный путь, ни endpoints, ни JWT, а деплой на прод идёт автоматом на push в main вообще без шага `dotnet test`. Собственные конвенции проекта (Rich Domain, Result вместо исключений, inline-валидация, rate limiting, TimeProvider) декларированы, но систематически не соблюдены именно там, где дороже всего.

**Общий грейд: D+** — чистый по стилю, но не готовый к безопасной эксплуатации прод без первоочередных фиксов секретов, аутентификации и отказоустойчивости checkout.

---

## 2. Скорборд

| Участок | Оценка/10 | Вердикт |
|---|---|---|
| Backend: Domain (`be-domain`) | 5.5 | Чистый, sealed, без зависимостей — но полностью анемичная модель: ноль поведения и инвариантов для денег, статусов заказа, рейтингов; нарушает собственный мандат проекта на Rich Domain и список FORBIDDEN. |
| Backend: Application/Services (`be-app-services`) | 6 | Чистый идиоматичный C# 14 (primary ctors, sealed, CancellationToken везде, Result-паттерн), но испорчен несолёным SHA256 для паролей, неатомарным списанием бонусов до сохранения заказа и N+1 в admin-заказах. |
| Backend: Application/DTOs (`be-app-dtos`) | 6 | DTO-records идиоматичны (sealed, required init, file-scoped ns), но собственный контракт inline-Result-валидации отсутствует для публичных входных DTO, enum-типизированные write-DTO принимают неопределённые значения, а дублирование DTO-вариантов (наследование Blog-record, ручная копия AdminOrder) добавляет цену сопровождения. |
| Backend: Infrastructure/Persistence (`be-infra-persistence`) | 5.5 | Репозитории стилистически образцовы, но DbSeeder поставляет дефолтные админ-креды, дрейфующий raw SQL против EF-модели и хрупкий гейт сидов; обновления бонусного баланса подвержены гонкам, чтения нигде не используют AsNoTracking. |
| Backend: Infrastructure/Integrations (`be-infra-integrations`) | 4.5 | Солидные идиомы C# 14 (sealed, GeneratedRegex, CT везде, Result в парсере), но слой delivery-интеграций не имеет изоляции сбоев и таймаутов на checkout-пути, а кэширование CDEK-токена фактически сломано. |
| Backend: API (`be-api`) | 5.5 | Auth-политики на всех admin-группах корректны и CancellationToken везде прокинут, но checkout-путь расчёта доставки хрупок (падение одного провайдера = 500 всего эндпоинта), нет rate limiting и глобального exception handler, admin CRUD продуктов обходит Application-слой, а контракт ошибок несогласован. |
| Backend: Tests (`be-tests`) | 4.5 | ~35 существующих юнит-тестов чисты и идиоматичны, но охраняют только Result + 2 сервиса + blog-парсер — денежный путь (заказы), все endpoints, JWT, доставка, самописный HTML-санитайзер и DbSeeder уходят в прод без тестов; один тест активно маскирует живой баг нормализации email. |
| Frontend: Core (`fe-core`) | 5.5 | Строгая типизация и структура на месте, но fetch-слой имеет реальную гонку refresh-ротации, ноль нормализации ошибок, нет abort-поддержки, а cart-store дублирует derived state и может уронить всё приложение на повреждённом localStorage. |
| Frontend: Pages (`fe-pages`) | 6.5 | Strict-TS, чистый по хукам слой страниц с последовательными паттернами отмены гонок, но две высоковлиятельные гонки checkout/auth и системная конвенция тихого проглатывания ошибок подрывают production-надёжность. |
| Frontend: Components (`fe-components`) | 4.5 | Строго типизировано, three.js корректно lazy-загружен, но прод-главная содержит невидимую white-on-white секцию, формы заявок рапортуют успех при серверных ошибках, сбой загрузки чанка даёт белый экран всему SPA, а ~630 строк мёртвого hero-кода оставляют фичу редактируемых текстов брошенной. |
| Cross-cutting (`cross-cut`) | 4 | Аккуратный TS/npm-конфиг и запиненные NuGet-версии, но production-секреты закоммичены и запушены вопреки .gitignore, а деплой неатомарен с молча проглатываемыми сбоями. |

**Средняя оценка: ≈5.3/10.**

---

## 3. Подтверждённые находки (Critical → High → Medium)

> Дубликаты, найденные разными проходами (delivery-500, refresh-гонка, plaintext refresh-токены), объединены. Находки, пониженные верификацией до Low, перенесены в Приложение (раздел 6).

### 🔴 CRITICAL

#### C1. `src/EcoElement.Api/appsettings.json:13` — Production-секреты отслеживаются в git и запушены на GitHub вопреки .gitignore
- **TRIGGER:** Проверено через `git ls-files`: файл tracked на HEAD и в remote-истории с релизного коммита (11d4354 → 1b52ac9 → 30baf15) и содержит реальные значения: `Jwt.Key` (58 символов), `Cdek.ClientId/ClientSecret`, `Boxberry.Token`, `YandexDelivery.Token` (подлинный формат Yandex OAuth). Запись `.gitignore:37` добавлена позже (5e75ed7) и **не** снимает трекинг уже отслеживаемого файла — каждый коммит продолжает его нести. Working-tree файл байт-в-байт равен tracked-блобу; CLAUDE.md утверждает, что файл «gitignored и не коммитится» — реальность хуже задокументированной.
- **IMPACT:** Любой доступ на чтение репозитория (коллаборатор, утёкший PAT, компрометация GitHub, будущая публикация репо) даёт прод-ключ подписи JWT — достаточно, чтобы **чеканить произвольные Admin-токены** против живого сайта 72.56.250.141 — плюс живые API-креды CDEK/Boxberry/Yandex. Deploy делает `git pull` на сервере, так что файл продолжает течь и через working tree.
- **FIX:** (1) `git rm --cached src/EcoElement.Api/appsettings.json` + коммит, чтобы ignore наконец сработал. (2) **Ротация ВСЕХ** засвеченных кредов: новый JWT-ключ (инвалидирует выданные токены), новые CDEK ClientId/Secret, Boxberry token, Yandex Delivery token; обновить прод `/opt/EcoElement/publish/appsettings.json`. (3) Чистка истории `git filter-repo --path src/EcoElement.Api/appsettings.json --invert-paths` + force-push (репо приватный, single-owner — выполнимо). (4) Закоммитить безсекретный `appsettings.example.json` как шаблон.

### 🟠 HIGH

#### H1. `src/EcoElement.Application/Services/AuthService.cs:97` — Пароли хэшируются несолёным одиночным SHA256
- **TRIGGER:** Каждый `RegisterAsync`/`LoginAsync`: `HashPassword` = `SHA256.HashData(UTF8(password))` без per-user соли и key-stretching (один раунд). Grep по репо на PasswordHasher/Pbkdf2/BCrypt/Argon2 — ноль совпадений: это единственный путь хэширования.
- **IMPACT:** Прод-хранилище кредов тривиально атакуемо: одинаковые пароли → одинаковые хэши (rainbow-таблицы), SHA256 — быстрый хэш, offline-перебор всей таблицы Users дёшев при утечке SQLite-файла. `FixedTimeEquals` в `VerifyPassword` защищает только от timing-атак, не от offline-крэкинга.
- **FIX:** Перейти на растянутый KDF: `Rfc2898DeriveBytes.Pbkdf2` (PBKDF2-HMAC-SHA256, ≥210k итераций) со случайной 16-байтовой per-user солью или Argon2id через проверенный пакет. Хранить salt+params+hash вместе; мигрировать существующие хэши лениво при следующем успешном логине.

#### H2. `src/EcoElement.Infrastructure/Persistence/DbSeeder.cs:28` — Захардкоженные дефолтные админ-креды (admin@ecoelement.ru / admin123) с несолёным SHA256
- **TRIGGER:** Приложение стартует с пустой таблицей Users (первый деплой, restore БД, пересоздание) — сидер вставляет Admin-пользователя с общеизвестным паролем `admin123` (виден любому с доступом к репо); `Program.cs:89` гоняет `DbSeeder.SeedAsync` на каждом старте, так что учётка молча воскресает с `admin123` при любом wipe БД даже после ручной ротации.
- **IMPACT:** Полный захват админ-панели живого сайта (http://72.56.250.141), если сидовый пароль не ротировали; даже после ротации несолёный SHA256 делает любую утёкшую БД тривиально крэкаемой. CLAUDE.md документирует как known-insecure только JWT/OTLP-фоллбеки — это хуже задокументированного.
- **FIX:** Читать начальный админ-пароль из конфигурации/env (fail boot в Production при отсутствии) или генерировать случайный и логировать один раз; хэшировать через общий `IPasswordHasher` (PBKDF2/Argon2) вместо дублирования SHA256-логики в сидере.

#### H3. `src/EcoElement.Application/DTOs/AuthDto.cs:6` — RegisterDto без валидации: пустой пароль и мусорный email принимаются публичным эндпоинтом
- **TRIGGER:** `POST /api/auth/register` c `{"email":"x","password":"","firstName":" "}` — `RegisterDto` несёт только `required` (presence-only в System.Text.Json), единственная проверка downstream — уникальность email; `AuthService.cs:20` хэширует `dto.Password` как есть. Реальная прод-схема — raw-SQL plain TEXT без лимитов; `HasMaxLength` в EF SQLite-провайдером не enforced; rate limiting и `MaxRequestBodySize` отсутствуют.
- **IMPACT:** Прод-аккаунты с пустым паролем (SHA256("") — валидный хэш), whitespace-имена, не-email-строки как логины; отсутствие length-cap = multi-MB поля в single-file SQLite неаутентифицированными повторяемыми записями (вектор исчерпания хранилища). Усугубляется несолёным SHA256.
- **FIX:** Приватный `static Validate(RegisterDto)` в AuthService, возвращающий Result-failure: формат email, длина пароля ≥ 8, непустой FirstName, max-длины (256/128); то же для `UpdateProfileDto`.

#### H4. `src/EcoElement.Infrastructure/Repositories/BonusRepository.cs:23` — AdjustUserBalanceAsync — неатомарный read-modify-write; баланс и ledger нетранзакционны
- **TRIGGER:** Два конкурентных запроса корректируют BonusBalance одного пользователя (earn + spend, двойной submit checkout): оба читают один баланс, оба прибавляют дельту, последний SaveChanges побеждает (FindAsync → `+= delta` → SaveChangesAsync; ни транзакций, ни concurrency-токена, ни `ExecuteUpdateAsync` нигде в src). Плюс `BonusService` пишет ledger (`AddTransactionAsync`) и баланс двумя раздельными SaveChanges — краш между ними разводит их. Sufficiency-check в `BonusService.cs:44` — отдельный TOCTOU: два конкурентных списания проходят проверку → двойное списание/отрицательный баланс.
- **IMPACT:** Lost updates на денежном эквиваленте (бонусы гасят до 30% заказа) — баланс клиента молча неверен; ledger BonusTransactions перестаёт сходиться с User.BonusBalance без возможности реконсиляции.
- **FIX:** Атомарный set-based апдейт: `db.Users.Where(u => u.Id == userId).ExecuteUpdateAsync(s => s.SetProperty(u => u.BonusBalance, u => u.BonusBalance + delta), ct)` c условием `BonusBalance >= -delta` для списаний; единая репозиторная операция, пишущая BonusTransaction и дельту баланса в одном SaveChanges/транзакции.

#### H5. `src/EcoElement.Infrastructure/Delivery/CdekService.cs:25` — Кэширование CDEK OAuth-токена сломано: transient-кэш экземпляра плюс инвертированная проверка истечения
- **TRIGGER:** `AddHttpClient<CdekService>()` (InfrastructureExtensions.cs:40) регистрирует typed client как transient — поля `_token`/`_tokenExpiry` не переживают один запрос: свежий OAuth-токен тянется с api.cdek.ru на **каждый** вызов /api/delivery. Дополнительно проверка `_tokenExpiry > DateTime.UtcNow.AddMinutes(-5)` инвертирована: токен считается валидным ещё 5 минут **после** истечения вместо обновления за 5 минут до.
- **IMPACT:** Удвоенная латентность каждого расчёта доставки на checkout и молотьба по rate-limited token-эндпоинту CDEK (риск временного локаута). Хуже заявленного: `EnsureSuccessStatusCode` на token-эндпоинте бросает (например, 429), а `Task.WhenAll` в DeliveryEndpoints без try/catch — весь `/api/delivery/calculate` 500-ит, теряя и Boxberry/Yandex.
- **FIX:** Вынести получение токена в singleton (`CdekTokenProvider` с SemaphoreSlim + TimeProvider или DelegatingHandler на typed client) — кэш процесс-wide; исправить проверку на `_tokenExpiry > DateTime.UtcNow.AddMinutes(5)`.

#### H6. `src/EcoElement.Api/Endpoints/DeliveryEndpoints.cs:22` — Task.WhenAll без изоляции сбоев: отказ одного delivery-провайдера роняет весь расчёт доставки в 500
*(объединяет находки проходов be-api и be-infra-integrations)*
- **TRIGGER:** GET `/api/delivery/calculate` при недоступности/таймауте CDEK или Boxberry: `CdekService.cs:35` `EnsureSuccessStatusCode` бросает (в т.ч. на ожидаемый auth-fail), Boxberry не ловит `HttpRequestException` (GetAsync на строках 27/55/83); только Yandex имеет catch. `Task.WhenAll` перебрасывает первое исключение, выбрасывая успешные результаты остальных. Глобального `IExceptionHandler` в Api нет (grep подтверждён). `/points/cdek` и `/points/boxberry` падают так же.
- **IMPACT:** Любой сбой одного внешнего API (внешние API флейкают рутинно) = голый 500 без ProblemDetails — покупатель на checkout не видит **ни одного** варианта доставки, хотя два провайдера ответили. Доступность checkout = AND двух флейки-API; худший случай — ~100 c зависание, затем 500.
- **FIX:** Обернуть каждый вызов провайдера в try/catch-хелпер (`async Task<List<DeliveryOptionDto>> Safe(...)` → лог warning + `[]`) и агрегировать успешные; добавить глобальный `IExceptionHandler` → ProblemDetails как backstop.

#### H7. `src/EcoElement.Infrastructure/InfrastructureExtensions.cs:40` — Ни таймаута, ни resilience-handler ни на одном из четырёх typed HttpClient
- **TRIGGER:** Строки 40–43 регистрируют CdekService, BoxberryService, YandexDeliveryService и BlogArticleParser голым `AddHttpClient<T>()` — дефолтный таймаут 100 с, без retry и circuit breaker (grep на Timeout/ResilienceHandler по src — 0 совпадений). Stack-конвенция прямо требует typed clients + `AddResilienceHandler()`.
- **IMPACT:** Зависший сокет CDEK/Boxberry стопорит пользовательский расчёт доставки до 100 секунд на провайдера (`Task.WhenAll` ждёт самого медленного); импорт блога может так же повесить админ-запрос. Отсутствие retry = транзиентные сетевые сбои становятся отказами.
- **FIX:** Per-client: `services.AddHttpClient<CdekService>(c => c.Timeout = TimeSpan.FromSeconds(10)).AddStandardResilienceHandler()` (Microsoft.Extensions.Http.Resilience); attempt-timeout 3–5 с для delivery-клиентов, больший — для BlogArticleParser.

#### H8. `src/EcoElement.Api/Program.cs:59` — Полное отсутствие rate limiting на публичных эндпоинтах (brute-force логина, спам-записи)
- **TRIGGER:** Неограниченные POST `/api/auth/login` и `/register` (перебор паролей, включая сидовый админ-аккаунт), анонимные POST `/api/reviews`, `/api/inquiries`, `/api/orders/guest` и GET `/api/delivery/calculate` (каждый вызов = 3 внешних HTTP-запроса). Grep на RateLimit/lockout/throttl по src — 0 совпадений; failed-attempt-локаута в AuthService нет.
- **IMPACT:** Brute-force админ-логина production-магазина; спам-флуд записей раздувает single-file SQLite и очередь модерации; `/api/delivery/calculate` — бесплатный усилитель нагрузки на внешние API (риск бана ключей CDEK/Boxberry). Stack-конвенция прямо требует per-IP rate limiting.
- **FIX:** `builder.Services.AddRateLimiter` с fixed-window per-IP политиками (жёсткая на `/api/auth/*`, умеренная на публичные POST и `/api/delivery`), `app.UseRateLimiter()` до маппинга, `.RequireRateLimiting("policy")` на группах.

#### H9. `tests/EcoElement.Tests/EcoElement.Tests.csproj:10` — Критические production-пути с нулевым тестовым покрытием
- **TRIGGER:** Только 4 тест-файла / 35 тестов: Result (4), AuthService (10), BonusService (12), BlogArticleParser (9). Grep по tests/ на OrderService|JwtTokenService|Cdek|Boxberry|Yandex|SlugHelper|PageContentExtractor|DbSeeder|WebApplicationFactory — ноль. Не покрыты: 7 из 9 Application-сервисов (включая OrderService — checkout/деньги), все 11 `*Endpoints.cs`, JwtTokenService, вся доставка, DbSeeder — **единственный** механизм схемы при LOCKED no-migrations.
- **IMPACT:** Хуже заявленного: `deploy.yml` вообще **не содержит шага `dotnet test`** — push в main → SSH → publish → restart; даже падающие тесты не заблокировали бы деплой на 72.56.250.141. Сломанный guest checkout или неидемпотентный ALTER TABLE в DbSeeder обнаружатся только на проде.
- **FIX:** По приоритету: (1) юнит-тесты OrderService включая guest checkout и связку с бонусами; (2) идемпотентность DbSeeder — дважды `SeedAsync` против SQLite `:memory:`, assert нет исключений и схема цела; (3) чистые функции SlugHelper/PageContentExtractor; (4) claims/expiry JwtTokenService. Добавить `dotnet test` в CI-гейт деплоя.

#### H10. `client/src/services/api.ts:16` — Refresh токена без single-flight: конкурентные 401 гоняются с ротацией и молча разлогинивают пользователя
*(объединяет находки проходов fe-core и fe-pages)*
- **TRIGGER:** CabinetPage.tsx:55-56 параллельно стреляет `api.orders.getAll()` и `api.bonuses.getBalance()`; при истёкшем access-токене (15 минут, JwtTokenService.cs:30) оба ловят 401 и оба зовут `tryRefreshToken()` с одним stored refresh-токеном. Бэкенд ротирует его (AuthEndpoints.cs:60-61 перезаписывает единственный User.RefreshToken) — второй refresh получает 401 и его failure-путь (api.ts:27-30) удаляет **оба** токена из localStorage, затирая свежую пару, которую победитель только что записал (api.ts:34-35).
- **IMPACT:** Первый визит в кабинет/админку после истечения access-токена с высокой вероятностью тихо деаутентифицирует пользователя (ошибка проглочена пустым catch — пользователь просто оказывается разлогинен с пустым кабинетом). Касается любой страницы с >1 конкурентным authed-запросом.
- **FIX:** Мемоизировать in-flight refresh: `let refreshInFlight: Promise<boolean> | null = null; refreshInFlight ??= doRefresh().finally(() => { refreshInFlight = null; })` — все конкурентные 401 ждут один refresh; чистить localStorage только при провале этого единственного общего запроса.

#### H11. `client/src/pages/CheckoutPage.tsx:67` — Fetch доставки перезаписывает selectedOption, игнорируя активный метод доставки (deps подавлены на строке 91)
- **TRIGGER:** Пользователь сначала выбирает вкладку метода (Boxberry/Яндекс/ПВЗ), затем вводит город; когда дебаунс-fetch резолвится через 800+ мс, `setSelectedOption(options[0])` безусловно выбирает первую опцию (обычно СДЭК — порядок задан сервером). Корректирующий эффект (строки 83–92) срабатывает только на смену deliveryMethod — его зависимость deliveryOptions заглушена `eslint-disable react-hooks/exhaustive-deps`.
- **IMPACT:** Заказ уходит с опцией доставки, которую пользователь не выбирал: на вкладке Boxberry radio-список пуст, а итог включает стоимость СДЭК; в режиме ПВЗ deliveryInfo (строка 122 предпочитает selectedOption) записывает «[СДЭК] … ₽», и итог прибавляет курьерскую стоимость к заказу самовывоза. Сервер стоимость доставки в TotalAmount не включает, так что вред = неверный отображаемый итог + неверный метод/цена доставки в комментарии заказа, по которому идёт фулфилмент.
- **FIX:** В коллбеке fetch выбирать первую опцию, соответствующую текущему deliveryMethod (или хранить опции в state и выводить selectedOption через useMemo от deliveryMethod+deliveryOptions); убрать eslint-disable, сделав выбор полностью derived; в handleSubmit строить deliveryInfo от deliveryMethod, а не от truthiness selectedOption.

#### H12. `client/src/components/sections/ContactSection.tsx:17` — Формы заявок показывают успех при HTTP 4xx/5xx — сырой fetch без проверки response.ok
- **TRIGGER:** Сабмит контактной формы (или ConsultationSection.tsx:15) при ответе API 400/500: `fetch()` реджектится только на сетевой сбой, так что try-блок завершается и `setSubmitted(true)`/`setSent(true)` срабатывают на любом статусе.
- **IMPACT:** «Спасибо»/«Заявка отправлена» при несохранённой заявке — **тихая потеря лидов** на прод-сайте. `submitError` в ContactSection — фактически мёртвый код (достижим только при обрыве сети); у ConsultationSection error-UI нет вовсе (пустой catch — ноль обратной связи даже при сетевом сбое).
- **FIX:** Заменить сырой fetch на существующий `api.inquiries.submit()` (services/api.ts уже бросает на `!response.ok`), сохранить путь catch → setSubmitError; добавить error-ветку в ConsultationSection.

#### H13. `client/src/components/sections/AudienceSection.tsx:72` — Секция «Подходит каждому» на главной рендерится белым текстом на белом фоне
- **TRIGGER:** Секция использует `bg-gradient-hero`, который legacy-compat блок (index.css:461, проверено в собранном dist CSS) переопределяет в `background: var(--color-bg)` = #FFFFFF, тогда как контент стилизован под тёмную тему: SectionHeading light (заголовок text-white, описание text-white/65), тайтлы карточек text-white, описания text-white/30, границы border-white/[0.06].
- **IMPACT:** Целая секция прод-главной невидима/нечитаема — заголовок, шесть карточек аудиторий и описания рендерятся white-on-white; слабо видны только бледные иконки #C8DDE8. Та же legacy-alias причина делает невидимыми hover/active-состояния MobileMenu.tsx:59 и AddressInput.tsx:99 (`bg-light-gray` = #FFFFFF) — там только потеря подсветки.
- **FIX:** Либо дать секции настоящий тёмный фон (bg-ink / var(--color-ink)), либо убрать light-проп и заменить text-white/*, border-white/* на светлые токены (text-ink, text-muted, border-line); перемапить `--color-light-gray` на реальный серый (#EBF0FA) или заменить его использования.

#### H14. `client/src/components/sections/WhatIsSection.tsx:128` — Lazy three.js-чанк без error boundary: сбой загрузки чанка размонтирует всё SPA
- **TRIGGER:** `lazy(() => import('../three/Chitosan3D'))` реджектится: у пользователя открыт SPA, push в main передеплоивает и **удаляет** старые хэшированные чанки (deploy.yml:39 `rm -rf wwwroot/assets` перед копированием), пользователь доскролливает до WhatIsSection → старый URL чанка 404-ит; либо флейки-мобильная сеть. ErrorBoundary в client/src нет нигде (grep), rejection пролетает сквозь Suspense до корня.
- **IMPACT:** Всё React-дерево размонтируется — **белый экран** страницы, а не отсутствующая 3D-декорация; лечится только ручным refresh. Комментарий у HexChainFallback про «при ошибке» неверен — фоллбек покрывает только pending.
- **FIX:** Дешёво: `lazy(() => import('../three/Chitosan3D').catch(() => ({ default: HexChainFallback })))`. Лучше: маленький ErrorBoundary вокруг Suspense (и в идеале на корне приложения) с фоллбеком на HexChainFallback.

#### H15. `.github/workflows/deploy.yml:31` — Неатомарный деплой с молча проглатываемым сбоем восстановления конфига и без post-deploy верификации
- **TRIGGER:** Строки 25 и 31: `cp ... 2>/dev/null || true` для бэкапа/восстановления прод-конфига — если бэкап (строка 25) провалился (свежий сервер, отсутствующий файл, прерванный прошлый деплой), restore молча no-op'ится. После снятия appsettings.json с трекинга (фикс C1) publish без прод-конфига оставит сервис на inline-фоллбеке `Program.cs:26` — **публично видимом в репо дефолтном JWT-ключе**. `dotnet publish` пишет прямо в живой `/opt/EcoElement/publish` (без staging/symlink swap/rollback), `systemctl restart` не сопровождается health-пробой (хотя `/health` существует), `git pull` падает на грязном server tree.
- **IMPACT:** Рутинный сбой окружения даёт либо прод, подписывающий JWT общеизвестным ключом, либо полусобранную смесь версий (новые DLL + старый wwwroot) — при этом workflow рапортует зелёным, т.к. сбои замаскированы `|| true`.
- **FIX:** Вынести канонический прод-конфиг из publish-каталога (например `/opt/EcoElement/config/appsettings.json`, `install -m 600` в publish после сборки) + жёсткий гейт `test -s .../appsettings.json || exit 1` перед restart; publish в staging-каталог + атомарный symlink swap (или минимум `set -e` c явным rollback); `git fetch && git reset --hard origin/main` вместо pull; post-restart проба `curl -sf http://localhost:5050/health || (rollback && exit 1)`; `rsync --delete` для dist вместо `rm -rf wwwroot/assets`.

### 🟡 MEDIUM

#### M1. `src/EcoElement.Domain/Entities/Order.cs:10` — Системно анемичная доменная модель: все 11 сущностей — public-setter property bags без поведения и инвариантов
- **TRIGGER:** Любой код Application/Api мутирует доменное состояние напрямую: `Order.Status` свободно присваивается (Delivered → Pending возможен, state machine нет), `TotalAmount/BonusUsed/BonusEarned` без инварианта «total = sum(items) − bonus», `User.BonusBalance` может стать отрицательным, `Review.Rating` — неограниченный int, `OrderItem.Quantity/UnitPrice` принимают отрицательные, у `Promotion` нет проверки EndDate ≥ StartDate. Нет базового Entity/AggregateRoot, доменных событий, Value Objects (Email/Phone/Slug/деньги — сырые примитивы).
- **IMPACT:** Верификация: сервисный слой сегодня компенсирует все конкретные пути порчи (Rating клампится, Quantity ≤ 0 отклоняется, insufficient-bonus режектится, TotalAmount вычисляется) — реально незащищён только admin-only `UpdateStatusAsync` (любой переход статуса). Это системный design-долг с риском «одна пропущенная проверка в любом будущем endpoint = порча итогов/балансов/статусов»; прямо нарушает собственные конвенции репо (FORBIDDEN «Anemic Domain Model», мандат Rich Domain).
- **FIX:** Инкрементально обогатить самые рисковые агрегаты (без big-bang): (1) Order — private setters для Status/TotalAmount, `AddItem()`, `RecalculateTotal()`, `TransitionTo(OrderStatus)` → Result с картой допустимых переходов; (2) User — `CreditBonus/DebitBonus` → Result c BonusBalance ≥ 0; (3) Review — фабрика `Create(...)` → Result с Rating 1..5; (4) Promotion — фабрика с проверкой дат + `IsActiveOn(DateOnly)`. Минимальные sealed-record VO для Email/Slug где дёшево.

#### M2. `src/EcoElement.Domain/Interfaces/IBonusRepository.cs:9` — Мутация бонусного баланса смоделирована как репозиторная операция с двумя конкурирующими путями записи одного денежного поля
- **TRIGGER:** `AdjustUserBalanceAsync(int userId, decimal delta) → Task<bool>` против `IUserRepository.UpdateAsync(User)`, который персистит всего User включая тот же BonusBalance (`db.Users.Update` помечает все колонки; вызывается из AuthService на save/revoke токена и апдейте профиля). Конкурентный апдейт профиля, загруженный до Earn/Spend, пишет назад устаревший BonusBalance, молча откатывая корректировку при сохранившейся ledger-записи. Хуже заявленного: BonusRepository не enforce'ит неотрицательность вовсе (bool = только user-not-found), инвариант — check-then-act в Application, баланс и ledger — два раздельных SaveChanges, bool-результат отброшен во всех 3 call sites.
- **IMPACT:** Ledger (BonusTransaction) и User.BonusBalance могут молча рассинхронизироваться; инвариант «баланс не отрицателен» живёт вне домена; bool теряет причину сбоя (нарушение Result-конвенции).
- **FIX:** Сделать мутацию баланса доменным методом User (`DebitBonus/CreditBonus` → Result), порождающим и BonusTransaction; персистить через агрегат User одним SaveChanges; `AdjustUserBalanceAsync` удалить или минимум перевести на Result и задокументировать как единственный путь записи BonusBalance.

#### M3. `src/EcoElement.Application/Services/AuthService.cs:51` + `src/EcoElement.Infrastructure/Repositories/UserRepository.cs:16` + `src/EcoElement.Infrastructure/Auth/JwtTokenService.cs:38` — Refresh-токены генерируются, хранятся и ищутся в plaintext, без индекса по Users.RefreshToken
*(объединяет три находки: доменный контракт IUserRepository.cs:9, репозиторный lookup, генерация)*
- **TRIGGER:** Полная plaintext-цепочка верифицирована: `GenerateRefreshToken` возвращает сырой Base64 (64 случайных байта) → `AuthService.cs:51` сохраняет `user.RefreshToken = refreshToken` без хэширования → `UserRepository.cs:17` ищет `u.RefreshToken == refreshToken` full-scan'ом (индекса на колонке нет ни в raw-SQL схеме, ни в EF-модели — только IX_Users_Email). Срок жизни — 7 дней.
- **IMPACT:** Любой read-доступ к single-file `ecoelement.db` (бэкап, копия файла, SQLi где-либо) выдаёт живые 7-дневные bearer-сессии **всех** пользователей включая Admin — без какого-либо крэкинга; ротация не спасает. Нарушает собственное stack-правило проекта («SHA256 хэш перед хранением», FixedTimeEquals для токенов). Каждый `/api/auth/refresh` — table scan.
- **FIX:** Хранить SHA256(token); на refresh хэшировать предъявленный токен и искать по хэшу (`GetByRefreshTokenHashAsync`); добавить `CREATE UNIQUE INDEX IF NOT EXISTS` на хэш-колонку в DbSeeder. Существующие токены инвалидируются один раз — пользователи просто перелогинятся.

#### M4. `src/EcoElement.Application/Services/OrderService.cs:62` — Бонус списывается до сохранения заказа, с orderId=0 и без атомарности
- **TRIGGER:** `CreateAsync` зовёт `bonusService.SpendAsync(userId, dto.BonusToSpend, orderId: 0, ...)` на строке 62 — дебетует баланс и пишет BonusTransaction с OrderId=0 («Списание за заказ #0») — и только потом `orderRepository.AddAsync` (строка 71). Реальный id никто не бэкфиллит; транзакции нет (grep BeginTransaction по src — 0). Raw-SQL колонка OrderId — NULL без FK, так что 0 сохраняется молча.
- **IMPACT:** Spend-транзакция навсегда ссылается на заказ #0 (битый audit trail — воспроизводится на 100% каждого заказа с бонусами). Хуже: если AddAsync бросит после списания, баланс уже дебетован без компенсации — потеря денежного эквивалента. Конкурентные CreateAsync могут пере-списать (check-then-act не атомарен).
- **FIX:** Сначала персистить заказ, затем SpendAsync с `created.Id`; обернуть дебет + запись заказа + earn в одну DB-транзакцию; защитить мутацию баланса условным `UPDATE ... WHERE BonusBalance >= amount` с проверкой affected rows.

#### M5. `src/EcoElement.Application/Services/OrderService.cs:232` — N+1 lookup пользователей при маппинге admin-заказов
- **TRIGGER:** `MapToAdminDto` await'ит `userRepository.GetByIdAsync` на каждый заказ; вызывается в foreach в `GetAllAsync` (строка 153, непагинированный admin-список) и `GetDashboardAsync` (строка 185, ограничен 10). Верификация: `OrderRepository.GetAllAsync` **уже** делает `.Include(o => o.User)` — per-order запросы чисто избыточны, `order.User` уже загружен.
- **IMPACT:** Список из N заказов = N лишних DB-запросов только ради имени/email клиента; латентность admin-списка растёт линейно. Смягчено: SQLite in-process, путь admin-only.
- **FIX:** Тривиально: использовать уже загруженный `order.User` (или batch-загрузка distinct UserId → Dictionary как существующий productMap); `MapToAdminDto` становится синхронным.

#### M6. `src/EcoElement.Application/DTOs/InquiryDto.cs:3` + `src/EcoElement.Api/Endpoints/ReviewEndpoints.cs:18` — Анонимные POST /api/reviews и /api/inquiries принимают невалидированный неограниченный ввод
*(объединяет находки be-app-dtos и be-api)*
- **TRIGGER:** `InquiryService.CreateAsync` персистит DTO дословно и всегда возвращает Success; `ReviewService.CreateAsync` клампит только Rating, оставляя AuthorName/Text без проверок. Оба эндпоинта анонимны, без фильтров; `HasMaxLength` SQLite не enforce'ит, реальная схема — plain TEXT; пустая строка удовлетворяет NOT NULL; единственный лимит — дефолтные ~28–30 МБ тела Kestrel; rate limiting нет.
- **IMPACT:** Неаутентифицированный спам-вектор на прод: мусорные строки (пустые/мегабайтные) загрязняют админ-панель и SQLite-файл. Смягчено: отзывы создаются `IsApproved=false`, публично не видны. Контраст: у admin-ввода блога `Validate()` есть — публичные анонимные эндпоинты остались незащищённым исключением.
- **FIX:** Inline-Result-валидация в InquiryService/ReviewService: непустые Name/Phone/AuthorName/Text, лимиты длины (Name/AuthorName ~100–128, Message/Text ~2000–4000), базовая форма телефона/email; per-IP rate limiting на оба эндпоинта.

#### M7. `src/EcoElement.Application/DTOs/OrderDto.cs:54` — Enum-типизированные write-DTO принимают неопределённые числовые значения — нигде нет Enum.IsDefined
- **TRIGGER:** `PUT /api/admin/orders/{id}/status` с `{"status":99}` — `UpdateOrderStatusDto.Status` биндит любой int (JsonStringEnumConverter не сконфигурирован, grep IsDefined/TryParse по src — 0), `OrderService.cs:164` присваивает как есть. Та же дыра: `AdminCreateProductDto.Category`, `UpsertBlogArticleDto.Category`.
- **IMPACT:** Мусорные enum-значения персистятся в SQLite без пути очистки; read-DTO отдают `Status = "99"`, ломая фильтры/лейблы статусов SPA и админ-дашборды. Смягчено: эндпоинты admin-only.
- **FIX:** В каждом сервисе: `Enum.IsDefined(status)` / `Enum.IsDefined(dto.Category)` → `Result.Failure("Недопустимый статус/категория")` до персиста.

#### M8. `src/EcoElement.Infrastructure/Persistence/DbSeeder.cs:39` — Сид продуктов/отзывов/сертификатов гейтится одним Products.AnyAsync с захардкоженными Review.ProductId
- **TRIGGER:** Все продукты удалены через админку (реальный hard-delete существует), затем рестарт (systemd рестартует на каждом деплое): сид-блок перезапускается, AUTOINCREMENT даёт продуктам Id 15–28, а Reviews хардкодят ProductId 1/3/4/7/13. На fresh-схеме (EnsureCreated, FK enforced) `SaveChangesAsync` бросает **на буте до app.Run** — падение всего API; на legacy raw-SQL схеме — тихие 5 orphan-отзывов + 2 дубля сертификатов (у сертификатов своего гейта нет, в отличие от blog/site-texts).
- **IMPACT:** Boot-time crash всего API либо молча битые сид-данные; сидинг не идемпотентен по entity-set, как требует конвенция.
- **FIX:** Гейтить каждый entity set собственным AnyAsync; связывать отзывы с продуктами через навигационные свойства (`Review.Product = productInstance`) в одном графе, чтобы EF назначил реальные FK.

#### M9. `src/EcoElement.Infrastructure/Repositories/BlogArticleRepository.cs:30` — Фильтрация по тегам материализует все опубликованные статьи (включая ContentHtml-блобы) для client-side фильтра и пагинации
- **TRIGGER:** Любой `/api/blog` запрос с tag-фильтром: `GetPublishedAsync` грузит ВСЕ опубликованные статьи с полным ContentHtml в tracked-память, затем фильтрует и пагинирует в LINQ-to-objects; `GetPublishedCountAsync` повторяет full-scan для count (но проецирует только Tags — работа не буквально удваивается). Путь без тега пагинирует в SQL — регрессия tag-специфична.
- **IMPACT:** O(все статьи) память и I/O на каждый запрос горячего публичного пути — импортированные статьи несут большие HTML-тела; деградация растёт с блогом. LOCKED-хранение Tags как JSON объясняет непереводимость предиката в SQL, но не оправдывает загрузку полных сущностей.
- **FIX:** Префильтровать в SQL по JSON-колонке (`EF.Functions.Like` по хранимому JSON или json_each через raw SQL) до Skip/Take; минимум — проекция без ContentHtml, как уже делает `GetPublishedTagsAsync`.

#### M10. `src/EcoElement.Infrastructure/Repositories/ProductRepository.cs:50` — DeleteAsync заказанного продукта отдаёт DbUpdateException вместо Result
- **TRIGGER:** Админ удаляет продукт, присутствующий в OrderItem: FK сконфигурирован `DeleteBehavior.Restrict` → SaveChangesAsync бросает DbUpdateException; `AdminEndpoints.cs:99` await'ит без обработки, глобального exception handler нет — голый HTTP 500. (На legacy raw-SQL таблице OrderItems без FK тот же вызов молча осиротит строки — смягчено snapshot-колонками ProductName/UnitPrice.)
- **IMPACT:** Рутинное ожидаемое админ-действие = необработанный 500 в проде — прямое нарушение правила «Result вместо исключений для ожидаемых сбоев», со схемо-зависимым расхождением поведения.
- **FIX:** `DeleteAsync` → Result: сначала `db.OrderItems.AnyAsync(i => i.ProductId == id, ct)` → доменная ошибка (или soft-delete `IsAvailable=false`), маппинг в 409/400 на эндпоинте.

#### M11. `src/EcoElement.Infrastructure/Delivery/BoxberryService.cs:82` — Lookup города скачивает весь список городов страны на каждый запрос и матчит подстрокой не тот город
- **TRIGGER:** `GetCityCodeAsync` тянет `ListCities&CountryCode=643` (тысячи городов, MB-масштаб JSON) без кэша (grep IMemoryCache по src — 0; сервис transient) — по разу на `CalculateAsync` И на `GetPickupPointsAsync`, т.е. дважды на один checkout-флоу. Матчинг `name.Contains(cityName)` возвращает первое вхождение: «Киров» может резолвиться в Кировск/Кирово-Чепецк в зависимости от порядка API.
- **IMPACT:** Мегабайты скачиваются и линейно сканируются на каждый расчёт доставки (латентность + аллокации); покупателям могут котироваться тарифы и ПВЗ **не того города**.
- **FIX:** Кэшировать список городов в IMemoryCache с многочасовым TTL; матчить сначала точно (OrdinalIgnoreCase equality), затем StartsWith — никогда голый Contains.

#### M12. `src/EcoElement.Infrastructure/Delivery/YandexDeliveryService.cs:114` — Неизвестные города молча тарифицируются как Москва
- **TRIGGER:** `GetCityCoordinates` фоллбечит на координаты Москвы для любого города вне захардкоженного 24-городового словаря; реальное имя города всё равно уходит как `fullname`, но маршрут — Новосибирск→Москва. Словарь пересоздаётся на каждый вызов (должен быть `static readonly FrozenDictionary` по stack-конвенции).
- **IMPACT:** Покупатель во Владимире/Калининграде видит цену доставки, посчитанную для Москвы, как цену до своего города — неверная цена на checkout, неверная маржа. Смягчено: касается только Yandex-опции для городов вне топ-24; CDEK/Boxberry считаются независимо.
- **FIX:** Возвращать null для неизвестных городов и пропускать Yandex-квоту (`[]`) вместо угадывания; словарь — в `private static readonly FrozenDictionary<string, float[]>`. Долгосрочно — геокодинг.

#### M13. `src/EcoElement.Infrastructure/Delivery/YandexDeliveryService.cs:69` — Culture-sensitive decimal.TryParse строк цен API может молча дать цену 0
- **TRIGGER:** `decimal.TryParse(tp.GetString(), out var p)` (и `BoxberryService.cs:41`) используют текущую культуру. Под ru-RU (запятая-разделитель) строка «1234.56» не парсится → явный фоллбек в 0. Культуру ничто не пиннит (grep InvariantGlobalization/CultureInfo по src включая csproj — 0): решает LANG прод-хоста.
- **IMPACT:** В зависимости от локали прод-хоста опции доставки рендерятся с ценой 0 — «бесплатная доставка», которой нет. Тихо, environment-зависимо, невидимо в тестах под invariant culture.
- **FIX:** `decimal.TryParse(s, NumberStyles.Number, CultureInfo.InvariantCulture, out var p)` в обоих местах.

#### M14. `src/EcoElement.Infrastructure/Delivery/YandexDeliveryService.cs:75` — Голый catch {} проглатывает cancellation и скрывает перманентную поломку интеграции
- **TRIGGER:** Всё тело `CalculateAsync` обёрнуто в `catch { }` без фильтра и логирования: глотает OperationCanceledException (отменённый запрос «успешен» с `[]`) и любое JSON-shape исключение (`tp.GetString()` бросит InvalidOperationException, если total_price придёт числом). Плюс тихий `return []` на не-2xx — истёкшие креды не оставляют ни следа в логах ни одним путём.
- **IMPACT:** Смена формата ответа Yandex или истечение кредов = провайдер молча исчезает из checkout навсегда с нулевой диагностикой; cancellation не пропагируется через эту ветку Task.WhenAll.
- **FIX:** `catch (Exception ex) when (ex is not OperationCanceledException) { logger.LogWarning(ex, "Yandex delivery quote failed for {City}", cityName); }` — инжектить `ILogger<YandexDeliveryService>` через primary constructor.

#### M15. `src/EcoElement.Infrastructure/Parsing/BlogArticleParser.cs:59` — Неограниченная буферизация ответа и scheme-only валидация URL в admin-импорте блога (SSRF + memory spike)
- **TRIGGER:** Валидация URL проверяет только http/https — fetch спокойно пойдёт на localhost:5050, 169.254.x.x, интранет-хосты (SSRF; смягчено admin-only auth; дефолтный AllowAutoRedirect добавляет redirect-based SSRF). `ReadAsStringAsync` буферизует всё тело без `MaxResponseContentBufferSize` (до ~2 ГБ строкой), и Title/H1/Description регэкспы бегут по полному нелимитированному тексту — 200k-кэп PageContentExtractor применяется только позже.
- **IMPACT:** Multi-сотни-МБ ответ от враждебного/сломанного источника аллоцирует весь payload строкой (LOH-давление / OOM на маленьком co-deployed прод-хосте) и кормит неограниченным вводом бэктрекинговые регэкспы.
- **FIX:** В `AddHttpClient<BlogArticleParser>` установить `MaxResponseContentBufferSize = 5 * 1024 * 1024`; резать html до кэпа перед любым регэкспом; опционально режектить literal-IP и приватные диапазоны до fetch.

#### M16. `src/EcoElement.Infrastructure/Parsing/PageContentExtractor.cs:19` — Бэктрекинговые регэкспы по attacker-influenced HTML без match-таймаута
- **TRIGGER:** `NoiseBlockRegex` сочетает Singleline lazy `.*?` с backreference `</\1>` (backreference исключает NonBacktracking-движок): на HTML с незакрытыми `<nav`/`<form`/`<aside` каждый неудачный матч сканирует до конца ввода → O(n²) на 200 KB кэпе. Мета-тег-паттерны с двойным `[^>]*` — те же квадратичные углы. Ни один `[GeneratedRegex]` не задаёт matchTimeout (grep — 0); хуже заявленного: parser-side регэкспы бегут по **необрезанному** телу вообще без кэпа.
- **IMPACT:** Крафтовая страница при admin-импорте жжёт секунды (потенциально больше через некэпнутый путь) синхронного, непрерываемого CancellationToken'ом CPU на единственном общем прод-хосте — деградация, видимая checkout'у.
- **FIX:** `matchTimeoutMilliseconds: 2000` в каждый `[GeneratedRegex]` обоих parsing-файлов; ловить RegexMatchTimeoutException как parse-failure Result.

#### M17. `src/EcoElement.Api/Program.cs:66` — Нет глобального exception handler и AddProblemDetails — необработанные исключения уходят голым 500
- **TRIGGER:** Любое необработанное исключение в проде: сбой delivery-провайдера, DbUpdateException на дубликате Product.Slug из админки и т.п. Grep по src на UseExceptionHandler|AddProblemDetails|IExceptionHandler — 0; во всём src только 3 catch-блока; все 9 репозиториев зовут SaveChangesAsync без обработки.
- **IMPACT:** Клиент и админ-SPA получают пустой 500 без тела — фронтенд не может показать осмысленную ошибку; нет traceId для корреляции с OTLP-трейсами.
- **FIX:** `builder.Services.AddProblemDetails()` + `AddExceptionHandler<GlobalExceptionHandler>` (IExceptionHandler → ProblemDetails с traceId), `app.UseExceptionHandler()` первым в pipeline.

#### M18. `src/EcoElement.Api/Endpoints/AdminEndpoints.cs:50` — Admin CRUD продуктов обходит Application-слой: без валидации, дубликат slug = 500, наружу отдаются доменные сущности
- **TRIGGER:** POST/PUT `/api/admin/products` инжектят IProductRepository напрямую, конструируют/мутируют доменный Product в endpoint-слое и возвращают сырую сущность (строки 47, 68, 90), тогда как соседние эндпоинты того же файла идут через сервисы с Result.Match. Валидации нет (`required` не ловит пустые строки/отрицательный Price); POST с существующим slug нарушает unique-индекс → DbUpdateException → 500.
- **IMPACT:** Дубликат slug — ожидаемая админ-ошибка, но админка получает голый 500 вместо 400; нарушена Clean-Architecture-конвенция проекта; сериализация entity вместо DTO жёстко связывает API-контракт с доменной моделью (будущие поля entity молча попадут в API; Include(Reviews) даст цикл сериализации).
- **FIX:** Перенести CRUD в ProductService: Create/Update с inline-Result-валидацией (обязательные Name/Slug, Price ≥ 0, уникальность slug → Failure → 400 ProblemDetails), возврат ProductDto; endpoints — тонкие Match-обёртки.

#### M19. `src/EcoElement.Api/Endpoints/InquiryEndpoints.cs:10` — Заявки (inquiries) — write-only: ни один эндпоинт их не читает, админка их не видит
- **TRIGGER:** POST `/api/inquiries` пишет в таблицу, но чтения нет нигде: `IInquiryRepository` объявляет только AddAsync, InquiryService — только CreateAsync, AdminEndpoints не имеют inquiry-роута, DashboardDto заявок не включает; grep на Smtp/telegram/notif — 0, побочного канала уведомлений нет.
- **IMPACT:** Заявки клиентов прод-сайта уходят в «чёрную дыру» — увидеть их можно только открыв ecoelement.db вручную на сервере. Бизнес теряет лиды (данные сохранены, но невидимы).
- **FIX:** GET `/api/admin/inquiries` (список с пагинацией) в admin-группу + `InquiryService.GetAllAsync`/DTO; опционально счётчик новых заявок в DashboardDto.

#### M20. `src/EcoElement.Api/Endpoints/ProductEndpoints.cs:15` — Несогласованный контракт ошибок: Results.Problem (=500) vs анонимный { error } vs голые статусы; статус-коды нарушают семантику
- **TRIGGER:** Product/Review/Inquiry/Content маппят Failure в `Results.Problem(error)` — по умолчанию 500 для ожидаемых ошибок; Auth/Order/Blog/Admin возвращают ad-hoc `new { error }` с 400/404; login с неверным паролем — 400 вместо 401 (AuthEndpoints.cs:37); register — 200 вместо 201. Ноль TypedResults во всех Endpoints-файлах.
- **IMPACT:** Фронтенд вынужден парсить три разных формы ошибок; при появлении Failure-веток в Product/Review-сервисах клиенты получат 500 на валидационные ошибки (сегодня — латентная ловушка); OpenAPI-схема неточна.
- **FIX:** Единый маппер Result→HTTP (extension: Failure → TypedResults.Problem/ValidationProblem с корректным 400/404/401), перевод хендлеров на TypedResults и `Results<Ok<T>, ProblemHttpResult>`; login failure → 401, register → 201.

#### M21. `tests/EcoElement.Tests/EcoElement.Tests.csproj:13` — Ноль интеграционных тестов; Mvc.Testing + EFCore.InMemory — мёртвые preview-зависимости
- **TRIGGER:** `Microsoft.AspNetCore.Mvc.Testing` и `Microsoft.EntityFrameworkCore.InMemory` (10.0.0-preview.3) плюс ProjectReference на Api referenced, но не используются ни одним тест-файлом — WebApplicationFactory-тестов нет, так что auth-политики, Admin-гейт, SPA-fallback и endpoint-wiring не проверены.
- **IMPACT:** Stack-правило «Integration > Unit» инвертировано (0 интеграционных); preview-пакеты рядом с released EF Core 10.0.4 (skew латентен — NuGet унифицирует транзитивный EF); InMemory — не тот инструмент: SQLite `:memory:` соответствует реальному провайдеру и его relational-семантике.
- **FIX:** Либо smoke-suite на `WebApplicationFactory<Program>` (401/403 на admin-эндпоинтах, /health, один CRUD-roundtrip против SQLite `:memory:`), либо удалить три неиспользуемых reference; выровнять оставленные пакеты на released 10.0.x.

#### M22. `tests/EcoElement.Tests/Services/AuthServiceTests.cs:9` — Половина публичного API AuthService не покрыта, а expiry-тесты зависят от реальных часов
- **TRIGGER:** SaveRefreshTokenAsync, RevokeRefreshTokenAsync, UpdateProfileAsync, GetProfileAsync (4 из 8 публичных методов) — ноль тестов (grep подтверждён); expiry-тесты RefreshAsync строят офсеты от DateTime.UtcNow, потому что AuthService.cs:43 читает часы напрямую вместо TimeProvider (stack-правило: TimeProvider + FakeTimeProvider).
- **IMPACT:** Ротация и отзыв refresh-токена — auth-критичные мутации — без защиты; null-expiry краевой случай (`null < DateTime.UtcNow` = false → токен с null RefreshTokenExpiresAt рефрешится успешно) не запинен; clock-тесты блокируют будущие short-window тесты. Практическая достижимость null-edge низка (нужно out-of-band состояние БД).
- **FIX:** Тесты на 4 непокрытых метода (мутации RefreshToken/RefreshTokenExpiresAt и вызов UpdateAsync); тест null-expiry с решением о семантике; инжект TimeProvider в AuthService + FakeTimeProvider в тестах.

#### M23. `client/src/services/api.ts:68` — Нет нормализации ошибок — каждый сбой схлопывается в new Error(`HTTP ${status}`), серверное сообщение отброшено
- **TRIGGER:** Любой не-ok ответ: login с неверным паролем (401), валидационная ошибка (400 с телом), 500 — тело ответа никогда не читается на error-пути (также строки 60, 65 retry-ветки, где второй 401 несогласованно бросает 'HTTP 401' vs 'Unauthorized'). Сервер при этом шлёт осмысленные `{ error }`-тела — они выбрасываются.
- **IMPACT:** Формы показывают только «HTTP 400»/generic fallback (LoginPage показывает «Неверный email или пароль» на ЛЮБОЙ сбой, включая 500/сеть); серверные детали валидации недостижимы; вызыватели (useAuthStore.loadUser) не могут отличить auth-сбой от network/server без парсинга строк.
- **FIX:** `class ApiError extends Error { constructor(public status: number, public problem?: unknown) }`; на `!response.ok` — `await response.json()` (принимая application/problem+json) и throw ApiError с распарсенным detail; отдельный тип для сетевых сбоев.

#### M24. `client/src/services/api.ts:28` — Провал refresh чистит токены в localStorage, но не сбрасывает useAuthStore — UI остаётся «залогиненным» без сессии
- **TRIGGER:** `tryRefreshToken` проваливается mid-session (обе ветки удаляют оба токена), пока страница уже отрендерена из zustand-состояния: useAuthStore хранит `user != null, isAuthenticated: true` до полного перезагруза (loadUser выполняется один раз на mount).
- **IMPACT:** Несогласованное состояние: хедер/кабинет рендерятся как авторизованные, каждый последующий authed-вызов бросает 'Unauthorized', бонусы/заказы молча исчезают (CabinetPage глотает `.catch(() => {})`). Пользователь без видимого сигнала перелогиниться.
- **FIX:** На терминальном провале refresh звать `useAuthStore.getState().logout()` (или эмитить событие 'auth:expired', на которое подписан store, избегая циклического импорта) вместо голых removeItem.

#### M25. `client/src/store/useAuthStore.ts:52` — loadUser удаляет оба токена на ЛЮБУЮ ошибку, включая транзиентные network/server сбои
- **TRIGGER:** Загрузка приложения (App.tsx:42), пока API кратко недоступен (рестарт при деплое — а API и SPA co-deployed на одном хосте, флейки-мобильная сеть, 500): `api.auth.getProfile()` реджектится generic Error, голый catch убирает accessToken и refreshToken. Только настоящий 401 пробует refresh; 500/connection-refused минует refresh, и catch стора уничтожает ещё валидный refresh-токен.
- **IMPACT:** Валидный refresh-токен уничтожается транзиентным сбоем — пользователь перманентно разлогинен; особенно больно в окно systemd-рестарта после каждого прод-деплоя. Корневая причина сцеплена с отсутствием типизированных ошибок в api.ts.
- **FIX:** После появления ApiError чистить токены только при `err.status === 401`; на network/5xx — сохранять токены и ставить `{ isLoading: false }`, чтобы поздний retry мог успеть.

#### M26. `client/src/store/useCartStore.ts:7` — loadCart кастует JSON.parse в CartItem[] без проверки формы — не-массивный JSON роняет всё приложение на инициализации модуля
- **TRIGGER:** localStorage 'cart' содержит валидный JSON не-массив ("{}", "1", legacy-формат, другое приложение на том же origin — сайт на голом IP): JSON.parse успешен, catch не срабатывает, затем `initial.reduce(...)` бросает TypeError при создании стора — которое выполняется на этапе импорта модуля, до createRoot().render и любого error boundary. Self-heal `removeItem('cart')` не выполняется (throw вне try) — отравленный ключ персистентен. Хуже заявленного: валидный массив с неправильной формой элементов ([1]) тоже падает.
- **IMPACT:** Белый экран у затронутого пользователя при каждом визите до ручной очистки site data.
- **FIX:** Валидировать форму: `const parsed: unknown = JSON.parse(data); return Array.isArray(parsed) ? parsed.filter(i => typeof i?.quantity === 'number' && i?.product?.id != null) : []` (или Zod-схема по stack-конвенции), сохранив removeItem-фоллбек.

#### M27. `client/src/pages/CheckoutPage.tsx:59` — Promise.all делает расчёт доставки checkout all-or-nothing по трём провайдерам
- **TRIGGER:** Любой из `/delivery/calculate`, `/points/cdek`, `/points/boxberry` возвращает не-2xx (сетевой сбой/таймаут провайдера, CDEK OAuth-провал → 500 всего calculate) — Promise.all реджектится, и catch опустошает И deliveryOptions, И pickupPoints. Тот же паттерн на DeliveryPage.tsx:42 бланкует публичный калькулятор. (Уточнение верификации: «город неизвестен провайдеру» не реджектит — сервисы возвращают `[]`.)
- **IMPACT:** Один упавший провайдер бланкует все варианты доставки; не-pickup submit всегда падает валидацией («Выберите способ доставки») — checkout **полностью заблокирован** для всех на время сбоя одного стороннего API; самовосстанавливается после окна сбоя.
- **FIX:** `Promise.allSettled` с независимым потреблением fulfilled-результатов, чтобы остальные провайдеры оставались заказываемыми; per-provider уведомление об упавшем.

#### M28. `client/src/pages/ReviewsPage.tsx:70` — Системная конвенция пустого catch: упавшие API-вызовы рендерят вводящие в заблуждение empty states и тихие провалы мутаций
- **TRIGGER:** Любой rejected api-вызов: ReviewsPage.tsx:70 (сабмит отзыва), :54 (загрузка списка), CabinetPage.tsx:55-56 (заказы/бонусы), :75 (сохранение профиля), AdminPage.tsx:82/103 (смена статуса заказа / сохранение продукта). Даже не консистентная конвенция: соседние хендлеры AdminPage alert'ят.
- **IMPACT:** Чтения: сетевой сбой показывает «Пока нет отзывов. Будьте первым!» / «У вас пока нет заказов» — фактически ложные состояния. Записи: спиннер кончается, форма остаётся открытой без фидбека — отзыв/профиль выглядят принятыми, но потеряны; admin-сохранение продукта молча держит редактор открытым.
- **FIX:** Error-state на каждый fetch (паттерн ProductsPage/BlogPage уже есть) с отдельным сообщением; для мутаций — видимый submitError вместо пустых catch.

#### M29. `client/src/pages/ProductsPage.tsx:39` — Коллизия initial-sentinel: каталог показывает «Товары не найдены» вместо лоадера на первом маунте
- **TRIGGER:** Initial state `{ category: null }` равен initial activeCategory (null), поэтому `loading = catalogState.category !== activeCategory` = false до резолва первого fetch — empty-state ветка срабатывает на весь initial fetch.
- **IMPACT:** При каждом первом визите /products страница рендерит «Товары не найдены» на время initial fetch (секунды на медленных сетях) — магазин выглядит пустым. Sentinel-паттерн работает только для последующих переключений вкладок.
- **FIX:** Sentinel, не равный реальному фильтру (initial `undefined`, тип `ProductCategory | null | undefined`), или явный `status: 'idle' | 'loading' | 'loaded' | 'error'`.

#### M30. `client/src/pages/CheckoutPage.tsx:51` — loadingDelivery залипает в true (и переживают stale-опции), когда город очищен mid-fetch
- **TRIGGER:** Ввод города (≥2 символов), дебаунс сработал и `setLoadingDelivery(true)` выполнился, затем пользователь стирает ввод ниже 2 символов при fetch в полёте: cleanup ставит cancelled=true, resolve-путь пропускает `setLoadingDelivery(false)` (guard на cancelled), а re-run эффекта рано выходит на строке 51 без сброса чего-либо.
- **IMPACT:** «Расчёт стоимости...» рендерится бесконечно; deliveryOptions/selectedOption прежнего города переживают early return — stale-city курьерская опция остаётся выбранной и сабмитится (1-символьный остаток города проходит `required`).
- **FIX:** В ветке `city.length < 2` сбрасывать loadingDelivery(false), deliveryOptions([]), pickupPoints([]), selectedOption(null) до return; cancelled-guard оставить только для async-пути.

#### M31. `client/src/pages/CheckoutPage.tsx:301` — bonusToSpend клампится только в onChange — правки корзины после ввода позволяют over-cap бонус и отрицательный итог
- **TRIGGER:** Авторизованный пользователь ставит бонус в максимум (30% subtotal), затем удаляет позиции через CartSidebar (смонтирован глобально App.tsx:54, доступен и на /checkout): subtotal падает, bonusToSpend хранит старое значение; maxBonus пересчитывается, но state никто не переклампливает.
- **IMPACT:** Кнопка сабмита может показывать отрицательный итог («Оформить заказ — −200 ₽»), payload шлёт bonusToSpend выше 30%-кэпа; сервер корректно режектит (BonusService MaxSpendRate 0.30 против server-recomputed subtotal — финансовой потери нет), но клиентский catch отбрасывает серверное сообщение и показывает generic «Ошибка при оформлении заказа» — пользователь застревает без подсказки уменьшить бонус.
- **FIX:** Выводить `effectiveBonus = Math.min(bonusToSpend, maxBonus)` для отображения и payload, либо переклампливать bonusToSpend эффектом при уменьшении maxBonus.

#### M32. `client/src/components/sections/HeroSection.tsx:18` — «hidden lg:flex» у HudTag побеждён кастомной утилитой .hud-tag — HUD-теги рендерятся на мобильных
- **TRIGGER:** Любой viewport ниже lg: `.hud-tag { display:flex }` (index.css:352) объявлен в том же `@layer utilities`, что и Tailwind `.hidden`, но позже по порядку документа (проверено в собранном dist CSS: .hidden на offset 13234, .hud-tag на 57956) — при равной специфичности display:flex всегда бьёт display:none.
- **IMPACT:** Три absolute-позиционированных плавающих тега (Deep_Molecular_Purification и т.д.) наслаиваются на hero-изображение/текст на телефонах, захламляя первичный landing-viewport, который дизайн явно прятал. Связанная хрупкость: лишние `}}` на index.css:503 рано закрывают @layer utilities — .nav-link/.footer-link и последующие правила остаются unlayered (unlayered CSS молча перевешивает все Tailwind-утилиты).
- **FIX:** Убрать display из .hud-tag (flex-layout на внутренний элемент), или перенести в `@utility hud-tag` / `@layer components`, или спрятать собственным media query; починить лишнюю скобку на :503.

#### M33. `client/src/components/sections/ProductsSection.tsx:19` — Fetch данных главной глотает ошибки — пустая секция без сообщения и retry
- **TRIGGER:** `api.products.getAll()` реджектится (API down, 500, сеть) → `.catch(() => {})` отбрасывает; loading становится false и грид рендерит ноль карточек. Тот же паттерн в TestimonialsSection.tsx:11 (там мягче — секция просто исчезает).
- **IMPACT:** Флагманская секция «Наши продукты» на главной молча рендерится как заголовок с пустым гридом и одинокой кнопкой «Весь каталог» — выглядит, будто у магазина нет товаров.
- **FIX:** Error-state с коротким сообщением + retry (минимум — лог); AbortController/ignore-after-unmount флаг в cleanup эффекта.

#### M34. `client/src/components/sections/hero/Phase1Crab.tsx:121` — Весь каталог sections/hero/* (~630 строк) — мёртвый код, оставляющий фичу редактируемых текстов брошенной
- **TRIGGER:** Phase1Crab, Phase2Molecule, Phase3Cell и HeroPhaseIndicator нигде не импортируются (grep по client/src); HomePage использует HeroSection. Проверено end-to-end: Phase1Crab — **единственный** потребитель `useText()` во всём клиенте (hero.badge/title/titleAccent/description); живой HeroSection хардкодит весь текст; AdminPage выставляет вкладку редактирования Site Texts; DbSeeder сидит все четыре hero.* ключа.
- **IMPACT:** Правки hero-текстов админом **молча ничего не делают** в проде; App.tsx грузит тексты на буте без потребителя. Бандл не страдает (неимпортированные файлы не входят в module graph) — цена в сопровождении + тихо сломанной admin-фиче. Icons.tsx Pill/Drop — тоже неиспользуемые экспорты.
- **FIX:** Удалить четыре hero/*-файла (плюс неиспользуемые Pill/Drop) и подключить `useText()` в живой HeroSection для ключей, которые выставляет админка — либо убрать эти ключи из admin-списка текстов.

#### M35. `.github/workflows/deploy.yml:12` — Сторонний action с root-SSH-ключом запинен на плавающий тег, деплой выполняется под root
- **TRIGGER:** `uses: appleboy/ssh-action@v1` — мутабельный major-тег, не commit SHA. Action получает `secrets.SSH_PRIVATE_KEY` для `username: root` на прод-хосте. Перенаправленный тег (атака класса tj-actions/changed-files) эксфильтрует ключ = root на прод-сервере.
- **IMPACT:** Одно supply-chain событие в чужом репо эскалирует напрямую в полный root-компромисс production e-commerce хоста; нарушает собственную supply-chain конвенцию проекта. Требует предварительного компромисса upstream — hardening gap, не активная уязвимость.
- **FIX:** Запинить на полный commit SHA (`appleboy/ssh-action@<40-char-sha> # v1.x.y`) + Dependabot для github-actions; выделенный пользователь `deploy` с владением /opt/EcoElement и узким sudoers-правилом на `systemctl restart ecoelement`; отключить root SSH.

#### M36. `.github/workflows/deploy.yml:4` — Нет concurrency group — быстрые последовательные пуши гоняют перекрывающиеся деплои по одному серверному каталогу
- **TRIGGER:** Два пуша в main за несколько минут стартуют два параллельных deploy-джоба; оба SSH-ятся на 72.56.250.141 и перемежают `git pull`, `dotnet publish -o /opt/EcoElement/publish`, `rm -rf wwwroot/assets`, `systemctl restart` по одним путям. GitHub Actions по умолчанию не сериализует джобы между ранами; server-side lock (flock) отсутствует. Окно реалистично: многоминутный серверный npm ci + build; история репо показывает частые последовательные fix-пуши.
- **IMPACT:** Перемежающиеся записи дают смешанную версию publish-каталога (DLL рана A, фронтенд рана B) или restart посреди копирования — порченный прод-деплой, который ни один ран не детектит.
- **FIX:** На уровне workflow: `concurrency: { group: deploy-prod, cancel-in-progress: false }` — раны становятся в очередь.

---

## 4. Сквозные темы

1. **Секреты и креденшелы системно сломаны.** Прод-секреты в git-истории (C1), дефолтные админ-креды в сидере (H2), несолёный SHA256 для паролей (H1), plaintext refresh-токены (M3), секреты в world-readable /tmp при деплое (low). Один и тот же корень: отношение к секретам как к конфигу, а не к активу.

2. **Конвенции проекта декларированы, но не enforced там, где дороже всего.** Rich Domain (M1), Result вместо исключений (H6, M10, M20), inline-валидация (H3, M6), TimeProvider (M22, lows), AsNoTracking, rate limiting (H8), resilience на typed clients (H7) — все прописаны в собственных stack-правилах и все нарушены. Нет архитектурных тестов/анализаторов, которые бы их пиннили.

3. **Деньги без атомарности.** Бонусный ledger и баланс — два независимых SaveChanges без транзакций (H4), списание до заказа с orderId=0 (M4), два конкурирующих пути записи баланса (M2), TOCTOU на sufficiency-check. Любой сбой или конкуренция = тихая рассинхронизация денежного эквивалента.

4. **Checkout = AND всех внешних API, на обоих концах.** Бэкенд: Task.WhenAll без изоляции + без таймаутов (H6, H7) + сломанный кэш токена CDEK (H5). Фронтенд: зеркальный Promise.all (M27). Одна и та же ошибка проектирования — «все или ничего» — продублирована на двух уровнях стека.

5. **Культура тихого сбоя.** Пустые catch на фронте (M28, M33, H12), голый `catch {}` в Yandex-сервисе (M14), `|| true` в деплое (H15), проглоченный bool в BonusRepository, отсутствие exception handler (M17). Система спроектирована так, чтобы падать молча — от UI до CI.

6. **Хрупкая сессия на фронте.** Гонка refresh-ротации без single-flight (H10), уничтожение токенов на транзиентных ошибках (M25), несинхронизированный store (M24), отсутствие типизированных ошибок (M23) — четыре находки складываются в один сценарий: пользователь регулярно и необъяснимо разлогинивается.

7. **Тесты и CI не охраняют прод.** Денежный путь, endpoints, JWT, доставка, DbSeeder — не покрыты (H9); `dotnet test` вообще отсутствует в deploy-пайплайне; интеграционные зависимости мертвы (M21); один тест маскирует живой баг (low). Автодеплой на push в main при этом означает: любая регрессия едет прямо на 72.56.250.141.

8. **Дрейф и мёртвый код.** Raw-SQL схема против EF-модели (low), мёртвый hero-каталог со stranded-фичей текстов (M34), мёртвые preview-зависимости (M21), дубли DTO/маппингов (lows), три копии SHA256-хэширования. Кодовая база накапливает параллельные, несинхронизируемые версии одной правды.

---

## 5. Приоритетный план фиксов

**P0 — немедленно (безопасность прода):**
1. **Ротация всех секретов + untrack + чистка истории** (C1): `git rm --cached`, ротация JWT/CDEK/Boxberry/Yandex, `git filter-repo`, `appsettings.example.json`.
2. ⚡ **Гейт конфига в деплое** (H15, частично): `test -s appsettings.json || exit 1` перед restart + health-проба `curl -sf /health` — 4 строки в deploy.yml.
3. **PBKDF2/Argon2 для паролей + lazy rehash** (H1) и **админ-пароль из env/случайный** (H2) — одним PR через общий IPasswordHasher.
4. ⚡ **Хэшировать refresh-токены (SHA256) + unique-индекс** (M3) — двухстрочный фикс, пользователи просто перелогинятся.

**P1 — эта неделя (доступность checkout и сессий):**
5. ⚡ **Single-flight refresh на фронте** (H10) — модульный in-flight Promise, ~10 строк.
6. **Изоляция сбоев delivery**: try/catch-хелпер per-provider + `AddStandardResilienceHandler` с таймаутами 5–10 с (H6, H7) + фикс кэша CDEK-токена singleton'ом и инвертированного expiry (H5).
7. ⚡ **`Promise.allSettled` в CheckoutPage/DeliveryPage** (M27).
8. ⚡ **Rate limiting**: AddRateLimiter, жёсткая политика на /api/auth/*, умеренная на публичные POST и /api/delivery (H8).
9. ⚡ **Глобальный IExceptionHandler + AddProblemDetails** (M17) — и снимает половину «голых 500» из M10/M18/M20.
10. **Фикс checkout-гонок**: derived selectedOption от deliveryMethod (H11), сброс состояния при коротком городе (M30), effectiveBonus-кламп (M31).

**P2 — этот спринт (корректность и наблюдаемость):**
11. ⚡ **ContactSection/ConsultationSection через api.inquiries.submit()** (H12) и ⚡ **фикс white-on-white AudienceSection** (H13) и ⚡ **catch на lazy-импорт Chitosan3D / ErrorBoundary** (H14).
12. **Транзакция вокруг бонусов+заказа**: заказ → SpendAsync(created.Id) → атомарный `ExecuteUpdateAsync` c условием + единый SaveChanges для ledger+баланса (H4, M4, M2).
13. **Тесты денежного пути + CI-гейт**: OrderService (guest+bonus), идемпотентность DbSeeder на `:memory:`, ⚡ шаг `dotnet test` в deploy.yml (H9).
14. **Валидация публичного ввода**: Register/Review/Inquiry inline-Result + Enum.IsDefined на write-DTO (H3, M6, M7).
15. **ApiError на фронте** + различение 401/сеть в loadUser + logout() при терминальном refresh-провале (M23, M24, M25) + ⚡ shape-валидация корзины (M26).

**P3 — фоновая очистка:**
16. ⚡ `concurrency: deploy-prod` + SHA-пин ssh-action + non-root deploy (M35, M36); staging-каталог + symlink swap (H15 остаток).
17. Admin CRUD продуктов через ProductService + единый Result→HTTP маппер + TypedResults (M18, M20); GET /api/admin/inquiries (M19); Result у DeleteAsync (M10).
18. Инкрементальное обогащение домена: Order.TransitionTo, User.Credit/DebitBonus, Review.Create (M1); per-set гейты сидов (M8).
19. Кэш городов Boxberry + точный матчинг (M11), null вместо Москвы у Yandex (M12), ⚡ InvariantCulture-парсинг цен (M13), ⚡ лог вместо голого catch (M14), кэп буфера + regex-таймауты парсера (M15, M16).
20. Удалить мёртвый hero/* и подключить useText в HeroSection (M34); ⚡ фикс .hud-tag и лишней `}}` в index.css (M32); error-states вместо пустых catch (M28, M29, M33); чистка мёртвых test-зависимостей (M21, M22).

---

## 6. Приложение: Low-severity

### Понижено до Low верификацией (из основных проходов)

- `src/EcoElement.Application/DTOs/AdminProductDto.cs:5` — admin-эндпоинты продуктов сериализуют доменную сущность вместо response-DTO; «Create»-DTO двойного назначения. Связывание wire-контракта с EF-entity; audit-полей у Product нет — текущей утечки данных нет.
- `src/EcoElement.Infrastructure/Persistence/DbSeeder.cs:243` — raw-SQL bootstrap расходится с EF-моделью (нет FK/FK-индексов; 4 таблицы отсутствуют в upgrade-пути). Реально материализовалось один раз (BonusTransactions на проде без FK); заявленные крахи «no such table» недостижимы — исходный коммит уже содержал все таблицы.
- `src/EcoElement.Infrastructure/Repositories/ProductRepository.cs:19` — ни один read-запрос ни в одном репозитории не использует AsNoTracking; StringListComparer дополнительно deep-копирует ImageUrls/Tags на каждый tracked-объект. Гигиена/перф-чеклист, без пользовательского эффекта на текущем масштабе.
- `src/EcoElement.Infrastructure/Parsing/PageContentExtractor.cs:202` — FindBestBlock квадратичен и аллоцирует полный substring на кандидат-блок. Ограничено 200 KB кэпом и редким admin-импортом; фикс — span-based `Regex.Count`.
- `tests/EcoElement.Tests/Services/AuthServiceTests.cs:28` — `ExistsAsync(Arg.Any)` маскирует несоответствие нормализации email: check по raw email, store — lowercase. DB unique-индекс не даёт создать дубликат — реальный симптом: 500 вместо 400 на case-variant регистрации; «бонус-фарминг» не существует (welcome-бонус не вызывается из эндпоинтов).
- `tests/EcoElement.Tests/TestBuilders.cs:26` — тест-билдер дублирует прод-алгоритм хэширования байт-в-байт (третья копия — в DbSeeder). DRY-смелл тестового слоя; изменение ломает тест громко, не тихо.
- `tests/EcoElement.Tests/Common/ResultTests.cs:6` — вырожденные контракты Result<T> не запинены: `Failure(null!)` молча становится Success. Латентно: все 33 call sites передают литералы/защищены; добавить guard + тест.
- `client/src/components/ui/AddressInput.tsx:47` — автокомплит адреса без abort/sequence-guard (stale-ответы затирают новые), утечка debounce на unmount, запрещённый браузером User-Agent header. Wrong-city требует клика по видимо-устаревшей подсказке.
- `tests/EcoElement.Tests/EcoElement.Tests.csproj:13` — preview-пакеты (10.0.0-preview.3) рядом со стабильными GA в src; оба preview-пакета полностью не используются — латентная ловушка для будущих интеграционных тестов, не активный риск.

### Прочие Low (по участкам)

**Backend Domain:**
- `src/EcoElement.Domain/Interfaces/IOrderRepository.cs:9` — половина репозиториев возвращает `List<T>`, половина `IReadOnlyList<T>` из read-методов; стандартизовать на IReadOnlyList (только сигнатуры).
- `src/EcoElement.Domain/Entities/Order.cs:19` — `DateTime.UtcNow` в property-инициализаторах 7 сущностей ломает TimeProvider-тестируемость; SiteText.UpdatedAt при конструировании семантически неверен.
- `src/EcoElement.Domain/Interfaces/IContentRepository.cs:5` — один интерфейс агрегирует Certificate+Promotion; правило «active promotion» уехало из домена в Infrastructure — добавить `Promotion.IsActiveOn(DateOnly)`.

**Backend Application:**
- `src/EcoElement.Application/Services/SiteTextService.cs:8` — единственный сервис в обход Result-паттерна (голые List/Dictionary/Task).
- `src/EcoElement.Application/Services/ReviewService.cs:33` — нет полевой валидации отзыва/заявки (пересекается с M6; React экранирует при рендере — не stored XSS сегодня).
- `src/EcoElement.Application/Common/HtmlSanitizer.cs:24` — regex-санитайзер HTML принципиально обходим для импортированного контента; предпочесть DOM-парсящий санитайзер (verified publisher) или задокументировать trust assumption.
- `src/EcoElement.Application/DTOs/BlogDto.cs:5` — наследование `BlogArticleDto : BlogArticleListDto` (unsealed база) ничего не даёт и дублирует 15-полевой маппинг; STJ-полиморфическая ловушка.
- `src/EcoElement.Application/DTOs/OrderDto.cs:57` — AdminOrderDto дублирует 7 из 8 полей OrderDto, маппер копирует руками — новое поле = 4 места правки.
- `src/EcoElement.Application/DTOs/ProductDto.cs:9` — стиль DTO расколот (positional vs `required init`); 11 positional-параметров с соседними одинаково-типизированными строками; `DeliveryPointDto.Provider` дефолтится в "" вместо required.
- `src/EcoElement.Application/DTOs/ProductDto.cs:14` — response-DTO экспонируют мутабельный `List<T>`, алиасящий tracked-коллекцию EF-сущности (риск ложного UPDATE через ValueComparer); типизировать IReadOnlyList + копия при маппинге.
- `src/EcoElement.Application/DTOs/ReviewDto.cs:10` — wire-таймстампы как DateTime теряют UTC-Kind через SQLite → сериализация без 'Z' → SPA сдвигает время на офсет зрителя (+3ч в Москве); перейти на DateTimeOffset/SpecifyKind.

**Backend Infrastructure:**
- `src/EcoElement.Infrastructure/Persistence/DbSeeder.cs:13` — SeedAsync без CancellationToken на ~30 await'ах — нарушение «CancellationToken always» на единственном async-API файла.
- `src/EcoElement.Infrastructure/Persistence/AppDbContext.cs:112` — дублированные split-блоки конфигурации Review/User/Order в OnModelCreating — правка должна найти оба.
- `src/EcoElement.Infrastructure/Repositories/ReviewRepository.cs:38` — бизнес-логика в репозиториях: ApproveAsync мутирует доменное состояние; SiteTextRepository стампит UpdatedAt DateTime.UtcNow напрямую.
- `src/EcoElement.Infrastructure/Persistence/DbSeeder.cs:351` — EnsureColumnAsync строит ALTER TABLE конкатенацией строк; сегодня — константы, но сигнатура принимает произвольные строки (футган для инъекции в DDL) — whitelist-проверка идентификаторов.
- `src/EcoElement.Infrastructure/Parsing/PageContentExtractor.cs:158` — `new Uri(sourceUri, url)` может бросить UriFormatException внутри Try*-метода, роняя весь импорт статьи; заменить на `Uri.TryCreate(sourceUri, url, out uri)`.
- `src/EcoElement.Infrastructure/Auth/JwtTokenService.cs:33` — legacy JwtSecurityTokenHandler, пересборка SymmetricSecurityKey на каждый выпуск, `static RefreshTokenExpiry => DateTime.UtcNow.AddDays(7)` читается как константа, но меняется на каждом чтении и блокирует TimeProvider-тесты.
- `src/EcoElement.Infrastructure/Parsing/BlogArticleParser.cs:198` — сайт-специфичный 'nfo.ru' 404-фоллбек-хак захардкожен в генерик-парсере; вынести в конфиг или удалить.
- `src/EcoElement.Infrastructure/Delivery/CdekService.cs:34` — базовые URL CDEK/Yandex захардкожены per-request, Boxberry — из конфига: три конвенции на три сервиса, sandbox CDEK недостижим без правки кода; BaseAddress из конфигурации.

**Backend API:**
- `src/EcoElement.Api/Program.cs:87` — SPA-fallback перехватывает неизвестные /api/* → 200 с index.html вместо 404; фронтенд падает на парсинге HTML как JSON.
- `src/EcoElement.Api/Endpoints/OrderEndpoints.cs:20` — Location в 201 Created указывает на несуществующие маршруты (GET-by-id не замаплен для orders/reviews/inquiries).
- `src/EcoElement.Api/Endpoints/AdminEndpoints.cs:112` — approve несуществующего отзыва возвращает 200 OK (тихий no-op в ApproveAsync).
- `src/EcoElement.Api/Endpoints/AuthEndpoints.cs:14` — блок выпуска токенов продублирован трижды (register/login/refresh); извлечь IssueTokensAsync.
- `src/EcoElement.Api/Program.cs:22` — /health не проверяет БД; добавить AddDbContextCheck<AppDbContext>.
- `src/EcoElement.Api/ObservabilityExtensions.cs:6` — прикладной extension-класс в namespace Microsoft.Extensions.DependencyInjection (namespace-squatting).

**Backend Tests:**
- `tests/EcoElement.Tests/Infrastructure/BlogArticleParserTests.cs:72` — assert `Excerpt.Length <= 703` слабее реального 700-символьного инварианта; запинить точную длину.
- `tests/EcoElement.Tests/Infrastructure/BlogArticleParserTests.cs:13` — HttpClient создаётся per-test и не диспозится.
- `tests/EcoElement.Tests/Services/BonusServiceTests.cs:10` — GetBalanceAsync и округление earn (Math.Round на 999.99) не покрыты — клиентские денежные цифры.

**Frontend Core:**
- `client/src/store/useCartStore.ts:29` — totalItems/totalPrice как дублированное derived-состояние, пересчитываемое вручную в 4 мутаторах; хранить только items + селекторы.
- `client/src/App.tsx:48` — `MotionConfig reducedMotion="never"` принудительно игнорирует prefers-reduced-motion пользователя (WCAG 2.3.3); плюс Lenis без matchMedia-гейта.
- `client/src/App.tsx:25` — нет route-level code splitting: AdminPage (+AdminBlogPanel, ~1200 строк) и все 16 страниц статически в главном бандле; three.js при этом корректно lazy. `lazy()` для AdminPage/CheckoutPage/CabinetPage.
- `client/src/services/api.ts:132` — мёртвый экспорт api.auth.refresh; tryRefreshToken дублирует тот же запрос инлайн.
- `client/src/types/index.ts:174` — Order.status типизирован свободной string, а admin.updateOrderStatus шлёт число — нет общего OrderStatus-типа, зеркалящего backend-enum.

**Frontend Pages:**
- `client/src/pages/AdminPage.tsx:81` — post-mutation refetch'и без .catch — unhandled rejections, stale-таблица после успешного апдейта.
- `client/src/pages/LoginPage.tsx:49` — системные a11y-пробелы: label без htmlFor/id по всем формам, tab-кнопки без aria-pressed, аккордеоны без aria-expanded, StarRating без accessible name, auth-инпуты без autocomplete.
- `client/src/pages/BlogArticlePage.tsx:49` — getVideoEmbedUrl продублирован дословно в двух страницах; `hostname.includes('vk.com')` матчит 'evil-vk.com' — точный матч хостов + общий util.
- `client/src/pages/CheckoutPage.tsx:17` — префилл формы из auth-user захвачен один раз в useState-инициализаторе — на hard refresh залогиненный клиент получает пустые name/phone.
- `client/src/pages/admin/AdminBlogPanel.tsx:345` — loadArticles внутри try мутаций misattribute'ит сбои («Ошибка сохранения» при успешном сохранении); stale-closure спред формы после await.
- `client/src/pages/TechnologyPage.tsx:28` — страница бросает Tailwind-токены ради hex-констант и inline-styles — правки палитры (Pantone 503C) молча её минуют.
- `client/src/pages/DeliveryPage.tsx:140` — счётчик «Пункты выдачи · N» противоречит списку из slice(0, 10).

**Frontend Components:**
- `client/src/components/ui/ProductCard.tsx:62` — `{product.price && (...)}` рендерит литеральный «0» при price === 0.
- `client/src/components/ui/ProductCard.tsx:68` — интерактивная <button> внутри <Link> — невалидный HTML, хрупкая a11y.
- `client/src/components/layout/CartSidebar.tsx:21` — drawer корзины и мобильное меню без dialog-семантики, Escape и focus-management; CartSidebar не лочит body scroll.
- `client/src/components/sections/ContactSection.tsx:59` — label не ассоциированы с инпутами (нет htmlFor/id).
- `client/src/components/sections/HeroSection.tsx:31` — mousemove-хендлер гонит React-state: полный ререндер hero на каждое движение мыши; useMotionValue/CSS-переменная.
- `client/src/components/layout/Header.tsx:19` — деструктуризация целого стора вместо селекторов подписывает Header на несвязанные изменения.
- `client/src/components/sections/StatsSection.tsx:48` — RAF-цепочка AnimCounter без cleanup и считает кадры, не время (разная скорость на 60/144 Гц).
- `client/src/components/layout/ControlBar.tsx:20` — неперечисленные маршруты (/doctors) фоллбечат на подсветку «Главная» как активной.
- `client/src/components/layout/Footer.tsx:48` — декоративные мёртвые контролы со стилем интерактивных: соц-иконки и policy-«ссылки» ничего не делают.

**Cross-cutting:**
- `.github/workflows/deploy.yml:25` — прод-секреты копируются в world-readable /tmp (umask 0644) и остаются там после деплоя; staging под 0700 + rm после restore.
- `src/EcoElement.Infrastructure/EcoElement.Infrastructure.csproj:9` — версии пакетов дублированы по csproj с уже существующим дрейфом (JwtBearer 10.0.2 vs EF 10.0.4); нет Central Package Management и lock-файлов при том, что деплой рестор'ит пакеты на сервере на каждый push.
- `src/EcoElement.Infrastructure/EcoElement.Infrastructure.csproj:9` — Infrastructure референсит полный ASP.NET JwtBearer-пакет, используя только IdentityModel-типы; заменить прямой зависимостью System.IdentityModel.Tokens.Jwt.
- `.gitignore:4` — не покрыты SQLite-сайдкары (*.db-wal/*.db-shm/*.db-journal), publish/ и корневые *.log — один небрежный `git add -A` от коммита клиентских данных (паттерн, уже случившийся с appsettings.json).
- `.gitignore:30` — ноль документации в репо: нет корневого README, CLAUDE.md untracked, client/README.md сознательно gitignored — LOCKED-ограничения существуют только на одной рабочей станции.
- `client/eslint.config.js:14` — ESLint на стоковой строгости Vite-шаблона: без type-aware правил (`recommendedTypeChecked`/projectService), ecmaVersion 2020 ниже compile-target ES2022 — floating promises в checkout/auth проходят lint.

---

## 7. Статус устранения

Устранено в ветке `fix/audit-p0-p1` (2026-07-12); сводка — в [AUDIT-SUMMARY.md](AUDIT-SUMMARY.md). Build 0 ошибок, 55/55 тестов.

| Находка | Статус | Коммит |
|---|---|---|
| C1 · Секреты в git (`appsettings.json` отслеживался) | ✅ untrack + Example; **осталось вручную: ротация + очистка истории** | `b2aebbe` |
| Unsalted SHA-256 пароли + дефолтные admin-креды | ✅ PBKDF2 + legacy-апгрейд + admin из конфига | `c3b3749` |
| Один провайдер доставки роняет `/calculate` (500) + нет таймаутов | ✅ per-provider isolation + таймаут | `cac54cf` |
| Bonus-flow без транзакции (`AdjustUserBalance` не атомарен) | ✅ `IUnitOfWork`, реальный `orderId` | `76dafda` |
| Нет rate-limit + валидации Register-DTO | ✅ rate limiter + валидация email/пароль | `f3f2837` |
| Refresh-гонка (нет single-flight) + false-success форм | ✅ single-flight + `ApiError` | `7b00e72` |
| Невидимая white-on-white секция + каталог opacity | ✅ `bg-gradient-dark` + гейт монтирования | `bc7d7d4` |
| `/health` без чеков + необёрнутый DbSeeder + деплой без `set -e` | ✅ DB-healthcheck + обёртка + fail-fast деплой | `7ce596d` |
| lazy-chunk без error boundary / битые картинки | ⏸ частично (broken-image fallback `95458f3`); ErrorBoundary — отложено |
| Анемичная доменная модель, покрытие тестами, единый error-contract | ⏸ отложено (крупный рефакторинг вне хотфикс-сессии) |
| NuGet CVE (SQLitePCLRaw/OpenApi high) | ⏸ отложено — транзитивы, фиксы = мажорные скачки, несовместимые с .NET 10 |

---

## 8. Отклонено верификацией

- `src/EcoElement.Infrastructure/Delivery/BoxberryService.cs` — «Boxberry API token утекает в логи и OTLP через query string»: token-in-query — штатная схема авторизации самого Boxberry API, а заявленный путь утечки в логи/OTLP-телеметрию не подтвердился как дефект кода проекта.
- `client/src/services/api.ts` — «Fetch-слой без AbortSignal делает возможными stale-response гонки»: фактическое ядро верно (request() действительно не экспонирует AbortSignal), но заявленный дефект не материализуется — гонок, требующих отмены, на текущих потребителях не возникает.

---

*Отчёт сгенерирован в рамках code-quality прохода deep-project-audit. Функциональный и UI/UX проходы — отдельными отчётами.*
