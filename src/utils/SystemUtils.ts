/**
 * [PIXI] Logger
 * 
 * Provides centralized, level-based logging for the PIXI System.
 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  FATAL = 4
}

export class Logger {
  private static level: LogLevel = LogLevel.INFO;

  public static setLevel(level: LogLevel): void {
    this.level = level;
  }

  public static debug(tag: string, ...args: any[]): void {
    if (this.level <= LogLevel.DEBUG) console.log(`[DEBUG] [${tag}]`, ...args);
  }

  public static info(tag: string, ...args: any[]): void {
    if (this.level <= LogLevel.INFO) console.log(`[INFO] [${tag}]`, ...args);
  }

  public static warn(tag: string, ...args: any[]): void {
    if (this.level <= LogLevel.WARN) console.warn(`[WARN] [${tag}]`, ...args);
  }

  public static error(tag: string, ...args: any[]): void {
    if (this.level <= LogLevel.ERROR) console.error(`[ERROR] [${tag}]`, ...args);
  }
}

/**
 * [PIXI] Security Utils
 */
export class SecurityUtils {
  public static sanitize(text: string): string {
    return text.replace(/[<>\"\'\&]/g, (match) => {
      const map: Record<string, string> = {
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
        '&': '&amp;'
      };
      return map[match];
    });
  }

  public static generateId(prefix = ''): string {
    return `${prefix}${Math.random().toString(36).substring(2, 11)}`;
  }
}

/**
 * [PIXI] Async Helpers
 */
export class AsyncHelpers {
  public static async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  public static async retry<T>(
    fn: () => Promise<T>,
    retries = 3,
    delay = 1000
  ): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (retries <= 0) throw error;
      await this.sleep(delay);
      return this.retry(fn, retries - 1, delay * 2);
    }
  }

  public static async timeout<T>(
    promise: Promise<T>,
    ms: number,
    errorMsg = 'Operation timed out'
  ): Promise<T> {
    const timer = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(errorMsg)), ms)
    );
    return Promise.race([promise, timer]);
  }
}

