ALTER TABLE `programs` ADD `platform` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `programs` ADD `creator` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `programs` ADD `duration` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `recommendations` ADD `public_url` text DEFAULT '' NOT NULL;