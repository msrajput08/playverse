CREATE TABLE `friendships` (
	`pair` text PRIMARY KEY NOT NULL,
	`ref` text NOT NULL,
	`sender` text NOT NULL,
	`recipient` text NOT NULL,
	`state` text NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `friendships_ref_unique` ON `friendships` (`ref`);--> statement-breakpoint
CREATE INDEX `friends_in` ON `friendships` (`recipient`,`state`);--> statement-breakpoint
CREATE INDEX `friends_out` ON `friendships` (`sender`,`state`);--> statement-breakpoint
ALTER TABLE `players` ADD `inviteRef` text;--> statement-breakpoint
ALTER TABLE `players` ADD `cacheKey` text;--> statement-breakpoint
ALTER TABLE `players` ADD `username` text;--> statement-breakpoint
CREATE UNIQUE INDEX `players_username_unique` ON `players` (`username`);