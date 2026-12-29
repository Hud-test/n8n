import { useEffect } from 'react';
import { money, type Stats, useApi } from '../api';
import { RevenueChart } from '../RevenueChart';

export function Dashboard() {
  const { data, error, reload } = useApi<Stats>('/stats');
  useEffect(() => {
    // A hidden tab does not poll, so that it does not keep the server awake.
    const timer = setInterval(() => { if (!document.hidden) reload(); }, 10_000);
    return () => clearInterval(timer);
  }, [reload]);
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading…</p>;
  const most = Math.max(1, ...data.topProducts.map((p) => p.sold));
  return (
    <>
      <h1>Dashboard</h1>
      <div className="grid">
        <div className="card"><p className="muted">Orders</p><strong className="big">{data.orders}</strong></div>
        <div className="card"><p className="muted">Revenue</p><strong className="big">{money(data.revenue_cents)}</strong></div>
        {data.byStatus.map((s) => (
          <div className="card" key={s.status}><p className="muted status">{s.status}</p><strong className="big">{s.count}</strong></div>
        ))}
      </div>
      <RevenueChart />
      <h2>Best sellers</h2>
      {data.topProducts.length === 0 && <p>Nothing sold yet.</p>}
      {data.topProducts.map((p) => (
        <div className="bar" key={p.id}>
          <span>{p.emoji} {p.name}</span>
          <div><div style={{ width: `${(p.sold / most) * 100}%` }} /></div>
          <strong>{p.sold}</strong>
        </div>
      ))}
    </>
  );
}
