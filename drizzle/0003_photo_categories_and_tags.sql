CREATE TABLE "photo_categories" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photo_categories_name_unique" UNIQUE("name")
);
--> statement-breakpoint
INSERT INTO "photo_categories" ("id", "name")
VALUES ('featured', '精选')
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
CREATE TABLE "photo_tag_assignments" (
	"photo_id" text NOT NULL,
	"tag_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photo_tag_assignments_photo_id_tag_id_pk" PRIMARY KEY("photo_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "photo_tags" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photo_tags_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "photos" ADD COLUMN "category_id" text;--> statement-breakpoint
UPDATE "photos" SET "category_id" = 'featured' WHERE "category_id" IS NULL;--> statement-breakpoint
ALTER TABLE "photo_tag_assignments" ADD CONSTRAINT "photo_tag_assignments_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photo_tag_assignments" ADD CONSTRAINT "photo_tag_assignments_tag_id_photo_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."photo_tags"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "photo_tag_assignments_tag_id_idx" ON "photo_tag_assignments" USING btree ("tag_id");--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_category_id_photo_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."photo_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "photos_category_id_idx" ON "photos" USING btree ("category_id");
