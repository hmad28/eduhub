CREATE TABLE "traffic_daily" (
	"local_day" date NOT NULL,
	"page" text NOT NULL,
	"source" text NOT NULL,
	"device" text NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "traffic_daily_pk" PRIMARY KEY("local_day","page","source","device")
);
--> statement-breakpoint
CREATE TABLE "traffic_visitors" (
	"local_day" date NOT NULL,
	"visitor_hash" text NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "traffic_visitors_pk" PRIMARY KEY("local_day","visitor_hash")
);
--> statement-breakpoint
ALTER TABLE "user_capabilities" DROP CONSTRAINT "user_capabilities_check";--> statement-breakpoint
CREATE INDEX "traffic_visitors_last_seen_idx" ON "traffic_visitors" USING btree ("last_seen_at");--> statement-breakpoint
ALTER TABLE "user_capabilities" ADD CONSTRAINT "user_capabilities_check" CHECK ("user_capabilities"."capability" IN ('teacher', 'superadmin'));