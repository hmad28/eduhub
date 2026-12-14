ALTER TABLE "question_bank" ADD COLUMN "aktif" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "question_bank" ADD COLUMN "bab" text;--> statement-breakpoint
ALTER TABLE "question_bank" ADD COLUMN "catatan" text;--> statement-breakpoint
ALTER TABLE "question_bank" ADD COLUMN "verified_at" timestamp;