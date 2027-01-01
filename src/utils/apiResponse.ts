import { Response } from 'express';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  nextPage: number | null;
  prevPage: number | null;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  options?: { statusCode?: number; message?: string; meta?: PaginationMeta | Record<string, unknown> }
): Response {
  const statusCode = options?.statusCode ?? 200;
  return res.status(statusCode).json({
    success: true,
    ...(options?.message ? { message: options.message } : {}),
    data,
    ...(options?.meta ? { meta: options.meta } : {})
  });
}
