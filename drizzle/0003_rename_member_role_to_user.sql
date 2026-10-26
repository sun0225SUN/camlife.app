UPDATE "user" SET "role" = 'user' WHERE "role" = 'member';--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "role" SET DEFAULT 'user';
