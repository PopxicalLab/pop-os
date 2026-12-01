-- AlterTable
ALTER TABLE "AccountingDocument" ADD COLUMN     "acDocKey" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "AccountingDocument_docType_acDocKey_key" ON "AccountingDocument"("docType", "acDocKey");

