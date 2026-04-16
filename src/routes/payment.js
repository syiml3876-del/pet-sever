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

module.exports = router;
