import React, { useState, useEffect } from 'react';
import { analyzeAtsSync, AtsAnalysisResult } from '../services/atsEngine';
import { suggestKeywordBullet, suggestKeywordBullets3Angles } from '../services/geminiService';
import { BulletAngleSuggestion } from '../types';
import { useAuth } from '../services/auth';
import { SparklesIcon, CopyIcon, CheckIcon, ChevronDownIcon, RegenerateIcon, SpinnerIcon } from './icons';

function buildVariedPhrasingOptions(kw: string): string[] {
  const lower = kw.toLowerCase();

  if (/(tableau|power bi|excel|looker|analytics|reporting|dashboard|kpi|metrics|bi|visualization)/.test(lower)) {
    return [
      `Built interactive ${kw} reporting views to track quality trends, throughput, and operational KPIs across recurring cycles.`,
      `Synthesized stakeholder metrics using ${kw}, turning raw pipeline outputs into clear decision-ready dashboards.`,
      `Automated recurring performance summaries with ${kw} to surface data anomalies and guide workflow improvements.`,
      `Partnered with cross-functional leads to standardize ${kw} reporting definitions and improve visibility into delivery targets.`,
    ];
  }

  if (/(sql|postgres|mysql|mongo|nosql|bigquery|snowflake|database|query|etl|warehouse|pipeline)/.test(lower)) {
    return [
      `Queried and validated structured datasets with ${kw} to reconcile schema outputs and support downstream processing.`,
      `Optimized ${kw} queries and data validation checks to accelerate comparison workflows and maintain high data integrity.`,
      `Designed reliable ${kw} data-extraction routines to prepare clean, analysis-ready inputs for production pipelines.`,
      `Audited multi-source records using ${kw}, resolving edge-case discrepancies prior to stage handoff.`,
    ];
  }

  if (/(python|pandas|numpy|scikit|ml|ai|llm|prompt|nlp|model|pytorch|tensorflow|eval|regression)/.test(lower)) {
    return [
      `Applied ${kw} in structured evaluation and modeling workflows, improving output consistency and validation rigor.`,
      `Integrated ${kw} techniques into annotation and model-assessment pipelines to identify failure modes early.`,
      `Developed reproducible ${kw} workflows with strict validation checks to safeguard data quality and generalization.`,
      `Leveraged ${kw} to benchmark model outputs and refine evaluation criteria against target quality bars.`,
    ];
  }

  if (/(aws|gcp|azure|docker|kubernetes|k8s|ci\/cd|github|vercel|terraform|linux|cloud|deploy)/.test(lower)) {
    return [
      `Streamlined release workflows using ${kw}, improving deployment reliability and environment parity across builds.`,
      `Configured ${kw} automation to enforce repeatable validation checks on every code and pipeline update.`,
      `Maintained production services backed by ${kw} tooling, minimizing manual release steps and turnaround friction.`,
      `Standardized build and operational workflows with ${kw} to support dependable, low-overhead delivery.`,
    ];
  }

  if (/(test|pytest|vitest|jest|qa|playwright|cypress|unit|integration|validation)/.test(lower)) {
    return [
      `Expanded automated ${kw} coverage around critical parsing and API paths to catch regressions before release.`,
      `Implemented repeatable ${kw} checks validating input edge cases, schema contracts, and boundary conditions.`,
      `Embedded ${kw} verification into regular development workflows to uphold release stability and defect prevention.`,
      `Executed root-cause triage supported by ${kw} suites, systematically closing recurring quality gaps.`,
    ];
  }

  if (/(react|next|typescript|javascript|tailwind|html|css|ui|ux|frontend|api|rest|fastapi|node|express)/.test(lower)) {
    return [
      `Engineered responsive, modular workflows using ${kw}, improving usability, turnaround time, and maintainability.`,
      `Implemented clean ${kw} components backed by strict input validation and predictable state management.`,
      `Collaborated with engineering stakeholders to ship ${kw} enhancements that reduced operator friction and error rates.`,
      `Built and documented ${kw} interfaces connecting backend data pipelines cleanly with end-user workflows.`,
    ];
  }

  return [
    `Applied ${kw} across day-to-day production workflows, contributing directly to measurable quality and throughput gains.`,
    `Integrated ${kw} practices into team deliverables to strengthen consistency, traceability, and execution speed.`,
    `Demonstrated hands-on proficiency with ${kw} while collaborating across technical and operational stakeholders.`,
    `Leveraged ${kw} to standardize repeatable processes and support verifiable project outcomes.`,
  ];
}

