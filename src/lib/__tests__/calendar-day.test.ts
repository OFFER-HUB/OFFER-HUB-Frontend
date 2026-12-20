import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { dayFromNow, dayToIso, parseDay, toDay } from "@/lib/calendar-day";

describe.each(["America/Costa_Rica", "UTC", "Asia/Tokyo"])("calendar days in %s", (zone) => {
  const before = process.env.TZ;
  beforeEach(() => {
    process.env.TZ = zone;
  });
  afterEach(() => {
    process.env.TZ = before;
  });

  it("keeps the day that was picked", () => {
    expect(parseDay("2026-12-05").getDate()).toBe(5);
    expect(toDay(parseDay("2026-12-05"))).toBe("2026-12-05");
  });

  it("counts whole days from now, early and late in the day", () => {
    for (const time of ["00:30", "23:30"]) {
      const now = new Date(`2026-12-28T${time}:00`);
      const day = dayFromNow(5, now);
      expect(day).toBe("2027-01-02");
      expect(Date.parse(dayToIso(day, now)) - now.getTime()).toBe(5 * 86_400_000);
    }
  });
});
