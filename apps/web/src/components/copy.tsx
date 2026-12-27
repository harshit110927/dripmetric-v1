'use client';

import { useState } from 'react';

/**
 * Copy a key, a snippet or a whole prompt.
 *
 * Every one of these is something a founder has to move into an editor, a terminal or
 * a coding agent, and selecting a wrapped 2,000-character prompt by hand is how a
 * paste ends up missing its first line. The text is on the page either way: this is a
 * shortcut, not the only way to get it.
 */
export function CopyButton({ text, what = 'it' }: { text: string; what?: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');

  return (
    <button
      type="button"
      className="btn--ghost btn--sm"
      onClick={() => {
        navigator.clipboard.writeText(text).then(
          () => {
            setState('done');
            setTimeout(() => setState('idle'), 2_000);
          },
          () => setState('failed'),
        );
      }}
    >
      {state === 'done' ? 'Copied' : state === 'failed' ? 'Select it instead' : `Copy ${what}`}
    </button>
  );
}

/** A block of code or a key, with the button that copies it. */
export function Copyable({
  text,
  what,
  scroll = false,
}: {
  text: string;
  what?: string;
  scroll?: boolean;
}) {
  return (
    <div className="copyable">
      <code className={scroll ? 'code-block code-block--scroll' : 'code-block'}>{text}</code>
      <span className="actions actions--tight">
        <CopyButton text={text} what={what} />
      </span>
    </div>
  );
}
