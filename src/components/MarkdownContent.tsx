import Markdown from 'react-markdown';

/** Randează Markdown în siguranță: HTML-ul brut din text este ignorat. */
export function MarkdownContent({ text }: { text: string }) {
  return (
    <div className="prose prose-slate max-w-none prose-headings:text-navy-900 prose-p:text-navy-800 prose-li:text-navy-800 prose-strong:text-navy-950 prose-a:text-accent-700">
      <Markdown skipHtml>{text}</Markdown>
    </div>
  );
}
