-- AlterTable
ALTER TABLE "User" ADD COLUMN     "accounts_enabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "accountId" BYTEA;

-- AlterTable
ALTER TABLE "Income" ADD COLUMN     "accountId" BYTEA;

-- AlterTable
ALTER TABLE "Loan" ADD COLUMN     "accountId" BYTEA;

-- AlterTable
ALTER TABLE "loan_payments" ADD COLUMN     "accountId" BYTEA;

-- AlterTable
ALTER TABLE "recurring_rules" ADD COLUMN     "accountId" BYTEA;

-- AlterTable
ALTER TABLE "Invest" ADD COLUMN     "accountId" BYTEA;

-- CreateTable
CREATE TABLE "accounts" (
    "id" BYTEA NOT NULL,
    "userId" TEXT NOT NULL,
    "name" VARCHAR(64) NOT NULL,
    "type" VARCHAR(16) NOT NULL,
    "color" VARCHAR(32) NOT NULL,
    "last4" VARCHAR(4),
    "openingBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "archivedAt" TIMESTAMP(3),
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account_moves" (
    "id" BYTEA NOT NULL,
    "userId" TEXT NOT NULL,
    "fromAccountId" BYTEA,
    "toAccountId" BYTEA,
    "amount" DOUBLE PRECISION NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "note" VARCHAR(512),
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_moves_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "account_user_id_index" ON "accounts"("userId");

-- CreateIndex
CREATE INDEX "account_user_id_updated_index" ON "accounts"("userId", "updated");

-- CreateIndex
CREATE INDEX "account_move_from_index" ON "account_moves"("fromAccountId");

-- CreateIndex
CREATE INDEX "account_move_to_index" ON "account_moves"("toAccountId");

-- CreateIndex
CREATE INDEX "account_move_user_id_updated_index" ON "account_moves"("userId", "updated");

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_moves" ADD CONSTRAINT "account_moves_fromAccountId_fkey" FOREIGN KEY ("fromAccountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_moves" ADD CONSTRAINT "account_moves_toAccountId_fkey" FOREIGN KEY ("toAccountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

