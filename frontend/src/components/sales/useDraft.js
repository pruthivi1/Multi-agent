import { useCallback, useEffect, useState } from 'react';
import { errorText } from './salesUtils';
import { readEdits, storeEdits } from './unsavedEdits';
import { useApp } from '../../context/AppContext';
import { useSales } from '../../context/salesContext';

const same = (a, b) => Object.keys(a).every((k) => String(a[k]) === String(b[k]));

/**
 * One agent draft being reviewed: loading it, the founder's unsaved changes, and actions on it.
 * `fetch` and `toForm` must be stable functions, defined outside the component.
 */
export function useDraft({ id, kind, fetch, toForm }) {
  const [item, setItem] = useState(null);
  const [form, setForm] = useState(null);
  const [restored, setRestored] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false); // saved copy and screen disagree
  const [busy, setBusy] = useState(false);
  const { refreshSummary } = useSales();
  const { addToast } = useApp();
  const storageKey = `${kind}-${id}`;

  // Take a fresh copy from the server, replacing whatever is in the form.
  const show = useCallback(
    (fresh) => {
      setItem(fresh);
      setForm(toForm(fresh));
      setRestored(false);
      setError('');
      setConflict(false);
    },
    [toForm],
  );

  const fail = useCallback((e) => {
    setError(errorText(e));
    setConflict(e?.status === 409);
  }, []);

  const load = useCallback(
    () =>
      fetch(id)
        .then((fresh) => {
          const kept = readEdits(storageKey, fresh.revision);
          show(fresh);
          if (kept) {
            setForm(kept);
            setRestored(true);
          }
        })
        .catch(fail),
    [id, storageKey, fetch, show, fail],
  );

  useEffect(() => {
    load();
  }, [load]);

  const dirty = Boolean(item && form) && !same(form, toForm(item));

  useEffect(() => {
    if (item && form) storeEdits(storageKey, item.revision, dirty ? form : null);
  }, [storageKey, item, form, dirty]);

  const succeeded = async (message) => {
    show(await fetch(id));
    refreshSummary();
    addToast(message, 'success');
  };

  return {
    item,
    form,
    setForm,
    set: (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value })),
    dirty,
    restored: restored && dirty,
    error,
    setError,
    conflict,
    busy,
    load,
    undo: () => show(item),
    dropAndReload: () => {
      storeEdits(storageKey, item.revision, null);
      load();
    },
    // For buttons on the page: shows its own errors.
    act: (request, message) => {
      setBusy(true);
      setError('');
      return request()
        .then(() => succeeded(message))
        .catch(fail)
        .finally(() => setBusy(false));
    },
    // For dialogs, which show errors themselves.
    actInDialog: (request, message) => request().then(() => succeeded(message)),
  };
}
