export type AppErrorCode =
  'unauthorized' | 'not_found' | 'conflict' | 'validation'

export class AppError extends Error {
  readonly code: AppErrorCode
  readonly status: number

  constructor(code: AppErrorCode, message: string) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.status =
      code === 'unauthorized'
        ? 401
        : code === 'not_found'
          ? 404
          : code === 'conflict'
            ? 409
            : 400
  }
}

export function notFound(message = 'Resource not found'): never {
  throw new AppError('not_found', message)
}

export function conflict(message: string): never {
  throw new AppError('conflict', message)
}
