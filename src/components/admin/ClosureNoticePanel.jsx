import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchAllPageSections, savePageSection } from '../../lib/content/cmsAdminApi.js';
import { CLOSURES_PAGE_KEY, CLOSURES_SECTION_KEY } from '../../lib/content/cmsApi.js';
import Field from './LabelledField.jsx';
import AdminReadOnlyNotice from './AdminReadOnlyNotice.jsx';
import AdminMessage from './AdminMessage.jsx';
import DemoFillButton from './DemoFillButton.jsx';
import { demoClosures } from '../../lib/content/demoContent.js';

/**
 * Admin editor for the closed-days box on the Tickets page (ClosureNotice).
 * Stored as the `tickets.closures` page_sections row, always published —
 * blank text is what hides the box.
 */
export default function ClosureNoticePanel() {
  const { isAdmin, isStaff } = useAuth();
  const [section, setSection] = useState(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await fetchAllPageSections();
      const row = rows.find(
        (r) => r.page_key === CLOSURES_PAGE_KEY && r.section_key === CLOSURES_SECTION_KEY,
      ) ?? null;
      setSection(row);
      setText(row?.payload?.text ?? '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function save(e) {
    e.preventDefault();
    if (!isAdmin) return;
    const trimmed = text.trim();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await savePageSection(
        {
          page_key: CLOSURES_PAGE_KEY,
          section_key: CLOSURES_SECTION_KEY,
          status: 'published',
          sort_order: section?.sort_order ?? 0,
          payload: { text: trimmed },
        },
        section?.id ?? null,
      );
      setMessage(trimmed ? 'Closed days saved' : 'Closed days box hidden');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Loading closed days…</p>;

  return (
    <div>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
        Upcoming days the Village will be closed. Shown in a box under the title of the Tickets page.
      </p>
      <AdminReadOnlyNotice isAdmin={isAdmin} isStaff={isStaff} />
      <AdminMessage message={message} error={error} onDismiss={() => { setMessage(''); setError(''); }} />

      <form className="paper-card" onSubmit={save} style={{ padding: '1.25rem' }}>
        <fieldset disabled={!isAdmin} style={{ border: 0, padding: 0, margin: 0 }}>
          <DemoFillButton onFill={() => setText(demoClosures())} />
          <Field
            id="closures-text"
            label="Closed days"
            hintId="closures-hint"
            hint="Write anything you like; line breaks are kept. Leave blank to hide the box. Past dates are not removed automatically."
            full
          >
            <textarea
              id="closures-text"
              className="admin-form-textarea"
              rows={6}
              value={text}
              aria-describedby="closures-hint"
              placeholder={'Friday, December 25: Christmas Day\nFriday, January 1: New Year’s Day'}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          {isAdmin && (
            <div style={{ marginTop: '1rem' }}>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save closed days'}
              </button>
            </div>
          )}
        </fieldset>
      </form>
    </div>
  );
}
