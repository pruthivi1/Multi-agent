// The same small Markdown subset the PDF understands: headings, lists and **bold**.
// Chat replies may also use *italics*. Text is rendered as React elements, never as HTML.

const BOLD = /(\*\*[^*]+\*\*)/;
const BOLD_OR_ITALIC = /(\*\*[^*]+\*\*|\*(?!\s)[^*]+(?<!\s)\*)/;

function inline(text, italics) {
  return text.split(italics ? BOLD_OR_ITALIC : BOLD).map((part, i) => {
    if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (italics && part.length > 2 && part.startsWith('*') && part.endsWith('*') && !part.startsWith('**')) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function toBlocks(text) {
  const blocks = [];
  let open = null; // the paragraph or list still collecting lines
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const heading = line.match(/^#{1,6}\s+(.*)/);
    const bullet = line.match(/^[-*•]\s+(.*)/);
    const numbered = line.match(/^(\d+)[.)]\s+(.*)/);
    if (heading) {
      blocks.push({ type: 'h', text: heading[1] });
      open = null;
    } else if (bullet || numbered) {
      const type = bullet ? 'ul' : 'ol';
      if (open?.type !== type) {
        // A numbered list interrupted by bullets carries on from its own number.
        open = { type, lines: [], start: numbered ? Number(numbered[1]) : undefined };
        blocks.push(open);
      }
      open.lines.push(bullet ? bullet[1] : numbered[2]);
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

export default function Markdown({ text, italics = false }) {
  return (
    <div className="markdown">
      {toBlocks(text).map((block, i) => {
        if (block.type === 'h') return <h3 key={i}>{inline(block.text, italics)}</h3>;
        if (block.type === 'p') return <p key={i}>{inline(block.lines.join(' '), italics)}</p>;
        const items = block.lines.map((l, j) => <li key={j}>{inline(l, italics)}</li>);
        return block.type === 'ol' ? <ol key={i} start={block.start}>{items}</ol> : <ul key={i}>{items}</ul>;
      })}
    </div>
  );
}
