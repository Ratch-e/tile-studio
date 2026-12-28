import { useEffect, useState } from 'react';

import { parsePalette, type Sample } from '../lib/palette';
import { usePaletteStore } from '../model/layoutStore';

function useCollection(phase: string) {
  const { read } = usePaletteStore();
  const [items, setItems] = useState<Sample[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed' | 'saving'>('loading');

  useEffect(() => {
    if (phase !== 'ready' || status !== 'loading') return undefined;
    let live = true;
    void read()
      .then(parsePalette)
      .then(
        (data) => {
          if (live) {
            setItems(data);
            setStatus('ready');
          }
        },
        () => {
          if (live) setStatus('failed');
        },
      );
    return () => {
      live = false;
    };
  }, [phase, status, read]);

  return { items, setItems, status, setStatus };
}
export function usePalette(phase: string) {
  const { items, setItems, status, setStatus } = useCollection(phase);
  const { write } = usePaletteStore();
  async function commit(next: Sample[]) {
    setStatus('saving');
    try {
      if (phase === 'ready') await write(next);
      setItems(next);
      return true;
    } catch {
      return false;
    } finally {
      setStatus('ready');
    }
  }
  return {
    items,
    status: phase === 'temporary' ? 'ready' : status,
    commit,
    retry: () => setStatus('loading'),
  };
}
