import { useState } from 'react';
import { api } from '../api';
import { ServerMetrics } from '../ServerMetrics';

export function Lab() {
  const [log, setLog] = useState<string[]>([]);
  const [crash, setCrash] = useState(false);
  if (crash) throw new Error('Demo frontend crash');

  async function run(path: string) {
    const start = performance.now();
    const result = await api(path).then(() => 'OK', (e: Error) => e.message);
    const line = `${path}: ${result} (${Math.round(performance.now() - start)} ms)`;
    setLog((lines) => [line, ...lines].slice(0, 20));
  }
  return (
    <>
      <h1>Lab</h1>
      <p>These buttons cause problems on purpose, so that you can check what your tools report.</p>
      <div className="row">
        <button onClick={() => run('/health')}>Healthy request</button>
        <button onClick={() => run('/lab/slow?ms=2000')}>Slow request (2 s)</button>
        <button onClick={() => run('/lab/error')}>Server error (500)</button>
        <button onClick={() => run('/products/999')}>Not found (404)</button>
        <button className="danger" onClick={() => setCrash(true)}>Crash the page</button>
      </div>
      <p className="muted">After a crash, select “Try again” to recover.</p>
      <pre aria-live="polite">{log.join('\n') || 'Results show here.'}</pre>
      <ServerMetrics />
    </>
  );
}
