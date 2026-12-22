import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Check, ArrowLeft, ShieldAlert, AlertCircle, Users, Compass, Bus, Phone } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useAppNavigate } from '../../hooks/useAppNavigate.js';
import { createBooking, formatCents } from '../../lib/api.js';
import { EVENTS } from '../../data/ticketing.js';
import QRPass from '../../components/QRPass.jsx';
import ComingSoon from '../../components/ComingSoon.jsx';
import ClosureNotice from '../../components/ClosureNotice.jsx';
import { usePageSection, useSiteSettings } from '../../context/ContentProvider.jsx';
import { formatEventSchedule } from '../../lib/timeFormat.js';
import { PAYMENTS_ENABLED, COMING_SOON_COPY } from '../../lib/paymentsConfig.js';
import SEO from '../../components/SEO.jsx';

const TOUR_BOOKING_OPTIONS = [
  {
    id: 'guided-daily-tour',
    schedule: 'Daily · 10:00 AM',
    title: 'Guided Daily Tour',
    description: 'Join a guide at 10:00 AM for a walk through the Village’s homes, gardens and stories.',
    highlight: 'About 90 minutes · Led by a Village guide',
    notice: [
      'Please book a date at least 3 business days from today.',
      'If guided tour tickets have sold out, you can always book a self-guided tour instead.',
    ],
    icon: Users,
    accent: 'var(--cane-green)',
    url: 'https://www.zeffy.com/en-US/ticketing/guided-daily-tour',
  },
  {
    id: 'self-guided-tour',
    schedule: 'Mon – Sat · 9:00 AM – 1:00 PM',
    title: 'Self-Guided Tour',
    description:
      'Explore the Village at your own pace. Wander the restored plantation homes, gardens and exhibits, and take in the stories of the camps in whatever order you like.',
    highlight: 'Go at your own pace',
    icon: Compass,
    accent: 'var(--terracotta-clay)',
    url: 'https://www.zeffy.com/en-US/ticketing/self-guided-tours-3',
  },
  {
    id: 'group-tour',
    schedule: 'Mon – Sat',
    title: 'Group Tour',
    description:
      'Bring your organization, family reunion or tour group for a guided visit with a dedicated docent.',
    highlight: 'Call us to arrange your group’s visit',
    icon: Bus,
    accent: 'var(--ocean-teal)',
    // Group tours are booked by phone, not online.
    bookByPhone: true,
  },
];

// Both tours share the daily tour's admission prices.
const ADMISSION_PRICES = EVENTS[0].ticket_types;

const admissionPrice = (cents) => (cents === 0 ? 'Free' : `$${cents / 100}`);

const slotLabel =(slot) => (typeof slot === 'string' ? slot : slot?.label ?? '');

const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const emptyQuantities = (types) =>
  Object.fromEntries((types ?? []).map((t) => [t.slug, 0]));

