CREATE TABLE `matches` (
	`id` text PRIMARY KEY NOT NULL,
	`white` text NOT NULL,
	`black` text NOT NULL,
	`mode` text NOT NULL,
	`rated` integer NOT NULL,
	`fen` text NOT NULL,
	`moves` text NOT NULL,
	`positions` text NOT NULL,
	`updated` integer NOT NULL,
	`wc` integer NOT NULL,
	`bc` integer NOT NULL,
	`version` integer NOT NULL,
	`result` text,
	`reason` text,
	`nonce` text,
	`delta` integer,
	`draw` text
);
--> statement-breakpoint
CREATE INDEX `white_history` ON `matches` (`white`,`updated`);--> statement-breakpoint
CREATE INDEX `black_history` ON `matches` (`black`,`updated`);--> statement-breakpoint
CREATE TABLE `players` (
	`id` text PRIMARY KEY NOT NULL,
	`alias` text NOT NULL,
	`member` integer NOT NULL,
	`progress` text DEFAULT '{}' NOT NULL,
	`rapid` integer DEFAULT 1200 NOT NULL,
	`blitz` integer DEFAULT 1200 NOT NULL,
	`bullet` integer DEFAULT 1200 NOT NULL,
	`rapidGames` integer DEFAULT 0 NOT NULL,
	`blitzGames` integer DEFAULT 0 NOT NULL,
	`bulletGames` integer DEFAULT 0 NOT NULL,
	`queue` text,
	`ping` integer DEFAULT 0 NOT NULL,
	`active` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `players_alias_unique` ON `players` (`alias`);--> statement-breakpoint
CREATE INDEX `queue_active` ON `players` (`queue`,`ping`);