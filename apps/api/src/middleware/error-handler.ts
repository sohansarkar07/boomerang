import type { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
      requestId: req.requestId,
    });
    return;
  }

  // Log unexpected errors with stdout for visibility in Render
  process.stdout.write('\n========== UNEXPECTED ERROR ==========\n');
  process.stdout.write(`Request: ${req.method} ${req.path}\n`);
  process.stdout.write(`Request ID: ${req.requestId}\n`);
  process.stdout.write(`Error type: ${err instanceof Error ? err.constructor.name : typeof err}\n`);
  process.stdout.write(`Error message: ${err instanceof Error ? err.message : String(err)}\n`);
  if (err instanceof Error && err.stack) {
    process.stdout.write(`Stack trace:\n${err.stack}\n`);
  }
  process.stdout.write('=====================================\n\n');
  
  console.error('[error]', err);
  res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
    requestId: req.requestId,
  });
}
