import { useCallback, useEffect, useState } from 'react';
import { salesService } from '../services/salesService';
import { SalesContext } from './salesContext';

export default function SalesProvider({ children }) {
  const [summary, setSummary] = useState(null);
  const [offline, setOffline] = useState(false);

  const refreshSummary = useCallback(
    () =>
      salesService.pipelineSummary().then(
        (data) => {
          setSummary(data);
          setOffline(false);
        },
        () => {
          setSummary(null);
          setOffline(true);
        },
      ),
    [],
  );

  useEffect(() => {
    refreshSummary();
    // Leads go stale with time, so check again when the window is used after a break.
    window.addEventListener('focus', refreshSummary);
    return () => window.removeEventListener('focus', refreshSummary);
  }, [refreshSummary]);

  return <SalesContext.Provider value={{ summary, offline, refreshSummary }}>{children}</SalesContext.Provider>;
}
