'use client';

import { useEffect, useState } from 'react';

/**
 * Sincroniza um parâmetro de URL (?sub=... ou ?item=...) para preservar a aba
 * e o exercício selecionado ao atualizar a página (F5 / Ctrl+F5).
 */
export function useUrlSyncedParam<T extends string>(
  paramName: string,
  defaultValue: T,
  validValues: readonly T[]
): [T, (next: T) => void] {
  const [value, setValue] = useState<T>(defaultValue);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const raw = params.get(paramName) as T | null;
    if (raw && validValues.includes(raw)) {
      setValue(raw);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramName]);

  const setAndSync = (next: T) => {
    setValue(next);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      params.set(paramName, next);
      window.history.replaceState(null, '', `/?${params.toString()}`);
    }
  };

  return [value, setAndSync];
}
