import { describe, expect, it } from 'vitest';
import { formatDateBR, formatPhone, formatPrice } from '../../src/lib/format';

describe('formatPrice', () => {
  it('formata em reais com vírgula decimal', () => {
    expect(formatPrice(32.9)).toBe('R$ 32,90');
    expect(formatPrice(8)).toBe('R$ 8,00');
    expect(formatPrice(0)).toBe('R$ 0,00');
  });
  it('usa ponto como separador de milhar', () => {
    expect(formatPrice(1234.5)).toBe('R$ 1.234,50');
  });
  it('arredonda para 2 casas', () => {
    expect(formatPrice(9.999)).toBe('R$ 10,00');
  });
  it('não usa espaço inseparável (facilita leitura e testes)', () => {
    expect(formatPrice(10)).not.toMatch(new RegExp('[\\u00a0\\u202f]'));
  });
  it('retorna vazio para valores inválidos', () => {
    expect(formatPrice(Number.NaN)).toBe('');
  });
});

describe('formatPhone', () => {
  it('celular com 9 dígitos', () => expect(formatPhone('+5511987650027')).toBe('(11) 98765-0027'));
  it('fixo com 8 dígitos', () => expect(formatPhone('+551140027027')).toBe('(11) 4002-7027'));
});

describe('formatDateBR', () => {
  it('converte ISO para dd/mm/aaaa', () => expect(formatDateBR('2026-12-19')).toBe('19/12/2026'));
});
