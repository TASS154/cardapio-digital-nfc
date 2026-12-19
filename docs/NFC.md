# Guia NFC — do adesivo ao cardápio

Este guia explica, passo a passo, como colocar o cardápio digital da **Fornalha 27** em um adesivo NFC, como o cliente acessa e como atualizar o cardápio **sem trocar o adesivo**.

> **URL pública do cardápio (é esta que vai no adesivo):**
> **https://tass154.github.io/cardapio-digital-nfc/**
>
> Opcional, por mesa: `https://tass154.github.io/cardapio-digital-nfc/?mesa=12`

---

## 1. Acessar pela URL

O cardápio é uma página web comum. Funciona em qualquer navegador (Chrome, Safari, Samsung Internet, Firefox), sem instalar app e sem login.

- Abra **https://tass154.github.io/cardapio-digital-nfc/** no celular ou no computador.
- Para identificar a mesa ou o local, acrescente `?mesa=` no fim da URL. O número aparece discretamente no topo do cardápio (ícone de alfinete + "Mesa 12") e vai junto na mensagem do WhatsApp. O conteúdo do cardápio é o mesmo para todas as mesas.

| Local | URL |
|---|---|
| Geral (balcão, vitrine, cartaz) | `https://tass154.github.io/cardapio-digital-nfc/` |
| Mesa 12 | `https://tass154.github.io/cardapio-digital-nfc/?mesa=12` |
| Balcão | `https://tass154.github.io/cardapio-digital-nfc/?mesa=balcao` |
| Retirada / viagem | `https://tass154.github.io/cardapio-digital-nfc/?mesa=retirada` |

Valores aceitos em `mesa`: letras, números e hífen, até 12 caracteres (outros valores são ignorados por segurança).

**Links diretos úteis**

- Um produto específico: `…/cardapio-digital-nfc/#produto-classico-27` (o `id` do produto está no `menu.json`).
- Abrir direto nas informações (horário, endereço, contato): `…/cardapio-digital-nfc/#informacoes`.

---

## 2. Gravar a URL no adesivo NFC

### Que adesivo comprar

| Chip | Memória útil | Cabe a URL? | Indicação |
|---|---|---|---|
| **NTAG213** | 144 bytes | Sim (a URL do cardápio usa ~50 bytes) | **Recomendado**: mais barato e com a melhor compatibilidade |
| NTAG215 | 504 bytes | Sim | Sobra espaço; útil se quiser gravar mais registros |
| NTAG216 | 888 bytes | Sim | Para URLs muito longas ou vários registros |

Dicas de compra:

- Prefira adesivos **NTAG21x** (padrão NFC Forum Tipo 2): funcionam com iPhone e Android.
- Para colar em **mesa de metal** ou perto de metal, use adesivo **anti-metal** (on-metal); o comum não lê sobre metal.
- Tamanho de 25–35 mm de diâmetro é suficiente. Para durar mais, use adesivo com acabamento em PVC/epóxi ou coloque-o **sob** a placa de acrílico (a leitura atravessa alguns milímetros de plástico ou madeira, mas não metal).

### Gravando com o app NFC Tools (Android ou iPhone)

O NFC Tools (wakdev) é gratuito para Android e iPhone. No iPhone, a gravação exige iPhone 7 ou mais novo.

1. Instale o **NFC Tools** (Google Play ou App Store) e abra.
2. Toque em **Gravar** (*Write*).
3. Toque em **Adicionar um registro** (*Add a record*) → **URL / URI**.
4. Digite a URL completa: `https://tass154.github.io/cardapio-digital-nfc/` (ou com `?mesa=12`). Confira se o prefixo `https://` está selecionado/presente e confirme (**OK**).
5. Toque em **Gravar / X bytes** (*Write*).
6. Encoste o celular no adesivo e segure parado até aparecer a confirmação:
   - **Android:** o sensor costuma ficar no meio das costas do aparelho.
   - **iPhone:** a antena fica no topo, perto da câmera. O iPhone mostra a janela "Pronto para escanear": aproxime o topo do aparelho do adesivo.
7. **Teste**: com o app fechado, encoste o celular no adesivo; o cardápio deve abrir.

### Bloquear contra regravação (recomendado em local público)

Sem bloqueio, qualquer pessoa com um app de NFC pode regravar o adesivo e trocar o link (por exemplo, por um site falso).

