/**
 * One-Click Application Packet ZIP Exporter
 *
 * Bundles:
 *  - Cover_Letter_<Company>.pdf
 *  - Cover_Letter_<Company>.txt
 *  - Resume_<Company>.pdf (when resume text is provided)
 *  - Interview_Prep_<Company>.md (when Q&A points exist)
 */

import JSZip from 'jszip';
import { generateEditorialPdfBlob } from './pdfExportService';
import { generateInterviewQuestions, InterviewQuestion } from './interviewPrepService';

export async function downloadApplicationPacketZip(options: {
  companyName?: string;
  coverLetter: string;
  resumeText?: string;
  jobText?: string;
  originalLatex?: string;
  interviewQuestions?: InterviewQuestion[];
}): Promise<void> {
  const safeCompany =
    (options.companyName || 'Application')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'Application';
  const zip = new JSZip();

  // 1. Cover Letter PDF & TXT
  const coverPdf = await generateEditorialPdfBlob({
    content: options.coverLetter,
    companyName: options.companyName,
  });
  zip.file(`Cover_Letter_${safeCompany}.pdf`, coverPdf);
  zip.file(`Cover_Letter_${safeCompany}.txt`, options.coverLetter);

  // 2. Tailored Resume PDF (if provided)
  if (options.resumeText?.trim()) {
    try {
      const { generateAtsResumePdfBlob } = await import('./resumeExportService');
      const resumePdf = await generateAtsResumePdfBlob({
        resumeText: options.resumeText,
        latexSource: options.originalLatex,
      });
      if (resumePdf) {
        zip.file(`Resume_${safeCompany}.pdf`, resumePdf);
      }
    } catch {
      zip.file(`Resume_${safeCompany}.txt`, options.resumeText);
    }
  }

  // 3. Interview Prep Cheat Sheet Markdown
  const questions =
    options.interviewQuestions && options.interviewQuestions.length > 0
      ? options.interviewQuestions
      : options.resumeText?.trim() && options.jobText?.trim()
      ? generateInterviewQuestions(options.resumeText, options.jobText, options.companyName)
      : [];

  if (questions.length > 0) {
    const md = [
      `# Interview Cheat Sheet — ${options.companyName || 'Target Role'}`,
      '',
      ...questions.flatMap((q, i) => [
        `## ${i + 1}. ${q.competency}`,
        `**Question:** ${q.question}`,
        '',
        `- **Situation:** ${q.star.situation}`,
        `- **Action:** ${q.star.action}`,
        `- **Result:** ${q.star.result}`,
        '',
      ]),
    ].join('\n');
    zip.file(`Interview_Prep_${safeCompany}.md`, md);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeCompany}_Application_Packet.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
