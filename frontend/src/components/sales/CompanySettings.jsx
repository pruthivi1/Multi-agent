import { useCallback, useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { salesService } from '../../services/salesService';
import { errorText } from './salesUtils';
import './sales.css';

const toForm = (c) => ({
  name: c.name ?? '',
  services: (c.services ?? []).join('\n'),
  min: c.price_ranges_inr?.min ?? '',
  max: c.price_ranges_inr?.max ?? '',
  ideal_client_profile: c.ideal_client_profile ?? '',
  tone_of_voice: c.tone_of_voice ?? '',
  auto_follow_ups: Boolean(c.auto_follow_ups),
});

const amount = (value) => (value === '' ? null : Number(value));

/** What the CRO agent reads on every run. Saved in the backend. */
export default function CompanySettings() {
  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const { addToast } = useApp();

  const load = useCallback(
    () =>
      salesService.getCompany().then(
        (company) => {
          setForm(toForm(company));
          setLoadError('');
        },
        (e) => setLoadError(errorText(e)),
      ),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const min = amount(form.min);
    const max = amount(form.max);
    if (!form.name.trim()) {
      setError('Enter your company name.');
      return;
    }
    if (min !== null && max !== null && min > max) {
      setError('The lowest price is above the highest.');
      return;
    }
    setSaving(true);
    setError('');
    salesService
      .saveCompany({
        name: form.name.trim(),
        services: form.services.split('\n').map((s) => s.trim()).filter(Boolean),
        price_ranges_inr: { min, max },
        ideal_client_profile: form.ideal_client_profile.trim(),
        tone_of_voice: form.tone_of_voice.trim(),
        auto_follow_ups: form.auto_follow_ups,
      })
      .then(
        (saved) => {
          setForm(toForm(saved));
          addToast('Company details saved. The agent uses them from the next run.', 'success');
        },
        (err) => setError(errorText(err)),
      )
      .finally(() => setSaving(false));
  };

  return (
    <div className="dashboard-card">
      <h2 className="card-title-text">Company details for the agent</h2>
      <p className="sales-muted company-intro">
        The CRO agent reads these on every run to score leads and write proposals. A new database starts with example
        values, so replace them with yours.
      </p>

      {!form &&
        (loadError ? (
          <div className="sales-error sales-banner" role="alert">
            <span>{loadError}</span>
            <button type="button" className="sales-btn" onClick={load}>Try again</button>
          </div>
        ) : (
          <p className="sales-muted">Loading…</p>
        ))}

      {form && (
        <form onSubmit={submit} className="sales-form company-form">
          <label>Company name *<input value={form.name} onChange={set('name')} maxLength="200" required /></label>
          <label>Services, one per line<textarea rows="4" value={form.services} onChange={set('services')} /></label>
          <div className="sales-form-grid">
            <label>
              Lowest project price (₹)
              <input type="number" min="0" step="1" value={form.min} onChange={set('min')} />
            </label>
            <label>
              Highest project price (₹)
              <input type="number" min="0" step="1" value={form.max} onChange={set('max')} />
            </label>
          </div>
          <label>
            Ideal client profile
            <textarea
              rows="3"
              value={form.ideal_client_profile}
              onChange={set('ideal_client_profile')}
              placeholder="Industry, size, location, the problem they have and what makes them a good client"
            />
          </label>
          <label>Tone of voice<input value={form.tone_of_voice} onChange={set('tone_of_voice')} /></label>
          <label className="sales-check">
            <input
              type="checkbox"
              checked={form.auto_follow_ups}
              onChange={(e) => setForm((f) => ({ ...f, auto_follow_ups: e.target.checked }))}
            />
            Draft follow-ups automatically once a day
          </label>
          <span className="sales-muted">
            While the backend is running, up to 3 leads that need contact get a draft in Approvals. Each draft keeps your
            model busy for a few minutes. Nothing is sent.
          </span>
          {error && <p className="sales-error" role="alert">{error}</p>}
          <div className="sales-form-actions">
            <button type="submit" className="ai-action-btn sales-primary" disabled={saving}>Save company details</button>
          </div>
        </form>
      )}
    </div>
  );
}
