CREATE TABLE "class_message_reports" (
	"message_id" uuid NOT NULL,
	"reporter_id" uuid NOT NULL,
	"reason_code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "class_message_reports_pk" PRIMARY KEY("message_id","reporter_id"),
	CONSTRAINT "class_message_reports_reason_check" CHECK ("class_message_reports"."reason_code" IN ('rude', 'unsafe', 'spam'))
);
--> statement-breakpoint
CREATE TABLE "class_messages" (
	"id" uuid PRIMARY KEY NOT NULL,
	"classroom_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "class_messages_body_len_check" CHECK (char_length("class_messages"."body") <= 500)
);
--> statement-breakpoint
ALTER TABLE "class_memberships" ADD COLUMN "chat_muted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "class_memberships" ADD COLUMN "chat_read_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "classrooms" ADD COLUMN "chat_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "class_message_reports" ADD CONSTRAINT "class_message_reports_message_id_class_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."class_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_message_reports" ADD CONSTRAINT "class_message_reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_messages" ADD CONSTRAINT "class_messages_classroom_id_classrooms_id_fk" FOREIGN KEY ("classroom_id") REFERENCES "public"."classrooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_messages" ADD CONSTRAINT "class_messages_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "class_message_reports_open_idx" ON "class_message_reports" USING btree ("created_at") WHERE "class_message_reports"."resolved_at" IS NULL;--> statement-breakpoint
CREATE INDEX "class_messages_room_created_idx" ON "class_messages" USING btree ("classroom_id","created_at");