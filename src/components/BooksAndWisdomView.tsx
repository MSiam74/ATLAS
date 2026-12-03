import React from 'react';
import { Bookmark, Quote, Compass, CheckCircle2, BookOpen } from 'lucide-react';
import type { BookWisdomItem, SavedItem } from '../lib/atlasEngine';

interface BooksAndWisdomViewProps {
  dailyBook: BookWisdomItem;
  previousBooks?: BookWisdomItem[];
  refreshCountdownLabel: string;
  onMarkBookRead: () => void;
  onSaveItem: (item: Omit<SavedItem, 'id' | 'savedAt'>) => void;
  onNavigateInterests: () => void;
  savedTitles: Set<string>;
}

export function BooksAndWisdomView({
  dailyBook,
  previousBooks = [],
  onMarkBookRead,
  onSaveItem,
  onNavigateInterests,
  savedTitles,
}: BooksAndWisdomViewProps) {
  const isSaved = savedTitles.has(dailyBook.bookTitle);

  return (
    <div className="w-full space-y-5" data-testid="books-view">
      {/* Concise 1-Word Header */}
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Books
          </h1>
        </div>

        <button
          type="button"
          onClick={onNavigateInterests}
          className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
        >
          Interests
        </button>
      </div>

      {/* Today's Single Book Knowledge Card */}
      <article className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                {dailyBook.dateKey}
              </span>
              <span aria-hidden="true">·</span>
              <span>{dailyBook.category}</span>
            </div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
              {dailyBook.bookTitle}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {dailyBook.bookAuthor}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onMarkBookRead}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                dailyBook.isRead
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {dailyBook.isRead ? 'Done' : '+20 pts'}
            </button>

            <button
              type="button"
              onClick={() =>
                onSaveItem({
                  type: 'BOOK',
                  title: dailyBook.bookTitle,
                  subtitle: `${dailyBook.bookAuthor} · ${dailyBook.category}`,
                  tag: 'Book Wisdom',
                  content: `"${dailyBook.quote}" — ${dailyBook.coreThesis} | Principle: ${dailyBook.survivalAndMoneyPrinciple}`,
                })
              }
              aria-label={`Bookmark ${dailyBook.bookTitle}`}
              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                isSaved
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
              }`}
            >
              <Bookmark className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Daily Quote Block */}
        <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 space-y-2">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Quote className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Quote</span>
          </div>
          <blockquote className="font-serif-editorial italic text-base text-zinc-900 dark:text-zinc-100 leading-relaxed">
            &ldquo;{dailyBook.quote}&rdquo;
          </blockquote>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            — {dailyBook.quoteAuthor}
          </p>
        </div>

        {/* Summary */}
        <div className="space-y-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Summary
          </h3>
          <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            {dailyBook.coreThesis}
          </p>
        </div>

        {/* Models Grid */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 grid md:grid-cols-2 gap-5">
          {dailyBook.mentalModels.map((mm) => (
            <div key={mm.title} className="space-y-1">
              <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                {mm.title}
              </h4>
              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {mm.explanation}
              </p>
            </div>
          ))}
        </div>

        {/* Principle */}
        <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <Compass className="w-3.5 h-3.5" />
            <span>Principle</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
            {dailyBook.survivalAndMoneyPrinciple}
          </p>
        </div>
      </article>

      {/* Previous Synced Books Today */}
      {previousBooks.length > 0 && (
        <section
          aria-label="Previous Synced Books"
          data-testid="books-previous-section"
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-3"
        >
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Previous ({previousBooks.length})
          </h2>
          <div className="space-y-3">
            {previousBooks.map((b) => (
              <div
                key={b.id}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-xs font-mono-tabular text-emerald-700 dark:text-emerald-400">
                    {b.dateKey} · {b.category}
                  </p>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {b.bookTitle} — {b.bookAuthor}
                  </h3>
                  <p className="text-xs italic text-zinc-600 dark:text-zinc-300">
                    &ldquo;{b.quote}&rdquo;
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onSaveItem({
                      type: 'BOOK',
                      title: b.bookTitle,
                      subtitle: `${b.bookAuthor} · ${b.category}`,
                      tag: 'Book Wisdom',
                      content: `"${b.quote}" — ${b.coreThesis}`,
                    })
                  }
                  className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 cursor-pointer shrink-0"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
