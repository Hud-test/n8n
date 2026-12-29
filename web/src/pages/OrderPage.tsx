import { Link, useParams } from 'react-router';
import { money, type Order, useApi } from '../api';

interface OrderDetail extends Order {
  items: { product_id: number; name: string; emoji: string; quantity: number; price_cents: number }[];
}

export function OrderPage() {
  const { id } = useParams();
  const { data: order, error } = useApi<OrderDetail>(`/orders/${id}`);
  if (error) return <p className="error">{error}</p>;
  if (!order) return <p>Loading…</p>;
  return (
    <>
      <Link to="/orders">← All orders</Link>
      <h1>Order {order.id}</h1>
      <p className="muted">{order.customer} · {new Date(order.created_at).toLocaleString()} · {order.status}</p>
      <div className="scroll"><table>
        <thead><tr><th>Product</th><th className="num">Unit price</th><th className="num">Quantity</th><th className="num">Price</th></tr></thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.product_id}>
              <td><Link to={`/products/${item.product_id}`}>{item.emoji} {item.name}</Link></td>
              <td className="num">{money(item.price_cents)}</td>
              <td className="num">{item.quantity}</td>
              <td className="num">{money(item.price_cents * item.quantity)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th colSpan={3}>Order total</th><th className="num">{money(order.total_cents)}</th></tr></tfoot>
      </table></div>
    </>
  );
}
