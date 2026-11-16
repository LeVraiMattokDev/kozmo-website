/** Highlight literal local search text without HTML injection or regular expressions. */
export function SearchMatch({ text, query }: { text: string; query: string }) {
  const at = query.trim()
    ? text.toLowerCase().indexOf(query.trim().toLowerCase())
    : -1;
  return at < 0 ? (
    <>{text}</>
  ) : (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + query.trim().length)}</mark>
      {text.slice(at + query.trim().length)}
    </>
  );
}
