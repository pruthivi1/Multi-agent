import { useState } from 'react';
import { salesService } from '../../services/salesService';
import { errorText, formatDateTime } from './salesUtils';

/** Likely objections with answers, and who else the lead may be considering. */
export default function Negotiation({ leadId, negotiation }) {
  const [saved, setSaved] = useState({}); // objection text -> 'saving' | 'saved'
  const [error, setError] = useState('');

  const save = (item) => {
    setSaved((s) => ({ ...s, [item.objection]: 'saving' }));
    setError('');
    salesService
      .addKnowledge({ kind: 'objection', title: item.objection.slice(0, 200), content: item.answer, lead_id: leadId })
      .then(
        () => setSaved((s) => ({ ...s, [item.objection]: 'saved' })),
        (e) => {
          setSaved((s) => ({ ...s, [item.objection]: undefined }));
          setError(errorText(e));
        },
      );
  };

  return (
    <details className="brief-section call-prep" open>
      <summary>Negotiation help</summary>

      <h4>Likely objections</h4>
      <ul>
        {negotiation.objections.map((item, i) => (
          <li key={i}>
            <span className="chip">{item.topic}</span> <strong>“{item.objection}”</strong>
            <div>{item.answer}</div>
            {item.check_timing && <span className="unverified">mentions timing: only say dates you can keep</span>}{' '}
            <button type="button" className="link-button" onClick={() => save(item)} disabled={Boolean(saved[item.objection])}>
              {saved[item.objection] === 'saved' ? 'Saved to the company brain' : 'Save this answer'}
            </button>
          </li>
        ))}
      </ul>
      {error && <p className="sales-error">{error}</p>}

      {negotiation.competitors.length > 0 && (
        <>
          <h4>Compared with others they may consider</h4>
          <ul>
            {negotiation.competitors.map((c, i) => (
              <li key={i}>
                <strong>{c.name}</strong>{' '}
                {c.mentioned ? <span className="chip">in your notes or research</span> : <span className="unverified">AI guess</span>}
                {c.their_edge && <div className="sales-muted">Their edge: {c.their_edge}</div>}
                {c.our_answer && <div>Your answer: {c.our_answer}</div>}
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="sales-muted">
        {formatDateTime(negotiation.created_at)} · {negotiation.model_used || 'unknown model'} · Suggestions: check that
        every claim about you is true. Prices are removed.
      </p>
    </details>
  );
}
