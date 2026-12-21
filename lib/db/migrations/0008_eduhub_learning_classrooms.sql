CREATE TABLE "activity_item_results" (
	"session_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"submitted_answer" jsonb NOT NULL,
	"score_fraction" real NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activity_item_results_pk" PRIMARY KEY("session_id","item_id"),
	CONSTRAINT "activity_item_results_frac_check" CHECK ("activity_item_results"."score_fraction" >= 0 AND "activity_item_results"."score_fraction" <= 1)
);
--> statement-breakpoint
CREATE TABLE "activity_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"context_id" uuid NOT NULL,
	"node_id" uuid,
	"recovery_id" uuid,
	"state" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitted_at" timestamp with time zone,
	"answer_payload" jsonb,
	"score_num" integer,
	"score_den" integer,
	"request_key" text NOT NULL,
	"legacy_exam_id" uuid,
	CONSTRAINT "activity_sessions_state_check" CHECK ("activity_sessions"."state" IN ('open', 'finalized')),
	CONSTRAINT "activity_sessions_target_xor_check" CHECK ((("activity_sessions"."node_id" IS NOT NULL)::int + ("activity_sessions"."recovery_id" IS NOT NULL)::int) = 1),
	CONSTRAINT "activity_sessions_score_check" CHECK (("activity_sessions"."score_num" IS NULL AND "activity_sessions"."score_den" IS NULL) OR ("activity_sessions"."score_num" >= 0 AND "activity_sessions"."score_den" >= 0 AND "activity_sessions"."score_num" <= "activity_sessions"."score_den"))
);
--> statement-breakpoint
CREATE TABLE "class_invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"classroom_id" uuid NOT NULL,
	"code_digest" text NOT NULL,
	"expires_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "class_invites_code_digest_uq" UNIQUE("code_digest")
);
--> statement-breakpoint
CREATE TABLE "class_memberships" (
	"classroom_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" text NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "class_memberships_pk" PRIMARY KEY("classroom_id","user_id"),
	CONSTRAINT "class_memberships_role_check" CHECK ("class_memberships"."role" IN ('owner', 'student'))
);
--> statement-breakpoint
CREATE TABLE "class_publications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"classroom_id" uuid NOT NULL,
	"version_id" uuid NOT NULL,
	"published_by" uuid,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "class_publications_ver_id_uq" UNIQUE("version_id","id")
);
--> statement-breakpoint
CREATE TABLE "classrooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learning_contexts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"learner_id" uuid NOT NULL,
	"version_id" uuid NOT NULL,
	"publication_id" uuid,
	"mode" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "learning_contexts_mode_check" CHECK (("learning_contexts"."mode" = 'personal' AND "learning_contexts"."publication_id" IS NULL) OR ("learning_contexts"."mode" = 'classroom' AND "learning_contexts"."publication_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "learning_days" (
	"user_id" uuid NOT NULL,
	"local_date" date NOT NULL,
	"first_event_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_days_pk" PRIMARY KEY("user_id","local_date")
);
--> statement-breakpoint
CREATE TABLE "node_progress" (
	"context_id" uuid NOT NULL,
	"node_id" uuid NOT NULL,
	"first_completed_at" timestamp with time zone,
	"last_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "node_progress_pk" PRIMARY KEY("context_id","node_id"),
	CONSTRAINT "node_progress_attempts_check" CHECK ("node_progress"."attempt_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "recovery_missions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"context_id" uuid NOT NULL,
	"topic_id" uuid NOT NULL,
	"item_id" uuid,
	"reason_code" text NOT NULL,
	"state" text DEFAULT 'recommended' NOT NULL,
	"cycle_no" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recovery_missions_reason_check" CHECK ("recovery_missions"."reason_code" IN ('below_threshold', 'incorrect_response', 'prerequisite_gap')),
	CONSTRAINT "recovery_missions_state_check" CHECK ("recovery_missions"."state" IN ('recommended', 'started', 'completed', 'dismissed')),
	CONSTRAINT "recovery_missions_cycle_check" CHECK ("recovery_missions"."cycle_no" >= 1)
);
--> statement-breakpoint
CREATE TABLE "topic_evidence" (
	"context_id" uuid NOT NULL,
	"topic_id" uuid NOT NULL,
	"observed_count" integer DEFAULT 0 NOT NULL,
	"correct_equiv" real DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "topic_evidence_pk" PRIMARY KEY("context_id","topic_id"),
	CONSTRAINT "topic_evidence_observed_check" CHECK ("topic_evidence"."observed_count" >= 0),
	CONSTRAINT "topic_evidence_correct_check" CHECK ("topic_evidence"."correct_equiv" >= 0)
);
--> statement-breakpoint
CREATE TABLE "xp_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"context_id" uuid,
	"event_key" text NOT NULL,
	"amount" integer NOT NULL,
	"local_day" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "xp_ledger_user_event_uq" UNIQUE("user_id","event_key"),
	CONSTRAINT "xp_ledger_amount_check" CHECK ("xp_ledger"."amount" >= 0)
);
--> statement-breakpoint
ALTER TABLE "activity_item_results" ADD CONSTRAINT "activity_item_results_session_id_activity_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."activity_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_item_results" ADD CONSTRAINT "activity_item_results_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_sessions" ADD CONSTRAINT "activity_sessions_context_id_learning_contexts_id_fk" FOREIGN KEY ("context_id") REFERENCES "public"."learning_contexts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_sessions" ADD CONSTRAINT "activity_sessions_node_id_nodes_id_fk" FOREIGN KEY ("node_id") REFERENCES "public"."nodes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_sessions" ADD CONSTRAINT "activity_sessions_recovery_id_recovery_missions_id_fk" FOREIGN KEY ("recovery_id") REFERENCES "public"."recovery_missions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_sessions" ADD CONSTRAINT "activity_sessions_legacy_exam_id_exams_id_fk" FOREIGN KEY ("legacy_exam_id") REFERENCES "public"."exams"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_invites" ADD CONSTRAINT "class_invites_classroom_id_classrooms_id_fk" FOREIGN KEY ("classroom_id") REFERENCES "public"."classrooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_memberships" ADD CONSTRAINT "class_memberships_classroom_id_classrooms_id_fk" FOREIGN KEY ("classroom_id") REFERENCES "public"."classrooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_memberships" ADD CONSTRAINT "class_memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_publications" ADD CONSTRAINT "class_publications_classroom_id_classrooms_id_fk" FOREIGN KEY ("classroom_id") REFERENCES "public"."classrooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_publications" ADD CONSTRAINT "class_publications_version_id_adventure_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."adventure_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_publications" ADD CONSTRAINT "class_publications_published_by_users_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "classrooms" ADD CONSTRAINT "classrooms_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_contexts" ADD CONSTRAINT "learning_contexts_learner_id_users_id_fk" FOREIGN KEY ("learner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_contexts" ADD CONSTRAINT "learning_contexts_version_id_adventure_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."adventure_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_contexts" ADD CONSTRAINT "learning_contexts_ver_pub_fk" FOREIGN KEY ("version_id","publication_id") REFERENCES "public"."class_publications"("version_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_days" ADD CONSTRAINT "learning_days_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "node_progress" ADD CONSTRAINT "node_progress_context_id_learning_contexts_id_fk" FOREIGN KEY ("context_id") REFERENCES "public"."learning_contexts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "node_progress" ADD CONSTRAINT "node_progress_node_id_nodes_id_fk" FOREIGN KEY ("node_id") REFERENCES "public"."nodes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recovery_missions" ADD CONSTRAINT "recovery_missions_context_id_learning_contexts_id_fk" FOREIGN KEY ("context_id") REFERENCES "public"."learning_contexts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recovery_missions" ADD CONSTRAINT "recovery_missions_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recovery_missions" ADD CONSTRAINT "recovery_missions_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topic_evidence" ADD CONSTRAINT "topic_evidence_context_id_learning_contexts_id_fk" FOREIGN KEY ("context_id") REFERENCES "public"."learning_contexts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topic_evidence" ADD CONSTRAINT "topic_evidence_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "xp_ledger" ADD CONSTRAINT "xp_ledger_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "xp_ledger" ADD CONSTRAINT "xp_ledger_context_id_learning_contexts_id_fk" FOREIGN KEY ("context_id") REFERENCES "public"."learning_contexts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_item_results_item_sub_idx" ON "activity_item_results" USING btree ("item_id","submitted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "activity_sessions_ctx_req_uq" ON "activity_sessions" USING btree ("context_id","request_key");--> statement-breakpoint
CREATE UNIQUE INDEX "activity_sessions_legacy_exam_uq" ON "activity_sessions" USING btree ("legacy_exam_id") WHERE "activity_sessions"."legacy_exam_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "activity_sessions_ctx_created_idx" ON "activity_sessions" USING btree ("context_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "class_invites_one_active_uq" ON "class_invites" USING btree ("classroom_id") WHERE "class_invites"."revoked_at" IS NULL;--> statement-breakpoint
CREATE INDEX "class_memberships_user_revoked_idx" ON "class_memberships" USING btree ("user_id","revoked_at");--> statement-breakpoint
CREATE UNIQUE INDEX "class_publications_active_uq" ON "class_publications" USING btree ("classroom_id","version_id") WHERE "class_publications"."archived_at" IS NULL;--> statement-breakpoint
CREATE INDEX "class_publications_cls_arch_idx" ON "class_publications" USING btree ("classroom_id","archived_at");--> statement-breakpoint
CREATE INDEX "classrooms_owner_archived_idx" ON "classrooms" USING btree ("owner_id","archived_at");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_contexts_personal_uq" ON "learning_contexts" USING btree ("learner_id","version_id") WHERE "learning_contexts"."publication_id" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_contexts_classroom_uq" ON "learning_contexts" USING btree ("learner_id","publication_id") WHERE "learning_contexts"."publication_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "learning_contexts_learner_ver_idx" ON "learning_contexts" USING btree ("learner_id","version_id");--> statement-breakpoint
CREATE INDEX "learning_contexts_pub_done_idx" ON "learning_contexts" USING btree ("publication_id","completed_at");--> statement-breakpoint
CREATE INDEX "recovery_missions_ctx_state_idx" ON "recovery_missions" USING btree ("context_id","state");--> statement-breakpoint
CREATE INDEX "xp_ledger_user_day_idx" ON "xp_ledger" USING btree ("user_id","local_day");