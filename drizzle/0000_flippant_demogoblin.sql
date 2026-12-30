CREATE TABLE `clubs` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`code` text NOT NULL,
	`owner` text NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`owner`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `clubs_code_unique` ON `clubs` (`code`);--> statement-breakpoint
CREATE TABLE `library` (
	`user_id` text NOT NULL,
	`program_id` text NOT NULL,
	`saved` integer DEFAULT 0 NOT NULL,
	`watched` integer DEFAULT 0 NOT NULL,
	`changed` integer NOT NULL,
	PRIMARY KEY(`user_id`, `program_id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`program_id`) REFERENCES `programs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `members` (
	`club_id` text NOT NULL,
	`user_id` text NOT NULL,
	`joined` integer NOT NULL,
	PRIMARY KEY(`club_id`, `user_id`),
	FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `programs` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`normalized` text NOT NULL,
	`kind` text NOT NULL,
	`year` integer NOT NULL,
	`cover` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `programs_normalized_kind_year_unique` ON `programs` (`normalized`,`kind`,`year`);--> statement-breakpoint
CREATE TABLE `recommendations` (
	`user_id` text NOT NULL,
	`program_id` text NOT NULL,
	`note` text NOT NULL,
	`url` text NOT NULL,
	`created` integer NOT NULL,
	PRIMARY KEY(`user_id`, `program_id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`program_id`) REFERENCES `programs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `shares` (
	`user_id` text NOT NULL,
	`program_id` text NOT NULL,
	`club_id` text NOT NULL,
	PRIMARY KEY(`club_id`, `program_id`, `user_id`),
	FOREIGN KEY (`user_id`,`program_id`) REFERENCES `recommendations`(`user_id`,`program_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`club_id`,`user_id`) REFERENCES `members`(`club_id`,`user_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`login` text NOT NULL,
	`salt` text NOT NULL,
	`verifier` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_login_unique` ON `users` (`login`);