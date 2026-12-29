import { useState } from 'react';
import { Link } from 'react-router';
import { AddButton } from '../AddButton';
import { money, type Product, useApi } from '../api';

interface RatedProduct extends Product { rating: number | null; review_count: number }
interface Category { name: string; products: number }

export function Products({ onAdd }: { onAdd: (id: number) => void }) {
  const [q, setQ] = useState('');
  const { data: categories } = useApi<Category[]>('/categories');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('name');
  const { data, error } = useApi<RatedProduct[]>(`/products?${new URLSearchParams({ q, category, sort })}`);
  return (
    <>
      <h1>Products</h1>
      <div className="row">
        <input type="search" aria-label="Search products" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories?.map((c) => <option key={c.name} value={c.name}>{`${c.name} (${c.products})`}</option>)}
        </select>
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="name">Name</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="rating">Best rated</option>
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
            <p className="muted">
              {p.category}
              {p.rating !== null && <span aria-label={`Rated ${p.rating} out of 5, ${p.review_count} reviews`}>{` · ★ ${p.rating} (${p.review_count})`}</span>}
            </p>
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
