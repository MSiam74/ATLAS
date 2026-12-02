import React, { useState } from 'react';
import {
  Bookmark,
  BookOpenCheck,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import type {
  NewsArticle,
  OneLineBrief,
  SavedItem,
} from '../lib/atlasEngine';

interface NewsViewProps {
  articles: NewsArticle[];
  oneLineBriefs: OneLineBrief[];
  interests: string[];
  showBengali: boolean;
  refreshCountdownLabel: string;
  onMarkArticleRead: (articleId: string) => void;
  onNavigateInterests: () => void;
  onSaveItem: (item: Omit<SavedItem, 'id' | 'savedAt'>) => void;
  savedTitles: Set<string>;
}

function renderHighlightedProse(content: string) {
  const parts = content.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const inner = part.slice(2, -2);
      return (
        <mark
          key={idx}
          className="bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-semibold px-1 rounded-xs"
        >
          {inner}
        </mark>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function NewsView({
  articles,
  oneLineBriefs,
  interests,
  showBengali,
  refreshCountdownLabel,
  onMarkArticleRead,
  onNavigateInterests,
  onSaveItem,
  savedTitles,
}: NewsViewProps) {
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('ALL');

  const filteredArticles =
    selectedTopicFilter === 'ALL'
      ? articles
      : articles.filter(
          (a) => a.topic.toLowerCase() === selectedTopicFilter.toLowerCase()
        );

  return (
    <div className="space-y-8" data-testid="news-view">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>Vocabulary &amp; Grammar Integrated News</span>
            <span aria-hidden="true">·</span>
            <span>{refreshCountdownLabel}</span>
            <span aria-hidden="true">·</span>
            <span>+15 Points Per Article Read</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Today&apos;s Concise News Digest (4:00 AM Ephemeral Cycle)
          </h1>
        </div>

        <button
          type="button"
          onClick={onNavigateInterests}
          className="px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition whitespace-nowrap self-start lg:self-auto cursor-pointer"
        >
          Customize News Interests ({interests.length})
        </button>
      </div>

      {/* Ephemeral 4:00 AM Memory Policy Notice */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-900/50 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-zinc-600 dark:text-zinc-400">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            <strong>4:00 AM Daily Ephemeral Feed:</strong> News is generated with today&apos;s &amp; yesterday&apos;s vocabulary and grammar when you press <strong>Teach Me Today&apos;s Lesson</strong>, and is automatically cleared at 4:00 AM unless you click <strong>Save to Saved Tab</strong>.
          </span>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSelectedTopicFilter('ALL')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
              selectedTopicFilter === 'ALL'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            All ({articles.length})
          </button>
          {Array.from(new Set(articles.map((a) => a.topic))).map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setSelectedTopicFilter(topic)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                selectedTopicFilter === topic
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Main Articles List with Bottom Vocabulary & Grammar Review */}
      <div className="space-y-6">
        {filteredArticles.map((article) => {
          const isSaved = savedTitles.has(article.title);
          return (
            <article
              key={article.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {article.topic}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{article.source}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.publishedAt}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.readTime}</span>
                  </div>
                  <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                    {article.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onMarkArticleRead(article.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                      article.isRead
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {article.isRead ? 'Read (+15 pts)' : 'Mark Read (+15 pts)'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSaveItem({
                        type: 'ARTICLE',
                        title: article.title,
                        subtitle: `${article.topic} · ${article.source}`,
                        tag: 'Rewritten News',
                        content: article.content,
                      })
                    }
                    aria-label={`Bookmark article ${article.title}`}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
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

              {/* Short, Zero-Fluff Rewritten Article Body */}
              <p className="text-base leading-relaxed text-zinc-800 dark:text-zinc-200 font-serif-editorial">
                {renderHighlightedProse(article.content)}
              </p>

              {/* Bottom of Article: All Vocabulary & Grammar Used Review */}
              <div className="pt-5 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  <BookOpenCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    End-of-Article Review: Learned Vocabulary ({article.vocabUsed.length}) &amp; Grammar Rules ({article.grammarUsed.length}) Used Above
                  </span>
                </div>

                <div className="grid md:grid-cols-2 gap-6 text-xs">
                  <div className="space-y-2">
                    <p className="font-semibold text-zinc-500 dark:text-zinc-400">
                      Target Vocabulary Integrated
                    </p>
                    <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                      {article.vocabUsed.map((vu) => (
                        <li key={vu.word} className="py-2.5 space-y-0.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-zinc-900 dark:text-zinc-100">
                              {vu.word}
                            </span>
                            <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400 font-semibold">
                              {vu.cefrTag}
                            </span>
                          </div>
                          {showBengali && (
                            <p className="text-amber-700 dark:text-amber-400">
                              {vu.bengaliMeaning}
                            </p>
                          )}
                          <p className="text-zinc-500 dark:text-zinc-400">
                            {vu.contextNote}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <p className="font-semibold text-zinc-500 dark:text-zinc-400">
                      Target Grammar Structures Integrated
                    </p>
                    <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                      {article.grammarUsed.map((gu, i) => (
                        <li key={i} className="py-2.5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-zinc-900 dark:text-zinc-100">
                              {gu.ruleTitle}
                            </span>
                            <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400 font-semibold shrink-0">
                              {gu.levelTag}
                            </span>
                          </div>
                          <p className="italic text-zinc-600 dark:text-zinc-300">
                            &ldquo;{gu.sentenceUsed}&rdquo;
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Outside-Topic & Bangladesh News Strictly in One Line */}
      <section
        aria-label="Outside-Topic and Bangladesh One-Line Briefs"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-4"
      >
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Strictly One-Line Factual Knowledge (Zero Unnecessary Info)
          </p>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            Bangladesh &amp; Outside-Topic Single-Line Briefs
          </h2>
        </div>

        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
          {oneLineBriefs.map((brief) => (
            <li
              key={brief.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                  {brief.regionOrCategory}
                </span>
                <span className="text-zinc-800 dark:text-zinc-200">{brief.headline}</span>
              </div>
              <span className="text-xs font-mono-tabular text-zinc-400 shrink-0">
                {brief.timestamp}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
