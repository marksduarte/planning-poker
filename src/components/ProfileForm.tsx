import { useState, type FormEvent } from 'react';
import { ROLE_LABEL, type Role } from '../lib/types';
import type { Profile } from '../lib/profile';

interface Props {
  initial: Profile | null;
  submitLabel: string;
  onSubmit: (p: Profile) => void | Promise<void>;
  onCancel?: () => void;
}

const ROLES: Role[] = ['dev', 'qa', 'sm'];

export default function ProfileForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const [role, setRole] = useState<Role | null>(initial?.role ?? null);
  const [busy, setBusy] = useState(false);
  const trimmed = name.trim();
  const valid = trimmed.length > 0 && trimmed.length <= 40 && role !== null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    try {
      await onSubmit({ name: trimmed, role: role! });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="stack">
      <label className="field">
        <span>Seu nome</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="Como o time te chama"
          autoFocus
          required
        />
      </label>
      <fieldset className="field">
        <legend>Seu papel</legend>
        <div className="segmented">
          {ROLES.map((r) => (
            <label key={r} className={role === r ? 'on' : ''}>
              <input
                type="radio"
                name="role"
                value={r}
                checked={role === r}
                onChange={() => setRole(r)}
              />
              {ROLE_LABEL[r]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="row end">
        {onCancel && (
          <button type="button" className="btn ghost" onClick={onCancel}>Cancelar</button>
        )}
        <button className="btn primary" type="submit" disabled={!valid || busy}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
