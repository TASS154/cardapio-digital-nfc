# Cardápio Digital NFC — Fornalha 27

Cardápio digital **mobile-first** para restaurantes, acessado encostando o celular em um **adesivo NFC** na mesa ou no balcão (ou pelo QR code). Sem app, sem login, sem cadastro. Demonstração com a **Fornalha 27**, uma hamburgueria artesanal **fictícia** criada para este projeto.

- **Cardápio publicado (URL do adesivo):** https://tass154.github.io/cardapio-digital-nfc/
- **Exemplo com mesa:** https://tass154.github.io/cardapio-digital-nfc/?mesa=12
- **Administração (edição local + exportação):** https://tass154.github.io/cardapio-digital-nfc/admin.html
- **Placa de mesa para imprimir (NFC + QR):** https://tass154.github.io/cardapio-digital-nfc/placa-mesa.html
- **Guia NFC completo:** [docs/NFC.md](docs/NFC.md)

<p align="center"><img src="docs/qrcode.png" width="180" alt="QR code do cardápio publicado"></p>

---

## Por que isso tem valor para o estabelecimento

| Problema do cardápio impresso | Como o cardápio NFC resolve |
|---|---|
| Reimprimir a cada mudança de preço | Edita um arquivo e publica; **a URL do adesivo nunca muda** |
| Item acabou e o cliente pede mesmo assim | Marca "indisponível" e o item aparece esmaecido, sem botão de pedido |
| Cardápio sujo/rasgado, pouco higiênico | Cada cliente vê no próprio celular |
| QR code exige abrir a câmera e enquadrar | Com NFC basta **encostar** o celular (QR continua como alternativa) |
| Cliente quer saber horário, endereço, Instagram | Menu de informações com status "aberto agora/fechado" calculado e links que funcionam |
| Garçom não sabe de que mesa veio o pedido | `?mesa=12` no adesivo de cada mesa identifica o local na tela e na mensagem do WhatsApp |

Custo de operação: **zero** de hospedagem (GitHub Pages ou plano gratuito da Vercel) e ~R$ 2–5 por adesivo NTAG213.

## Funcionalidades

**Cardápio (página principal)**
- Capa, logo, nome, slogan e descrição do estabelecimento; selo de status **"Aberto agora · fecha às 23:30" / "Fechado · abre amanhã às 18:00"** calculado no fuso do restaurante (`America/Sao_Paulo`), inclusive turnos que passam da meia-noite.
- Barra fixa com **busca** e **categorias** (Destaques, Hambúrgueres, Combos, Porções, Bebidas, Sobremesas): rolagem suave até a seção e destaque automático da categoria visível.
- **27 produtos** com foto real, nome, descrição, preço em R$, preço "de/por" em combos, selos (**Mais pedido, Vegetariano, Vegano, Picante, Novidade, Sem glúten**), **destaques da casa** em carrossel e **item indisponível** claramente marcado.
- **Detalhe do produto** em painel deslizante (bottom sheet no celular, janela no desktop): foto grande, descrição completa, ingredientes, alergênicos, porção, crédito da foto e botão **"Pedir pelo WhatsApp"** com a mensagem pronta (inclui a mesa).
- **Busca** por nome, descrição, ingredientes, selo ou categoria, sem diferenciar acentos/maiúsculas, com estado **"Nada encontrado"** e botão para limpar.
- **Menu de informações** (botão discreto "Informações" e ícone ⓘ na barra): Sobre, horários da semana com o dia de hoje destacado, endereço com **Google Maps**, telefone (`tel:`), **WhatsApp** (`wa.me`), e-mail (`mailto:`), **Instagram**, TikTok, Facebook, formas de pagamento e observações.
- **Parâmetro de mesa** `?mesa=12` exibido discretamente (também `?mesa=balcao`, `?mesa=retirada`).
- **Links diretos**: `#produto-<id>` abre um produto; `#informacoes` abre as informações. O **botão voltar** do Android fecha o painel em vez de sair do cardápio.
- Estados de **carregamento** (esqueleto) e **erro** (mensagem + "Tentar novamente"); **imagem reserva** se uma foto falhar.
- Acessibilidade: HTML semântico, `aria-*`, foco visível, painel modal com foco preso e Esc para fechar, link "Pular para o cardápio", áreas de toque ≥ 44 px, contraste AA, `prefers-reduced-motion` respeitado.
- Desempenho: ~11 KB de JS (gzip) na página, sem framework; fotos WebP (miniatura 224×224 ≈ 10 KB, detalhe 960×720), `loading="lazy"`, `width/height` em todas as imagens, fonte de títulos auto-hospedada.
- PWA básico: manifest + ícones (pode ser "adicionado à tela inicial").

