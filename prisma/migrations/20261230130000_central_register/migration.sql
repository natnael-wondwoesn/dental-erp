-- Ministry central register: disability status and payment type, asked at registration.
ALTER TABLE `Patient`
  ADD COLUMN `disabilityStatus` VARCHAR(191) NULL,
  ADD COLUMN `paymentType` VARCHAR(191) NULL;
