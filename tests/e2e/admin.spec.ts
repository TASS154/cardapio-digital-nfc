import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test.describe('Administração', () => {
  test('edita preço e disponibilidade, valida e exporta menu.json', async ({ page }) => {
    await page.goto('admin.html');
    await expect(page.getByRole('heading', { name: 'Administração do cardápio' })).toBeVisible();
    await expect(page.getByText('Dados carregados de: menu.json publicado.')).toBeVisible();

    const first = page.locator('.prod').first();
    await first.getByLabel('Preço (R$)').fill('34.5');
    await first.getByLabel('Disponível').uncheck();
    await expect(page.getByText('Alterações não salvas')).toBeVisible();

    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar menu.json' }).click()]);
    expect(download.suggestedFilename()).toBe('menu.json');
    const data = JSON.parse(readFileSync((await download.path())!, 'utf8'));
    expect(data.produtos[0].preco).toBe(34.5);
    expect(data.produtos[0].disponivel).toBe(false);
    await expect(page.getByText(/menu\.json exportado/)).toBeVisible();
  });

  test('bloqueia exportação com dados inválidos e mostra o erro em português', async ({ page }) => {
    await page.goto('admin.html');
    await page.locator('.prod').first().getByLabel('Preço (R$)').fill('-3');
    await page.getByRole('button', { name: 'Exportar menu.json' }).click();
    await expect(page.getByRole('alert')).toContainText('preço deve ser um número ≥ 0');
  });

  test('rascunho salvo aparece na pré-visualização do cardápio (só neste navegador)', async ({ page }) => {
    await page.goto('admin.html');
    await page.locator('.prod').first().getByLabel('Nome').fill('Clássico 27 Especial');
    await page.getByRole('button', { name: 'Salvar rascunho' }).click();
    await page.goto('./?rascunho=1');
    await expect(page.getByRole('status').filter({ hasText: 'Pré-visualização do rascunho' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Clássico 27 Especial/ }).first()).toBeVisible();
    // Sem ?rascunho=1 continua o cardápio publicado.
    await page.goto('./');
    await expect(page.getByRole('button', { name: /Clássico 27 Especial/ })).toHaveCount(0);
  });
});
