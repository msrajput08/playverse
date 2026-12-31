CREATE TABLE `counters` (
	`day` text NOT NULL,
	`metric` text NOT NULL,
	`segment` text NOT NULL,
	`total` integer NOT NULL,
	`ms` integer NOT NULL,
	PRIMARY KEY(`day`, `metric`, `segment`)
);
--> statement-breakpoint
CREATE TABLE `preferences` (
	`name` text PRIMARY KEY NOT NULL,
	`enabled` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `matches` ADD `started` integer;--> statement-breakpoint
CREATE INDEX `match_starts` ON `matches` (`started`);--> statement-breakpoint
CREATE INDEX `match_updates` ON `matches` (`updated`);