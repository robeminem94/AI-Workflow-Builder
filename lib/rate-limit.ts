const WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS_PER_CLIENT = 10;
const MAX_REQUESTS_TOTAL = 60;

let total = { count: 0, resetAt: 0 };
const clientCounts = new Map<string, { count: number; resetAt: number }>();

/**
 * Counts per server process: every instance and every restart starts at zero.
 * The total cap limits the cost when a client keeps changing its address.
 */
export function checkRateLimit(key: string) {
  const now = Date.now();

  for (const [clientKey, client] of clientCounts) {
    if (client.resetAt <= now) clientCounts.delete(clientKey);
  }

  if (total.resetAt <= now) {
    total = { count: 0, resetAt: now + WINDOW_MS };
  }

  const client = clientCounts.get(key) ?? { count: 0, resetAt: now + WINDOW_MS };

  if (total.count >= MAX_REQUESTS_TOTAL || client.count >= MAX_REQUESTS_PER_CLIENT) {
    return false;
  }

  total.count += 1;
  client.count += 1;
  clientCounts.set(key, client);
  return true;
}

export function getRateLimitKey(request: Request) {
  // Proxies append the address they saw, so only the last entry was not written by the client itself.
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return forwardedFor || request.headers.get("x-real-ip") || "local-development";
}
