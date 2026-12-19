import { describe, expect, it } from 'vitest';
import { mailtoUrl, mapsUrl, redeHandle, redeUrl, telUrl, whatsappUrl } from '../../src/lib/links';
import { parseMesa } from '../../src/lib/table';

const endereco = { logradouro: 'Rua das Brasas', numero: '27', bairro: 'Pinheiros', cidade: 'São Paulo', uf: 'SP', cep: '05422-027' };

describe('links', () => {
  it('WhatsApp usa wa.me com mensagem codificada', () => {
    expect(whatsappUrl('+55 (11) 98765-0027', 'Olá, mesa 12!')).toBe('https://wa.me/5511987650027?text=Ol%C3%A1%2C%20mesa%2012!');
    expect(whatsappUrl('+5511987650027')).toBe('https://wa.me/5511987650027');
  });
  it('telefone e e-mail', () => {
    expect(telUrl('+551140027027')).toBe('tel:+551140027027');
    expect(mailtoUrl('oi@exemplo.com.br', 'Reserva')).toBe('mailto:oi@exemplo.com.br?subject=Reserva');
  });
  it('Google Maps com query codificada', () => {
    const url = mapsUrl('Fornalha 27', endereco);
    expect(url.startsWith('https://www.google.com/maps/search/?api=1&query=')).toBe(true);
    expect(decodeURIComponent(url.split('query=')[1] ?? '')).toBe('Fornalha 27, Rua das Brasas, 27 - Pinheiros, São Paulo - SP, 05422-027');
  });
  it('redes sociais', () => {
    expect(redeUrl({ tipo: 'instagram', valor: '@fornalha27' })).toBe('https://www.instagram.com/fornalha27/');
    expect(redeUrl({ tipo: 'tiktok', valor: 'fornalha27' })).toBe('https://www.tiktok.com/@fornalha27');
    expect(redeUrl({ tipo: 'facebook', valor: 'https://www.facebook.com/fornalha27' })).toBe('https://www.facebook.com/fornalha27');
    expect(redeHandle({ tipo: 'instagram', valor: 'fornalha27' })).toBe('@fornalha27');
    expect(redeHandle({ tipo: 'facebook', valor: 'https://www.facebook.com/fornalha27' })).toBe('facebook.com/fornalha27');
  });
});

describe('parseMesa', () => {
  it('lê ?mesa=12', () => expect(parseMesa('?mesa=12')).toBe('Mesa 12'));
  it('rótulos especiais', () => {
    expect(parseMesa('?mesa=balcao')).toBe('Balcão');
    expect(parseMesa('?mesa=retirada')).toBe('Retirada');
  });
  it('ignora ausência ou valores suspeitos', () => {
    expect(parseMesa('')).toBeNull();
    expect(parseMesa('?mesa=')).toBeNull();
    expect(parseMesa('?mesa=<script>')).toBeNull();
    expect(parseMesa('?mesa=1234567890123')).toBeNull();
  });
});
