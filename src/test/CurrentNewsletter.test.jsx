import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CurrentNewsletter from '../components/CurrentNewsletter.jsx';
import { NEWSLETTERS } from '../data/newsletters.js';

const renderFeature = (props) =>
  render(<MemoryRouter><CurrentNewsletter {...props} /></MemoryRouter>);

describe('CurrentNewsletter', () => {
  it('features the newest issue regardless of list order, opening in a new tab', () => {
    renderFeature({
      issues: [
        { title: 'Old', sortKey: '2020-01', href: '/old.pdf' },
        { title: 'New', sortKey: '2026-12', href: '/new.pdf' },
      ],
    });
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('New');
    const link = screen.getByRole('link', { name: /Read the New newsletter/ });
    expect(link).toHaveAttribute('href', '/new.pdf');
    expect(link).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: /^Old/ })).toHaveAttribute('href', '/old.pdf');
  });

  it('links to the full newsletter archive', () => {
    renderFeature();
    expect(screen.getByRole('link', { name: /See all newsletters/ })).toHaveAttribute('href', '/archives/newsletters');
  });

  it('has a file in public/ for every issue and cover', () => {
    const missing = NEWSLETTERS.flatMap((issue) => [issue.href, issue.cover])
      .filter((path) => path && !existsSync(`public${path}`));
    expect(missing).toEqual([]);
  });
});
