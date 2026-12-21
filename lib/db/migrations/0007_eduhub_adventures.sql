CREATE TABLE "adventure_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"adventure_id" uuid NOT NULL,
	"version_no" integer NOT NULL,
	"source_snapshot_id" uuid NOT NULL,
	"state" text DEFAULT 'DRAFT' NOT NULL,
	"language" text DEFAULT 'id' NOT NULL,
	"education_level" text DEFAULT 'SMP' NOT NULL,
	"grade" integer,
	"theme" text DEFAULT 'indigo' NOT NULL,
	"schema_version" integer DEFAULT 1 NOT NULL,
	"revision_no" integer DEFAULT 1 NOT NULL,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"reviewed_revision" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "adventure_versions_adv_ver_uq" UNIQUE("adventure_id","version_no"),
	CONSTRAINT "adventure_versions_ver_no_check" CHECK ("adventure_versions"."version_no" >= 1),
	CONSTRAINT "adventure_versions_rev_no_check" CHECK ("adventure_versions"."revision_no" >= 1),
	CONSTRAINT "adventure_versions_state_check" CHECK ("adventure_versions"."state" IN ('DRAFT', 'READY', 'ACTIVE', 'PUBLISHED', 'ARCHIVED')),
	CONSTRAINT "adventure_versions_lang_check" CHECK ("adventure_versions"."language" IN ('id', 'en')),
	CONSTRAINT "adventure_versions_level_check" CHECK ("adventure_versions"."education_level" IN ('SD', 'SMP', 'SMA', 'UMUM')),
	CONSTRAINT "adventure_versions_theme_check" CHECK ("adventure_versions"."theme" IN ('indigo', 'emerald', 'amber', 'sky', 'rose'))
);
--> statement-breakpoint
CREATE TABLE "adventures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"title" text NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "issue_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_id" uuid,
	"version_id" uuid NOT NULL,
	"item_id" uuid,
	"reason_code" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "issue_reports_note_len_check" CHECK ("issue_reports"."note" IS NULL OR char_length("issue_reports"."note") <= 1000)
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version_id" uuid NOT NULL,
	"topic_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"public_payload" jsonb NOT NULL,
	"answer_payload" jsonb NOT NULL,
	"explanation" text NOT NULL,
	"source_refs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"canonical_hash" text NOT NULL,
	"verification_status" text DEFAULT 'pending' NOT NULL,
	"difficulty" text DEFAULT 'beginner' NOT NULL,
	"pool_kind" text DEFAULT 'practice' NOT NULL,
	CONSTRAINT "items_version_hash_uq" UNIQUE("version_id","canonical_hash"),
	CONSTRAINT "items_version_id_uq" UNIQUE("version_id","id"),
	CONSTRAINT "items_kind_check" CHECK ("items"."kind" IN ('mcq', 'true_false', 'matching')),
	CONSTRAINT "items_verify_status_check" CHECK ("items"."verification_status" IN ('pending', 'verified', 'flagged', 'rejected')),
	CONSTRAINT "items_difficulty_check" CHECK ("items"."difficulty" IN ('beginner', 'intermediate')),
	CONSTRAINT "items_pool_kind_check" CHECK ("items"."pool_kind" IN ('practice', 'challenge', 'recovery'))
);
--> statement-breakpoint
CREATE TABLE "node_items" (
	"version_id" uuid NOT NULL,
	"node_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"sort_order" integer NOT NULL,
	CONSTRAINT "node_items_pk" PRIMARY KEY("node_id","item_id"),
	CONSTRAINT "node_items_sort_order_check" CHECK ("node_items"."sort_order" >= 0)
);
--> statement-breakpoint
CREATE TABLE "nodes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version_id" uuid NOT NULL,
	"topic_id" uuid,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"sort_order" integer NOT NULL,
	"lesson_blocks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"required" boolean DEFAULT true NOT NULL,
	CONSTRAINT "nodes_version_sort_uq" UNIQUE("version_id","sort_order"),
	CONSTRAINT "nodes_version_id_uq" UNIQUE("version_id","id"),
	CONSTRAINT "nodes_kind_check" CHECK ("nodes"."kind" IN ('LESSON', 'PRACTICE', 'CHALLENGE', 'RECOVERY')),
	CONSTRAINT "nodes_sort_order_check" CHECK ("nodes"."sort_order" >= 0)
);
--> statement-breakpoint
CREATE TABLE "topic_edges" (
	"version_id" uuid NOT NULL,
	"prerequisite_topic_id" uuid NOT NULL,
	"topic_id" uuid NOT NULL,
	CONSTRAINT "topic_edges_pk" PRIMARY KEY("version_id","prerequisite_topic_id","topic_id"),
	CONSTRAINT "topic_edges_not_self_check" CHECK ("topic_edges"."prerequisite_topic_id" <> "topic_edges"."topic_id")
);
--> statement-breakpoint
CREATE TABLE "topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version_id" uuid NOT NULL,
	"key" text NOT NULL,
	"title" text NOT NULL,
	"objective" text NOT NULL,
	"source_refs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"sort_order" integer NOT NULL,
	CONSTRAINT "topics_version_key_uq" UNIQUE("version_id","key"),
	CONSTRAINT "topics_version_id_uq" UNIQUE("version_id","id"),
	CONSTRAINT "topics_sort_order_check" CHECK ("topics"."sort_order" >= 0)
);
--> statement-breakpoint
ALTER TABLE "adventure_versions" ADD CONSTRAINT "adventure_versions_adventure_id_adventures_id_fk" FOREIGN KEY ("adventure_id") REFERENCES "public"."adventures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "adventure_versions" ADD CONSTRAINT "adventure_versions_source_snapshot_id_source_snapshots_id_fk" FOREIGN KEY ("source_snapshot_id") REFERENCES "public"."source_snapshots"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "adventure_versions" ADD CONSTRAINT "adventure_versions_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "adventures" ADD CONSTRAINT "adventures_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_reports" ADD CONSTRAINT "issue_reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_reports" ADD CONSTRAINT "issue_reports_version_id_adventure_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."adventure_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_reports" ADD CONSTRAINT "issue_reports_version_item_fk" FOREIGN KEY ("version_id","item_id") REFERENCES "public"."items"("version_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_version_id_adventure_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."adventure_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_version_topic_fk" FOREIGN KEY ("version_id","topic_id") REFERENCES "public"."topics"("version_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "node_items" ADD CONSTRAINT "node_items_version_node_fk" FOREIGN KEY ("version_id","node_id") REFERENCES "public"."nodes"("version_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "node_items" ADD CONSTRAINT "node_items_version_item_fk" FOREIGN KEY ("version_id","item_id") REFERENCES "public"."items"("version_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nodes" ADD CONSTRAINT "nodes_version_id_adventure_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."adventure_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nodes" ADD CONSTRAINT "nodes_version_topic_fk" FOREIGN KEY ("version_id","topic_id") REFERENCES "public"."topics"("version_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topic_edges" ADD CONSTRAINT "topic_edges_version_id_adventure_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."adventure_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topic_edges" ADD CONSTRAINT "topic_edges_prereq_fk" FOREIGN KEY ("version_id","prerequisite_topic_id") REFERENCES "public"."topics"("version_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topic_edges" ADD CONSTRAINT "topic_edges_topic_fk" FOREIGN KEY ("version_id","topic_id") REFERENCES "public"."topics"("version_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topics" ADD CONSTRAINT "topics_version_id_adventure_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."adventure_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "adventures_owner_archived_idx" ON "adventures" USING btree ("owner_id","archived_at");--> statement-breakpoint
CREATE INDEX "issue_reports_version_created_idx" ON "issue_reports" USING btree ("version_id","created_at");--> statement-breakpoint
ALTER TABLE "generation_jobs" ADD CONSTRAINT "generation_jobs_adventure_id_adventures_id_fk" FOREIGN KEY ("adventure_id") REFERENCES "public"."adventures"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generation_jobs" ADD CONSTRAINT "generation_jobs_result_version_id_adventure_versions_id_fk" FOREIGN KEY ("result_version_id") REFERENCES "public"."adventure_versions"("id") ON DELETE set null ON UPDATE no action;