interface AtsScoreCardProps {
  resumeText: string;
  jobText: string;
  onInjectPhrase?: (keyword: string, phrase: string) => void;
}

export const AtsScoreCard: React.FC<AtsScoreCardProps> = ({
  resumeText,
  jobText,
  onInjectPhrase,
}) => {
  const { isAuthenticated, getValidToken } = useAuth();
  const [analysis, setAnalysis] = useState<AtsAnalysisResult | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [selectedKeyword, setSelectedKeyword] = useState<string | null>(null);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [editablePhrase, setEditablePhrase] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiMode, setAiMode] = useState<'single' | 'multi' | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [angleOptions, setAngleOptions] = useState<BulletAngleSuggestion[]>([]);
  const [copiedKeyword, setCopiedKeyword] = useState<string | null>(null);
  const [injectedKeyword, setInjectedKeyword] = useState<string | null>(null);
  const [baselineScore, setBaselineScore] = useState<number | null>(null);

  // Reset baseline score delta when target job text changes or resume is cleared
  useEffect(() => {
    setBaselineScore(null);
  }, [jobText]);
  useEffect(() => {
    if (!resumeText.trim()) setBaselineScore(null);
  }, [resumeText]);

  const selectKeyword = (kw: string | null) => {
    setSelectedKeyword(kw);
    setAiError(null);
    setAngleOptions([]);
    if (kw) {
      const options = buildVariedPhrasingOptions(kw);
      setPhraseIndex(0);
      setEditablePhrase(options[0]);
    } else {
      setEditablePhrase('');
    }
  };

  const handleCyclePhrasing = () => {
    if (!selectedKeyword) return;
    const options = buildVariedPhrasingOptions(selectedKeyword);
    const nextIdx = (phraseIndex + 1) % options.length;
    setPhraseIndex(nextIdx);
    setEditablePhrase(options[nextIdx]);
    setAiError(null);
  };

  const handleAiTailor = async () => {
    if (!selectedKeyword) return;
    const token = getValidToken();
    if (!isAuthenticated || !token) {
      setAiError('Sign in with Google to tailor with AI, or cycle varied styles offline.');
      return;
    }

    setIsGeneratingAi(true);
    setAiMode('single');
    setAiError(null);
    try {
      const generated = await suggestKeywordBullet(selectedKeyword, resumeText, jobText, token);
      setEditablePhrase(generated);
    } catch (err) {
      const options = buildVariedPhrasingOptions(selectedKeyword);
      const nextIdx = (phraseIndex + 1) % options.length;
      setPhraseIndex(nextIdx);
      setEditablePhrase(options[nextIdx]);
      const errMsg = err instanceof Error ? err.message : 'Could not tailor bullet right now.';
      setAiError(`${errMsg} (Applied domain-tailored style above — click to cycle or retry).`);
    } finally {
      setIsGeneratingAi(false);
      setAiMode(null);
    }
  };

  const handleMultiAngles = async () => {
    if (!selectedKeyword) return;
    const token = getValidToken();
    if (!isAuthenticated || !token) {
      setAiError('Sign in with Google to generate 3 AI bullet angles.');
      return;
    }
    setIsGeneratingAi(true);
    setAiMode('multi');
    setAiError(null);
    try {
      const angles = await suggestKeywordBullets3Angles(selectedKeyword, resumeText, jobText, token);
      setAngleOptions(angles);
      if (angles[0]?.text) setEditablePhrase(angles[0].text);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not generate 3 angles right now.');
    } finally {
      setIsGeneratingAi(false);
      setAiMode(null);
    }
  };

  const handleCopyPhrase = async (kw: string) => {
    const phrase = editablePhrase.trim() || buildVariedPhrasingOptions(kw)[0];
    try {
      await navigator.clipboard.writeText(phrase);
      setCopiedKeyword(kw);
      setTimeout(() => setCopiedKeyword(null), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const handleInjectPhrase = (kw: string) => {
    if (!onInjectPhrase) return;
    const phrase = editablePhrase.trim() || buildVariedPhrasingOptions(kw)[0];
    if (!phrase) return;
    if (baselineScore === null && analysis) {
      setBaselineScore(analysis.score);
    }
    onInjectPhrase(kw, phrase);
    setInjectedKeyword(kw);
    setTimeout(() => {
      setInjectedKeyword(null);
      selectKeyword(null);
    }, 1200);
  };

  useEffect(() => {
    if (!resumeText.trim() || !jobText.trim()) {
      setAnalysis(null);
      return;
    }

    // Debounced real-time analysis
    const timer = setTimeout(() => {
      const result = analyzeAtsSync(resumeText, jobText);
      setAnalysis(result);
    }, 150);

    return () => clearTimeout(timer);
  }, [resumeText, jobText]);

  if (!analysis || analysis.score === 0) {
    return null;
  }

  const isHigh = analysis.score >= 80;
  const isMedium = analysis.score >= 60;

  const scoreBadgeColor = isHigh
    ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/30'
    : isMedium
    ? 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/30'
    : 'text-stone-700 dark:text-stone-300 bg-stone-500/10 border-stone-500/30';

  return (
    <div className="double-bezel">
      <div className="double-bezel-inner p-4 sm:p-5 space-y-3.5">
        {/* Header row: responsive stack on mobile, horizontal on tablet/desktop */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:w-auto">
            {/* Eyebrow & Rust AST Engine Badge */}
            <div className="flex items-center justify-between sm:justify-start gap-2 mb-1.5 flex-wrap">
              <span className="font-mono text-[10px] tracking-widest uppercase text-amber-700 dark:text-amber-400 font-bold">
                Intelligence · ATS Match
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[9.5px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 dark:bg-amber-400/10 text-amber-800 dark:text-amber-300 border border-amber-500/25 dark:border-amber-400/20 shadow-2xs">
                <span className="text-amber-600 dark:text-amber-400 font-bold">⚡</span> Rust AST Engine
              </span>
            </div>

            <h3 className="text-sm sm:text-base font-bold tracking-tight text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 flex-shrink-0" />
              ATS Keyword Alignment & Metrics
            </h3>
          </div>

          {/* Action Row: Score Badge + Inspect Keywords Toggle (aligned and balanced on mobile) */}
          <div className="flex items-center justify-between sm:justify-end gap-2.5 w-full sm:w-auto pt-1 sm:pt-0">
            <div className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 shadow-2xs ${scoreBadgeColor}`}>
              {baselineScore !== null && analysis.score > baselineScore ? (
                <span className="text-xs sm:text-sm font-extrabold tabular-nums inline-flex items-center gap-1">
                  <span className="opacity-65 line-through">{baselineScore}%</span>
                  <span>→ {analysis.score}%</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                    +{analysis.score - baselineScore}%
                  </span>
                </span>
              ) : (
                <span className="text-sm sm:text-base font-extrabold tabular-nums">{analysis.score}%</span>
              )}
              <span className="text-[11px] font-sans font-medium tracking-normal opacity-90">
                {analysis.match_grade}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              aria-expanded={expanded}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:text-stone-900 dark:hover:text-stone-50 px-3 py-1.5 rounded-xl border border-stone-300/90 dark:border-stone-700 bg-white dark:bg-stone-800/90 hover:bg-stone-50 dark:hover:bg-stone-700/80 active:scale-95 transition-all shadow-xs"
            >
              <span>{expanded ? 'Collapse' : 'Inspect Keywords'}</span>
              <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {/* Quick summary chips row */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600 dark:text-stone-400 pt-0.5 tabular-nums">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100/90 dark:bg-stone-900/80 border border-stone-200/70 dark:border-stone-800 font-mono text-[10.5px] sm:text-[11px]">
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">✓</span>
            {analysis.matched_keywords.length} matched terms
          </span>

          {analysis.missing_keywords.length > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100/90 dark:bg-stone-900/80 border border-stone-200/70 dark:border-stone-800 font-mono text-[10.5px] sm:text-[11px]">
              <span className="text-amber-600 dark:text-amber-400 font-bold">+</span>
              {analysis.missing_keywords.length} missing from resume
            </span>
          )}

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100/90 dark:bg-stone-900/80 border border-stone-200/70 dark:border-stone-800 font-mono text-[10.5px] sm:text-[11px]">
            <SparklesIcon className="w-3 h-3 text-amber-500" />
            {analysis.quantifiable_metrics_count} quantifiable metrics
          </span>

          {typeof analysis.semantic_score === 'number' && analysis.semantic_score > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-800/60 font-mono text-[10.5px] sm:text-[11px] text-sky-800 dark:text-sky-300">
              Semantic fit: {analysis.semantic_score}%
            </span>
          )}
        </div>

        {/* Expandable keyword breakdown */}
        {expanded && (
          <div className="pt-3 border-t border-stone-200/80 dark:border-stone-800/80 space-y-3.5 text-xs">
            {/* Matched keywords */}
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5 font-semibold tabular-nums">
                Matched Target Keywords ({analysis.matched_keywords.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {analysis.matched_keywords.map((kw) => (
                  <span
                    key={kw}
                    className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/25 font-mono text-[11px]"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>

            {/* Missing keywords with interactive Alignment Injector */}
            {analysis.missing_keywords.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 font-semibold">
                    Missing Keywords · Tap chip to inject phrasing
                  </span>
                  <span className="text-[10px] text-stone-500 dark:text-stone-400 font-mono tabular-nums">
                    {analysis.missing_keywords.length} recommendations
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {analysis.missing_keywords.map((kw) => {
                    const isSelected = selectedKeyword === kw;
                    return (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => selectKeyword(isSelected ? null : kw)}
                        title="Click to tailor or inject bullet phrasing"
                        className={`px-2 py-0.5 rounded-md font-mono text-[11px] transition-all cursor-pointer flex items-center gap-1 select-none ${
                          isSelected
                            ? 'bg-amber-600 text-stone-950 font-bold ring-2 ring-amber-500/50 shadow-xs scale-105'
                            : 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/25 hover:bg-amber-500/20 active:scale-95'
                        }`}
                      >
                        <span>+{kw}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Alignment Injector Phrasing Drawer */}
                {selectedKeyword && (
                  <div className="p-3 sm:p-3.5 rounded-xl border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-150 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase font-bold tracking-wider text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                        <SparklesIcon className="w-3 h-3 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                        Alignment Injector · <span className="underline decoration-amber-500/60 underline-offset-2 break-all">{selectedKeyword}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => selectKeyword(null)}
                        className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 text-xs px-1.5 py-0.5 rounded transition-colors"
                        aria-label="Close phrasing suggestion"
                      >
                        ✕
                      </button>
                    </div>

                    <textarea
                      rows={2}
                      value={editablePhrase}
                      onChange={(e) => setEditablePhrase(e.target.value)}
                      disabled={isGeneratingAi}
                      className="w-full text-[11.5px] sm:text-[12px] text-stone-800 dark:text-stone-200 leading-relaxed bg-white/85 dark:bg-stone-900/75 p-2.5 sm:p-3 rounded-lg border border-amber-200/70 dark:border-amber-800/60 focus:outline-none focus:ring-2 focus:ring-amber-500/40 resize-none"
                    />

                    {aiError && (
                      <p className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">{aiError}</p>
                    )}

                    {angleOptions.length > 0 && (
                      <div className="grid grid-cols-1 gap-1.5">
                        {angleOptions.map((opt) => (
                          <button
                            key={opt.angle}
                            type="button"
                            onClick={() => setEditablePhrase(opt.text)}
                            className={`text-left p-2 rounded-lg border text-[11px] leading-snug transition-colors ${
                              editablePhrase === opt.text
                                ? 'border-amber-500 bg-amber-100/70 dark:bg-amber-900/40 text-stone-900 dark:text-stone-100'
                                : 'border-stone-200 dark:border-stone-800 bg-white/70 dark:bg-stone-900/60 text-stone-600 dark:text-stone-300 hover:border-amber-400'
                            }`}
                          >
                            <span className="block text-[9.5px] font-mono uppercase tracking-wider font-bold text-amber-800 dark:text-amber-300 mb-0.5">
                              {opt.angle}
                            </span>
                            {opt.text}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                      <div className="grid grid-cols-3 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={handleCyclePhrasing}
                          disabled={isGeneratingAi}
                          className="inline-flex items-center justify-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 bg-white/80 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800 transition-colors shadow-2xs cursor-pointer whitespace-nowrap"
                          title="Cycle through varied phrasing styles"
                        >
                          <RegenerateIcon className="w-3 h-3 text-stone-500 flex-shrink-0" />
                          <span>Cycle</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleAiTailor}
                          disabled={isGeneratingAi}
                          className="inline-flex items-center justify-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-amber-900 dark:text-amber-200 bg-amber-100/90 dark:bg-amber-900/40 hover:bg-amber-200/80 dark:hover:bg-amber-900/60 border border-amber-300/70 dark:border-amber-700/60 transition-colors shadow-2xs disabled:opacity-60 cursor-pointer whitespace-nowrap"
                          title="Synthesize a custom bullet tailored to your resume using AI"
                        >
                          {aiMode === 'single' ? (
                            <SpinnerIcon className="w-3 h-3 animate-spin text-amber-700 dark:text-amber-300 flex-shrink-0" />
                          ) : (
                            <SparklesIcon className="w-3 h-3 text-amber-700 dark:text-amber-300 flex-shrink-0" />
                          )}
                          <span>{aiMode === 'single' ? 'Wait…' : 'AI Tailor'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleMultiAngles}
                          disabled={isGeneratingAi}
                          className="inline-flex items-center justify-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-sky-800 dark:text-sky-200 bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-800/70 transition-colors shadow-2xs disabled:opacity-60 cursor-pointer whitespace-nowrap"
                          title="Generate 3 bullet angles (Impact, Technical, Leadership)"
                        >
                          {aiMode === 'multi' && (
                            <SpinnerIcon className="w-3 h-3 animate-spin text-sky-700 dark:text-sky-300 flex-shrink-0" />
                          )}
                          <span>{aiMode === 'multi' ? 'Wait…' : '3 Angles'}</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => handleCopyPhrase(selectedKeyword)}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-[11px] font-semibold text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 bg-white/80 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800 transition-colors shadow-2xs cursor-pointer flex-shrink-0"
                          title="Copy phrasing to clipboard"
                        >
                          {copiedKeyword === selectedKeyword ? (
                            <>
                              <CheckIcon className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <CopyIcon className="w-3 h-3 text-stone-500" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>

                        {onInjectPhrase && (
                          <button
                            type="button"
                            onClick={() => handleInjectPhrase(selectedKeyword)}
                            disabled={Boolean(injectedKeyword) || isGeneratingAi || !editablePhrase.trim()}
                            className="inline-flex items-center justify-center gap-1.5 flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-[11px] font-semibold text-stone-950 bg-amber-500 hover:bg-amber-400 active:scale-95 transition-all shadow-xs disabled:opacity-80 cursor-pointer whitespace-nowrap"
                          >
                            {injectedKeyword === selectedKeyword ? (
                              <>
                                <CheckIcon className="w-3.5 h-3.5 text-stone-950" />
                                <span>Injected into Resume!</span>
                              </>
                            ) : (
                              <>
                                <SparklesIcon className="w-3.5 h-3.5 text-stone-950" />
                                <span>Auto-Inject into Resume</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Sample Metrics */}
            {analysis.sample_metrics.length > 0 && (
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5 font-semibold">
                  Detected Quantifiable Proof Points
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.sample_metrics.map((m, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 font-mono text-[11px]"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
