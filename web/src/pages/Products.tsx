import { useState } from 'react';
import { Link } from 'react-router';
import { AddButton } from '../AddButton';
import { money, type Product, useApi } from '../api';

const CATEGORIES = ['Kitchen', 'Office', 'Outdoor', 'Fun'];

export function Products({ onAdd }: { onAdd: (id: number) => void }) {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const { data, error } = useApi<Product[]>(`/products?${new URLSearchParams({ q, category })}`);
  return (
    <>
      <h1>Products</h1>
      <div className="row">
        <input type="search" aria-label="Search products" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((name) => <option key={name}>{name}</option>)}
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      {data?.length === 0 && <p>No products match your search.</p>}
      <div className="grid">
        {data?.map((p) => (
          <article key={p.id} className="card">
            <Link to={`/products/${p.id}`}>
              <div className="emoji" aria-hidden>{p.emoji}</div>
              <h2>{p.name}</h2>
            </Link>
            <p className="muted">{p.category}</p>
            <div className="row between">
              <strong>{money(p.price_cents)}</strong>
              <AddButton label={`Add ${p.name} to cart`} onAdd={() => onAdd(p.id)}>Add</AddButton>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
