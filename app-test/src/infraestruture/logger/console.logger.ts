import type { Logger, LogLevel } from './logger.interface.js';

/**
 * Priority values for log levels, used to filter logs by minimum level.
 * Higher numbers indicate higher severity.
 *
 * @internal
 */
const LEVEL_PRIORITY: Record<LogLevel, number> = {
  trace: 1,
  debug: 2,
  info: 3,
  warn: 4,
  error: 5,
  fatal: 6,
};

/**
 * ANSI color codes for each log level to improve console readability.
 *
 * @internal
 */
const LEVEL_COLOR: Record<LogLevel, string> = {
  trace: '\x1b[90m', // cinza
  debug: '\x1b[36m', // ciano
  info: '\x1b[32m', // verde
  warn: '\x1b[33m', // amarelo
  error: '\x1b[31m', // vermelho
  fatal: '\x1b[35m', // magenta
};

/**
 * ANSI reset code to clear color formatting.
 *
 * @internal
 */
const RESET = '\x1b[0m';

/**
 * Simple console-based logger implementation for development environments.
 *
 * @remarks
 * ConsoleLogger provides colorized, human-readable console output suitable for
 * local development and debugging. It includes:
 * - ANSI color codes for different log levels
 * - ISO 8601 timestamps
 * - Pretty-printed JSON metadata
 * - Log level filtering by minimum severity
 * - Child logger support for contextual logging
 *
 * For production environments, consider using {@link PinoAdapter} or {@link WinstonAdapter}
 * for better performance and structured JSON output.
 *
 * @example
 * Basic usage with default info level
 * ```typescript
 * const logger = new ConsoleLogger();
 *
 * logger.info('Application started', { port: 3000 });
 * // Output: 2024-03-16T10:30:00.123Z [INFO] Application started
 * // { "port": 3000 }
 *
 * logger.debug('Cache initialized');  // Not shown (below info level)
 * ```
 *
 * @example
 * Creating a debug-level logger for development
 * ```typescript
 * const logger = new ConsoleLogger('debug', { service: 'api-gateway' });
 *
 * logger.debug('Request received', { method: 'POST', path: '/users' });
 * logger.info('User created', { userId: '123' });
 * logger.error('Database error', { error: err.message });
 * ```
 *
 * @example
 * Using child loggers for request context
 * ```typescript
 * const baseLogger = new ConsoleLogger('info');
 * const requestLogger = baseLogger.child({ requestId: 'req-abc-123' });
 *
 * requestLogger.info('Processing request');
 * // Output includes: { "requestId": "req-abc-123" }
 *
 * requestLogger.warn('Slow query detected', { duration: 1500 });
 * // Output includes: { "requestId": "req-abc-123", "duration": 1500 }
 * ```
 *
 * @public
 */
export class ConsoleLogger implements Logger {
  /** The minimum log level to output. Logs below this level are suppressed. */
  private readonly minimumLevel: LogLevel;

  /** Context fields automatically included in all log entries from this logger. */
  private readonly context: Record<string, unknown>;

  /**
   * Creates a new console logger instance.
   *
   * @param level - Minimum log level to output (default: 'info').
   *   Logs with lower severity are suppressed.
   * @param context - Fixed context fields included in all log entries from this logger.
   *   Useful for adding service name, version, or other constant metadata.
   *
   * @example
   * ```typescript
   * const logger = new ConsoleLogger('debug', {
   *   service: 'payment-service',
   *   version: '1.2.0'
   * });
   * ```
   */
  constructor(level: LogLevel = 'info', context: Record<string, unknown> = {}) {
    this.minimumLevel = level;
    this.context = context;
  }

  /** {@inheritDoc Logger.trace} */
  trace(message: string, ...meta: unknown[]): Logger {
    return this.tryLog('trace', message, meta);
  }

  /** {@inheritDoc Logger.debug} */
  debug(message: string, ...meta: unknown[]): Logger {
    return this.tryLog('debug', message, meta);
  }

  /** {@inheritDoc Logger.info} */
  info(message: string, ...meta: unknown[]): Logger {
    return this.tryLog('info', message, meta);
  }

