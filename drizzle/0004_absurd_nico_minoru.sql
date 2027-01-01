CREATE TABLE `login_attempts` (
	`bucket` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `attempt_expiry` ON `login_attempts` (`expires`);--> statement-breakpoint
CREATE TABLE `player_logins` (
	`lookup` text PRIMARY KEY NOT NULL,
	`player` text NOT NULL,
	`salt` text NOT NULL,
	`verifier` text NOT NULL,
	`recovery` text NOT NULL,
	`generation` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `player_logins_player_unique` ON `player_logins` (`player`);--> statement-breakpoint
CREATE TABLE `player_sessions` (
	`digest` text PRIMARY KEY NOT NULL,
	`player` text NOT NULL,
	`generation` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `session_expiry` ON `player_sessions` (`expires`);--> statement-breakpoint
CREATE INDEX `session_player` ON `player_sessions` (`player`);