export default function Tickets() {
  const setActivePage = useAppNavigate();
  const { section: header } = usePageSection('tickets', 'header', {
    stamp: 'REVENUE PLATFORM',
    title: 'Book Tickets',
    subtitle: 'Reserve your guided tour of the Village.',
  });
  const { settings } = useSiteSettings();
  const contactPhone = settings?.contact?.phone ?? '(808) 677-0110';
  const contactPhoneHref = settings?.contact?.phoneHref ?? 'tel:8086770110';
  const donationPresets = settings?.donationPresets ?? [];
  const donationAmounts = useMemo(
    () => (donationPresets.length ? donationPresets.map((p) => p.amount) : [5, 10, 25, 50]),
    [donationPresets],
  );
  const [step, setStep] = useState(1);
  const events = EVENTS;
  const [eventSlug, setEventSlug] = useState('guided-tour');
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [selectedTime, setSelectedTime] = useState(() => slotLabel(EVENTS[0].tour_time_slots[0]));
  const [quantities, setQuantities] = useState(() => emptyQuantities(EVENTS[0].ticket_types));
  const [addDonation, setAddDonation] = useState(false);
  const [donationAmount, setDonationAmount] = useState(10);
  const [joinMembership, setJoinMembership] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const selectedEvent = useMemo(
    () => events.find((e) => e.slug === eventSlug) ?? events[0],
    [events, eventSlug]
  );

  const ticketTypes = selectedEvent?.ticket_types ?? [];
  const ticketTypeKey = ticketTypes.map((t) => t.slug).join('|');
  const tourTimeOptions = useMemo(
    () => (selectedEvent?.tour_time_slots ?? []).map((slot) => slotLabel(slot)).filter(Boolean),
    [selectedEvent],
  );
  const dateLocked = Boolean(selectedEvent?.event_date);

  useEffect(() => {
    setQuantities(emptyQuantities(selectedEvent?.ticket_types));
  }, [selectedEvent?.slug, ticketTypeKey]);

  useEffect(() => {
    if (selectedEvent?.event_date) {
      setSelectedDate(selectedEvent.event_date);
    }
  }, [selectedEvent?.slug, selectedEvent?.event_date]);

  useEffect(() => {
    if (!tourTimeOptions.length) {
      setSelectedTime('');
      return;
    }
    if (!tourTimeOptions.includes(selectedTime)) {
      setSelectedTime(tourTimeOptions[0]);
    }
  }, [tourTimeOptions, selectedTime]);

  const subtotalCents = useMemo(
    () => ticketTypes.reduce((sum, tt) => sum + tt.price_cents * (quantities[tt.slug] || 0), 0),
    [quantities, ticketTypes],
  );

  const hasSelectedTickets = ticketTypes.some((tt) => (quantities[tt.slug] || 0) > 0);

  const donationCents = addDonation ? Math.round(Number(donationAmount) * 100) : 0;
  const membershipCents = joinMembership ? 3500 : 0;
  const totalCents = subtotalCents + donationCents + membershipCents;

  const setQty = (key, val) => setQuantities((q) => ({ ...q, [key]: Math.max(0, val) }));

  const handleSelectEvent = (ev) => {
    setEventSlug(ev.slug);
    setSelectedDate(ev.event_date || todayISO());
    setQuantities(emptyQuantities(ev.ticket_types));
    const times = (ev.tour_time_slots ?? []).map((slot) => slotLabel(slot)).filter(Boolean);
    setSelectedTime(times[0] ?? '');
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (!selectedDate) {
        alert('Please select a visit date.');
        return;
      }
      if (!tourTimeOptions.length || !selectedTime) {
        alert('Please select a guided tour time.');
        return;
      }
    }
    if (step === 2 && !hasSelectedTickets) {
      alert('Please select at least one ticket to proceed.');
      return;
    }
    setStep((s) => s + 1);
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const items = ticketTypes
        .filter((tt) => (quantities[tt.slug] || 0) > 0)
        .map((tt) => ({
          ticketTypeSlug: tt.slug,
          quantity: quantities[tt.slug],
        }));

      const payload = {
        eventSlug,
        visitDate: selectedDate,
        visitTime: selectedTime,
        firstName,
        lastName,
        email,
        items,
        donationCents,
        includeMembership: joinMembership,
        membershipTierSlug: 'individual',
      };

      const result = await createBooking(payload);
      confetti({ particleCount: 100, spread: 60, origin: { y: 0.8 } });
      setConfirmation(result);
      setStep(5);
    } catch (err) {
      setError(err.message ?? 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const booking = confirmation?.booking;

  // Online payments are not connected yet — the wizard below stays intact and
  // comes back when PAYMENTS_ENABLED flips. See src/lib/paymentsConfig.js.
  if (!PAYMENTS_ENABLED) {
    return (
      <div style={styles.pageContainer}>
        <SEO
          title="Tickets"
          description="Tickets for Hawaii's Plantation Village. Online booking is coming soon — call (808) 677-0110 to reserve your guided tour."
        />
        <div style={styles.headerBlock}>
          <div style={styles.container}>
            <span className={`ink-stamp ${header?.stampClass ?? 'gold'}`} style={{ marginBottom: '0.5rem' }}>{header?.stamp ?? 'Tickets'}</span>
            <h1 style={styles.pageTitle}>{header?.title ?? 'Book Tickets'}</h1>
            <p style={styles.pageSubtitle}>{header?.subtitle ?? 'Reserve your guided tour of the Village.'}</p>
            <ClosureNotice />
          </div>
        </div>

        <div style={styles.container}>
          <div style={styles.tourOptions}>
            <div style={styles.tourGrid}>
              {TOUR_BOOKING_OPTIONS.map(({ icon: Icon, ...tour }) => (
                <section
                  key={tour.id}
                  className="paper-card"
                  style={{ ...styles.tourCard, borderTop: `4px solid ${tour.accent}` }}
                  aria-labelledby={`${tour.id}-heading`}
                >
                  <div style={{ ...styles.tourIcon, color: tour.accent }} aria-hidden="true">
                    <Icon size={24} />
                  </div>
                  {tour.schedule && <p style={styles.optionSchedule}>{tour.schedule}</p>}
                  <h2 id={`${tour.id}-heading`} style={styles.dailyTourTitle}>{tour.title}</h2>
                  <p style={styles.tourDescription}>{tour.description}</p>
                  {tour.notice && (
                    <div style={styles.tourNotice} role="note">
                      <AlertCircle size={16} style={styles.tourNoticeIcon} aria-hidden="true" />
                      <div>
                        {tour.notice.map((line) => (
                          <p key={line} style={styles.tourNoticeText}>{line}</p>
                        ))}
                      </div>
                    </div>
                  )}
                  {tour.highlight
                    ? <p style={styles.tourHighlight}>{tour.highlight}</p>
                    : <div style={styles.tourSpacer} />}
                  {tour.bookByPhone ? (
                    <a
                      href={contactPhoneHref}
                      className="btn-primary"
                      style={styles.tourBtn}
                      aria-label={`Call ${contactPhone} to book the ${tour.title}`}
                    >
                      <Phone size={16} /> {contactPhone}
                    </a>
                  ) : (
                    <a
                      href={tour.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary"
                      style={styles.tourBtn}
                      aria-label={`Book the ${tour.title}`}
                    >
                      Book now <ChevronRight size={16} />
                    </a>
                  )}
                </section>
              ))}
            </div>

            <section className="paper-card" style={styles.pricingCard} aria-labelledby="admission-heading">
              <h2 id="admission-heading" style={styles.dailyTourTitle}>Admission</h2>
              <p style={styles.optionText}>The same prices apply to the guided and self-guided tours.</p>
              <ul style={styles.priceList}>
                {ADMISSION_PRICES.map((tt) => (
                  <li key={tt.slug} style={styles.priceRow}>
                    <span style={styles.priceLabel}>
                      {tt.label}
                      {tt.requires_id && <span style={styles.priceNote}> · ID required</span>}
                    </span>
                    <strong style={styles.priceValue}>{admissionPrice(tt.price_cents)}</strong>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <ComingSoon {...COMING_SOON_COPY.tickets}>
            <button type="button" className="btn-secondary" onClick={() => setActivePage('visit')}>
              Plan Your Visit
            </button>
            <button type="button" className="btn-secondary" onClick={() => setActivePage('events')}>
              See Upcoming Events
            </button>
          </ComingSoon>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.pageContainer}>
      <SEO title="Book Tickets" description="Register your visit to Hawaii's Plantation Village." />
      <div style={styles.headerBlock}>
        <div style={styles.container}>
          <span className={`ink-stamp ${header?.stampClass ?? 'gold'}`} style={{ marginBottom: '0.5rem' }}>{header?.stamp ?? 'REVENUE PLATFORM'}</span>
          <h1 style={styles.pageTitle}>{header?.title ?? 'Book Tickets'}</h1>
          <p style={styles.pageSubtitle}>{header?.subtitle ?? 'Reserve your guided tour of the Village.'}</p>
          <ClosureNotice />
        </div>
      </div>

      <div style={styles.container}>
        <div style={styles.wizardLayout}>
          {step < 5 && (
            <div className="wizard-steps-bar" style={styles.stepsBar}>
              {['Experience', 'Quantity', 'Support', 'Checkout'].map((label, i) => (
                <React.Fragment key={label}>
                  {i > 0 && <div className="wizard-step-line" style={styles.stepLine} />}
                  <div style={{ ...styles.stepNode, ...(step >= i + 1 ? styles.stepNodeActive : {}) }}>
                    <span>{i + 1}</span>
                    <label className="wizard-step-label" style={styles.stepLabel}>{label}</label>
                  </div>
                </React.Fragment>
              ))}
            </div>
          )}

          <div className="wizard-grid-responsive" style={styles.wizardGrid}>
            <div style={styles.mainPanel}>
              {step === 1 && (
                <div className="paper-card animate-fade-in" style={styles.stepCard}>
                  <h3 style={styles.stepCardTitle}>1. Select Tour Experience</h3>
                  <div style={styles.choiceGroup}>
                    {events.map((ev) => (
                      <div
                        key={ev.slug}
                        onClick={() => handleSelectEvent(ev)}
                        style={{ ...styles.choiceOption, ...(eventSlug === ev.slug ? styles.choiceOptionSelected : {}) }}
                      >
                        <input type="radio" checked={eventSlug === ev.slug} readOnly style={styles.radioInput} />
                        <div>
                          <h4 style={styles.optionTitle}>{ev.title}</h4>
                          {formatEventSchedule(ev) && (
                            <p style={styles.optionSchedule}>{formatEventSchedule(ev)}</p>
                          )}
                          <p style={styles.optionText}>{ev.description || 'No description provided.'}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={styles.dateTimeBlock}>
                    <h3 style={styles.subTitle}>Select Date & Guided Tour Time</h3>
                    <div className="form-row-responsive" style={styles.dateGrid}>
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        min={dateLocked ? undefined : todayISO()}
                        readOnly={dateLocked}
                        style={{ ...styles.datePicker, ...(dateLocked ? styles.datePickerLocked : {}) }}
                        aria-label="Visit date"
                      />
                      {tourTimeOptions.length ? (
                        <select
                          value={selectedTime}
                          onChange={(e) => setSelectedTime(e.target.value)}
                          style={styles.timeSelector}
                          aria-label="Guided tour time"
                        >
                          {tourTimeOptions.map((time) => (
                            <option key={time} value={time}>{time} Guided Tour</option>
                          ))}
                        </select>
                      ) : (
                        <p style={{ ...styles.optionText, gridColumn: '1 / -1' }}>
                          No tour times available for this event. Add tour slots in the admin catalog.
                        </p>
                      )}
                    </div>
                    {dateLocked && (
                      <p style={{ ...styles.optionText, marginTop: '0.75rem' }}>
                        This experience is scheduled for {selectedDate}.
                      </p>
                    )}
                  </div>
                  <button
                    className="btn-primary"
                    onClick={handleNextStep}
                    style={styles.nextBtn}
                    disabled={!tourTimeOptions.length || !selectedDate}
                  >
                    Next Step <ChevronRight size={16} />
                  </button>
                </div>
              )}

              {step === 2 && (
                <div className="paper-card animate-fade-in" style={styles.stepCard}>
                  <h3 style={styles.stepCardTitle}>2. Select Ticket Quantities</h3>
                  <div style={styles.qtyList}>
                    {ticketTypes.length === 0 ? (
                      <p style={styles.optionText}>No ticket types available for this event.</p>
                    ) : (
                      ticketTypes.map((tt) => (
                        <div key={tt.slug} style={styles.qtyItem}>
                          <div>
                            <h4 style={styles.qtyTitle}>{tt.label}</h4>
                            <span style={styles.qtyPrice}>{formatCents(tt.price_cents)} each{tt.requires_id ? ' (ID required)' : ''}</span>
                          </div>
                          <div style={styles.counter}>
                            <button type="button" style={styles.counterBtn} onClick={() => setQty(tt.slug, (quantities[tt.slug] || 0) - 1)}>-</button>
                            <span style={styles.counterVal}>{quantities[tt.slug] || 0}</span>
                            <button type="button" style={styles.counterBtn} onClick={() => setQty(tt.slug, (quantities[tt.slug] || 0) + 1)}>+</button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div style={styles.btnRow}>
                    <button type="button" className="btn-secondary" onClick={() => setStep(1)}><ArrowLeft size={16} /> Back</button>
                    <button type="button" className="btn-primary" onClick={handleNextStep} disabled={ticketTypes.length === 0}>Next Step <ChevronRight size={16} /></button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="paper-card animate-fade-in" style={styles.stepCard}>
                  <h3 style={styles.stepCardTitle}>3. Join & Support Hawaii's Plantation Village</h3>
                  <div style={styles.supportBox}>
                    <label style={styles.checkboxLabel}>
                      <input type="checkbox" checked={joinMembership} onChange={(e) => setJoinMembership(e.target.checked)} style={styles.checkboxInput} />
                      <div>
                        <strong style={{ color: 'var(--koa-wood)' }}>Become a Member (+$35.00)</strong>
                        <p style={styles.optionText}>Individual level — free admission for 1 year and gift shop discount.</p>
                      </div>
                    </label>
                  </div>
                  <div style={styles.supportBox}>
                    <label style={styles.checkboxLabel}>
                      <input type="checkbox" checked={addDonation} onChange={(e) => setAddDonation(e.target.checked)} style={styles.checkboxInput} />
                      <div>
                        <strong style={{ color: 'var(--tin-rust)' }}>Add a Mission Donation</strong>
                        {addDonation && (
                          <div style={styles.donationSelector}>
                            {donationAmounts.map((amt) => (
                              <button key={amt} type="button" onClick={() => setDonationAmount(amt)} style={{ ...styles.donationBtn, ...(donationAmount === amt ? styles.donationBtnActive : {}) }}>${amt}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    </label>
                  </div>
                  <div style={styles.btnRow}>
                    <button type="button" className="btn-secondary" onClick={() => setStep(2)}><ArrowLeft size={16} /> Back</button>
                    <button type="button" className="btn-primary" onClick={handleNextStep}>Proceed to Checkout <ChevronRight size={16} /></button>
                  </div>
                </div>
              )}

              {step === 4 && (
                <form className="paper-card animate-fade-in" style={styles.stepCard} onSubmit={handleCheckout}>
                  <h3 style={styles.stepCardTitle}>4. Contact & Review</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    No card details are collected yet. Your e-ticket and QR pass will be emailed after registration.
                  </p>
                  {error && (
                    <p role="alert" style={{ color: 'var(--tin-rust)', marginBottom: '1rem', display: 'flex', gap: 8, alignItems: 'center' }}>
                      <AlertCircle size={16} /> {error}
                    </p>
                  )}
                  <div className="form-row-responsive" style={styles.formRow}>
                    <div style={styles.formCol}>
                      <label style={styles.formLabel}>First Name</label>
                      <input type="text" required value={firstName} onChange={(e) => setFirstName(e.target.value)} style={styles.formInput} />
                    </div>
                    <div style={styles.formCol}>
                      <label style={styles.formLabel}>Last Name</label>
                      <input type="text" required value={lastName} onChange={(e) => setLastName(e.target.value)} style={styles.formInput} />
                    </div>
                  </div>
                  <div style={styles.formCol}>
                    <label style={styles.formLabel}>Email Address</label>
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={styles.formInput} />
                  </div>
                  <div style={styles.pendingBox}>
                    <strong>Amount due: {formatCents(totalCents)}</strong>
                    <p style={{ margin: '4px 0 0', fontSize: '0.8rem' }}>Payment status will be <em>pending</em> until online payment is enabled.</p>
                  </div>
                  <div style={styles.btnRow}>
                    <button type="button" className="btn-secondary" onClick={() => setStep(3)}><ArrowLeft size={16} /> Back</button>
                    <button type="submit" className="btn-primary" disabled={submitting}>
                      {submitting ? 'Registering…' : `Complete Registration (${formatCents(totalCents)})`}
                    </button>
                  </div>
                </form>
              )}

              {step === 5 && booking && (
                <div className="paper-card animate-fade-in" style={styles.completeCard}>
                  <div style={styles.successIcon}><Check size={48} color="white" /></div>
                  <h2 style={styles.successTitle}>Booking Registered!</h2>
                  <p style={styles.successText}>
                    Reference <strong>{booking.reference_id}</strong>.
                    {confirmation.emailSent
                      ? ' Your e-ticket and QR pass have been sent to your email.'
                      : ' Registration saved, but email delivery failed — staff can resend from the admin dashboard.'}
                  </p>
                  <QRPass token={booking.qrToken} label="Excursion pass" />
                  <div style={styles.ticketReceipt}>
                    <div className="ledger-header" style={{ marginBottom: '1rem' }}>REGISTRATION / EXCURSION PASS</div>
                    <div style={styles.receiptRow}><span>Excursion:</span><strong>{confirmation.booking.eventTitle ?? selectedEvent?.title}</strong></div>
                    <div style={styles.receiptRow}><span>Date / Time:</span><strong>{booking.visit_date} @ {booking.visit_time}</strong></div>
                    <div style={styles.receiptRow}><span>Amount due:</span><strong>{formatCents(booking.total_cents)}</strong></div>
                    <div style={styles.receiptRow}><span>Payment:</span><strong>{booking.payment_status}</strong></div>
                  </div>
                  {confirmation.membership && (
                    <p style={{ fontSize: '0.85rem', marginBottom: '1rem' }}>
                      Membership registered: {confirmation.membership.referenceId} ({confirmation.membership.tier})
                    </p>
                  )}
                  <div style={styles.helpfulNotes}>
                    <ShieldAlert size={18} color="var(--tin-rust)" />
                    <div>
                      <p style={styles.noteTitle}>Arrival Instructions</p>
                      <p style={styles.noteDesc}>Arrive 15 minutes early. Present this QR code or the email pass at the visitor center.</p>
                    </div>
                  </div>
                  <button type="button" className="btn-primary" onClick={() => setActivePage('home')}>Return to Homepage</button>
                </div>
              )}
            </div>

            {step < 5 && (
              <div style={styles.summarySidebar}>
                <div className="paper-card" style={styles.summaryCard}>
                  <h3 style={styles.summaryTitle}>Booking Summary</h3>
                  <div style={styles.summaryItems}>
                    <div style={styles.summaryRow}><span>{selectedEvent?.title}</span><strong>{selectedDate}</strong></div>
                    {ticketTypes.map((tt) => (quantities[tt.slug] || 0) > 0 && (
                      <div key={tt.slug} style={styles.subItem}>
                        <span>{tt.label} x{quantities[tt.slug]}</span>
                        <span>{formatCents(tt.price_cents * quantities[tt.slug])}</span>
                      </div>
                    ))}
                    {joinMembership && <div style={styles.summaryRow}><span>Individual Membership (1yr)</span><strong>$35.00</strong></div>}
                    {addDonation && <div style={styles.summaryRow}><span>Mission Donation</span><strong>{formatCents(donationCents)}</strong></div>}
                  </div>
                  <div className="ledger-divider" style={{ margin: '1rem 0' }} />
                  <div style={styles.summaryTotalRow}><span>Total Amount</span><strong style={styles.totalPrice}>{formatCents(totalCents)}</strong></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  pageContainer: { paddingBottom: '5rem' },
  headerBlock: { backgroundColor: 'var(--paper-dark)', borderBottom: '1px solid var(--kraft-tan-dark)', padding: '3.5rem 0', marginBottom: '3rem' },
  container: { maxWidth: '1200px', margin: '0 auto', padding: '0 clamp(1rem, 4vw, 1.5rem)', width: '100%', boxSizing: 'border-box' },
  pageTitle: { fontSize: 'clamp(1.75rem, 5vw, 2.8rem)', color: 'var(--koa-wood-dark)', marginBottom: '0.5rem' },
  pageSubtitle: { fontFamily: 'var(--font-body)', fontSize: '1.15rem', color: 'var(--text-muted)', maxWidth: '700px' },
  wizardLayout: { maxWidth: '1000px', margin: '0 auto' },
  tourOptions: { display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '1000px', margin: '0 auto 3rem auto' },
  tourGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.5rem' },
  tourCard: { padding: 'clamp(1.5rem, 4vw, 2.25rem)', borderRadius: '4px', display: 'flex', flexDirection: 'column', boxSizing: 'border-box', minWidth: 0 },
  tourIcon: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '52px', height: '52px', borderRadius: '50%', backgroundColor: 'var(--sand)', border: '1px solid var(--hairline)', marginBottom: '1.25rem' },
  dailyTourTitle: { fontSize: '1.5rem', color: 'var(--koa-wood)', marginBottom: '0.5rem' },
  tourDescription: { fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 },
  tourHighlight: { fontSize: '0.85rem', fontWeight: 600, color: 'var(--koa-wood)', margin: '1rem 0 1.75rem', paddingTop: '1rem', borderTop: '1px dotted var(--kraft-tan-dark)' },
  tourSpacer: { height: '1.75rem' },
  tourNotice: { display: 'flex', gap: '0.5rem', alignItems: 'flex-start', marginTop: '1rem', padding: '0.75rem', background: 'rgba(181, 101, 29, 0.08)', borderLeft: '3px solid var(--tin-rust)' },
  tourNoticeIcon: { color: 'var(--tin-rust)', flexShrink: 0, marginTop: '2px' },
  tourNoticeText: { fontSize: '0.85rem', color: 'var(--plantation-ink)', lineHeight: 1.5, margin: '0 0 0.35rem' },
  tourBtn: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', textDecoration: 'none', width: '100%', marginTop: 'auto' },
  pricingCard: { width: '100%', padding: 'clamp(1.25rem, 4vw, 2rem)', borderRadius: '4px', boxSizing: 'border-box' },
  priceList: { listStyle: 'none', padding: 0, margin: '1.25rem 0 0', display: 'flex', flexDirection: 'column' },
  priceRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '1rem', padding: '0.85rem 0', borderBottom: '1px dotted var(--kraft-tan-dark)' },
  priceLabel: { fontSize: '1rem', color: 'var(--koa-wood)', fontWeight: 600, minWidth: 0 },
  priceNote: { fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 400 },
  priceValue: { fontSize: '1.15rem', color: 'var(--tin-rust)', flexShrink: 0 },
  stepsBar: {},
  stepNode: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', fontFamily: 'var(--font-typewriter)', fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--text-muted)', flex: '0 1 auto', minWidth: 0 },
  stepNodeActive: { color: 'var(--cane-green)' },
  stepLabel: { fontSize: '0.75rem', textTransform: 'uppercase', textAlign: 'center' },
  stepLine: { height: '2px', backgroundColor: 'var(--kraft-tan-dark)', flex: '1 1 0', minWidth: '8px', transform: 'translateY(-12px)' },
  wizardGrid: {},
  mainPanel: { display: 'flex', flexDirection: 'column' },
  stepCard: { padding: 'clamp(1.25rem, 4vw, 2rem)', borderRadius: '4px', minWidth: 0 },
  stepCardTitle: { fontSize: '1.5rem', color: 'var(--koa-wood)', marginBottom: '1.5rem' },
  choiceGroup: { display: 'flex', flexDirection: 'column', gap: '1rem' },
  choiceOption: { border: '1px solid var(--kraft-tan-dark)', borderRadius: '4px', padding: '1.25rem', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: '12px', backgroundColor: 'var(--paper-light)' },
  choiceOptionSelected: { borderColor: 'var(--cane-green)', boxShadow: '0 0 0 1px var(--cane-green)', backgroundColor: '#f7faf8' },
  radioInput: { marginTop: '4px', accentColor: 'var(--cane-green)' },
  optionTitle: { fontSize: '1.15rem', color: 'var(--koa-wood)', marginBottom: '4px' },
  optionSchedule: { fontSize: '0.8rem', color: 'var(--tin-rust)', marginBottom: '4px', fontWeight: 600 },
  optionText: { fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' },
  dateTimeBlock: { marginTop: '2rem', marginBottom: '2rem' },
  subTitle: { fontSize: '1.2rem', color: 'var(--koa-wood)', marginBottom: '1rem' },
  dateGrid: {},
  datePicker: { padding: '0.75rem', border: '1px solid var(--kraft-tan-dark)', borderRadius: '4px', fontFamily: 'var(--font-typewriter)' },
  datePickerLocked: { backgroundColor: 'var(--paper-dark)', cursor: 'default' },
  timeSelector: { padding: '0.75rem', border: '1px solid var(--kraft-tan-dark)', borderRadius: '4px', fontFamily: 'var(--font-typewriter)' },
  nextBtn: { width: '100%', justifyContent: 'center', marginTop: '1rem' },
  qtyList: { display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem' },
  qtyItem: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px dotted var(--kraft-tan-dark)', paddingBottom: '1rem' },
  qtyTitle: { fontSize: '1.1rem', color: 'var(--koa-wood)', marginBottom: '2px' },
  qtyPrice: { fontSize: '0.85rem', color: 'var(--text-muted)' },
  counter: { display: 'flex', alignItems: 'center', border: '1px solid var(--kraft-tan-dark)', borderRadius: '4px', overflow: 'hidden' },
  counterBtn: { width: '36px', height: '36px', background: 'var(--paper-dark)', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontSize: '1.2rem' },
  counterVal: { width: '40px', textAlign: 'center', fontFamily: 'var(--font-typewriter)', fontWeight: 'bold' },
  btnRow: { display: 'flex', justifyContent: 'space-between', gap: '12px', marginTop: '1.5rem' },
  supportBox: { border: '1px solid var(--kraft-tan-dark)', borderRadius: '4px', padding: '1.25rem', backgroundColor: '#fffcf7', marginBottom: '1.5rem' },
  checkboxLabel: { display: 'flex', alignItems: 'flex-start', gap: '12px', cursor: 'pointer' },
  checkboxInput: { marginTop: '4px', accentColor: 'var(--cane-green)' },
  donationSelector: { display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' },
  donationBtn: { flex: 1, padding: '6px 12px', border: '1px solid var(--kraft-tan-dark)', background: 'white', cursor: 'pointer', fontFamily: 'var(--font-typewriter)' },
  donationBtnActive: { backgroundColor: 'var(--tin-rust)', color: 'white', borderColor: 'var(--tin-rust)' },
  formRow: { marginBottom: '1rem' },
  formCol: { display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '1rem' },
  formLabel: { fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--koa-wood)' },
  formInput: { padding: '0.75rem', border: '1px solid var(--kraft-tan-dark)', borderRadius: '4px', fontSize: '0.95rem' },
  pendingBox: { border: '1px solid var(--kraft-tan-dark)', padding: '1rem', borderRadius: '4px', backgroundColor: 'var(--paper-dark)', marginBottom: '1rem' },
  completeCard: { padding: '3rem 2rem', textAlign: 'center', borderRadius: '4px' },
  successIcon: { width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'var(--cane-green)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto' },
  successTitle: { fontSize: '2rem', color: 'var(--cane-green)', marginBottom: '0.75rem' },
  successText: { fontSize: '1rem', color: 'var(--text-muted)', marginBottom: '1.5rem', maxWidth: '500px', marginLeft: 'auto', marginRight: 'auto' },
  ticketReceipt: { border: '2px solid var(--koa-wood)', padding: '1.5rem', maxWidth: '450px', margin: '0 auto 2rem auto', textAlign: 'left', backgroundColor: '#fffdfb' },
  receiptRow: { display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', borderBottom: '1px dotted var(--kraft-tan-dark)', paddingBottom: '8px', marginBottom: '8px' },
  helpfulNotes: { display: 'flex', alignItems: 'flex-start', gap: '12px', backgroundColor: 'rgba(178,78,44,0.06)', borderLeft: '4px solid var(--tin-rust)', padding: '1rem', maxWidth: '450px', margin: '0 auto 2rem auto', textAlign: 'left' },
  noteTitle: { fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--tin-rust)', marginBottom: '2px' },
  noteDesc: { fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.4' },
  summarySidebar: { width: '100%' },
  summaryCard: { padding: '1.75rem', borderRadius: '4px', position: 'sticky', top: '120px' },
  summaryTitle: { fontSize: '1.3rem', color: 'var(--koa-wood)', marginBottom: '1.25rem', borderBottom: '1px solid var(--kraft-tan-dark)', paddingBottom: '4px' },
  summaryItems: { display: 'flex', flexDirection: 'column', gap: '14px' },
  summaryRow: { display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: 'bold' },
  subItem: { display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', paddingLeft: '12px' },
  summaryTotalRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' },
  totalPrice: { fontSize: '1.5rem', color: 'var(--tin-rust)' },
};
