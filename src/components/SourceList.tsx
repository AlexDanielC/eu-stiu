import type { Source } from '../types';

export function SourceList({ sources }: { sources: Source[] }) {
  return (
    <section aria-labelledby="surse-titlu">
      <h2 id="surse-titlu" className="text-xl font-bold text-navy-900">Surse oficiale</h2>
      <ul className="mt-3 space-y-2">
        {sources.map((source) => (
          <li key={source.url + source.title}>
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl border border-navy-100 bg-white p-4 hover:border-accent-400"
            >
              <span className="font-semibold text-navy-900 underline-offset-2 hover:underline">{source.title}</span>
              <span className="mt-0.5 block text-sm text-navy-500">{source.publisher} ↗</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
