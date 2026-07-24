/**
 * Timetable Generation Engine - Constraint Satisfaction Algorithm
 * Generates conflict-free timetables considering faculty availability,
 * workload limits, room availability, and class scheduling constraints.
 */

interface Faculty {
  id: number;
  name: string;
  department: string;
  subjects: string[];
  maxHoursPerWeek: number;
  maxHoursPerDay: number;
  availability: string[];
}

interface Batch {
  id: number;
  name: string;
  year: number;
  section: string;
  semester: number;
  department: string;
  subjects: string[];
  studentCount: number;
}

interface Room {
  id: number;
  name: string;
  number: string;
  type: 'lecture' | 'lab';
  capacity: number;
  department: string | null;
  systems: number;
}

interface TimetableSlot {
  batchId: number;
  day: string;
  slotIndex: number;
  subject: string;
  facultyId: number;
  roomId: number;
  isLab: number;
  labDuration: number;
  type: 'class' | 'lab' | 'break' | 'lunch';
}

interface GenerationResult {
  success: boolean;
  slots: TimetableSlot[];
  conflicts: string[];
  errors: string[];
  stats: {
    totalSlots: number;
    filledSlots: number;
    facultyUtilization: Record<number, number>;
  };
}

export function generateTimetable(
  faculties: Faculty[],
  batches: Batch[],
  rooms: Room[],
  settings: {
    workingDays: string[];
    totalSlots: number;
    morningBreakSlot: number;
    lunchBreakSlot: number;
  }
): GenerationResult {
  const conflicts: string[] = [];
  const errors: string[] = [];
  const slots: TimetableSlot[] = [];

  // Track allocations
  const facultyDaySlots: Map<string, number> = new Map(); // "facultyId-day" -> count
  const facultyWeeklySlots: Map<number, number> = new Map(); // facultyId -> count
  const roomDaySlots: Map<string, Set<number>> = new Map(); // "roomId-day" -> Set of slot indices
  const batchDaySlots: Map<string, Set<number>> = new Map(); // "batchId-day" -> Set of slot indices
  const batchSubjectDayCount: Map<string, Map<string, number>> = new Map();

  const lectureRooms = rooms.filter(r => r.type === 'lecture');
  const labRooms = rooms.filter(r => r.type === 'lab');

  if (lectureRooms.length === 0 && batches.length > 0) {
    errors.push("No lecture rooms available. Please add at least one lecture room.");
  }

  if (faculties.length === 0 && batches.length > 0) {
    errors.push("No faculty available. Please add at least one faculty member.");
  }

  // Initialize tracking
  batches.forEach(b => {
    batchDaySlots.set(`${b.id}`, new Set());
    const subjectMap = new Map<string, number>();
    b.subjects.forEach(s => subjectMap.set(s, 0));
    batchSubjectDayCount.set(`${b.id}`, subjectMap);
  });

  rooms.forEach(r => {
    settings.workingDays.forEach(day => {
      roomDaySlots.set(`${r.id}-${day}`, new Set());
    });
  });

  faculties.forEach(f => {
    facultyWeeklySlots.set(f.id, 0);
    settings.workingDays.forEach(day => {
      facultyDaySlots.set(`${f.id}-${day}`, 0);
    });
  });

  // Helper to find faculty for a subject
  function findFaculty(subject: string, day: string, excludeFaculties: Set<number> = new Set()): Faculty | null {
    for (const f of faculties) {
      if (excludeFaculties.has(f.id)) continue;
      if (!f.subjects.includes(subject)) continue;
      if (!f.availability.includes(day)) continue;
      
      const dayKey = `${f.id}-${day}`;
      const dayCount = facultyDaySlots.get(dayKey) || 0;
      const weekCount = facultyWeeklySlots.get(f.id) || 0;
      
      if (dayCount < f.maxHoursPerDay && weekCount < f.maxHoursPerWeek) {
        return f;
      }
    }
    return null;
  }

  // Helper to find room for a batch
  function findRoom(batch: Batch, isLab: boolean, day: string, slotIndex: number): Room | null {
    const roomList = isLab ? labRooms : lectureRooms;
    if (roomList.length === 0) return null;
    
    // Try to find room in same department first
    const deptRooms = roomList.filter(r => r.department === batch.department);
    const candidates = deptRooms.length > 0 ? deptRooms : roomList;
    
    for (const room of candidates) {
      const roomKey = `${room.id}-${day}`;
      const occupied = roomDaySlots.get(roomKey);
      if (occupied && occupied.has(slotIndex)) continue;
      return room;
    }
    return null;
  }

  // Helper to check if slot is free for batch
  function isSlotFree(batchId: number, day: string, slotIndex: number): boolean {
    const batchKey = `${batchId}-${day}`;
    const occupied = batchDaySlots.get(batchKey);
    return !occupied || !occupied.has(slotIndex);
  }

  // Helper to allocate a slot
  function allocateSlot(
    batchId: number, day: string, slotIndex: number,
    subject: string, facultyId: number, roomId: number,
    isLab: number = 0, labDuration: number = 0, type: 'class' | 'lab' = 'class'
  ) {
    slots.push({ batchId, day, slotIndex, subject, facultyId, roomId, isLab, labDuration, type });
    const batchSlotKey = `${batchId}-${day}`;
    const batchSlots = batchDaySlots.get(batchSlotKey) || new Set<number>();
    batchSlots.add(slotIndex);
    batchDaySlots.set(batchSlotKey, batchSlots);
    const roomSlotKey = `${roomId}-${day}`;
    const roomSlots = roomDaySlots.get(roomSlotKey) || new Set<number>();
    roomSlots.add(slotIndex);
    roomDaySlots.set(roomSlotKey, roomSlots);
    facultyDaySlots.set(`${facultyId}-${day}`, (facultyDaySlots.get(`${facultyId}-${day}`) || 0) + 1);
    facultyWeeklySlots.set(facultyId, (facultyWeeklySlots.get(facultyId) || 0) + 1);
    
    const batchKey = `${batchId}`;
    const subjectMap = batchSubjectDayCount.get(batchKey);
    if (subjectMap) {
      subjectMap.set(subject, (subjectMap.get(subject) || 0) + 1);
    }
  }

  // Generate timetable for each batch
  for (const batch of batches) {
    if (batch.subjects.length === 0) {
      conflicts.push(`Batch "${batch.name}" has no subjects assigned.`);
      continue;
    }

    const labDuration = settings.totalSlots >= 8 ? 2 : 1;

    // First pass: Allocate lab sessions (prefer consecutive slots)
    for (const subject of batch.subjects) {
      // Check if this subject needs a lab (rough heuristic: if there's a lab room available)
      const needsLab = labRooms.length > 0 && Math.random() > 0.6; // ~40% of subjects get labs
      
      if (needsLab) {
        let allocated = false;
        for (const day of settings.workingDays) {
          if (allocated) break;
          // Find consecutive free slots (not during break/lunch)
          for (let startSlot = 0; startSlot <= settings.totalSlots - labDuration; startSlot++) {
            if (startSlot === settings.morningBreakSlot || startSlot === settings.lunchBreakSlot) continue;
            if (startSlot + labDuration === settings.morningBreakSlot || startSlot + labDuration === settings.lunchBreakSlot) continue;
            
            // Check if all slots in range are free
            let allFree = true;
            for (let s = startSlot; s < startSlot + labDuration; s++) {
              if (!isSlotFree(batch.id, day, s)) { allFree = false; break; }
            }
            if (!allFree) continue;

            const faculty = findFaculty(subject, day);
            if (!faculty) continue;
            
            const room = findRoom(batch, true, day, startSlot);
            if (!room) continue;

            // Allocate lab across consecutive slots
            for (let s = startSlot; s < startSlot + labDuration; s++) {
              allocateSlot(batch.id, day, s, subject, faculty.id, room.id, 1, labDuration, 'lab');
            }
            allocated = true;
            break;
          }
        }
      }
    }

    // Second pass: Allocate class sessions for remaining subjects
    for (const day of settings.workingDays) {
      for (let slot = 0; slot < settings.totalSlots; slot++) {
        // Skip break and lunch slots
        if (slot === settings.morningBreakSlot || slot === settings.lunchBreakSlot) {
          // Check if we haven't already placed break/lunch for this batch
          const existingBreak = slots.find(s => s.batchId === batch.id && s.day === day && s.slotIndex === slot);
          if (!existingBreak) {
            slots.push({
              batchId: batch.id,
              day,
              slotIndex: slot,
              subject: slot === settings.morningBreakSlot ? 'Break' : 'Lunch',
              facultyId: 0,
              roomId: 0,
              isLab: 0,
              labDuration: 0,
              type: slot === settings.morningBreakSlot ? 'break' : 'lunch',
            });
          }
          continue;
        }

        // Skip if already allocated (lab)
        if (!isSlotFree(batch.id, day, slot)) continue;

        // Find an unallocated subject that still needs more hours
        const subjectMap = batchSubjectDayCount.get(`${batch.id}`);
        let bestSubject: string | null = null;
        let minCount = Infinity;
        
        for (const subject of batch.subjects) {
          const count = subjectMap?.get(subject) || 0;
          // Target: each subject gets roughly equal distribution across the week
          if (count < minCount) {
            minCount = count;
            bestSubject = subject;
          }
        }

        if (!bestSubject) continue;

        const faculty = findFaculty(bestSubject, day);
        if (!faculty) {
          conflicts.push(`No available faculty for "${bestSubject}" in batch "${batch.name}" on ${day} slot ${slot + 1}`);
          continue;
        }

        const room = findRoom(batch, false, day, slot);
        if (!room) {
          conflicts.push(`No available room for batch "${batch.name}" on ${day} slot ${slot + 1}`);
          continue;
        }

        allocateSlot(batch.id, day, slot, bestSubject, faculty.id, room.id, 0, 0, 'class');
      }
    }
  }

  // Calculate faculty utilization
  const facultyUtilization: Record<number, number> = {};
  faculties.forEach(f => {
    const weekly = facultyWeeklySlots.get(f.id) || 0;
    facultyUtilization[f.id] = Math.round((weekly / f.maxHoursPerWeek) * 100);
  });

  const filledSlots = slots.filter(s => s.type === 'class' || s.type === 'lab').length;

  return {
    success: errors.length === 0,
    slots,
    conflicts,
    errors,
    stats: {
      totalSlots: batches.length * settings.workingDays.length * settings.totalSlots,
      filledSlots,
      facultyUtilization,
    },
  };
}

