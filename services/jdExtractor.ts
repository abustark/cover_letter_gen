/**
 * Lightweight offline heuristic to suggest Company Name & Role Title from a pasted JD.
 * Zero API calls, zero tokens used.
 */

export interface DetectedJobMeta {
  companyName?: string;
  roleTitle?: string;
}

const STOP_COMPANIES = new Set([
  'the', 'our', 'this', 'your', 'a', 'an', 'we', 'us', 'here', 'remote', 'hybrid',
  'full-time', 'part-time', 'contract', 'senior', 'junior', 'lead', 'staff',
]);

function cleanCandidate(raw: string): string {
  return raw
    .replace(/^[\s\-–—|:.,'"()]+|[\s\-–—|:.,'"()]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractJobMetaFromText(jobText: string): DetectedJobMeta {
  if (!jobText || jobText.trim().length < 20) return {};
  const snippet = jobText.slice(0, 700);
  const firstLine = cleanCandidate(snippet.split(/\r?\n/).find((l) => l.trim().length > 2) || '');

  let companyName: string | undefined;
  let roleTitle: string | undefined;

  // Pattern 1: "Frontend Engineer at Innovate Corp"
  const atMatch = firstLine.match(/^([A-Za-z0-9/+#&.\- ]{3,48}?)\s+(?:at|@)\s+([A-Z][A-Za-z0-9&.,'\- ]{1,36})$/);
  if (atMatch) {
    roleTitle = cleanCandidate(atMatch[1]);
    companyName = cleanCandidate(atMatch[2]);
  }

  // Pattern 2: "Company | Role" or "Company - Role"
  if (!companyName && !roleTitle) {
    const sepMatch = firstLine.match(/^([A-Z][A-Za-z0-9&.,' ]{1,28})\s+[|\-–—]\s+([A-Za-z0-9/+#&.\- ]{3,48})$/);
    if (sepMatch) {
      companyName = cleanCandidate(sepMatch[1]);
      roleTitle = cleanCandidate(sepMatch[2]);
    }
  }

  // Pattern 3: "Stripe is seeking / hiring / looking for a Data Analyst"
  if (!companyName) {
    const seekMatch = snippet.match(
      /\b([A-Z][A-Za-z0-9&.'\- ]{1,30}?)\s+is\s+(?:seeking|hiring|looking for|recruiting)\s+(?:a|an)\s+([A-Za-z0-9/+#&.\- ]{3,48}?)(?=[.,;\n]|to join|who\b|with\b)/
    );
    if (seekMatch) {
      companyName = cleanCandidate(seekMatch[1]);
      if (!roleTitle) roleTitle = cleanCandidate(seekMatch[2]);
    }
  }

  // Pattern 4: "Join <Company> as a <Role>"
  if (!companyName) {
    const joinMatch = snippet.match(
      /\bJoin\s+([A-Z][A-Za-z0-9&.'\- ]{1,30}?)\s+as\s+(?:a|an)\s+([A-Za-z0-9/+#&.\- ]{3,44}?)(?=[.,;\n!]|to\b|and\b)/
    );
    if (joinMatch) {
      companyName = cleanCandidate(joinMatch[1]);
      if (!roleTitle) roleTitle = cleanCandidate(joinMatch[2]);
    }
  }

  // Pattern 5: explicit "Company: Acme Corp" / "Job Title: Senior Engineer"
  if (!companyName) {
    const labelComp = snippet.match(/(?:company|employer|organization)\s*:\s*([^\n,;]{2,36})/i);
    if (labelComp) companyName = cleanCandidate(labelComp[1]);
  }
  if (!roleTitle) {
    const labelRole = snippet.match(/(?:job title|role|position)\s*:\s*([^\n,;]{3,48})/i);
    if (labelRole) roleTitle = cleanCandidate(labelRole[1]);
  }

  if (companyName && STOP_COMPANIES.has(companyName.toLowerCase())) {
    companyName = undefined;
  }
  if (companyName && (companyName.length < 2 || companyName.length > 40)) {
    companyName = undefined;
  }
  if (roleTitle && (roleTitle.length < 3 || roleTitle.length > 52)) {
    roleTitle = undefined;
  }

  return { companyName, roleTitle };
}
