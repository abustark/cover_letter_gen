import React, { useMemo, useRef, useState, ChangeEvent, DragEvent } from 'react';
import {
  SparklesIcon,
  UploadIcon,
  FileIcon,
  SpinnerIcon,
  SampleDocIcon,
  LockIcon,
  CheckIcon,
  DownloadIcon,
  CloseIcon,
} from './icons';
import { CoverLetterLength, JobDescriptionInputType, Tone } from '../types';
import { extractJobMetaFromText } from '../services/jdExtractor';
import { fetchJobDescriptionFromUrl, formatResumeText } from '../services/geminiService';
import { cleanCrampedResumeText, injectPhraseIntoResume } from '../services/resumeCleaner';
import {
  downloadAtsResumePdf,
  downloadLatexResume,
  generateLatexFromResumeText,
  injectIntoLatexSource,
  openLatexInOverleaf,
  removePhraseFromLatexSource,
  extractCleanTextFromLatex,
} from '../services/resumeExportService';
import { Button, Segmented, Field } from './UI';
import { GoogleButton } from './GoogleButton';
import { useAuth } from '../services/auth';
import { AtsScoreCard } from './AtsScoreCard';

const loadPdfjs = () => import('pdfjs-dist');

const MAX_RESUME_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_PDF_PAGES = 10;
const MAX_RESUME_TEXT_LENGTH = 50000;

const RESUME_EXAMPLE = `
--- Professional Summary ---
Dynamic and results-oriented Software Engineer with 5+ years of experience in developing, testing, and maintaining web applications. Proficient in JavaScript, React, and Node.js. Proven ability to collaborate with cross-functional teams to deliver high-quality software solutions.

--- Experience ---
Senior Frontend Developer | Tech Solutions Inc. | 2020 - Present
- Led the development of a new customer-facing dashboard using React and Redux, resulting in a 20% increase in user engagement.
- Mentored junior developers, improving team productivity by 15%.

--- Skills ---
- Languages: JavaScript, TypeScript, Python
- Frameworks: React, Node.js, Express
- Tools: Git, Docker, Webpack

--- Education ---
Bachelor of Science in Computer Science
State University, 2015-2019
`.trim();

const JOB_DESC_EXAMPLE = `
Frontend Engineer at Innovate Corp

Innovate Corp is seeking a passionate Frontend Engineer to join our growing team. You will be responsible for building and maintaining our user-facing web applications.

--- Responsibilities ---
- Develop new user-facing features using React.js
- Build reusable components and front-end libraries for future use
- Translate designs and wireframes into high-quality code
- Optimize components for maximum performance across a vast array of web-capable devices and browsers

--- Qualifications ---
- 3+ years of experience with React.js
- Strong proficiency in JavaScript, including DOM manipulation and the JavaScript object model
- Experience with popular React.js workflows (such as Redux or Zustand)
- Familiarity with RESTful APIs
`.trim();

const TONES: Tone[] = ['Professional', 'Enthusiastic', 'Confident', 'Creative'];
const JOB_TYPES: readonly JobDescriptionInputType[] = [
  JobDescriptionInputType.Text,
  JobDescriptionInputType.Url,
];

const ExampleToggle: React.FC<{ title: string; content: string }> = ({ title, content }) => {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-stone-600 dark:text-stone-400 hover:text-amber-700 dark:hover:text-amber-400 transition-colors px-2.5 py-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 border border-transparent hover:border-stone-200 dark:hover:border-stone-700 active:scale-95"
      >
        <SampleDocIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
        <span>{open ? 'Hide sample' : `Sample ${title.toLowerCase()}`}</span>
      </button>
      {open && (
        <pre className="mt-2.5 p-4 bg-gray-50/80 dark:bg-gray-900/80 border border-gray-200/80 dark:border-gray-800/80 rounded-xl text-[11px] leading-relaxed text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-mono overflow-x-auto shadow-inner">
          {content}
        </pre>
      )}
    </div>
  );
};

