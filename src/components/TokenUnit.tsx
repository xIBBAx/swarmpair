import { useId } from 'react';
import { TOKEN_EXPLANATION } from '../lib/economics';

export function TokenUnit({ words = false }: { words?: boolean }) {
  const id = useId();
  return (
    <span className="token-unit" tabIndex={0} aria-describedby={id}>
      / 1M tokens
      {words && (
        <>
          <br />≈ 750,000 words
        </>
      )}
      <span className="unit-tooltip" id={id} role="tooltip">
        {TOKEN_EXPLANATION}
      </span>
    </span>
  );
}
