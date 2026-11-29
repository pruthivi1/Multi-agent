import { formatDateTime } from './salesUtils';

/** The newest fit score and why, from a research run or a re-score. */
export default function FitScore({ fit }) {
  return (
    <div className="brief-section">
      <h3>
        Fit score: {fit.score} / 100 <span className="ai-tag">AI judgement</span>
      </h3>
      <ul>
        {fit.reasons.map((r, i) => (
          <li key={i}>{r}</li>
        ))}
      </ul>
      {fit.from_task === 'score' && fit.unknowns.length > 0 && (
        <>
          <h4>Would change the score if known</h4>
          <ul>
            {fit.unknowns.map((u, i) => (
              <li key={i}>{u}</li>
            ))}
          </ul>
        </>
      )}
      <p className="sales-muted">
        {fit.from_task === 'score' ? 'Re-scored' : 'Scored during research'} · {formatDateTime(fit.assessed_at)} ·{' '}
        {fit.model_used || 'unknown model'}
      </p>
    </div>
  );
}
