/**
 * ATS-Friendly Resume Export Service
 *
 * Adheres to strict ATS-proof vector PDF guidelines:
 * 1. 1-Column Linear Stream: No multi-column tables or complex grids that scramble ATS reading order.
 * 2. Standardized Section Hierarchy: Recognizable headers (EXPERIENCE, EDUCATION, SKILLS) in bold uppercase.
 * 3. Typographic Legibility: Clean 10.5pt body text with 15pt leading, 54pt (0.75 in) standard margins.
 * 4. High-Contrast Vector Text: 100% selectable, machine-parseable text streams with zero graphical noise.
 */

import { cleanCrampedResumeText } from './resumeCleaner';

/**
 * Generates an ATS-compliant vector PDF blob styled exactly like the Overleaf / Jake's Resume
 * layout: centered name/contact header, solid section dividers, two-column role/date subheadings,
 * bold category skill prefixes, and clean dot bullets.
 */
export interface AtsResumePdfOptions {
  resumeText: string;
  latexSource?: string | null;
  candidateName?: string;
  targetRole?: string;
}

/**
 * Escapes regex special characters
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const REF_MARGIN = 36; // Reference 0.5in margin
const REF_NAVY: [number, number, number] = [25, 45, 70];
const REF_TEXT: [number, number, number] = [30, 30, 30];
const REF_MUTED: [number, number, number] = [100, 100, 100];

/**
 * Balanced-brace extractor starting at `{` to safely read LaTeX arguments
 * that contain nested formatting macros like \MakeUppercase{}, \href{}{}, \textit{}.
 */
function readBraceGroup(str: string, openBraceIdx: number): { content: string; nextIdx: number } | null {
  if (str[openBraceIdx] !== '{') return null;
  let depth = 0;
  for (let i = openBraceIdx; i < str.length; i++) {
    if (str[i] === '{' && str[i - 1] !== '\\') {
      depth++;
    } else if (str[i] === '}' && str[i - 1] !== '\\') {
      depth--;
      if (depth === 0) {
        return { content: str.slice(openBraceIdx + 1, i), nextIdx: i + 1 };
      }
    }
  }
  return null;
}

function readNBraceArgs(str: string, startIdx: number, count: number): { args: string[]; nextIdx: number } | null {
  const args: string[] = [];
  let cursor = startIdx;
  for (let i = 0; i < count; i++) {
    while (cursor < str.length && /\s/.test(str[cursor])) cursor++;
    const grp = readBraceGroup(str, cursor);
    if (!grp) return null;
    args.push(grp.content);
    cursor = grp.nextIdx;
  }
  return { args, nextIdx: cursor };
}

function stripLatexFormattingToPlain(raw: string): string {
  let out = raw
    .replace(/\\%/g, '___PCT___')
    .replace(/\\&/g, '___AMP___')
    .replace(/\\\$/g, '___DLR___')
    .replace(/\\#/g, '___HSH___')
    .replace(/\\_/g, '___UND___')
    .replace(/\\textsuperscript\{2\}/gi, '²')
    .replace(/\\textsuperscript\{([^}]*)\}/gi, '^$1')
    .replace(/\$R\^2\$/g, 'R²')
    .replace(/--/g, '–')
    .replace(/---/g, '—')
    .replace(/~/g, ' ');

  for (let p = 0; p < 6; p++) {
    out = out
      .replace(/\\href\{[^{}]*\}\{([^{}]*)\}/gi, '$1')
      .replace(/\\(?:textbf|textit|textmd|textnormal|emph|underline|textsc|MakeUppercase|color(?:\[[^\]]*\])?\{[^}]*\}|fontsize\{[^}]*\}\{[^}]*\})\{([^{}]*)\}/gi, '$1')
      .replace(/\\color\{[^}]*\}/gi, '')
      .replace(/\\fontsize\{[^}]*\}\{[^}]*\}/gi, '')
      .replace(/\\(?:selectfont|normalfont|mdseries|bfseries|itshape|scshape|small|large|Large|Huge)\b/gi, '');
  }

  return out
    .replace(/\\[a-zA-Z]+(?:\*|\[[^\]]*\])?/g, ' ')
    .replace(/[\{\}]/g, '')
    .replace(/___PCT___/g, '%')
    .replace(/___AMP___/g, '&')
    .replace(/___DLR___/g, '$')
    .replace(/___HSH___/g, '#')
    .replace(/___UND___/g, '_')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function drawContactHeader(
  doc: any,
  candidateName: string,
  contactParts: Array<{ text: string; url?: string }>,
  yStart: number
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = yStart;

  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...REF_TEXT);
  doc.text(candidateName, pageWidth / 2, y, { align: 'center' });
  y += 16;

  if (contactParts.length > 0) {
    doc.setFont('times', 'normal');
    doc.setFontSize(9.5);

    const dotSep = '  ·  ';
    const sepWidth = doc.getTextWidth(dotSep);
    let totalWidth = 0;
    for (let i = 0; i < contactParts.length; i++) {
      totalWidth += doc.getTextWidth(contactParts[i].text);
      if (i < contactParts.length - 1) totalWidth += sepWidth;
    }

    let curX = Math.max(REF_MARGIN, (pageWidth - totalWidth) / 2);
    for (let i = 0; i < contactParts.length; i++) {
      const item = contactParts[i];
      const itemWidth = doc.getTextWidth(item.text);

      if (item.url && typeof doc.textWithLink === 'function') {
        doc.setTextColor(...REF_TEXT);
        doc.textWithLink(item.text, curX, y, { url: item.url });
      } else {
        doc.setTextColor(...REF_TEXT);
        doc.text(item.text, curX, y);
      }

      curX += itemWidth;

      if (i < contactParts.length - 1) {
        doc.setTextColor(...REF_MUTED);
        doc.text(dotSep, curX, y);
        curX += sepWidth;
      }
    }
    y += 13;
  }

  return y;
}

function drawSectionHeading(
  doc: any,
  title: string,
  rightText: string | undefined,
  rightUrl: string | undefined,
  yStart: number
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = yStart + 5;

  doc.setFont('times', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...REF_NAVY);
  doc.text(title.toUpperCase(), REF_MARGIN, y);

  if (rightText) {
    doc.setFont('times', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...REF_TEXT);
    if (rightUrl && typeof doc.textWithLink === 'function') {
      const rWidth = doc.getTextWidth(rightText);
      doc.textWithLink(rightText, pageWidth - REF_MARGIN - rWidth, y, { url: rightUrl });
    } else {
      doc.text(rightText, pageWidth - REF_MARGIN, y, { align: 'right' });
    }
  }

  y += 3;
  doc.setDrawColor(...REF_NAVY);
  doc.setLineWidth(0.9);
  doc.line(REF_MARGIN, y, pageWidth - REF_MARGIN, y);
  return y + 10;
}

