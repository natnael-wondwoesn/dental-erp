-- Additive only: an optional examination card on assessments and a new follow-up notes table.
ALTER TABLE `PatientAssessment` ADD COLUMN `card` LONGTEXT NULL;

CREATE TABLE `PatientFollowUp` (
    `id` VARCHAR(191) NOT NULL,
    `hospitalId` VARCHAR(191) NOT NULL,
    `followUpNo` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `doctorId` VARCHAR(191) NOT NULL,
    `appointmentId` VARCHAR(191) NULL,
    `clinicalNotes` TEXT NOT NULL,
    `progressNotes` TEXT NOT NULL,
    `signature` MEDIUMTEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `PatientFollowUp_hospitalId_followUpNo_key`(`hospitalId`, `followUpNo`),
    INDEX `PatientFollowUp_hospitalId_idx`(`hospitalId`),
    INDEX `PatientFollowUp_patientId_createdAt_idx`(`patientId`, `createdAt`),
    INDEX `PatientFollowUp_doctorId_idx`(`doctorId`),
    INDEX `PatientFollowUp_appointmentId_idx`(`appointmentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `PatientFollowUp` ADD CONSTRAINT `PatientFollowUp_hospitalId_fkey` FOREIGN KEY (`hospitalId`) REFERENCES `Hospital`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `PatientFollowUp` ADD CONSTRAINT `PatientFollowUp_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `PatientFollowUp` ADD CONSTRAINT `PatientFollowUp_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `Staff`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `PatientFollowUp` ADD CONSTRAINT `PatientFollowUp_appointmentId_fkey` FOREIGN KEY (`appointmentId`) REFERENCES `Appointment`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
