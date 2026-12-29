import { useEffect, useState } from 'react';

function load(): number[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('wishlist') ?? '[]');
    return Array.isArray(saved) ? saved.filter((id) => Number.isInteger(id)) : [];
  } catch {
    return [];
  }
}

/** The product IDs that this browser saved, and a function that adds or removes one. */
export function useWishlist() {
  const [ids, setIds] = useState(load);
  useEffect(() => localStorage.setItem('wishlist', JSON.stringify(ids)), [ids]);
  const toggle = (id: number) =>
    setIds((current) => (current.includes(id) ? current.filter((other) => other !== id) : [...current, id]));
  return { ids, toggle };
}
