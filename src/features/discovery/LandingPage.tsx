import { useEffect, useState } from 'react';
import { PublicLayout } from '../../app/PublicLayout';
import { useAuth } from '../../app/useAuth';
import { Alert } from '../../ui/Alert';
import { Badge } from '../../ui/Badge';
import { LinkButton } from '../../ui/Button';
import { PathMonolith } from '../../ui/PathMonolith';
import './LandingPage.css';

interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

const FAQS: FaqEntry[] = [
  {
    id: 'why-account',
    question: 'Why create an account before the first courses open?',
    answer:
      'Account sign-up is live right now. Creating your account prepares your learner profile so you are ready as the course catalogue, payment plans, and tutor applications launch.',
  },
  {
    id: 'mobile-data',
    question: 'How does SkillSync keep mobile data use manageable?',
    answer:
      'Lessons are planned to display their file size in MB upfront, support lower-data video playback, and let you save lessons over Wi-Fi for offline watching (coming with the course player).',
  },
  {
    id: 'pay-in-parts',
    question: 'How will payment in parts work?',
    answer:
      'Payment in parts is coming soon. When it launches, you will see the full naira price, the exact number of parts, every payment date, and all rules clearly on the checkout screen before paying.',
  },
  {
    id: 'tutors',
    question: 'Who can teach on SkillSync?',
    answer:
      'Practitioners with real, hands-on skills to share. Tutor applications are coming soon, and every instructor and course is checked before going live.',
  },
  {
    id: 'certificates',
    question: 'How do certificates work?',
    answer:
      'Project reviews and verifiable certificates are coming soon. Instead of giving a certificate just for pressing play, you complete the lessons and pass a human project review first.',
  },
];

