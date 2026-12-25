// A fixed window of requests per client, in memory only.
import { createHash, randomBytes } from 'node:crypto';

export function rateLimiter(perMinute: number, now: () => number = Date.now) {
  const salt = randomBytes(16);
  const windows = new Map<string, { count: number; ends: number }>();
  const sweep = () => {
    for (const [key, window] of windows) if (window.ends <= now()) windows.delete(key);
  };
  setInterval(sweep, 60_000).unref();

  /** Seconds to wait, or 0 when the request is allowed. */
  return (address: string): number => {
    const key = createHash('sha256').update(salt).update(address).digest('base64');
    let window = windows.get(key);
    if (!window || window.ends <= now()) {
      window = { count: 0, ends: now() + 60_000 };
      windows.set(key, window);
    }
    window.count += 1;
    return window.count > perMinute ? Math.max(1, Math.ceil((window.ends - now()) / 1000)) : 0;
  };
}
