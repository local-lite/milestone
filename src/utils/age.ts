export interface AgeBreakdown {
  years: number;
  months: number;
  days: number;
  totalMonths: number;
  totalDays: number;
  formatted: string;
}

function parseBirthDate(birthDateStr: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDateStr.trim());
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  return new Date(birthDateStr);
}

export function computeAge(
  birthDateStr: string,
  now: Date = new Date(),
): AgeBreakdown {
  const birth = parseBirthDate(birthDateStr);
  if (Number.isNaN(birth.getTime())) {
    return {
      years: 0,
      months: 0,
      days: 0,
      totalMonths: 0,
      totalDays: 0,
      formatted: '0 days old',
    };
  }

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

  let formatted = '';
  if (years > 0) {
    formatted = `${years} yr ${months} mo old`;
  } else if (months > 0) {
    formatted = `${months} months ${days} d old`;
  } else {
    formatted = `${days} days old`;
  }

  return { years, months, days, totalMonths, totalDays, formatted };
}
