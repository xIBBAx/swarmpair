import { useState } from 'preact/hooks';
import { Button, Modal } from './Controls';
import { customModel } from '../lib/localState';
import type { ModelSpec, PairingEntry } from '../types/swarmpair';

export function CustomHelperModal({
  main,
  onCreate,
  onClose,
}: {
  main: ModelSpec;
  onCreate: (entry: PairingEntry) => void;
  onClose: () => void;
}) {
  const [error, setError] = useState('');
  return (
    <Modal id="custom" title="Compare a custom helper" onClose={onClose}>
      <p className="sheet-intro">
        Compare your own rates with {main.name}. This helper is saved in this browser.
      </p>
      <form
        className="custom-form"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const field = (name: string) => String(form.get(name) ?? '').trim();
          const name = field('modelName'),
            role = field('role');
          const read = Number(field('read')),
            write = Number(field('write')),
            cached = field('cached') ? Number(field('cached')) : read;
          if (
            !name ||
            !role ||
            ![read, write, cached].every(
              (v) => Number.isFinite(v) && v >= 0 && Number.isFinite(v * 1000000),
            )
          ) {
            setError('Enter a model name, a role, and valid nonnegative rates.');
            return;
          }
          const id = 'custom-' + crypto.randomUUID();
          const helper = customModel(id, name, read, write, cached);
          onCreate({
            id: 'local__' + main.id + '__' + id,
            orchestratorId: main.id,
            subAgentId: id,
            primaryRole: role,
            customSubAgent: helper,
            harnesses: [],
            strengths: [],
            cautions: [],
          });
        }}
      >
        <label>
          Model name
          <input id="custom-name" name="modelName" required maxLength={100} autoComplete="off" />
        </label>
        <div className="form-prices">
          <label>
            Read $ / 1M tokens
            <input id="custom-read" name="read" type="number" step="any" min="0" required />
          </label>
          <label>
            Write $ / 1M tokens
            <input id="custom-write" name="write" type="number" step="any" min="0" required />
          </label>
        </div>
        <label>
          Short role
          <textarea
            id="custom-role"
            name="role"
            rows={2}
            required
            maxLength={240}
            placeholder="What will this helper do?"
          />
        </label>
        <label>
          Cached read $ / 1M tokens <small>(optional)</small>
          <input
            id="custom-cached"
            name="cached"
            type="number"
            step="any"
            min="0"
            placeholder="Uses the read price when empty"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <Button type="submit" className="button primary">
          Compare helper
        </Button>
      </form>
    </Modal>
  );
}
