import { useApi } from './api';

interface Metrics {
  uptimeSeconds: number;
  memoryMb: number;
  routes: { route: string; requests: number; clientErrors: number; serverErrors: number; p50Ms: number; p95Ms: number }[];
}

function duration(seconds: number) {
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export function ServerMetrics() {
  const { data, error, reload } = useApi<Metrics>('/metrics');
  return (
    <section>
      <div className="row between"><h2>Server metrics</h2><button onClick={reload}>Refresh metrics</button></div>
      {error && <p className="error">{error}</p>}
      {data && (
        <>
          <p className="muted">Running for {duration(data.uptimeSeconds)}, {data.memoryMb} MB of memory. Counts start again when the server restarts.</p>
          <div className="scroll"><table>
            <thead><tr><th>Route</th><th className="num">Requests</th><th className="num">4xx</th><th className="num">5xx</th><th className="num">p50 ms</th><th className="num">p95 ms</th></tr></thead>
            <tbody>
              {data.routes.map((r) => (
                <tr key={r.route}>
                  <td><code>{r.route}</code></td>
                  <td className="num">{r.requests}</td>
                  <td className="num">{r.clientErrors}</td>
                  <td className="num">{r.serverErrors}</td>
                  <td className="num">{r.p50Ms}</td>
                  <td className="num">{r.p95Ms}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </>
      )}
    </section>
  );
}
