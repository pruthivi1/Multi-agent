import { formatDateTime } from './salesUtils';

export default function CallPrep({ prep }) {
  return (
    <details className="brief-section call-prep" open>
      <summary>Call prep</summary>

      <h4>Questions to ask</h4>
      <ul>
        {prep.questions.map((q, i) => (
          <li key={i}>
            {q.question}
            {q.why && <div className="sales-muted">{q.why}</div>}
          </li>
        ))}
      </ul>

      {prep.risks.length > 0 && (
        <>
          <h4>Risks to probe</h4>
          <ul>{prep.risks.map((r, i) => <li key={i}>{r}</li>)}</ul>
        </>
      )}

      {prep.competitors.length > 0 && (
        <>
          <h4>Who else they may be talking to</h4>
          <ul>
            {prep.competitors.map((c, i) => (
              <li key={i}>
                <strong>{c.name}</strong>{' '}
                {c.mentioned ? <span className="chip">in your notes or research</span> : <span className="unverified">AI guess</span>}
                {c.why && <div className="sales-muted">{c.why}</div>}
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="sales-muted">
        {formatDateTime(prep.created_at)} · {prep.model_used || 'unknown model'} · Suggestions, not facts.
      </p>
    </details>
  );
}
