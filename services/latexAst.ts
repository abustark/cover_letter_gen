/**
 * Lightweight Character-Level LaTeX Tokenizer & AST Node Extractor
 *
 * Parses LaTeX commands, balanced `{...}` groups, `[...]` optional args,
 * comments, escaped literals, and nested formatting macros without fragile
 * multi-pass regex backtracking.
 */

export type LatexNode =
  | { type: 'text'; value: string }
  | { type: 'literal'; value: string }
  | { type: 'comment'; value: string }
  | { type: 'newline' }
  | { type: 'command'; name: string; optArg?: string; args: LatexNode[][] };

const COMMAND_ARITY: Record<string, number> = {
  href: 2,
  url: 1,
  section: 1,
  subsection: 1,
  cvsection: 1,
  cvsubsection: 1,
  textbf: 1,
  textit: 1,
  textmd: 1,
  textnormal: 1,
  emph: 1,
  underline: 1,
  textsc: 1,
  textsf: 1,
  textrm: 1,
  texttt: 1,
  MakeUppercase: 1,
  textcolor: 2,
  definecolor: 3,
  colorlet: 2,
  vspace: 1,
  hspace: 1,
  begin: 1,
  end: 1,
  resumeItem: 1,
  resumeSubheading: 4,
  resumeProjectHeading: 2,
  cventry: 6,
  textsuperscript: 1,
  small: 0,
  large: 0,
  Large: 0,
  Huge: 0,
  footnotesize: 0,
  tiny: 0,
};

function readBalancedGroup(src: string, start: number, openChar: string, closeChar: string): { content: string; next: number } {
  let depth = 0;
  let i = start;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\' && i + 1 < src.length) {
      i += 2;
      continue;
    }
    if (ch === openChar) depth++;
    else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return { content: src.slice(start + 1, i), next: i + 1 };
      }
    }
    i++;
  }
  return { content: src.slice(start + 1), next: src.length };
}

/**
 * Tokenize a LaTeX source fragment into a balanced AST node array.
 */
export function parseLatexAst(src: string): LatexNode[] {
  const nodes: LatexNode[] = [];
  let i = 0;
  let textBuf = '';

  const flushText = () => {
    if (textBuf) {
      nodes.push({ type: 'text', value: textBuf });
      textBuf = '';
    }
  };

  while (i < src.length) {
    const ch = src[i];

    // Unescaped comment to end of line
    if (ch === '%') {
      flushText();
      const nl = src.indexOf('\n', i);
      const end = nl === -1 ? src.length : nl;
      nodes.push({ type: 'comment', value: src.slice(i + 1, end) });
      i = end;
      continue;
    }

    if (ch === '\\') {
      const next = src[i + 1];
      if (!next) {
        i++;
        continue;
      }

      // LaTeX line break \\
      if (next === '\\') {
        flushText();
        i += 2;
        if (src[i] === '*') i++;
        while (src[i] === ' ' || src[i] === '\t') i++;
        if (src[i] === '[') {
          const opt = readBalancedGroup(src, i, '[', ']');
          i = opt.next;
        }
        nodes.push({ type: 'newline' });
        continue;
      }

      // Escaped single-character literals (preserved verbatim, never treated as math delimiters)
      if (!/[a-zA-Z]/.test(next)) {
        if ('&%$#_{}'.includes(next)) {
          flushText();
          nodes.push({ type: 'literal', value: next });
        } else if (next === ' ' || next === '\t' || next === '\n') {
          textBuf += ' ';
        }
        i += 2;
        continue;
      }

      // Named command \commandName
      flushText();
      let j = i + 1;
      while (j < src.length && /[a-zA-Z]/.test(src[j])) j++;
      const name = src.slice(i + 1, j);
      if (src[j] === '*') j++;

      // Skip horizontal whitespace before optional/mandatory args
      let k = j;
      while (k < src.length && (src[k] === ' ' || src[k] === '\t')) k++;

      let optArg: string | undefined;
      if (src[k] === '[') {
        const opt = readBalancedGroup(src, k, '[', ']');
        optArg = opt.content;
        k = opt.next;
        while (k < src.length && (src[k] === ' ' || src[k] === '\t')) k++;
      }

      const arity = COMMAND_ARITY[name] ?? 0;
      const args: LatexNode[][] = [];
      for (let a = 0; a < arity; a++) {
        while (k < src.length && (src[k] === ' ' || src[k] === '\t' || src[k] === '\n')) k++;
        if (src[k] === '{') {
          const grp = readBalancedGroup(src, k, '{', '}');
          args.push(parseLatexAst(grp.content));
          k = grp.next;
        } else {
          break;
        }
      }

      nodes.push({ type: 'command', name, optArg, args });
      i = args.length > 0 || optArg !== undefined ? k : j;
      continue;
    }

    // Bare brace group: unwrap transparently
    if (ch === '{') {
      flushText();
      const grp = readBalancedGroup(src, i, '{', '}');
      nodes.push(...parseLatexAst(grp.content));
      i = grp.next;
      continue;
    }

    if (ch === '}') {
      i++;
      continue;
    }

    if (ch === '~') {
      textBuf += ' ';
      i++;
      continue;
    }

    textBuf += ch;
    i++;
  }

  flushText();
  return nodes;
}

/**
 * Flatten parsed LaTeX AST nodes into clean readable plain text.
 */
export function renderLatexAstToText(nodes: LatexNode[]): string {
  const out: string[] = [];

  for (const node of nodes) {
    if (node.type === 'comment') continue;
    if (node.type === 'literal') {
      out.push(node.value);
      continue;
    }
    if (node.type === 'newline') {
      out.push('\n');
      continue;
    }
    if (node.type === 'text') {
      out.push(node.value.replace(/\$\s*\|\s*\$/g, ' · ').replace(/\$/g, ''));
      continue;
    }

    // Command nodes
    const { name, args } = node;
    const textOf = (idx: number) => (args[idx] ? renderLatexAstToText(args[idx]).trim() : '');

    if (name === 'href') {
      out.push(textOf(1) || textOf(0));
    } else if (name === 'section' || name === 'cvsection') {
      out.push(`\n\n${textOf(0)}\n`);
    } else if (name === 'subsection' || name === 'cvsubsection') {
      out.push(`\n${textOf(0)}\n`);
    } else if (name === 'resumeSubheading') {
      out.push(`\n${textOf(0)} | ${textOf(1)}\n${textOf(2)} | ${textOf(3)}\n`);
    } else if (name === 'resumeProjectHeading') {
      out.push(`\n${textOf(0)} | ${textOf(1)}\n`);
    } else if (name === 'cventry') {
      out.push(`\n${textOf(1)} | ${textOf(2)} | ${textOf(0)} | ${textOf(3)}\n${textOf(5)}\n`);
    } else if (name === 'resumeItem') {
      out.push(`\n• ${textOf(0)}`);
    } else if (name === 'item') {
      out.push('\n• ');
    } else if (name === 'textsuperscript') {
      const sup = textOf(0);
      out.push(sup === '2' ? '²' : `^${sup}`);
    } else if (name === 'textcolor') {
      out.push(textOf(1));
    } else if (name === 'definecolor' || name === 'colorlet' || name === 'vspace' || name === 'hspace' || name === 'begin' || name === 'end') {
      // Structural/style directive ignored in plain-text output
      if (name === 'vspace') out.push('\n');
    } else if (name === 'hfill') {
      out.push(' | ');
    } else if (args.length > 0) {
      out.push(textOf(0));
    }
  }

  return out
    .join('')
    .replace(/---/g, '—')
    .replace(/--/g, '–')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
