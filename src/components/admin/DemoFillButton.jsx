import React from 'react';
import { Sparkles } from 'lucide-react';

const PLACEMENT = {
  // Top-right corner of a form card (the card is the positioned ancestor)
  form: { position: 'absolute', top: '0.9rem', right: '1rem' },
  // Top-right corner of a tab that opens on a list
  panel: { float: 'right', marginLeft: '1rem' },
};

/**
 * Fills a CMS form with sample values for demonstrations; nothing is saved.
 * Only rendered when VITE_DEMO_FILL=true, so staff never see it on the live site.
 */
export default function DemoFillButton({ onFill, placement = 'form' }) {
  if (import.meta.env.VITE_DEMO_FILL !== 'true') return null;
  return (
    <button
      type="button"
      className="btn-secondary"
      title="Fill this form with sample values. Nothing is saved until you press Save."
      onClick={onFill}
      style={{
        ...PLACEMENT[placement],
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.35rem',
        fontSize: '0.75rem',
        padding: '0.35rem 0.7rem',
        borderStyle: 'dashed',
        zIndex: 1,
      }}
    >
      <Sparkles size={14} aria-hidden="true" /> Demo fill
    </button>
  );
}
