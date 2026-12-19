import type { Horarios, Intervalo } from './types';

export const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'] as const;
export const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

const HORA_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidTime(hhmm: string): boolean {
  return HORA_RE.test(hhmm);
}

/** "18:30" → 1110 minutos desde a meia-noite. */
export function toMinutes(hhmm: string): number {
  const m = HORA_RE.exec(hhmm);
  if (!m) throw new Error(`Horário inválido: ${hhmm}`);
  return Number(m[1]) * 60 + Number(m[2]);
}

const WEEKDAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/**
 * Dia da semana e minutos do dia no fuso do estabelecimento — independente
 * do fuso configurado no celular do cliente.
 */
export function zonedNow(date: Date, timeZone: string): { weekday: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const hour = Number(get('hour')) % 24;
  return { weekday: WEEKDAY_INDEX[get('weekday')] ?? 0, minutes: hour * 60 + Number(get('minute')) };
}

export interface OpenStatus {
  aberto: boolean;
  /** Horário em que fecha (quando aberto). */
  fechaAs?: string;
  /** Próxima abertura (quando fechado). */
  proximaAbertura?: { diasAFrente: number; diaSemana: number; hora: string };
}

const crossesMidnight = ([abre, fecha]: Intervalo) => toMinutes(fecha) <= toMinutes(abre);

/**
 * Calcula se o estabelecimento está aberto em `date`, considerando intervalos
 * que atravessam a meia-noite (ex.: sexta 18:00 → 01:00 de sábado).
 */
export function getOpenStatus(horarios: Horarios, date: Date, timeZone: string): OpenStatus {
  const { weekday, minutes } = zonedNow(date, timeZone);
  const ontem = horarios[(weekday + 6) % 7] ?? [];
  const hoje = horarios[weekday] ?? [];

  for (const iv of ontem) {
    if (crossesMidnight(iv) && minutes < toMinutes(iv[1])) return { aberto: true, fechaAs: iv[1] };
  }
  for (const iv of hoje) {
    const a = toMinutes(iv[0]);
    const f = toMinutes(iv[1]);
    if (crossesMidnight(iv) ? minutes >= a : minutes >= a && minutes < f) return { aberto: true, fechaAs: iv[1] };
  }

  for (let d = 0; d <= 7; d++) {
    const dia = (weekday + d) % 7;
    const candidatos = (horarios[dia] ?? [])
      .map((iv) => toMinutes(iv[0]))
      .filter((a) => d > 0 || a > minutes)
      .sort((x, y) => x - y);
    const first = candidatos[0];
    if (first !== undefined) {
      const hora = `${String(Math.floor(first / 60)).padStart(2, '0')}:${String(first % 60).padStart(2, '0')}`;
      return { aberto: false, proximaAbertura: { diasAFrente: d, diaSemana: dia, hora } };
    }
  }
  return { aberto: false };
}

/** Texto curto para o selo de status: "Aberto agora · fecha às 23:30". */
export function describeStatus(status: OpenStatus): string {
  if (status.aberto) return status.fechaAs ? `Aberto agora · fecha às ${status.fechaAs}` : 'Aberto agora';
  const p = status.proximaAbertura;
  if (!p) return 'Fechado';
  if (p.diasAFrente === 0) return `Fechado · abre hoje às ${p.hora}`;
  if (p.diasAFrente === 1) return `Fechado · abre amanhã às ${p.hora}`;
  return `Fechado · abre ${DIAS[p.diaSemana]} às ${p.hora}`;
}

/** "18:00 – 23:30 · 12:00 – 15:00" ou "Fechado". */
export function formatIntervals(intervals: Intervalo[]): string {
  if (intervals.length === 0) return 'Fechado';
  return intervals.map(([a, f]) => `${a} – ${f}`).join(' · ');
}