1. Antes de bloquear, **teste** o adesivo em um Android e em um iPhone.
2. No NFC Tools, vá em **Outros** (*Other*) → **Bloquear tag** (*Lock tag*) e encoste o celular no adesivo.
3. ⚠️ **O bloqueio é permanente e irreversível.** Depois dele, o adesivo nunca mais poderá ser regravado, por isso é importante que a URL gravada seja estável (veja a seção 4). Alternativa: **proteger com senha** (*Set password*), que permite regravar quem souber a senha.

### Checklist de instalação

- [ ] URL gravada e testada em Android **e** iPhone
- [ ] Adesivo bloqueado (ou com senha)
- [ ] QR code impresso ao lado, para quem não tem NFC (veja abaixo)
- [ ] Indicação visual "Encoste o celular aqui" (a placa `placa-mesa.html` já tem)

---

## 3. Como o cliente acessa encostando o celular

Não precisa instalar nada. O NFC precisa estar ligado (no iPhone, sempre está).

**iPhone (XS / XR ou mais novo, iOS 13+)**

1. Com a tela **desbloqueada e acesa**, encoste o **topo** do iPhone (perto da câmera) no adesivo.
2. Aparece uma notificação no topo da tela: **toque nela**. O cardápio abre no Safari.
3. iPhone 7, 8 e X leem NFC, mas não em segundo plano: abra a Central de Controle → **Leitor de Tags NFC** e encoste o aparelho.

**Android**

1. Verifique se o NFC está ligado: **Configurações → Conexões / Dispositivos conectados → NFC** (ou o atalho "NFC" na barra rápida).
2. Com a tela desbloqueada, encoste o **meio das costas** do celular no adesivo.
3. O navegador abre o cardápio automaticamente (alguns aparelhos pedem para escolher o navegador na primeira vez).

**Sem NFC?** Aponte a câmera para o QR code impresso ao lado do adesivo.

### QR code (alternativa)

- QR code pronto da URL pública: [`docs/qrcode.png`](qrcode.png) e `public/qrcode.svg` (vetorial, para gráfica).
- Placa de mesa pronta para imprimir (A6), com área do adesivo + QR code: **https://tass154.github.io/cardapio-digital-nfc/placa-mesa.html**
- Para gerar um QR para outra URL ou para uma mesa específica:

```bash
npm run qrcode                                              # URL pública padrão
npm run qrcode -- https://tass154.github.io/cardapio-digital-nfc/ 12   # gera public/qr/mesa-12.svg
```

---

## 4. Atualizar o cardápio mantendo a mesma URL

O adesivo guarda **apenas a URL**. Preços, produtos, fotos, horários e disponibilidade ficam no arquivo `public/menu.json`, que a página carrega toda vez que é aberta (o navegador revalida o arquivo a cada visita). Por isso:

> **Atualizar o cardápio = editar o `menu.json` e publicar de novo. A URL não muda e nenhum adesivo precisa ser trocado.**

### Opção A — pela página de administração (sem programar)

1. Abra **https://tass154.github.io/cardapio-digital-nfc/admin.html**.
2. Edite preços, disponibilidade ("Disponível"), produtos, categorias, horários e contatos.
3. **Salvar rascunho → Pré-visualizar** para conferir (só você vê, no seu navegador).
4. **Exportar menu.json** (o arquivo é baixado).
5. No GitHub, abra o repositório → pasta `public` → **Add file → Upload files**, envie o `menu.json` baixado (substitui o atual) e clique em **Commit changes**.
6. Em cerca de 1 a 2 minutos o GitHub Actions roda os testes e publica. Pronto: quem encostar o celular no adesivo já vê o cardápio novo.

> A página de administração **não tem servidor nem login**: ela não salva nada para os clientes sozinha. Ela só ajuda a editar e validar o arquivo; quem publica é o passo 5.

### Opção B — editando o arquivo direto

1. Edite `public/menu.json` (no GitHub, pelo ícone de lápis, ou no seu editor).
2. Rode `npm run validate:menu` (se estiver no computador) para checar erros.
3. Faça commit/push na branch `main`. O deploy é automático.

Se o `menu.json` tiver erro (ex.: preço com vírgula, categoria inexistente), o teste automático falha e **o deploy não acontece**: o cardápio anterior continua no ar.

### E se eu mudar de hospedagem ou domínio?

A URL gravada no adesivo precisa continuar respondendo. Se um dia o cardápio sair do GitHub Pages:

- O ideal é usar desde o início um **domínio próprio** (ex.: `cardapio.fornalha27.com.br`) apontando para a hospedagem. Assim, dá para trocar de hospedagem sem mexer nos adesivos.
- Se os adesivos já tiverem a URL do GitHub Pages, mantenha essa URL publicada com um redirecionamento para o novo endereço.
