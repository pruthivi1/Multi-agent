const TOOL_NAMES = { readWebsite: 'Read website', searchWeb: 'Web search' };

function modelLine(call) {
  const parts = [call.model || 'No model answered'];
  if (call.input_tokens !== undefined) parts.push(`${call.input_tokens} tokens in`);
  if (call.output_tokens !== undefined) parts.push(`${call.output_tokens} out`);
  if (call.status && call.status !== 'ok') parts.push(call.status === 'invalid' ? 'reply rejected' : call.status);
  return parts.join(' · ');
}

/** What an agent run actually did, from its log. */
export default function RunDetails({ task, title }) {
  const tools = task?.trace?.tools ?? [];
  const calls = task?.trace?.model_calls ?? [];
  if (tools.length === 0 && calls.length === 0) return null;
  return (
    <details className="run-details">
      <summary>{title}</summary>
      <ul>
        {tools.map((t, i) => (
          <li key={`tool-${i}`}>
            <strong>{TOOL_NAMES[t.tool] || t.tool}:</strong> {t.input} ({t.result})
          </li>
        ))}
        {calls.map((c, i) => (
          <li key={`call-${i}`}>
            <strong>Model:</strong> {modelLine(c)}
            {c.error && <div>{c.error}</div>}
            {c.skipped?.map((s, j) => <div key={j}>Skipped {s}</div>)}
          </li>
        ))}
      </ul>
    </details>
  );
}
