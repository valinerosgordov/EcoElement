using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Persistence;

public static partial class DbSeeder
{
    public static Task EnsureEmailSchemaAsync(AppDbContext db) => db.Database.ExecuteSqlRawAsync("""
        CREATE TABLE IF NOT EXISTS "EmailNotificationSettings" (
            "Id" INTEGER NOT NULL PRIMARY KEY, "Enabled" INTEGER NOT NULL DEFAULT 0,
            "RecipientsJson" TEXT NOT NULL, "ActivationUtc" TEXT NULL,
            "RecipientActivationJson" TEXT NOT NULL DEFAULT '{{}}');
        INSERT OR IGNORE INTO "EmailNotificationSettings" ("Id", "Enabled", "RecipientsJson", "RecipientActivationJson")
            VALUES (1, 0, '["Ecoelement@inbox.ru"]', '{{}}');
        CREATE TABLE IF NOT EXISTS "OrderEmailDeliveries" (
            "Id" INTEGER NOT NULL CONSTRAINT "PK_OrderEmailDeliveries" PRIMARY KEY AUTOINCREMENT,
            "OrderId" INTEGER NOT NULL, "EventType" TEXT NOT NULL, "Recipient" TEXT NOT NULL,
            "Subject" TEXT NOT NULL, "Body" TEXT NOT NULL, "Status" TEXT NOT NULL,
            "Attempts" INTEGER NOT NULL, "CreatedAt" TEXT NOT NULL,
            "SentAt" TEXT NULL, "NextAttemptAt" TEXT NULL, "LeaseUntil" TEXT NULL,
            "LeaseToken" TEXT NULL, "LastError" TEXT NULL,
            FOREIGN KEY ("OrderId") REFERENCES "Orders" ("Id") ON DELETE CASCADE);
        CREATE UNIQUE INDEX IF NOT EXISTS "IX_OrderEmailDeliveries_OrderId_EventType_Recipient"
            ON "OrderEmailDeliveries" ("OrderId", "EventType", "Recipient");
        CREATE INDEX IF NOT EXISTS "IX_OrderEmailDeliveries_Status_NextAttemptAt"
            ON "OrderEmailDeliveries" ("Status", "NextAttemptAt");
        """);
}
