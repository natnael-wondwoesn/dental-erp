-- Additive only: two new tables for the HMS (Ministry of Health reporting) module.
CREATE TABLE `HmsDisease` (
    `id` VARCHAR(191) NOT NULL,
    `hospitalId` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL DEFAULT '',
    `name` VARCHAR(191) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `HmsDisease_hospitalId_name_key`(`hospitalId`, `name`),
    INDEX `HmsDisease_hospitalId_idx`(`hospitalId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `HmsDiagnosis` (
    `id` VARCHAR(191) NOT NULL,
    `hospitalId` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `diseaseId` VARCHAR(191) NOT NULL,
    `doctorId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `HmsDiagnosis_hospitalId_createdAt_idx`(`hospitalId`, `createdAt`),
    INDEX `HmsDiagnosis_patientId_idx`(`patientId`),
    INDEX `HmsDiagnosis_diseaseId_idx`(`diseaseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `HmsDisease` ADD CONSTRAINT `HmsDisease_hospitalId_fkey` FOREIGN KEY (`hospitalId`) REFERENCES `Hospital`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `HmsDiagnosis` ADD CONSTRAINT `HmsDiagnosis_hospitalId_fkey` FOREIGN KEY (`hospitalId`) REFERENCES `Hospital`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `HmsDiagnosis` ADD CONSTRAINT `HmsDiagnosis_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `HmsDiagnosis` ADD CONSTRAINT `HmsDiagnosis_diseaseId_fkey` FOREIGN KEY (`diseaseId`) REFERENCES `HmsDisease`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `HmsDiagnosis` ADD CONSTRAINT `HmsDiagnosis_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `Staff`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
