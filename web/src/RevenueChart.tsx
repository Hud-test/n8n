import { money, useApi } from './api';

interface Day { date: string; orders: number; revenue_cents: number }

const label = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export function RevenueChart() {
  const { data, error } = useApi<Day[]>('/stats/daily?days=14');
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading…</p>;
  const most = Math.max(1, ...data.map((day) => day.revenue_cents));
  return (
    <section>
      <h2>Revenue in the last 14 days</h2>
      <p className="muted">Highest day: {money(Math.max(...data.map((day) => day.revenue_cents)))}. Days are in UTC.</p>
      <ol className="chart">
        {data.map((day) => {
          const text = `${label(day.date)}: ${money(day.revenue_cents)}, ${day.orders} ${day.orders === 1 ? 'order' : 'orders'}`;
          return (
            <li key={day.date} title={text} aria-label={text}>
              <div style={{ height: `${(day.revenue_cents / most) * 100}%` }} />
            </li>
          );
        })}
      </ol>
      <div className="row between muted"><span>{label(data[0].date)}</span><span>{label(data[data.length - 1].date)}</span></div>
    </section>
  );
}
