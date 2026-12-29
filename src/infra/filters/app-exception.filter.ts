import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';

interface HttpRequest {
  method?: string;
  url?: string;
  routeOptions?: {
    url?: string;
  };
  route?: {
    path?: string;
  };
}

interface HttpResponse {
  status(code: number): {
    send(body: unknown): unknown;
  };
}

interface ErrorDetails {
  name?: string;
  code?: string;
  errno?: number;
  syscall?: string;
}

@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AppExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();

    const response = ctx.getResponse<HttpResponse>();
    const request = ctx.getRequest<HttpRequest>();

    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const method = request.method ?? 'UNKNOWN';
    const path = this.getSafePath(request);

    if (exception instanceof HttpException) {
      this.handleHttpException(exception, response, statusCode, method, path);

      return;
    }

    this.handleUnhandledException(exception, response, method, path);
  }

  private handleHttpException(
    exception: HttpException,
    response: HttpResponse,
    statusCode: number,
    method: string,
    path: string,
  ): void {
    const logContext = {
      type: 'HttpException',
      statusCode,
      method,
      path,
      timestamp: new Date().toISOString(),
    };

    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        JSON.stringify({
          ...logContext,
          error: this.extractSafeErrorDetails(exception),
        }),
      );

      response.status(statusCode).send({
        statusCode,
        message: 'Internal server error.',
      });

      return;
    }

    if (statusCode >= HttpStatus.BAD_REQUEST) {
      this.logger.warn(JSON.stringify(logContext));
    }

    response.status(statusCode).send({
      statusCode,
      error: exception.getResponse(),
    });
  }

  private handleUnhandledException(
    exception: unknown,
    response: HttpResponse,
    method: string,
    path: string,
  ): void {
    this.logger.error(
      JSON.stringify({
        type: 'UnhandledException',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        method,
        path,
        error: this.extractSafeErrorDetails(exception),
        timestamp: new Date().toISOString(),
      }),
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).send({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error.',
    });
  }

  private extractSafeErrorDetails(exception: unknown): ErrorDetails[] {
    const errors: ErrorDetails[] = [];

    let current: unknown = exception;

    const visited = new Set<object>();

    for (let depth = 0; depth < 5; depth++) {
      if (
        current === null ||
        typeof current !== 'object' ||
        visited.has(current)
      ) {
        break;
      }

      visited.add(current);

      const error = current as Record<string, unknown>;

      const details: ErrorDetails = {};

      if (typeof error.name === 'string') {
        details.name = error.name;
      }

      if (typeof error.code === 'string') {
        details.code = error.code;
      }

      if (typeof error.errno === 'number') {
        details.errno = error.errno;
      }

      if (typeof error.syscall === 'string') {
        details.syscall = error.syscall;
      }

      errors.push(details);

      current = error.cause;
    }

    return errors;
  }

  private getSafePath(request: HttpRequest): string {
    const routePath = request.routeOptions?.url ?? request.route?.path;

    if (routePath) {
      return routePath;
    }

    const rawPath = request.url ?? '/';

    return rawPath.split('?')[0];
  }
}
