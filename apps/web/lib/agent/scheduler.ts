// lib/agent/scheduler.ts — Allocates posts to time slots across the week

// Nepal Time (NPT) = UTC+5:45. Prime posting times:
// 11am NPT = 05:15 UTC (morning slot)
// 7pm NPT  = 13:15 UTC (evening slot)
const MORNING_HOUR_UTC = 5;
const MORNING_MIN_UTC = 15;
const EVENING_HOUR_UTC = 13;
const EVENING_MIN_UTC = 15;

export type Slot = {
  date: Date;
  platform: "instagram" | "facebook";
  dayIndex: number;  // Which day in the sequence (groups platforms by entity)
};

// For each day, build 2 slots: IG morning + FB evening (same entity gets cross-posted)
export function buildScheduleSlots(opts: {
  daysAhead: number;
  startFrom?: Date;
}): Slot[] {
  const slots: Slot[] = [];
  const start = opts.startFrom ?? (() => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + 1);
    return d;
  })();

  for (let dayOffset = 0; dayOffset < opts.daysAhead; dayOffset++) {
    const baseDate = new Date(start);
    baseDate.setUTCDate(baseDate.getUTCDate() + dayOffset);

    // IG morning slot
    const igDate = new Date(baseDate);
    igDate.setUTCHours(MORNING_HOUR_UTC, MORNING_MIN_UTC, 0, 0);
    slots.push({ date: igDate, platform: "instagram", dayIndex: dayOffset });

    // FB evening slot — same day, same entity
    const fbDate = new Date(baseDate);
    fbDate.setUTCHours(EVENING_HOUR_UTC, EVENING_MIN_UTC, 0, 0);
    slots.push({ date: fbDate, platform: "facebook", dayIndex: dayOffset });
  }

  return slots;
}
