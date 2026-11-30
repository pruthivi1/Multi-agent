// Unsaved proposal edits survive moving to another page. They are kept in this tab only and
// dropped if the saved proposal has changed since.
const key = (id) => `proposal-edits-${id}`;

export function readEdits(id, revision) {
  try {
    const stored = JSON.parse(sessionStorage.getItem(key(id)));
    return stored?.revision === revision ? stored.form : null;
  } catch {
    return null;
  }
}

export function storeEdits(id, revision, form) {
  try {
    if (form) sessionStorage.setItem(key(id), JSON.stringify({ revision, form }));
    else sessionStorage.removeItem(key(id));
  } catch {
    // Storage can be unavailable; the edits then last only while the page is open.
  }
}
