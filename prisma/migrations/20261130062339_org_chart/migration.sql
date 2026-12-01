-- AlterEnum
ALTER TYPE "PersonEventType" ADD VALUE 'REPORTING_CHANGE';

-- CreateTable
CREATE TABLE "OrgPosition" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "department" TEXT,
    "company" "Company",
    "personId" TEXT,
    "parentId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrgPosition_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OrgPosition_personId_key" ON "OrgPosition"("personId");

-- CreateIndex
CREATE INDEX "OrgPosition_parentId_idx" ON "OrgPosition"("parentId");

-- AddForeignKey
ALTER TABLE "OrgPosition" ADD CONSTRAINT "OrgPosition_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrgPosition" ADD CONSTRAINT "OrgPosition_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "OrgPosition"("id") ON DELETE SET NULL ON UPDATE CASCADE;
