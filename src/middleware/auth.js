'use strict';

/**
 * API Secret 인증 미들웨어
 * 요청 헤더: x-api-secret: <API_SECRET>
 */
function requireApiSecret(req, res, next) {
  const secret = process.env.API_SECRET;

  // 환경변수 미설정 시 개발 모드로 허용 (경고)
  if (!secret) {
    console.warn('[Auth] API_SECRET 미설정 — 인증 없이 허용 중 (개발 모드)');
    return next();
  }

  const provided = req.headers['x-api-secret'];
  if (!provided || provided !== secret) {
    return res.status(401).json({ ok: false, error: '인증 실패: x-api-secret 헤더가 올바르지 않습니다.' });
  }

  next();
}

module.exports = { requireApiSecret };
