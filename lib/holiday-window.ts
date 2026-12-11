/**
 * Holiday window shared by every seasonal decoration (snowfall, hats,
 * button snow caps, footer santa). November 20 → December 25, ending at
 * 23:59:59 on Christmas night — after Dec 25 the entire festive set
 * removes itself automatically. Change the bounds here once — every
 * festive component follows.
 */
export function isHolidayWindow(now: Date = new Date()): boolean {
  const month = now.getMonth(); // 0-based: 10 = Nov, 11 = Dec
  const day = now.getDate();
  if (month === 10) return day >= 20;
  if (month === 11) return day <= 25;
  return false;
}
