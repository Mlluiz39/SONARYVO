import fs from 'node:fs';
import nodemailer, { type SendMailOptions } from 'nodemailer';
import type { StoredOrder } from './storage';

export interface Mailer {
  configured: boolean;
  sendPurchase(order: StoredOrder, accessUrl: string): Promise<void>;
  sendRecovery(
    recipientEmail: string,
    entries: Array<{ order: StoredOrder; accessUrl: string }>,
  ): Promise<void>;
  sendAdminCode(recipientEmail: string, code: string, expiresMinutes: number): Promise<void>;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function paragraph(text: string): string {
  return `<p style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:24px;color:#25283a;">${text}</p>`;
}

function emailShell(title: string, body: string): string {
  return `<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;padding:0;background:#f3f1f8;">
    <div style="max-width:600px;margin:0 auto;padding:32px 16px;">
      <div style="background:#11131b;color:#f8f6ff;border-radius:8px 8px 0 0;padding:22px 28px;">
        <div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#b8c4ff;">SONARYVO</div>
        <h1 style="margin:6px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:24px;line-height:32px;font-weight:700;">${title}</h1>
      </div>
      <div style="background:#ffffff;border:1px solid #dedbea;border-top:0;border-radius:0 0 8px 8px;padding:28px;">
        ${body}
      </div>
      <p style="margin:18px 0 0;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#77758a;">
        SONARYVO — um produto ML Apps. Suporte: __SUPPORT_EMAIL__
      </p>
    </div>
  </body>
</html>`;
}

function button(label: string, url: string): string {
  return `<p style="margin:22px 0;"><a href="${escapeHtml(url)}" style="display:inline-block;background:#0037b0;color:#ffffff;text-decoration:none;border-radius:4px;padding:13px 24px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:700;">${escapeHtml(label)}</a></p>`;
}

export function createMailerFromEnv(): Mailer {
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number.parseInt(process.env.SMTP_PORT || '465', 10) || 465;
  const secure =
    process.env.SMTP_SECURE === undefined
      ? port === 465
      : process.env.SMTP_SECURE === 'true';
  const user = (process.env.SMTP_USER || '').trim();
  const rawPass = process.env.SMTP_PASS || '';
  const pass = host.toLowerCase() === 'smtp.gmail.com'
    ? rawPass.replace(/\s+/g, '')
    : rawPass;
  const supportEmail = (process.env.SUPPORT_EMAIL || user || '').trim();
  const from = (
    process.env.MAIL_FROM ||
    (user ? `SONARYVO <${user}>` : 'SONARYVO <no-reply@localhost>')
  ).trim();
  const jsonTransport = process.env.MAIL_TRANSPORT === 'json';
  const jsonLogPath = (process.env.MAIL_JSON_LOG || '').trim();
  const configured = jsonTransport || (user.length > 0 && pass.length > 0);

  const transport = jsonTransport
    ? nodemailer.createTransport({ jsonTransport: true })
    : nodemailer.createTransport({
        host,
        port,
        secure,
        pool: true,
        maxConnections: 2,
        auth: { user, pass },
      });

  async function send(message: SendMailOptions): Promise<void> {
    const info = await transport.sendMail({
      ...message,
      from,
      replyTo: supportEmail || undefined,
    });
    if (jsonTransport && jsonLogPath) {
      const output = {
        at: new Date().toISOString(),
        to: message.to,
        subject: message.subject,
        message: info.message,
      };
      fs.appendFileSync(jsonLogPath, `${JSON.stringify(output)}\n`, 'utf8');
    }
  }

  return {
    configured,
    async sendPurchase(order: StoredOrder, accessUrl: string): Promise<void> {
      if (!order.licenseKey) {
        throw new Error('Pedido sem chave de licença para envio por e-mail.');
      }
      const name = order.buyer.name;
      const key = order.licenseKey;
      const subject = `SONARYVO ${order.version} — sua licença está pronta (pedido ${order.id})`;
      const safeName = escapeHtml(name);
      const safeKey = escapeHtml(key);
      const html = emailShell(
        'Pagamento confirmado',
        `${paragraph(`Olá, ${safeName}!`)}
         ${paragraph('Seu pagamento foi confirmado e a licença do SONARYVO está pronta para ativação.')}
         <div style="margin:0 0 18px;padding:16px;background:#f6f4fb;border:1px solid #dedbea;border-radius:6px;">
           <div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#6d6a80;">Pedido</div>
           <div style="font-family:Consolas,monospace;font-size:15px;color:#11131b;margin-bottom:12px;">${escapeHtml(order.id)}</div>
           <div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#6d6a80;">Chave de licença</div>
           <div style="font-family:Consolas,monospace;font-size:18px;font-weight:700;color:#11131b;letter-spacing:0.04em;word-break:break-all;">${safeKey}</div>
         </div>
         ${button('Baixar o APK e acessar a compra', accessUrl)}
         ${paragraph('Instale o APK em um aparelho Android arm64-v8a e informe a chave acima na primeira abertura. A licença vale para 1 aparelho ativo por vez.')}
         ${paragraph('Por segurança, o link de acesso tem validade limitada. Se ele expirar, peça novos links na Área do cliente usando o e-mail da compra.')}
         ${paragraph('Se o botão não funcionar, copie e cole este endereço no navegador:<br><span style="word-break:break-all;color:#0037b0;">' + escapeHtml(accessUrl) + '</span>')}
         ${paragraph('Precisa de ajuda? Responda este e-mail ou escreva para ' + escapeHtml(supportEmail) + '.')}`,
      ).replaceAll('__SUPPORT_EMAIL__', escapeHtml(supportEmail));

      const text = [
        `Olá, ${name}!`,
        '',
        'Seu pagamento foi confirmado e a licença do SONARYVO está pronta.',
        '',
        `Pedido: ${order.id}`,
        `Chave de licença: ${key}`,
        `Download e acesso à compra: ${accessUrl}`,
        '',
        'Instale o APK em um aparelho Android arm64-v8a e informe a chave na primeira abertura.',
        'A licença vale para 1 aparelho ativo por vez.',
        'Por segurança, o link de acesso tem validade limitada. Se ele expirar, peça novos links na Área do cliente.',
        '',
        `Suporte: ${supportEmail}`,
        'SONARYVO — um produto ML Apps.',
      ].join('\n');

      await send({ to: order.buyer.email, subject, text, html });
    },
    async sendRecovery(
      recipientEmail: string,
      entries: Array<{ order: StoredOrder; accessUrl: string }>,
    ): Promise<void> {
      if (entries.length === 0) return;
      const subject = 'SONARYVO — links de acesso aos seus pedidos';
      const items = entries
        .map(({ order, accessUrl }) => {
          const safeId = escapeHtml(order.id);
          const safeUrl = escapeHtml(accessUrl);
          const license =
            order.status === 'aprovado' && order.licenseKey
              ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#6d6a80;margin-top:8px;">Licença</div>
                 <div style="font-family:Consolas,monospace;font-size:14px;font-weight:700;color:#11131b;word-break:break-all;">${escapeHtml(order.licenseKey)}</div>`
              : '';
          return `<div style="margin:0 0 14px;padding:16px;background:#f6f4fb;border:1px solid #dedbea;border-radius:6px;">
            <div style="font-family:Consolas,monospace;font-size:14px;font-weight:700;color:#11131b;">Pedido ${safeId}</div>
            <div style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#6d6a80;margin-top:4px;">${escapeHtml(order.date)} · ${escapeHtml(order.status)}</div>
            ${license}
            <div style="margin-top:14px;"><a href="${safeUrl}" style="font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:700;color:#0037b0;">Abrir pedido e download</a></div>
          </div>`;
        })
        .join('');

      const html = emailShell(
        'Seus pedidos',
        `${paragraph('Encontramos pedidos associados a este e-mail. Use os links abaixo para abrir cada compra e baixar o APK.')}${items}${paragraph('Os links têm validade limitada por segurança. Se expirarem, solicite novos links na Área do cliente.')}${paragraph('Se você não solicitou este e-mail, ignore esta mensagem. Por segurança, não compartilhe os links recebidos.')}${paragraph('Suporte: ' + escapeHtml(supportEmail))}`,
      ).replaceAll('__SUPPORT_EMAIL__', escapeHtml(supportEmail));

      const text = [
        'Encontramos pedidos associados a este e-mail.',
        '',
        ...entries.flatMap(({ order, accessUrl }) => [
          `Pedido ${order.id} — ${order.date} — ${order.status}`,
          ...(order.status === 'aprovado' && order.licenseKey
            ? [`Licença: ${order.licenseKey}`]
            : []),
          accessUrl,
          '',
        ]),
        'Se você não solicitou este e-mail, ignore esta mensagem.',
        'Os links têm validade limitada por segurança.',
        `Suporte: ${supportEmail}`,
      ].join('\n');

      await send({ to: recipientEmail, subject, text, html });
    },
    async sendAdminCode(
      recipientEmail: string,
      code: string,
      expiresMinutes: number,
    ): Promise<void> {
      const subject = 'Código de acesso ao painel SONARYVO';
      const safeCode = escapeHtml(code);
      const html = emailShell(
        'Painel administrativo',
        `${paragraph('Use o código abaixo para entrar no painel administrativo da loja SONARYVO:')}
         <div style="margin:0 0 18px;padding:18px;background:#f6f4fb;border:1px solid #dedbea;border-radius:6px;text-align:center;">
           <div style="font-family:Consolas,monospace;font-size:30px;line-height:38px;font-weight:700;letter-spacing:0.16em;color:#11131b;">${safeCode}</div>
         </div>
         ${paragraph(`Este código expira em ${expiresMinutes} minutos e só pode ser usado uma vez.`)}
         ${paragraph('Se você não solicitou este código, ignore esta mensagem e não o compartilhe.')}`,
      ).replaceAll('__SUPPORT_EMAIL__', escapeHtml(supportEmail));
      const text = [
        'Painel administrativo do SONARYVO',
        '',
        `Código de acesso: ${code}`,
        '',
        `Este código expira em ${expiresMinutes} minutos e só pode ser usado uma vez.`,
        'Se você não solicitou este código, ignore esta mensagem e não o compartilhe.',
      ].join('\n');
      await send({ to: recipientEmail, subject, text, html });
    },
  };
}
