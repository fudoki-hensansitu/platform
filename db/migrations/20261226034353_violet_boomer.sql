CREATE TABLE `credits` (
	`organization_id` text NOT NULL,
	`source` text NOT NULL,
	`granted_micros` integer NOT NULL,
	`remaining_micros` integer NOT NULL,
	`expires_on` text,
	PRIMARY KEY(`organization_id`, `source`)
);
--> statement-breakpoint
ALTER TABLE `usage_daily` ADD `amount_micros` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
UPDATE `usage_daily` SET `amount_micros` = `calls` * 100000 WHERE `calls` > 0;
--> statement-breakpoint
INSERT INTO `credits` (`organization_id`, `source`, `granted_micros`, `remaining_micros`, `expires_on`)
SELECT `organization_id`, 'free:' || strftime('%Y-%m', 'now', '+9 hours'), 100000000, max(0, 100000000 - sum(`amount_micros`)), date('now', '+9 hours', 'start of month', '+1 month')
FROM `usage_daily`
WHERE `day` >= date('now', '+9 hours', 'start of month') AND `day` < date('now', '+9 hours', 'start of month', '+1 month')
GROUP BY `organization_id`;
