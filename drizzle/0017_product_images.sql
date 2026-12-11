-- Card images for the Products page (shipped in public/images/products/), live demo links for two services, and
-- starting counters (D-053). Only fills what is empty, so later edits made on /admin/products are kept.
UPDATE `offerings` SET `cover` = '/images/products/routealike.webp', `updated_at` = unixepoch() WHERE `slug` = 'routealike' AND `cover` IS NULL;
--> statement-breakpoint
UPDATE `offerings` SET `cover` = '/images/products/restaurant-demo.webp', `links` = '[{"label":"Live demo","url":"https://darling-dango-9e7bda.netlify.app/"}]', `updated_at` = unixepoch() WHERE `slug` = 'restaurant-automation' AND `cover` IS NULL AND `links` = '[]';
--> statement-breakpoint
UPDATE `offerings` SET `cover` = '/images/products/hospital-demo.webp', `links` = '[{"label":"Live demo","url":"https://pitambaran.netlify.app/"}]', `updated_at` = unixepoch() WHERE `slug` = 'hospital-automation' AND `cover` IS NULL AND `links` = '[]';
--> statement-breakpoint
UPDATE `offerings` SET `cover` = '/images/products/ai-enablement.svg', `updated_at` = unixepoch() WHERE `slug` = 'ai-enablement' AND `cover` IS NULL;
--> statement-breakpoint
UPDATE `offerings` SET `cover` = '/images/products/ai-automation.svg', `updated_at` = unixepoch() WHERE `slug` = 'ai-automation-production' AND `cover` IS NULL;
--> statement-breakpoint
INSERT OR IGNORE INTO `settings` (`key`, `value`, `updated_at`) VALUES ('products_stats', '[{"label":"Colleges on RouteAlike","value":"107+"},{"label":"Services delivered","value":""},{"label":"Clients served","value":""}]', unixepoch());
