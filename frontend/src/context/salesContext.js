// Pipeline totals shared by the sidebar badge, the Home card and the Sales screens.
import { createContext, useContext } from 'react';

export const SalesContext = createContext(null);

export function useSales() {
  const context = useContext(SalesContext);
  if (!context) throw new Error('useSales must be used within a SalesProvider');
  return context;
}
