CREATE SEQUENCE "public"."user_user_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "user_id" text DEFAULT lpad(nextval('user_user_id_seq')::text, 5, '0') NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "camlife_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "role" text DEFAULT 'user' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "user_camlife_id_lower_unique" ON "user" USING btree (lower("camlife_id"));--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_user_id_unique" UNIQUE("user_id");
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "set_user_camlife_id"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."camlife_id" IS NULL OR btrim(NEW."camlife_id") = '' THEN
    NEW."camlife_id" := NEW."user_id";
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "user_set_camlife_id" BEFORE INSERT ON "user"
FOR EACH ROW EXECUTE FUNCTION "set_user_camlife_id"();
