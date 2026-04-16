'use strict';

function errorHandler(err, req, res, _next) {
  const status = err.status || err.response?.status || 500;
  const message = err.response?.data?.message || err.message || '서버 오류가 발생했습니다.';

  console.error(`[Error] ${req.method} ${req.path} →`, message);

  res.status(status).json({ ok: false, error: message });
}

module.exports = { errorHandler };
