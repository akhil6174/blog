CREATE TABLE `offerings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`tagline` text,
	`summary` text,
	`body` text,
	`icon` text,
	`cover` text,
	`gallery` text DEFAULT '[]' NOT NULL,
	`links` text DEFAULT '[]' NOT NULL,
	`files` text DEFAULT '[]' NOT NULL,
	`badge` text,
	`price` text,
	`cta_label` text,
	`cta_url` text,
	`published` integer DEFAULT false NOT NULL,
	`sort` integer DEFAULT 100 NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `offerings_slug_idx` ON `offerings` (`slug`);--> statement-breakpoint
CREATE INDEX `offerings_kind_idx` ON `offerings` (`kind`,`published`,`sort`);