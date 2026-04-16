'use strict';

const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  const { MAIL_HOST, MAIL_PORT, MAIL_USER, MAIL_PASS } = process.env;
  if (!MAIL_HOST || !MAIL_USER || !MAIL_PASS) {
    throw new Error('이메일 환경변수(MAIL_HOST, MAIL_USER, MAIL_PASS)가 설정되지 않았습니다.');
  }

  transporter = nodemailer.createTransport({
    host: MAIL_HOST,
    port: Number(MAIL_PORT) || 587,
    secure: Number(MAIL_PORT) === 465,
    auth: { user: MAIL_USER, pass: MAIL_PASS },
  });

  return transporter;
}

/**
 * 이메일 발송
 * @param {object} opts
 * @param {string}   opts.to      - 수신자
 * @param {string}   opts.subject - 제목
 * @param {string}   opts.html    - HTML 본문
 * @param {string}   [opts.text]  - 텍스트 폴백
 */
async function sendMail({ to, subject, html, text }) {
  const t = getTransporter();
  const from = process.env.MAIL_FROM || process.env.MAIL_USER;
  const result = await t.sendMail({ from, to, subject, html, text });
  return result;
}

/**
 * 배송 파트너 알림 이메일
 */
async function sendDeliveryNotification({ to, businessName, orderId, customerName, items, address }) {
  const itemList = items
    .map((i) => `<li>${i.name} × ${i.quantity} — ${i.price.toLocaleString()}원</li>`)
    .join('');

  const html = `
    <div style="font-family:sans-serif;max-width:600px;margin:auto">
      <h2>📦 새 주문 배송 요청</h2>
      <p><strong>사업장:</strong> ${businessName}</p>
      <p><strong>주문번호:</strong> ${orderId}</p>
      <p><strong>고객명:</strong> ${customerName}</p>
      <p><strong>배송지:</strong> ${address}</p>
      <h3>주문 상품</h3>
      <ul>${itemList}</ul>
      <hr/>
      <p style="color:#888;font-size:12px">이 메일은 자동 발송되었습니다.</p>
    </div>
  `;

  return sendMail({
    to,
    subject: `[${businessName}] 새 주문 배송 요청 — ${orderId}`,
    html,
    text: `새 주문 배송 요청\n주문번호: ${orderId}\n고객: ${customerName}\n배송지: ${address}`,
  });
}

module.exports = { sendMail, sendDeliveryNotification };
