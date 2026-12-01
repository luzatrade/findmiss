-- CreateTable
CREATE TABLE "listing_security_logs" (
    "id" TEXT NOT NULL,
    "announcement_id" TEXT NOT NULL,
    "user_id" TEXT,
    "uploader_ip" TEXT,
    "user_agent" TEXT,
    "terms_accepted_at" TIMESTAMP(3),
    "terms_version" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_security_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listing_reports" (
    "id" TEXT NOT NULL,
    "announcement_id" TEXT NOT NULL,
    "reporter_ip" TEXT,
    "reason" TEXT NOT NULL,
    "details" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "listing_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "listing_security_logs_announcement_id_idx" ON "listing_security_logs"("announcement_id");
CREATE INDEX "listing_security_logs_user_id_idx" ON "listing_security_logs"("user_id");
CREATE INDEX "listing_security_logs_created_at_idx" ON "listing_security_logs"("created_at");

-- CreateIndex
CREATE INDEX "listing_reports_announcement_id_idx" ON "listing_reports"("announcement_id");
CREATE INDEX "listing_reports_status_idx" ON "listing_reports"("status");
CREATE INDEX "listing_reports_created_at_idx" ON "listing_reports"("created_at");

-- AddForeignKey
ALTER TABLE "listing_security_logs" ADD CONSTRAINT "listing_security_logs_announcement_id_fkey" FOREIGN KEY ("announcement_id") REFERENCES "announcements"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "listing_security_logs" ADD CONSTRAINT "listing_security_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_announcement_id_fkey" FOREIGN KEY ("announcement_id") REFERENCES "announcements"("id") ON DELETE CASCADE ON UPDATE CASCADE;