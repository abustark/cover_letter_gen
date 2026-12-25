import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { stripThinkTags, looksLikeScratchpad } from '../api/openrouter';
import { isValidDraft } from '../services/draftStorage';
import { formatLetterheadLines, hasLetterheadContent } from '../services/letterhead';

describe('v2.6.8 regression & feature tests', () => {
  it('strips <think> reasoning tags cleanly', () => {
    const raw = '<think>Counting chars 1..200...</think>\nHi Alex, I applied for the Data Analyst role.';
    assert.equal(stripThinkTags(raw), 'Hi Alex, I applied for the Data Analyst role.');
  });

  it('detects character-count scratchpad dumps as invalid output', () => {
    const gibberish = `52 space
53 A
54 t
55 space
56 A
57 m
58 a
59 z`;
    assert.equal(looksLikeScratchpad(gibberish), true);
    assert.equal(looksLikeScratchpad('Hi team, I built SQL pipelines achieving 98% accuracy.'), false);
    assert.equal(looksLikeScratchpad(''), true);
  });

  it('accepts legacy drafts and drafts with outreach snippets in isValidDraft', () => {
    assert.equal(
      isValidDraft({
        id: 'd1',
        companyName: 'Acme',
        coverLetter: 'Dear Hiring Manager, ...',
        createdAt: '2026-12-26T00:00:00.000Z',
      }),
      true
    );
    assert.equal(
      isValidDraft({
        id: 'd2',
        companyName: 'Stripe',
        coverLetter: 'Dear Stripe Team, ...',
        createdAt: '2026-12-26T00:00:00.000Z',
        outreach: {
          'linkedin-dm': 'Hi! Excited about the Data Analyst role at Stripe.',
          'cold-email': 'Subject: Data Analyst\n\nHi team...',
        },
      }),
      true
    );
    assert.equal(
      isValidDraft({
        id: 'd3',
        companyName: 'Bad',
        coverLetter: 'Dear Team',
        createdAt: '2026-12-26T00:00:00.000Z',
        outreach: { 'linkedin-dm': 123 },
      }),
      false
    );
  });

  it('formats saved letterhead contact lines cleanly', () => {
    assert.equal(
      hasLetterheadContent({ fullName: '', email: '', phone: '', location: '', linkedinUrl: '' }),
      false
    );
    assert.equal(
      formatLetterheadLines({ fullName: '', email: '', phone: '', location: '', linkedinUrl: '' }),
      null
    );
    const formatted = formatLetterheadLines({
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      phone: '',
      location: 'London, UK',
      linkedinUrl: 'linkedin.com/in/ada',
    });
    assert.equal(formatted?.nameLine, 'Ada Lovelace');
    assert.equal(formatted?.metaLine, 'ada@example.com  ·  London, UK  ·  linkedin.com/in/ada');
  });
});
