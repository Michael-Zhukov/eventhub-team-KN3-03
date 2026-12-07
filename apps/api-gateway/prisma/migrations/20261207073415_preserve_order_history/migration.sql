/*
Warnings:

- A unique constraint covering the columns `[orderId,seatId]` on the table `OrderItem` will be added. If there are existing duplicate values, this will fail.

 */
-- DropIndex
DROP INDEX "OrderItem_seatId_key";

-- AlterTable
ALTER TABLE "OrderItem"
ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "OrderItem_seatId_idx" ON "OrderItem" ("seatId");

-- CreateIndex
CREATE UNIQUE INDEX "OrderItem_orderId_seatId_key" ON "OrderItem" ("orderId", "seatId");

-- Mark historical order items as inactive
UPDATE "OrderItem" AS oi
SET
  "active" = false
FROM
  "Order" AS o
WHERE
  oi."orderId" = o."id"
  AND o."status" IN ('CANCELLED', 'EXPIRED', 'REFUNDED');

-- Ensure only one active reservation per seat
CREATE UNIQUE INDEX "OrderItem_active_seat_key" ON "OrderItem" ("seatId")
WHERE
  "active" = true;