import { describe, expect, it } from "vitest";
import { generateTimetable, detectConflicts, validateEntryUpdate } from "./generator";

const DEFAULT_SETTINGS = {
  workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  totalSlots: 8,
  morningBreakSlot: 4,
  lunchBreakSlot: 6,
};

describe("generateTimetable", () => {
  it("returns empty results when no batches are provided", () => {
    const result = generateTimetable([], [], [], DEFAULT_SETTINGS);
    expect(result.slots).toHaveLength(0);
    expect(result.conflicts).toHaveLength(0);
  });

  it("generates entries when batches, faculties, and rooms are provided", () => {
    const faculties = [
      { id: 1, name: "Dr. Smith", department: "CS", subjects: ["DSA", "DBMS"], maxHoursPerWeek: 20, maxHoursPerDay: 4, availability: ["Mon", "Tue", "Wed", "Thu", "Fri"] },
    ];
    const batches = [
      { id: 1, name: "CS-A", year: 3, section: "A", semester: 5, department: "CS", subjects: ["DSA", "DBMS"], studentCount: 40 },
    ];
    const rooms = [
      { id: 1, name: "Room 101", number: "101", type: "lecture" as const, capacity: 40, department: "CS", systems: 0 },
    ];
    const result = generateTimetable(faculties, batches, rooms, DEFAULT_SETTINGS);
    expect(result.slots.length).toBeGreaterThan(0);
  });

  it("respects faculty availability constraints", () => {
    const faculties = [
      { id: 1, name: "Dr. Smith", department: "CS", subjects: ["DSA"], maxHoursPerWeek: 20, maxHoursPerDay: 2, availability: ["Mon"] },
    ];
    const batches = [
      { id: 1, name: "CS-A", year: 3, section: "A", semester: 5, department: "CS", subjects: ["DSA"], studentCount: 40 },
    ];
    const rooms = [
      { id: 1, name: "Room 101", number: "101", type: "lecture" as const, capacity: 40, department: "CS", systems: 0 },
    ];
    const result = generateTimetable(faculties, batches, rooms, DEFAULT_SETTINGS);
    // All class/lab entries should be on Monday since faculty is only available on Monday
    const classLabEntries = result.slots.filter(s => s.type === "class" || s.type === "lab");
    const nonMonEntries = classLabEntries.filter(e => e.day !== "Mon");
    expect(nonMonEntries.length).toBe(0);
  });
});

describe("detectConflicts", () => {
  it("detects faculty double-booking", () => {
    const entries = [
      { id: 1, batchId: 1, day: "Mon", slotIndex: 0, subject: "DSA", facultyId: 1, roomId: 1, type: "class" as const },
      { id: 2, batchId: 2, day: "Mon", slotIndex: 0, subject: "DBMS", facultyId: 1, roomId: 2, type: "class" as const },
    ];
    const conflicts = detectConflicts(entries);
    expect(conflicts.length).toBeGreaterThan(0);
    const facultyConflict = conflicts.find((c: any) => c.type === "faculty_double_booking");
    expect(facultyConflict).toBeDefined();
  });

  it("detects room double-booking", () => {
    const entries = [
      { id: 1, batchId: 1, day: "Mon", slotIndex: 0, subject: "DSA", facultyId: 1, roomId: 1, type: "class" as const },
      { id: 2, batchId: 2, day: "Mon", slotIndex: 0, subject: "DBMS", facultyId: 2, roomId: 1, type: "class" as const },
    ];
    const conflicts = detectConflicts(entries);
    expect(conflicts.length).toBeGreaterThan(0);
    const roomConflict = conflicts.find((c: any) => c.type === "room_double_booking");
    expect(roomConflict).toBeDefined();
  });

  it("returns no conflicts for valid schedule", () => {
    const entries = [
      { id: 1, batchId: 1, day: "Mon", slotIndex: 0, subject: "DSA", facultyId: 1, roomId: 1, type: "class" as const },
      { id: 2, batchId: 1, day: "Mon", slotIndex: 1, subject: "DBMS", facultyId: 2, roomId: 2, type: "class" as const },
      { id: 3, batchId: 1, day: "Tue", slotIndex: 0, subject: "DSA", facultyId: 1, roomId: 1, type: "class" as const },
    ];
    const conflicts = detectConflicts(entries);
    expect(conflicts).toHaveLength(0);
  });
});

describe("validateEntryUpdate", () => {
  it("returns conflicts when update creates a double-booking", () => {
    const existingEntries = [
      { id: 1, batchId: 1, day: "Mon", slotIndex: 0, subject: "DSA", facultyId: 1, roomId: 1, type: "class" as const },
      { id: 2, batchId: 2, day: "Mon", slotIndex: 0, subject: "DBMS", facultyId: 2, roomId: 2, type: "class" as const },
    ];
    const faculties = [
      { id: 1, availability: ["Mon", "Tue"], maxHoursPerDay: 4 },
      { id: 2, availability: ["Mon", "Tue"], maxHoursPerDay: 4 },
    ];
    // Update entry 2 to use the same faculty as entry 1
    const updatedEntry = { ...existingEntries[1], facultyId: 1 };
    const conflicts = validateEntryUpdate(updatedEntry, existingEntries, faculties);
    expect(conflicts.length).toBeGreaterThan(0);
  });

  it("returns no conflicts for safe update", () => {
    const existingEntries = [
      { id: 1, batchId: 1, day: "Mon", slotIndex: 0, subject: "DSA", facultyId: 1, roomId: 1, type: "class" as const },
      { id: 2, batchId: 2, day: "Mon", slotIndex: 1, subject: "DBMS", facultyId: 2, roomId: 2, type: "class" as const },
    ];
    const faculties = [
      { id: 1, availability: ["Mon", "Tue"], maxHoursPerDay: 4 },
      { id: 2, availability: ["Mon", "Tue"], maxHoursPerDay: 4 },
    ];
    // Update entry 2 subject only (no conflict)
    const updatedEntry = { ...existingEntries[1], subject: "OS" };
    const conflicts = validateEntryUpdate(updatedEntry, existingEntries, faculties);
    expect(conflicts).toHaveLength(0);
  });
});
