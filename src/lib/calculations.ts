import dayjs from 'dayjs';
import weekOfYear from 'dayjs/plugin/weekOfYear';
import { Asistencia } from '../types';

dayjs.extend(weekOfYear);

export function calcularHoras(entrada: Date, salida: Date): number {
  const diff = salida.getTime() - entrada.getTime();
  return Math.max(0, diff / 3600000); // Convert to hours
}

export function getSemana(fecha: Date | dayjs.Dayjs): string {
  const d = dayjs(fecha);
  return `${d.year()}-W${d.week().toString().padStart(2, '0')}`;
}

export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(roundCurrency(amount));
}

export function numeroALetras(n: number): string {
  const unidades = ['', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
  const decenas = ['diez', 'veinte', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  const especiales = ['once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve'];
  const centenas = ['cien', 'doscientos', 'trescientos', 'cuatroscientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  const normalized = roundCurrency(n);

  if (normalized === 0) return 'CERO PESOS 00/100 M.N.';

  let entero = Math.floor(normalized);
  let centavos = Math.round((normalized - entero) * 100);

  if (centavos === 100) {
    entero += 1;
    centavos = 0;
  }

  function convertir(num: number): string {
    if (num < 10) return unidades[num];
    if (num < 20) {
      if (num === 10) return 'diez';
      return especiales[num - 11];
    }
    if (num < 100) {
      const d = Math.floor(num / 10);
      const u = num % 10;
      return d === 2 && u > 0 ? `veinti${unidades[u]}` : `${decenas[d - 1]}${u > 0 ? ` y ${unidades[u]}` : ''}`;
    }
    if (num < 1000) {
      const c = Math.floor(num / 100);
      const resto = num % 100;
      if (num === 100) return 'cien';
      return `${c === 1 ? 'ciento' : centenas[c - 1]} ${convertir(resto)}`;
    }
    if (num < 1000000) {
      const m = Math.floor(num / 1000);
      const resto = num % 1000;
      return `${m === 1 ? '' : convertir(m)} mil ${convertir(resto)}`;
    }
    return 'monto demasiado grande';
  }

  const letras = convertir(entero).toUpperCase();
  return `(${letras} PESOS ${centavos.toString().padStart(2, '0')}/100 M.N.)`;
}

export function generateFolio(): string {
  const now = new Date();
  const timestamp = now.getTime().toString().slice(-6);
  return `ARJ-${timestamp}`;
}
