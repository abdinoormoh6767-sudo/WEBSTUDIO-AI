CREATE TABLE IF NOT EXISTS "Deployment" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "generationId" TEXT,
  "deploymentId" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "target" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'READY',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Deployment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Deployment_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Deployment_projectId_createdAt_idx" ON "Deployment"("projectId", "createdAt");
