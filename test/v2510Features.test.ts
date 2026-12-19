import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeAtsSync, canonicalizeToken, extractPhrases } from '../services/atsEngine';
import { computeSemanticSimilarity, rankBestPersona } from '../services/semanticMatcher';
import { verifyCoverLetterFactuality } from '../services/factualityVerifier';
import { computeWordDiff } from '../services/diffService';
import { parseLatexAst, renderLatexAstToText } from '../services/latexAst';
import {
  generatePayloadSchema,
  rewritePayloadSchema,
  suggestBulletPayloadSchema,
  outreachPayloadSchema,
} from '../server/schemas';
import { loadByokConfig, saveByokConfig, buildByokHeaders } from '../services/byok';

describe('v2.5.10 Studio Upgrades', () => {
  it('normalizes ATS synonyms and extracts multi-word technical phrases', () => {
    assert.equal(canonicalizeToken('k8s'), 'kubernetes');
    assert.equal(canonicalizeToken('postgres'), 'postgresql');
    assert.equal(canonicalizeToken('JS'), 'javascript');
    const phrases = extractPhrases('Built machine learning pipelines and Power BI dashboards with REST APIs.');
    assert.ok(phrases.includes('machine learning'));
    assert.ok(phrases.includes('power bi'));
    assert.ok(phrases.includes('rest api'));

    const res = analyzeAtsSync(
      'EXPERIENCE\nWorked with JavaScript, PostgreSQL, Kubernetes, and Power BI. Improved accuracy by 98%.',
      'Looking for JS, Postgres, k8s, and power bi experience.'
    );
    assert.ok(res.score >= 70);
    assert.ok((res.semantic_score ?? 0) > 0);
  });

  it('computes offline semantic similarity and ranks best persona', () => {
    const personas = [
      { id: '1', content: 'Frontend React TypeScript CSS accessibility animations UI engineering.' },
      { id: '2', content: 'Data Analyst Python SQL Tableau Power BI statistical modeling ETL pipelines.' },
    ];
    const ranked = rankBestPersona(personas, 'Seeking analytics engineer skilled in SQL, Python, and dashboarding.');
    assert.equal(ranked[0].persona.id, '2');
    assert.ok(computeSemanticSimilarity(personas[1].content, 'SQL Python dashboards') > 20);
  });

  it('verifies grounded metrics and flags ungrounded numbers in cover letters', () => {
    const report = verifyCoverLetterFactuality(
      'At Acme I raised accuracy to 98% and saved $500k while cutting latency by 73%.',
      'Maintained 98% data accuracy and saved $500k annually.'
    );
    assert.equal(report.verifiedCount, 2);
    assert.equal(report.reviewCount, 1);
    assert.ok(report.claims.some((c) => c.claim === '73%' && c.status === 'review'));
  });

  it('produces accurate word-level diff tokens', () => {
    const diff = computeWordDiff('Hello brave world', 'Hello new world');
    assert.ok(diff.some((t) => t.type === 'removed' && t.value.includes('brave')));
    assert.ok(diff.some((t) => t.type === 'added' && t.value.includes('new')));
  });

  it('parses nested LaTeX AST cleanly without orphan backslashes', () => {
    const tex = `
      \\section{Experience}
      \\textbf{\\href{mailto:a@b.com}{\\underline{a@b.com}}} \\\\
      \\resumeItem{Achieved 98\\% accuracy on \\$200K pipelines.}
    `;
    const ast = parseLatexAst(tex);
    const out = renderLatexAstToText(ast);
    assert.ok(out.includes('Experience'));
    assert.ok(out.includes('a@b.com'));
    assert.ok(out.includes('98% accuracy on $200K pipelines.'));
    assert.ok(!out.includes('\\'));
  });

  it('validates shared Zod schemas cleanly', () => {
    assert.ok(
      generatePayloadSchema.safeParse({
        resume: 'Senior Engineer',
        jobDescription: 'React developer',
      }).success
    );
    assert.ok(
      !rewritePayloadSchema.safeParse({ selection: 'Hi', action: 'invalid' }).success
    );
    assert.ok(
      suggestBulletPayloadSchema.safeParse({
        type: 'suggest-bullet',
        keyword: 'SQL',
        resume: 'Analyst',
        multi: true,
      }).success
    );
    assert.ok(
      outreachPayloadSchema.safeParse({
        type: 'outreach',
        format: 'linkedin-dm',
        resume: 'Analyst',
        jobDescription: 'Data Analyst',
      }).success
    );
  });

  it('stores and clears BYOK key safely in memory fallback', () => {
    saveByokConfig({ provider: 'groq', apiKey: 'gsk_test_key_123456', persist: false });
    assert.equal(loadByokConfig()?.provider, 'groq');
    assert.equal(buildByokHeaders()['X-BYOK-Provider'], 'groq');
    saveByokConfig(null);
    assert.equal(loadByokConfig(), null);
    assert.equal(buildByokHeaders()['X-BYOK-Key'], undefined);
  });
});
