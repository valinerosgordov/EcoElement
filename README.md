# EcoElement

Интернет-магазин с каталогом, гостевым оформлением заказа, личным кабинетом, бонусами, промокодами и административной панелью. Интеграции: оплата через YooKassa, доставка через СДЭК и локальная доставка Яндексом, уведомления о заказах по SMTP. Тексты, статьи и товары редактируются в административной панели.

## Архитектура

- **Backend:** .NET 10, ASP.NET Core Minimal API, EF Core, SQLite. Проекты `Domain` → `Application` → `Infrastructure`; `Api` собирает приложение и публикует endpoints.
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Zustand; исходники в `client`.
- **Развёртывание:** один ASP.NET Core host обслуживает API и собранную SPA из `wwwroot`. Nginx завершает HTTPS и проксирует запросы приложению.
- **Данные:** схема SQLite создаётся и обновляется идемпотентным bootstrap-кодом `DbSeeder`, без EF migrations. База, загруженные файлы и серверная конфигурация хранятся отдельно от исходников.
- **Тесты:** backend — xUnit и Microsoft Testing Platform в `tests/EcoElement.Tests`; frontend — Node test runner в `client/tests`.

## Локальный запуск

Нужны .NET SDK 10 и Node.js 22.13 или новее с npm.

Создайте локальный `src/EcoElement.Api/appsettings.json` по структуре [шаблона конфигурации](src/EcoElement.Api/appsettings.Example.json). Задайте собственные ключ JWT и данные первоначального администратора. Значения интеграций задаются для конкретного окружения; без них соответствующие операции недоступны. Файл с реальными значениями не должен попадать в Git.

Из корня репозитория:

```sh
dotnet restore EcoElement.slnx
dotnet run --project src/EcoElement.Api
```

В отдельном терминале:

```sh
cd client
npm ci
npm run dev
```

Откройте `http://localhost:5173`. Vite проксирует API на `http://localhost:5050`. При первом запуске backend создаёт локальную базу и начальные данные.

## Проверки и сборка

Из корня:

```sh
dotnet build EcoElement.slnx
dotnet run --project tests/EcoElement.Tests -- --no-progress
dotnet publish src/EcoElement.Api/EcoElement.Api.csproj -c Release -o publish
```

Из `client`:

```sh
npm run lint
npm test
npm run build
```

Frontend-сборка появляется в `client/dist`; для совместного запуска её содержимое размещается в `wwwroot` опубликованного API. В CI эти шаги выполняет workflow.

## Конфигурация окружения

Настройки читаются из конфигурации ASP.NET Core. В переменных окружения разделитель `:` заменяется на `__`, например `Jwt__Key`.

| Раздел / ключ | Назначение |
| --- | --- |
| `ConnectionStrings:Default` | Путь к SQLite; процессу нужны права записи в каталог базы. |
| `Jwt:Key`, `Jwt:Issuer`, `Jwt:Audience` | Подпись и проверка токенов авторизации. |
| `Admin:Email`, `Admin:Password` | Первоначальный административный аккаунт. |
| `Cors:AllowedOrigins`, `AllowedHosts` | Разрешённые origin и имена хостов окружения. |
| `Proxy:Enabled` | Обработка forwarded headers при работе за настроенным reverse proxy. |
| `Media:Path` | Внешний каталог материалов, доступных по `/media`. |
| `YooKassa:ShopId`, `SecretKey`, `PublicBaseUrl`, `VatCode` | Доступ к эквайрингу, публичный адрес сайта и настройки чеков; подробности в документации оплаты. |
| `Cdek:ClientId`, `ClientSecret`, `ShipmentEnabled`, `ShipmentPoint`, `OriginCityCode`, `Sender` | Доступ к СДЭК, включение создания отправлений, пункт сдачи и данные отправителя. |
| `YandexDelivery:Token`, `Origin:City`, `Origin:Address`, `Origin:Longitude`, `Origin:Latitude` | Локальная курьерская доставка Яндексом и координаты склада отправления. |
| `Email:SmtpHost`, `Port`, `UserName`, `Password`, `FromAddress`, `FromName` | SMTP-отправка; текущая реализация использует порт 587 с STARTTLS. |
| `Observability:OtlpEndpoint` | Адрес OTLP collector, если используется сбор телеметрии. |

Получатели уведомлений и включение рассылки задаются в административной панели. Для работы почты необходимы действующие SMTP-реквизиты и проверка отправки в целевом окружении. Наличие настроек само по себе не подтверждает доставку писем.

Отправления СДЭК создаются после подтверждённой оплаты при включённой интеграции. Покупатель оплачивает доставку вместе с заказом. Текущая настройка упаковки: один заказ — одна коробка, 1000 г и 10 × 10 × 10 см.

## Перенос и публикация

Production: `https://eco-element10.ru`, сервер `129.101.113.21` (Ubuntu 26.04). Приложение размещается в `/opt/eco/app`, база — `/opt/eco/data/ecoelement.db`; systemd-сервис `eco-api` слушает `127.0.0.1:5050` за Nginx.

При переносе действующего магазина сохраните его конфигурацию, базу и пользовательские файлы; проверьте пути и настройки для нового сервера. Для отдельного нового окружения создайте собственную конфигурацию и секреты. Сервер, права доступа, systemd, Nginx и каталоги данных подготавливаются до первого deployment.

В настройках нового GitHub-репозитория задайте:

| Тип | Имя | Назначение |
| --- | --- | --- |
| Actions secret | `SSH_PRIVATE_KEY` | Закрытый SSH-ключ пользователя развёртывания. |
| Actions variable | `DEPLOY_HOST` | Адрес целевого сервера. |
| Actions variable | `DEPLOY_USER` | SSH-пользователь развёртывания. |

В новом репозитории deployment пропускается, пока не заданы обе переменные `DEPLOY_HOST` и `DEPLOY_USER`. Для успешного подключения также необходим secret `SSH_PRIVATE_KEY`. Перед их настройкой проверьте [workflow](.github/workflows/deploy.yml), адрес назначения и серверные пути.

Публикация запускается при push в `main` или вручную. Workflow собирает артефакты, сохраняет существующую серверную конфигурацию и пользовательские файлы, переключает приложение и проверяет `/health`, каталог товаров и защиту профиля от анонимного доступа. При неудаче возвращает предыдущую сборку. Он не создаёт первоначальную production-конфигурацию.

При переносе отдельно сохраните и восстановите базу SQLite, загруженные изображения и внешний каталог материалов. Исходники в Git не заменяют резервную копию этих данных.

- [Развёртывание, серверные каталоги и резервное копирование](deploy/README.md).
- [YooKassa: конфигурация, webhook и проверка оплаты](deploy/PAYMENTS.md).
- [Откат и восстановление](ops/ROLLBACK.md).
