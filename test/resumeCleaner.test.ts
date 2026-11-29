import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cleanCrampedResumeText } from '../services/resumeCleaner';
import { extractCleanTextFromLatex } from '../services/resumeExportService';

describe('cleanCrampedResumeText', () => {
  it('returns empty string for empty input', () => {
    assert.strictEqual(cleanCrampedResumeText(''), '');
    assert.strictEqual(cleanCrampedResumeText('   '), '');
  });

  it('separates cramped section headers with double newlines', () => {
    const cramped =
      'John Doe Software Engineer SUMMARY Experienced full-stack developer with 5 years experience. EXPERIENCE Senior Developer at TechCorp 2020 - Present EDUCATION BS Computer Science SKILLS React, TypeScript, Node.js';
    const cleaned = cleanCrampedResumeText(cramped);

    assert.ok(cleaned.includes('\n\nSUMMARY\n'));
    assert.ok(cleaned.includes('\n\nEXPERIENCE\n'));
    assert.ok(cleaned.includes('\n\nEDUCATION\n'));
    assert.ok(cleaned.includes('\n\nSKILLS\n'));
  });

  it('puts inline bullet points onto distinct new lines', () => {
    const cramped =
      'Senior Developer TechCorp • Built high-throughput microservices • Reduced latency by 40% ● Mentored 4 junior engineers';
    const cleaned = cleanCrampedResumeText(cramped);

    assert.ok(cleaned.includes('\n• Built high-throughput microservices'));
    assert.ok(cleaned.includes('\n• Reduced latency by 40%'));
    assert.ok(cleaned.includes('\n• Mentored 4 junior engineers'));
  });

  it('does not corrupt email addresses that contain section words like contact@', () => {
    const text = 'Jane Doe contact@example.com phone: 123-456-7890';
    const cleaned = cleanCrampedResumeText(text);

    assert.ok(cleaned.includes('contact@example.com'));
  });

  it('normalizes carriage returns and multiple consecutive spaces', () => {
    const messy = 'Line 1   with   spaces\r\n\r\n\r\nLine 2';
    const cleaned = cleanCrampedResumeText(messy);

    assert.strictEqual(cleaned, 'Line 1 with spaces\n\nLine 2');
  });
});

describe('extractCleanTextFromLatex', () => {
  it('strips preamble, math delimiters, nested hrefs, escapes, and preserves tight bullet spacing', () => {
    const sampleTex = `
\\documentclass[letterpaper,11pt]{article}
\\definecolor{accent}{RGB}{30, 60, 90}
\\begin{document}
\\begin{center}
  \\textbf{\\Huge Basith AbuSyed} \\\\ \\vspace{2pt}
  \\small Madurai, India $|$ +91 9025602814 $|$ \\href{mailto:bas.abu0802@gmail.com}{\\underline{bas.abu0802@gmail.com}}
\\end{center}
\\section{Technical Skills}
\\begin{itemize}
  \\item \\textbf{Backend \\& Web:} Node.js, REST APIs
\\end{itemize}
\\section{Experience}
\\resumeSubheading{ML Data Associate II}{Aug 2023 -- Present}{Amazon}{Chennai, India}
\\resumeItemListStart
  \\resumeItem{Maintained 98\\% data accuracy across \\$500K pipelines.}
  \\resumeItem{Reduced triage latency by 40\\%.}
\\resumeItemListEnd
\\end{document}
`;

    const text = extractCleanTextFromLatex(sampleTex);
    assert.ok(!text.includes('$|$'));
    assert.ok(!text.includes('mailto:bas.abu0802@gmail.combas'));
    assert.ok(!text.includes('RGB'));
    assert.ok(!text.includes('\\'));
    assert.ok(text.includes('Madurai, India · +91 9025602814 · bas.abu0802@gmail.com'));
    assert.ok(text.includes('Backend & Web: Node.js, REST APIs'));
    assert.ok(text.includes('98% data accuracy across $500K pipelines.'));
    assert.ok(!text.includes('Maintained 98% data accuracy across $500K pipelines.\n\n• Reduced'));
  });
});
