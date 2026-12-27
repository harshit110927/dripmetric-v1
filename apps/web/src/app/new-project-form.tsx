'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { CopyButton } from '@/components/copy';
import { createProjectAction, type NewProjectState } from './actions';

const initial: NewProjectState = { status: 'idle' };

const LABELS: Record<string, { title: string; where: string }> = {
  'publishable/live': { title: 'Publishable key, live', where: 'Goes in your website' },
  'secret/live': { title: 'Secret key, live', where: 'Your server only' },
  'publishable/test': { title: 'Publishable key, test', where: 'Your test site' },
  'secret/test': { title: 'Secret key, test', where: 'Your test server' },
};

export function NewProjectForm() {
  const [state, action, pending] = useActionState(createProjectAction, initial);

  if (state.status === 'created') {
    return (
      <div className="card">
        <h3 className="card__title">{state.projectName} is ready</h3>
        <p className="notice notice--warn">
          Copy the two secret keys now. They are stored hashed, so this is the only time we can show
          them. The publishable keys you can always see again on Setup.
        </p>
        <div className="keylist">
          {state.keys.map((k) => {
            const label = LABELS[`${k.kind}/${k.mode}`];
            return (
              <div key={`${k.kind}/${k.mode}`} className="keylist__row">
                <div>
                  <strong>{label?.title}</strong>
                  <span className="note"> · {label?.where}</span>
                </div>
                <code className="key">{k.token}</code>
                <CopyButton text={k.token} what="key" />
              </div>
            );
          })}
        </div>
        <p className="note">
          Test traffic goes to a separate project, so it never lands in your real numbers.
        </p>
        <p className="actions">
          <Link className="btn" href={`/projects/${state.publicId}/setup`}>
            Set up {state.projectName}
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="card">
      <div className="field field--short">
        <label htmlFor="name">What is the product called?</label>
        <input id="name" name="name" type="text" required maxLength={100} placeholder="Acme" />
      </div>
      <p className="help">
        You will get four keys: one pair for your live site and one pair for testing.
      </p>
      <div className="actions">
        <button type="submit" disabled={pending}>
          {pending ? 'Creating…' : 'Create project'}
        </button>
      </div>
      {state.status === 'error' ? <p className="notice notice--leak">{state.message}</p> : null}
    </form>
  );
}
