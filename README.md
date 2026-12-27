<div align="center">

# SONARYVO

**Música, do seu jeito.**

Portal oficial de apresentação, aquisição via Pix e distribuição digital do **SONARYVO** — um reprodutor de músicas para Android desenvolvido pela **ML Apps** para quem prefere ter controle total sobre a própria biblioteca musical.

<br />

![Versão](https://img.shields.io/badge/vers%C3%A3o-v0.4.0-0037b0?style=flat-square&labelColor=11131b)
![Plataforma](https://img.shields.io/badge/Android-7.0%2B%20%7C%20arm64--v8a-1d4ed8?style=flat-square&labelColor=11131b)
![React](https://img.shields.io/badge/React-19-1d4ed8?style=flat-square&labelColor=11131b)
![Vite](https://img.shields.io/badge/Vite-8-1d4ed8?style=flat-square&labelColor=11131b)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-1d4ed8?style=flat-square&labelColor=11131b)
![Express](https://img.shields.io/badge/Express-4-11131b?style=flat-square&labelColor=11131b)
![Pix](https://img.shields.io/badge/Pix-Mercado%20Pago-166534?style=flat-square&labelColor=11131b)

<br />

[Sobre](#sobre-o-projeto) · [Recursos](#principais-recursos) · [Rotas](#rotas-da-aplicação) · [API](#api-do-servidor) · [Execução local](#execução-local) · [Notas técnicas](#notas-técnicas-e-segurança)

</div>

---

## Sobre o projeto

Este repositório contém a aplicação web full-stack (SPA em **React + TypeScript** servida por um backend **Express**) responsável pela vitrine, venda direta e gestão de licenças do aplicativo Android **SONARYVO** (`v0.4.0`).

A interface segue a identidade visual **Cobalt Hi-Fi**: superfície clara de alto contraste (`#faf8ff`) combinada com prévias escuras do reprodutor (`#11131b`), acentos azul-cobalto (`#0037b0` / `#1d4ed8`) e tipografia editorial técnica (`Space Grotesk`, `IBM Plex Sans` e `IBM Plex Mono`).

---

## Principais recursos

### Portal web e distribuição

- **Página inicial com prévias interativas** — simulações navegáveis do player Cobalt Hi-Fi, fila de reprodução local, equalizador de 5 bandas (com presets, velocidade e timer de pausa), busca/filtro da biblioteca por formato e status de armazenamento.
- **Checkout direto via Pix** — validação de nome, e-mail e CPF opcional no cliente e no servidor, com criação de pedido e chave de licença (`SNRV-XXXX-XXXX-XXXX-XXXX`) sob autoridade do backend.
- **Tela de pagamento Pix com polling automático** — exibe QR Code, código copia e cola, contagem regressiva de 15 minutos, verificação manual e atualização automática de status. Possui seletor de estados (`Pendente`, `Aprovado`, `Expirado`, `Cancelado`) exclusivo do modo demonstração.
- **Confirmação e liberação** — resumo do pedido, cópia rápida da chave de ativação e download autenticado do manifesto de liberação.
- **Área do cliente** — painel com licença ativa, aplicativos, gerenciamento de dispositivos (1 aparelho ativo por chave, com vínculo e desvínculo), histórico de versões, histórico de compras e suporte.
- **Histórico de atualizações (changelog)** — registro estruturado de versões (`v0.4.0`, `v0.3.2`, `v0.3.0`), compatibilidade e checksums SHA-256.
- **Guia de instalação e diagnóstico** — passo a passo para sideload do APK Android e tabela de solução de problemas comuns.
- **Documentos legais em modal** — Termos de uso, Política de privacidade, Política de reembolso e Licenciamento individual.

### Especificações do aplicativo Android destacadas no portal

| Parâmetro | Especificação |
| :--- | :--- |
| **Plataforma** | Android (`ABI arm64-v8a`) |
| **Versão mínima** | Android 7.0 (API 24) · Target API 35 |
| **Versão atual** | `v0.4.0` (release assinado) |
| **Tamanho do pacote** | `42,8 MB` |
| **Formatos suportados** | `MP3`, `FLAC`, `AAC`, `OGG`, `WAV` |
| **Recursos implementados** | Player em segundo plano (`MediaSession`), `MediaStore`, pastas via SAF (inclui cartão SD), equalizador, velocidade `0.5x–2.0x` e timer de pausa |
| **Roadmap** | Integração com Google Drive *(em desenvolvimento)* |
| **Licenciamento** | Licença individual · 1 aparelho ativo por chave (RSA Keystore) |

---

## Rotas da aplicação

A navegação do front-end utiliza hash routing sincronizado com `history.pushState`:

| Hash | Página | Finalidade |
| :--- | :--- | :--- |
| *(raiz)* / `#recursos` / `#especificacoes` / `#comprar` | `LandingPage` | Apresentação do produto, prévias interativas e ficha técnica |
| `#checkout` | `CheckoutPage` | Formulário de dados do comprador e emissão do pedido Pix |
| `#pagamento-pix` | `PixPaymentPage` | QR Code, código copia e cola, timer e consulta de status |
| `#compra-confirmada` | `ConfirmationPage` | Exibição da chave de licença e download do pacote |
| `#area-do-cliente` | `ClientPortalPage` | Gestão de licença, aparelhos vinculados, pedidos e versões |
| `#atualizacoes` | `ChangelogPage` | Registro técnico de versões publicadas |
| `#suporte` | `InstallGuidePage` | Instruções de instalação do APK e diagnóstico |

---

## Estrutura do projeto

```text
SONARYVO/
├── design/                     # Protótipos HTML de referência e prompt original
├── src/
│   ├── assets/images/          # Capas usadas nas prévias interativas do player
│   ├── components/
│   │   ├── AppPreviews.tsx     # Player Cobalt Hi-Fi, fila, EQ, biblioteca e storage
│   │   ├── Footer.tsx          # Rodapé institucional e links legais
│   │   ├── Header.tsx          # Navegação principal e cabeçalho focado do checkout
│   │   ├── LegalModal.tsx      # Modal de documentos legais
│   │   └── Toast.tsx           # Notificações efêmeras de feedback
│   ├── context/
│   │   └── StoreContext.tsx    # Estado global, hash routing, API client e localStorage
│   ├── data/
│   │   └── catalog.ts          # Preço, ficha técnica, changelog, faixas demo e textos legais
│   ├── pages/                  # Landing, Checkout, Pix, Confirmação, Portal, Changelog e Guia
│   ├── types/app.ts            # Definições TypeScript do domínio
│   ├── App.tsx                 # Roteador principal
│   ├── index.css               # Tokens de design Cobalt Hi-Fi (Tailwind v4 @theme)
│   └── main.tsx                # Ponto de entrada React
├── index.html                  # Metadados SEO/OG e fontes Google
├── metadata.json               # Metadados do app
├── server.ts                   # Servidor Express: API Pix, webhook e download autenticado
├── tsconfig.json               # Configuração TypeScript
├── vite.config.ts              # Build Vite + Tailwind v4 + cópia de src/assets
└── .env.example                # Modelo de variáveis de ambiente
```

---

## API do servidor

O backend em [`server.ts`](server.ts) centraliza regras comerciais, integração com o Mercado Pago e liberação de downloads:

| Método | Rota | Autenticação | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/payments/config` | Pública | Retorna modo ativo (`live` ou `demo`), preço em BRL, métodos e versão atual |
| `POST` | `/api/payments/pix` | Pública | Valida dados do comprador, gera pedido/licença e cria cobrança Pix (real ou demo) |
| `GET` | `/api/payments/:orderId` | `Bearer <orderToken>` | Consulta o status atualizado do pedido (e revalida no Mercado Pago em modo `live`) |
| `POST` | `/api/payments/:orderId/status` | `Bearer <orderToken>` | Alterna manualmente o status *(habilitado apenas em modo `demo`)* |
| `POST` | `/api/webhooks/mercadopago` | Assinatura `x-signature` | Recebe notificações de pagamento e valida HMAC-SHA256 quando o secret está definido |
| `GET` | `/api/downloads/:orderId` | `Bearer <orderToken>` | Libera o manifesto do pedido somente após status `aprovado` |

### Modos de pagamento (`live` × `demo`)

```mermaid
flowchart LR
    A[CheckoutPage] --> B[POST /api/payments/pix]
    B --> C{MERCADO_PAGO_ACCESS_TOKEN definido?}
    C -- Sim --> D[Modo live: API Mercado Pago]
    C -- Não --> E[Modo demo: Pix simulado]
    D --> F[Webhook / Polling]
    E --> G[Seletor manual de estados]
    F --> H[Status aprovado]
    G --> H
    H --> I[GET /api/downloads/:orderId]
```

- **Modo `demo` (padrão sem token):** permite testar todo o fluxo de compra, estados de pagamento e liberação sem credenciais externas.
- **Modo `live` (com `MERCADO_PAGO_ACCESS_TOKEN`):** gera cobranças Pix reais no Mercado Pago, bloqueia a alteração manual de status (`403`) e confirma o pagamento via webhook ou consulta direta.

---

## Execução local

### Pré-requisitos

- **Node.js** 20+ (para rodar `npm run dev` com `tsx` e `vite`; `npm run start` utiliza `node server.ts` diretamente, exigindo suporte nativo a TypeScript do Node)
- **npm**

### Instalação

```bash
git clone https://github.com/Mlluiz39/SONARYVO.git
cd SONARYVO
npm install
cp .env.example .env
```

### Variáveis de ambiente

Configure no arquivo `.env` conforme necessário (nenhum segredo deve receber prefixo `VITE_`):

| Variável | Obrigatória | Padrão | Descrição |
| :--- | :---: | :---: | :--- |
| `PORT` | Não | `3000` | Porta HTTP do servidor Express |
| `NODE_ENV` | Não | *(dev)* | Defina `production` para servir o bundle estático de `dist/` |
| `APP_URL` | Não | — | URL pública (`https://`) usada para compor `notification_url` do webhook |
| `MERCADO_PAGO_ACCESS_TOKEN` | Não | — | Ativa cobranças Pix reais (modo `live`) |
| `MERCADO_PAGO_WEBHOOK_SECRET` | Não | — | Valida a assinatura HMAC-SHA256 (`x-signature`) no webhook |
| `DOWNLOAD_TOKEN_SECRET` | Não | *(aleatório por boot)* | Segredo HMAC-SHA256 para assinar tokens de acesso a pedidos e downloads |
| `GEMINI_API_KEY` | Não | — | Presente no template `.env.example`; não utilizada diretamente pelo servidor atual |

### Scripts disponíveis

| Comando | Ação |
| :--- | :--- |
| `npm run dev` | Sobe o servidor Express com middleware Vite em modo desenvolvimento |
| `npm run build` | Gera o build de produção em `dist/` (copiando `src/assets` para preservar URLs absolutas) |
| `npm run start` | Executa `node server.ts` |
| `npm run preview` | Visualiza o build estático via Vite preview |
| `npm run lint` | Executa verificação de tipos com `tsc --noEmit` |
| `npm run clean` | Remove `dist/` e `server.js` |

Em desenvolvimento, acesse `http://localhost:3000`.

---

## Notas técnicas e segurança

- **Persistência atual:** os pedidos no backend são mantidos em memória (`Map`) em `server.ts`, e o estado de demonstração da interface é salvo no `localStorage` (`sonaryvo_store_v1`). Para produção, substitua o armazenamento em memória por um banco de dados persistente.
- **Tokens de pedido:** os tokens Bearer (`orderToken`) são assinados com HMAC-SHA256 e verificados com `crypto.timingSafeEqual`, permanecendo exclusivamente em memória no cliente (nunca gravados em `localStorage`).
- **Download protegido:** o endpoint `GET /api/downloads/:orderId` atualmente entrega um arquivo de manifesto (`.txt`) que valida a liberação do pedido pelo servidor; em produção, aponte-o para o binário `.apk` assinado fora do diretório público.
- **Preço e licença server-side:** valor (`R$ 39,90`), versão e geração da chave de licença são sempre definidos pelo servidor, nunca confiados ao payload enviado pelo cliente.
- **Validação de entrada:** o checkout valida formato de e-mail, comprimento do nome e dígitos verificadores de CPF (quando informado), mascarando o CPF na resposta pública (`***.***.***-XX`).

---

<div align="center">

**SONARYVO** — Um produto **ML Apps Software Independente**
Suporte: [suporte@mlapps.com.br](mailto:suporte@mlapps.com.br)

</div>
