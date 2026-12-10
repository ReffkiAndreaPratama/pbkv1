-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Material" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "skillId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "stage" TEXT NOT NULL DEFAULT 'DASAR',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "imageUrl" TEXT,
    "videoUrl" TEXT,
    "links" JSONB,
    CONSTRAINT "Material_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Material" ("content", "id", "imageUrl", "isActive", "links", "order", "skillId", "summary", "title", "videoUrl") SELECT "content", "id", "imageUrl", "isActive", "links", "order", "skillId", "summary", "title", "videoUrl" FROM "Material";
DROP TABLE "Material";
ALTER TABLE "new_Material" RENAME TO "Material";
CREATE INDEX "Material_skillId_idx" ON "Material"("skillId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