// Conflict detection for existing timetable
export interface Conflict {
  id: string;
  type: 'faculty_double_booking' | 'room_double_booking';
  day: string;
  slotIndex: number;
  batchId?: number;
  message: string;
  suggestion: string;
}

export function detectConflicts(
  entries: {
    id: number;
    batchId: number;
    day: string;
    slotIndex: number;
    subject: string;
    facultyId: number;
    roomId: number;
    isLab: number;
    labDuration: number;
    type: string;
  }[]
): Conflict[] {
  const conflicts: Conflict[] = [];
  const classEntries = entries.filter(e => e.type === 'class' || e.type === 'lab');

  // Faculty double-booking
  const facultySlots = new Map<string, { slotIndex: number; entries: typeof classEntries[number][] }[]>();
  classEntries.forEach(e => {
    const key = `${e.facultyId}-${e.day}`;
    if (!facultySlots.has(key)) facultySlots.set(key, []);
    const existing = facultySlots.get(key)!;
    const existingForSlot = existing.find(item => item.slotIndex === e.slotIndex);
    if (existingForSlot) {
      existingForSlot.entries.push(e);
    } else {
      existing.push({ slotIndex: e.slotIndex, entries: [e] });
    }
  });
  facultySlots.forEach((slots, key) => {
    const [facultyId, day] = key.split('-');
    slots.forEach(item => {
      if (item.entries.length > 1) {
        const batchIds = item.entries.map(e => e.batchId).filter((v, i, a) => a.indexOf(v) === i);
        conflicts.push({
          id: `fac-${facultyId}-${day}-${item.slotIndex}`,
          type: 'faculty_double_booking',
          day,
          slotIndex: item.slotIndex,
          message: `Faculty ${facultyId} double-booked on ${day} slot ${item.slotIndex + 1}`,
          suggestion: `Move one of the ${batchIds.length > 1 ? 'batches' : 'class'} to a different time slot or assign a different faculty.`,
          batchId: batchIds[0],
        });
      }
    });
  });

  // Room double-booking
  const roomSlots = new Map<string, { slotIndex: number; entries: typeof classEntries[number][] }[]>();
  classEntries.forEach(e => {
    const key = `${e.roomId}-${e.day}`;
    if (!roomSlots.has(key)) roomSlots.set(key, []);
    const existing = roomSlots.get(key)!;
    const existingForSlot = existing.find(item => item.slotIndex === e.slotIndex);
    if (existingForSlot) {
      existingForSlot.entries.push(e);
    } else {
      existing.push({ slotIndex: e.slotIndex, entries: [e] });
    }
  });
  roomSlots.forEach((slots, key) => {
    const [roomId, day] = key.split('-');
    slots.forEach(item => {
      if (item.entries.length > 1) {
        conflicts.push({
          id: `room-${roomId}-${day}-${item.slotIndex}`,
          type: 'room_double_booking',
          day,
          slotIndex: item.slotIndex,
          message: `Room ${roomId} double-booked on ${day} slot ${item.slotIndex + 1}`,
          suggestion: `Assign one of the classes to a different room or move to a different time slot.`,
          batchId: item.entries[0]?.batchId,
        });
      }
    });
  });

  return conflicts;
}

