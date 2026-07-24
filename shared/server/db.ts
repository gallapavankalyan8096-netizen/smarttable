import { eq, and, desc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users } from "../drizzle/schema";
import {
  faculties, InsertFaculty,
  batches, InsertBatch,
  rooms, InsertRoom,
  settings, InsertSetting,
  timetableEntries, InsertTimetableEntry,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = 'admin'; updateSet.role = 'admin'; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot get user: database not available"); return undefined; }
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ FACULTIES ============
export async function getAllFaculties() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(faculties).orderBy(desc(faculties.createdAt));
}

export async function getFacultyById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(faculties).where(eq(faculties.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createFaculty(data: InsertFaculty) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(faculties).values(data);
  return result[0].insertId;
}

export async function updateFaculty(id: number, data: Partial<InsertFaculty>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(faculties).set(data).where(eq(faculties.id, id));
  return { success: true };
}

export async function deleteFaculty(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(faculties).where(eq(faculties.id, id));
  return { success: true };
}

// ============ BATCHES ============
export async function getAllBatches() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(batches).orderBy(desc(batches.createdAt));
}

export async function getBatchById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(batches).where(eq(batches.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createBatch(data: InsertBatch) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(batches).values(data);
  return result[0].insertId;
}

export async function updateBatch(id: number, data: Partial<InsertBatch>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(batches).set(data).where(eq(batches.id, id));
  return { success: true };
}

export async function deleteBatch(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(batches).where(eq(batches.id, id));
  return { success: true };
}

// ============ ROOMS ============
export async function getAllRooms() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(rooms).orderBy(desc(rooms.createdAt));
}

export async function getRoomById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(rooms).where(eq(rooms.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createRoom(data: InsertRoom) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(rooms).values(data);
  return result[0].insertId;
}

export async function updateRoom(id: number, data: Partial<InsertRoom>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(rooms).set(data).where(eq(rooms.id, id));
  return { success: true };
}

export async function deleteRoom(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(rooms).where(eq(rooms.id, id));
  return { success: true };
}

// ============ SETTINGS ============
export async function getSettings() {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(settings).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function upsertSettings(data: Partial<InsertSetting>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const existing = await getSettings();
  if (existing) {
    await db.update(settings).set(data).where(eq(settings.id, existing.id));
    return existing.id;
  }
  const result = await db.insert(settings).values({ ...data, workingDays: data.workingDays ?? JSON.stringify(["Mon","Tue","Wed","Thu","Fri"]) });
  return result[0].insertId;
}

// ============ TIMETABLE ENTRIES ============
export async function getAllTimetableEntries() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(timetableEntries).orderBy(timetableEntries.batchId, timetableEntries.day, timetableEntries.slotIndex);
}

export async function getTimetableEntriesByBatch(batchId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(timetableEntries).where(eq(timetableEntries.batchId, batchId)).orderBy(timetableEntries.day, timetableEntries.slotIndex);
}

export async function getTimetableEntriesByFaculty(facultyId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(timetableEntries).where(eq(timetableEntries.facultyId, facultyId)).orderBy(timetableEntries.day, timetableEntries.slotIndex);
}

export async function createTimetableEntry(data: InsertTimetableEntry) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(timetableEntries).values(data);
  return result[0].insertId;
}

export async function createTimetableEntriesBatch(entries: InsertTimetableEntry[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  if (entries.length === 0) return [];
  await db.insert(timetableEntries).values(entries);
  return entries.map(() => 0);
}

export async function updateTimetableEntry(id: number, data: Partial<InsertTimetableEntry>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(timetableEntries).set(data).where(eq(timetableEntries.id, id));
  return { success: true };
}

export async function deleteTimetableEntry(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(timetableEntries).where(eq(timetableEntries.id, id));
  return { success: true };
}

export async function deleteTimetableEntriesByBatch(batchId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(timetableEntries).where(eq(timetableEntries.batchId, batchId));
  return { success: true };
}

export async function deleteAllTimetableEntries() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(timetableEntries);
  return { success: true };
}

// ============ DASHBOARD STATS ============
export async function getDashboardStats() {
  const db = await getDb();
  if (!db) return { faculties: 0, batches: 0, rooms: 0, labs: 0, timetables: 0, subjects: 0 };
  const [facCount] = await db.select({ count: sql<number>`count(*)` }).from(faculties);
  const [batCount] = await db.select({ count: sql<number>`count(*)` }).from(batches);
  const [roomCount] = await db.select({ count: sql<number>`count(*)` }).from(rooms).where(eq(rooms.type, 'lecture'));
  const [labCount] = await db.select({ count: sql<number>`count(*)` }).from(rooms).where(eq(rooms.type, 'lab'));
  const [ttCount] = await db.select({ count: sql<number>`count(DISTINCT batchId)` }).from(timetableEntries);
  // Count unique subjects across all batches
  const allBatches = await db.select({ subjects: batches.subjects }).from(batches);
  const allSubjects = new Set<string>();
  allBatches.forEach(b => {
    const subjects = typeof b.subjects === 'string' ? JSON.parse(b.subjects) : b.subjects;
    (subjects as string[]).forEach((s: string) => allSubjects.add(s));
  });
  return {
    faculties: facCount.count,
    batches: batCount.count,
    rooms: roomCount.count,
    labs: labCount.count,
    timetables: ttCount.count,
    subjects: allSubjects.size,
  };
}
