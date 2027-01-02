CREATE TABLE `observations` (
	`bucket` integer NOT NULL,
	`host` text NOT NULL,
	`metric` text NOT NULL,
	`segment` text NOT NULL,
	`total` integer NOT NULL,
	`ms` integer NOT NULL,
	PRIMARY KEY(`bucket`, `host`, `metric`, `segment`)
);
--> statement-breakpoint
ALTER TABLE `matches` ADD `host` text;--> statement-breakpoint
ALTER TABLE `matches` ADD `waitMs` integer;--> statement-breakpoint
ALTER TABLE `matches` ADD `country` text;--> statement-breakpoint
ALTER TABLE `players` ADD `queuedAt` integer;