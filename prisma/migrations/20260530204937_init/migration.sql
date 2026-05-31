-- CreateTable
CREATE TABLE "Purchase" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "product" TEXT NOT NULL,
    "card" TEXT NOT NULL,
    "merchant" TEXT NOT NULL DEFAULT '',
    "price" REAL NOT NULL,
    "bonusRate" REAL NOT NULL DEFAULT 0,
    "installments" TEXT NOT NULL DEFAULT 'Contado',
    "purchaseDate" TEXT NOT NULL DEFAULT '',
    "estimatedArrival" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'comprado',
    "carrier" TEXT NOT NULL DEFAULT '',
    "trackingCode" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
