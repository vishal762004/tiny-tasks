import { useEffect, useState } from 'react';
import { Quote } from 'lucide-react';
import { dailyQuotes, getDailyQuote, loadDailyQuotes } from '../data/dailyQuotes';

export default function DailyQuote({ userId, variant = 'mobile' }) {
  const [today, setToday] = useState(() => new Date());
  const [collection, setCollection] = useState(dailyQuotes);
  const quote = getDailyQuote(today, userId, collection);
  const isSidebar = variant === 'sidebar';

  useEffect(() => {
    let active = true;
    loadDailyQuotes().then((quotes) => {
      if (active) setCollection(quotes);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const now = new Date();
      setToday((current) => (
        current.getFullYear() === now.getFullYear()
        && current.getMonth() === now.getMonth()
        && current.getDate() === now.getDate()
          ? current
          : now
      ));
    }, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <section
      aria-label="A thought for today"
      className={`workspace-daily-quote ${isSidebar ? 'workspace-daily-quote-sidebar' : 'workspace-daily-quote-mobile'}`}
      data-testid={isSidebar ? 'daily-quote-sidebar' : 'daily-quote-mobile'}
    >
      <div className="workspace-daily-quote-heading">
        <span className="workspace-daily-quote-icon" aria-hidden="true">
          <Quote className="size-[17px]" />
        </span>
        <p>Today's thought</p>
      </div>

      <div
        className="workspace-daily-quote-scroll"
        data-testid="daily-quote-scroll-area"
        tabIndex={0}
        aria-label="Scroll to read the full daily quotation"
      >
        <blockquote className="workspace-daily-quote-text">
          “{quote.text}”
        </blockquote>
      </div>

      <footer className="workspace-daily-quote-footer">
        <p className="workspace-daily-quote-author">— {quote.author}</p>

      </footer>
    </section>
  );
}
