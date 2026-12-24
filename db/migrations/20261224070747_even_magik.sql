CREATE TABLE `monthly_limits` (
	`organization_id` text PRIMARY KEY NOT NULL,
	`calls` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `usage_daily` (
	`organization_id` text NOT NULL,
	`day` text NOT NULL,
	`surface` text NOT NULL,
	`calls` integer NOT NULL,
	PRIMARY KEY(`organization_id`, `day`, `surface`)
);
