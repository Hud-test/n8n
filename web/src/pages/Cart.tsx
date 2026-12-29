import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api, money, type Order, type Product, useApi } from '../api';

export type CartItems = Record<string, number>;
interface Props { cart: CartItems; setQuantity: (id: number, quantity: number) => void; clear: () => void }

export function Cart({ cart, setQuantity, clear }: Props) {
  const { data: products, error: loadError } = useApi<Product[]>('/products');
  const [customer, setCustomer] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  if (loadError) return <p className="error">{loadError}</p>;
  if (!products) return <p>Loading…</p>;

  const lines = products.filter((p) => cart[p.id]);
  if (lines.length === 0) return <><h1>Cart</h1><p>Your cart is empty. <Link to="/">See the products</Link></p></>;
  const total = lines.reduce((sum, p) => sum + p.price_cents * cart[p.id], 0);

  async function placeOrder(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const items = lines.map((p) => ({ productId: p.id, quantity: cart[p.id] }));
      await api<Order>('/orders', 'POST', { customer, items });
      clear();
      navigate('/orders');
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <div className="row between">
        <h1>Cart</h1>
        <button className="danger" onClick={clear}>Empty cart</button>
      </div>
      <div className="scroll"><table>
        <thead><tr><th>Product</th><th>Quantity</th><th className="num">Price</th></tr></thead>
        <tbody>
          {lines.map((p) => (
            <tr key={p.id}>
              <td>{p.emoji} {p.name}</td>
              <td className="row">
                <button aria-label={`One less ${p.name}`} onClick={() => setQuantity(p.id, cart[p.id] - 1)}>−</button>
                {cart[p.id]}
                <button aria-label={`One more ${p.name}`} onClick={() => setQuantity(p.id, cart[p.id] + 1)}>+</button>
              </td>
              <td className="num">{money(p.price_cents * cart[p.id])}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th colSpan={2}>Total</th><th className="num">{money(total)}</th></tr></tfoot>
      </table></div>
      <form className="row" onSubmit={placeOrder}>
        <input required maxLength={60} aria-label="Name for the order" placeholder="Made-up name" value={customer} onChange={(e) => setCustomer(e.target.value)} />
        <button disabled={busy}>Place order</button>
      </form>
      <p className="muted">This is a demo. Orders are public and nothing is charged or shipped.</p>
      {error && <p className="error">{error}</p>}
    </>
  );
}
