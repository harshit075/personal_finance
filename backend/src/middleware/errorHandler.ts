import type { ErrorRequestHandler } from 'express';
import { logger } from '../logger.js';

export function errorHandler(opts: { exposeErrors: boolean }): ErrorRequestHandler {
  return (err, _req, res, _next) => {
    const status = typeof err?.status === 'number' ? err.status : 500;
    const message = status >= 500 ? 'Internal server error' : String(err?.message ?? 'Bad request');

    if (status >= 500) logger.error({ err }, 'request error');

    res.status(status).json(
      opts.exposeErrors
        ? { message, details: err?.details ?? undefined }
        : { message }
    );
  };
}

