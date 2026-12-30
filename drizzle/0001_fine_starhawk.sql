CREATE TABLE `fair_review` (
	`id` text PRIMARY KEY NOT NULL,
	`game` text NOT NULL,
	`subject` text NOT NULL,
	`mode` text NOT NULL,
	`created` integer NOT NULL,
	`trigger` text NOT NULL,
	`evidence` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `review_by_player` ON `fair_review` (`subject`,`created`);--> statement-breakpoint
CREATE TABLE `seen_puzzles` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`fingerprint` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `seen_by_owner` ON `seen_puzzles` (`owner`);--> statement-breakpoint
ALTER TABLE `matches` ADD `samples` text DEFAULT '[]' NOT NULL;