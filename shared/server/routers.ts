import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import * as db from "./db";
import { generateTimetable, detectConflicts, validateEntryUpdate } from "./generator";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ============ FACULTIES ============
  faculty: router({
    list: publicProcedure.query(async () => {
      return db.getAllFaculties();
    }),
    getById: publicProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return db.getFacultyById(input.id);
    }),
    create: protectedProcedure.input(z.object({
      name: z.string().min(1),
      department: z.string().min(1),
      subjects: z.array(z.string()),
      maxHoursPerWeek: z.number().min(1).max(40).default(24),
      maxHoursPerDay: z.number().min(1).max(10).default(6),
      availability: z.array(z.string()),
      email: z.string().email().optional(),
      phone: z.string().optional(),
    })).mutation(async ({ input }) => {
      const id = await db.createFaculty({ ...input, availability: JSON.stringify(input.availability) });
      return { id };
    }),
    update: protectedProcedure.input(z.object({
      id: z.number(),
      name: z.string().min(1),
      department: z.string().min(1),
      subjects: z.array(z.string()),
      maxHoursPerWeek: z.number().min(1).max(40),
      maxHoursPerDay: z.number().min(1).max(10),
      availability: z.array(z.string()),
      email: z.string().optional(),
      phone: z.string().optional(),
    })).mutation(async ({ input }) => {
      const { id, ...data } = input;
      return db.updateFaculty(id, { ...data, availability: JSON.stringify(data.availability) });
    }),
    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      return db.deleteFaculty(input.id);
    }),
  }),

  // ============ BATCHES ============
  batch: router({
    list: publicProcedure.query(async () => {
      return db.getAllBatches();
    }),
    getById: publicProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return db.getBatchById(input.id);
    }),
    create: protectedProcedure.input(z.object({
      name: z.string().min(1),
      year: z.number().min(1).max(5),
      section: z.string().min(1),
      semester: z.number().min(1).max(10),
      department: z.string().min(1),
      subjects: z.array(z.string()),
      studentCount: z.number().min(0).default(0),
    })).mutation(async ({ input }) => {
      const id = await db.createBatch(input);
      return { id };
    }),
    update: protectedProcedure.input(z.object({
      id: z.number(),
      name: z.string().min(1),
      year: z.number().min(1).max(5),
      section: z.string().min(1),
      semester: z.number().min(1).max(10),
      department: z.string().min(1),
      subjects: z.array(z.string()),
      studentCount: z.number().min(0),
    })).mutation(async ({ input }) => {
      const { id, ...data } = input;
      return db.updateBatch(id, data);
    }),
    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      return db.deleteBatch(input.id);
    }),
  }),

  // ============ ROOMS ============
  room: router({
    list: publicProcedure.query(async () => {
      return db.getAllRooms();
    }),
    getById: publicProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return db.getRoomById(input.id);
    }),
    create: protectedProcedure.input(z.object({
      name: z.string().min(1),
      number: z.string().min(1),
      type: z.enum(['lecture', 'lab']),
      capacity: z.number().min(1).max(500),
      department: z.string().optional(),
      incharge: z.string().optional(),
      systems: z.number().min(0).optional(),
    })).mutation(async ({ input }) => {
      const id = await db.createRoom(input);
      return { id };
    }),
    update: protectedProcedure.input(z.object({
      id: z.number(),
      name: z.string().min(1),
      number: z.string().min(1),
      type: z.enum(['lecture', 'lab']),
      capacity: z.number().min(1).max(500),
      department: z.string().optional(),
      incharge: z.string().optional(),
      systems: z.number().min(0).optional(),
    })).mutation(async ({ input }) => {
      const { id, ...data } = input;
      return db.updateRoom(id, data);
    }),
    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      return db.deleteRoom(input.id);
    }),
  }),

  // ============ SETTINGS ============
  setting: router({
    get: publicProcedure.query(async () => {
      return db.getSettings();
    }),
    upsert: protectedProcedure.input(z.object({
      collegeName: z.string().optional(),
      department: z.string().optional(),
      academicYear: z.string().optional(),
      semester: z.number().min(1).max(10).optional(),
      startTime: z.string().optional(),
      endTime: z.string().optional(),
      periodDuration: z.number().min(30).max(120).optional(),
      morningBreak: z.string().optional(),
      lunchBreak: z.string().optional(),
      workingDays: z.array(z.string()).optional(),
    })).mutation(async ({ input }) => {
      return db.upsertSettings(input);
    }),
  }),

  // ============ TIMETABLE ============
  timetable: router({
    list: publicProcedure.query(async () => {
      return db.getAllTimetableEntries();
    }),
    byBatch: publicProcedure.input(z.object({ batchId: z.number() })).query(async ({ input }) => {
      return db.getTimetableEntriesByBatch(input.batchId);
    }),
    byFaculty: publicProcedure.input(z.object({ facultyId: z.number() })).query(async ({ input }) => {
      return db.getTimetableEntriesByFaculty(input.facultyId);
    }),
    generate: protectedProcedure.input(z.object({
      batchId: z.number(),
    })).mutation(async ({ input }) => {
      const batch = await db.getBatchById(input.batchId);
      if (!batch) throw new TRPCError({ code: 'NOT_FOUND', message: 'Batch not found' });
      
      const allFaculties = await db.getAllFaculties();
      const allRooms = await db.getAllRooms();
      const allSettings = await db.getSettings();
      
      if (!allSettings) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Settings not configured' });

      // Parse settings
      const workingDays = typeof allSettings.workingDays === 'string' ? JSON.parse(allSettings.workingDays) : allSettings.workingDays;
      
      // Calculate total slots
      const startMinutes = timeToMinutes(allSettings.startTime);
      const endMinutes = timeToMinutes(allSettings.endTime);
      const totalMinutes = endMinutes - startMinutes;
      const totalSlots = Math.floor(totalMinutes / allSettings.periodDuration);
      
      // Find break and lunch slot indices
      const morningBreakMinutes = timeToMinutes(allSettings.morningBreak);
      const lunchBreakMinutes = timeToMinutes(allSettings.lunchBreak);
      const morningBreakSlot = Math.floor((morningBreakMinutes - startMinutes) / allSettings.periodDuration);
      const lunchBreakSlot = Math.floor((lunchBreakMinutes - startMinutes) / allSettings.periodDuration);

      // Transform faculty data
      const facultyList = allFaculties.map(f => ({
        id: f.id,
        name: f.name,
        department: f.department,
        subjects: typeof f.subjects === 'string' ? JSON.parse(f.subjects) : (f.subjects as string[]),
        maxHoursPerWeek: f.maxHoursPerWeek,
        maxHoursPerDay: f.maxHoursPerDay,
        availability: typeof f.availability === 'string' ? JSON.parse(f.availability) : (f.availability as string[]),
      }));

      const batchList = [{
        id: batch.id,
        name: batch.name,
        year: batch.year,
        section: batch.section,
        semester: batch.semester,
        department: batch.department,
        subjects: typeof batch.subjects === 'string' ? JSON.parse(batch.subjects) : (batch.subjects as string[]),
        studentCount: batch.studentCount,
      }];

      const roomList = allRooms.map(r => ({
        id: r.id,
        name: r.name,
        number: r.number,
        type: r.type as 'lecture' | 'lab',
        capacity: r.capacity,
        department: r.department,
        systems: r.systems ?? 0,
      }));

      // Generate timetable
      const result = generateTimetable(facultyList, batchList, roomList, {
        workingDays,
        totalSlots,
        morningBreakSlot,
        lunchBreakSlot,
      });

      if (result.errors.length > 0) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: result.errors.join('; ') });
      }

      // Delete existing entries for this batch and create new ones
      await db.deleteTimetableEntriesByBatch(input.batchId);
      
      const entries = result.slots.map(s => ({
        batchId: s.batchId,
        day: s.day,
        slotIndex: s.slotIndex,
        subject: s.subject,
        facultyId: s.facultyId,
        roomId: s.roomId,
        isLab: s.isLab,
        labDuration: s.labDuration,
        type: s.type,
      }));

      if (entries.length > 0) {
        await db.createTimetableEntriesBatch(entries);
      }

      // Detect conflicts
      const conflicts = detectConflicts(entries.map((e, i) => ({ ...e, id: i, isLab: e.isLab ?? 0, labDuration: e.labDuration ?? 0, type: e.type ?? 'class' })));

      return {
        success: result.success,
        slots: result.slots.length,
        filledSlots: result.stats.filledSlots,
        conflicts: conflicts,
        warnings: result.conflicts,
        facultyUtilization: result.stats.facultyUtilization,
      };
    }),
    generateAll: protectedProcedure.mutation(async () => {
      const allFaculties = await db.getAllFaculties();
      const allBatches = await db.getAllBatches();
      const allRooms = await db.getAllRooms();
      const allSettings = await db.getSettings();
      
      if (!allSettings) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Settings not configured' });

      const workingDays = typeof allSettings.workingDays === 'string' ? JSON.parse(allSettings.workingDays) : allSettings.workingDays;
      const startMinutes = timeToMinutes(allSettings.startTime);
      const endMinutes = timeToMinutes(allSettings.endTime);
      const totalMinutes = endMinutes - startMinutes;
      const totalSlots = Math.floor(totalMinutes / allSettings.periodDuration);
      const morningBreakSlot = Math.floor((timeToMinutes(allSettings.morningBreak) - startMinutes) / allSettings.periodDuration);
      const lunchBreakSlot = Math.floor((timeToMinutes(allSettings.lunchBreak) - startMinutes) / allSettings.periodDuration);

      const facultyList = allFaculties.map(f => ({
        id: f.id, name: f.name, department: f.department,
        subjects: typeof f.subjects === 'string' ? JSON.parse(f.subjects) : (f.subjects as string[]),
        maxHoursPerWeek: f.maxHoursPerWeek, maxHoursPerDay: f.maxHoursPerDay,
        availability: typeof f.availability === 'string' ? JSON.parse(f.availability) : (f.availability as string[]),
      }));

      const batchList = allBatches.map(b => ({
        id: b.id, name: b.name, year: b.year, section: b.section, semester: b.semester,
        department: b.department,
        subjects: typeof b.subjects === 'string' ? JSON.parse(b.subjects) : (b.subjects as string[]),
        studentCount: b.studentCount,
      }));

      const roomList = allRooms.map(r => ({
        id: r.id, name: r.name, number: r.number, type: r.type as 'lecture' | 'lab',
        capacity: r.capacity, department: r.department, systems: r.systems ?? 0,
      }));

      const result = generateTimetable(facultyList, batchList, roomList, {
        workingDays, totalSlots, morningBreakSlot, lunchBreakSlot,
      });

      if (result.errors.length > 0) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: result.errors.join('; ') });
      }

      await db.deleteAllTimetableEntries();
      
      const entries = result.slots.map(s => ({
        batchId: s.batchId, day: s.day, slotIndex: s.slotIndex,
        subject: s.subject, facultyId: s.facultyId, roomId: s.roomId,
        isLab: s.isLab, labDuration: s.labDuration, type: s.type,
      }));

      if (entries.length > 0) await db.createTimetableEntriesBatch(entries);

      const allEntries = await db.getAllTimetableEntries();
      const conflicts = detectConflicts(allEntries.map((e, i) => ({ ...e, id: i, isLab: e.isLab ?? 0, labDuration: e.labDuration ?? 0, type: e.type ?? 'class' })));

      return {
        success: result.success,
        slots: result.slots.length,
        filledSlots: result.stats.filledSlots,
        conflicts,
        warnings: result.conflicts,
        facultyUtilization: result.stats.facultyUtilization,
      };
    }),
    update: protectedProcedure.input(z.object({
      id: z.number(),
      subject: z.string().optional(),
      facultyId: z.number().optional(),
      roomId: z.number().optional(),
      day: z.string().optional(),
      slotIndex: z.number().optional(),
    })).mutation(async ({ input }) => {
      const { id, ...data } = input;
      const allEntries = await db.getAllTimetableEntries();
      const allFaculties = await db.getAllFaculties();
      // Server-side re-validation
      const current = allEntries.find(e => e.id === id);
      if (current) {
        const merged = {
          id: current.id,
          batchId: current.batchId,
          day: (data as any).day ?? current.day,
          slotIndex: (data as any).slotIndex ?? current.slotIndex,
          subject: data.subject ?? current.subject ?? '',
          facultyId: data.facultyId ?? current.facultyId ?? 0,
          roomId: data.roomId ?? current.roomId ?? 0,
          type: current.type || 'class',
        };
        const conflicts = validateEntryUpdate(merged, allEntries.map(e => ({
          id: e.id, batchId: e.batchId, day: e.day, slotIndex: e.slotIndex,
          subject: e.subject || '', facultyId: e.facultyId || 0, roomId: e.roomId || 0, type: e.type || 'class',
        })), allFaculties.map(f => ({ id: f.id, availability: typeof f.availability === 'string' ? JSON.parse(f.availability) : (f.availability || []), maxHoursPerDay: f.maxHoursPerDay })));
        if (conflicts.length > 0) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: conflicts.join('; ') });
        }
      }
      return db.updateTimetableEntry(id, data);
    }),
    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      return db.deleteTimetableEntry(input.id);
    }),
    clearBatch: protectedProcedure.input(z.object({ batchId: z.number() })).mutation(async ({ input }) => {
      return db.deleteTimetableEntriesByBatch(input.batchId);
    }),
    clearAll: protectedProcedure.mutation(async () => {
      return db.deleteAllTimetableEntries();
    }),
    detectConflicts: publicProcedure.query(async () => {
      const entries = await db.getAllTimetableEntries();
      return detectConflicts(entries.map((e, i) => ({ ...e, id: i, isLab: e.isLab ?? 0, labDuration: e.labDuration ?? 0, type: e.type ?? 'class' })));
    }),
  }),

  // ============ DASHBOARD ============
  dashboard: router({
    stats: publicProcedure.query(async () => {
      return db.getDashboardStats();
    }),
  }),
});

function timeToMinutes(timeStr: string): number {
  const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3]?.toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export type AppRouter = typeof appRouter;
