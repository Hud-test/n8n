import { useState } from 'react';
import { Link } from 'react-router';
import { api, money, type Order, useApi } from '../api';

const STATUSES = ['pending', 'shipped', 'delivered', 'cancelled'];

export function Orders() {
  const { data, error, reload } = useApi<Order[]>('/orders');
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
      {data?.length === 0 && <p>There are no orders yet.</p>}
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
    </>
  );
}