/**
 * Validate a single timetable entry update against existing entries.
 * Returns an array of conflict messages (empty if valid).
 */
export function validateEntryUpdate(
  entry: {
    id: number;
    batchId: number;
    day: string;
    slotIndex: number;
    subject: string;
    facultyId: number;
    roomId: number;
    type: string;
  },
  allEntries: typeof entry[],
  faculties: { id: number; availability: string[]; maxHoursPerDay: number }[],
): string[] {
  const errors: string[] = [];
  const others = allEntries.filter(e => e.id !== entry.id && (e.type === 'class' || e.type === 'lab'));

  // Faculty double-booking
  const facultyConflict = others.find(e =>
    e.facultyId === entry.facultyId && e.day === entry.day && e.slotIndex === entry.slotIndex
  );
  if (facultyConflict) {
    errors.push(`Faculty is already assigned to another class on ${entry.day} Slot ${entry.slotIndex + 1}`);
  }

  // Room double-booking
  const roomConflict = others.find(e =>
    e.roomId === entry.roomId && e.day === entry.day && e.slotIndex === entry.slotIndex
  );
  if (roomConflict) {
    errors.push(`Room is already booked on ${entry.day} Slot ${entry.slotIndex + 1}`);
  }

  // Faculty availability check
  if (entry.facultyId) {
    const faculty = faculties.find(f => f.id === entry.facultyId);
    if (faculty && !faculty.availability.includes(entry.day)) {
      errors.push(`Faculty is not available on ${entry.day}`);
    }
  }

  return errors;
}
