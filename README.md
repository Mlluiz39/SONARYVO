<div align="center">

# SONARYVO

**Música, do seu jeito.**

Loja oficial e portal de distribuição digital do **SONARYVO**, um reprodutor de músicas para Android desenvolvido pela **ML Apps**.

<br />

![Versão](https://img.shields.io/badge/vers%C3%A3o-v0.5.3-0037b0?style=flat-square&labelColor=11131b)
![Plataforma](https://img.shields.io/badge/Android-7.0%2B%20%7C%20arm64--v8a-1d4ed8?style=flat-square&labelColor=11131b)
![React](https://img.shields.io/badge/React-19-1d4ed8?style=flat-square&labelColor=11131b)
![Vite](https://img.shields.io/badge/Vite-8-1d4ed8?style=flat-square&labelColor=11131b)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-1d4ed8?style=flat-square&labelColor=11131b)
![Express](https://img.shields.io/badge/Express-4-11131b?style=flat-square&labelColor=11131b)
![Pix](https://img.shields.io/badge/Pix-Mercado%20Pago-166534?style=flat-square&labelColor=11131b)

<br />

[Visão geral](#visão-geral) · [Como a venda funciona](#como-a-venda-funciona) · [Execução local](#execução-local) · [Produção](#produção) · [API](#api-do-servidor)

</div>

---

## Visão geral

Aplicação full-stack em **React + TypeScript** (Vite) servida por um backend **Express**, com persistência em **SQLite** nativo do Node.js 24+.

A página de vendas destaca o download de playlists dos principais provedores: **Deezer, Spotify, YouTube, YouTube Music** e arquivos **CSV/TXT**, convertidas para MP3 com tags e capa, além da reprodução local no Android.

A loja está preparada para:

- vender a licença individual do SONARYVO por **Pix do Mercado Pago** (`R$ 39,90`);
- emitir a chave de licença real no **Cloudflare Worker + D1** do app (`SNRYV-...`);
- entregar o APK autenticado somente após a aprovação do pagamento;
- enviar licença e link de acesso por **e-mail via Gmail**;
- manter os pedidos no banco e recuperar o acesso por link enviado ao e-mail da compra;
- revogar automaticamente a licença quando o Mercado Pago informa estorno ou contestação;
- manter a sessão do comprador em cookie **HttpOnly** assinado por HMAC;
- exibir termos, privacidade, reembolso e licenciamento.

O produto vendido é o **SONARYVO v0.5.3**:

| Parâmetro | Especificação |
| :--- | :--- |
| Plataforma | Android 7.0+ (API 24–35) · ABI `arm64-v8a` |
| Tamanho do APK | 18,3 MB |
| SHA-256 | `29bc357733aae50752f7389cc9dc1ad7ff0b895912339eb1e0139c0c9b51808f` |
| Fontes de playlist | Deezer, Spotify, YouTube, YouTube Music, CSV/TXT |
| Licenciamento | 1 aparelho ativo por chave (`SNRYV-...`) |
| Entrega | download protegido do APK + e-mail com a chave |

---

## Como a venda funciona

```mermaid
flowchart LR
    A[Checkout] --> B[POST /api/payments/pix]
    B --> C[Mercado Pago cria cobrança Pix]
    C --> D[Webhook / consulta ativa]
    D --> E[Pedido aprovado]
    E --> F[Worker de licenças cria chave real]
    F --> G[Gmail envia chave e link]
    E --> H[GET /api/downloads/:orderId]
    G --> I[Link de acesso por e-mail]
    I --> J[Cookie de sessão + Área do cliente]
```

- **Modo `live`**: usa um `MERCADO_PAGO_ACCESS_TOKEN` real. É o único modo aceito para cobrar de verdade.
- **Modo `demo`**: gera Pix simulado, chave `DEMO-...` e não movimenta dinheiro. Serve apenas para desenvolvimento e nunca deve ficar público.
- **Modo `unavailable`**: checkout desligado. É o padrão de produção quando as credenciais live não estão configuradas.

A loja consulta ativamente o Mercado Pago a cada 30 segundos para pedidos pendentes e pedidos que precisam de licença/e-mail, mesmo sem webhook. Pedidos aprovados também são reconsultados periodicamente para detectar estornos e contestações e revogar a licença. O webhook do Mercado Pago, quando configurado com `MERCADO_PAGO_WEBHOOK_SECRET`, é validado por assinatura HMAC.

### Ciclo do pedido

1. O checkout cria o pedido e a cobrança Pix.
2. O status é confirmado pelo webhook e/ou pela consulta ativa ao Mercado Pago.
3. Com o pagamento aprovado, o servidor cria uma licença real no Worker.
4. A licença fica associada ao pedido no SQLite.
5. O Gmail envia a chave e um link de acesso para o e-mail do comprador.
6. O download do APK é liberado apenas para o pedido aprovado.
7. Se o pagamento for estornado, a licença é revogada no Worker.

Pedidos e sessões usam tokens HMAC com `DOWNLOAD_TOKEN_SECRET`, vinculados a um segredo de acesso por pedido. Os links enviados por e-mail carregam esse token e têm validade limitada; ao serem abertos, definem um cookie `HttpOnly` para o browser, sem guardar o token em JavaScript. O comprador pode revogar os acessos de um pedido na Área do cliente, o que invalida cookies e links antigos.

### Modo demonstração

`PAYMENT_MODE=demo` (ou ausência de credenciais em desenvolvimento) permite testar a interface. A tela de pagamento mostra o seletor de estados, mas nenhuma licença real é emitida e nenhum e-mail é enviado por esse fluxo. Em produção, use `live` ou `unavailable`.

---

## Estrutura do projeto

```text
SONARYVO/
├── server.ts                  # API Express, checkout, webhook, download
├── server/
│   ├── storage.ts             # SQLite (pedidos) e consultas
│   ├── licensing.ts           # cliente do Worker de licenças
│   ├── mailer.ts              # Gmail/SMTP e templates dos e-mails
│   └── session.ts             # cookie de sessão e tokens HMAC
├── src/
│   ├── components/            # cabeçalho, rodapé, modais, prévias
│   ├── context/StoreContext.tsx
│   ├── data/catalog.ts        # preço, versão, documentos legais
│   ├── pages/                 # landing, checkout, Pix, confirmação, portal
│   └── types/app.ts
├── .env.example
├── package.json
├── server.mjs                 # bundle do servidor (gerado pelo build)
└── README.md
```

O APK de produção e o banco ficam fora do Git em `release/` e `data/`. O build do cliente gera `dist/`; o build do servidor gera `server.mjs`.

---

## Execução local

### Requisitos

- Node.js **24+** (o backend usa `node:sqlite` e `fetch` nativos)
- npm

### Instalação

```bash
npm install
cp .env.example .env
npm run build
npm start
```

Em desenvolvimento:

```bash
npm run dev
```

O padrão local sem credenciais é o modo `demo`, na porta 3000. O build de produção usa `dist/` e `server.mjs`.

### Variáveis de ambiente

Todas as variáveis estão documentadas no [`.env.example`](.env.example). Nenhum segredo deve receber prefixo `VITE_`.

| Variável | Uso |
| :--- | :--- |
| `PORT` / `HOST` | Porta e interface do servidor. Na VPS use `127.0.0.1`. |
| `APP_URL` | URL pública HTTPS da loja (usada nos links de e-mail e no webhook). |
| `PAYMENT_MODE` | `live`, `demo` ou `unavailable`. |
| `MERCADO_PAGO_ACCESS_TOKEN` | Token privado do Mercado Pago. Obrigatório em `live`. |
| `MERCADO_PAGO_WEBHOOK_SECRET` | Assinatura do webhook. Recomendado em produção. |
| `DOWNLOAD_TOKEN_SECRET` | Segredo HMAC para sessão e links de acesso. Obrigatório em `live`; use `openssl rand -hex 32`. |
| `ACCESS_LINK_TTL_DAYS` | Validade dos links enviados por e-mail (padrão: 7 dias). |
| `SESSION_TTL_DAYS` | Validade da sessão no navegador (padrão: 30 dias). |
| `RECONCILE_INTERVAL_SECONDS` | Intervalo de conciliação de pagamentos (padrão: 30 s). |
| `REFUND_CHECK_INTERVAL_SECONDS` | Intervalo de verificação de estornos em pedidos aprovados (padrão: 60 s). |
| `LICENSE_SERVER_URL` | URL do Worker de licenças. |
| `LICENSE_ADMIN_TOKEN` | Token admin do Worker. Obrigatório em `live`. |
| `SUPPORT_EMAIL` | Endereço de suporte exibido e usado como Reply-To. |
| `ADMIN_EMAIL` | E-mail que recebe os códigos de acesso ao painel administrativo (padrão: `SUPPORT_EMAIL`). |
| `SMTP_USER` / `SMTP_PASS` | Conta Gmail e senha de app (2FA ativada). Obrigatórios em `live`. |
| `MAIL_FROM` | Remetente dos e-mails, ex.: `SONARYVO <mlluizdevtech@gmail.com>`. |
| `VITE_SELLER_DOCUMENT` | CPF/CNPJ público do fornecedor exibido nos termos. |
| `VITE_SELLER_ADDRESS` / `VITE_SELLER_PHONE` | Endereço e telefone públicos opcionais do fornecedor. |
| `DATA_DIR` | Diretório do banco SQLite. |
| `APK_PATH` | Caminho do APK fora do diretório público. |

> **Gmail:** a conta `mlluizdevtech@gmail.com` precisa estar com verificação em duas etapas ativada e uma senha de app gerada em https://myaccount.google.com/apppasswords. O bloqueio do Zoho não afeta a loja; todo o contato passa a usar o Gmail.

---

## Produção

A loja é publicada em `https://sonaryvo.mlluizdevtech.com.br` na VPS `juuh` (Ubuntu ARM64), atrás de um túnel Cloudflare dedicado. O servidor escuta somente em `127.0.0.1:3010`.

### Checklist de produção

1. Build do cliente e do servidor: `npm ci && npm run build`.
2. APK em `release/SONARYVO-0.5.3.apk`.
3. `.env` com credenciais live, `APP_URL` HTTPS, `DOWNLOAD_TOKEN_SECRET` e `LICENSE_ADMIN_TOKEN`.
4. Gmail configurado com senha de app.
5. Worker de licenças publicado e acessível; a chave privada do Worker corresponde à pública do APK.
6. `systemd` mantendo o processo Node e o túnel Cloudflare.
7. Teste real de compra, e-mail, download, instalação e ativação no aparelho.

O servidor valida as credenciais obrigatórias no modo `live` e se recusa a subir sem licenças, e-mail ou segredo de sessão. Sem credenciais de pagamento em produção, o checkout fica `unavailable` em vez de vender em modo falso.

### Painel administrativo

O painel fica em `https://sonaryvo.mlluizdevtech.com.br/admin` e não tem link na loja pública. O acesso é feito por um código de 6 dígitos enviado ao `ADMIN_EMAIL`, com validade de 10 minutos. A sessão administrativa dura 8 horas, usa cookie `HttpOnly`/`SameSite=Strict` restrito a `/api/admin` e é invalidada no servidor ao clicar em **Sair**.

No painel é possível:

- ver receita confirmada, pedidos pagos, pendentes, cortesias e licenças;
- buscar por pedido, comprador, chave ou observação;
- abrir os detalhes de cada pedido, incluindo chave, status da licença e aparelhos vinculados;
- reenviar o e-mail de acesso, revogar acessos web, revogar/restaurar licença e resetar o aparelho;
- criar uma licença de cortesia vinculada a um pedido;
- exportar os pedidos em CSV.

---

## API do servidor

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Saúde do serviço e modo de pagamento. |
| `GET` | `/api/payments/config` | Modo, preço, versão, e-mail e configuração de licenças. |
| `POST` | `/api/payments/pix` | Valida comprador, cria pedido e cobrança Pix. |
| `GET` | `/api/payments/:orderId` | Consulta o pedido e atualiza o pagamento no Mercado Pago. |
| `POST` | `/api/payments/:orderId/status` | Simulação de status, somente em `demo`. |
| `POST` | `/api/webhooks/mercadopago` | Webhook de pagamentos com validação de assinatura. |
| `GET` | `/api/downloads/:orderId` | Entrega o APK após pagamento aprovado. |
| `GET` | `/api/orders` | Lista os pedidos do cookie de sessão. |
| `POST` | `/api/orders/recover` | Envia por e-mail os links dos pedidos do endereço informado. |
| `GET` | `/api/orders/:orderId/access` | Valida o token do link, define o cookie de sessão e redireciona. |
| `POST` | `/api/orders/signout` | Limpa o cookie de sessão. |
| `POST` | `/api/admin/auth/request` | Envia um código de uso único ao `ADMIN_EMAIL`. |
| `POST` | `/api/admin/auth/verify` | Valida o código e cria a sessão administrativa. |
| `GET` | `/api/admin/orders` | Lista pedidos, resumo financeiro e status das licenças. |
| `GET` | `/api/admin/orders/:id` | Detalhes do pedido, licença e aparelhos. |
| `POST` | `/api/admin/orders/:id/*` | Ações administrativas: reenviar e-mail, revogar acesso, revogar/restaurar licença e resetar aparelho. |
| `POST` | `/api/admin/courtesy-orders` | Cria licença e pedido de cortesia. |

### Segurança e privacidade

- Senhas, tokens e chaves ficam somente no `.env` do servidor, fora do Git.
- O CPF completo é usado apenas na criação da cobrança; o banco guarda somente os quatro últimos dígitos.
- Senhas e dados de cartão não passam pela loja: o pagamento é processado pelo Mercado Pago via Pix.
- A licença é emitida pelo Worker somente depois da aprovação do pagamento; o site não inventa chaves `SNRYV`.
- O download depende de pagamento aprovado e de sessão/link válidos.
- Links de acesso expiram e podem ser revogados por pedido; a revogação gira o segredo de acesso daquele pedido e invalida cookies/links antigos.
- A licença é revogada automaticamente quando o Mercado Pago informa estorno ou contestação.
- O site registra o pedido em SQLite e não usa `localStorage` para autenticar o comprador.
- O painel administrativo exige código por e-mail, tem rate limit e sessão revogável; dados completos de compradores não ficam disponíveis na página pública.

---

<div align="center">

**SONARYVO** — Um produto **ML Apps Software Independente**

Suporte: [mlluizdevtech@gmail.com](mailto:mlluizdevtech@gmail.com)

</div>