const PATH_STAGES = [
  {
    number: '01',
    title: 'Learn',
    status: 'Courses coming soon',
    description:
      'Follow short, structured video lessons designed to stay clear and readable on a phone screen without wasting data.',
  },
  {
    number: '02',
    title: 'Practise',
    status: 'Built into each course',
    description:
      'Apply each lesson through guided workshop tasks so you build real confidence with the tools of the trade.',
  },
  {
    number: '03',
    title: 'Prove',
    status: 'Coming soon',
    description:
      'Submit your finished work for a human reviewer to check against clear standards and send written feedback.',
  },
  {
    number: '04',
    title: 'Earn',
    status: 'Coming soon',
    description:
      'Once your lessons and project review are complete, receive a SkillSync certificate with a public verification code.',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQS[0].id);

  useEffect(() => {
    document.title = 'SkillSync — Learn practical skills with a clear path';
  }, []);

  const toggleFaq = (id: string) => {
    setOpenFaqId((current) => (current === id ? null : id));
  };

  return (
    <PublicLayout>
      {isAuthenticated && (
        <div className="container landing-signed-in-banner">
          <Alert tone="success" title="You are signed in">
            Your SkillSync account is ready. Courses and your learner dashboard are launching soon.
          </Alert>
        </div>
      )}

      {/* 1. First screen: strong headline, one main button, and the Path */}
      <section className="landing-hero" aria-labelledby="hero-heading">
        <div className="container landing-hero__grid">
          <div className="landing-hero__copy">
            <div className="landing-hero__badge">
              <Badge tone="amber">Clear path to practical skills</Badge>
            </div>

            <h1 id="hero-heading" className="landing-hero__title">
              Learn a real skill. Prove it with your work.
            </h1>

            <p className="landing-hero__lead">
              Short lessons built for mobile data, hands-on practice, a human-reviewed project, and a verifiable certificate — all in one steady path.
            </p>

            <div className="landing-hero__actions">
              <LinkButton to="/register" variant="primary" className="landing-hero__cta">
                Create account
              </LinkButton>
              <a href="#how-it-works" className="landing-hero__secondary-link">
                See how the Path works
              </a>
            </div>
          </div>

          <div className="landing-hero__visual">
            <PathMonolith />
          </div>
        </div>
      </section>

      {/* 2. How the Path works */}
      <section
        id="how-it-works"
        className="landing-section"
        aria-labelledby="how-it-works-heading"
      >
        <div className="container">
          <header className="section-header">
            <div className="section-header__badge">
              <Badge tone="teal">The Path</Badge>
            </div>
            <h2 id="how-it-works-heading">How the Path works</h2>
            <p className="section-header__lead">
              You always know where you are and what comes next — from your first lesson to proof of skill.
            </p>
          </header>

          <ol className="path-stages">
            {PATH_STAGES.map((stage) => (
              <li key={stage.number} className="path-stage">
                <span className="path-stage__marker" aria-hidden="true">
                  {stage.number}
                </span>
                <div className="path-stage__card">
                  <div className="path-stage__top">
                    <h3 className="path-stage__title">{stage.title}</h3>
                    <Badge tone="amber">{stage.status}</Badge>
                  </div>
                  <p className="path-stage__body">{stage.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. How payment in parts will work */}
      <section
        id="payment-in-parts"
        className="landing-section landing-section--surface"
        aria-labelledby="payment-heading"
      >
        <div className="container payment-grid">
          <div>
            <div className="section-header__badge">
              <Badge tone="amber">Coming soon</Badge>
            </div>
            <h2 id="payment-heading">How payment in parts will work</h2>
            <p className="section-header__lead">
              Payment in parts is coming soon so learners can pay in naira without carrying the whole fee upfront.
            </p>

            <ul className="payment-points">
              <li>
                <svg
                  className="payment-points__icon"
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M8.2 14.2L4 10l1.4-1.4 2.8 2.8 6.4-6.4L16 6.4l-7.8 7.8z" />
                </svg>
                <span>Choose between paying once or paying in scheduled parts on eligible courses.</span>
              </li>
              <li>
                <svg
                  className="payment-points__icon"
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M8.2 14.2L4 10l1.4-1.4 2.8 2.8 6.4-6.4L16 6.4l-7.8 7.8z" />
                </svg>
                <span>Every payment date, part amount, and course access rule is shown before you pay.</span>
              </li>
              <li>
                <svg
                  className="payment-points__icon"
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M8.2 14.2L4 10l1.4-1.4 2.8 2.8 6.4-6.4L16 6.4l-7.8 7.8z" />
                </svg>
                <span>Card details are handled by our payment partner — SkillSync never stores your card.</span>
              </li>
            </ul>
          </div>

          <aside className="payment-example-card" aria-label="Example payment plan illustration">
            <div className="payment-example-card__header">
              <Badge tone="amber">Example only · Coming soon</Badge>
            </div>
            <h3 className="payment-example-card__title">
              Example: splitting a ₦20,000 course fee
            </h3>

            <div className="payment-options">
              <div className="payment-option">
                <span className="payment-option__label">Pay once (example)</span>
                <span className="payment-option__amount">₦20,000</span>
                <p className="payment-option__detail">One payment, nothing left to track.</p>
              </div>
              <div className="payment-option payment-option--parts">
                <span className="payment-option__label">Pay in parts (example)</span>
                <span className="payment-option__amount">₦5,000 × 4</span>
                <p className="payment-option__detail">Example 4-part naira schedule.</p>
              </div>
            </div>

            <p className="payment-example-card__disclaimer">
              Example only — not an active course price. Exact prices, part counts, and schedule rules will be confirmed when payment in parts launches.
            </p>
          </aside>
        </div>
      </section>

      {/* 4. Section for tutors */}
      <section id="for-tutors" className="tutors-band" aria-labelledby="tutors-heading">
        <div className="container">
          <div className="tutors-panel">
            <div className="tutors-panel__grid">
              <div>
                <Badge tone="amber">Tutor onboarding · Coming soon</Badge>
                <h2 id="tutors-heading" className="tutors-panel__title">
                  Teach what you practise every day
                </h2>
                <p className="tutors-panel__lead">
                  SkillSync is designed for experienced Nigerian practitioners, workshop leads, and technical trainers who want learners to leave with real proof — not just completed videos.
                </p>
                <LinkButton to="/register" variant="on-dark">
                  Create account
                </LinkButton>
              </div>

              <ul className="tutors-list">
                <li className="tutors-list__item">
                  <span className="tutors-list__heading">Clear course structure</span>
                  <p className="tutors-list__text">
                    Organise lessons into sections, mark a free preview lesson, and set one practical final project.
                  </p>
                </li>
                <li className="tutors-list__item">
                  <span className="tutors-list__heading">Checked for trust</span>
                  <p className="tutors-list__text">
                    Instructor applications and courses are reviewed by the SkillSync team before going live.
                  </p>
                </li>
                <li className="tutors-list__item">
                  <span className="tutors-list__heading">Direct naira payouts</span>
                  <p className="tutors-list__text">
                    Track sales and request payouts in naira once instructor tools open.
                  </p>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Questions and answers */}
      <section
        id="questions"
        className="landing-section"
        aria-labelledby="questions-heading"
      >
        <div className="container">
          <header className="section-header">
            <h2 id="questions-heading">Questions and answers</h2>
            <p className="section-header__lead">
              Plain answers about how SkillSync works and what is launching next.
            </p>
          </header>

          <div className="faq-accordion">
            {FAQS.map((item) => {
              const isOpen = openFaqId === item.id;
              const panelId = `faq-panel-${item.id}`;
              return (
                <div key={item.id} className="faq-item">
                  <h3 className="faq-item__heading">
                    <button
                      type="button"
                      className="faq-item__trigger"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleFaq(item.id)}
                    >
                      <span className="faq-item__question">{item.question}</span>
                      <span className="faq-item__state">
                        {isOpen ? 'Open' : 'Closed'}
                      </span>
                    </button>
                  </h3>

                  {isOpen && (
                    <div id={panelId} className="faq-item__panel">
                      <p className="faq-item__answer">{item.answer}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
