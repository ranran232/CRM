import { differenceInYears, parseISO } from 'date-fns';

export function calculateAge(dateOfBirth: string | null): number {
  if (!dateOfBirth) return 0;
  return differenceInYears(new Date(), parseISO(dateOfBirth));
}