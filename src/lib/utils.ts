import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import dayjs from 'dayjs'
import weekOfYear from 'dayjs/plugin/weekOfYear'

dayjs.extend(weekOfYear)

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getSemana(fecha: Date): string {
  const d = dayjs(fecha);
  return `${d.year()}-W${d.week().toString().padStart(2, '0')}`;
}
