'use client';

import { useState } from 'react';

/**
 * Copy to the clipboard, with the one thing a copy button must do: say it worked.
 *
 * A key or a snippet that has to be selected by hand is the first place a setup goes
 * wrong, so every key and every snippet in the app has one of these.
 */
export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');

  return (
    <button
      type="button"
      className="secondary small"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState('done');
        } catch {
          // Clipboard access can be refused (an insecure origin, a locked-down
          // browser). Say so rather than pretending it copied.
          setState('failed');
        }
        setTimeout(() => setState('idle'), 2000);
      }}
    >
      {state === 'done' ? '✓ Copied' : state === 'failed' ? 'Select it by hand' : label}
    </button>
  );
}

/** A code block with a copy button in the corner. */
export function Snippet({ code, label }: { code: string; label?: string }) {
  return (
    <div className="snip">
      <pre className="code">
        <code>{code}</code>
      </pre>
      <CopyButton text={code} label={label} />
    </div>
  );
}