function classifyContactPart(text: string): { text: string; url?: string } {
  const clean = text.trim();
  if (/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(clean)) {
    return { text: clean, url: `mailto:${clean}` };
  }
  if (/^\+?[0-9][0-9\s\-]{7,}$/.test(clean)) {
    return { text: clean, url: `tel:${clean.replace(/[\s\-]/g, '')}` };
  }
  if (/^(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com|[a-zA-Z0-9-]+\.vercel\.app|[a-zA-Z0-9-]+\.[a-z]{2,}\/)/.test(clean)) {
    return { text: clean, url: clean.startsWith('http') ? clean : `https://${clean}` };
  }
  return { text: clean };
}

/**
 * Compiles a raw LaTeX (.tex) resume directly into an authentic, publication-grade
 * vector PDF matching the reference Charter / Slate-Navy Overleaf geometry (0.5in margins,
 * 22pt centered name, RGB(25,45,70) section dividers, clickable \href annotations, 1-page fit).
 */
function compileLatexSourceToPdf(doc: any, texSource: string): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const printableWidth = pageWidth - REF_MARGIN * 2;
  const bottomLimit = pageHeight - REF_MARGIN;

  let y = REF_MARGIN + 4;

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > bottomLimit) {
      doc.addPage();
      y = REF_MARGIN + 10;
    }
  };

  // 1. Isolate Document Body & Strip Comments
  let body = texSource;
  const beginDoc = body.indexOf('\\begin{document}');
  if (beginDoc !== -1) body = body.slice(beginDoc + '\\begin{document}'.length);
  const endDoc = body.indexOf('\\end{document}');
  if (endDoc !== -1) body = body.slice(0, endDoc);
  body = body.replace(/(?<!\\)%.*$/gm, '');

  // 2. Parse Candidate Name & Contact Line from \begin{center}...\end{center}
  let candidateName = 'Candidate';
  const contactParts: Array<{ text: string; url?: string }> = [];
  const centerMatch = body.match(/\\begin\{center\}([\s\S]*?)\\end\{center\}/i);

  if (centerMatch) {
    const centerContent = centerMatch[1];
    const centerLines = centerContent.split(/\\\\(?:\s*\[[^\]]*\])?/).map((l) => l.trim()).filter(Boolean);
    if (centerLines.length > 0) {
      candidateName = stripLatexFormattingToPlain(centerLines[0]) || 'Candidate';
    }
    if (centerLines.length > 1) {
      const contactRaw = centerLines.slice(1).join(' ');
      const segments = contactRaw
        .split(/~?\$\s*(?:\\vert|\||\\mid|\\cdot)\s*\$~?|\|/)
        .map((s) => s.trim())
        .filter(Boolean);

      for (const seg of segments) {
        const hMatch = seg.match(/\\href\{([^}]+)\}\{([^}]+)\}/);
        if (hMatch) {
          contactParts.push({ text: stripLatexFormattingToPlain(hMatch[2]), url: hMatch[1].trim() });
        } else {
          const plain = stripLatexFormattingToPlain(seg);
          if (plain) contactParts.push(classifyContactPart(plain));
        }
      }
    }
  } else {
    const nameMatch = body.match(/\\textbf\{\s*\\Huge\s+(?:\\scshape\s+)?([^}]+)\}/i);
    if (nameMatch) candidateName = stripLatexFormattingToPlain(nameMatch[1]) || 'Candidate';
  }

  y = drawContactHeader(doc, candidateName, contactParts, y);

  // 3. Parse Sections using balanced-brace extraction (supports \MakeUppercase & nested \href)
  const sectionStarts: Array<{ tagIdx: number; contentStart: number; rawTitle: string }> = [];
  const secTagRegex = /\\section\*?(?:\[[^\]]*\])?\s*\{/g;
  let tagMatch;
  while ((tagMatch = secTagRegex.exec(body)) !== null) {
    const openBracePos = tagMatch.index + tagMatch[0].length - 1;
    const grp = readBraceGroup(body, openBracePos);
    if (grp) {
      sectionStarts.push({
        tagIdx: tagMatch.index,
        contentStart: grp.nextIdx,
        rawTitle: grp.content,
      });
      secTagRegex.lastIndex = grp.nextIdx;
    }
  }

  const sections = sectionStarts.map((sec, idx) => {
    const end = idx < sectionStarts.length - 1 ? sectionStarts[idx + 1].tagIdx : body.length;
    let leftTitle = sec.rawTitle;
    let rightText: string | undefined;
    let rightUrl: string | undefined;

    if (sec.rawTitle.includes('\\hfill')) {
      const parts = sec.rawTitle.split(/\\hfill/i);
      leftTitle = parts[0];
      const rightRaw = parts.slice(1).join(' ');
      const hMatch = rightRaw.match(/\\href\{([^}]+)\}\{([^}]+)\}/);
      if (hMatch) {
        rightUrl = hMatch[1].trim();
        rightText = stripLatexFormattingToPlain(hMatch[2]);
      } else {
        rightText = stripLatexFormattingToPlain(rightRaw);
      }
    }

    return {
      title: stripLatexFormattingToPlain(leftTitle),
      rightText,
      rightUrl,
      content: body.slice(sec.contentStart, end),
    };
  });

  // Helper to extract all \resumeItem{...} or \item blocks with balanced braces
  const extractItems = (block: string): string[] => {
    const items: string[] = [];
    let cursor = 0;
    while (cursor < block.length) {
      const rIdx = block.indexOf('\\resumeItem', cursor);
      if (rIdx === -1) break;
      let bracePos = rIdx + '\\resumeItem'.length;
      while (bracePos < block.length && /\s/.test(block[bracePos])) bracePos++;
      const grp = readBraceGroup(block, bracePos);
      if (grp) {
        items.push(grp.content);
        cursor = grp.nextIdx;
      } else {
        cursor = bracePos + 1;
      }
    }
    return items;
  };

  const renderBulletText = (rawItem: string) => {
    const isFullItalic = /^\s*\\(?:textit|emph)\{/.test(rawItem) && /^Technologies:/i.test(stripLatexFormattingToPlain(rawItem));
    const plain = stripLatexFormattingToPlain(rawItem);
    if (!plain) return;

    const categoryMatch = !isFullItalic ? plain.match(/^([^:]+:)\s*(.*)$/) : null;
    if (categoryMatch && categoryMatch[1].length <= 36 && !/^https?:/i.test(categoryMatch[1])) {
      const category = categoryMatch[1];
      const bodyStr = categoryMatch[2];

      doc.setFont('times', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...REF_TEXT);

      const indent = 11;
      const catWidth = doc.getTextWidth(`${category} `);
      const firstLineMax = printableWidth - indent - catWidth;

      doc.setFont('times', 'normal');
      const firstSeg = bodyStr.length > 0 ? doc.splitTextToSize(bodyStr, Math.max(60, firstLineMax)) : [''];
      const remainingAfterFirst =
        firstSeg.length > 1 ? bodyStr.slice(firstSeg[0].length).trim() : '';
      const wrappedRest = remainingAfterFirst ? doc.splitTextToSize(remainingAfterFirst, printableWidth - indent) : [];

      const totalLines = 1 + wrappedRest.length;
      checkPageBreak(totalLines * 11.2 + 2);

      doc.text('•', REF_MARGIN + 2, y);
      doc.setFont('times', 'bold');
      doc.text(category, REF_MARGIN + indent, y);
      doc.setFont('times', 'normal');
      if (firstSeg[0]) doc.text(firstSeg[0], REF_MARGIN + indent + catWidth, y);

      for (const rLine of wrappedRest) {
        y += 11.2;
        doc.text(rLine, REF_MARGIN + indent, y);
      }
      y += 11.8;
      return;
    }

    doc.setFont('times', isFullItalic ? 'italic' : 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...REF_TEXT);

    const indent = 11;
    const wrapped = doc.splitTextToSize(plain, printableWidth - indent);
    checkPageBreak(wrapped.length * 11.2 + 2);
    doc.text('•', REF_MARGIN + 2, y);
    doc.text(wrapped, REF_MARGIN + indent, y);
    y += wrapped.length * 11.2 + 1.2;
  };

  for (const sec of sections) {
    checkPageBreak(30);
    y = drawSectionHeading(doc, sec.title, sec.rightText, sec.rightUrl, y);
    const secContent = sec.content;

    // A. \resumeSubheading sections (Experience & Education)
    if (secContent.includes('\\resumeSubheading')) {
      const subChunks: Array<{ args: string[]; tail: string }> = [];
      let scan = 0;
      const occurrences: Array<{ idx: number; args: string[]; afterArgs: number }> = [];
      while (scan < secContent.length) {
        const idx = secContent.indexOf('\\resumeSubheading', scan);
        if (idx === -1) break;
        const parsed = readNBraceArgs(secContent, idx + '\\resumeSubheading'.length, 4);
        if (parsed) {
          occurrences.push({ idx, args: parsed.args, afterArgs: parsed.nextIdx });
          scan = parsed.nextIdx;
        } else {
          scan = idx + '\\resumeSubheading'.length;
        }
      }
      for (let i = 0; i < occurrences.length; i++) {
        const endTail = i < occurrences.length - 1 ? occurrences[i + 1].idx : secContent.length;
        subChunks.push({
          args: occurrences[i].args,
          tail: secContent.slice(occurrences[i].afterArgs, endTail),
        });
      }

      for (let scIdx = 0; scIdx < subChunks.length; scIdx++) {
        const { args, tail } = subChunks[scIdx];
        const rawRole = args[0];
        const dates = stripLatexFormattingToPlain(args[1]);
        const company = stripLatexFormattingToPlain(args[2]);
        const location = stripLatexFormattingToPlain(args[3]);

        // Handle inline \textmd{\textit{(promoted ...)}} inside role cleanly
        const promoMatch = rawRole.match(/\\textmd\s*\{\s*\\textit\s*\{([^}]+)\}\s*\}/i);
        const mainRole = stripLatexFormattingToPlain(promoMatch ? rawRole.slice(0, promoMatch.index) : rawRole);
        const promoNote = promoMatch ? ` ${promoMatch[1].trim()}` : '';

        checkPageBreak(24);
        doc.setFont('times', 'bold');
        doc.setFontSize(9.8);
        doc.setTextColor(...REF_TEXT);
        doc.text(mainRole, REF_MARGIN, y);

        if (promoNote) {
          const roleW = doc.getTextWidth(mainRole);
          doc.setFont('times', 'italic');
          doc.text(promoNote, REF_MARGIN + roleW, y);
        }

        doc.setFont('times', 'normal');
        doc.text(dates, pageWidth - REF_MARGIN, y, { align: 'right' });
        y += 11.4;

        doc.setFont('times', 'italic');
        doc.setFontSize(9.5);
        doc.text(company, REF_MARGIN, y);
        doc.text(location, pageWidth - REF_MARGIN, y, { align: 'right' });
        y += 11.8;

        const bullets = extractItems(tail);
        for (const b of bullets) renderBulletText(b);
        if (bullets.length === 0 && scIdx < subChunks.length - 1) y += 3;
      }
      continue;
    }

    // B. \resumeProjectHeading sections (Projects)
    if (secContent.includes('\\resumeProjectHeading')) {
      const projChunks: Array<{ args: string[]; tail: string }> = [];
      let scan = 0;
      const occurrences: Array<{ idx: number; args: string[]; afterArgs: number }> = [];
      while (scan < secContent.length) {
        const idx = secContent.indexOf('\\resumeProjectHeading', scan);
        if (idx === -1) break;
        const parsed = readNBraceArgs(secContent, idx + '\\resumeProjectHeading'.length, 2);
        if (parsed) {
          occurrences.push({ idx, args: parsed.args, afterArgs: parsed.nextIdx });
          scan = parsed.nextIdx;
        } else {
          scan = idx + '\\resumeProjectHeading'.length;
        }
      }
      for (let i = 0; i < occurrences.length; i++) {
        const endTail = i < occurrences.length - 1 ? occurrences[i + 1].idx : secContent.length;
        projChunks.push({
          args: occurrences[i].args,
          tail: secContent.slice(occurrences[i].afterArgs, endTail),
        });
      }

      for (const { args, tail } of projChunks) {
        const rawLeft = args[0];
        const year = stripLatexFormattingToPlain(args[1]);
        const hrefMatch = rawLeft.match(/\\href\{([^}]+)\}\{([^}]+)\}/);
        const projUrl = hrefMatch ? hrefMatch[1].trim() : undefined;
        const projTitle = stripLatexFormattingToPlain(hrefMatch ? hrefMatch[2] : rawLeft) || 'Project';

        checkPageBreak(18);
        doc.setFont('times', 'bold');
        doc.setFontSize(9.8);
        doc.setTextColor(...REF_TEXT);

        if (projUrl && typeof doc.textWithLink === 'function') {
          doc.textWithLink(projTitle, REF_MARGIN, y, { url: projUrl });
        } else {
          doc.text(projTitle, REF_MARGIN, y);
        }

        doc.setFont('times', 'italic');
        doc.setFontSize(9.5);
        doc.text(year, pageWidth - REF_MARGIN, y, { align: 'right' });
        y += 11.4;

        const bullets = extractItems(tail);
        for (const b of bullets) renderBulletText(b);
      }
      continue;
    }

    // C. \item list (Technical Skills or plain itemize)
    if (secContent.includes('\\item')) {
      const rawItems = secContent
        .split(/\\item(?:\s*\[[^\]]*\])?\s+/)
        .slice(1)
        .map((s) => s.replace(/\\end\{itemize\}[\s\S]*$/i, '').trim())
        .filter(Boolean);

      for (const sk of rawItems) renderBulletText(sk);
      continue;
    }

    // D. Plain Paragraph (Summary)
    const cleanParagraph = stripLatexFormattingToPlain(secContent);
    if (cleanParagraph) {
      doc.setFont('times', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...REF_TEXT);

      const wrapped = doc.splitTextToSize(cleanParagraph, printableWidth);
      checkPageBreak(wrapped.length * 11.2 + 3);
      doc.text(wrapped, REF_MARGIN, y);
      y += wrapped.length * 11.2 + 3;
    }
  }
}

