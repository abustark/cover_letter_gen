import React, { useState, useEffect, useMemo } from 'react';
import {
  SpinnerIcon,
  CopyIcon,
  RegenerateIcon,
  CheckIcon,
  SaveIcon,
  DownloadIcon,
  FileIcon,
  EmptyLetterIcon,
  SparklesIcon,
  CloseIcon,
} from './icons';
import { downloadEditorialPdf } from '../services/pdfExportService';
import {
  formatLetterheadLines,
  hasLetterheadContent,
  loadLetterhead,
  saveLetterhead,
} from '../services/letterhead';
import { generateInterviewQuestions, InterviewQuestion } from '../services/interviewPrepService';
import { analyzeAtsSync } from '../services/atsEngine';
import { auditLetterStyle, verifyCoverLetterFactuality } from '../services/factualityVerifier';
import { computeWordDiff } from '../services/diffService';
import { downloadApplicationPacketZip } from '../services/packetExportService';
import {
  generateAiInterviewQuestions,
  generateOutreachDraft,
  rewriteSelectedText,
} from '../services/geminiService';
import { useAuth } from '../services/auth';
import { useSlidingIndicator } from './UI';
import { LetterheadConfig, OutreachFormat, OutreachSnippets, RewriteAction, Tone } from '../types';

interface OutputSectionProps {
  coverLetter: string;
  previousCoverLetter?: string | null;
  onUpdateCoverLetter?: (next: string) => void;
  isLoading: boolean;
  error: string | null;
  onRegenerate: () => void;
  onSave: () => boolean | void;
  onClose?: () => void;
  onTrackLetter?: () => void | Promise<void>;
  outreachDrafts?: OutreachSnippets;
  onOutreachDraftsChange?: (next: OutreachSnippets) => void;
  companyName: string;
  resumeText?: string;
  jobText?: string;
  tone?: Tone;
  generationMeta?: { provider?: string; model?: string; durationMs?: number } | null;
  splitPane?: boolean;
}

const OUTREACH_META: Record<
  Exclude<OutreachFormat, 'cover-letter'>,
  { label: string; subtitle: string; badge: string }
> = {
  'linkedin-dm': {
    label: 'LinkedIn DM',
    subtitle: 'Short recruiter connection note',
    badge: '≤ 300 chars',
  },
  'cold-email': {
    label: 'Cold Email',
    subtitle: 'Direct hiring-manager outreach',
    badge: 'Subject + Body',
  },
  'short-answer': {
    label: 'Why Us?',
    subtitle: 'Application form paragraph',
    badge: '100–140 words',
  },
  'thank-you': {
    label: 'Thank-You Email',
    subtitle: 'Post-interview follow-up note',
    badge: 'Subject + Body',
  },
};

function parseEmailSubjectAndBody(raw: string): { subject: string | null; body: string } {
  const match = raw.match(/^\s*Subject:\s*(.+?)(?:\r?\n\s*\r?\n|\r?\n)([\s\S]*)$/i);
  if (match) {
    return { subject: match[1].trim(), body: match[2].trim() };
  }
  return { subject: null, body: raw.trim() };
}

const CHECKLIST_ITEMS = [
  { id: 'company_role', label: 'Company name and job title are right' },
  { id: 'claims_match', label: 'Every accomplishment matches your resume' },
  { id: 'no_invented', label: 'No made-up numbers, degrees, or certificates' },
  { id: 'tone_length', label: 'Length is focused (220–420 words) and tone fits the role' },
  { id: 'contact_refs', label: 'Greeting, contact info, and dates are accurate' },
];

const REWRITE_OPTIONS: Array<{ id: RewriteAction; label: string; tip: string }> = [
  { id: 'shorten', label: 'Shorten', tip: 'Trim extra words and tighten phrasing' },
  { id: 'punchier', label: 'Stronger', tip: 'Use more direct, active language' },
  { id: 'quantify', label: 'Quantify', tip: 'Emphasize numbers from your resume' },
  { id: 'formal', label: 'Formal', tip: 'Make the tone more polished and formal' },
  { id: 'warm', label: 'Warm', tip: 'Make the tone friendlier and more natural' },
];

const renderWithLinks = (text: string) => {
  if (!text) return null;
  const urlRegex = /(https?:\/\/\S+|www\.\S+)/g;
  return text.split(urlRegex).map((part, index) => {
    if (part && part.match(urlRegex)) {
      const url = part.startsWith('www.') ? `https://${part}` : part;
      return (
        <a
          key={index}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent-700 dark:text-accent-400 font-medium hover:underline underline-offset-2"
        >
          {part}
        </a>
      );
    }
    return part;
  });
};

