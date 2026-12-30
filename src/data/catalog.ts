import type { DemoTrack, LegalDocKey, ReleaseEntry } from '../types/app';

export const PRODUCT_PRICE_BRL = 39.9;
export const PRODUCT_VERSION = 'v0.5.3';
export const PRODUCT_SIZE = '18,3 MB';
export const PRODUCT_ARCH = 'arm64-v8a';
export const SUPPORT_EMAIL = 'mlluizdevtech@gmail.com';

const SELLER_DOCUMENT = (import.meta.env.VITE_SELLER_DOCUMENT || '').trim();
const SELLER_ADDRESS = (import.meta.env.VITE_SELLER_ADDRESS || '').trim();
const SELLER_PHONE = (import.meta.env.VITE_SELLER_PHONE || '').trim();

function sellerDetailsText(): string {
  const documentDigits = SELLER_DOCUMENT.replace(/\D/g, '');
  const documentLabel = documentDigits.length === 14 ? 'CNPJ' : 'CPF';
  return [
    SELLER_DOCUMENT ? `${documentLabel}: ${SELLER_DOCUMENT}` : '',
    SELLER_ADDRESS ? `Endereço: ${SELLER_ADDRESS}` : '',
    SELLER_PHONE ? `Telefone: ${SELLER_PHONE}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export const DEMO_TRACKS: DemoTrack[] = [
  {
    id: 'trk-1',
    title: 'Horizonte Cobalto',
    artist: 'Estúdio Paralelo',
    album: 'Arquitetura Noturna',
    format: 'FLAC',
    bitrate: '24-bit · 96 kHz',
    durationSec: 254,
    folder: '/Music/FLAC/Arquitetura',
    coverUrl: '/src/assets/images/cover_midnight_cobalt_1798377977947.jpg',
  },
  {
    id: 'trk-2',
    title: 'Costa de Basalto',
    artist: 'Vento Norte',
    album: 'Sinais do Atlântico',
    format: 'FLAC',
    bitrate: '16-bit · 44.1 kHz',
    durationSec: 298,
    folder: '/SDCard/Music/Ambient',
    coverUrl: '/src/assets/images/cover_nordic_echo_1798377978647.jpg',
  },
  {
    id: 'trk-3',
    title: 'Pulso Analógico',
    artist: 'Linha de Referência',
    album: 'Estudos em Metal',
    format: 'MP3',
    bitrate: '320 kbps · 48 kHz',
    durationSec: 212,
    folder: '/Music/MP3/Sessoes',
    coverUrl: '/src/assets/images/cover_analog_pulse_1798377978968.jpg',
  },
];

export const TECHNICAL_SPECS = [
  { label: 'Plataforma', value: 'Android (ABI arm64-v8a)', mono: true },
  { label: 'Versão mínima do Android', value: 'Android 7.0 (API 24) · Target API 35', mono: true },
  { label: 'Versão atual do aplicativo', value: 'v0.5.3 (release assinado)', mono: true },
  { label: 'Tamanho do APK', value: '18,3 MB', mono: true },
  { label: 'Formatos de áudio suportados', value: 'MP3, FLAC, AAC, OGG, WAV', mono: true },
  {
    label: 'Fontes de playlists',
    value: 'Deezer, Spotify, YouTube, YouTube Music e CSV/TXT',
    mono: false,
  },
  {
    label: 'Recursos disponíveis',
    value:
      'Download de playlists em MP3 com tags e capa, player em segundo plano, MediaStore, pastas SAF, velocidade 0.5x–2.0x, timer',
    mono: false,
  },
  {
    label: 'Modelo de licenciamento',
    value: 'Licença individual · 1 aparelho ativo por chave (RSA Keystore)',
    mono: false,
  },
  { label: 'Data da última atualização', value: '30/12/2026', mono: true },
];

export const RELEASE_HISTORY: ReleaseEntry[] = [
  {
    version: 'v0.5.3',
    date: '30/12/2026',
    isoDate: '2026-12-30',
    size: '18,3 MB',
    apkFilename: 'SONARYVO-0.5.3.apk',
    compatibility: 'Compatibilidade: Android 7.0+ (API 24–35) · ABI arm64-v8a',
    sha256: '29bc357733aae50752f7389cc9dc1ad7ff0b895912339eb1e0139c0c9b51808f',
    isCurrent: true,
    added: [
      'O app agora lembra a aba atual, o filtro de pasta da Biblioteca e a fila do Player ao ser reaberto.',
      'O botão físico Voltar do Android retorna à tela inicial (Downloads) em vez de encerrar o app; o encerramento fica no botão Sair do app.',
    ],
    improved: [
      'Novo botão Sair do app no topo das abas, em Ajustes e ajuda e na tela de ativação de licença.',
      'Sair do app encerra a reprodução em andamento, o backend local e remove o app da lista de recentes.',
    ],
  },
  {
    version: 'v0.5.2',
    date: '27/12/2026',
    isoDate: '2026-12-27',
    size: '18,3 MB',
    apkFilename: 'SONARYVO-0.5.2.apk',
    compatibility: 'Compatibilidade: Android 7.0+ (API 24–35) · ABI arm64-v8a',
    sha256: '099f06d3568b74f8ca31b8e7ff01c752458fe68f6a35ad01e19b9ba32638283b',
    added: [
      'Nova identidade SONARYVO, pacote com.sonaryvo.app e assinatura própria de release.',
      'Tema claro/escuro e novo layout Cobalt Hi-Fi com fontes incorporadas e navegação inferior.',
    ],
    improved: [
      'Licenciamento individual com ativação e verificação periódica ligadas ao Android Keystore.',
      'Streaming com cache de URLs, pré-carregamento paralelo e preload da próxima faixa.',
    ],
  },
];

export const INSTALL_STEPS = [
  {
    step: 'Passo 01',
    title: 'Baixar o arquivo APK oficial',
    bodyPrefix: 'Após a confirmação do Pix ou na sua ',
    linkLabel: 'Área do cliente',
    bodyMiddle: ', faça o download do arquivo ',
    code: 'SONARYVO-0.5.3.apk',
    bodySuffix: ' diretamente no navegador do aparelho Android.',
  },
  {
    step: 'Passo 02',
    title: 'Autorizar instalação pelo navegador',
    body: 'Ao tocar no arquivo baixado, o Android solicitará permissão para instalar aplicativos de fontes desconhecidas para o navegador utilizado. Toque em Configurações, ative Permitir desta fonte e retorne para concluir a instalação.',
  },
  {
    step: 'Passo 03',
    title: 'Conceder permissões de áudio e mídia',
    bodyPrefix: 'Na primeira abertura, conceda acesso aos arquivos de áudio locais (',
    code: 'READ_MEDIA_AUDIO',
    bodySuffix:
      ' no Android 13+) para indexação da biblioteca, ou selecione uma pasta específica (incluindo cartão SD) pelo seletor do sistema (SAF).',
  },
  {
    step: 'Passo 04',
    title: 'Ativar a chave de licença',
    bodyPrefix: 'Informe a chave no formato ',
    code: 'SNRYV-XXXX-XXXX-XXXX-XXXX',
    bodySuffix:
      '. A licença é ativada com conexão à internet e verificada periodicamente pelo aplicativo.',
  },
];

export const TROUBLESHOOTING_ROWS = [
  {
    issue: 'App não instala no dispositivo',
    action: 'Confirme que o aparelho utiliza arquitetura arm64-v8a e Android 7.0 ou superior.',
  },
  {
    issue: 'Reprodução para com a tela desligada',
    action:
      'Desative a otimização restritiva de bateria para o SONARYVO nas configurações do Android.',
  },
  {
    issue: 'Pasta raiz do cartão SD bloqueada',
    action:
      'No Android 11+, o seletor SAF exige escolher uma subpasta (ex.: Music/) em vez da raiz do cartão.',
  },
];

export const LEGAL_DOCS: Record<
  LegalDocKey,
  { title: string; updatedAt: string; sections: Array<{ heading: string; text: string }> }
> = {
  'termos-uso': {
    title: 'Termos de uso',
    updatedAt: '27/12/2026',
    sections: [
      {
        heading: '1. Objeto',
        text: `Estes termos regem a utilização do portal de distribuição digital operado pela ML Apps (Marcelo Luiz Pereira de Souza) e do aplicativo SONARYVO para dispositivos Android (arquitetura arm64-v8a). Contato: ${SUPPORT_EMAIL}.`,
      },
      {
        heading: '2. Distribuição direta',
        text: 'O SONARYVO é fornecido diretamente em formato APK assinado, sem intermediação de lojas de aplicativos de terceiros. A chave de licença e o link de acesso ao pedido são enviados ao e-mail informado na compra. Os links de acesso têm validade limitada e podem ser revogados pelo comprador na Área do cliente. O comprador é responsável por manter cópia segura desses dados.',
      },
      {
        heading: '3. Uso adequado',
        text: 'O software destina-se à reprodução de arquivos de áudio legitimamente obtidos e armazenados pelo usuário. É vedada a redistribuição não autorizada do pacote APK, do link de download ou da chave de licença vinculada.',
      },
      {
        heading: '4. Atendimento',
        text: `Dúvidas, problemas de instalação, troca de aparelho e pedidos de reembolso podem ser encaminhados para ${SUPPORT_EMAIL}, informando o número do pedido.`,
      },
      {
        heading: '5. Dados do fornecedor',
        text:
          sellerDetailsText() ||
          'Dados complementares do fornecedor podem ser solicitados pelo e-mail de suporte.',
      },
    ],
  },
  privacidade: {
    title: 'Política de privacidade',
    updatedAt: '27/12/2026',
    sections: [
      {
        heading: '1. Dados coletados no pedido',
        text: `Durante a aquisição via Pix, são coletados nome completo, e-mail para entrega da licença e, quando informado, CPF para validação antifraude junto ao Mercado Pago. O pedido, a chave de licença e o histórico de compras ficam armazenados no servidor da loja. O contato do responsável pelo tratamento de dados é ${SUPPORT_EMAIL}.`,
      },
      {
        heading: '2. Funcionamento local do aplicativo',
        text: 'A indexação de músicas, pastas SAF, filas e ajustes do equalizador permanecem exclusivamente no dispositivo Android do usuário. O SONARYVO não envia sua biblioteca pessoal para servidores externos.',
      },
      {
        heading: '3. Checagem de licença',
        text: 'Para validação de uso individual, o aplicativo realiza verificações periódicas do identificador da licença vinculada ao Android Keystore no Worker de licenças da SONARYVO, hospedado na Cloudflare.',
      },
      {
        heading: '4. Compartilhamento e retenção',
        text: 'Os dados do pedido são compartilhados apenas com quem é necessário para a compra e a entrega: Mercado Pago (processamento do Pix), Google/Gmail (envio da licença e dos links de acesso), Cloudflare (emissão e validação de licenças) e o provedor da VPS que hospeda a loja. O CPF não é mantido por extenso no banco da loja; apenas os quatro últimos dígitos ficam no pedido. Os dados são mantidos enquanto necessários para executar o contrato, cumprir obrigações legais e exercer direitos.',
      },
      {
        heading: '5. Direitos do titular',
        text: `Nos termos da LGPD, o titular pode solicitar confirmação, acesso, correção, eliminação ou portabilidade dos dados, além de informações sobre o compartilhamento. Envie a solicitação para ${SUPPORT_EMAIL}.`,
      },
    ],
  },
  reembolso: {
    title: 'Política de reembolso',
    updatedAt: '27/12/2026',
    sections: [
      {
        heading: '1. Direito de arrependimento',
        text: 'Conforme o Código de Defesa do Consumidor, o comprador pode solicitar o cancelamento e reembolso integral em até 7 dias corridos a partir da confirmação do pagamento Pix.',
      },
      {
        heading: '2. Procedimento',
        text: `Para solicitar o reembolso, envie um e-mail para ${SUPPORT_EMAIL} informando o número do pedido (ex.: SN-2026-XXXXXXXX) e o e-mail utilizado na compra.`,
      },
      {
        heading: '3. Estorno e revogação',
        text: 'Após a confirmação do estorno pelo Mercado Pago, a chave de licença associada ao pedido é desativada no servidor de licenças. O comprador deve desinstalar o aplicativo e apagar os arquivos baixados quando o reembolso for concluído.',
      },
    ],
  },
  licenciamento: {
    title: 'Licenciamento individual',
    updatedAt: '27/12/2026',
    sections: [
      {
        heading: '1. Escopo da licença',
        text: 'Cada licença concede ao titular direito de uso pessoal e intransferível do SONARYVO em 1 (um) dispositivo Android ativo simultaneamente.',
      },
      {
        heading: '2. Troca de aparelho',
        text: 'A chave pode ser ativada em um novo aparelho Android; a partir da próxima checagem online, a sessão anterior é encerrada automaticamente. O vínculo é feito pelo próprio aplicativo, no momento da ativação com conexão à internet.',
      },
      {
        heading: '3. Verificação da licença',
        text: 'A licença é ativada com conexão à internet e verificada periodicamente pelo aplicativo via RSA Keystore para confirmar o vínculo com o aparelho autorizado.',
      },
    ],
  },
};