/**
 * Compiles plain resume text into a vector PDF calibrated to the exact Charter / Slate-Navy
 * reference layout (0.5in margins, 22pt centered name, RGB(25,45,70) section headers & 0.9pt rules).
 */
function compilePlainTextToPdf(doc: any, resumeText: string): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const printableWidth = pageWidth - REF_MARGIN * 2;
  const bottomLimit = pageHeight - REF_MARGIN;

  let y = REF_MARGIN + 4;

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > bottomLimit) {
      doc.addPage();
      y = REF_MARGIN + 10;
    }
  };

  const rawLines = resumeText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (rawLines.length === 0) return;

  let lineIdx = 0;

  const standardSections = [
    'PROFESSIONAL SUMMARY',
    'SUMMARY',
    'TECHNICAL SKILLS',
    'SKILLS',
    'PROFESSIONAL EXPERIENCE',
    'EXPERIENCE',
    'WORK EXPERIENCE',
    'PROJECTS',
    'KEY PROJECTS',
    'EDUCATION',
    'CERTIFICATIONS',
    'AWARDS',
    'PUBLICATIONS',
  ];

  // 1. Name & Contact Header Detection
  const firstLine = rawLines[0];
  const isFirstLineHeader = standardSections.some((s) => firstLine.toUpperCase().startsWith(s));

  if (!isFirstLineHeader) {
    lineIdx = 1;
    const contactParts: Array<{ text: string; url?: string }> = [];
    while (lineIdx < rawLines.length) {
      const nextLine = rawLines[lineIdx];
      const isNextSection = standardSections.some((s) => nextLine.toUpperCase().startsWith(s));
      if (isNextSection) break;

      const parts = nextLine.split(/[|·•]/).map((p) => p.trim()).filter(Boolean);
      for (const p of parts) contactParts.push(classifyContactPart(p));
      lineIdx++;
    }

    y = drawContactHeader(doc, firstLine, contactParts, y);
  }

  for (; lineIdx < rawLines.length; lineIdx++) {
    const line = rawLines[lineIdx];

    // 2. Section Header
    let cleanHeaderTitle: string | null = null;
    let rightHeaderText: string | undefined;
    let rightHeaderUrl: string | undefined;

    if (line.includes('|')) {
      const parts = line.split('|').map((p) => p.trim());
      const possibleSection = parts[0].replace(/^[-–—\s]+|[-–—\s]+$/g, '').toUpperCase();
      if (standardSections.includes(possibleSection)) {
        cleanHeaderTitle = possibleSection;
        rightHeaderText = parts.slice(1).join(' | ');
        if (rightHeaderText.includes('github.com')) {
          rightHeaderUrl = rightHeaderText.startsWith('http') ? rightHeaderText : `https://${rightHeaderText}`;
        }
      }
    } else {
      const possibleSection = line.replace(/^[-–—\s]+|[-–—\s]+$/g, '').toUpperCase();
      if (standardSections.includes(possibleSection)) {
        cleanHeaderTitle = possibleSection;
      }
    }

    if (cleanHeaderTitle) {
      checkPageBreak(30);
      y = drawSectionHeading(doc, cleanHeaderTitle, rightHeaderText, rightHeaderUrl, y);
      continue;
    }

    // 3. Dual-Column Subheading
    if (line.includes('|') && !line.startsWith('•') && !line.startsWith('-')) {
      const parts = line.split('|').map((p) => p.trim());
      if (parts.length >= 2) {
        checkPageBreak(18);
        const leftText = parts[0];
        const rightText = parts.slice(1).join(' | ');

        const isCompanyOrLocationRow =
          /^(?:Amazon|The American College|Thiagarajar College|Google|Meta|Microsoft|Freelance)\b/i.test(leftText) ||
          /(?:India|CA|USA|NY|Remote|Chennai|Madurai)\b/i.test(rightText);

        const isDateOrYear = /\b(?:19|20)\d{2}\b|Present|Current/i.test(rightText);

        doc.setFont('times', isCompanyOrLocationRow ? 'italic' : 'bold');
        doc.setFontSize(isCompanyOrLocationRow ? 9.5 : 9.8);
        doc.setTextColor(...REF_TEXT);

        const rightWidth = doc.getTextWidth(rightText);
        const maxLeftWidth = printableWidth - rightWidth - 10;
        const leftLines = doc.splitTextToSize(leftText, maxLeftWidth);

        doc.text(leftLines[0], REF_MARGIN, y);
        doc.setFont('times', isCompanyOrLocationRow || (isDateOrYear && /^\d{4}$/.test(rightText)) ? 'italic' : 'normal');
        doc.text(rightText, pageWidth - REF_MARGIN, y, { align: 'right' });

        if (leftLines.length > 1) {
          doc.setFont('times', isCompanyOrLocationRow ? 'italic' : 'bold');
          for (let l = 1; l < leftLines.length; l++) {
            y += 11.4;
            doc.text(leftLines[l], REF_MARGIN, y);
          }
        }

        y += 11.5;
        continue;
      }
    }

    // 4. Bullet Points
    const isBullet = /^[•\-*▪]\s+/.test(line);
    if (isBullet) {
      const bulletContent = line.replace(/^[•\-*▪]\s+/, '').trim();
      const isTechBullet = /^Technologies:/i.test(bulletContent);
      const categoryMatch = !isTechBullet ? bulletContent.match(/^([^:]+:)\s*(.*)$/) : null;

      if (categoryMatch && categoryMatch[1].length <= 36) {
        const categoryPrefix = categoryMatch[1];
        const categoryBody = categoryMatch[2];
        const indent = 11;

        doc.setFont('times', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...REF_TEXT);

        const catWidth = doc.getTextWidth(`${categoryPrefix} `);
        doc.setFont('times', 'normal');
        const firstSeg = categoryBody ? doc.splitTextToSize(categoryBody, Math.max(60, printableWidth - indent - catWidth)) : [''];
        const remaining = firstSeg.length > 1 ? categoryBody.slice(firstSeg[0].length).trim() : '';
        const wrappedRest = remaining ? doc.splitTextToSize(remaining, printableWidth - indent) : [];

        checkPageBreak((1 + wrappedRest.length) * 11.2 + 2);
        doc.text('•', REF_MARGIN + 2, y);
        doc.setFont('times', 'bold');
        doc.text(categoryPrefix, REF_MARGIN + indent, y);
        doc.setFont('times', 'normal');
        if (firstSeg[0]) doc.text(firstSeg[0], REF_MARGIN + indent + catWidth, y);

        for (const rLine of wrappedRest) {
          y += 11.2;
          doc.text(rLine, REF_MARGIN + indent, y);
        }
        y += 11.8;
        continue;
      }

      doc.setFont('times', isTechBullet ? 'italic' : 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...REF_TEXT);

      const indent = 11;
      const wrapped = doc.splitTextToSize(bulletContent, printableWidth - indent);
      checkPageBreak(wrapped.length * 11.2 + 2);
      doc.text('•', REF_MARGIN + 2, y);
      doc.text(wrapped, REF_MARGIN + indent, y);
      y += wrapped.length * 11.2 + 1.2;
      continue;
    }

    // 5. Body Paragraph (Summary)
    doc.setFont('times', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...REF_TEXT);

    const wrapped = doc.splitTextToSize(line, printableWidth);
    checkPageBreak(wrapped.length * 11.2 + 3);
    doc.text(wrapped, REF_MARGIN, y);
    y += wrapped.length * 11.2 + 3;
  }
}

