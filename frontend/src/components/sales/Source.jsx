import { externalUrl } from './salesUtils';

/** A link to the page a claim came from, or "unverified" when there is none. */
export default function Source({ url, label = 'source' }) {
  const href = externalUrl(url);
  if (!href) return <span className="unverified">unverified</span>;
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className="source-link" title={url}>
      {label}
    </a>
  );
}
