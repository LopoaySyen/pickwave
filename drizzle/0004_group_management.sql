ALTER TABLE `clubs` ADD `member_limit` integer;--> statement-breakpoint
ALTER TABLE `clubs` ADD `join_open` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `members` ADD `is_admin` integer DEFAULT 0 NOT NULL;