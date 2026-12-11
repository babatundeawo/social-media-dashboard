import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { DEFAULT_FILTERS } from './analytics.js';
import { readStore, writeStore } from './storage.js';

const FilterContext = createContext(null);
export const useFilters = () => useContext(FilterContext);

export function FilterProvider({ children }) {
  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS, ...readStore('pulse.filters', {}), query: '' }));

  const setFilter = useCallback((patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      writeStore('pulse.filters', { ...next, query: '' });
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    writeStore('pulse.filters', DEFAULT_FILTERS);
    setFilters(DEFAULT_FILTERS);
  }, []);

  const value = useMemo(() => ({ filters, setFilter, reset }), [filters, setFilter, reset]);
  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>;
}
