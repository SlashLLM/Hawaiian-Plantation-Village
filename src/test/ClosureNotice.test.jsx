import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ClosureNotice from '../components/ClosureNotice.jsx';
import ClosureNoticePanel from '../components/admin/ClosureNoticePanel.jsx';
import * as cmsAdminApi from '../lib/content/cmsAdminApi.js';
import * as cmsApi from '../lib/content/cmsApi.js';

const auth = vi.hoisted(() => ({ isAdmin: true, isStaff: true, loading: false }));
vi.mock('../hooks/useAuth.js', () => ({ useAuth: () => auth }));

beforeEach(() => {
  vi.restoreAllMocks();
  auth.isAdmin = true;
});

describe('ClosureNotice', () => {
  it('shows the CMS text with its line breaks', async () => {
    vi.spyOn(cmsApi, 'fetchClosureNotice').mockResolvedValue('Dec 25: Christmas\nJan 1: New Year');
    render(<ClosureNotice />);
    const box = await screen.findByRole('region', { name: 'Upcoming closures' });
    expect(box.querySelector('p').textContent).toBe('Dec 25: Christmas\nJan 1: New Year');
    expect(box.querySelector('p')).toHaveStyle({ whiteSpace: 'pre-line' });
  });

  it('renders nothing when the text is blank', async () => {
    const fetch = vi.spyOn(cmsApi, 'fetchClosureNotice').mockResolvedValue('  \n ');
    const { container } = render(<ClosureNotice />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when loading fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(cmsApi, 'fetchClosureNotice').mockRejectedValue(new Error('network down'));
    const { container } = render(<ClosureNotice />);
    await waitFor(() => expect(log).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});

describe('ClosureNoticePanel', () => {
  const ROW = {
    id: 'sec-1', page_key: 'tickets', section_key: 'closures', sort_order: 0, payload: { text: 'Old text' },
  };

  it('creates the row on first save', async () => {
    const user = userEvent.setup();
    vi.spyOn(cmsAdminApi, 'fetchAllPageSections').mockResolvedValue([]);
    const save = vi.spyOn(cmsAdminApi, 'savePageSection').mockResolvedValue(undefined);
    render(<ClosureNoticePanel />);
    await user.type(await screen.findByLabelText('Closed days'), 'Dec 25{enter}Jan 1');
    await user.click(screen.getByRole('button', { name: 'Save closed days' }));
    expect(save).toHaveBeenCalledWith({
      page_key: 'tickets',
      section_key: 'closures',
      status: 'published',
      sort_order: 0,
      payload: { text: 'Dec 25\nJan 1' },
    }, null);
    expect(await screen.findByText('Closed days saved')).toBeInTheDocument();
  });

  it('clears the existing row when the text is emptied', async () => {
    const user = userEvent.setup();
    vi.spyOn(cmsAdminApi, 'fetchAllPageSections').mockResolvedValue([ROW]);
    const save = vi.spyOn(cmsAdminApi, 'savePageSection').mockResolvedValue(undefined);
    render(<ClosureNoticePanel />);
    const field = await screen.findByLabelText('Closed days');
    expect(field).toHaveValue('Old text');
    await user.clear(field);
    await user.click(screen.getByRole('button', { name: 'Save closed days' }));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ payload: { text: '' } }), 'sec-1');
  });

  it('is read-only for non-admin staff', async () => {
    auth.isAdmin = false;
    vi.spyOn(cmsAdminApi, 'fetchAllPageSections').mockResolvedValue([ROW]);
    render(<ClosureNoticePanel />);
    expect(await screen.findByLabelText('Closed days')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Save closed days' })).not.toBeInTheDocument();
  });
});
