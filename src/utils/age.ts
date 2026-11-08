export interface AgeBreakdown {
  years: number;
  months: number;
  days: number;
  totalMonths: number;
  totalDays: number;
  formatted: string;
}

export function computeAge(birthDateStr: string): AgeBreakdown {
  const birth = new Date(birthDateStr);
  const now = new Date();

  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  let days = now.getDate() - birth.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(
      now.getFullYear(),
      now.getMonth(),
      0,
    ).getDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const diffMs = now.getTime() - birth.getTime();
  const totalDays = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  const totalMonths = Math.max(0, years * 12 + months);

  let formatted = "";
  if (years > 0) {
    formatted = `${years} yr ${months} mo old`;
  } else if (months > 0) {
    formatted = `${months} months ${days} d old`;
  } else {
    formatted = `${days} days old`;
  }

  return { years, months, days, totalMonths, totalDays, formatted };
}
