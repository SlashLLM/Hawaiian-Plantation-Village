import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import NewsletterCard from './NewsletterCard.jsx';
import { NEWSLETTERS, newestFirst } from '../data/newsletters.js';

const RECENT_COUNT = 3;

/** Features the newest issue in NEWSLETTERS, with the few before it below. */
export default function CurrentNewsletter({ issues = NEWSLETTERS }) {
  const [current, ...older] = [...issues].sort(newestFirst);
  if (!current) return null;
  const recent = older.slice(0, RECENT_COUNT);

  return (
    <>
      <div className={`newsletter-feature${current.cover ? '' : ' no-cover'}`}>
        {current.cover && (
          <a
            className="newsletter-cover"
            href={current.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-hidden="true"
            tabIndex={-1}
          >
            <img src={current.cover} alt="" width="840" height="1087" loading="lazy" />
          </a>
        )}
        <div>
          <p className="editorial-eyebrow">Current newsletter</p>
          <h2 className="editorial-title">{current.title}</h2>
          {current.summary && <p className="editorial-lede">{current.summary}</p>}
          {current.highlights?.length > 0 && (
            <ul className="newsletter-highlights">
              {current.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
            </ul>
          )}
          <div className="newsletter-actions">
            <a
              className="btn-primary"
              href={current.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Read the ${current.title} newsletter (PDF, opens in a new tab)`}
            >
              Read the newsletter <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {recent.length > 0 && (
        <div className="newsletter-recent">
          <div className="newsletter-recent-head">
            <h3 className="event-title">Recent issues</h3>
            <Link to="/archives/newsletters" className="newsletter-all">
              See all newsletters <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ul className="newsletter-grid">
            {recent.map((issue) => (
              <li key={issue.href}><NewsletterCard issue={issue} /></li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
