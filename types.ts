export enum GenerationMode {
  Standard = 'Standard',
  Thinking = 'Thinking Mode',
  LowLatency = 'Low Latency',
  SearchGrounding = 'Search Grounding',
}

export enum JobDescriptionInputType {
  Text = 'Text',
  Url = 'Url',
}

export type Tone = 'Professional' | 'Enthusiastic' | 'Confident' | 'Creative';

export type CoverLetterLength = 'concise' | 'standard' | 'detailed';

export type Theme = 'light' | 'dark';

export type OutreachSnippets = Partial<Record<Exclude<OutreachFormat, 'cover-letter'>, string>>;

export interface LetterheadConfig {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
}

export interface Draft {
  id: string;
  companyName: string;
  coverLetter: string;
  createdAt: string;
  outreach?: OutreachSnippets;
}

export type ApplicationStatus = 'Saved' | 'Applied' | 'Interview' | 'Offer' | 'Rejected';

export interface ApplicationRecord {
  id: string;
  companyName: string;
  roleTitle: string;
  jobUrl?: string;
  status: ApplicationStatus;
  atsScoreBefore?: number;
  atsScoreAfter?: number;
  missingKeywords?: string[];
  personaId?: string;
  personaName?: string;
  tone?: Tone;
  mode?: GenerationMode;
  coverLetter?: string;
  followUpDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResumePersona {
  id: string;
  name: string;
  roleFocus: string;
  content: string;
  updatedAt: string;
}

export type OutreachFormat =
  | 'cover-letter'
  | 'linkedin-dm'
  | 'cold-email'
  | 'short-answer'
  | 'thank-you';

export type RewriteAction = 'shorten' | 'punchier' | 'quantify' | 'formal' | 'warm';

export type BulletAngle = 'Impact & Metrics' | 'Technical Depth' | 'Leadership & Ownership';

export interface BulletAngleSuggestion {
  angle: BulletAngle;
  text: string;
}

export type ByokProvider = 'groq' | 'openrouter';

export interface ByokConfig {
  provider: ByokProvider;
  apiKey: string;
  model?: string;
  persist: boolean;
}
