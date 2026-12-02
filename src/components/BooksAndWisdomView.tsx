import React from 'react';
import { Bookmark, Quote, Compass, CheckCircle2, Clock } from 'lucide-react';
import type { BookWisdomItem, SavedItem } from '../lib/atlasEngine';

interface BooksAndWisdomViewProps {
  dailyBook: BookWisdomItem;
  refreshCountdownLabel: string;
  onMarkBookRead: () => void;
  onSaveItem: (item: Omit<SavedItem, 'id' | 'savedAt'>) => void;
  onNavigateInterests: () => void;
  savedTitles: Set<string>;
}

export function BooksAndWisdomView({
  dailyBook,
  refreshCountdownLabel,
  onMarkBookRead,
  onSaveItem,
  onNavigateInterests,
  savedTitles,
}: BooksAndWisdomViewProps) {
  const isSaved = savedTitles.has(dailyBook.bookTitle);

  return (
    <div className="space-y-8" data-testid="books-view">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>Daily Book Knowledge &amp; Quote</span>
            <span aria-hidden="true">·</span>
            <span>{refreshCountdownLabel}</span>
            <span aria-hidden="true">·</span>
            <span>Memory-Efficient: Not stored across days unless Saved</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Today&apos;s Book Distillation, Mental Models &amp; Survival Wisdom
          </h1>
        </div>

        <button
          type="button"
          onClick={onNavigateInterests}
          className="px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition self-start lg:self-auto cursor-pointer"
        >
          Customize Book Interests
        </button>
      </div>

      {/* Ephemeral Cycle Notice */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-900/50 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            <strong>4:00 AM Ephemeral Memory Policy:</strong> Today&apos;s book synthesis is held only for the current study day ({dailyBook.dateKey}) and purged at 4:00 AM. Click <strong>Save to Saved Tab</strong> if you want to keep it permanently.
          </span>
        </div>
        <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
          {isSaved ? 'Saved Permanently in Vault' : 'Ephemeral Today-Only'}
        </span>
      </div>

      {/* Today's Single Book Knowledge Card */}
      <article className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                TODAY&apos;S CYCLE ({dailyBook.dateKey})
              </span>
              <span aria-hidden="true">·</span>
              <span>{dailyBook.category}</span>
            </div>
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {dailyBook.bookTitle}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Author: {dailyBook.bookAuthor}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onMarkBookRead}
              className={`px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                dailyBook.isRead
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {dailyBook.isRead ? 'Completed (+20 pts)' : 'Complete Reading (+20 pts)'}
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
              className={`px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                isSaved
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 border-transparent hover:opacity-90'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              {isSaved ? 'Saved in Saved Tab' : 'Save to Saved Tab'}
            </button>
          </div>
        </div>

        {/* Daily Quote Block */}
        <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 space-y-2">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Quote className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Daily Anchor Quote</span>
          </div>
          <blockquote className="font-serif-editorial italic text-lg text-zinc-900 dark:text-zinc-100 leading-relaxed">
            &ldquo;{dailyBook.quote}&rdquo;
          </blockquote>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            — {dailyBook.quoteAuthor}
          </p>
        </div>

        {/* Core Thesis */}
        <div className="space-y-1.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Core Thesis &amp; Knowledge Distillation
          </h3>
          <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            {dailyBook.coreThesis}
          </p>
        </div>

        {/* Mental Models Grid */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 grid md:grid-cols-2 gap-6">
          {dailyBook.mentalModels.map((mm) => (
            <div key={mm.title} className="space-y-1.5">
              <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {mm.title}
              </h4>
              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {mm.explanation}
              </p>
            </div>
          ))}
        </div>

        {/* Survival & Money / High-Agency Actionable Principle */}
        <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/25 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
            <Compass className="w-3.5 h-3.5" />
            <span>Practical Survival &amp; Wealth Principle</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
            {dailyBook.survivalAndMoneyPrinciple}
          </p>
        </div>
      </article>
    </div>
  );
}
