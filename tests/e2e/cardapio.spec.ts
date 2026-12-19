import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Caminhos relativos ("./", "menu.json") funcionam tanto local quanto no GitHub Pages (subpasta).
const errors: string[] = [];

async function open(page: Page, path = './') {
  errors.length = 0;
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1, name: 'Fornalha 27' })).toBeVisible();
}

test.describe('Cardápio', () => {
  test('carrega com logo, capa, categorias e ≥15 produtos, sem erros no console', async ({ page }) => {
    await open(page);
    await expect(page.locator('.hero__logo')).toBeVisible();
    await expect(page.locator('.hero__img')).toBeVisible();
    for (const nome of ['Destaques', 'Hambúrgueres', 'Combos', 'Porções', 'Bebidas', 'Sobremesas']) {
      await expect(page.getByRole('navigation', { name: 'Categorias do cardápio' }).getByRole('link', { name: nome })).toBeVisible();
    }
    expect(await page.locator('.cards .card').count()).toBeGreaterThanOrEqual(15);
    await expect(page.locator('.card').first().locator('.price__now')).toHaveText(/^R\$ \d+,\d{2}$/);
    expect(errors).toEqual([]);
  });

  test('todas as imagens do menu.json respondem 200 e carregam na página', async ({ page, request, baseURL }) => {
    const menu = await (await request.get(new URL('menu.json', baseURL).href)).json();
    const paths: string[] = [menu.estabelecimento.logo, menu.estabelecimento.capa];
    for (const p of menu.produtos) paths.push(p.imagem, p.imagemMiniatura ?? p.imagem);
    // Pequena repetição: o servidor de preview local às vezes derruba conexões keep-alive sob carga.
    const get = async (url: string) => {
      for (let i = 0; ; i++) {
        try {
          return await request.get(url);
        } catch (err) {
          if (i >= 2) throw err;
        }
      }
    };
    for (const p of new Set(paths)) {
      const res = await get(new URL(p, baseURL).href);
      expect(res.status(), p).toBe(200);
      expect(res.headers()['content-type'], p).toMatch(/^image\//);
    }
    // Na página: rola até o fim para disparar o lazy-loading e confere se nenhuma caiu no fallback.
    await open(page);
    for (let y = 0; y < 30; y++) {
      await page.mouse.wheel(0, 900);
      await page.waitForTimeout(60);
    }
    await page.waitForLoadState('networkidle');
    const broken = await page.$$eval('main img', (imgs) =>
      (imgs as HTMLImageElement[]).filter((i) => !i.complete || i.naturalWidth === 0 || i.classList.contains('is-fallback')).map((i) => i.alt),
    );
    expect(broken).toEqual([]);
    // Todas têm largura/altura definidas (evita layout shift) e texto alternativo.
    const semDimensao = await page.$$eval('img', (imgs) => (imgs as HTMLImageElement[]).filter((i) => !i.getAttribute('width') || !i.getAttribute('height')).length);
    expect(semDimensao).toBe(0);
  });

  test('navegação por categoria rola até a seção e destaca a aba ativa', async ({ page }) => {
    await open(page);
    const nav = page.getByRole('navigation', { name: 'Categorias do cardápio' });
    await nav.getByRole('link', { name: 'Sobremesas' }).click();
    const section = page.locator('#cat-sobremesas');
    await expect(section.getByRole('heading', { name: 'Sobremesas' })).toBeInViewport();
    await expect(nav.getByRole('link', { name: 'Sobremesas' })).toHaveAttribute('aria-current', 'true');
    await nav.getByRole('link', { name: 'Combos' }).click();
    await expect(page.locator('#cat-combos').getByRole('heading', { name: 'Combos' })).toBeInViewport();
    await expect(nav.getByRole('link', { name: 'Combos' })).toHaveAttribute('aria-current', 'true');
    await expect(nav.getByRole('link', { name: 'Sobremesas' })).not.toHaveAttribute('aria-current', 'true');
  });

  test('busca por nome, descrição e selo; estado "nada encontrado"; limpar', async ({ page }) => {
    await open(page);
    const busca = page.getByRole('searchbox', { name: 'Buscar no cardápio' });
    await busca.fill('bacon');
    const results = page.locator('#resultados');
    await expect(results.getByRole('heading', { name: /resultados? para “bacon”/ })).toBeVisible();
    await expect(results.getByRole('button', { name: /Bacon na Brasa/ })).toBeVisible();
    await expect(page.locator('#cat-hamburgueres')).toBeHidden();

    await busca.fill('vegetariano');
    await expect(results.getByRole('button', { name: /Portobello & Halloumi/ })).toBeVisible();

    await busca.fill('pão de queijo gigante');
    await expect(page.getByTestId('empty')).toBeVisible();
    await expect(page.getByTestId('empty')).toContainText('Nada encontrado para “pão de queijo gigante”');
    await expect(page.getByTestId('live')).toHaveText(/Nada encontrado/);

    await page.getByRole('button', { name: 'Limpar busca e ver o cardápio' }).click();
    await expect(busca).toHaveValue('');
    await expect(page.locator('#cat-hamburgueres')).toBeVisible();
    await expect(results).toBeHidden();
  });

  test('detalhe do produto abre em painel, mostra informações e fecha com Esc', async ({ page }) => {
    await open(page);
    await page.locator('#cat-hamburgueres').getByRole('button', { name: /^Clássico 27/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Clássico 27' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.price__now')).toHaveText('R$ 32,90');
    await expect(dialog.getByRole('heading', { name: 'Ingredientes' })).toBeVisible();
    await expect(dialog.getByText('Mais pedido')).toBeVisible();
    const pedido = dialog.getByRole('link', { name: 'Pedir pelo WhatsApp' });
    await expect(pedido).toHaveAttribute('href', /^https:\/\/wa\.me\/5511970270027\?text=/);
    await expect(dialog.getByRole('link', { name: 'Renee Comet' })).toHaveAttribute('href', /commons\.wikimedia\.org/);
    expect(page.url()).toContain('#produto-classico-27');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    expect(page.url()).not.toContain('#produto-');
  });

  test('botão voltar do celular fecha o painel em vez de sair do cardápio', async ({ page }) => {
    await open(page);
    await page.locator('#cat-sobremesas').getByRole('button', { name: /^Churros/ }).click();
    await expect(page.getByRole('dialog', { name: 'Churros com Doce de Leite' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: 'Fornalha 27' })).toBeVisible();
  });

  test('link direto #produto-<id> abre o produto', async ({ page }) => {
    await open(page, './#produto-cheesecake');
    await expect(page.getByRole('dialog', { name: 'Cheesecake de Frutas Vermelhas' })).toBeVisible();
  });

  test('item indisponível é marcado na lista e no detalhe, sem botão de pedido', async ({ page }) => {
    await open(page);
    const card = page.locator('[data-produto="palitos-mussarela"]').first();
    await expect(card).toHaveClass(/is-unavailable/);
    await expect(card.getByText('Indisponível')).toBeVisible();
    await card.getByRole('button', { name: /Palitos de Mussarela \(indisponível\)/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Palitos de Mussarela' });
    await expect(dialog.getByRole('status')).toContainText('indisponível no momento');
    await expect(dialog.getByRole('link', { name: 'Pedir pelo WhatsApp' })).toHaveCount(0);
  });

  test('menu de informações: links funcionais (WhatsApp, telefone, e-mail, Maps, redes)', async ({ page }) => {
    await open(page);
    await page.getByTestId('info-hero').click();
    const info = page.getByRole('dialog', { name: 'Fornalha 27' });
    await expect(info).toBeVisible();
    await expect(info.getByRole('heading', { name: 'Sobre' })).toBeVisible();
    await expect(info.getByRole('heading', { name: 'Horário de funcionamento' })).toBeVisible();
    await expect(info.locator('a[data-link="whatsapp"]')).toHaveAttribute('href', /^https:\/\/wa\.me\/5511970270027\?text=Ol%C3%A1/);
    await expect(info.locator('a[data-link="telefone"]')).toHaveAttribute('href', 'tel:+551130270027');
    await expect(info.locator('a[data-link="mapa"]')).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Fornalha%2027/);
    await expect(info.locator('a[data-link="instagram"]')).toHaveAttribute('href', 'https://www.instagram.com/fornalha27burger/');
    await expect(info.getByRole('link', { name: 'contato@fornalha27.com.br' })).toHaveAttribute('href', /^mailto:contato@fornalha27\.com\.br/);
    await expect(info.locator('a[data-rede="tiktok"]')).toHaveAttribute('href', 'https://www.tiktok.com/@fornalha27burger');
    await expect(info.locator('a[data-rede="facebook"]')).toHaveAttribute('href', 'https://www.facebook.com/fornalha27burger');
    // Links externos abrem em nova aba com segurança; tel/mailto não.
    for (const a of await info.locator('a[href^="https://"]').all()) {
      await expect(a).toHaveAttribute('target', '_blank');
      await expect(a).toHaveAttribute('rel', /noopener/);
    }
    await expect(info.locator('a[href^="tel:"]').first()).not.toHaveAttribute('target', '_blank');
    // Fecha e o cardápio continua navegável.
    await info.getByRole('button', { name: 'Fechar' }).click();
    await expect(info).toBeHidden();
    await expect(page.getByRole('searchbox', { name: 'Buscar no cardápio' })).toBeVisible();
  });

  test('parâmetro ?mesa= aparece discretamente e entra na mensagem do WhatsApp', async ({ page }) => {
    await open(page, './?mesa=12');
    await expect(page.getByTestId('mesa')).toHaveText(/Mesa 12/);
    await page.getByTestId('info-hero').click();
    const href = await page.locator('a[data-link="whatsapp"]').getAttribute('href');
    expect(decodeURIComponent(href ?? '')).toContain('(Mesa 12)');
    await open(page, './?mesa=%3Cscript%3E');
    await expect(page.getByTestId('mesa')).toHaveCount(0);
  });

  test('erro ao carregar o menu.json mostra mensagem e botão de tentar de novo', async ({ page }) => {
    await page.route('**/menu.json', (route) => route.fulfill({ status: 500, body: 'erro' }));
    await page.goto('./');
    await expect(page.getByRole('alert')).toContainText('Não foi possível abrir o cardápio');
    await expect(page.getByRole('button', { name: 'Tentar novamente' })).toBeVisible();
  });

  test('foto quebrada é trocada pela imagem reserva', async ({ page }) => {
    await page.route('**/images/classico-27-thumb.webp', (route) => route.fulfill({ status: 404, body: '' }));
    await open(page);
    const img = page.locator('#cat-hamburgueres [data-produto="classico-27"] img');
    await expect(img).toHaveClass(/is-fallback/);
    await expect(img).toHaveAttribute('src', /sem-foto\.svg$/);
  });

  test('sem violações de acessibilidade graves (axe) na página e no menu de informações', async ({ page }) => {
    await open(page);
    const r1 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(r1.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    await page.getByTestId('info-hero').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.waitForTimeout(400);
    const r2 = await new AxeBuilder({ page }).include('#painel-info').withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(r2.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
});

test.describe('Horário (relógio controlado)', () => {
  test('sexta 20h: aberto, fecha à 01:00', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-18T20:00:00-03:00'));
    await open(page);
    await expect(page.getByTestId('status').first()).toHaveText('Aberto agora · fecha às 01:00');
  });
  test('segunda 15h: fechado, abre amanhã', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-21T15:00:00-03:00'));
    await open(page);
    await expect(page.getByTestId('status').first()).toHaveText('Fechado · abre amanhã às 18:00');
    await page.getByTestId('status').first().click();
    await expect(page.getByRole('dialog').locator('tr[aria-current="date"] th')).toContainText('Segunda-feira');
  });
});
