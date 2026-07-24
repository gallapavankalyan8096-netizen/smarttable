import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Faculty table - stores faculty members
 */
export const faculties = mysqlTable("faculties", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  department: varchar("department", { length: 100 }).notNull(),
  subjects: json("subjects").notNull(), // JSON array of subject names
  maxHoursPerWeek: int("maxHoursPerWeek").default(24).notNull(),
  maxHoursPerDay: int("maxHoursPerDay").default(6).notNull(),
  availability: json("availability").notNull(), // JSON array: ["Mon","Tue",...]
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 20 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Faculty = typeof faculties.$inferSelect;
export type InsertFaculty = typeof faculties.$inferInsert;

/**
 * Student Batches table
 */
export const batches = mysqlTable("batches", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  year: int("year").notNull(),
  section: varchar("section", { length: 10 }).notNull(),
  semester: int("semester").notNull(),
  department: varchar("department", { length: 100 }).notNull(),
  subjects: json("subjects").notNull(), // JSON array of subject names
  studentCount: int("studentCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Batch = typeof batches.$inferSelect;
export type InsertBatch = typeof batches.$inferInsert;

/**
 * Rooms/Classrooms/Labs table
 */
export const rooms = mysqlTable("rooms", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  number: varchar("number", { length: 50 }).notNull(),
  type: mysqlEnum("type", ["lecture", "lab"]).default("lecture").notNull(),
  capacity: int("capacity").default(40).notNull(),
  department: varchar("department", { length: 100 }),
  incharge: varchar("incharge", { length: 200 }),
  systems: int("systems").default(0), // for labs
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Room = typeof rooms.$inferSelect;
export type InsertRoom = typeof rooms.$inferInsert;

/**
 * Timetable Settings table
 */
export const settings = mysqlTable("settings", {
  id: int("id").autoincrement().primaryKey(),
  collegeName: varchar("collegeName", { length: 200 }).default("").notNull(),
  department: varchar("department", { length: 100 }).default("").notNull(),
  academicYear: varchar("academicYear", { length: 20 }).default("").notNull(),
  semester: int("semester").default(1).notNull(),
  startTime: varchar("startTime", { length: 20 }).default("8:00 AM").notNull(),
  endTime: varchar("endTime", { length: 20 }).default("5:00 PM").notNull(),
  periodDuration: int("periodDuration").default(50).notNull(), // minutes
  morningBreak: varchar("morningBreak", { length: 20 }).default("10:30 AM").notNull(),
  lunchBreak: varchar("lunchBreak", { length: 20 }).default("12:30 PM").notNull(),
  workingDays: json("workingDays").notNull(), // ["Mon","Tue","Wed","Thu","Fri"]
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Setting = typeof settings.$inferSelect;
export type InsertSetting = typeof settings.$inferInsert;

/**
 * Timetable entries table - stores generated timetable slots
 */
export const timetableEntries = mysqlTable("timetableEntries", {
  id: int("id").autoincrement().primaryKey(),
  batchId: int("batchId").notNull(),
  day: varchar("day", { length: 10 }).notNull(), // Mon, Tue, Wed, Thu, Fri
  slotIndex: int("slotIndex").notNull(), // 0-based index of the slot
  subject: varchar("subject", { length: 100 }).notNull(),
  facultyId: int("facultyId").notNull(),
  roomId: int("roomId").notNull(),
  isLab: int("isLab").default(0), // 1 if lab session, 0 otherwise
  labDuration: int("labDuration").default(0), // number of consecutive slots for lab
  type: varchar("type", { length: 20 }).default("class"), // class, lab, break, lunch
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TimetableEntry = typeof timetableEntries.$inferSelect;
export type InsertTimetableEntry = typeof timetableEntries.$inferInsert;

// Export types
export type FacultyType = typeof faculties.$inferSelect;
export type InsertFacultyType = typeof faculties.$inferInsert;
export type BatchType = typeof batches.$inferSelect;
export type InsertBatchType = typeof batches.$inferInsert;
export type RoomType = typeof rooms.$inferSelect;
export type InsertRoomType = typeof rooms.$inferInsert;
export type TimetableEntryType = typeof timetableEntries.$inferSelect;
export type InsertTimetableEntryType = typeof timetableEntries.$inferInsert;