  /** {@inheritDoc Logger.warn} */
  warn(message: string, ...meta: unknown[]): Logger {
    return this.tryLog('warn', message, meta);
  }

  /** {@inheritDoc Logger.error} */
  error(message: string, ...meta: unknown[]): Logger {
    return this.tryLog('error', message, meta);
  }

  /** {@inheritDoc Logger.fatal} */
  fatal(message: string, ...meta: unknown[]): Logger {
    return this.tryLog('fatal', message, meta);
  }

  /** {@inheritDoc Logger.child} */
  child(context: Record<string, unknown>): Logger {
    return new ConsoleLogger(this.minimumLevel, { ...this.context, ...context });
  }

  /** {@inheritDoc Logger.log} */
  log(level: LogLevel, message: string, ...meta: unknown[]): Logger {
    const timestamp = new Date().toISOString();
    const merged = this.mergeAndFilterMeta(meta);
    const metaStr = this.formatMeta(merged);
    const color = LEVEL_COLOR[level];
    const output = console[level === 'fatal' ? 'error' : level] ?? console.log;

    output(`${timestamp} ${color}[${level.toUpperCase()}]${RESET} ${message}${metaStr}`);

    return this;
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  /**
   * Attempts to log a message at the specified level, checking against minimum level first.
   *
   * @param level - The log level
   * @param message - The log message
   * @param meta - Metadata to attach
   * @returns The logger instance for chaining
   *
   * @internal
   */
  private tryLog(level: LogLevel, message: string, meta: unknown[]): Logger {
    if (!this.shouldLog(level)) return this;
    return this.log(level, message, ...meta);
  }

  /**
   * Determines if a log at the given level should be output based on the minimum level.
   *
   * @param level - The log level to check
   * @returns `true` if the level meets or exceeds the minimum level
   *
   * @internal
   */
  private shouldLog(level: LogLevel): boolean {
    return LEVEL_PRIORITY[level] >= LEVEL_PRIORITY[this.minimumLevel];
  }

  /**
   * Merges context and metadata objects, filtering out empty or invalid values.
   *
   * @remarks
   * - Only object metadata is merged; primitives and arrays are ignored
   * - Empty strings, empty arrays, empty objects, null, and undefined are filtered out
   * - Context fields are included first, then metadata objects are merged
   *
   * @param meta - Array of metadata values from the log call
   * @returns Merged and filtered metadata object
   *
   * @internal
   */
  private mergeAndFilterMeta(meta: unknown[]): Record<string, unknown> {
    const metaObjects = meta.filter(
      (m): m is Record<string, unknown> => typeof m === 'object' && m !== null && !Array.isArray(m),
    );

    // Object.assign mescla múltiplos objects without transformar índices in keys
    const merged: Record<string, unknown> = Object.assign({}, this.context, ...metaObjects);

    const filtered: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(merged)) {
      if (this.hasValidValue(value)) {
        filtered[key] = value;
      }
    }

    return filtered;
  }

  /**
   * Checks if a value is valid for inclusion in log metadata.
   *
   * @remarks
   * Invalid values include:
   * - `null` or `undefined`
   * - Empty strings (after trimming)
   * - Empty arrays
   * - Empty objects
   *
   * @param value - The value to check
   * @returns `true` if the value should be included in log output
   *
   * @internal
   */
  private hasValidValue(value: any): boolean {
    if (value === undefined || value === null) return false;
    if (typeof value === 'string' && value.trim() === '') return false;
    if (Array.isArray(value) && value.length === 0) return false;
    if (typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0)
      return false;
    return true;
  }

  /**
   * Formats metadata object as pretty-printed JSON for console output.
   *
   * @param meta - The metadata object to format
   * @returns Formatted JSON string with newline prefix, or empty string if no metadata
   *
   * @internal
   */
  private formatMeta(meta: any): string {
    if (Object.keys(meta).length === 0) return '';
    return `\n${JSON.stringify(meta, null, 2)}`;
  }
}
