import { Link } from 'react-router';
import { AddButton } from '../AddButton';
import { money, type Product, useApi } from '../api';

interface Props { ids: number[]; onRemove: (id: number) => void; onAdd: (id: number) => void }

export function Wishlist({ ids, onRemove, onAdd }: Props) {
  const { data, error } = useApi<Product[]>('/products');
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading…</p>;
  const products = data.filter((p) => ids.includes(p.id));
  return (
    <>
      <h1>Wishlist</h1>
      {products.length === 0 && <p>Your wishlist is empty. Open a <Link className="link" to="/">product</Link> to save it here.</p>}
      <div className="grid">
        {products.map((p) => (
          <article key={p.id} className="card">
            <Link to={`/products/${p.id}`}>
              <div className="emoji" aria-hidden>{p.emoji}</div>
              <h2>{p.name}</h2>
            </Link>
            <p><strong>{money(p.price_cents)}</strong></p>
            <div className="row between">
              <AddButton label={`Add ${p.name} to cart`} onAdd={() => onAdd(p.id)}>Add</AddButton>
              <button className="danger" aria-label={`Remove ${p.name} from wishlist`} onClick={() => onRemove(p.id)}>Remove</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
