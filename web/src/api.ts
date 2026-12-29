import { useCallback, useEffect, useState } from 'react';

export interface Product { id: number; name: string; category: string; price_cents: number; emoji: string; description: string }
export interface Order { id: number; customer: string; status: string; total_cents: number; created_at: string }
export interface Stats {
  orders: number;
  revenue_cents: number;
  byStatus: { status: string; count: number }[];
  topProducts: { id: number; name: string; emoji: string; sold: number }[];
}

export const money = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status})`);
  return data as T;
}

export function useApi<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let current = true;
    api<T>(path).then(
      (result) => { if (current) { setData(result); setError(''); } },
      (e: Error) => { if (current) setError(e.message); },
    );
    return () => { current = false; };
  }, [path, version]);
  return { data, error, reload: useCallback(() => setVersion((v) => v + 1), []) };
}
