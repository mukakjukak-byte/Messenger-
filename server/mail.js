// Отправка кодов на почту.
// Вариант 1: RESEND_API_KEY (+ MAIL_FROM) — отправка через HTTP API resend.com (работает на бесплатном Render).
// Вариант 2: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS (+ MAIL_FROM) — обычный SMTP (например, Gmail с паролем приложения).
// Если ничего не задано — регистрация работает без подтверждения почты.
const nodemailer = require('nodemailer');

const FROM = process.env.MAIL_FROM || process.env.SMTP_USER || 'Н-Мс <onboarding@resend.dev>';
const resendKey = process.env.RESEND_API_KEY;
let transport = null;
if (!resendKey && process.env.SMTP_HOST) {
  const port = Number(process.env.SMTP_PORT || 587);
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST, port, secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

const enabled = !!(resendKey || transport);

function html(code, purpose) {
  const title = purpose === 'reset' ? 'Восстановление пароля' : 'Подтверждение почты';
  return `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:32px;border-radius:20px;background:#f4f7fb">
  <div style="width:64px;height:64px;border-radius:50%;margin:0 auto 16px;background:linear-gradient(135deg,#5ab3ff,#7b5cff);color:#fff;font-size:26px;font-weight:bold;line-height:64px;text-align:center">Н</div>
  <h2 style="text-align:center;color:#1c2733;margin:0 0 8px">${title}</h2>
  <p style="text-align:center;color:#5b6b7c">Ваш код для Н-Мс:</p>
  <div style="font-size:34px;letter-spacing:8px;font-weight:bold;text-align:center;color:#3a8bff;margin:16px 0">${code}</div>
  <p style="text-align:center;color:#8a99a8;font-size:13px">Код действует 15 минут. Если это были не вы — просто проигнорируйте письмо.</p></div>`;
}

async function sendCode(email, code, purpose) {
  const subject = `${code} — код ${purpose === 'reset' ? 'восстановления' : 'подтверждения'} Н-Мс`;
  if (resendKey) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [email], subject, html: html(code, purpose) }),
    });
    if (!r.ok) { console.error('Resend error', r.status, await r.text()); throw Object.assign(new Error('Не удалось отправить письмо'), { status: 502 }); }
    return;
  }
  try {
    await transport.sendMail({ from: FROM, to: email, subject, html: html(code, purpose) });
  } catch (e) {
    console.error('SMTP error', e.message);
    throw Object.assign(new Error('Не удалось отправить письмо'), { status: 502 });
  }
}

module.exports = { enabled, sendCode };
