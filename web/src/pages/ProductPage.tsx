import { Link, useParams } from 'react-router';
import { AddButton } from '../AddButton';
import { money, type Product, useApi } from '../api';
import { Reviews } from '../Reviews';

interface Props { onAdd: (id: number) => void; wishlist: number[]; onToggleWishlist: (id: number) => void }

export function ProductPage({ onAdd, wishlist, onToggleWishlist }: Props) {
  const { id } = useParams();
  const { data: product, error } = useApi<Product>(`/products/${id}`);
  if (error) return <p className="error">{error}</p>;
  if (!product) return <p>Loading…</p>;
  return (
    <>
      <Link to="/">← All products</Link>
      <article className="card detail">
        <div className="emoji" aria-hidden>{product.emoji}</div>
        <div>
          <h1>{product.name}</h1>
          <p className="muted">{product.category}</p>
          <p>{product.description}</p>
          <div className="row">
            <strong>{money(product.price_cents)}</strong>
            <AddButton onAdd={() => onAdd(product.id)}>Add to cart</AddButton>
            <button className="secondary" aria-pressed={wishlist.includes(product.id)} onClick={() => onToggleWishlist(product.id)}>
              {wishlist.includes(product.id) ? '♥ Saved' : '♡ Save'}
            </button>
          </div>
        </div>
      </article>
      <Reviews key={product.id} productId={product.id} />
    </>
  );
}
