CREATE TABLE `batches` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`year` int NOT NULL,
	`section` varchar(10) NOT NULL,
	`semester` int NOT NULL,
	`department` varchar(100) NOT NULL,
	`subjects` json NOT NULL,
	`studentCount` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `batches_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `faculties` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`department` varchar(100) NOT NULL,
	`subjects` json NOT NULL,
	`maxHoursPerWeek` int NOT NULL DEFAULT 24,
	`maxHoursPerDay` int NOT NULL DEFAULT 6,
	`availability` json NOT NULL,
	`email` varchar(320),
	`phone` varchar(20),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `faculties_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rooms` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`number` varchar(50) NOT NULL,
	`type` enum('lecture','lab') NOT NULL DEFAULT 'lecture',
	`capacity` int NOT NULL DEFAULT 40,
	`department` varchar(100),
	`incharge` varchar(200),
	`systems` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `rooms_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`collegeName` varchar(200) NOT NULL DEFAULT '',
	`department` varchar(100) NOT NULL DEFAULT '',
	`academicYear` varchar(20) NOT NULL DEFAULT '',
	`semester` int NOT NULL DEFAULT 1,
	`startTime` varchar(20) NOT NULL DEFAULT '8:00 AM',
	`endTime` varchar(20) NOT NULL DEFAULT '5:00 PM',
	`periodDuration` int NOT NULL DEFAULT 50,
	`morningBreak` varchar(20) NOT NULL DEFAULT '10:30 AM',
	`lunchBreak` varchar(20) NOT NULL DEFAULT '12:30 PM',
	`workingDays` json NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `timetableEntries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`batchId` int NOT NULL,
	`day` varchar(10) NOT NULL,
	`slotIndex` int NOT NULL,
	`subject` varchar(100) NOT NULL,
	`facultyId` int NOT NULL,
	`roomId` int NOT NULL,
	`isLab` int DEFAULT 0,
	`labDuration` int DEFAULT 0,
	`type` varchar(20) DEFAULT 'class',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `timetableEntries_id` PRIMARY KEY(`id`)
);
