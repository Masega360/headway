import { useCallback, useEffect, useState } from 'react';

export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init?.method ?? (init?.body ? 'POST' : 'GET'),
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Error ${res.status}`);
  return data as T;
}

export const post = <T,>(path: string, body: unknown = {}) => api<T>(path, { method: 'POST', body });

/** GET `path` on mount (and when it changes). `reload()` refetches without blanking the page. */
export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    api<T>(path)
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, [path]);

  useEffect(() => {
    setData(null);
    reload();
  }, [reload]);

  return { data, error, reload, setData };
}

const MIN = 60_000;

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < MIN) return 'recién';
  if (diff < 60 * MIN) return `hace ${Math.round(diff / MIN)} min`;
  const h = Math.round(diff / (60 * MIN));
  if (h < 16) return `hace ${h} h`;
  if (h < 40) return 'ayer';
  return `hace ${Math.round(h / 24)} días`;
}

export function waitingFor(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60 * MIN) return `${Math.max(1, Math.round(diff / MIN))} min`;
  return `${Math.round(diff / (60 * MIN))} h`;
}

export function clock(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const hhmm = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
  return sameDay ? hhmm : `ayer`;
}
