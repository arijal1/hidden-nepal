// lib/agent/scheduler.ts — Allocates posts to time slots across the week

// Nepal Time (NPT) = UTC+5:45. Prime posting times:
// 11am NPT = 05:15 UTC
// 7pm NPT  = 13:15 UTC
const POST_HOUR_UTC_MORNING = 5;
const POST_MIN_UTC_MORNING = 15;
const POST_HOUR_UTC_EVENING = 13;
const POST_MIN_UTC_EVENING = 15;

export type Slot = {
  date: Date;
  platform: "instagram" | "facebook";
};

export function buildScheduleSlots(opts: {
  daysAhead: number;
  startFrom?: Date; // Default: tomorrow
}): Slot[] {
  const slots: Slot[] = [];
  const start = opts.startFrom ?? (() => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + 1); // Start tomorrow
    return d;
  })();

  for (let dayOffset = 0; dayOffset < opts.daysAhead; dayOffset++) {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + dayOffset);
    
    // Alternate platform by day: even days IG, odd days FB
    const platform: "instagram" | "facebook" = dayOffset % 2 === 0 ? "instagram" : "facebook";
    
    // Use morning slot for even-numbered days, evening for odd → variety in timing
    const useEvening = dayOffset % 2 === 1;
    const hour = useEvening ? POST_HOUR_UTC_EVENING : POST_HOUR_UTC_MORNING;
    const minute = useEvening ? POST_MIN_UTC_EVENING : POST_MIN_UTC_MORNING;
    
    date.setUTCHours(hour, minute, 0, 0);
    slots.push({ date, platform });
  }

  return slots;
}
