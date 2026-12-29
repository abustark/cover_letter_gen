import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { InputSection } from './components/InputSection';
import { OutputSection } from './components/OutputSection';
import { ModeSelector } from './components/ModeSelector';
import { DraftsSection } from './components/DraftsSection';
import { TrackerSection } from './components/TrackerSection';
import { StepProgressRail } from './components/StepProgressRail';
import { ResumeVaultModal } from './components/ResumeVaultModal';
import { ByokModal } from './components/ByokModal';
import { useSlidingIndicator } from './components/UI';
import { generateCoverLetter } from './services/geminiService';
import { useAuth } from './services/auth';
import { loadSavedDrafts, persistDrafts, saveDraftItem, deleteDraftItem, clearAllDrafts, DRAFTS_STORAGE_KEY_V2 } from './services/draftStorage';
import {
  deleteApplication,
  deletePersona,
  listApplications,
  listPersonas,
  saveApplication,
  savePersona,
} from './services/appDb';
import { loadByokConfig } from './services/byok';
import { analyzeAtsSync } from './services/atsEngine';
import {
  ApplicationRecord,
  CoverLetterLength,
  GenerationMode,
  JobDescriptionInputType,
  OutreachSnippets,
  ResumePersona,
  Theme,
  Draft,
  Tone,
} from './types';
import { SparklesIcon } from './components/icons';
import { UpdateNotification } from './components/UpdateNotification';

const WORKSPACE_STORAGE_KEY = 'covercraft_workspace_v1';

