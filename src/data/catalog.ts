import type { DemoTrack, LegalDocKey, LinkedDevice, OrderRecord, ReleaseEntry } from '../types/app';

export const PRODUCT_PRICE_BRL = 39.9;
export const PRODUCT_VERSION = 'v0.4.0';
export const PRODUCT_SIZE = '42,8 MB';
export const PRODUCT_ARCH = 'arm64-v8a';
export const SUPPORT_EMAIL = 'suporte@mlapps.com.br';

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
  { label: 'Versão atual do aplicativo', value: 'v0.4.0 (release assinado)', mono: true },
  { label: 'Tamanho do APK', value: '42,8 MB', mono: true },
  { label: 'Formatos de áudio suportados', value: 'MP3, FLAC, AAC, OGG, WAV', mono: true },
  {
    label: 'Recursos disponíveis',
    value: 'Player em segundo plano, MediaStore, pastas SAF, velocidade 0.5x–2.0x, timer',
    mono: false,
  },
  {
    label: 'Modelo de licenciamento',
    value: 'Licença individual · 1 aparelho ativo por chave (RSA Keystore)',
    mono: false,
  },
  { label: 'Data da última atualização', value: '27/12/2026', mono: true },
];

export const RELEASE_HISTORY: ReleaseEntry[] = [
  {
    version: 'v0.4.0',
    date: '27/12/2026',
    isoDate: '2026-12-27',
    size: '42,8 MB',
    apkFilename: 'sonaryvo-v0.4.0-arm64.apk',
    compatibility: 'Compatibilidade: Android 7.0+ (API 24–35) · ABI arm64-v8a',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    isCurrent: true,
    added: [
      'Seleção persistente de pasta de reprodução via Storage Access Framework (SAF), com suporte a cartão SD.',
      'Sistema de licenciamento individual com ativação e verificação periódica vinculada ao Android Keystore.',
    ],
    improved: [
      'Extração de capas embutidas sob demanda na aba Biblioteca sem bloquear a rolagem da lista.',
      'Ajustes de contraste e espaçamento no layout Cobalt Hi-Fi.',
    ],
    fixed: [
      'Corrigido tratamento de foco de áudio ao desconectar fones Bluetooth durante chamadas recebidas.',
    ],
  },
  {
    version: 'v0.3.2',
    date: '10/12/2026',
    isoDate: '2026-12-10',
    size: '41,9 MB',
    apkFilename: 'sonaryvo-v0.3.2-arm64.apk',
    compatibility: 'Compatibilidade: Android 7.0+ (API 24–35) · ABI arm64-v8a',
    sha256: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
    improved: [
      'Pré-carregamento paralelo das próximas faixas da fila para reduzir latência entre trocas manuais.',
      'Inclusão de timer de pausa automática (5, 15, 30, 45 e 60 minutos) no painel do player.',
    ],
    fixed: [
      'Resolvido travamento ao alternar rapidamente entre faixas locais no MediaStore.',
    ],
  },
  {
    version: 'v0.3.0',
    date: '22/11/2026',
    isoDate: '2026-11-22',
    size: '40,4 MB',
    apkFilename: 'sonaryvo-v0.3.0-arm64.apk',
    compatibility: 'Compatibilidade: Android 7.0+ (API 24–34) · ABI arm64-v8a',
    sha256: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
    added: [
      'Serviço dedicado de reprodução em segundo plano com MediaSession e controles na tela de bloqueio.',
      'Controle de velocidade de reprodução entre 0.5x e 2.0x.',
    ],
  },
];

export const INITIAL_ORDER: OrderRecord = {
  id: '#SN-2026-08419',
  date: '27/12/2026',
  method: 'Pix · Mercado Pago',
  amount: PRODUCT_PRICE_BRL,
  status: 'aprovado',
  licenseKey: 'SNRV-8F42-9C10-3E7B-04D1',
  version: PRODUCT_VERSION,
  fileSize: PRODUCT_SIZE,
  buyer: {
    name: 'Mariana Ferreira',
    email: 'mariana.ferreira@dominio.com.br',
    cpf: '',
  },
  pixCode:
    '00020126580014br.gov.bcb.pix0136mlapps-sonaryvo-pix-placeholder-0000520400005303986540539.905802BR5915ML APPS DIGITAL6009SAO PAULO62190515SN202608419PIX6304A1B2',
  expiresAt: Date.now() + 14 * 60 * 1000 + 58 * 1000,
};

export const INITIAL_DEVICES: LinkedDevice[] = [
  {
    id: 'dev-pixel-7',
    name: 'Google Pixel 7',
    os: 'Android 14',
    abi: 'arm64-v8a',
    lastCheck: '27/12/2026 09:14',
  },
];

export const INSTALL_STEPS = [
  {
    step: 'Passo 01',
    title: 'Baixar o arquivo APK oficial',
    bodyPrefix: 'Após a confirmação do Pix ou na sua ',
    linkLabel: 'Área do cliente',
    bodyMiddle: ', faça o download do arquivo ',
    code: 'sonaryvo-v0.4.0-arm64.apk',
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
    code: 'SNRV-XXXX-XXXX-XXXX-XXXX',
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
        text: 'Estes termos regem a utilização do portal de distribuição digital ML Apps e do aplicativo SONARYVO para dispositivos Android (arquitetura arm64-v8a).',
      },
      {
        heading: '2. Distribuição direta',
        text: 'O SONARYVO é fornecido diretamente em formato APK assinado, sem intermediação de lojas de aplicativos de terceiros. O comprador é responsável por manter cópia segura de suas credenciais de acesso à Área do cliente.',
      },
      {
        heading: '3. Uso adequado',
        text: 'O software destina-se à reprodução de arquivos de áudio legitimamente obtidos e armazenados pelo usuário. É vedada a redistribuição não autorizada do pacote APK ou da chave de licença vinculada.',
      },
    ],
  },
  privacidade: {
    title: 'Política de privacidade',
    updatedAt: '27/12/2026',
    sections: [
      {
        heading: '1. Dados coletados no pedido',
        text: 'Durante a aquisição via Pix, são coletados apenas nome completo, e-mail para entrega da licença e, quando exigido pelo processamento financeiro, CPF para validação antifraude.',
      },
      {
        heading: '2. Funcionamento local do aplicativo',
        text: 'A indexação de músicas, pastas SAF, filas e ajustes do equalizador permanecem exclusivamente no dispositivo Android do usuário. O SONARYVO não envia sua biblioteca pessoal para servidores externos.',
      },
      {
        heading: '3. Checagem de licença',
        text: 'Para validação de uso individual, o aplicativo realiza verificações periódicas do identificador da licença vinculada ao Android Keystore.',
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
        text: 'Para solicitar o reembolso, envie um e-mail para suporte@mlapps.com.br informando o número do pedido (ex.: #SN-2026-08419) e o e-mail utilizado na compra.',
      },
      {
        heading: '3. Estorno e revogação',
        text: 'Após a confirmação do estorno via Pix pelo Mercado Pago, a chave de licença associada ao pedido é desativada automaticamente.',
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
        text: 'O usuário pode desvincular o aparelho atual na Área do cliente a qualquer momento ou ativar a chave em um novo dispositivo, encerrando automaticamente a sessão anterior na próxima checagem online.',
      },
      {
        heading: '3. Verificação da licença',
        text: 'A licença é ativada com conexão à internet e verificada periodicamente pelo aplicativo via RSA Keystore para confirmar o vínculo com o aparelho autorizado.',
      },
    ],
  },
};
