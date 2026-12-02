import React, { useState } from 'react';
import {
  Plus,
  Check,
  GraduationCap,
  Newspaper,
  FlaskConical,
  BookOpen,
  Save,
} from 'lucide-react';
import type { DomainInterests } from '../lib/atlasEngine';

interface InterestsViewProps {
  domainInterests: DomainInterests;
  onSaveDomainInterests: (updated: DomainInterests) => void;
  onTriggerTeachMe: () => void;
}

const PRESET_OPTIONS: Record<keyof Omit<DomainInterests, 'customNote'>, string[]> = {
  academy: [
    'IELTS Academic Task 2 Synthesis',
    'AI Governance & Ethics',
    'Macroeconomic Policy',
    'Empirical Scientific Inquiry',
    'Geopolitical Diplomacy',
    'Cognitive Psychology & Epistemology',
    'Climate & Energy Infrastructure',
  ],
  news: [
    'Artificial Intelligence',
    'Mathematics',
    'Geopolitics',
    'Finance & Economics',
    'Cybersecurity & Systems',
    'Theoretical Physics',
    'Biotechnology & Longevity',
  ],
  research: [
    'AI Agent Sandbox Containment & Scheming',
    'Automated Theorem Proving & Combinatorics',
    'Test-Time Compute Scaling',
    'Neuro-Symbolic Mathematics',
    'Distributed Systems & Cryptography',
    'Quantitative Game Theory',
  ],
  books: [
    'Antifragility & Tail-Risk Survival',
    'Permissionless Leverage & Wealth Creation',
    'Cognitive Biases & Quantitative Decision Theory',
    'High-Agency Execution & Mental Models',
    'Stoic Resilience & Strategic Thinking',
    'History of Science & Epistemology',
  ],
};

export function InterestsView({
  domainInterests,
  onSaveDomainInterests,
  onTriggerTeachMe,
}: InterestsViewProps) {
  const [draft, setDraft] = useState<DomainInterests>(domainInterests);
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({
    academy: '',
    news: '',
    research: '',
    books: '',
  });

  const toggleTag = (domain: keyof Omit<DomainInterests, 'customNote'>, tag: string) => {
    const list = draft[domain] || [];
    const exists = list.includes(tag);
    const nextList = exists ? list.filter((t) => t !== tag) : [...list, tag];
    if (nextList.length === 0) return;
    const nextDraft = { ...draft, [domain]: nextList };
    setDraft(nextDraft);
    onSaveDomainInterests(nextDraft);
  };

  const handleAddCustomTag = (
    e: React.FormEvent,
    domain: keyof Omit<DomainInterests, 'customNote'>
  ) => {
    e.preventDefault();
    const val = (customInputs[domain] || '').trim();
    if (!val) return;
    const list = draft[domain] || [];
    if (!list.includes(val)) {
      const nextDraft = { ...draft, [domain]: [...list, val] };
      setDraft(nextDraft);
      onSaveDomainInterests(nextDraft);
    }
    setCustomInputs((prev) => ({ ...prev, [domain]: '' }));
  };

  const sections: {
    key: keyof Omit<DomainInterests, 'customNote'>;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      key: 'academy',
      title: '1. English Academy Generation Interests',
      subtitle:
        'Guides the academic themes of your daily 5 Vocabulary words, 5 Grammar example sentences, and 10 Exercises.',
      icon: GraduationCap,
    },
    {
      key: 'news',
      title: '2. Rewritten News Digest Interests',
      subtitle:
        'Selects which topics receive full vocabulary-and-grammar rewritten articles (refreshed daily at 4:00 AM). Outside topics appear as 1-line briefs.',
      icon: Newspaper,
    },
    {
      key: 'research',
      title: '3. Weekly Research Paper Interests (2 Papers / Week)',
      subtitle:
        'Determines the 2 weekly arXiv research papers (including AI sandbox safety, rogue-agent evaluations, and pure mathematics).',
      icon: FlaskConical,
    },
    {
      key: 'books',
      title: '4. Daily Books, Quotes & Survival/Wealth Interests',
      subtitle:
        'Shapes the daily book distillation, mental models, and practical financial/survival principles generated at 4:00 AM.',
      icon: BookOpen,
    },
  ];

  return (
    <div className="space-y-8" data-testid="interests-view">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>Personalization Engine</span>
            <span aria-hidden="true">·</span>
            <span>Feeds Gemini 4:00 AM Daily Generation Cycle</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Custom Interests for Academy, News, Research &amp; Books
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            onSaveDomainInterests(draft);
            onTriggerTeachMe();
          }}
          className="px-4 py-2.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition flex items-center gap-2 whitespace-nowrap self-start lg:self-auto cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          Save Interests &amp; Teach Me Today&apos;s Lesson
        </button>
      </div>

      {/* 4 Domain Interest Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        {sections.map(({ key, title, subtitle, icon: Icon }) => {
          const activeList = draft[key] || [];
          const allOptions = Array.from(new Set([...PRESET_OPTIONS[key], ...activeList]));

          return (
            <section
              key={key}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                        {title}
                      </h2>
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      {subtitle}
                    </p>
                  </div>
                  <span className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                    {activeList.length} selected
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {allOptions.map((tag) => {
                    const isSelected = activeList.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(key, tag)}
                        aria-pressed={isSelected}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                          isSelected
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-semibold'
                            : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form
                onSubmit={(e) => handleAddCustomTag(e, key)}
                className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center gap-2"
              >
                <label htmlFor={`add-interest-${key}`} className="sr-only">
                  Add custom interest for {title}
                </label>
                <input
                  id={`add-interest-${key}`}
                  type="text"
                  value={customInputs[key] || ''}
                  onChange={(e) =>
                    setCustomInputs((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  placeholder={`Add custom ${key} topic...`}
                  className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </form>
            </section>
          );
        })}
      </div>

      {/* Custom Generation Directive for Gemini */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Custom Generation Focus Directive (Sent to Gemini at 4:00 AM / Teach Me)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Specify any extra stylistic goals, IELTS target band, or real-world contexts you want woven into your daily generation.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSaveDomainInterests(draft)}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition cursor-pointer"
          >
            Save Directive
          </button>
        </div>
        <textarea
          rows={2}
          aria-label="Custom Generation Focus Directive"
          value={draft.customNote}
          onChange={(e) => setDraft({ ...draft, customNote: e.target.value })}
          className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-3 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
        />
      </section>
    </div>
  );
}