const App: React.FC = () => {
  const initialWorkspace = (() => {
    try {
      const raw = localStorage.getItem(WORKSPACE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  // Inputs (auto-restored locally so accidental refreshes never lose work)
  const [resume, setResume] = useState<string>(() => initialWorkspace?.resume || '');
  const [jobDescription, setJobDescription] = useState<string>(
    () => initialWorkspace?.jobDescription || ''
  );
  const [jobUrl, setJobUrl] = useState<string>(() => initialWorkspace?.jobUrl || '');
  const [companyName, setCompanyName] = useState<string>(
    () => initialWorkspace?.companyName || ''
  );
  const [jobInputType, setJobInputType] = useState<JobDescriptionInputType>(() =>
    initialWorkspace?.jobInputType === JobDescriptionInputType.Url
      ? JobDescriptionInputType.Url
      : JobDescriptionInputType.Text
  );
  const [tone, setTone] = useState<Tone>(() => initialWorkspace?.tone || 'Professional');
  const [length, setLength] = useState<CoverLetterLength>(
    () => initialWorkspace?.length || 'standard'
  );
  const [customInstructions, setCustomInstructions] = useState<string>(
    () => initialWorkspace?.customInstructions || ''
  );

  // Outputs & State
  const [coverLetter, setCoverLetter] = useState('');
  const [previousCoverLetter, setPreviousCoverLetter] = useState<string | null>(null);
  const [outreachDrafts, setOutreachDrafts] = useState<OutreachSnippets>({});
  const [fetchedJobText, setFetchedJobText] = useState('');
  const [generationMeta, setGenerationMeta] = useState<{
    provider?: string;
    model?: string;
    durationMs?: number;
  } | null>(null);
  const [loadedDraftCompanyName, setLoadedDraftCompanyName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<GenerationMode>(GenerationMode.Standard);

  // Theme, Drafts, IndexedDB CRM & Resume Vault State
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem('theme') as Theme) || 'dark'
  );
  const [drafts, setDrafts] = useState<Draft[]>(() => loadSavedDrafts());
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [personas, setPersonas] = useState<ResumePersona[]>([]);
  const [isVaultOpen, setIsVaultOpen] = useState(false);
  const [isByokOpen, setIsByokOpen] = useState(false);
  const [byokActive, setByokActive] = useState(() => Boolean(loadByokConfig()?.apiKey));
  const [activeDockTab, setActiveDockTab] = useState<'drafts' | 'tracker'>('drafts');
  const [showOptionsHint, setShowOptionsHint] = useState(false);
  const [layoutMode, setLayoutMode] = useState<'stacked' | 'split'>(() => {
    try {
      return localStorage.getItem('covercraft_layout_mode') === 'split' ? 'split' : 'stacked';
    } catch {
      return 'stacked';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('covercraft_layout_mode', layoutMode);
    } catch {
      // Storage unavailable
    }
  }, [layoutMode]);

  const { user, isAuthenticated, getValidToken } = useAuth();

  useEffect(() => {
    listApplications().then(setApplications).catch(() => {});
    listPersonas().then(setPersonas).catch(() => {});
  }, []);

  // Auto-save in-progress workspace inputs locally (debounced)
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(
          WORKSPACE_STORAGE_KEY,
          JSON.stringify({
            resume,
            jobDescription,
            jobUrl,
            jobInputType,
            companyName,
            tone,
            length,
            customInstructions,
          })
        );
      } catch {
        // Ignore quota error
      }
    }, 500);
    return () => clearTimeout(t);
  }, [resume, jobDescription, jobUrl, jobInputType, companyName, tone, length, customInstructions]);

  // Theme effect
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // When switching to URL input, force Search Grounding mode.
  useEffect(() => {
    if (jobInputType === JobDescriptionInputType.Url) {
      setMode(GenerationMode.SearchGrounding);
    }
  }, [jobInputType]);

  // Sync drafts if modified in another tab
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === DRAFTS_STORAGE_KEY_V2) {
        setDrafts(loadSavedDrafts());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleSaveDraft = (): boolean => {
    if (!coverLetter) return false;
    const effectiveCompany = (loadedDraftCompanyName !== null ? loadedDraftCompanyName : companyName).trim();
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `draft-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const newDraft: Draft = {
      id,
      companyName: effectiveCompany || 'Untitled Draft',
      coverLetter,
      createdAt: new Date().toISOString(),
      outreach:
        Object.keys(outreachDrafts).length > 0 ? { ...outreachDrafts } : undefined,
    };
    const result = saveDraftItem(newDraft);
    if (result.success) {
      setDrafts(result.drafts);
      setStorageNotice(result.error || null);
      return true;
    }
    setStorageNotice(result.error || 'Could not save draft to local browser storage.');
    return false;
  };

  const handleDeleteDraft = (draftId: string) => {
    const result = deleteDraftItem(draftId);
    setDrafts(result.drafts);
    if (result.error) {
      setStorageNotice(result.error);
    }
  };

  const handleClearAllDrafts = () => {
    clearAllDrafts();
    setDrafts([]);
  };

  const handleLoadDraft = (draft: Draft) => {
    setCoverLetter(draft.coverLetter);
    setOutreachDrafts(draft.outreach ? { ...draft.outreach } : {});
    setLoadedDraftCompanyName(draft.companyName === 'Untitled Draft' ? '' : draft.companyName);
    // Preserves companyName in Input 02 without overwriting it
    document.getElementById('output-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCloseDraft = () => {
    setCoverLetter('');
    setOutreachDrafts({});
    setLoadedDraftCompanyName(null);
  };

  const layoutToggle = useSlidingIndicator(layoutMode);
  const dockTabs = useSlidingIndicator(activeDockTab);

  const effectiveJobText =
    jobInputType === JobDescriptionInputType.Text ? jobDescription : fetchedJobText;

  // Memoize ATS analysis so SSE token streaming never re-runs tokenization twice per frame
  const liveAts = useMemo(
    () => (resume.trim() && effectiveJobText.trim() ? analyzeAtsSync(resume, effectiveJobText) : null),
    [resume, effectiveJobText]
  );

  const handleTrackCurrentLetter = async () => {
    if (!coverLetter.trim()) return;
    const effectiveCompany =
      (loadedDraftCompanyName !== null ? loadedDraftCompanyName : companyName).trim() ||
      'Untitled Company';
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `app-${Date.now()}`;
    const now = new Date().toISOString();
    const ats =
      resume.trim() && effectiveJobText.trim()
        ? analyzeAtsSync(resume, effectiveJobText)
        : null;
    const next = await saveApplication({
      id,
      companyName: effectiveCompany,
      roleTitle: 'Role not set',
      jobUrl: jobInputType === JobDescriptionInputType.Url ? jobUrl.trim() || undefined : undefined,
      status: 'Applied',
      atsScoreAfter: ats?.score,
      missingKeywords: ats?.missing_keywords,
      tone,
      mode,
      coverLetter,
      createdAt: now,
      updatedAt: now,
    });
    setApplications(next);
    setActiveDockTab('tracker');
    document.getElementById('archive-dock')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Auto-dismiss floating "options above" hint after 8 seconds
  useEffect(() => {
    if (!showOptionsHint) return;
    const t = window.setTimeout(() => setShowOptionsHint(false), 8000);
    return () => window.clearTimeout(t);
  }, [showOptionsHint]);

  const scrollToLetterSheet = () => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const target =
          document.getElementById('cover-letter-sheet') ||
          document.getElementById('output-section');
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  };

  // Re-scroll to #cover-letter-sheet AFTER generation ends and the Action Deck +
  // Review Before Sending checklist finish mounting above the letter (prevents
  // those newly-mounted cards from pushing the letter down off-screen).
  const hasCoverLetter = Boolean(coverLetter);
  useEffect(() => {
    if (!isLoading && showOptionsHint && hasCoverLetter) {
      scrollToLetterSheet();
    }
  }, [isLoading, showOptionsHint, hasCoverLetter]);

  const handleGenerate = useCallback(async () => {
    const token = getValidToken();
    if (!isAuthenticated || !token) {
      setError('Sign in with Google to generate your cover letter.');
      document.getElementById('input-section')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const isJobInputValid =
      (jobInputType === JobDescriptionInputType.Text && jobDescription.trim()) ||
      (jobInputType === JobDescriptionInputType.Url && jobUrl.trim());

    if (!resume.trim() || !isJobInputValid) {
      setError('Add your resume and a job description or link first.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setShowOptionsHint(false);
    setCoverLetter((prev) => {
      if (prev.trim()) setPreviousCoverLetter(prev);
      return '';
    });
    setGenerationMeta(null);
    setOutreachDrafts({});
    setLoadedDraftCompanyName(null);
    setStorageNotice(null);

    let scrolledToOutput = false;
    try {
      const jobInput = {
        type: jobInputType,
        value: jobInputType === JobDescriptionInputType.Text ? jobDescription : jobUrl,
      };

      const response = await generateCoverLetter(
        resume,
        jobInput,
        mode,
        tone,
        token,
        companyName,
        customInstructions,
        (partialText) => {
          setCoverLetter(partialText);
            if (!scrolledToOutput) {
              scrolledToOutput = true;
              scrollToLetterSheet();
            }
          },
          length
        );

      const text = response.text;
      if (text) {
        setCoverLetter(text);
        setGenerationMeta({
          provider: response.provider,
          model: response.model,
          durationMs: response.durationMs,
        });
        if (!scrolledToOutput) {
          scrollToLetterSheet();
        }
        setShowOptionsHint(true);
      } else {
        setError('Couldn’t generate a cover letter — the response came back empty. Please try again.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      console.error('Generation error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [resume, jobDescription, jobUrl, jobInputType, mode, tone, length, companyName, customInstructions, isAuthenticated, getValidToken]);

  // Global keyboard shortcuts: Cmd/Ctrl+Enter to generate, Cmd/Ctrl+S to save draft
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key === 'Enter' && !isLoading) {
        e.preventDefault();
        handleGenerate();
      } else if (e.key.toLowerCase() === 's' && coverLetter.trim()) {
        e.preventDefault();
        handleSaveDraft();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleGenerate, isLoading, coverLetter]);

  return (
    <div className="min-h-[100dvh] font-sans text-gray-900 dark:text-gray-100 transition-colors duration-300 relative">
      <div
        aria-hidden="true"
        className="ambient-canvas fixed inset-0 -z-10 pointer-events-none"
      />

      <Header
        theme={theme}
        setTheme={setTheme}
        onOpenVault={() => setIsVaultOpen(true)}
        vaultCount={personas.length}
        onOpenByok={() => setIsByokOpen(true)}
        byokActive={byokActive}
      />

      <main
        className={`container mx-auto px-4 md:px-6 pt-24 sm:pt-28 pb-28 transition-[max-width] duration-300 ${
          layoutMode === 'split' ? 'max-w-5xl xl:max-w-[1440px]' : 'max-w-5xl'
        }`}
      >
        {/* Hero Section */}
        <div className="mb-8 sm:mb-10 text-center sm:text-left">
          <div className="hidden xl:flex justify-end mb-3">
            <div
              ref={layoutToggle.containerRef}
              className="relative inline-flex items-center p-0.5 rounded-full bg-white/45 dark:bg-white/8 border border-black/8 dark:border-white/12 shadow-2xs"
              role="group"
              aria-label="Page layout"
            >
              <span
                aria-hidden="true"
                style={{
                  transform: `translate3d(${layoutToggle.indicator.left}px, ${layoutToggle.indicator.top}px, 0)`,
                  width: `${layoutToggle.indicator.width}px`,
                  height: `${layoutToggle.indicator.height}px`,
                  opacity: layoutToggle.indicator.ready ? 1 : 0,
                }}
                className={`pointer-events-none absolute top-0 left-0 rounded-full bg-white/90 dark:bg-white/18 shadow-2xs will-change-transform motion-reduce:transition-none ${
                  layoutToggle.indicator.ready
                    ? 'transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.32,1.12,0.4,1)]'
                    : ''
                }`}
              />
              {(['stacked', 'split'] as const).map((opt) => (
                <button
                  key={opt}
                  ref={layoutToggle.registerItem(opt)}
                  type="button"
                  onClick={() => setLayoutMode(opt)}
                  className={`relative z-10 min-h-[26px] px-2.5 rounded-full text-[11px] font-semibold capitalize transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                    layoutMode === opt
                      ? 'text-stone-900 dark:text-stone-100'
                      : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                  }`}
                  title={
                    opt === 'split'
                      ? 'Show inputs and cover letter side by side'
                      : 'Show sections stacked vertically'
                  }
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-stone-900 dark:text-stone-50 leading-[1.14]">
            Craft a cover letter that{' '}
            <em className="font-serif italic font-normal text-accent-700 dark:text-accent-400">
              commands attention.
            </em>
          </h1>

          <p className="mt-3.5 text-sm sm:text-base text-stone-600 dark:text-stone-400 max-w-2xl leading-relaxed">
            Match your real resume experience to the job description — ready to review, edit, and send without made-up credentials.
          </p>
        </div>

        {/* Editorial Step Progress Rail */}
        <StepProgressRail
          hasResume={Boolean(resume.trim())}
          hasJob={Boolean(
            jobInputType === JobDescriptionInputType.Text ? jobDescription.trim() : jobUrl.trim()
          )}
          hasManuscript={Boolean(coverLetter.trim())}
          hasTracked={applications.length > 0}
          onJumpToResume={() =>
            document.getElementById('resume-input-card')?.scrollIntoView({ behavior: 'smooth' })
          }
          onJumpToJob={() =>
            document.getElementById('job-input-card')?.scrollIntoView({ behavior: 'smooth' })
          }
          onJumpToManuscript={() =>
            document.getElementById('output-section')?.scrollIntoView({ behavior: 'smooth' })
          }
          onJumpToTrack={() => {
            setActiveDockTab('tracker');
            document.getElementById('archive-dock')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        {/* Workspace Control Strip: Model Intelligence */}
        <div className="mb-8 p-3.5 sm:p-5 rounded-2xl liquid-glass-subtle">
          <ModeSelector
            currentMode={mode}
            setMode={setMode}
            disabled={jobInputType === JobDescriptionInputType.Url}
          />
        </div>

        {storageNotice && (
          <div className="mb-6 rounded-xl border border-amber-300/80 dark:border-amber-700/80 bg-amber-50/70 dark:bg-amber-900/20 p-3.5 text-xs text-amber-800 dark:text-amber-300 shadow-xs">
            {storageNotice}
          </div>
        )}

        {/* Inputs + Manuscript Studio (optional xl split-pane) */}
        <div
          className={
            layoutMode === 'split' ? 'xl:grid xl:grid-cols-2 xl:gap-6 xl:items-start' : ''
          }
        >
          {/* Inputs Workspace */}
          <div
            className={layoutMode === 'split' ? 'mb-12 xl:mb-0 min-w-0' : 'mb-12'}
            id="input-section"
          >
            <InputSection
              resume={resume}
              setResume={setResume}
              jobDescription={jobDescription}
              setJobDescription={setJobDescription}
              jobUrl={jobUrl}
              setJobUrl={setJobUrl}
              jobInputType={jobInputType}
              setJobInputType={setJobInputType}
              companyName={companyName}
              setCompanyName={setCompanyName}
              onGenerate={handleGenerate}
              isLoading={isLoading}
              tone={tone}
              setTone={setTone}
              length={length}
              setLength={setLength}
              customInstructions={customInstructions}
              setCustomInstructions={setCustomInstructions}
              fetchedJobText={fetchedJobText}
              setFetchedJobText={setFetchedJobText}
            />
          </div>

          {/* Document Preview & Export Section */}
          <div className={layoutMode === 'split' ? 'xl:sticky xl:top-20 min-w-0' : ''}>
            <OutputSection
              splitPane={layoutMode === 'split'}
              coverLetter={coverLetter}
              previousCoverLetter={previousCoverLetter}
              onUpdateCoverLetter={(next) => setCoverLetter(next)}
              isLoading={isLoading}
              error={error}
              onRegenerate={handleGenerate}
              onSave={handleSaveDraft}
              onClose={handleCloseDraft}
              onTrackLetter={handleTrackCurrentLetter}
              outreachDrafts={outreachDrafts}
              onOutreachDraftsChange={setOutreachDrafts}
              companyName={loadedDraftCompanyName !== null ? loadedDraftCompanyName : companyName}
              resumeText={resume}
              jobText={effectiveJobText || jobUrl}
              tone={tone}
              generationMeta={generationMeta}
            />
          </div>
        </div>

        {/* Unified Bottom Dock: Saved Drafts · Application Tracker & Analytics */}
        <section id="archive-dock" className="mt-16 scroll-mt-24 space-y-5">
          <div
            ref={dockTabs.containerRef}
            role="tablist"
            aria-label="Saved drafts and job tracker"
            className="relative grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1.5 p-1.5 rounded-2xl liquid-glass"
          >
            <span
              aria-hidden="true"
              style={{
                transform: `translate3d(${dockTabs.indicator.left}px, ${dockTabs.indicator.top}px, 0)`,
                width: `${dockTabs.indicator.width}px`,
                height: `${dockTabs.indicator.height}px`,
                opacity: dockTabs.indicator.ready ? 1 : 0,
              }}
              className={`pointer-events-none absolute top-0 left-0 z-[5] rounded-xl bg-white/75 dark:bg-white/15 border border-white/45 dark:border-white/15 shadow-xs will-change-transform motion-reduce:transition-none ${
                dockTabs.indicator.ready
                  ? 'transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.32,1.12,0.4,1)]'
                  : ''
              }`}
            />
            <button
              ref={dockTabs.registerItem('drafts')}
              type="button"
              role="tab"
              aria-selected={activeDockTab === 'drafts'}
              onClick={() => setActiveDockTab('drafts')}
              className={`relative z-10 inline-flex items-center justify-center gap-2 min-h-[40px] px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                activeDockTab === 'drafts'
                  ? 'text-stone-900 dark:text-stone-100'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <span>Saved Drafts</span>
              <span className="font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded-full bg-black/6 dark:bg-white/12 text-stone-700 dark:text-stone-200">
                {drafts.length}
              </span>
            </button>

            <button
              ref={dockTabs.registerItem('tracker')}
              type="button"
              role="tab"
              aria-selected={activeDockTab === 'tracker'}
              onClick={() => setActiveDockTab('tracker')}
              className={`relative z-10 inline-flex items-center justify-center gap-2 min-h-[40px] px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                activeDockTab === 'tracker'
                  ? 'text-stone-900 dark:text-stone-100'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <span>Job Tracker</span>
              <span className="font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded-full bg-black/6 dark:bg-white/12 text-stone-700 dark:text-stone-200">
                {applications.length}
              </span>
            </button>
          </div>

          {activeDockTab === 'drafts' ? (
            <DraftsSection
              embedded
              drafts={drafts}
              onLoad={handleLoadDraft}
              onDelete={handleDeleteDraft}
              onClearAll={handleClearAllDrafts}
              onImportDrafts={(imported) => {
                const result = persistDrafts(imported);
                setDrafts(result.success ? loadSavedDrafts() : imported);
                if (result.error) setStorageNotice(result.error);
              }}
            />
          ) : (
            <TrackerSection
              embedded
              applications={applications}
              personas={personas}
              userSub={user?.sub}
              onSave={async (rec) => {
                const next = await saveApplication(rec);
                setApplications(next);
              }}
              onDelete={async (id) => {
                const next = await deleteApplication(id);
                setApplications(next);
              }}
              onRestoreCloud={async (data) => {
                for (const a of data.applications) await saveApplication(a);
                for (const p of data.personas) await savePersona(p);
                setApplications(await listApplications());
                setPersonas(await listPersonas());
              }}
              currentContext={{
                companyName: loadedDraftCompanyName !== null ? loadedDraftCompanyName : companyName,
                jobUrl: jobInputType === JobDescriptionInputType.Url ? jobUrl : '',
                coverLetter,
                atsScore: liveAts?.score,
                missingKeywords: liveAts?.missing_keywords,
              }}
            />
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="render-auto border-t border-gray-200/70 dark:border-white/10 mt-20 bg-white/35 dark:bg-zinc-950/35">
        <div className="container mx-auto max-w-5xl px-4 py-8 text-xs text-gray-500 dark:text-gray-400 text-center flex flex-col items-center gap-2.5">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse flex-shrink-0" />
            <span className="font-semibold text-stone-700 dark:text-stone-300">
              CoverCraft Studio v2.9.1
            </span>
            <span className="text-gray-300 dark:text-gray-700 hidden sm:inline">·</span>
            <span>Server-Verified Authentication</span>
            <span className="text-gray-300 dark:text-gray-700 hidden sm:inline">·</span>
            <span>SSRF Protected</span>
          </div>
          <span className="leading-relaxed">
            Client-side PDF/DOCX/.tex parsing · Extracted text sent only on generate · Drafts &amp; tracker stored locally (IndexedDB/localStorage)
          </span>
          <span className="text-[11px] text-gray-400 dark:text-gray-500">
            © {new Date().getFullYear()} ABu. All rights reserved.
          </span>
          <a
            className="foot-cta"
            href="https://abufolio.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="foot-cta-kicker">Like this build? There's more of my work</span>
            <span className="foot-cta-link">Open my portfolio ↗</span>
          </a>
        </div>
      </footer>

      {showOptionsHint && !isLoading && coverLetter && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[min(26rem,calc(100vw-2rem))] animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          <div
            data-scrolled="true"
            className="liquid-glass rounded-full border border-amber-500/35 px-3.5 py-2 shadow-xl"
          >
            <div className="relative z-10 flex items-center justify-between gap-2.5 text-xs">
              <span className="inline-flex items-center gap-2 min-w-0 text-stone-800 dark:text-stone-100 font-medium">
                <SparklesIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                <span className="truncate">Options above: save, export &amp; prep</span>
              </span>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowOptionsHint(false);
                    document.getElementById('output-section')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500 hover:bg-amber-400 text-stone-950 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Options ↑
                </button>
                <button
                  type="button"
                  onClick={() => setShowOptionsHint(false)}
                  aria-label="Dismiss tip"
                  className="w-6 h-6 rounded-full inline-flex items-center justify-center text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  ×
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <UpdateNotification />

      <ResumeVaultModal
        isOpen={isVaultOpen}
        onClose={() => setIsVaultOpen(false)}
        personas={personas}
        currentResume={resume}
        jobText={effectiveJobText || jobUrl}
        onSavePersona={async (p) => {
          setPersonas(await savePersona(p));
        }}
        onDeletePersona={async (id) => {
          setPersonas(await deletePersona(id));
        }}
        onLoadPersona={(p) => setResume(p.content)}
      />

      <ByokModal
        isOpen={isByokOpen}
        onClose={() => setIsByokOpen(false)}
        onChange={(active) => setByokActive(active)}
      />
    </div>
  );
};

export default App;
