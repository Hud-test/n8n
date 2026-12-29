import { type ReactNode, useEffect, useState } from 'react';

interface Props { onAdd: () => void; label?: string; children: ReactNode }

/** Adds a product to the cart and confirms it for a moment. */
export function AddButton({ onAdd, label, children }: Props) {
  const [clicks, setClicks] = useState(0);
  useEffect(() => {
    if (clicks === 0) return;
    const timer = setTimeout(() => setClicks(0), 1500);
    return () => clearTimeout(timer);
  }, [clicks]);
  return (
    <>
      <button aria-label={label} onClick={() => { onAdd(); setClicks((n) => n + 1); }}>
        {clicks > 0 ? 'Added ✓' : children}
      </button>
      <span className="sr-only" role="status">{clicks > 0 ? 'Added to cart' : ''}</span>
    </>
  );
}