/**
 * Generates an ATS-compliant vector PDF blob styled exactly like the Overleaf / Jake's Resume
 * layout: centered name/contact header, solid section dividers, two-column role/date subheadings,
 * bold category skill prefixes, clean dot bullets, and clickable hyperlinks.
 */
export async function generateAtsResumePdfBlob(options: AtsResumePdfOptions): Promise<Blob> {
  const { resumeText, latexSource } = options;
  const { jsPDF } = await import('jspdf');

  const doc = new jsPDF({
    unit: 'pt',
    format: 'a4',
  });

  if (latexSource && latexSource.trim().length > 30) {
    compileLatexSourceToPdf(doc, latexSource);
  } else if (resumeText.includes('\\begin{document}') || resumeText.includes('\\documentclass')) {
    compileLatexSourceToPdf(doc, resumeText);
  } else {
    compilePlainTextToPdf(doc, resumeText);
  }

  return doc.output('blob');
}

/**
 * Direct browser download for ATS-ready PDF
 */
export async function downloadAtsResumePdf(
  resumeText: string,
  filename = 'ATS_Optimized_Resume.pdf',
  latexSource?: string | null
): Promise<void> {
  const blob = await generateAtsResumePdfBlob({ resumeText, latexSource });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Injects a new bullet into an existing LaTeX document under the current job role
 */
export function injectIntoLatexSource(latexSource: string, phrase: string): string {
  const cleanPhrase = phrase.trim().endsWith('.') ? phrase.trim() : `${phrase.trim()}.`;

  // Look for Experience section in LaTeX
  const expMatch = latexSource.match(/\\(?:cv)?section\*?\{[^}]*(?:experience|employment)[^}]*\}/i);

  if (expMatch && typeof expMatch.index === 'number') {
    const expStart = expMatch.index;
    const rest = latexSource.slice(expStart);

    // 1. Check for \resumeItemListStart (e.g. Jake's Resume, Overleaf)
    const listStartIdx = rest.indexOf('\\resumeItemListStart');
    if (listStartIdx !== -1) {
      const insertPos = expStart + listStartIdx + '\\resumeItemListStart'.length;
      return `${latexSource.slice(0, insertPos)}\n        \\resumeItem{${cleanPhrase}}${latexSource.slice(insertPos)}`;
    }

    // 2. Check for \begin{itemize}
    const itemizeIdx = rest.indexOf('\\begin{itemize}');
    if (itemizeIdx !== -1) {
      const insertPos = expStart + itemizeIdx + '\\begin{itemize}'.length;
      return `${latexSource.slice(0, insertPos)}\n  \\item ${cleanPhrase}${latexSource.slice(insertPos)}`;
    }
  }

  // Fallback 1: Any \resumeItemListStart
  const anyResumeList = latexSource.indexOf('\\resumeItemListStart');
  if (anyResumeList !== -1) {
    const insertPos = anyResumeList + '\\resumeItemListStart'.length;
    return `${latexSource.slice(0, insertPos)}\n        \\resumeItem{${cleanPhrase}}${latexSource.slice(insertPos)}`;
  }

  // Fallback 2: Any \begin{itemize}
  const anyItemize = latexSource.indexOf('\\begin{itemize}');
  if (anyItemize !== -1) {
    const insertPos = anyItemize + '\\begin{itemize}'.length;
    return `${latexSource.slice(0, insertPos)}\n  \\item ${cleanPhrase}${latexSource.slice(insertPos)}`;
  }

  // Fallback 3: Append before \end{document}
  const endDocIdx = latexSource.indexOf('\\end{document}');
  if (endDocIdx !== -1) {
    return `${latexSource.slice(0, endDocIdx)}\n\\resumeItem{${cleanPhrase}}\n\n${latexSource.slice(endDocIdx)}`;
  }

  return `${latexSource}\n\\resumeItem{${cleanPhrase}}\n`;
}

