import React, { useEffect, useState } from 'react';
import { CalendarX2 } from 'lucide-react';
import { fetchClosureNotice } from '../lib/content/cmsApi.js';

/**
 * Upcoming closed days, written as free text in Admin → Content CMS → Closed Days.
 * Renders nothing when the text is blank or can't be loaded.
 */
export default function ClosureNotice() {
  const [text, setText] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchClosureNotice()
      .then((value) => { if (!cancelled) setText(value.trim()); })
      .catch((err) => { console.error('Closure notice failed to load', err); });
    return () => { cancelled = true; };
  }, []);

  if (!text) return null;

  return (
    <section style={styles.box} aria-labelledby="closure-notice-heading">
      <CalendarX2 size={22} style={styles.icon} aria-hidden="true" />
      <div style={{ minWidth: 0 }}>
        <h2 id="closure-notice-heading" style={styles.heading}>Upcoming closures</h2>
        <p style={styles.text}>{text}</p>
      </div>
    </section>
  );
}

const styles = {
  box: { display: 'flex', gap: '0.85rem', alignItems: 'flex-start', maxWidth: '700px', marginTop: '1.5rem', padding: '1rem 1.25rem', boxSizing: 'border-box', background: 'var(--paper-light)', border: '1px solid var(--kraft-tan-dark)', borderRadius: 'var(--border-radius-sm)' },
  icon: { color: 'var(--tin-rust)', flexShrink: 0, marginTop: '2px' },
  heading: { fontSize: '1.15rem', color: 'var(--koa-wood)', margin: '0 0 0.25rem' },
  // pre-line keeps the line breaks staff type in the CMS.
  text: { fontSize: '1rem', color: 'var(--plantation-ink)', lineHeight: 1.6, margin: 0, whiteSpace: 'pre-line', overflowWrap: 'anywhere' },
};
