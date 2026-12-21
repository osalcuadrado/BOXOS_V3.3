CREATE TABLE `feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`category` text NOT NULL,
	`language` text NOT NULL,
	`item_id` text,
	`item_name` text,
	`section` text NOT NULL,
	`message` text NOT NULL,
	`attachment_path` text,
	`content_type` text,
	`actor_window` text NOT NULL,
	`created_ms` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `feedback_by_window` ON `feedback` (`actor_window`,`created_ms`);