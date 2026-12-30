CREATE TABLE `chat_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`game` text NOT NULL,
	`subject` text NOT NULL,
	`reporter` text NOT NULL,
	`created` integer NOT NULL,
	`message` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `matches` ADD `chat` text DEFAULT '[]' NOT NULL;