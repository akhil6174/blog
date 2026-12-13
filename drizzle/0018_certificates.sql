CREATE TABLE `certificates` (
	`code` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`college` text,
	`role` text NOT NULL,
	`period` text NOT NULL,
	`details` text,
	`issued_on` text NOT NULL,
	`revoked` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `certificates_kind_idx` ON `certificates` (`kind`,`created_at`);