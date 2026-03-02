import { format, differenceInYears, parseISO, isThisWeek, differenceInDays, differenceInMonths } from 'date-fns';

export function calculateAge(dateOfBirth: string | null): number {
  if (!dateOfBirth) return 0;
  return differenceInYears(new Date(), parseISO(dateOfBirth));
}

export function formatDate(date: string | Date): string {
  return format(new Date(date), 'MMM dd, yyyy');
}

export function formatDateTime(date: string | Date): string {
  return format(new Date(date), 'MMM dd, yyyy HH:mm');
}

export function isBirthdayThisWeek(dateOfBirth: string | null): boolean {
  if (!dateOfBirth) return false;
  const dob = parseISO(dateOfBirth);
  const thisYear = new Date().getFullYear();
  const birthdayThisYear = new Date(thisYear, dob.getMonth(), dob.getDate());
  return isThisWeek(birthdayThisYear);
}

export function isBirthdayToday(dateOfBirth: string | null): boolean {
  if (!dateOfBirth) return false;
  const dob = parseISO(dateOfBirth);
  const today = new Date();
  return dob.getMonth() === today.getMonth() && dob.getDate() === today.getDate();
}

export function getInactiveMonths(lastContactDate: string | null): number {
  if (!lastContactDate) return 999;
  return differenceInMonths(new Date(), parseISO(lastContactDate));
}

export function getDaysUntilFollowUp(followUpDate: string | null): number | null {
  if (!followUpDate) return null;
  const diff = differenceInDays(parseISO(followUpDate), new Date());
  return diff >= 0 ? diff : null;
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function getAgeDistribution(customers: { age: number }[]): { range: string; count: number }[] {
  const ranges = [
    { label: '0-18', min: 0, max: 18 },
    { label: '19-25', min: 19, max: 25 },
    { label: '26-35', min: 26, max: 35 },
    { label: '36-45', min: 36, max: 45 },
    { label: '46-55', min: 46, max: 55 },
    { label: '56+', min: 56, max: 200 },
  ];

  return ranges.map(range => ({
    range: range.label,
    count: customers.filter(c => c.age >= range.min && c.age <= range.max).length,
  }));
}

export function generateCustomerGrowth(customers: { createdAt: string }[]): { month: string; count: number }[] {
  const months: { [key: string]: number } = {};
  const now = new Date();
  
  // Initialize last 6 months
  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = format(date, 'MMM yyyy');
    months[key] = 0;
  }

  customers.forEach(c => {
    const key = format(parseISO(c.createdAt), 'MMM yyyy');
    if (months[key] !== undefined) {
      months[key]++;
    }
  });

  return Object.entries(months).map(([month, count]) => ({ month, count }));
}

export function exportToCSV(data: Record<string, unknown>[], filename: string): void {
  if (data.length === 0) return;
  
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value ?? '';
      }).join(',')
    )
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export const COLORS = ['#8b5cf6', '#06b6d4', '#22c55e', '#f59e0b', '#ef4444', '#ec4899'];