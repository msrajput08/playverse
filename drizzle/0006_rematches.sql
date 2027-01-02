ALTER TABLE `matches` ADD `rematch` text;--> statement-breakpoint
ALTER TABLE `matches` ADD `rematchOf` text;--> statement-breakpoint
CREATE UNIQUE INDEX `matches_rematchOf_unique` ON `matches` (`rematchOf`);