/**
 * Union type representing all available log severity levels.
 *
 * @remarks
 * Log levels in order of increasing severity:
 * - `trace` - Most verbose, detailed diagnostic information
 * - `debug` - Diagnostic information for development and troubleshooting
 * - `info` - General informational messages about application flow
 * - `warn` - Warning messages for potentially harmful situations
 * - `error` - Error messages for error events that might still allow the app to continue
 * - `fatal` - Severe error events that will likely lead to application termination
 *
 * @example
 * ```typescript
 * const level: LogLevel = 'info';
 * logger.log(level, 'Application started');
 * ```
 *
 * @public
 */
export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';

/**
 * Core logging interface providing structured logging with multiple severity levels.
 *
 * @remarks
 * The Logger interface defines a fluent API for structured logging across the QP-Boot framework.
 * All methods return `this` to enable method chaining. Metadata objects are merged and attached
 * to log entries for structured observability.
 *
 * Implementations include:
 * - {@link ConsoleLogger} - Simple console output for development
 * - {@link PinoAdapter} - High-performance JSON logging via Pino
 * - {@link WinstonAdapter} - Enterprise logging via Winston
 * - {@link FastifyLoggerAdapter} - Fastify-compatible logger adapter
 *
 * @example
 * Basic logging with metadata
 * ```typescript
 * const logger = new ConsoleLogger('info');
 *
 * logger
 *   .info('User logged in', { userId: '123', email: 'user@example.com' })
 *   .debug('Session created', { sessionId: 'abc-456' });
 * ```
 *
 * @example
 * Creating child loggers with context
 * ```typescript
 * const requestLogger = logger.child({ requestId: 'req-789', path: '/api/users' });
 *
 * requestLogger.info('Processing request');  // Includes requestId and path
 * requestLogger.error('Validation failed', { field: 'email' });
 * ```
 *
 * @example
 * Dynamic log level usage
 * ```typescript
 * const level: LogLevel = isProduction ? 'warn' : 'debug';
 * logger.log(level, 'Environment initialized', { env: process.env.NODE_ENV });
 * ```
 *
 * @public
 */
export interface Logger {
  /**
   * Logs a trace-level message with optional metadata.
   *
   * @remarks
   * Trace level is the most verbose logging level, typically used for detailed
   * diagnostic information during development or troubleshooting.
   *
   * @param message - The log message
   * @param meta - Optional metadata objects to attach to the log entry
   * @returns The logger instance for method chaining
   *
   * @example
   * ```typescript
   * logger.trace('Function entered', { function: 'processOrder', args: { orderId: 123 } });
   * ```
   */
  trace(message: string, ...meta: unknown[]): Logger;

  /**
   * Logs a debug-level message with optional metadata.
   *
   * @remarks
   * Debug level is used for diagnostic information useful during development
   * and troubleshooting, typically disabled in production.
   *
   * @param message - The log message
   * @param meta - Optional metadata objects to attach to the log entry
   * @returns The logger instance for method chaining
   *
   * @example
   * ```typescript
   * logger.debug('Cache lookup', { key: 'user:123', hit: true, ttl: 3600 });
   * ```
   */
  debug(message: string, ...meta: unknown[]): Logger;

  /**
   * Logs an info-level message with optional metadata.
   *
   * @remarks
   * Info level is the standard logging level for general application flow
   * and significant events. This is typically the minimum level in production.
   *
   * @param message - The log message
   * @param meta - Optional metadata objects to attach to the log entry
   * @returns The logger instance for method chaining
   *
   * @example
   * ```typescript
   * logger.info('Server started', { port: 3000, env: 'production' });
   * ```
   */
  info(message: string, ...meta: unknown[]): Logger;

  /**
   * Logs a warning-level message with optional metadata.
   *
   * @remarks
   * Warning level indicates potentially harmful situations that should be
   * investigated but do not prevent the application from functioning.
   *
   * @param message - The log message
   * @param meta - Optional metadata objects to attach to the log entry
   * @returns The logger instance for method chaining
   *
   * @example
   * ```typescript
   * logger.warn('Deprecated API used', { endpoint: '/v1/users', caller: 'mobile-app' });
   * ```
   */
  warn(message: string, ...meta: unknown[]): Logger;

  /**
   * Logs an error-level message with optional metadata.
   *
   * @remarks
   * Error level indicates error events that might still allow the application
   * to continue running. Always include error details for debugging.
   *
   * @param message - The log message
   * @param meta - Optional metadata objects (often including Error objects)
   * @returns The logger instance for method chaining
   *
   * @example
   * ```typescript
   * try {
   *   await processPayment(order);
   * } catch (error) {
   *   logger.error('Payment processing failed', { orderId: order.id, error });
   * }
   * ```
   */
  error(message: string, ...meta: unknown[]): Logger;

  /**
   * Logs a fatal-level message with optional metadata.
   *
   * @remarks
   * Fatal level indicates very severe error events that will likely lead to
   * application termination. This is the highest severity level.
   *
   * @param message - The log message
   * @param meta - Optional metadata objects to attach to the log entry
   * @returns The logger instance for method chaining
   *
   * @example
   * ```typescript
   * logger.fatal('Database connection lost', { host: 'db.example.com', attempts: 3 });
   * process.exit(1);
   * ```
   */
  fatal(message: string, ...meta: unknown[]): Logger;

  /**
   * Logs a message at a dynamically specified level.
   *
   * @remarks
   * Use this method when the log level needs to be determined at runtime.
   * For known levels, prefer using the specific level methods (info, error, etc.)
   * for better type safety and readability.
   *
   * @param level - The log level to use
   * @param message - The log message
   * @param meta - Optional metadata objects to attach to the log entry
   * @returns The logger instance for method chaining
   *
   * @example
   * ```typescript
   * const level: LogLevel = config.getBoolean('verbose') ? 'debug' : 'info';
   * logger.log(level, 'Configuration loaded', { source: 'environment' });
   * ```
   */
  log(level: LogLevel, message: string, ...meta: unknown[]): Logger;

  /**
   * Creates a child logger with additional context fields.
   *
   * @remarks
   * Child loggers inherit the parent's configuration and automatically include
   * the provided context in all log entries. This is useful for adding request-scoped
   * context (like request IDs) or component-specific metadata.
   *
   * @param context - Key-value pairs to include in all logs from the child logger
   * @returns A new logger instance with the added context
   *
   * @example
   * ```typescript
   * // Create a request-scoped logger
   * const requestLogger = logger.child({
   *   requestId: 'req-abc-123',
   *   userId: 'user-456',
   *   endpoint: '/api/orders'
   * });
   *
   * requestLogger.info('Request started');  // Automatically includes all context fields
   * requestLogger.info('Order created', { orderId: '789' });  // Merges with context
   * ```
   */
  child(context: Record<string, unknown>): Logger;
}