interface InputSectionProps {
  resume: string;
  setResume: (value: string) => void;
  jobDescription: string;
  setJobDescription: (value: string) => void;
  jobUrl: string;
  setJobUrl: (value: string) => void;
  jobInputType: JobDescriptionInputType;
  setJobInputType: (type: JobDescriptionInputType) => void;
  companyName: string;
  setCompanyName: (value: string) => void;
  onGenerate: () => void;
  isLoading: boolean;
  tone: Tone;
  setTone: (tone: Tone) => void;
  length?: CoverLetterLength;
  setLength?: (length: CoverLetterLength) => void;
  customInstructions?: string;
  setCustomInstructions?: (value: string) => void;
  fetchedJobText?: string;
  setFetchedJobText?: (value: string) => void;
}

export const InputSection: React.FC<InputSectionProps> = ({
  resume,
  setResume,
  jobDescription,
  setJobDescription,
  jobUrl,
  setJobUrl,
  jobInputType,
  setJobInputType,
  companyName,
  setCompanyName,
  onGenerate,
  isLoading,
  tone,
  setTone,
  length = 'standard',
  setLength,
  customInstructions = '',
  setCustomInstructions,
  fetchedJobText = '',
  setFetchedJobText,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileParsing, setFileParsing] = useState(false);
  const [isFormatting, setIsFormatting] = useState(false);
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState('');
  const [uploadWithFormatting, setUploadWithFormatting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [injectedLines, setInjectedLines] = useState<Array<{ id: string; keyword: string; phrase: string }>>([]);
  const [rawLatexSource, setRawLatexSource] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [fetchUrlError, setFetchUrlError] = useState<string | null>(null);
  const [showFetchedPreview, setShowFetchedPreview] = useState(false);

  const detectedJobMeta = useMemo(() => {
    const source = jobInputType === JobDescriptionInputType.Text ? jobDescription : fetchedJobText;
    return extractJobMetaFromText(source);
  }, [jobInputType, jobDescription, fetchedJobText]);

  const jdWordCount = useMemo(
    () => (jobDescription.trim() ? jobDescription.trim().split(/\s+/).length : 0),
    [jobDescription]
  );

  const handleFetchUrlPreview = async () => {
    const trimmed = jobUrl.trim();
    if (!trimmed) {
      setFetchUrlError('Enter a valid HTTPS job posting URL first.');
      return;
    }
    const token = getValidToken();
    if (!isAuthenticated || !token) {
      setFetchUrlError('Sign in with Google to preview job postings from URLs.');
      return;
    }
    setIsFetchingUrl(true);
    setFetchUrlError(null);
    try {
      const text = await fetchJobDescriptionFromUrl(trimmed, token);
      setFetchedJobText?.(text);
      setShowFetchedPreview(false);
    } catch (err) {
      setFetchUrlError(err instanceof Error ? err.message : 'Could not fetch posting preview.');
    } finally {
      setIsFetchingUrl(false);
    }
  };

  const { isAuthenticated, signInError, getValidToken } = useAuth();

  const handleFileClick = (withFormatting: boolean) => {
    setUploadWithFormatting(withFormatting);
    fileInputRef.current?.click();
  };

  const processFile = async (file: File) => {
    setFileError('');
    setFileName(file.name);

    if (file.size > MAX_RESUME_FILE_SIZE) {
      setFileError('File exceeds 5 MB limit. Please upload a smaller file or paste your resume text.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const lowerName = file.name.toLowerCase();
    const isPdf = lowerName.endsWith('.pdf') || file.type === 'application/pdf';
    const isDocx =
      lowerName.endsWith('.docx') ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const isTex =
      lowerName.endsWith('.tex') ||
      file.type === 'text/x-tex' ||
      file.type === 'application/x-tex';

    if (!isPdf && !isDocx && !isTex) {
      setFileError('Unsupported file type. Please upload a PDF (.pdf), Word document (.docx), or LaTeX (.tex).');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setFileParsing(true);
    setIsFormatting(false);
    setResume('');
    setInjectedLines([]);

    let rawText = '';
    try {
      if (isTex) {
        const textContent = await file.text();
        setRawLatexSource(textContent);

        // Convert LaTeX into clean plain text for resume analysis (strips preambles, \definecolor, rgb, and macros)
        rawText = extractCleanTextFromLatex(textContent);

        if (rawText.replace(/\s/g, '').length < 30) {
          throw new Error('No readable text found in this LaTeX document. Please paste your resume text directly.');
        }
      } else {
        setRawLatexSource(null);
        const arrayBuffer = await file.arrayBuffer();

        if (isPdf) {
        const pdfjs = await loadPdfjs();
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/build/pdf.worker.mjs',
          import.meta.url
        ).toString();

        let pdf;
        try {
          pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
        } catch (pdfErr) {
          const errStr = String(pdfErr).toLowerCase();
          if (errStr.includes('password')) {
            throw new Error('This PDF is password-protected. Please upload an unprotected copy or paste the text.');
          }
          throw new Error('Could not read this PDF. The file may be corrupted.');
        }

        if (pdf.numPages > MAX_PDF_PAGES) {
          throw new Error(`PDF has ${pdf.numPages} pages, exceeding the ${MAX_PDF_PAGES}-page limit. Please upload a shorter resume or paste the text.`);
        }

        const pageTexts: string[] = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          
          const lines: string[] = [];
          let currentLine = '';
          let lastY: number | null = null;

          for (const rawItem of textContent.items) {
            if (!('str' in rawItem)) continue;
            const item = rawItem as { str: string; transform?: number[]; hasEOL?: boolean; height?: number };
            const str = item.str;
            if (!str && !item.hasEOL) continue;

            const currentY = item.transform ? item.transform[5] : null;

            if (lastY !== null && currentY !== null) {
              const deltaY = Math.abs(currentY - lastY);
              // In PDF coordinates, a vertical position shift indicates a line break
              if (deltaY > 3 || item.hasEOL) {
                if (currentLine.trim()) {
                  lines.push(currentLine.trim());
                }
                // Larger vertical spacing indicates a paragraph or section gap
                if (deltaY > 14) {
                  lines.push('');
                }
                currentLine = str;
              } else {
                if (currentLine && !currentLine.endsWith(' ') && !str.startsWith(' ')) {
                  currentLine += ' ';
                }
                currentLine += str;
              }
            } else {
              currentLine += str;
            }

            if (item.hasEOL) {
              if (currentLine.trim()) {
                lines.push(currentLine.trim());
              }
              currentLine = '';
            }

            if (currentY !== null) {
              lastY = currentY;
            }
          }

          if (currentLine.trim()) {
            lines.push(currentLine.trim());
          }

          pageTexts.push(lines.join('\n'));
        }
        rawText = pageTexts.join('\n\n').trim();

        if (rawText.replace(/\s/g, '').length < 50) {
          throw new Error('This PDF appears to be scanned or contains only images with no selectable text. Please upload a text-based document or paste your resume text.');
        }
      } else {
        const mammoth = (await import('mammoth')).default;
        try {
          const result = await mammoth.extractRawText({ arrayBuffer });
          rawText = result.value.trim();
        } catch {
          throw new Error('Could not read this DOCX file. It may be corrupted or password-protected. Please paste the text directly.');
        }

        if (rawText.replace(/\s/g, '').length < 50) {
          throw new Error('No readable text found in this document. Please paste your resume text.');
        }
      }
    }

      // Clean and structure extracted text heuristically (formats headers, bullet points, line breaks)
      rawText = cleanCrampedResumeText(rawText);

      if (rawText.length > MAX_RESUME_TEXT_LENGTH) {
        rawText = rawText.slice(0, MAX_RESUME_TEXT_LENGTH);
      }
    } catch (err) {
      console.error('File parsing error:', err);
      setFileError(err instanceof Error ? err.message : 'Failed to parse file.');
      setFileName('');
      setFileParsing(false);
      return;
    } finally {
      setFileParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }

    if (uploadWithFormatting) {
      const token = getValidToken();
      if (token) {
        setIsFormatting(true);
        try {
          const formattedText = await formatResumeText(rawText, token);
          setResume(formattedText);
        } catch (err) {
          console.error('Resume formatting error:', err);
          setFileError(
            err instanceof Error
              ? `${err.message} (Using cleanly formatted text)`
              : 'AI formatting unavailable. Using cleanly formatted text.'
          );
          setResume(rawText);
        } finally {
          setIsFormatting(false);
        }
      } else {
        setResume(rawText);
        setFileError('Formatted locally. Sign in with Google for AI-powered structuring.');
      }
    } else {
      setResume(rawText);
    }
  };

  const handleAutoFormat = async () => {
    const textToFormat = resume.trim();
    if (!textToFormat) {
      handleFileClick(true);
      return;
    }

    const token = getValidToken();
    if (!token) {
      const cleaned = cleanCrampedResumeText(textToFormat);
      setResume(cleaned);
      setFileError('Formatted locally. Sign in with Google for AI-powered structuring.');
      return;
    }

    setIsFormatting(true);
    setFileError('');
    try {
      const formatted = await formatResumeText(textToFormat, token);
      setResume(formatted);
    } catch (err) {
      console.error('Auto-Format error:', err);
      const cleaned = cleanCrampedResumeText(textToFormat);
      setResume(cleaned);
      setFileError(
        err instanceof Error
          ? `${err.message} (Applied local formatting)`
          : 'AI formatting unavailable. Applied local formatting.'
      );
    } finally {
      setIsFormatting(false);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleInjectPhrase = (keyword: string, phrase: string) => {
    const updated = injectPhraseIntoResume(resume, phrase);
    setResume(updated);

    if (rawLatexSource) {
      const updatedLatex = injectIntoLatexSource(rawLatexSource, phrase);
      setRawLatexSource(updatedLatex);
    }

    setInjectedLines((prev) => [
      ...prev.filter((item) => item.keyword.toLowerCase() !== keyword.toLowerCase()),
      { id: `${Date.now()}-${keyword}`, keyword, phrase },
    ]);
  };

  const handleRemoveInjectedLine = (itemToRemove: { id: string; keyword: string; phrase: string }) => {
    const escaped = itemToRemove.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const patterns = [
      new RegExp(`(?:\\r?\\n)?\\s*[-•*]\\s*${escaped}\\s*`, 'g'),
      new RegExp(`(?:\\r?\\n)?\\s*${escaped}\\s*`, 'g'),
    ];
    let updated = resume;
    for (const p of patterns) {
      if (p.test(updated)) {
        updated = updated.replace(p, '\n');
        break;
      }
    }
    updated = updated.replace(/\n{3,}/g, '\n\n').trim();
    setResume(updated);

    if (rawLatexSource) {
      const updatedLatex = removePhraseFromLatexSource(rawLatexSource, itemToRemove.phrase);
      setRawLatexSource(updatedLatex);
    }

    setInjectedLines((prev) => prev.filter((item) => item.id !== itemToRemove.id));
  };

  const handleRemoveAllInjected = () => {
    let updated = resume;
    let updatedLatex = rawLatexSource;
    for (const item of injectedLines) {
      const escaped = item.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const p = new RegExp(`(?:\\r?\\n)?\\s*[-•*]?\\s*${escaped}\\s*`, 'g');
      updated = updated.replace(p, '\n');
      if (updatedLatex) {
        updatedLatex = removePhraseFromLatexSource(updatedLatex, item.phrase);
      }
    }
    setResume(updated.replace(/\n{3,}/g, '\n\n').trim());
    if (updatedLatex) setRawLatexSource(updatedLatex);
    setInjectedLines([]);
  };

  const handleExportAtsPdf = async () => {
    if (!resume.trim()) return;
    setIsExportingPdf(true);
    try {
      await downloadAtsResumePdf(
        resume,
        rawLatexSource ? `${fileName.replace(/\.[^.]+$/, '') || 'ATS_Resume'}_overleaf.pdf` : 'ATS_Optimized_Resume.pdf',
        rawLatexSource
      );
    } catch (err) {
      console.error('Failed to export ATS PDF:', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportLatex = () => {
    if (!resume.trim()) return;
    const latexContent = rawLatexSource || generateLatexFromResumeText(resume);
    downloadLatexResume(
      latexContent,
      rawLatexSource ? `${fileName.replace(/\.[^.]+$/, '')}_updated.tex` : 'ats_resume.tex'
    );
  };

  const handleOpenInOverleaf = () => {
    if (!resume.trim()) return;
    const latexContent = rawLatexSource || generateLatexFromResumeText(resume);
    openLatexInOverleaf(
      latexContent,
      rawLatexSource ? `${fileName.replace(/\.[^.]+$/, '')}_updated.tex` : 'resume.tex'
    );
  };

  const isGenerateDisabled =
    isLoading ||
    isFormatting ||
    !resume.trim() ||
    (jobInputType === JobDescriptionInputType.Text && !jobDescription.trim()) ||
    (jobInputType === JobDescriptionInputType.Url && !jobUrl.trim());

  const isUploading = fileParsing || isFormatting;

  const inputClass =
    'w-full bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800/90 rounded-xl p-3.5 text-[13.5px] sm:text-[14px] text-stone-900 dark:text-stone-100 placeholder-stone-400 dark:placeholder-stone-500 focus-ring transition-all resize-none shadow-xs font-sans leading-relaxed';

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 1. Resume Container (Double Bezel) */}
      <div
        id="resume-input-card"
        className={`double-bezel scroll-mt-24 transition-colors duration-200 ${
          isDragging ? 'ring-2 ring-stone-900 dark:ring-stone-100 ring-offset-2' : ''
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <div className="double-bezel-inner p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-[10px] tracking-widest uppercase text-amber-700 dark:text-amber-400 font-bold">
                  Step 01
                </span>
              </div>
              <h2 className="text-base font-bold tracking-tight text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-500" />
                Your Resume
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Upload PDF, DOCX, or .tex (up to 10 pages), or paste text below.
              </p>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => handleFileClick(false)}
                disabled={isUploading}
                className="flex-1 sm:flex-initial flex flex-col items-center justify-center gap-1 min-h-[48px] px-4 py-2.5 rounded-xl text-xs font-semibold text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800/90 hover:bg-stone-50 dark:hover:bg-stone-700/80 active:scale-95 transition-all shadow-xs disabled:opacity-50 min-w-[100px]"
              >
                <UploadIcon className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span className="text-[11.5px] leading-none">Upload File</span>
              </button>
              <button
                type="button"
                onClick={handleAutoFormat}
                disabled={isUploading}
                title={resume.trim() ? 'Clean up formatting' : 'Upload and clean up formatting'}
                className="flex-1 sm:flex-initial flex flex-col items-center justify-center gap-1 min-h-[48px] px-4 py-2.5 rounded-xl text-xs font-semibold text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800/90 hover:bg-stone-50 dark:hover:bg-stone-700/80 active:scale-95 transition-all shadow-xs disabled:opacity-50 min-w-[100px]"
              >
                <SparklesIcon className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span className="text-[11.5px] leading-none">Auto-Format</span>
              </button>
            </div>
          </div>

          <textarea
            value={resume}
            onChange={(e) => {
              setResume(e.target.value);
              setFileName('');
              setFileError('');
              if (rawLatexSource) setRawLatexSource(null);
            }}
            placeholder="Paste your resume here, or drop a PDF, DOCX, or .tex file…"
            className={`${inputClass} min-h-[200px] sm:min-h-[240px]`}
            disabled={isUploading}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 flex-wrap">
              {fileParsing && (
                <span className="inline-flex items-center text-stone-600 dark:text-stone-400 font-medium">
                  <SpinnerIcon className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Reading “{fileName}”…
                </span>
              )}
              {isFormatting && (
                <span className="inline-flex items-center text-amber-700 dark:text-amber-400 font-medium">
                  <SpinnerIcon className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Formatting resume…
                </span>
              )}
              {resume && !isUploading && (
                <span className="inline-flex items-center text-emerald-700 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-800/60 tabular-nums">
                  <CheckIcon className="w-3 h-3 mr-1" /> {resume.split(/\s+/).filter(Boolean).length} words
                </span>
              )}
              {resume && !isUploading && (
                <button
                  type="button"
                  onClick={() => {
                    setResume('');
                    setFileName('');
                    setFileError('');
                    setInjectedLines([]);
                    setRawLatexSource(null);
                  }}
                  className="text-stone-400 hover:text-red-600 dark:hover:text-red-400 font-semibold transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
              {fileError && <span className="text-red-600 dark:text-red-400 font-medium">{fileError}</span>}
            </div>

            <div className="self-end sm:self-auto">
              <ExampleToggle title="Resume" content={RESUME_EXAMPLE} />
            </div>
          </div>

          {/* Active Injected Lines Strip */}
          {injectedLines.length > 0 && (
            <div className="rounded-xl border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 sm:p-3.5 space-y-2.5 animate-in fade-in duration-150 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] uppercase font-bold tracking-wider text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                  <SparklesIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                  Added Keywords ({injectedLines.length})
                </span>
                <button
                  type="button"
                  onClick={handleRemoveAllInjected}
                  className="text-[10.5px] font-semibold text-amber-800 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-100 hover:underline transition-colors cursor-pointer"
                >
                  Remove All
                </button>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                {injectedLines.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2 p-2 sm:p-2.5 rounded-lg bg-white/80 dark:bg-stone-900/70 border border-amber-200/70 dark:border-amber-800/50 text-xs shadow-2xs transition-colors"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300/60 dark:border-amber-700/60 flex-shrink-0 mt-0.5">
                        +{item.keyword}
                      </span>
                      <p className="text-[11.5px] text-stone-700 dark:text-stone-300 leading-relaxed break-words line-clamp-2 sm:line-clamp-none">
                        "{item.phrase}"
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveInjectedLine(item)}
                      title={`Remove "${item.keyword}" from resume`}
                      className="text-stone-400 hover:text-red-600 dark:hover:text-red-400 p-1 rounded transition-colors flex-shrink-0 cursor-pointer"
                      aria-label={`Remove injected ${item.keyword}`}
                    >
                      <CloseIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Export Options Bar (ATS PDF & LaTeX) */}
          {Boolean(resume.trim()) && !isUploading && (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 pt-2 border-t border-stone-200/70 dark:border-stone-800/70">
              <span className="text-xs sm:text-[13px] font-semibold tracking-tight text-stone-700 dark:text-stone-200 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                Download Resume:
              </span>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleExportAtsPdf}
                  disabled={isExportingPdf}
                  title={rawLatexSource ? 'Download formatted PDF from your .tex file' : 'Download clean single-column PDF'}
                  className="flex-1 sm:flex-initial min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300/90 dark:border-stone-700 bg-white dark:bg-stone-800/90 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-700/80 active:scale-95 transition-all shadow-xs text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <DownloadIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>{isExportingPdf ? 'Creating…' : rawLatexSource ? 'PDF' : 'ATS-Friendly PDF'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportLatex}
                  title={rawLatexSource ? 'Download updated LaTeX (.tex) file' : 'Download LaTeX (.tex) file'}
                  className="flex-1 sm:flex-initial min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300/90 dark:border-stone-700 bg-white dark:bg-stone-800/90 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-700/80 active:scale-95 transition-all shadow-xs text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <FileIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>.tex (LaTeX)</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenInOverleaf}
                  title="Compile real LaTeX PDF free on Overleaf in a new tab"
                  className="w-full sm:w-auto min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/18 text-emerald-800 dark:text-emerald-300 active:scale-95 transition-all shadow-xs text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <span>Open in Overleaf ↗</span>
                </button>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.tex,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/x-tex,application/x-tex"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      </div>

      {/* 2. Target Job Container (Double Bezel) */}
      <div id="job-input-card" className="double-bezel scroll-mt-24">
        <div className="double-bezel-inner p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-[10px] tracking-widest uppercase text-amber-700 dark:text-amber-400 font-bold">
                  Step 02
                </span>
              </div>
              <h2 className="text-base font-bold tracking-tight text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-500" />
                Job Description
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Paste the job post or add a link.
              </p>
            </div>

            <Segmented
              options={JOB_TYPES}
              value={jobInputType}
              onChange={(v) => setJobInputType(v)}
              formatLabel={(v) => (v === JobDescriptionInputType.Url ? 'URL' : 'Text')}
              gridOnMobile={false}
            />
          </div>

          <Field label="Company name (optional)" htmlFor="company" hint="Used in the greeting">
            <input
              id="company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Stripe, Shopify, Acme"
              className={inputClass}
            />
          </Field>

          {!companyName.trim() && detectedJobMeta.companyName && (
            <button
              type="button"
              onClick={() => setCompanyName(detectedJobMeta.companyName!)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50/90 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer"
            >
              <SparklesIcon className="w-3 h-3" />
              <span>
                Detected company: <strong>{detectedJobMeta.companyName}</strong>
                {detectedJobMeta.roleTitle ? ` (${detectedJobMeta.roleTitle})` : ''} — Tap to fill
              </span>
            </button>
          )}

          {jobInputType === JobDescriptionInputType.Text ? (
            <div className="space-y-2.5">
              <Field label="Posting text">
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the job description, requirements, and company details…"
                  className={`${inputClass} min-h-[160px]`}
                />
              </Field>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3">
                  {jdWordCount > 0 && (
                    <span className="inline-flex items-center text-stone-600 dark:text-stone-300 font-medium bg-stone-100 dark:bg-stone-800 px-2 py-0.5 rounded-full border border-stone-200/70 dark:border-stone-700/70 tabular-nums">
                      {jdWordCount} words
                    </span>
                  )}
                  {jobDescription && (
                    <button
                      type="button"
                      onClick={() => setJobDescription('')}
                      className="text-stone-400 hover:text-red-600 dark:hover:text-red-400 font-semibold transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <ExampleToggle title="Job" content={JOB_DESC_EXAMPLE} />
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <Field
                label="Job posting link (HTTPS)"
                hint="Reads the job post for you"
              >
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={jobUrl}
                    onChange={(e) => {
                      setJobUrl(e.target.value);
                      if (fetchedJobText) setFetchedJobText?.('');
                      if (fetchUrlError) setFetchUrlError(null);
                    }}
                    placeholder="https://jobs.lever.co/company/job-id"
                    className={`${inputClass} flex-1`}
                  />
                  <button
                    type="button"
                    onClick={handleFetchUrlPreview}
                    disabled={isFetchingUrl || !jobUrl.trim()}
                    className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap bg-stone-900 dark:bg-stone-100 text-stone-50 dark:text-stone-950 hover:opacity-90 disabled:opacity-50 transition-opacity inline-flex items-center justify-center gap-1.5"
                  >
                    {isFetchingUrl && <SpinnerIcon className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isFetchingUrl ? 'Loading…' : fetchedJobText ? 'Reload' : 'Load Job'}</span>
                  </button>
                </div>
              </Field>

              {fetchUrlError && (
                <p className="text-xs text-red-600 dark:text-red-400 font-medium">{fetchUrlError}</p>
              )}

              {fetchedJobText && (
                <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/25 p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800 dark:text-emerald-300 tabular-nums">
                      <CheckIcon className="w-3.5 h-3.5" />
                      Loaded {fetchedJobText.split(/\s+/).filter(Boolean).length} words
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowFetchedPreview((v) => !v)}
                      className="font-semibold text-stone-600 dark:text-stone-300 hover:underline"
                    >
                      {showFetchedPreview ? 'Hide text' : 'Show text'}
                    </button>
                  </div>
                  {showFetchedPreview && (
                    <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed p-2.5 rounded-lg bg-white/80 dark:bg-stone-950/60 border border-stone-200/70 dark:border-stone-800 text-stone-700 dark:text-stone-300">
                      {fetchedJobText}
                    </pre>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ATS Intelligence & Keyword Gap (Rust/WASM) */}
      <AtsScoreCard
        resumeText={resume}
        jobText={jobInputType === JobDescriptionInputType.Text ? jobDescription : fetchedJobText}
        onInjectPhrase={handleInjectPhrase}
      />

      {/* 3. Tone Selector Container */}
      <div className="double-bezel">
        <div className="double-bezel-inner p-4 sm:p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold tracking-tight text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-stone-700 dark:bg-stone-300" />
                Tone
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Adjusts voice and style without changing the model or your facts.
              </p>
            </div>
            <Segmented options={TONES} value={tone} onChange={setTone} gridOnMobile={true} />
          </div>

          {setLength && (
            <div className="pt-3 border-t border-stone-200/70 dark:border-stone-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Target Length
                </span>
                <p className="text-[11px] text-stone-400 dark:text-stone-500">
                  Controls how short or detailed your letter is
                </p>
              </div>
              <div
                role="tablist"
                aria-label="Cover letter length"
                className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-stone-100/90 dark:bg-stone-800/90 border border-stone-200/80 dark:border-stone-700/80 w-full sm:w-auto"
              >
                {(
                  [
                    ['concise', 'Concise'],
                    ['standard', 'Standard'],
                    ['detailed', 'Detailed'],
                  ] as Array<[CoverLetterLength, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={length === id}
                    onClick={() => setLength(id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                      length === id
                        ? 'bg-white dark:bg-stone-900 text-stone-950 dark:text-stone-50 shadow-xs font-bold'
                        : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {setCustomInstructions && (
            <div className="pt-3 border-t border-stone-200/70 dark:border-stone-800/70">
              <Field label="Extra Instructions (Optional)">
                <input
                  type="text"
                  maxLength={500}
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  placeholder="e.g. Highlight cloud migration, mention referral from Alex…"
                  className={inputClass}
                />
              </Field>
            </div>
          )}
        </div>
      </div>

      {/* Privacy Callout */}
      <div className="rounded-xl border border-teal-200/70 dark:border-teal-900/50 bg-teal-50/40 dark:bg-teal-950/25 p-4 text-xs text-stone-600 dark:text-stone-300 leading-relaxed flex items-start gap-3 shadow-xs transition-colors">
        <div className="w-7 h-7 rounded-lg bg-teal-100/80 dark:bg-teal-900/50 flex items-center justify-center flex-shrink-0 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/60 shadow-2xs">
          <LockIcon className="w-3.5 h-3.5" />
        </div>
        <div>
          <span className="font-semibold text-teal-900 dark:text-teal-200 tracking-tight">
            Your privacy:{' '}
          </span>
          Your file is read in your browser and never uploaded. Only the text is sent when you generate a letter. Drafts stay saved on this device.
        </div>
      </div>

      {/* 4. Generate Action */}
      {isAuthenticated ? (
        <Button
          variant="primary"
          size="lg"
          onClick={onGenerate}
          disabled={isGenerateDisabled}
          className="w-full text-base font-semibold py-4 shadow-sm"
        >
          {isLoading ? (
            <>
              <SpinnerIcon className="w-5 h-5 mr-2 animate-spin" />
              {isFormatting ? 'Formatting resume…' : 'Writing your cover letter…'}
            </>
          ) : (
            'Generate Cover Letter'
          )}
        </Button>
      ) : (
        <div className="rounded-2xl border border-stone-200/90 dark:border-stone-800/90 bg-white dark:bg-stone-900/90 p-6 sm:p-8 text-center shadow-xs">
          <div className="w-12 h-12 mx-auto mb-3.5 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center justify-center text-stone-700 dark:text-stone-300 shadow-xs">
            <LockIcon className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-stone-900 dark:text-stone-50">
            Sign in with Google to generate
          </h3>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1.5 mb-6 max-w-sm mx-auto leading-relaxed">
            Sign in to prevent spam and keep the app free. Your resume files stay on this device.
          </p>
          <div className="max-w-xs mx-auto">
            <GoogleButton size="large" fullWidth />
          </div>
          {signInError && (
            <p className="mt-3 text-xs text-red-600 dark:text-red-400 font-medium">{signInError}</p>
          )}
        </div>
      )}
    </div>
  );
};
