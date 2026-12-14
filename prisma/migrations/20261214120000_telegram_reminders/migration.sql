-- Additive: Telegram appointment reminders. Older versions ignore the new column and enum value.
ALTER TABLE `Patient` ADD COLUMN `telegramChatId` VARCHAR(191) NULL,
    ADD COLUMN `telegramLinkedAt` DATETIME(3) NULL;

CREATE INDEX `Patient_telegramChatId_idx` ON `Patient`(`telegramChatId`);

ALTER TABLE `AppointmentReminder` MODIFY `reminderType` ENUM('SMS', 'EMAIL', 'WHATSAPP', 'TELEGRAM') NOT NULL;
