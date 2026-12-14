CREATE TABLE "question_bank" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"jenjang" text NOT NULL,
	"kelas" integer NOT NULL,
	"semester" integer NOT NULL,
	"mapel_id" text NOT NULL,
	"tipe" text NOT NULL,
	"fingerprint" text NOT NULL,
	"soal" json NOT NULL,
	"use_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "question_bank_unique" ON "question_bank" USING btree ("jenjang","kelas","semester","mapel_id","tipe","fingerprint");