import type { Express } from 'express';

/** Percentiles use only the newest requests of each route, so that memory use stays small. */
const MAX_SAMPLES = 500;

interface RouteMetrics { requests: number; clientErrors: number; serverErrors: number; samples: number[] }

export function percentile(sorted: number[], fraction: number) {
  return sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)] ?? 0;
}

/** Measures each request. Call this before the other routes are added. */
export function addMetrics(app: Express) {
  const routes = new Map<string, RouteMetrics>();

  app.use((req, res, next) => {
    const start = performance.now();
    res.on('finish', () => {
      // The route pattern, such as /api/products/:id, keeps the number of entries small.
      const name = req.route ? `${req.method} ${req.route.path}` : 'other';
      const entry = routes.get(name) ?? { requests: 0, clientErrors: 0, serverErrors: 0, samples: [] };
      routes.set(name, entry);
      entry.samples[entry.requests % MAX_SAMPLES] = performance.now() - start;
      entry.requests++;
      if (res.statusCode >= 500) entry.serverErrors++;
      else if (res.statusCode >= 400) entry.clientErrors++;
    });
    next();
  });

  app.get('/api/metrics', (_req, res) => {
    const rows = [...routes].map(([route, { samples, ...counts }]) => {
      const sorted = samples.toSorted((a, b) => a - b);
      const round = (ms: number) => Math.round(ms * 10) / 10;
      return { route, ...counts, p50Ms: round(percentile(sorted, 0.5)), p95Ms: round(percentile(sorted, 0.95)) };
    });
    res.json({
      uptimeSeconds: Math.round(process.uptime()),
      memoryMb: Math.round(process.memoryUsage.rss() / 1024 / 1024),
      routes: rows.sort((a, b) => b.requests - a.requests),
    });
  });
}
