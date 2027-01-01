import React from 'react';
import { ArrowUpRight, FileText } from 'lucide-react';

/** One newsletter issue; opens its PDF in a new tab. */
export default function NewsletterCard({ issue }) {
  return (
    <a
      className="newsletter-card"
      href={issue.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${issue.title}${issue.note ? ` — ${issue.note}` : ''} (PDF, opens in a new tab)`}
    >
      <span className="newsletter-icon" aria-hidden="true">
        <FileText size={22} />
      </span>
      <span className="newsletter-body">
        <span className="archive-card-meta">PDF</span>
        <span className="archive-card-title">{issue.title}</span>
        {issue.note && <span className="door-note">{issue.note}</span>}
      </span>
      <ArrowUpRight size={18} className="newsletter-arrow" aria-hidden="true" />
    </a>
  );
}