/**
 * Removes an injected phrase from LaTeX source
 */
export function removePhraseFromLatexSource(latexSource: string, phrase: string): string {
  const clean = phrase.trim().replace(/\.$/, '');
  const escaped = escapeRegex(clean);
  const patterns = [
    new RegExp(`(?:\\r?\\n)?\\s*\\\\resumeItem\\{[^}]*${escaped}[^}]*\\}\\s*`, 'gi'),
    new RegExp(`(?:\\r?\\n)?\\s*\\\\item\\s+[^\\n]*${escaped}[^\\n]*`, 'gi'),
  ];
  let updated = latexSource;
  for (const p of patterns) {
    updated = updated.replace(p, '\n');
  }
  return updated;
}

/**
 * Generates an ATS-compliant LaTeX resume document matching the reference Charter / Slate-Navy
 * Overleaf format (0.5in margins, 22pt centered header, RGB(25,45,70) rules, \resumeSubheading,
 * \resumeProjectHeading, and tight \resumeItem lists).
 */
export function generateLatexFromResumeText(resumeText: string): string {
  const escTex = (s: string) => s.replace(/[&%$#_{}~^\\]/g, '\\$&').replace(/–/g, '--').replace(/—/g, '---');
  const lines = resumeText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  const standardSections = [
    'PROFESSIONAL SUMMARY',
    'SUMMARY',
    'TECHNICAL SKILLS',
    'SKILLS',
    'PROFESSIONAL EXPERIENCE',
    'EXPERIENCE',
    'WORK EXPERIENCE',
    'PROJECTS',
    'KEY PROJECTS',
    'EDUCATION',
    'CERTIFICATIONS',
    'AWARDS',
    'PUBLICATIONS',
  ];

  let idx = 0;
  let candidateName = 'Candidate Name';
  const contactTokens: string[] = [];

  if (lines.length > 0 && !standardSections.some((s) => lines[0].toUpperCase().startsWith(s))) {
    candidateName = lines[0];
    idx = 1;
    while (idx < lines.length && !standardSections.some((s) => lines[idx].toUpperCase().startsWith(s))) {
      contactTokens.push(...lines[idx].split(/[|·•]/).map((p) => p.trim()).filter(Boolean));
      idx++;
    }
  }

  const formattedContacts = contactTokens
    .map((tok) => {
      if (/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(tok)) {
        return `\\href{mailto:${tok}}{${escTex(tok)}}`;
      }
      if (/^\+?[0-9][0-9\s\-]{7,}$/.test(tok)) {
        return `\\href{tel:${tok.replace(/[\s\-]/g, '')}}{${escTex(tok)}}`;
      }
      if (/^(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com|[a-zA-Z0-9-]+\.[a-z]{2,})/.test(tok)) {
        const href = tok.startsWith('http') ? tok : `https://${tok}`;
        return `\\href{${href}}{${escTex(tok)}}`;
      }
      return escTex(tok);
    })
    .join(' ~$\\cdot$~ ');

  let bodyTex = `% ------ HEADER ------\n\\begin{center}\n    {\\fontsize{22}{24}\\selectfont \\bfseries \\color{darkgray} ${escTex(candidateName)}} \\\\[4pt]\n`;
  if (formattedContacts) {
    bodyTex += `    \\small \\color{darkgray}\n    ${formattedContacts}\n`;
  }
  bodyTex += `\\end{center}\n\\vspace{-9pt}\n\n`;

  let inItemize = false;
  let currentSection = '';

  const closeList = () => {
    if (inItemize) {
      bodyTex += '\\end{itemize}\n\n';
      inItemize = false;
    }
  };

  for (; idx < lines.length; idx++) {
    const trimmed = lines[idx];

    // Check Section Header (with optional | right link)
    let secTitle: string | null = null;
    let secRight: string | null = null;
    if (trimmed.includes('|')) {
      const parts = trimmed.split('|').map((p) => p.trim());
      const upper = parts[0].replace(/^[-–—\s]+|[-–—\s]+$/g, '').toUpperCase();
      if (standardSections.includes(upper)) {
        secTitle = upper;
        secRight = parts.slice(1).join(' | ');
      }
    } else {
      const upper = trimmed.replace(/^[-–—\s]+|[-–—\s]+$/g, '').toUpperCase();
      if (standardSections.includes(upper)) {
        secTitle = upper;
      }
    }

    if (secTitle) {
      closeList();
      currentSection = secTitle;
      const rightAddon = secRight
        ? `\\hfill\\normalfont\\mdseries\\fontsize{9}{11}\\selectfont\\color{darkgray}${
            secRight.includes('.') ? `\\href{https://${secRight.replace(/^https?:\/\//, '')}}{${escTex(secRight)}}` : escTex(secRight)
          }`
        : '';
      bodyTex += `\\section*{\\MakeUppercase{${escTex(secTitle)}}${rightAddon}}\n`;
      continue;
    }

    // Dual-column subheadings
    if (trimmed.includes('|') && !/^[•\-*▪]\s+/.test(trimmed)) {
      closeList();
      const parts = trimmed.split('|').map((p) => p.trim());
      const left1 = parts[0];
      const right1 = parts.slice(1).join(' | ');

      // Check if next line is Company | Location for 4-arg \resumeSubheading
      const nextLine = lines[idx + 1];
      if (
        nextLine &&
        nextLine.includes('|') &&
        !/^[•\-*▪]\s+/.test(nextLine) &&
        !standardSections.some((s) => nextLine.toUpperCase().startsWith(s)) &&
        !currentSection.includes('PROJECT')
      ) {
        const subParts = nextLine.split('|').map((p) => p.trim());
        bodyTex += `\\resumeSubheading{${escTex(left1)}}{${escTex(right1)}}{${escTex(subParts[0])}}{${escTex(subParts.slice(1).join(' | '))}}\n`;
        idx++;
        continue;
      }

      if (currentSection.includes('PROJECT')) {
        bodyTex += `\\resumeProjectHeading{${escTex(left1)}}{${escTex(right1)}}\n`;
        continue;
      }

      bodyTex += `\\small\\textbf{${escTex(left1)}} \\hfill \\small ${escTex(right1)} \\\\\n`;
      continue;
    }

    // Bullets
    if (/^[•\-*▪]\s+/.test(trimmed)) {
      const content = trimmed.replace(/^[•\-*▪]\s+/, '').trim();
      if (!inItemize) {
        const opts = currentSection.includes('SKILL')
          ? '[leftmargin=13pt, itemsep=0.5pt, parsep=0pt, topsep=0pt]'
          : '';
        bodyTex += `\\begin{itemize}${opts}\n`;
        inItemize = true;
      }
      if (/^Technologies:/i.test(content)) {
        bodyTex += `    \\resumeItem{\\textit{${escTex(content)}}}\n`;
      } else {
        const catMatch = content.match(/^([^:]{2,34}:)\s*(.*)$/);
        if (catMatch && currentSection.includes('SKILL')) {
          bodyTex += `    \\small\\item \\textbf{${escTex(catMatch[1])}} ${escTex(catMatch[2])}\n`;
        } else {
          bodyTex += `    \\resumeItem{${escTex(content)}}\n`;
        }
      }
      continue;
    }

    // Plain prose paragraph (Summary)
    closeList();
    bodyTex += `\\small\n${escTex(trimmed)}\n\n`;
  }

  closeList();

  return `\\documentclass[10pt,a4paper]{article}

\\usepackage[margin=0.5in]{geometry}
\\usepackage[T1]{fontenc}
\\usepackage{charter}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage{hyperref}
\\usepackage{xcolor}

\\definecolor{darkgray}{RGB}{30,30,30}
\\definecolor{rule}{RGB}{25,45,70}
\\definecolor{accent}{RGB}{25,45,70}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\setlength{\\topskip}{0pt}
\\setlength{\\parskip}{0pt}
\\linespread{1.0}
\\tolerance=1000
\\emergencystretch=3em
\\hyphenpenalty=10000
\\exhyphenpenalty=10000
\\renewcommand{\\small}{\\fontsize{10}{12.2}\\selectfont}

\\titleformat{\\section}{\\bfseries\\fontsize{11.5}{14}\\selectfont\\color{accent}}{}{0pt}{}[{\\vspace{1pt}\\color{rule}\\hrule height 0.9pt}]
\\titlespacing{\\section}{0pt}{5pt}{3pt}

\\setlist[itemize]{leftmargin=13pt, itemsep=0.3pt, parsep=0pt, topsep=0pt, partopsep=0pt}

\\newcommand{\\resumeItem}[1]{\\item{\\small #1}}

\\newcommand{\\resumeSubheading}[4]{
    \\small\\textbf{#1} \\hfill \\small #2 \\\\
    \\small\\textit{#3} \\hfill \\small\\textit{#4} \\\\[-11pt]
}

\\newcommand{\\resumeProjectHeading}[2]{
    \\small\\textbf{#1} \\hfill \\small\\textit{#2} \\\\[-11pt]
}

\\hypersetup{colorlinks=true, linkcolor=darkgray, urlcolor=darkgray}

\\begin{document}

${bodyTex}
\\end{document}
`;
}

/**
 * Cleanly extracts readable text from LaTeX resume source while stripping
 * preambles, color definitions (\definecolor, rgb), TikZ, and macro markup.
 */
export function extractCleanTextFromLatex(textContent: string): string {
  if (!textContent || typeof textContent !== 'string') return '';

  let body = textContent;

  // 1. Isolate the document body if \begin{document} is present
  const beginDocIdx = body.indexOf('\\begin{document}');
  if (beginDocIdx !== -1) {
    body = body.slice(beginDocIdx + '\\begin{document}'.length);
  } else {
    // If no \begin{document}, strip typical preamble commands
    body = body
      .replace(/\\documentclass(?:\[[^\]]*\])?\{[^}]*\}/gi, '')
      .replace(/\\usepackage(?:\[[^\]]*\])?\{[^}]*\}/gi, '')
      .replace(/\\definecolor\{[^}]*\}\{[^}]*\}\{[^}]*\}/gi, '')
      .replace(/\\definecolor\{[^}]*\}\[[^\]]*\]\{[^}]*\}/gi, '')
      .replace(/\\colorlet\{[^}]*\}\{[^}]*\}/gi, '')
      .replace(/\\geometry\{[^}]*\}/gi, '')
      .replace(/\\hypersetup\{[^}]*\}/gi, '');
  }

  const endDocIdx = body.indexOf('\\end{document}');
  if (endDocIdx !== -1) {
    body = body.slice(0, endDocIdx);
  }

  // 2. Remove all LaTeX comments while preserving escaped \% (negative lookbehind)
  body = body.replace(/(?<!\\)%.*$/gm, '');

  // 3. Protect literal escaped symbols with unique sentinels so & in \& is never treated as a tabular delimiter
  body = body
    .replace(/\\&/g, '___AMP___')
    .replace(/\\%/g, '___PCT___')
    .replace(/\\\$/g, '___DLR___')
    .replace(/\\#/g, '___HSH___')
    .replace(/\\_/g, '___UND___')
    .replace(/\\\{/g, '___LBR___')
    .replace(/\\\}/g, '___RBR___')
    .replace(/\\textbackslash(?:\{\})?/gi, ' ')
    .replace(/\\slash\b(?:\{\})?/gi, '/')
    .replace(/\\textbar(?:\{\})?/gi, '|')
    .replace(/\\[,;:!]/g, '')
    .replace(/(?<!\\)\\(?=[ \t\n])/g, ' ')
    .replace(/\\q?quad\b/gi, ' ');

  // 4. Remove color, geometry, and font preamble macros that might be in body
  body = body
    .replace(/\\definecolor\{[^}]*\}\{[^}]*\}\{[^}]*\}/gi, '')
    .replace(/\\definecolor\{[^}]*\}\[[^\]]*\]\{[^}]*\}/gi, '')
    .replace(/\\colorlet\{[^}]*\}\{[^}]*\}/gi, '')
    .replace(/\\color(?:\[[^\]]*\])?\{[^}]*\}/gi, '')
    .replace(/\\textcolor\{[^}]*\}\{([^}]*)\}/gi, '$1')
    .replace(/\\pagecolor\{[^}]*\}/gi, '')
    .replace(/\\fontsize\{[^}]*\}\{[^}]*\}/gi, '')
    .replace(/\\selectfont/gi, '');

  // 5. Clean math-mode delimiters & math symbols (escaped \$ is already safely stored as ___DLR___)
  body = body
    .replace(/\$\s*(?:\\vert|\||\\mid|\\cdot|\\bullet|\\textbullet|\\diamond|\\ast|\\circ)\s*\$/g, ' · ')
    .replace(/\\(?:vert|cdot|bullet|textbullet)\b(?:\{\})?/g, ' · ')
    .replace(/\\textsuperscript\{2\}/gi, '²')
    .replace(/\\textsuperscript\{([^}]*)\}/gi, '^$1')
    .replace(/\\times\b/g, '×')
    .replace(/\\approx\b/g, '~')
    .replace(/\\geq?\b/g, '>=')
    .replace(/\\leq?\b/g, '<=')
    .replace(/\$\s*\|\s*\$/g, ' · ')
    .replace(/\$\s*\$/g, ' · ')
    .replace(/\$/g, ' ');

  // 6. Multi-pass unwrap of hyperlinks (\href, \url) and nested font/text formatting macros
  // Running \href inside the loop ensures nested wrappers like \href{url}{\underline{label}} unwrap cleanly
  for (let pass = 0; pass < 8; pass++) {
    body = body
      .replace(/\\href\{[^{}]*\}\{([^{}]*)\}/gi, '$1')
      .replace(/\\url\{([^{}]*)\}/gi, '$1')
      .replace(/\\(?:textbf|textit|textmd|textnormal|emph|underline|textsc|textsf|textrm|texttt|MakeUppercase|mbox|small|footnotesize|tiny|large|Large|Huge)\{([^{}]*)\}/gi, '$1')
      .replace(/\{\\(?:bfseries|itshape|mdseries|normalfont|em|scshape|sf|rm|tt|small|footnotesize|tiny|large|Large|Huge)\s+([^{}]*)\}/gi, '$1');
  }

  // 7. Section headings: extract cleanly without inserting artificial --- or —
  body = body.replace(/\\(?:cv)?section\*?(?:\[[^\]]*\])?\{([^}]+)\}/gi, (_match, inner) => {
    if (inner.includes('\\hfill')) {
      const parts = inner.split(/\\hfill/i).map((p: string) => p.trim());
      return `\n\n${parts[0]} | ${parts[1]}\n`;
    }
    return `\n\n${inner.trim()}\n`;
  });
  body = body.replace(/\\(?:cv)?subsection\*?(?:\[[^\]]*\])?\{([^}]+)\}/gi, '\n$1\n');

  // 8. Multi-argument resume macros (Jake's Resume, Overleaf, ModernCV)
  body = body.replace(/\\resumeSubheading\s*\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}/gi, '\n$1 | $2\n$3 | $4\n');
  body = body.replace(/\\resumeProjectHeading\s*\{([^}]*)\}\s*\{([^}]*)\}/gi, '\n$1 | $2\n');
  body = body.replace(/\\cventry\s*\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}/gi, '\n$2 | $3 | $1 | $4\n$6\n');
  body = body.replace(/\\resumeItem\s*\{([^}]*)\}/gi, '\n• $1');

  // 9. Items and Technical skills list format: \item \textbf{Category}{: items}
  body = body.replace(/\{:\s*([^\}]*)\}/g, ': $1');
  body = body.replace(/\\item(?:\s*\[[^\]]*\])?\s*/gi, '\n• ');

  // 10. Environments and spacing commands
  body = body
    .replace(/\\begin\{[^}]+\}(?:\[[^\]]*\])?/gi, '')
    .replace(/\\end\{[^}]+\}/gi, '')
    .replace(/\\hline/gi, '')
    .replace(/\\hrulefill/gi, '')
    .replace(/\\hrule/gi, '')
    .replace(/\\vspace\*?\{[^}]*\}/gi, '\n')
    .replace(/\\hspace\*?\{[^}]*\}/gi, ' ');

  // 11. Strip remaining backslash command names without eating braces
  body = body.replace(/\\[a-zA-Z]+(?:\*|\[[^\]]*\])?/g, ' ');

  // 12. Tabular line breaks and separators
  body = body
    .replace(/\\\\(?:\s*\[[^\]]*\])?/g, '\n')
    .replace(/&/g, ' ')
    .replace(/\|/g, ' | ');

  // 13. Restore protected literal characters and ligatures
  body = body
    .replace(/___AMP___/g, '&')
    .replace(/___PCT___/g, '%')
    .replace(/___DLR___/g, '$')
    .replace(/___HSH___/g, '#')
    .replace(/___UND___/g, '_')
    .replace(/___LBR___/g, '{')
    .replace(/___RBR___/g, '}')
    .replace(/---/g, '—')
    .replace(/--/g, '–')
    .replace(/``|''/g, '"')
    .replace(/`|'/g, "'")
    .replace(/~/g, ' ')
    .replace(/[\{\}]/g, '') // strip orphan curly braces
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+·[ \t]+/g, ' · ')
    .replace(/(?:\s*·\s*){2,}/g, ' · ');

  // 14. Standardize bullet characters to •
  body = body.replace(/^[ \t]*[·●▪▫◦■‣\-*]\s+/gm, '• ');

  // 15. Pass through cleanCrampedResumeText to normalize whitespace and headers
  const cleaned = cleanCrampedResumeText(body);

  // 16. Clean up top contact header while preserving bullet/section line spacing below it
  const rawLines = cleaned.split(/\r?\n/).map((l) => l.trim());
  const nonEmptyLines = rawLines.filter(Boolean);
  if (nonEmptyLines.length <= 1) return cleaned;

  const standardSections = [
    'PROFESSIONAL SUMMARY',
    'SUMMARY',
    'TECHNICAL SKILLS',
    'SKILLS',
    'PROFESSIONAL EXPERIENCE',
    'EXPERIENCE',
    'WORK EXPERIENCE',
    'PROJECTS',
    'KEY PROJECTS',
    'EDUCATION',
    'CERTIFICATIONS',
  ];

  const firstLineIdx = rawLines.findIndex((l) => l.length > 0);
  const firstLine = firstLineIdx !== -1 ? rawLines[firstSectionIndexSafe(firstLineIdx)] : '';
  const isFirstLineHeader = standardSections.some((s) => firstLine.toUpperCase().startsWith(s));
  if (isFirstLineHeader) return cleaned;

  let firstSectionIdx = -1;
  for (let i = firstLineIdx + 1; i < rawLines.length; i++) {
    if (rawLines[i] && standardSections.some((s) => rawLines[i].toUpperCase().startsWith(s))) {
      firstSectionIdx = i;
      break;
    }
  }

  if (firstSectionIdx > firstLineIdx + 1) {
    const contactParts: string[] = [];
    for (let i = firstLineIdx + 1; i < firstSectionIdx; i++) {
      if (!rawLines[i]) continue;
      const parts = rawLines[i].split(/[|·•]/).map((p) => p.trim()).filter(Boolean);
      contactParts.push(...parts);
    }
    const singleContactLine = contactParts.join(' · ');
    const headerBlock = singleContactLine ? `${firstLine}\n${singleContactLine}` : firstLine;
    const remainder = rawLines.slice(firstSectionIdx).join('\n');
    return `${headerBlock}\n\n${remainder}`.replace(/\n{3,}/g, '\n\n').trim();
  }

  return cleaned;
}

function firstSectionIndexSafe(idx: number): number {
  return Math.max(0, idx);
}

/**
 * Direct browser download for LaTeX (.tex) resume
 */
export function downloadLatexResume(
  latexContent: string,
  filename = 'updated_resume.tex'
): void {
  const blob = new Blob([latexContent], { type: 'text/x-tex;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Opens the LaTeX resume directly in Overleaf via form POST (no public URL or backend needed).
 */
export function openLatexInOverleaf(
  latexContent: string,
  filename = 'resume.tex'
): void {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = 'https://www.overleaf.com/docs';
  form.target = '_blank';
  form.rel = 'noopener noreferrer';
  form.style.display = 'none';

  const snip = document.createElement('input');
  snip.type = 'hidden';
  snip.name = 'encoded_snip';
  snip.value = encodeURIComponent(latexContent);
  form.appendChild(snip);

  const name = document.createElement('input');
  name.type = 'hidden';
  name.name = 'snip_name[]';
  name.value = filename.endsWith('.tex') ? filename : `${filename}.tex`;
  form.appendChild(name);

  document.body.appendChild(form);
  form.submit();
  document.body.removeChild(form);
}
