'use strict';

const axios = require('axios');

const TOSS_API_BASE = 'https://api.tosspayments.com/v1';

/**
 * Toss Payments 기본 인증 헤더 생성
 * secretKey + ':' 를 Base64 인코딩
 */
function getTossAuthHeader() {
  const secretKey = process.env.TOSS_SECRET_KEY;
  if (!secretKey) throw new Error('TOSS_SECRET_KEY 환경변수가 설정되지 않았습니다.');
  const encoded = Buffer.from(`${secretKey}:`).toString('base64');
  return `Basic ${encoded}`;
}

/**
 * 결제 승인 요청
 * @param {string} paymentKey - 토스에서 발급한 paymentKey
 * @param {string} orderId    - 우리 서버의 orderId
 * @param {number} amount     - 결제 금액 (원)
 */
async function confirmPayment(paymentKey, orderId, amount) {
  const response = await axios.post(
    `${TOSS_API_BASE}/payments/confirm`,
    { paymentKey, orderId, amount },
    {
      headers: {
        Authorization: getTossAuthHeader(),
        'Content-Type': 'application/json',
      },
    }
  );
  return response.data;
}

/**
 * 결제 취소 요청
 * @param {string} paymentKey     - 토스에서 발급한 paymentKey
 * @param {string} cancelReason   - 취소 사유
 * @param {number} [cancelAmount] - 부분 취소 금액 (없으면 전체 취소)
 */
async function cancelPayment(paymentKey, cancelReason, cancelAmount) {
  const body = { cancelReason };
  if (cancelAmount !== undefined) body.cancelAmount = cancelAmount;

  const response = await axios.post(
    `${TOSS_API_BASE}/payments/${paymentKey}/cancel`,
    body,
    {
      headers: {
        Authorization: getTossAuthHeader(),
        'Content-Type': 'application/json',
      },
    }
  );
  return response.data;
}

/**
 * 결제 단건 조회
 * @param {string} paymentKey
 */
async function getPayment(paymentKey) {
  const response = await axios.get(
    `${TOSS_API_BASE}/payments/${paymentKey}`,
    {
      headers: { Authorization: getTossAuthHeader() },
    }
  );
  return response.data;
}

module.exports = { confirmPayment, cancelPayment, getPayment };
