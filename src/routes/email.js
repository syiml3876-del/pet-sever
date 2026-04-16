'use strict';

const { Router } = require('express');
const { requireApiSecret } = require('../middleware/auth');
const { sendMail, sendDeliveryNotification } = require('../services/mailer');

const router = Router();

/**
 * POST /api/email/send
 * 일반 이메일 발송
 *
 * Body:
 * {
 *   to: string,
 *   subject: string,
 *   html: string,
 *   text?: string,
 * }
 */
router.post('/send', requireApiSecret, async (req, res, next) => {
  try {
    const { to, subject, html, text } = req.body;

    if (!to || !subject || !html) {
      return res.status(400).json({ ok: false, error: 'to, subject, html 필드는 필수입니다.' });
    }

    const result = await sendMail({ to, subject, html, text });
    res.json({ ok: true, messageId: result.messageId });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/email/delivery
 * 파트너 배송 알림 이메일
 *
 * Body:
 * {
 *   to: string,            // 파트너 이메일
 *   businessName: string,  // 사업장 이름
 *   orderId: string,
 *   customerName: string,
 *   items: Array<{ name, quantity, price }>,
 *   address: string,
 * }
 */
router.post('/delivery', requireApiSecret, async (req, res, next) => {
  try {
    const { to, businessName, orderId, customerName, items, address } = req.body;

    if (!to || !businessName || !orderId || !customerName || !items || !address) {
      return res.status(400).json({ ok: false, error: '모든 필드를 입력해 주세요.' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ ok: false, error: 'items는 비어있지 않은 배열이어야 합니다.' });
    }

    const result = await sendDeliveryNotification({
      to, businessName, orderId, customerName, items, address,
    });

    console.log(`[Email] 배송 알림 발송 완료 → ${to}, orderId: ${orderId}`);

    res.json({ ok: true, messageId: result.messageId });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