**Administração (`admin.html`)** — veja [o que ela faz e o que não faz](#página-de-administração-o-que-faz-e-o-que-não-faz).

**Extras**: QR code da URL (`docs/qrcode.png`, `public/qrcode.svg`), placa de mesa imprimível A6, script para otimizar novas fotos, workflow de testes + deploy automático.

## Tecnologias

| Camada | Escolha | Motivo |
|---|---|---|
| Interface | **TypeScript + DOM nativo** (sem framework) | Página leve e rápida para abrir no celular logo após encostar no adesivo |
| Build | **Vite 8** | Build multi-página (cardápio + admin), `base` configurável para GitHub Pages/Vercel |
| Dados | **`public/menu.json`** carregado em tempo de execução | Conteúdo separado da apresentação; atualizar sem rebuild de código |
| Estilo | CSS puro com variáveis; fonte **Bricolage Grotesque** (auto-hospedada via Fontsource) | Identidade própria sem depender de CDN |
| Testes unitários | **Vitest 5** | Preço, busca, horário, links, mesa, validação do menu.json |
| Testes de fluxo | **Playwright** (Chromium, perfis Pixel 7 e Desktop) + **axe-core** | Navegação real, `href`s, acessibilidade |
| Imagens | **sharp** | Recorte e conversão para WebP |
| Deploy | **GitHub Actions → GitHub Pages** (+ `vercel.json` pronto) | Gratuito, automático a cada push |

## Arquitetura

```
             ┌────────────── adesivo NFC / QR code ──────────────┐
             │   https://tass154.github.io/cardapio-digital-nfc/?mesa=12   │
             └──────────────────────────┬─────────────────────────┘
                                        ▼
   index.html (esqueleto) ──► src/main.ts ──► lib/data.ts: fetch menu.json (no-cache) ──► lib/validate.ts
                                        │                                                     │ ok / erro
                                        ▼                                                     ▼
                               ui/menu.ts monta a página ◄──────────── Menu (tipado em lib/types.ts)
                     ┌──────────────┼───────────────┬─────────────────┐
                ui/product.ts   ui/info.ts       ui/sheet.ts       lib/search.ts, lib/hours.ts,
                (cartões,       (informações,    (<dialog> +       lib/links.ts, lib/format.ts,
                 detalhe)        horários)        histórico)        lib/table.ts (?mesa=)
```

- **`src/lib/`** — lógica pura, sem DOM, 100% testada com Vitest.
- **`src/ui/`** — componentes que transformam dados em DOM. Todo texto vindo do JSON entra como `textContent` (nunca `innerHTML`), então o `menu.json` não consegue injetar HTML.
- **`public/menu.json`** — única fonte do conteúdo. As fotos ficam em `public/images/`.

## Estrutura de pastas

```
cardapio-nfc/
├── index.html                 # página do cardápio (esqueleto + sprite de ícones)
├── admin.html                 # página de administração
├── public/
│   ├── menu.json              # ← DADOS DO CARDÁPIO (edite aqui)
│   ├── images/                # fotos WebP (<id>.webp e <id>-thumb.webp), logo.svg, sem-foto.svg
│   ├── icons/                 # ícones PNG do PWA
│   ├── qrcode.svg             # QR code da URL pública
│   ├── placa-mesa.html        # placa A6 imprimível (NFC + QR)
│   └── manifest.webmanifest
├── src/
│   ├── main.ts                # inicialização do cardápio
│   ├── lib/                   # tipos, validação, busca, horário, preço, links, mesa, carregamento
│   ├── ui/                    # dom, menu, product, info, sheet
│   ├── admin/main.ts          # página de administração
│   └── styles/                # main.css (identidade visual) e admin.css
├── tests/
│   ├── unit/                  # Vitest
│   └── e2e/                   # Playwright (cardápio e admin)
├── scripts/                   # optimize-image, generate-qrcode, generate-icons
├── docs/                      # NFC.md, CREDITOS-FOTOS.md, qrcode.png
├── .github/workflows/deploy.yml
├── vercel.json
└── vite.config.ts / playwright.config.ts / tsconfig.json
```

## Instalação e execução

Requisitos: **Node.js 20+** (testado com Node 22) e npm.

```bash
git clone https://github.com/TASS154/cardapio-digital-nfc.git
cd cardapio-digital-nfc
npm install
npm run dev          # http://localhost:5173  (admin em /admin.html)
```

Build de produção:

```bash
npm run build        # gera dist/ com base "/" (Vercel, Netlify, domínio próprio)
npm run build:pages  # gera dist/ com base "/cardapio-digital-nfc/" (GitHub Pages)
npm run preview      # serve o dist/ em http://localhost:4173
```

Não há variáveis de ambiente nem segredos (por isso não existe `.env.example`). `BASE_PATH` é opcional e só define a subpasta do build.

## Testes

```bash
npm test                 # Vitest: 51 testes unitários (preço, busca, horário, links, mesa, validação, menu.json real)
npm run validate:menu    # só a validação do public/menu.json (use depois de editar o cardápio)
npx playwright install chromium   # uma vez, se ainda não tiver o navegador do Playwright
npm run test:e2e         # Playwright: 18 fluxos × 2 perfis (Pixel 7 e Desktop) = 36 testes
npm run typecheck        # TypeScript estrito
```

Os testes de fluxo cobrem: carregamento sem erros no console; **todas as imagens** respondendo 200 e carregando sem cair no fallback; navegação por categoria com aba ativa; busca (resultado, selo, "nada encontrado", limpar); detalhe do produto (preço, ingredientes, link do WhatsApp, Esc, URL); botão voltar; link direto `#produto-`; item indisponível; **todos os `href` do menu de informações** (wa.me, tel:, mailto:, Google Maps, Instagram, TikTok, Facebook, `target`/`rel`); `?mesa=` (e valor malicioso ignorado); erro de rede no `menu.json`; foto quebrada → imagem reserva; horário com relógio controlado (sexta 20h aberto, segunda fechado); acessibilidade com **axe** (sem violações sérias/críticas); admin (editar, exportar, bloquear dados inválidos, rascunho + pré-visualização).

Para rodar os mesmos testes contra a URL publicada:

```bash
BASE_URL=https://tass154.github.io/cardapio-digital-nfc/ npx playwright test tests/e2e/cardapio.spec.ts
```

No GitHub, o workflow `.github/workflows/deploy.yml` roda typecheck + Vitest + Playwright a cada push; **o deploy só acontece se tudo passar**.

## Como editar o cardápio

Tudo fica em **`public/menu.json`**. Estrutura resumida:

```jsonc
{
  "versao": 1,
  "atualizadoEm": "2026-12-19",
  "estabelecimento": {
    "nome": "Fornalha 27", "slogan": "…", "descricao": "…", "sobre": "…",
    "logo": "images/logo.svg", "capa": "images/capa.webp", "capaAlt": "…",
    "endereco": { "logradouro": "Rua das Brasas", "numero": "27", "bairro": "…", "cidade": "São Paulo", "uf": "SP", "cep": "05435-027" },
    "telefone": "+551130270027",          // formato E.164 (+55 DDD número)
    "whatsapp": "+5511970270027",
    "whatsappMensagem": "Olá, Fornalha 27! …",
    "email": "contato@fornalha27.com.br",
    "redes": [{ "tipo": "instagram", "valor": "fornalha27burger" }, { "tipo": "facebook", "valor": "https://…" }],
    "fusoHorario": "America/Sao_Paulo",
    "horarios": [ /* 0=domingo … 6=sábado */ [["12:00","16:00"],["18:00","23:00"]], [], [["18:00","23:30"]], … ],
    "formasPagamento": ["Pix", "Cartão de crédito", …]
  },
  "categorias": [{ "id": "hamburgueres", "nome": "Hambúrgueres", "descricao": "…" }, …],
  "produtos": [{
    "id": "classico-27", "categoria": "hamburgueres", "nome": "Clássico 27",
    "descricao": "…", "detalhes": "…", "preco": 32.9, "precoAntigo": 36.9,
    "imagem": "images/classico-27.webp", "imagemMiniatura": "images/classico-27-thumb.webp", "imagemAlt": "…",
    "credito": { "autor": "…", "licenca": "CC BY 2.0", "fonte": "https://commons.wikimedia.org/…" },
    "disponivel": true, "destaque": true,
    "selos": ["mais-pedido"],              // mais-pedido | vegetariano | vegano | picante | novo | sem-gluten
    "ingredientes": ["…"], "alergenicos": ["…"], "serve": "Serve 2 pessoas"
  }]
}
```

Regras principais (checadas por `npm run validate:menu`, pelo CI e pela página de administração): preço é número com ponto e até 2 casas (`32.9`, não `"32,90"`); `id` em minúsculas com hífen; categoria do produto precisa existir; telefone/WhatsApp no formato `+55…`; horários `"HH:MM"` (se o fechamento for menor que a abertura, o turno passa da meia-noite); `imagemAlt` obrigatório.

**Tarefas comuns**

- *Mudar preço / marcar indisponível:* altere `preco` ou `disponivel` do produto.
- *Novo produto:* copie um bloco de produto, troque o `id` (único) e os textos.
- *Nova foto:* `npm run otimizar-foto -- caminho/da/foto.jpg id-do-produto` gera `public/images/<id>.webp` e `<id>-thumb.webp` já no tamanho certo.
- *Mudar horário:* edite `horarios` (índice 0 = domingo).

Depois: commit + push na `main` (ou upload do arquivo pelo GitHub). O deploy automático publica na **mesma URL**.

### Página de administração: o que faz e o que não faz

| Faz | Não faz |
|---|---|
| Carrega o `menu.json` publicado | **Não salva nada no servidor** (não existe servidor) |
| Edita produtos, preços, disponibilidade, destaques, selos, categorias (ordem inclusive), horários, contatos e redes; edição do JSON bruto | **Não tem login**: qualquer pessoa pode abrir `admin.html`, mas só altera a cópia do próprio navegador. Por isso ela não oferece risco ao cardápio publicado |
| Valida tudo com as mesmas regras do CI, com mensagens em português | Não faz upload de fotos (use o script `otimizar-foto` e envie os arquivos para `public/images/`) |
| Salva **rascunho no navegador** (localStorage) e mostra **pré-visualização** em `?rascunho=1` | Não publica sozinha: é preciso enviar o `menu.json` exportado para o repositório |
| **Exporta** o `menu.json` pronto e **importa** um arquivo existente | Não sincroniza entre dispositivos ou pessoas |

Para um restaurante que muda o cardápio com frequência, o próximo passo natural é um backend leve (ex.: um CMS headless, Supabase ou uma função serverless com GitHub API) para publicar direto pela tela de administração — veja "Limitações".

## NFC

Resumo (detalhes, onde fica a antena de cada celular, tipos de adesivo e bloqueio em **[docs/NFC.md](docs/NFC.md)**):

1. **URL:** `https://tass154.github.io/cardapio-digital-nfc/` (opcional `?mesa=12`).
2. **Gravar:** app **NFC Tools** (Android/iPhone) → Gravar → Adicionar registro → **URL/URI** → colar a URL → Gravar → encostar no adesivo **NTAG213** (215/216 também servem). Testar e depois **Bloquear tag** (irreversível) para impedir regravação.
3. **Cliente:** iPhone XS ou mais novo: encostar o topo do aparelho e tocar na notificação. Android: NFC ligado, encostar o meio das costas. Sem NFC: **QR code** (`docs/qrcode.png`).
4. **Atualizar:** editar `public/menu.json` (ou usar `admin.html` → Exportar) e publicar. **A URL não muda; os adesivos continuam valendo.**

## Deploy

**GitHub Pages (ativo).** O workflow `.github/workflows/deploy.yml` roda os testes e publica `dist/` (build com `BASE_PATH=/cardapio-digital-nfc/`) a cada push na `main`. URL: https://tass154.github.io/cardapio-digital-nfc/

**Vercel (pronto, não ativado).** A Vercel CLI desta máquina não tinha login durante o desenvolvimento, então o deploy na Vercel não foi feito. Para ativar:

1. Acesse https://vercel.com/new e importe o repositório `TASS154/cardapio-digital-nfc`.
2. A Vercel detecta Vite pelo `vercel.json` (build `npm run build`, saída `dist`, base `/`). Não há variáveis de ambiente.
3. Clique em **Deploy**. O `vercel.json` já define cache correto (`menu.json` sempre revalidado; assets com hash em cache longo).
4. Opcional: conecte um domínio próprio (ex.: `cardapio.seurestaurante.com.br`) e use **esse** domínio nos adesivos.

Ou pela CLI: `vercel login` e depois `vercel --prod` na pasta do projeto.

> Se mudar a URL definitiva, gere o QR de novo: `npm run qrcode -- https://nova-url/` (e regrave adesivos que ainda não foram bloqueados).

## Limitações (honestas)

- **Dados fictícios.** Estabelecimento, endereço (Rua das Brasas, 27), telefone, WhatsApp, e-mail e perfis de redes sociais são **inventados** para demonstração. Os links funcionam (abrem WhatsApp, discador, e-mail, Maps e Instagram), mas apontam para contatos que **não pertencem a um restaurante real**: o número de WhatsApp pode até existir e pertencer a outra pessoa. **Substitua pelos dados reais antes de usar com clientes.**
- **Fotos ilustrativas.** São fotos reais de comida com licença livre (Wikimedia Commons, créditos em [docs/CREDITOS-FOTOS.md](docs/CREDITOS-FOTOS.md) e no detalhe de cada produto), escolhidas para combinar com cada item, mas não são dos produtos da casa.
- **Sem backend:** a administração não publica sozinha (veja a tabela acima) e não há pedidos/pagamento online: o botão "Pedir pelo WhatsApp" só abre a conversa com a mensagem pronta.
- **Horário:** feriados e exceções pontuais não são modelados (só a grade semanal).
- **Offline:** não há service worker; sem internet, o cardápio não abre (o adesivo NFC também depende de internet para abrir a URL).
- **Navegadores testados automaticamente:** Chromium (perfis Pixel 7 e desktop). Safari/iOS e Firefox não foram testados por automação; o código usa apenas recursos amplamente suportados (`<dialog>`, CSS `:has()` só em efeitos de foco).
- **NFC físico:** a gravação/leitura de adesivos foi documentada a partir das instruções dos apps e fabricantes; **não houve teste com um adesivo físico** neste desenvolvimento.

## Créditos e licença

- Código: licença MIT (veja [LICENSE](LICENSE)).
- Fotos: Wikimedia Commons, licenças livres — lista completa em [docs/CREDITOS-FOTOS.md](docs/CREDITOS-FOTOS.md).
- Logo, ícones e identidade visual da Fornalha 27: criados para este projeto.
- Fonte Bricolage Grotesque: SIL Open Font License (via Fontsource).
