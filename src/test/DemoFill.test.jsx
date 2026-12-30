import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NewsPanel from '../components/admin/NewsPanel.jsx';
import * as cmsAdminApi from '../lib/content/cmsAdminApi.js';
import { demoClosures, demoEvent, demoNews } from '../lib/content/demoContent.js';

vi.mock('../hooks/useAuth.js', () => ({
  useAuth: () => ({ isAdmin: true, isStaff: true, loading: false }),
}));

const REAL_ARTICLE = {
  id: '1',
  slug: 'smokestack-restoration',
  content_type: 'news',
  status: 'published',
  title: 'Smokestack Restoration',
  sort_order: 1,
};

describe('Demo fill', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_DEMO_FILL', 'true');
    vi.spyOn(cmsAdminApi, 'fetchAllContentEntries').mockResolvedValue([REAL_ARTICLE]);
    vi.spyOn(cmsAdminApi, 'saveContentEntry').mockResolvedValue();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('is hidden unless the flag is set', async () => {
    vi.stubEnv('VITE_DEMO_FILL', '');
    render(<NewsPanel />);
    await screen.findByText('Smokestack Restoration');
    expect(screen.queryByRole('button', { name: 'Demo fill' })).not.toBeInTheDocument();
  });

  it('never overwrites the entry being edited, and saves only on Save', async () => {
    const user = userEvent.setup();
    render(<NewsPanel />);
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    await user.click(screen.getByRole('button', { name: 'Demo fill' }));

    expect(screen.getByText('New article')).toBeInTheDocument();
    expect(cmsAdminApi.saveContentEntry).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Save article' }));
    await waitFor(() => expect(cmsAdminApi.saveContentEntry).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'new-guided-tour-stop-opens-at-the-village', content_type: 'news' }),
      null,
    ));
  });

  it('picks a new name when the demo was already saved once', () => {
    const { title } = demoNews([{ slug: 'new-guided-tour-stop-opens-at-the-village' }]);
    expect(title).toBe('New Guided Tour Stop Opens at the Village 2');
  });

  it('links the event to the demo page once that page is published', () => {
    expect(demoEvent([], []).learnMore).toMatchObject({ kind: 'site', sitePage: 'visit' });
    expect(demoEvent([], [{ slug: 'plantation-family-day', title: 'Plantation Family Day' }]).learnMore)
      .toMatchObject({ kind: 'page', pageSlug: 'plantation-family-day' });
  });

  it('lists upcoming closures in date order', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 29) });
    try {
      expect(demoClosures().split('\n')).toEqual([
        'Friday, January 1: New Year’s Day',
        'Friday, March 26: Prince Kūhiō Day',
        'Friday, June 11: King Kamehameha Day',
      ]);
    } finally {
      vi.useRealTimers();
    }
  });
});
