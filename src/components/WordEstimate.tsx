import { useState } from 'react';
import type { PairingEconomics } from '../types/swarmpair';

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 6,
});
function price(amount: number) {
  return amount > 0 && amount < 0.000001
    ? '< $0.000001'
    : dollars.format(amount);
}

export function WordEstimate({ economics }: { economics: PairingEconomics }) {
  const [count, setCount] = useState('7500');
  const writtenCount = count.trim();
  const words = Number(writtenCount.replaceAll(',', ''));
  const tokenMillions = words / 750_000;
  const approximateTokens = Math.round(tokenMillions * 1_000_000);
  const valid =
    /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(writtenCount) &&
    words >= 1 &&
    Number.isSafeInteger(words) &&
    Number.isSafeInteger(approximateTokens);
  return (
    <div className="word-estimate">
      <label htmlFor="example-words">
        Total English words read and written
      </label>
      <input
        id="example-words"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={count}
        onChange={(e) => setCount(e.target.value)}
        aria-invalid={!valid}
        aria-describedby="word-estimate-answer"
      />
      <div id="word-estimate-answer" aria-live="polite">
        {valid ? (
          <>
            <p>
              Pair{' '}
              <strong>{price(economics.blendedCost * tokenMillions)}</strong>{' '}
              <span>·</span> Main alone{' '}
              <strong>{price(economics.soloCost * tokenMillions)}</strong>
            </p>
            <small>
              About {approximateTokens.toLocaleString('en-US')}{' '}
              {approximateTokens === 1 ? 'token' : 'tokens'} at your current
              split and rates. Count repeated reads and generated words in your
              total.
            </small>
          </>
        ) : (
          <small>Enter a positive whole word count, such as 7,500.</small>
        )}
      </div>
    </div>
  );
}
