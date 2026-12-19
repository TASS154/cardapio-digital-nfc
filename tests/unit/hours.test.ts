import { describe, expect, it } from 'vitest';
import { describeStatus, formatIntervals, getOpenStatus, toMinutes, zonedNow } from '../../src/lib/hours';
import type { Horarios } from '../../src/lib/types';

const TZ = 'America/Sao_Paulo'; // UTC-3, sem horário de verão desde 2019
// Cria um instante a partir do horário local de São Paulo.
const sp = (iso: string) => new Date(`${iso}-03:00`);

// 0=dom … 6=sáb. Segunda fechado; ter–qui 18–23:30; sex 18–01 (atravessa meia-noite);
// sáb 12–15 e 18–01; dom 12–22.
const horarios: Horarios = [
  [['12:00', '22:00']],
  [],
  [['18:00', '23:30']],
  [['18:00', '23:30']],
  [['18:00', '23:30']],
  [['18:00', '01:00']],
  [['12:00', '15:00'], ['18:00', '01:00']],
];

describe('zonedNow', () => {
  it('usa o fuso do estabelecimento, não o do aparelho', () => {
    // 2026-12-18 é sexta-feira. 02:30 UTC = 23:30 de quinta em SP.
    expect(zonedNow(new Date('2026-12-18T02:30:00Z'), TZ)).toEqual({ weekday: 4, minutes: 23 * 60 + 30 });
  });
});

describe('getOpenStatus', () => {
  it('aberto dentro do intervalo', () => {
    expect(getOpenStatus(horarios, sp('2026-12-16T19:00:00'), TZ)).toEqual({ aberto: true, fechaAs: '23:30' });
  });
  it('fechado exatamente no horário de fechamento', () => {
    expect(getOpenStatus(horarios, sp('2026-12-16T23:30:00'), TZ).aberto).toBe(false);
  });
  it('aberto exatamente no horário de abertura', () => {
    expect(getOpenStatus(horarios, sp('2026-12-16T18:00:00'), TZ).aberto).toBe(true);
  });
  it('fechado antes de abrir → abre hoje', () => {
    const s = getOpenStatus(horarios, sp('2026-12-16T10:00:00'), TZ);
    expect(s).toEqual({ aberto: false, proximaAbertura: { diasAFrente: 0, diaSemana: 3, hora: '18:00' } });
    expect(describeStatus(s)).toBe('Fechado · abre hoje às 18:00');
  });
  it('intervalo que atravessa a meia-noite: sábado 00:30 ainda aberto (turno de sexta)', () => {
    const s = getOpenStatus(horarios, sp('2026-12-19T00:30:00'), TZ);
    expect(s).toEqual({ aberto: true, fechaAs: '01:00' });
    expect(describeStatus(s)).toBe('Aberto agora · fecha às 01:00');
  });
  it('sábado 01:30 fechado → abre hoje 12:00', () => {
    const s = getOpenStatus(horarios, sp('2026-12-19T01:30:00'), TZ);
    expect(s.proximaAbertura).toEqual({ diasAFrente: 0, diaSemana: 6, hora: '12:00' });
  });
  it('entre dois turnos no mesmo dia', () => {
    const s = getOpenStatus(horarios, sp('2026-12-19T16:00:00'), TZ);
    expect(describeStatus(s)).toBe('Fechado · abre hoje às 18:00');
  });
  it('domingo depois de fechar → pula a segunda (fechada) e abre terça', () => {
    const s = getOpenStatus(horarios, sp('2026-12-20T22:30:00'), TZ);
    expect(s.proximaAbertura).toEqual({ diasAFrente: 2, diaSemana: 2, hora: '18:00' });
    expect(describeStatus(s)).toBe('Fechado · abre terça-feira às 18:00');
  });
  it('segunda (fechada) → abre amanhã', () => {
    expect(describeStatus(getOpenStatus(horarios, sp('2026-12-21T12:00:00'), TZ))).toBe('Fechado · abre amanhã às 18:00');
  });
  it('sem nenhum horário cadastrado', () => {
    const vazio: Horarios = [[], [], [], [], [], [], []];
    const s = getOpenStatus(vazio, new Date(), TZ);
    expect(s).toEqual({ aberto: false });
    expect(describeStatus(s)).toBe('Fechado');
  });
  it('turno que fecha à meia-noite (00:00)', () => {
    const h: Horarios = [[], [], [], [['18:00', '00:00']], [], [], []];
    expect(getOpenStatus(h, sp('2026-12-16T23:59:00'), TZ)).toEqual({ aberto: true, fechaAs: '00:00' });
    expect(getOpenStatus(h, sp('2026-12-17T00:00:00'), TZ).aberto).toBe(false);
  });
});

describe('helpers', () => {
  it('toMinutes', () => {
    expect(toMinutes('00:00')).toBe(0);
    expect(toMinutes('23:59')).toBe(1439);
    expect(() => toMinutes('24:00')).toThrow();
  });
  it('formatIntervals', () => {
    expect(formatIntervals([])).toBe('Fechado');
    expect(formatIntervals([['12:00', '15:00'], ['18:00', '01:00']])).toBe('12:00 – 15:00 · 18:00 – 01:00');
  });
});
