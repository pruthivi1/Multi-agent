import Source from './Source';
import { externalUrl, formatDateTime } from './salesUtils';

// These parts carry no per-claim source, so say so rather than let them read as facts.
function AiTag() {
  return <span className="ai-tag">AI suggestion</span>;
}

function Section({ title, aiOnly, children }) {
  return (
    <div className="brief-section">
      <h3>{title} {aiOnly && <AiTag />}</h3>
      {children}
    </div>
  );
}

export default function ResearchBrief({ brief }) {
  return (
    <>
      {brief.sources.length === 0 && (
        <p className="sales-warning">
          No web pages were read, so this brief rests on your notes only. Check the website address and run research
          again.
        </p>
      )}

      <Section title="Summary">
        <p>
          {brief.summary}{' '}
          {brief.summary_sources.length === 0 ? (
            <Source />
          ) : (
            brief.summary_sources.map((url, i) => (
              <Source key={url} url={url} label={brief.summary_sources.length > 1 ? `source ${i + 1}` : 'source'} />
            ))
          )}
        </p>
      </Section>

      <Section title="Company size">
        {brief.company_size ? (
          <p>{brief.company_size.text} <Source url={brief.company_size.source_url} /></p>
        ) : (
          <p>Not found.</p>
        )}
      </Section>

      <Section title="Decision makers">
        {brief.decision_makers.length > 0 ? (
          <ul>
            {brief.decision_makers.map((p) => (
              <li key={p.name}>
                <strong>{p.name}</strong>
                {p.role ? `, ${p.role}` : ''} <Source url={p.source_url} label="named here" />
              </li>
            ))}
          </ul>
        ) : (
          <p>Nobody was named on the pages read.</p>
        )}
      </Section>

      {brief.pain_points.length > 0 && (
        <Section title="Likely pain points">
          <ul>
            {brief.pain_points.map((p, i) => (
              <li key={i}>{p.point} <Source url={p.source_url} /></li>
            ))}
          </ul>
        </Section>
      )}

      {brief.news.length > 0 && (
        <Section title="Recent news">
          <ul>
            {brief.news.map((n, i) => (
              <li key={i}>{n.headline} <Source url={n.url} /></li>
            ))}
          </ul>
        </Section>
      )}

      {brief.tech_stack.length > 0 && (
        <Section title="Tech stack">
          <ul>
            {brief.tech_stack.map((t, i) => (
              <li key={i}>{t.name} <Source url={t.source_url} /></li>
            ))}
          </ul>
        </Section>
      )}

      {brief.talking_points.length > 0 && (
        <Section title="For the first call" aiOnly>
          <ul>{brief.talking_points.map((t, i) => <li key={i}>{t}</li>)}</ul>
        </Section>
      )}

      {brief.unknowns.length > 0 && (
        <Section title="Still to find out">
          <ul>{brief.unknowns.map((u, i) => <li key={i}>{u}</li>)}</ul>
        </Section>
      )}

      {brief.sources.length > 0 && (
        <Section title="Pages read">
          <ul>
            {brief.sources.map((s, i) => (
              <li key={i}>
                {externalUrl(s.url) ? (
                  <a href={externalUrl(s.url)} target="_blank" rel="noreferrer noopener">{s.title || s.url}</a>
                ) : (
                  s.title || s.url
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <p className="sales-muted">
        {formatDateTime(brief.created_at)} · {brief.model_used || 'unknown model'} · A source link means the page was
        read, not that it supports the claim. Open it before a call.
      </p>
    </>
  );
}
