import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Bad request.',
  401: 'Authentication required.',
  403: 'Access denied.',
  404: 'Resource not found.',
  409: 'Conflict.',
  429: 'Too many requests.',
  500: 'Internal server error.',
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = DEFAULT_MESSAGES[500];
    let errors: string[] = ['Something went wrong. Please try again later.'];

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      message = DEFAULT_MESSAGES[statusCode] ?? exception.message;
      errors = [exception.message];

      if (typeof body === 'object' && body !== null) {
        const payload = body as Record<string, unknown>;
        if (Array.isArray(payload.errors)) {
          errors = payload.errors as string[];
          if (typeof payload.message === 'string') message = payload.message;
        } else if (Array.isArray(payload.message)) {
          errors = payload.message as string[];
        } else if (typeof payload.message === 'string') {
          errors = [payload.message];
        }
      }

      if (statusCode === 401 && errors[0] === 'Unauthorized') {
        errors = ['The access token is missing, invalid or expired.'];
      }
      if (statusCode === 403 && errors[0] === 'Forbidden resource') {
        errors = ['Your role is not allowed to perform this action.'];
      }
    } else if (exception instanceof QueryFailedError) {
      const driverError = (exception as QueryFailedError & { driverError?: { code?: string } }).driverError;
      if (driverError?.code === 'ER_DUP_ENTRY') {
        statusCode = HttpStatus.CONFLICT;
        message = 'Duplicate value.';
        errors = ['A record with the same unique value already exists.'];
      } else {
        this.logger.error(exception.message);
        errors = ['The database could not process the request.'];
      }
    } else {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }

    response.status(statusCode).json({
      success: false,
      statusCode,
      message,
      errors,
      timestamp: new Date().toISOString(),
    });
  }
}
