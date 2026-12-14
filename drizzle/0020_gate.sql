CREATE TABLE `gate_enrollments` (
	`user_id` text NOT NULL,
	`subject` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	PRIMARY KEY(`user_id`, `subject`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `gate_progress` (
	`user_id` text NOT NULL,
	`subject` text NOT NULL,
	`q` integer NOT NULL,
	`solved_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `subject`, `q`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
