CREATE TABLE "audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"action" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"class_id" uuid,
	"request_id" text NOT NULL,
	"metadata_safe" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "generation_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid NOT NULL,
	"source_snapshot_id" uuid NOT NULL,
	"adventure_id" uuid,
	"state" text DEFAULT 'queued' NOT NULL,
	"stage" text DEFAULT 'prepare' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"lease_token" text,
	"lease_until" timestamp with time zone,
	"next_run_at" timestamp with time zone DEFAULT now() NOT NULL,
	"request_key" text NOT NULL,
	"input_hash" text NOT NULL,
	"intermediate" jsonb,
	"result_version_id" uuid,
	"error_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "generation_jobs_state_check" CHECK ("generation_jobs"."state" IN ('queued', 'running', 'validating', 'ready', 'failed', 'cancelled')),
	CONSTRAINT "generation_jobs_stage_check" CHECK ("generation_jobs"."stage" IN ('prepare', 'outline', 'content', 'verify', 'persist')),
	CONSTRAINT "generation_jobs_attempts_check" CHECK ("generation_jobs"."attempts" >= 0)
);
--> statement-breakpoint
CREATE TABLE "source_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"material_id" uuid,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"text" text,
	"segments" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"total_chars" integer DEFAULT 0 NOT NULL,
	"used_chars" integer DEFAULT 0 NOT NULL,
	"truncated" boolean DEFAULT false NOT NULL,
	"hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "source_snapshots_kind_check" CHECK ("source_snapshots"."kind" IN ('material', 'topic')),
	CONSTRAINT "source_snapshots_chars_check" CHECK ("source_snapshots"."total_chars" >= 0 AND "source_snapshots"."used_chars" >= 0 AND "source_snapshots"."used_chars" <= "source_snapshots"."total_chars")
);
--> statement-breakpoint
CREATE TABLE "user_capabilities" (
	"user_id" uuid NOT NULL,
	"capability" text NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"granted_by" uuid,
	CONSTRAINT "user_capabilities_pk" PRIMARY KEY("user_id","capability"),
	CONSTRAINT "user_capabilities_check" CHECK ("user_capabilities"."capability" IN ('teacher'))
);
--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"locale" text DEFAULT 'id' NOT NULL,
	"timezone" text DEFAULT 'Asia/Jakarta' NOT NULL,
	"reduced_motion" boolean DEFAULT false NOT NULL,
	"sound_enabled" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_preferences_locale_check" CHECK ("user_preferences"."locale" IN ('id', 'en'))
);
--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generation_jobs" ADD CONSTRAINT "generation_jobs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generation_jobs" ADD CONSTRAINT "generation_jobs_source_snapshot_id_source_snapshots_id_fk" FOREIGN KEY ("source_snapshot_id") REFERENCES "public"."source_snapshots"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_snapshots" ADD CONSTRAINT "source_snapshots_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_snapshots" ADD CONSTRAINT "source_snapshots_material_id_materials_id_fk" FOREIGN KEY ("material_id") REFERENCES "public"."materials"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_capabilities" ADD CONSTRAINT "user_capabilities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_capabilities" ADD CONSTRAINT "user_capabilities_granted_by_users_id_fk" FOREIGN KEY ("granted_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_events_actor_created_idx" ON "audit_events" USING btree ("actor_id","created_at");--> statement-breakpoint
CREATE INDEX "audit_events_target_created_idx" ON "audit_events" USING btree ("target_type","target_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "generation_jobs_actor_req_uq" ON "generation_jobs" USING btree ("actor_id","request_key");--> statement-breakpoint
CREATE INDEX "generation_jobs_state_next_idx" ON "generation_jobs" USING btree ("state","next_run_at");--> statement-breakpoint
CREATE INDEX "source_snapshots_owner_created_idx" ON "source_snapshots" USING btree ("owner_id","created_at");