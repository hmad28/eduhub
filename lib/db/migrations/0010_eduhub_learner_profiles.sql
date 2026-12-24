CREATE TABLE "learner_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"education_level" text,
	"grade" integer,
	"leaderboard_visible" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learner_profiles_grade_check" CHECK (("learner_profiles"."education_level" IS NULL AND "learner_profiles"."grade" IS NULL)
        OR ("learner_profiles"."education_level" = 'SD' AND "learner_profiles"."grade" BETWEEN 1 AND 6)
        OR ("learner_profiles"."education_level" = 'SMP' AND "learner_profiles"."grade" BETWEEN 7 AND 9)
        OR ("learner_profiles"."education_level" = 'SMA' AND "learner_profiles"."grade" BETWEEN 10 AND 12))
);
--> statement-breakpoint
ALTER TABLE "learner_profiles" ADD CONSTRAINT "learner_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "learner_profiles_grade_idx" ON "learner_profiles" USING btree ("grade");