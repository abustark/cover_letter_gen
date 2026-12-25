import { z } from 'zod';

export const ALLOWED_MODES_ENUM = z.enum([
  'Standard',
  'Thinking Mode',
  'Low Latency',
  'Search Grounding',
]);

export const ALLOWED_TONES_ENUM = z.enum([
  'Professional',
  'Enthusiastic',
  'Confident',
  'Creative',
]);

export const ALLOWED_LENGTHS_ENUM = z.enum(['concise', 'standard', 'detailed']);

export const REWRITE_ACTIONS_ENUM = z.enum([
  'shorten',
  'punchier',
  'quantify',
  'formal',
  'warm',
]);

export const OUTREACH_FORMATS_ENUM = z.enum([
  'linkedin-dm',
  'cold-email',
  'short-answer',
  'thank-you',
]);

export const generatePayloadSchema = z.object({
  type: z.literal('generate').optional(),
  resume: z.string().trim().min(1, 'Resume text is required.').max(50000),
  jobDescription: z.string().trim().min(1, 'Job description text is required.').max(25000),
  mode: ALLOWED_MODES_ENUM.default('Standard'),
  tone: ALLOWED_TONES_ENUM.default('Professional'),
  length: ALLOWED_LENGTHS_ENUM.default('standard').optional(),
  companyName: z.string().trim().max(200).optional(),
  jobUrl: z.string().trim().max(1000).optional(),
  customInstructions: z.string().trim().max(500).optional(),
  stream: z.boolean().optional(),
});

export const formatPayloadSchema = z.object({
  type: z.literal('format'),
  rawText: z.string().trim().min(1, 'Raw text is required.').max(50000),
});

export const suggestBulletPayloadSchema = z.object({
  type: z.literal('suggest-bullet'),
  keyword: z.string().trim().min(1, 'Target keyword is required.').max(80),
  resume: z.string().trim().min(1, 'Resume text is required.').max(50000),
  jobDescription: z.string().trim().max(25000).optional(),
  multi: z.boolean().optional(),
});

export const rewritePayloadSchema = z.object({
  type: z.literal('rewrite'),
  selection: z.string().trim().min(1, 'Selected text is required.').max(6000),
  action: REWRITE_ACTIONS_ENUM,
  resume: z.string().trim().max(50000).optional(),
  tone: ALLOWED_TONES_ENUM.optional(),
});

export const interviewPrepPayloadSchema = z.object({
  type: z.literal('interview-prep'),
  resume: z.string().trim().min(1, 'Resume text is required.').max(50000),
  jobDescription: z.string().trim().min(1, 'Job description is required.').max(25000),
  companyName: z.string().trim().max(200).optional(),
});

export const outreachPayloadSchema = z.object({
  type: z.literal('outreach'),
  format: OUTREACH_FORMATS_ENUM,
  resume: z.string().trim().min(1, 'Resume text is required.').max(50000),
  jobDescription: z.string().trim().min(1, 'Job description is required.').max(25000),
  companyName: z.string().trim().max(200).optional(),
  tone: ALLOWED_TONES_ENUM.default('Professional'),
});

export const fetchUrlPayloadSchema = z.object({
  url: z.string().trim().url('Please provide a valid HTTPS URL.').max(2000),
});

export type GeneratePayload = z.infer<typeof generatePayloadSchema>;
export type FormatPayload = z.infer<typeof formatPayloadSchema>;
export type SuggestBulletPayload = z.infer<typeof suggestBulletPayloadSchema>;
export type RewritePayload = z.infer<typeof rewritePayloadSchema>;
export type InterviewPrepPayload = z.infer<typeof interviewPrepPayloadSchema>;
export type OutreachPayload = z.infer<typeof outreachPayloadSchema>;
