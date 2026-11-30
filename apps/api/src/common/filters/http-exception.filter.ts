import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'Internal Server Error';
    let message: string | string[] = 'Unexpected error';
    let details: unknown;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null) {
        const obj = body as Record<string, unknown>;
        message = (obj.message as string | string[]) ?? exception.message;
        details = obj.details;
        error = (obj.error as string) ?? HttpStatus[status] ?? 'Error';
      }
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    const statusText =
      typeof error === 'string' && error !== 'Error'
        ? error
        : HttpStatus[status]?.replace(/_/g, ' ') ?? 'Error';

    response.status(status).json({
      statusCode: status,
      error: statusText
        .split(' ')
        .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
        .join(' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .replace(/Http /i, '') || statusText,
      message: Array.isArray(message) ? message.join('; ') : message,
      ...(details !== undefined ? { details } : {}),
    });
  }
}
