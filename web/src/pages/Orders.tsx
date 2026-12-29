import { useState } from 'react';
import { Link } from 'react-router';
import { api, money, type Order, useApi } from '../api';

const STATUSES = ['pending', 'shipped', 'delivered', 'cancelled'];
const PAGE_SIZE = 20;

export function Orders() {
  const [status, setStatus] = useState('');
  const [before, setBefore] = useState('');
  const [q, setQ] = useState('');
  const query = new URLSearchParams({ limit: String(PAGE_SIZE), ...(status && { status }), ...(before && { before }), ...(q && { q }) });
  const { data, error, reload } = useApi<Order[]>(`/orders?${query}`);
  const [updateError, setUpdateError] = useState('');
  const update = (id: number, status: string) =>
    api(`/orders/${id}`, 'PATCH', { status }).then(
      () => { setUpdateError(''); reload(); },
      (e: Error) => setUpdateError(e.message),
    );
  const message = error || updateError;
  return (
    <>
      <div className="row between"><h1>Orders</h1>
        <div className="row"><a className="button" href="/api/orders.csv" download>Export CSV</a><button onClick={reload}>Refresh</button></div>
      </div>
      {message && <p className="error">{message}</p>}
      <div className="row">
        <input type="search" aria-label="Search by customer" placeholder="Search by customer" value={q} onChange={(e) => { setQ(e.target.value); setBefore(''); }} />
        <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setBefore(''); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {data?.length === 0 && <p>{q || status || before ? 'There are no more orders to show.' : 'There are no orders yet.'}</p>}
      {!!data?.length && (
        <div className="scroll"><table>
          <thead><tr><th>#</th><th>Customer</th><th>Created</th><th className="num">Total</th><th>Status</th></tr></thead>
          <tbody>
            {data.map((o) => (
              <tr key={o.id}>
                <td><Link className="link" to={`/orders/${o.id}`}>{o.id}</Link></td>
                <td>{o.customer}</td>
                <td>{new Date(o.created_at).toLocaleString()}</td>
                <td className="num">{money(o.total_cents)}</td>
                <td>
                  <select aria-label={`Status of order ${o.id}`} value={o.status} onChange={(e) => update(o.id, e.target.value)}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <div className="row">
        {before && <button onClick={() => setBefore('')}>Newest orders</button>}
        {data?.length === PAGE_SIZE && <button onClick={() => setBefore(String(data[PAGE_SIZE - 1].id))}>Older orders</button>}
      </div>
    </>
  );
}