export const OutputSection: React.FC<OutputSectionProps> = ({
  coverLetter,
  previousCoverLetter,
  onUpdateCoverLetter,
  onRegenerate,
  onSave,
  onClose,
  onTrackLetter,
  outreachDrafts,
  onOutreachDraftsChange,
  companyName,
  isLoading,
  error,
  resumeText,
  jobText,
  tone = 'Professional',
  generationMeta,
  splitPane = false,
}) => {
  const { isAuthenticated, getValidToken } = useAuth();
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [tracked, setTracked] = useState(false);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [isChecklistOpen, setIsChecklistOpen] = useState(true);
  const [isInterviewPrepOpen, setIsInterviewPrepOpen] = useState(false);
  const [activeQuestionId, setActiveQuestionId] = useState<string>('q1');
  const [copiedAllPrep, setCopiedAllPrep] = useState(false);
  const [viewMode, setViewMode] = useState<'preview' | 'edit' | 'diff'>('preview');
  const viewModeTabs = useSlidingIndicator(viewMode);
  const [activeFormat, setActiveFormat] = useState<OutreachFormat>('cover-letter');
  const [localOutreachCache, setLocalOutreachCache] = useState<OutreachSnippets>({});
  const [outreachLoading, setOutreachLoading] = useState(false);
  const [rewriteBusy, setRewriteBusy] = useState(false);
  const [rewriteNotice, setRewriteNotice] = useState<string | null>(null);
  const [aiQuestions, setAiQuestions] = useState<InterviewQuestion[] | null>(null);
  const [aiPrepLoading, setAiPrepLoading] = useState(false);
  const [aiPrepError, setAiPrepError] = useState<string | null>(null);
  const [mockNotes, setMockNotes] = useState<Record<string, string>>({});
  const [zipBusy, setZipBusy] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [copiedSubject, setCopiedSubject] = useState(false);
  const [isLetterheadOpen, setIsLetterheadOpen] = useState(false);
  const [letterhead, setLetterhead] = useState<LetterheadConfig>(() => loadLetterhead());
  const [letterheadSaved, setLetterheadSaved] = useState(false);
  const [isHighlighting, setIsHighlighting] = useState(false);

  const styleAudit = useMemo(() => {
    if (!coverLetter?.trim()) return null;
    return auditLetterStyle(coverLetter);
  }, [coverLetter]);

  const highlightPreview = (text: string): React.ReactNode => {
    if (!isHighlighting || !text) return renderWithLinks(text);
    const rawKeywords: string[] = Array.isArray(coverLetterMatch?.matched_keywords)
      ? coverLetterMatch.matched_keywords
      : [];
    const terms: string[] = Array.from(
      new Set<string>(rawKeywords.map((k: string) => k.trim()).filter((k: string) => k.length >= 2))
    ).sort((a, b) => b.length - a.length);
    const escapedTerms = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const metricPattern = '\\b\\d+(?:\\.\\d+)?(?:%|\\+|x\\b)|\\$\\d+(?:,\\d{3})*(?:\\.\\d+)?[kKmMbB]?\\b';
    const parts: Array<{ pattern: string; kind: 'kw' | 'metric' }> = [];
    if (escapedTerms.length > 0) parts.push({ pattern: `\\b(?:${escapedTerms.join('|')})\\b`, kind: 'kw' });
    parts.push({ pattern: metricPattern, kind: 'metric' });
    const combined = new RegExp(
      `(${parts.map((p) => p.pattern).join('|')})`,
      'gi'
    );
    const kwSet = new Set(terms.map((t) => t.toLowerCase()));
    return text.split(combined).map((chunk, idx) => {
      if (!chunk) return null;
      if (kwSet.has(chunk.toLowerCase())) {
        return (
          <mark
            key={idx}
            className="bg-emerald-500/18 dark:bg-emerald-400/20 text-emerald-950 dark:text-emerald-100 rounded px-0.5 border-b border-emerald-500/40"
          >
            {chunk}
          </mark>
        );
      }
      if (/^(?:\$\d|\d+(?:\.\d+)?(?:%|\+|x$))/i.test(chunk)) {
        return (
          <mark
            key={idx}
            className="bg-amber-400/22 dark:bg-amber-400/20 text-amber-950 dark:text-amber-100 rounded px-0.5 border-b border-amber-500/45"
          >
            {chunk}
          </mark>
        );
      }
      return renderWithLinks(chunk);
    });
  };

  const handleDownloadText = (ext: 'txt' | 'md') => {
    if (!coverLetter) return;
    const headerLines = formatLetterheadLines(letterhead);
    const content = headerLines
      ? ext === 'md'
        ? `# ${headerLines.nameLine}\n${headerLines.metaLine ? `*${headerLines.metaLine}*\n` : ''}\n---\n\n${coverLetter}`
        : `${[headerLines.nameLine, headerLines.metaLine].filter(Boolean).join('\n')}\n\n${coverLetter}`
      : coverLetter;
    const blob = new Blob([content], {
      type: ext === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const sanitized = companyName.replace(/[^a-zA-Z0-9]/g, '_');
    a.download = sanitized ? `Cover_Letter_${sanitized}.${ext}` : `Cover_Letter.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const outreachCache: OutreachSnippets = outreachDrafts ?? localOutreachCache;
  const setOutreachEntry = (fmt: Exclude<OutreachFormat, 'cover-letter'>, text: string) => {
    const next: OutreachSnippets = { ...outreachCache, [fmt]: text };
    if (onOutreachDraftsChange) onOutreachDraftsChange(next);
    else setLocalOutreachCache(next);
  };

  const wordCount = useMemo(
    () => (coverLetter?.trim() ? coverLetter.trim().split(/\s+/).length : 0),
    [coverLetter]
  );

  useEffect(() => {
    if (!isFocusMode) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFocusMode(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFocusMode]);

  useEffect(() => {
    if (!coverLetter && isFocusMode) setIsFocusMode(false);
  }, [coverLetter, isFocusMode]);

  const staticQuestions = useMemo(() => {
    if (!resumeText?.trim() && !jobText?.trim()) return [];
    return generateInterviewQuestions(resumeText || '', jobText || '', companyName);
  }, [resumeText, jobText, companyName]);

  const interviewQuestions = aiQuestions && aiQuestions.length > 0 ? aiQuestions : staticQuestions;

  const factuality = useMemo(() => {
    if (isLoading || !coverLetter?.trim() || !resumeText?.trim()) return null;
    return verifyCoverLetterFactuality(coverLetter, resumeText, jobText || '');
  }, [isLoading, coverLetter, resumeText, jobText]);

  const diffTokens = useMemo(() => {
    if (!previousCoverLetter || !coverLetter) return [];
    return computeWordDiff(previousCoverLetter, coverLetter);
  }, [previousCoverLetter, coverLetter]);

  const handleAiCoach = async () => {
    const token = getValidToken();
    if (!isAuthenticated || !token || !resumeText?.trim() || !jobText?.trim()) {
      setAiPrepError('Sign in with Google and provide resume + job description for AI coaching.');
      return;
    }
    setAiPrepLoading(true);
    setAiPrepError(null);
    try {
      const qs = await generateAiInterviewQuestions(resumeText, jobText, companyName, token);
      setAiQuestions(qs);
      if (qs[0]?.id) setActiveQuestionId(qs[0].id);
    } catch (err) {
      setAiPrepError(err instanceof Error ? err.message : 'AI coach unavailable right now.');
    } finally {
      setAiPrepLoading(false);
    }
  };

  const handleSwitchFormat = async (fmt: OutreachFormat, forceRefresh = false) => {
    setActiveFormat(fmt);
    setCopiedSubject(false);
    if (fmt === 'cover-letter' || (!forceRefresh && outreachCache[fmt])) return;
    const token = getValidToken();
    if (!isAuthenticated || !token || !resumeText?.trim() || !jobText?.trim()) {
      setRewriteNotice('Sign in with Google with resume + job description to generate outreach formats.');
      return;
    }
    setOutreachLoading(true);
    setRewriteNotice(null);
    try {
      const text = await generateOutreachDraft(fmt, resumeText, jobText, companyName, tone as Tone, token);
      setOutreachEntry(fmt, text);
    } catch (err) {
      setRewriteNotice(err instanceof Error ? err.message : 'Could not generate this format.');
    } finally {
      setOutreachLoading(false);
    }
  };

  const handleCopySubject = async (subject: string) => {
    try {
      await navigator.clipboard.writeText(subject);
      setCopiedSubject(true);
      setTimeout(() => setCopiedSubject(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleRewriteAction = async (action: RewriteAction) => {
    if (!onUpdateCoverLetter || !coverLetter.trim()) return;
    const token = getValidToken();
    if (!isAuthenticated || !token) {
      setRewriteNotice('Sign in with Google to use AI inline rewrites.');
      return;
    }
    const ta = document.getElementById(
      isFocusMode ? 'cover-letter-focus-editor' : 'cover-letter-inline-editor'
    ) as HTMLTextAreaElement | null;
    const selStart = ta?.selectionStart ?? 0;
    const selEnd = ta?.selectionEnd ?? 0;
    const hasSelection = selEnd > selStart;
    const targetText = hasSelection ? coverLetter.slice(selStart, selEnd) : coverLetter;

    setRewriteBusy(true);
    setRewriteNotice(null);
    try {
      const rewritten = await rewriteSelectedText(targetText, action, resumeText || '', token);
      if (hasSelection) {
        onUpdateCoverLetter(coverLetter.slice(0, selStart) + rewritten + coverLetter.slice(selEnd));
      } else {
        onUpdateCoverLetter(rewritten);
      }
      setRewriteNotice(`Applied "${action}" rewrite.`);
    } catch (err) {
      setRewriteNotice(err instanceof Error ? err.message : 'Rewrite failed.');
    } finally {
      setRewriteBusy(false);
    }
  };

  const handleDownloadPacketZip = async () => {
    if (!coverLetter) return;
    setZipBusy(true);
    try {
      await downloadApplicationPacketZip({
        companyName,
        coverLetter,
        resumeText,
        jobText,
        interviewQuestions,
      });
    } finally {
      setZipBusy(false);
    }
  };

  const coverLetterMatch = useMemo(() => {
    if (isLoading || !coverLetter?.trim() || !jobText?.trim()) return null;
    const res = analyzeAtsSync(coverLetter, jobText);
    return res.score > 0 ? res : null;
  }, [isLoading, coverLetter, jobText]);

  const handleCopyAllPrep = async () => {
    if (interviewQuestions.length === 0) return;
    const text = interviewQuestions
      .map(
        (q, idx) =>
          `Question ${idx + 1} (${q.competency}):\n"${q.question}"\n\nSTAR Talking Points:\n- Situation: ${q.star.situation}\n- Action: ${q.star.action}\n- Result: ${q.star.result}\n`
      )
      .join('\n---\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAllPrep(true);
      setTimeout(() => setCopiedAllPrep(false), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const toggleCheck = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = CHECKLIST_ITEMS.filter((item) => checkedItems[item.id]).length;
  const progressPercent = Math.round((completedCount / CHECKLIST_ITEMS.length) * 100);

  const handleCopy = async () => {
    const textToCopy =
      activeFormat === 'cover-letter' ? coverLetter : outreachCache[activeFormat] || '';
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const handleSaveWithFeedback = () => {
    const savedOk = onSave();
    if (savedOk !== false) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  const handleDownloadPdf = async () => {
    if (!coverLetter) return;
    await downloadEditorialPdf(coverLetter, companyName, letterhead);
  };

  const handleSaveLetterhead = () => {
    saveLetterhead(letterhead);
    setLetterheadSaved(true);
    setTimeout(() => setLetterheadSaved(false), 1800);
  };

  const handleTrackWithFeedback = async () => {
    if (!onTrackLetter) return;
    await onTrackLetter();
    setTracked(true);
    setTimeout(() => setTracked(false), 2000);
  };

  const handleDownloadDocx = async () => {
    if (!coverLetter) return;
    const { Document, Packer, Paragraph, TextRun } = await import('docx');
    const headerLines = formatLetterheadLines(letterhead);
    const children: InstanceType<typeof Paragraph>[] = [];
    if (headerLines?.nameLine) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: headerLines.nameLine, size: 32, bold: true, font: 'Times New Roman' })],
          spacing: { after: 60 },
        })
      );
    }
    if (headerLines?.metaLine) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: headerLines.metaLine, size: 20, color: '5F5A55', font: 'Times New Roman' })],
          spacing: { after: 200 },
        })
      );
    }
    for (const line of coverLetter.split('\n')) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: line, size: 24, font: 'Times New Roman' })],
          spacing: { after: 120 },
        })
      );
    }
    const doc = new Document({
      sections: [
        {
          properties: {},
          children,
        },
      ],
    });
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const sanitized = companyName.replace(/[^a-zA-Z0-9]/g, '_');
    a.download = sanitized ? `Cover_Letter_${sanitized}.docx` : 'Cover_Letter.docx';
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (copied) {
      const t = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(t);
    }
  }, [copied]);

  useEffect(() => {
    setCopied(false);
    setSaved(false);
    setCheckedItems({});
  }, [coverLetter]);

  const docTitle = companyName?.trim()
    ? `Cover Letter — ${companyName.trim()}`
    : 'Your Cover Letter';

  const manuscriptBody =
    activeFormat !== 'cover-letter' ? (() => {
      const meta = OUTREACH_META[activeFormat];
      const rawDraft = outreachCache[activeFormat] || '';
      const isEmailFormat = activeFormat === 'cold-email' || activeFormat === 'thank-you';
      const parsedEmail = isEmailFormat && rawDraft ? parseEmailSubjectAndBody(rawDraft) : null;
      const charCount = rawDraft.length;
      const isOverLinkedinLimit = activeFormat === 'linkedin-dm' && charCount > 300;
      const wordCountOutreach = rawDraft.trim() ? rawDraft.trim().split(/\s+/).length : 0;

      return (
        <article className="doc-surface overflow-hidden bg-[#fffdfa] dark:bg-stone-900 paper-grain rounded-2xl shadow-xs border border-stone-200/85 dark:border-stone-800/85">
          {/* Bespoke Outreach Card Header */}
          <div className="px-4 sm:px-6 py-4 bg-stone-50/90 dark:bg-zinc-900/80 border-b border-stone-200/80 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-0.5">
                <span className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-50">
                  {meta.label}
                </span>
                <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70">
                  {meta.badge}
                </span>
              </div>
              <p className="text-[11.5px] text-stone-500 dark:text-stone-400">
                {meta.subtitle}
                {companyName?.trim() ? ` · ${companyName.trim()}` : ''}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                disabled={outreachLoading}
                onClick={() => handleSwitchFormat(activeFormat, true)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 bg-white dark:bg-stone-800 border border-stone-200/90 dark:border-stone-700 hover:border-stone-400 dark:hover:border-stone-500 disabled:opacity-50 transition-colors"
              >
                <RegenerateIcon className={`w-3.5 h-3.5 ${outreachLoading ? 'animate-spin' : ''}`} />
                <span>{rawDraft ? 'Regenerate' : 'Generate'}</span>
              </button>

              {rawDraft && !outreachLoading && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-stone-900 text-stone-50 hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white transition-colors"
                >
                  {copied ? (
                    <CheckIcon className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
                  ) : (
                    <CopyIcon className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Card Body */}
          <div className="p-4 sm:p-7 space-y-4">
            {outreachLoading ? (
              <div className="space-y-3 py-2" aria-label={`Generating ${meta.label}`}>
                <div className="inline-flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 mb-1">
                  <SpinnerIcon className="w-3.5 h-3.5 animate-spin text-amber-600 dark:text-amber-400" />
                  <span>Drafting tailored {meta.label}…</span>
                </div>
                <div className="h-3 w-40 rounded-full skeleton-shimmer" />
                <div className="h-2.5 w-full rounded-full skeleton-shimmer" />
                <div className="h-2.5 w-[92%] rounded-full skeleton-shimmer" />
                <div className="h-2.5 w-[78%] rounded-full skeleton-shimmer" />
              </div>
            ) : rawDraft ? (
              <>
                {/* LinkedIn DM live character meter */}
                {activeFormat === 'linkedin-dm' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span
                        className={
                          isOverLinkedinLimit
                            ? 'text-amber-700 dark:text-amber-400 font-semibold'
                            : 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        }
                      >
                        {charCount} / 300 characters
                      </span>
                      <span className="text-stone-400 dark:text-stone-500">
                        {isOverLinkedinLimit ? 'Slightly long — tap Regenerate' : 'Fits connection note'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-stone-200/80 dark:bg-stone-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isOverLinkedinLimit ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.round((charCount / 300) * 100))}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Subject line bar for emails */}
                {parsedEmail?.subject && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-stone-100/85 dark:bg-zinc-800/70 border border-stone-200/80 dark:border-zinc-700/70">
                    <div className="min-w-0">
                      <span className="block text-[9.5px] font-mono uppercase tracking-widest font-bold text-stone-400 dark:text-stone-500 mb-0.5">
                        Subject Line
                      </span>
                      <p className="text-xs sm:text-[13px] font-semibold text-stone-900 dark:text-stone-100 break-words">
                        {parsedEmail.subject}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0 self-start sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleCopySubject(parsedEmail.subject!)}
                        className="inline-flex items-center justify-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-zinc-900 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800"
                      >
                        {copiedSubject ? (
                          <CheckIcon className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <CopyIcon className="w-3 h-3" />
                        )}
                        <span>{copiedSubject ? 'Copied' : 'Copy Subject'}</span>
                      </button>
                      <a
                        href={`mailto:?subject=${encodeURIComponent(parsedEmail.subject)}&body=${encodeURIComponent(parsedEmail.body)}`}
                        className="inline-flex items-center justify-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-500/90 hover:bg-amber-400 text-stone-950 transition-colors"
                      >
                        <span>Open Mail ↗</span>
                      </a>
                    </div>
                  </div>
                )}

                <div className="text-stone-900 dark:text-stone-100 leading-7 sm:leading-8 text-[14.5px] sm:text-[15.5px] whitespace-pre-wrap font-sans">
                  {parsedEmail ? parsedEmail.body : rawDraft}
                </div>

                {!isEmailFormat && activeFormat !== 'linkedin-dm' && wordCountOutreach > 0 && (
                  <div className="pt-2 border-t border-stone-200/60 dark:border-stone-800/60 text-[11px] font-mono tabular-nums text-stone-400 dark:text-stone-500">
                    {wordCountOutreach} words · Ready to paste
                  </div>
                )}
              </>
            ) : (
              <div className="py-6 text-center space-y-2">
                <p className="text-xs sm:text-sm font-medium text-stone-600 dark:text-stone-300">
                  No {meta.label} draft yet.
                </p>
                <p className="text-[11.5px] text-stone-400 dark:text-stone-500">
                  Tap <strong>Generate</strong> above to write a draft for this format.
                </p>
              </div>
            )}
          </div>
        </article>
      );
    })() : viewMode === 'edit' && onUpdateCoverLetter ? (
      <textarea
        id={isFocusMode ? 'cover-letter-focus-editor' : 'cover-letter-inline-editor'}
        rows={isFocusMode ? 22 : 18}
        value={coverLetter}
        onChange={(e) => onUpdateCoverLetter(e.target.value)}
        className="doc-surface scroll-mt-24 block w-full px-5 sm:px-10 py-6 sm:py-10 text-stone-900 dark:text-stone-100 leading-8 text-[15px] sm:text-[16px] font-serif bg-[#fffdfa] dark:bg-stone-900 paper-grain rounded-xl shadow-xs border border-amber-300/80 dark:border-amber-700/60 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
      />
    ) : viewMode === 'diff' && previousCoverLetter ? (
      <article className="doc-surface px-5 sm:px-10 py-6 sm:py-10 text-stone-900 dark:text-stone-100 leading-8 text-[15px] whitespace-pre-wrap font-serif bg-[#fffdfa] dark:bg-stone-900 paper-grain rounded-xl shadow-xs border border-stone-200/80 dark:border-stone-800/80 space-y-3">
        <div className="flex items-center justify-between text-[11px] font-sans pb-2 border-b border-stone-200 dark:border-stone-800">
          <span className="text-stone-500">
            <span className="text-rose-600 dark:text-rose-400 font-semibold">Removed</span> ·{' '}
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Added</span>
          </span>
          {onUpdateCoverLetter && (
            <button
              type="button"
              onClick={() => {
                onUpdateCoverLetter(previousCoverLetter);
                setViewMode('preview');
              }}
              className="px-2.5 py-1 rounded-md bg-stone-200 dark:bg-stone-800 font-semibold hover:bg-stone-300 dark:hover:bg-stone-700"
            >
              Restore Previous
            </button>
          )}
        </div>
        <div>
          {diffTokens.map((tok, idx) =>
            tok.type === 'added' ? (
              <ins
                key={idx}
                className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 no-underline rounded-xs px-0.5"
              >
                {tok.value}
              </ins>
            ) : tok.type === 'removed' ? (
              <del
                key={idx}
                className="bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 rounded-xs px-0.5"
              >
                {tok.value}
              </del>
            ) : (
              <span key={idx}>{tok.value}</span>
            )
          )}
        </div>
      </article>
    ) : (
      <article
        id="cover-letter-sheet"
        className="doc-surface scroll-mt-24 px-5 sm:px-12 py-8 sm:py-14 text-stone-900 dark:text-stone-100 leading-8 sm:leading-9 text-[15px] sm:text-[16px] whitespace-pre-wrap font-serif tracking-normal selection:bg-amber-100 dark:selection:bg-stone-700 bg-[#fffdfa] dark:bg-stone-900 paper-grain rounded-xl shadow-xs border border-stone-200/80 dark:border-stone-800/80"
      >
        {highlightPreview(coverLetter)}
        {isLoading && (
          <span className="inline-block w-2 h-4 ml-1 align-middle bg-amber-600 dark:bg-amber-400 animate-pulse rounded-xs" />
        )}
      </article>
    );

  return (
    <div id="output-section" className={`${splitPane ? 'mt-12 xl:mt-0' : 'mt-14'} scroll-mt-24 space-y-5`}>
      {/* Document Section Header & Spacious Grouped Action Deck */}
      <div className="space-y-4 pb-4 border-b border-stone-200/80 dark:border-stone-800/80">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="font-mono text-[10px] tracking-widest uppercase text-emerald-700 dark:text-emerald-400 font-bold">
              Step 03 · Cover Letter
            </span>
          </div>
          <h2 className="text-lg sm:text-2xl font-display font-bold tracking-tight text-stone-900 dark:text-stone-50 flex items-center gap-2.5 leading-snug">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20 flex-shrink-0" />
            <span className="break-words">
              {isLoading ? 'Writing your cover letter…' : coverLetter ? docTitle : 'Cover Letter Preview'}
            </span>
          </h2>
          <p className="text-xs sm:text-[13px] text-stone-500 dark:text-stone-400 mt-1.5 leading-relaxed">
            {coverLetter
              ? 'Review, edit, copy, or download your letter.'
              : 'Add your resume and job description above to get started.'}
          </p>
          {(coverLetterMatch || styleAudit) && !isLoading && coverLetter && (
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              {styleAudit && styleAudit.wordCount > 0 && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono tabular-nums border ${
                    styleAudit.wordCount >= 220 && styleAudit.wordCount <= 420
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/60'
                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/60'
                  }`}
                >
                  {styleAudit.wordCount} words · ~{styleAudit.readTimeMinutes}m read{' '}
                  {styleAudit.wordCount < 220
                    ? '(Short)'
                    : styleAudit.wordCount <= 420
                    ? '(Ideal)'
                    : '(Long)'}
                </span>
              )}
              {coverLetterMatch && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono tabular-nums bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                  ✓ {coverLetterMatch.matched_keywords.length} keywords matched ({coverLetterMatch.score}%)
                </span>
              )}
            </div>
          )}
        </div>

        {coverLetter && !isLoading && (
          <div className="w-full rounded-2xl liquid-glass p-3.5 sm:p-4">
            <div className="relative z-10 space-y-3.5">
            {/* Group 1: Primary Manuscript Actions */}
            <div className="space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-widest font-bold text-stone-400 dark:text-stone-500">
                Actions
              </div>
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveWithFeedback}
                  title="Save to local drafts"
                  className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold bg-stone-900 text-stone-50 hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white shadow-2xs transition-colors active:scale-[0.98]"
                >
                  {saved ? (
                    <CheckIcon className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600 flex-shrink-0" />
                  ) : (
                    <SaveIcon className="w-3.5 h-3.5 flex-shrink-0" />
                  )}
                  <span className="whitespace-nowrap">{saved ? 'Saved!' : 'Save Draft'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  title="Copy to clipboard"
                  className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-800 dark:text-stone-100 bg-stone-100/90 dark:bg-stone-800/90 border border-stone-200/90 dark:border-stone-700/90 hover:bg-stone-200/70 dark:hover:bg-stone-700/80 transition-colors active:scale-[0.98]"
                >
                  {copied ? (
                    <CheckIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  ) : (
                    <CopyIcon className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 flex-shrink-0" />
                  )}
                  <span className="whitespace-nowrap">{copied ? 'Copied!' : 'Copy Text'}</span>
                </button>

                {interviewQuestions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsInterviewPrepOpen((v) => !v)}
                    title="Toggle interview talking points and question prep"
                    className={`inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors select-none active:scale-[0.98] ${
                      isInterviewPrepOpen
                        ? 'bg-amber-200/90 text-amber-950 border-amber-400/80 dark:bg-amber-900/60 dark:text-amber-100 dark:border-amber-700'
                        : 'bg-amber-50/70 text-amber-900 border-amber-200/90 hover:bg-amber-100/80 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-800/70 dark:hover:bg-amber-900/40'
                    }`}
                  >
                    <SparklesIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                    <span className="whitespace-nowrap">
                      {isInterviewPrepOpen ? 'Hide Prep' : 'Interview Prep'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsFocusMode(true)}
                  title="Open distraction-free Focus View"
                  className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-700/90 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors active:scale-[0.98]"
                >
                  <svg
                    className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 flex-shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                  </svg>
                  <span className="whitespace-nowrap">Focus View</span>
                </button>
              </div>
            </div>

            {/* Group 2: Export Downloads + Manage */}
            <div className="pt-3 border-t border-stone-200/70 dark:border-stone-800/70 flex flex-col lg:flex-row lg:items-end justify-between gap-3.5">
              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-widest font-bold text-stone-400 dark:text-stone-500">
                  Export
                </div>
                <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    title="Download PDF"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 bg-white dark:bg-stone-800/70 border border-stone-200/90 dark:border-stone-700/90 hover:border-stone-400 dark:hover:border-stone-500 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors active:scale-[0.98]"
                  >
                    <DownloadIcon className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300 flex-shrink-0" />
                    <span>PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadDocx}
                    title="Download Word (.docx)"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 bg-white dark:bg-stone-800/70 border border-stone-200/90 dark:border-stone-700/90 hover:border-stone-400 dark:hover:border-stone-500 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors active:scale-[0.98]"
                  >
                    <FileIcon className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300 flex-shrink-0" />
                    <span>DOCX</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadPacketZip}
                    disabled={zipBusy}
                    title="Download ZIP bundle (Cover Letter PDF + Resume PDF + Interview Q&A)"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-amber-900 dark:text-amber-200 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-700/70 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors disabled:opacity-60 active:scale-[0.98]"
                  >
                    {zipBusy ? (
                      <SpinnerIcon className="w-3.5 h-3.5 animate-spin flex-shrink-0" />
                    ) : (
                      <DownloadIcon className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 flex-shrink-0" />
                    )}
                    <span className="font-mono font-bold tracking-wide">
                      {zipBusy ? '…' : 'ZIP'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadText('txt')}
                    title="Download plain text (.txt)"
                    className="inline-flex items-center justify-center min-h-[38px] sm:min-h-[40px] px-3 py-2 rounded-xl text-xs font-mono font-semibold text-stone-700 dark:text-stone-200 bg-white/75 dark:bg-stone-800/70 border border-stone-200/90 dark:border-stone-700/90 hover:border-stone-400 transition-colors"
                  >
                    TXT
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadText('md')}
                    title="Download Markdown (.md)"
                    className="inline-flex items-center justify-center min-h-[38px] sm:min-h-[40px] px-3 py-2 rounded-xl text-xs font-mono font-semibold text-stone-700 dark:text-stone-200 bg-white/75 dark:bg-stone-800/70 border border-stone-200/90 dark:border-stone-700/90 hover:border-stone-400 transition-colors"
                  >
                    MD
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsLetterheadOpen((v) => !v)}
                    title="Configure saved contact letterhead for PDF and DOCX exports"
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      hasLetterheadContent(letterhead)
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70'
                        : 'bg-stone-50 dark:bg-stone-800/70 text-stone-600 dark:text-stone-300 border-stone-200/90 dark:border-stone-700/90 hover:border-stone-400'
                    }`}
                  >
                    <span>
                      {isLetterheadOpen
                        ? 'Hide Letterhead'
                        : hasLetterheadContent(letterhead)
                        ? 'Letterhead ✓'
                        : 'Letterhead'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-2 lg:text-right">
                <div className="text-[10px] font-mono uppercase tracking-widest font-bold text-stone-400 dark:text-stone-500">
                  Manage
                </div>
                <div className={`grid gap-2 ${onClose && onTrackLetter ? 'grid-cols-3' : onClose || onTrackLetter ? 'grid-cols-2' : 'grid-cols-1'} sm:flex sm:items-center`}>
                  {onTrackLetter && (
                    <button
                      type="button"
                      onClick={handleTrackWithFeedback}
                      title="Save this application into the local Tracker"
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-sky-800 dark:text-sky-200 bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200/90 dark:border-sky-800/70 hover:bg-sky-100/80 dark:hover:bg-sky-900/50 transition-colors active:scale-[0.98]"
                    >
                      {tracked ? (
                        <CheckIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                      ) : (
                        <SparklesIcon className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 flex-shrink-0" />
                      )}
                      <span className="whitespace-nowrap">{tracked ? 'Tracked!' : 'Track'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onRegenerate}
                    title="Generate a fresh variation"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 bg-white dark:bg-stone-800/70 border border-stone-200/90 dark:border-stone-700/90 hover:border-stone-400 dark:hover:border-stone-500 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors active:scale-[0.98]"
                  >
                    <RegenerateIcon className="w-3.5 h-3.5 text-stone-600 dark:text-stone-300 flex-shrink-0" />
                    <span className="whitespace-nowrap">Regenerate</span>
                  </button>

                  {onClose && (
                    <button
                      type="button"
                      onClick={onClose}
                      title="Close and unload this draft"
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50/60 dark:bg-rose-950/25 border border-rose-200/80 dark:border-rose-900/60 hover:bg-rose-100/80 dark:hover:bg-rose-950/50 transition-colors select-none active:scale-[0.98]"
                    >
                      <CloseIcon className="w-3.5 h-3.5 flex-shrink-0" />
                      <span className="whitespace-nowrap">Close</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {isLetterheadOpen && (
              <div className="pt-3 border-t border-stone-200/70 dark:border-stone-800/70 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[10.5px] font-mono uppercase tracking-wider font-bold text-stone-500 dark:text-stone-400">
                    Contact Header (saved on this device)
                  </span>
                  <span className="text-[11px] text-stone-400">
                    Added automatically to PDF, Word, text, and Markdown downloads
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  <input
                    type="text"
                    value={letterhead.fullName}
                    onChange={(e) => setLetterhead((prev) => ({ ...prev, fullName: e.target.value }))}
                    placeholder="Full name"
                    className="px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
                  />
                  <input
                    type="email"
                    value={letterhead.email}
                    onChange={(e) => setLetterhead((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="Email address"
                    className="px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
                  />
                  <input
                    type="text"
                    value={letterhead.phone}
                    onChange={(e) => setLetterhead((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="Phone"
                    className="px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
                  />
                  <input
                    type="text"
                    value={letterhead.location}
                    onChange={(e) => setLetterhead((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="City, Country"
                    className="px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
                  />
                  <input
                    type="text"
                    value={letterhead.linkedinUrl}
                    onChange={(e) => setLetterhead((prev) => ({ ...prev, linkedinUrl: e.target.value }))}
                    placeholder="linkedin.com/in/..."
                    className="px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const empty = { fullName: '', email: '', phone: '', location: '', linkedinUrl: '' };
                      setLetterhead(empty);
                      saveLetterhead(empty);
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-stone-500 hover:text-red-600 dark:hover:text-red-400"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveLetterhead}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-semibold bg-amber-500 hover:bg-amber-400 text-stone-950"
                  >
                    {letterheadSaved && <CheckIcon className="w-3.5 h-3.5" />}
                    <span>{letterheadSaved ? 'Saved!' : 'Save Letterhead'}</span>
                  </button>
                </div>
              </div>
            )}
            </div>
          </div>
        )}
      </div>

      {/* Review Before Sending Checklist */}
      {coverLetter && !isLoading && (
        <div className="rounded-2xl border border-stone-200/90 dark:border-stone-800/90 bg-stone-50/80 dark:bg-stone-900/60 p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 flex items-center justify-center font-bold text-xs flex-shrink-0 border border-emerald-200/80 dark:border-emerald-800/80">
                ✓
              </span>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-100 font-mono">
                  Review Before Sending
                </span>
                <span className="font-mono text-[9.5px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20 font-semibold">
                  Factuality Check
                </span>
                <span className="text-xs text-stone-600 dark:text-stone-400 font-mono tabular-nums">
                  {completedCount}/{CHECKLIST_ITEMS.length} checked
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsChecklistOpen((v) => !v)}
              className="text-xs font-semibold text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 transition-colors self-end sm:self-auto"
            >
              {isChecklistOpen ? 'Collapse' : 'Show checklist'}
            </button>
          </div>

          {/* Progress track */}
          <div className="w-full bg-stone-200 dark:bg-stone-800 h-1 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-stone-900 dark:bg-stone-100 h-full transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {isChecklistOpen && (
            <div className="mt-3.5 pt-3 border-t border-stone-200/60 dark:border-stone-800/60 space-y-2">
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                AI outputs should always be verified by the applicant. Confirm all points below before submitting:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {CHECKLIST_ITEMS.map((item) => (
                  <label
                    key={item.id}
                    className="flex items-start gap-2.5 text-xs text-stone-700 dark:text-stone-300 cursor-pointer select-none group"
                  >
                    <input
                      type="checkbox"
                      checked={!!checkedItems[item.id]}
                      onChange={() => toggleCheck(item.id)}
                      className="mt-0.5 rounded-md border-stone-300 dark:border-stone-700 text-stone-900 focus:ring-stone-500 cursor-pointer"
                    />
                    <span className="group-hover:text-stone-900 dark:group-hover:text-stone-100 transition-colors">
                      {item.label}
                    </span>
                  </label>
                ))}
              </div>

              {styleAudit && (styleAudit.cliches.length > 0 || styleAudit.longSentenceCount > 0) && (
                <div className="mt-3 pt-3 border-t border-stone-200/60 dark:border-stone-800/60 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10.5px] font-mono uppercase tracking-wider font-bold text-stone-600 dark:text-stone-300">
                      Style & AI Cliché Check
                    </span>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10.5px] font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        {styleAudit.cliches.length} cliché{styleAudit.cliches.length === 1 ? '' : 's'}
                        {styleAudit.longSentenceCount > 0
                          ? ` · ${styleAudit.longSentenceCount} long sentence${styleAudit.longSentenceCount === 1 ? '' : 's'}`
                          : ''}
                      </span>
                      {onUpdateCoverLetter && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveFormat('cover-letter');
                            setViewMode('edit');
                            requestAnimationFrame(() => {
                              requestAnimationFrame(() => {
                                const editor =
                                  document.getElementById('cover-letter-inline-editor') ||
                                  document.getElementById('cover-letter-focus-editor');
                                if (editor) {
                                  editor.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                  editor.focus({ preventScroll: true });
                                }
                              });
                            });
                          }}
                          className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-amber-100/90 hover:bg-amber-200/90 dark:bg-amber-900/50 dark:hover:bg-amber-800/60 text-amber-900 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/70 transition-colors cursor-pointer"
                        >
                          Fix in Edit
                        </button>
                      )}
                    </div>
                  </div>
                  {styleAudit.cliches.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {styleAudit.cliches.map((phrase) => (
                        <span
                          key={phrase}
                          className="px-2 py-0.5 rounded-md text-[10.5px] font-mono bg-rose-50 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60"
                        >
                          “{phrase}”
                        </span>
                      ))}
                    </div>
                  )}
                  {styleAudit.longSentences.length > 0 && (
                    <ul className="space-y-1.5 pt-0.5">
                      {styleAudit.longSentences.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px] bg-amber-50/75 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 text-stone-700 dark:text-stone-300"
                        >
                          <span className="font-serif italic leading-snug">“{item.preview}”</span>
                          <span className="shrink-0 font-mono text-[10px] tabular-nums text-amber-800 dark:text-amber-300">
                            {item.wordCount} words
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {factuality && factuality.claims.length > 0 && (
                <div className="mt-3 pt-3 border-t border-stone-200/60 dark:border-stone-800/60 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      title="Verifies percentages, currencies ($, ₹, INR, £, €), multipliers, R² scores, counts, durations, and years in the draft against your resume."
                      className="text-[10.5px] font-mono uppercase tracking-wider font-bold text-stone-600 dark:text-stone-300 cursor-help underline decoration-dotted decoration-stone-400/70 underline-offset-2"
                    >
                      Number & Fact Check
                    </span>
                    <span className="text-[10.5px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {factuality.confidenceScore}% grounded ({factuality.verifiedCount} verified
                      {factuality.reviewCount > 0 ? `, ${factuality.reviewCount} review` : ''})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {factuality.claims.map((c, idx) => (
                      <span
                        key={idx}
                        title={c.sourceHint}
                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono border ${
                          c.status === 'verified'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/60'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300/70 dark:border-amber-700/60'
                        }`}
                      >
                        {c.status === 'verified' ? '✓ ' : '⚠ '}
                        {c.claim}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Match-Grounded Interview Readiness & Talking Points */}
      {coverLetter && !isLoading && isInterviewPrepOpen && interviewQuestions.length > 0 && (
        <div className="rounded-2xl border border-amber-300/80 dark:border-amber-800/80 bg-amber-50/70 dark:bg-amber-950/30 p-4 sm:p-5 shadow-xs space-y-4 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-200/80 dark:border-amber-800/60">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-[10px] tracking-widest uppercase text-amber-800 dark:text-amber-400 font-bold">
                  Interview Prep
                </span>
                <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-amber-200/60 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/80 font-semibold">
                  {interviewQuestions.length} Questions
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-bold tracking-tight text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400" />
                Practice Questions & Answer Outlines
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Based on your resume and this job description
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto flex-shrink-0">
              <button
                type="button"
                onClick={handleCopyAllPrep}
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold text-amber-950 dark:text-amber-100 bg-amber-200/90 dark:bg-amber-900/60 hover:bg-amber-300 dark:hover:bg-amber-800/80 dark:hover:text-amber-50 border border-amber-300 dark:border-amber-700 transition-colors shadow-2xs whitespace-nowrap"
              >
                {copiedAllPrep ? (
                  <>
                    <CheckIcon className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                    <span>Copied All!</span>
                  </>
                ) : (
                  <>
                    <CopyIcon className="w-3.5 h-3.5 text-amber-800 dark:text-amber-300 flex-shrink-0" />
                    <span>Copy All Q&A</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsInterviewPrepOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 bg-white/90 dark:bg-stone-900/80 hover:bg-stone-100 dark:hover:bg-stone-800 border border-amber-300/70 dark:border-amber-800/70 transition-colors shadow-2xs whitespace-nowrap"
                title="Close interview prep"
              >
                <CloseIcon className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Close</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {interviewQuestions.map((q, idx) => {
              const isOpen = activeQuestionId === q.id;
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-amber-200/90 dark:border-amber-900/60 bg-white/85 dark:bg-stone-900/80 p-3.5 transition-all shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setActiveQuestionId(isOpen ? '' : q.id)}
                    className="w-full flex items-start justify-between text-left gap-3 select-none cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wide">
                          Q{idx + 1} · {q.category}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700 font-medium">
                          {q.competency}
                        </span>
                      </div>
                      <h4 className="text-xs sm:text-[13px] font-bold text-stone-900 dark:text-stone-100 leading-snug">
                        "{q.question}"
                      </h4>
                    </div>

                    <span className="text-xs font-mono text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800">
                      {isOpen ? 'Collapse' : 'Expand'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="mt-3 pt-3 border-t border-amber-200/60 dark:border-amber-900/50 space-y-2 text-xs leading-relaxed animate-in fade-in duration-100">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        <div className="p-2.5 rounded-lg bg-amber-50/50 dark:bg-amber-950/30 border border-amber-200/50 dark:border-amber-900/40">
                          <span className="font-mono text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 block mb-1">
                            Situation
                          </span>
                          <p className="text-stone-700 dark:text-stone-300 text-[11.5px]">
                            {q.star.situation}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-lg bg-amber-50/50 dark:bg-amber-950/30 border border-amber-200/50 dark:border-amber-900/40">
                          <span className="font-mono text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 block mb-1">
                            Action
                          </span>
                          <p className="text-stone-700 dark:text-stone-300 text-[11.5px]">
                            {q.star.action}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-lg bg-amber-50/50 dark:bg-amber-950/30 border border-amber-200/50 dark:border-amber-900/40">
                          <span className="font-mono text-[10px] uppercase font-bold text-emerald-800 dark:text-emerald-400 block mb-1">
                            Result
                          </span>
                          <p className="text-stone-700 dark:text-stone-300 text-[11.5px]">
                            {q.star.result}
                          </p>
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        value={mockNotes[q.id] || ''}
                        onChange={(e) =>
                          setMockNotes((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder="Practice your spoken answer here…"
                        className="w-full text-[11.5px] p-2 rounded-lg bg-white dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30 resize-none"
                      />
                    </div>
                  )}
                </div>
              );
            })}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-amber-200/60 dark:border-amber-900/50">
              <button
                type="button"
                onClick={handleAiCoach}
                disabled={aiPrepLoading}
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] w-full sm:w-auto px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-stone-950 disabled:opacity-60 transition-colors"
              >
                {aiPrepLoading ? (
                  <SpinnerIcon className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <SparklesIcon className="w-3.5 h-3.5" />
                )}
                <span>{aiQuestions ? 'Regenerate AI Questions' : 'Personalize with AI'}</span>
              </button>

              {aiPrepError && (
                <span className="text-[11px] text-amber-800 dark:text-amber-300">{aiPrepError}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Letter Container */}
      <div className="double-bezel">
        <div className="double-bezel-inner overflow-hidden min-h-[55vh] relative doc-surface-card">
          {/* Subtle Top Rule */}
          <div className="h-0.5 bg-stone-200/80 dark:bg-stone-800/80" />

          {/* Loading State (before first streamed token) */}
          {isLoading && !coverLetter && (
            <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-6 sm:p-10 bg-accent-50/20 dark:bg-accent-900/10">
              <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-800 shadow-md flex items-center justify-center mb-4 ring-1 ring-accent-200 dark:ring-accent-800 animate-pulse">
                <SpinnerIcon className="w-6 h-6 animate-spin text-accent-600 dark:text-accent-400" />
              </div>
              <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                Writing your cover letter…
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-sm">
                Matching your experience to the job description.
              </p>

              {/* Editorial Manuscript Skeleton Shimmer */}
              <div
                className="w-full max-w-[56ch] mt-7 p-5 sm:p-7 rounded-xl bg-[#fffdfa] dark:bg-stone-900 paper-grain border border-stone-200/80 dark:border-stone-800/80 shadow-xs space-y-3 text-left"
                aria-hidden="true"
              >
                <div className="h-3 w-36 rounded-full skeleton-shimmer" />
                <div className="h-2.5 w-24 rounded-full skeleton-shimmer mb-4" />
                <div className="h-2.5 w-full rounded-full skeleton-shimmer" />
                <div className="h-2.5 w-[94%] rounded-full skeleton-shimmer" />
                <div className="h-2.5 w-[88%] rounded-full skeleton-shimmer" />
                <div className="pt-2 space-y-2.5">
                  <div className="h-2.5 w-full rounded-full skeleton-shimmer" />
                  <div className="h-2.5 w-[91%] rounded-full skeleton-shimmer" />
                  <div className="h-2.5 w-[76%] rounded-full skeleton-shimmer" />
                </div>
              </div>
            </div>
          )}

          {/* Error State */}
          {error && !isLoading && (
            <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-8">
              <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 flex items-center justify-center mb-4 text-red-600 dark:text-red-400 font-bold text-lg">
                !
              </div>
              <h3 className="font-bold text-base text-gray-900 dark:text-gray-100 mb-1">
                Couldn’t generate your letter
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 max-w-md mb-5 leading-relaxed">
                {error}
              </p>
              <button
                onClick={onRegenerate}
                className="inline-flex items-center gap-1.5 bg-accent-600 hover:bg-accent-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-md active:scale-95"
              >
                <RegenerateIcon className="w-4 h-4 mr-1" /> Try Again
              </button>
            </div>
          )}

          {/* Empty Placeholder State */}
          {!isLoading && !coverLetter && !error && (
            <div className="flex flex-col items-center justify-center min-h-[38vh] sm:min-h-[48vh] text-center p-6 sm:p-8">
              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-white/70 dark:bg-white/[0.06] border border-stone-200/80 dark:border-white/12 flex items-center justify-center mb-3 sm:mb-4 text-stone-600 dark:text-stone-300 shadow-2xs">
                <EmptyLetterIcon className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>
              <p className="text-sm sm:text-base font-bold text-stone-800 dark:text-stone-200">
                Your cover letter will appear here
              </p>
              <p className="text-xs mt-1.5 text-stone-400 dark:text-stone-500 max-w-sm leading-relaxed">
                Add your resume and job description above, then click Generate Cover Letter.
              </p>
            </div>
          )}

          {/* Rendered Letter (supports live SSE streaming, Edit, Diff & Outreach formats) */}
          {!error && Boolean(coverLetter) && (
            <div className="p-4 sm:p-8 md:p-11 overflow-y-auto space-y-4 sm:space-y-5">
              {/* Format & View Mode Toolbar */}
              {!isLoading && (
                <div className="space-y-3 pb-3.5 border-b border-stone-200/70 dark:border-stone-800/70">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1.5 w-full lg:w-auto">
                      <div className="text-[10px] font-mono uppercase tracking-widest font-bold text-stone-400 dark:text-stone-500">
                        Output Format
                      </div>
                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                        {(
                          [
                            ['cover-letter', 'Cover Letter'],
                            ['linkedin-dm', 'LinkedIn DM'],
                            ['cold-email', 'Cold Email'],
                            ['short-answer', 'Why Us?'],
                            ['thank-you', 'Thank-You'],
                          ] as Array<[OutreachFormat, string]>
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => handleSwitchFormat(id)}
                            className={`inline-flex items-center justify-center min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all active:scale-[0.98] ${
                              id === 'cover-letter' ? 'col-span-2 sm:col-span-1' : ''
                            } ${
                              activeFormat === id
                                ? 'bg-amber-500 text-stone-950 shadow-2xs ring-1 ring-amber-400/70'
                                : 'bg-stone-100/90 dark:bg-stone-800/90 text-stone-700 dark:text-stone-200 border border-stone-200/70 dark:border-stone-700/70 hover:bg-stone-200/70 dark:hover:bg-stone-700'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {activeFormat === 'cover-letter' && (
                      <div className="space-y-1.5 w-full sm:w-auto flex-shrink-0">
                        <div className="text-[10px] font-mono uppercase tracking-widest font-bold text-stone-400 dark:text-stone-500 lg:text-right">
                          View
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div
                            ref={viewModeTabs.containerRef}
                            className="relative grid grid-cols-3 sm:inline-flex items-center gap-1 flex-1 sm:flex-initial bg-stone-100 dark:bg-stone-800 p-1 rounded-xl border border-stone-200/60 dark:border-stone-700/60"
                          >
                            <span
                              aria-hidden="true"
                              style={{
                                transform: `translate3d(${viewModeTabs.indicator.left}px, ${viewModeTabs.indicator.top}px, 0)`,
                                width: `${viewModeTabs.indicator.width}px`,
                                height: `${viewModeTabs.indicator.height}px`,
                                opacity: viewModeTabs.indicator.ready ? 1 : 0,
                              }}
                              className={`pointer-events-none absolute top-0 left-0 rounded-lg bg-white dark:bg-stone-900 shadow-2xs will-change-transform motion-reduce:transition-none ${
                                viewModeTabs.indicator.ready
                                  ? 'transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.32,1.12,0.4,1)]'
                                  : ''
                              }`}
                            />
                            {(['preview', 'edit', 'diff'] as const).map((m) => (
                              <button
                                key={m}
                                ref={viewModeTabs.registerItem(m)}
                                type="button"
                                disabled={m === 'diff' && !previousCoverLetter}
                                onClick={() => setViewMode(m)}
                                className={`relative z-10 min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition-colors duration-200 disabled:opacity-40 cursor-pointer ${
                                  viewMode === m
                                    ? 'text-stone-900 dark:text-stone-100'
                                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                                }`}
                              >
                                {m === 'diff' ? 'Compare' : m}
                              </button>
                            ))}
                          </div>
                          {viewMode === 'preview' && (
                            <button
                              type="button"
                              onClick={() => setIsHighlighting((v) => !v)}
                              title="Highlight matched job keywords (green) and metrics (amber)"
                              className={`min-h-[42px] px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                                isHighlighting
                                  ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-400/60'
                                  : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border-stone-200/60 dark:border-stone-700/60 hover:bg-stone-200/70'
                              }`}
                            >
                              {isHighlighting ? 'Highlights On' : 'Highlight'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeFormat === 'cover-letter' && viewMode === 'edit' && !isLoading && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-stone-500 dark:text-stone-400 font-mono uppercase text-[10px] tracking-wider font-bold mr-0.5 whitespace-nowrap">
                    AI Rewrite:
                  </span>
                  {REWRITE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={rewriteBusy}
                      title={opt.tip}
                      onClick={() => handleRewriteAction(opt.id)}
                      className="min-h-[34px] px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200/80 dark:border-amber-800/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 disabled:opacity-50"
                    >
                      {opt.label}
                    </button>
                  ))}
                  {rewriteBusy && <SpinnerIcon className="w-3.5 h-3.5 animate-spin text-amber-600 flex-shrink-0" />}
                </div>
              )}

              {rewriteNotice && (
                <div className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                  {rewriteNotice}
                </div>
              )}

              <div aria-live="polite" className="sr-only">
                {!isLoading && coverLetter ? 'Cover letter ready.' : ''}
              </div>

              {isFocusMode ? (
                <div className="doc-surface py-16 text-center text-xs font-mono text-stone-400 dark:text-stone-500">
                  Open in Focus View… Press Esc to return.
                </div>
              ) : (
                manuscriptBody
              )}
            </div>
          )}
        </div>
      </div>

      {/* Distraction-Free Focus View Overlay */}
      {isFocusMode && coverLetter && (
        <div
          className="fixed inset-0 z-50 bg-stone-100/72 dark:bg-[#0e1014]/76 backdrop-blur-md overflow-y-auto px-4 py-5 sm:px-8 sm:py-8 animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
          aria-label="Focus View"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsFocusMode(false);
          }}
        >
          <div className="max-w-[78ch] mx-auto space-y-4 pb-10">
            <div
              data-scrolled="true"
              className="sticky top-2 z-10 p-3 sm:px-4 rounded-2xl liquid-glass"
            >
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] tracking-widest uppercase font-bold text-amber-700 dark:text-amber-400">
                    Focus View
                  </span>
                  {activeFormat === 'cover-letter' && wordCount > 0 && (
                    <span className="font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400">
                      {wordCount} words
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                  {docTitle}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                {activeFormat === 'cover-letter' && onUpdateCoverLetter && !isLoading && (
                  <div className="inline-flex items-center gap-0.5 bg-stone-200/70 dark:bg-zinc-800 p-0.5 rounded-lg">
                    {(['preview', 'edit'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setViewMode(m)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize transition-colors ${
                          viewMode === m
                            ? 'bg-white dark:bg-zinc-900 text-stone-900 dark:text-stone-100 shadow-2xs'
                            : 'text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-zinc-900 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 transition-colors"
                >
                  {copied ? <CheckIcon className="w-3.5 h-3.5 text-emerald-500" /> : <CopyIcon className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsFocusMode(false)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:opacity-90 transition-opacity"
                >
                  <CloseIcon className="w-3.5 h-3.5" />
                  <span>Exit Focus View</span>
                </button>
              </div>
              </div>
            </div>

            {activeFormat === 'cover-letter' && viewMode === 'edit' && !isLoading && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-stone-500 dark:text-stone-400 font-mono uppercase text-[10px] tracking-wider font-bold mr-0.5 whitespace-nowrap">
                  AI Rewrite:
                </span>
                {REWRITE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={rewriteBusy}
                    title={opt.tip}
                    onClick={() => handleRewriteAction(opt.id)}
                    className="min-h-[34px] px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200/80 dark:border-amber-800/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 disabled:opacity-50"
                  >
                    {opt.label}
                  </button>
                ))}
                {rewriteBusy && <SpinnerIcon className="w-3.5 h-3.5 animate-spin text-amber-600 flex-shrink-0" />}
                {rewriteNotice && (
                  <span className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                    {rewriteNotice}
                  </span>
                )}
              </div>
            )}

            {manuscriptBody}
          </div>
        </div>
      )}
    </div>
  );
};
