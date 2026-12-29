CREATE TABLE `portfolio_activity` (
	`day` text NOT NULL,
	`event` text NOT NULL,
	`total` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `event`)
);
