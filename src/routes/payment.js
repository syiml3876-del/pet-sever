'use strict';

const { Router } = require('express');
const { requireApiSecret } = require('../middleware/auth');
const toss = require('../services/toss');

const router = Router();

/**
 * POST /api/payment/confirm
 * 토스페이먼츠 결제 승인
 *
 * Body:
 * {
 *   paymentKey: string,  // 토스에서 발급한 결제 키
 *   orderId: string,     // 우리 앱의 주문 ID
 *   amount: number,      // 결제 금액 (원)
 * }
 */
router.post('/confirm', requireApiSecret, async (req, res, next) => {
  try {
    const { paymentKey, orderId, amount } = req.body;

    if (!paymentKey || !orderId || !amount) {
      return res.status(400).json({
        ok: false,
        error: 'paymentKey, orderId, amount 필드는 필수입니다.',
      });
    }

    if (typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ ok: false, error: 'amount는 양의 정수여야 합니다.' });
    }

    const result = await toss.confirmPayment(paymentKey, orderId, amount);

    console.log(`[Payment] 승인 완료 — orderId: ${orderId}, amount: ${amount}`);

    res.json({ ok: true, payment: result });
  } catch (err) {
    // 토스 API 에러 메시지를 그대로 전달
    const tossError = err.response?.data;
    if (tossError) {
      console.error('[Payment] 토스 결제 승인 실패:', tossError);
      return res.status(err.response.status || 400).json({
        ok: false,
        error: tossError.message || '결제 승인에 실패했습니다.',
        code: tossError.code,
      });
    }
    next(err);
  }
});

/**
 * POST /api/payment/cancel
 * 결제 취소 (전체 or 부분)
 *
 * Body:
 * {
 *   paymentKey: string,
 *   cancelReason: string,
 *   cancelAmount?: number,  // 없으면 전체 취소
 * }
 */
router.post('/cancel', requireApiSecret, async (req, res, next) => {
  try {
    const { paymentKey, cancelReason, cancelAmount } = req.body;

    if (!paymentKey || !cancelReason) {
      return res.status(400).json({
        ok: false,
        error: 'paymentKey, cancelReason 필드는 필수입니다.',
      });
    }

    const result = await toss.cancelPayment(paymentKey, cancelReason, cancelAmount);

    console.log(`[Payment] 취소 완료 — paymentKey: ${paymentKey}`);

    res.json({ ok: true, payment: result });
  } catch (err) {
    const tossError = err.response?.data;
    if (tossError) {
      return res.status(err.response.status || 400).json({
        ok: false,
        error: tossError.message || '결제 취소에 실패했습니다.',
        code: tossError.code,
      });
    }
    next(err);
  }
});

/**
 * GET /api/payment/:paymentKey
 * 결제 단건 조회
 */
router.get('/:paymentKey', requireApiSecret, async (req, res, next) => {
  try {
    const { paymentKey } = req.params;
    const result = await toss.getPayment(paymentKey);
    res.json({ ok: true, payment: result });
  } catch (err) {
    const tossError = err.response?.data;
    if (tossError) {
      return res.status(err.response.status || 400).json({
        ok: false,
        error: tossError.message || '결제 조회에 실패했습니다.',
      });
    }
    next(err);
  }
});

/**
 * GET /api/payment/callback/success
 * Toss가 결제 성공 후 리다이렉트하는 콜백 URL
 * Query: paymentKey, orderId, amount
 * WebView에서 URL 감지 후 앱이 처리 → 이 HTML은 백업용
 */
router.get('/callback/success', async (req, res) => {
  const { paymentKey = '', orderId = '', amount = '0' } = req.query;

  console.log(`[Payment] 성공 콜백 — orderId: ${orderId}, amount: ${amount}`);

  // WebView가 URL을 가로채지 못할 경우를 위한 HTML 응답
  res.send(`<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>결제 완료</title>
  <style>
    body{margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;
      background:#f7f3eb;font-family:-apple-system,sans-serif;text-align:center;padding:24px;box-sizing:border-box}
    .icon{font-size:64px;margin-bottom:16px}
    h1{color:#173223;font-size:22px;margin:0 0 8px}
    p{color:#6a766e;font-size:14px;line-height:1.6;margin:0}
  </style>
</head>
<body>
  <div class="icon">✅</div>
  <h1>결제가 완료되었습니다</h1>
  <p>앱으로 돌아가 확인해 주세요.<br/>주문번호: ${orderId}</p>
</body>
</html>`);
});

/**
 * GET /api/payment/callback/fail
 * Toss가 결제 실패/취소 후 리다이렉트하는 콜백 URL
 * Query: code, message, orderId
 */
router.get('/callback/fail', (req, res) => {
  const { message = '결제에 실패했습니다.', code = '', orderId = '' } = req.query;

  console.warn(`[Payment] 실패 콜백 — orderId: ${orderId}, code: ${code}, message: ${message}`);

  res.send(`<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>결제 실패</title>
  <style>
    body{margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;
      background:#f7f3eb;font-family:-apple-system,sans-serif;text-align:center;padding:24px;box-sizing:border-box}
    .icon{font-size:64px;margin-bottom:16px}
    h1{color:#c62828;font-size:22px;margin:0 0 8px}
    p{color:#6a766e;font-size:14px;line-height:1.6;margin:0}
  </style>
</head>
<body>
  <div class="icon">❌</div>
  <h1>결제에 실패했습니다</h1>
  <p>${decodeURIComponent(String(message))}<br/>앱으로 돌아가 다시 시도해 주세요.</p>
</body>
</html>`);
});

module.exports = router;
