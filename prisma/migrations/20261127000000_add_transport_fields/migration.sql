-- CreateEnum
CREATE TYPE "transport_mode" AS ENUM ('FLIGHT', 'TRAIN', 'MRT', 'BUS', 'TAXI', 'OTHERS');

-- AlterTable
ALTER TABLE "slot_options"
  ADD COLUMN "transport_mode" "transport_mode",
  ADD COLUMN "transport_from" VARCHAR(255),
  ADD COLUMN "transport_to" VARCHAR(255),
  ADD COLUMN "transport_number" VARCHAR(100);

