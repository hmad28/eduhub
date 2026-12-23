ALTER TABLE "materials" ADD COLUMN "storage_key" text;--> statement-breakpoint
ALTER TABLE "materials" ADD COLUMN "mime_type" text;--> statement-breakpoint
ALTER TABLE "materials" ADD COLUMN "byte_size" integer;--> statement-breakpoint
ALTER TABLE "source_snapshots" ADD COLUMN "storage_key" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "image_key" text;--> statement-breakpoint
ALTER TABLE "materials" ADD CONSTRAINT "materials_byte_size_check" CHECK ("materials"."byte_size" IS NULL OR "materials"."byte_size" >= 0);