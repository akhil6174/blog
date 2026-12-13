ALTER TABLE `certificates` ADD `email` text;--> statement-breakpoint
ALTER TABLE `certificates` ADD `user_id` text;--> statement-breakpoint
ALTER TABLE `certificates` ADD `start_on` text;--> statement-breakpoint
ALTER TABLE `certificates` ADD `end_on` text;--> statement-breakpoint
CREATE INDEX `certificates_email_idx` ON `certificates` (`email`);--> statement-breakpoint
CREATE INDEX `certificates_user_idx` ON `certificates` (`user_id`);