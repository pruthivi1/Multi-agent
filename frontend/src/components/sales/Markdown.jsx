// The same small Markdown subset the PDF understands: headings, lists and **bold**.
// Text is rendered as React elements, never as HTML.

function inline(text) {
  return text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part,
  );
}

function toBlocks(text) {
  const blocks = [];
  let open = null; // the paragraph or list still collecting lines
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const heading = line.match(/^#{1,6}\s+(.*)/);
    const bullet = line.match(/^[-*•]\s+(.*)/);
    const numbered = line.match(/^\d+[.)]\s+(.*)/);
    if (heading) {
      blocks.push({ type: 'h', text: heading[1] });
      open = null;
    } else if (bullet || numbered) {
      const type = bullet ? 'ul' : 'ol';
      if (open?.type !== type) {
        open = { type, lines: [] };
        blocks.push(open);
      }
      open.lines.push((bullet || numbered)[1]);
    } else if (!line) {
      open = null;
    } else {
      if (open?.type !== 'p') {
        open = { type: 'p', lines: [] };
        blocks.push(open);
      }
      open.lines.push(line);
    }
  }
  return blocks;
}

export default function Markdown({ text }) {
  return (
    <div className="markdown">
      {toBlocks(text).map((block, i) => {
        if (block.type === 'h') return <h3 key={i}>{inline(block.text)}</h3>;
        if (block.type === 'p') return <p key={i}>{inline(block.lines.join(' '))}</p>;
        const List = block.type;
        return <List key={i}>{block.lines.map((l, j) => <li key={j}>{inline(l)}</li>)}</List>;
      })}
    </div>
  );
}
