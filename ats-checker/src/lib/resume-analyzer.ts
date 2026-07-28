import { SKILLS_DB, STOPWORDS } from "./skills-db";

// ---------- File text extraction (browser-only) ----------

export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".txt") || file.type === "text/plain") {
    return await file.text();
  }
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth/mammoth.browser");
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  }
  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    return await extractPdfText(file);
  }
  throw new Error(`Unsupported file type: ${file.name}. Please upload PDF, DOCX, or TXT.`);
}

async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  // Vite: bundle the worker
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;

  let full = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((it: unknown) => {
      const item = it as { str?: string };
      return item.str ?? "";
    });
    full += strings.join(" ") + "\n\n";
  }
  return full;
}

// ---------- Contact / section parsing ----------

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE = /(\+?\d[\d\s\-().]{7,}\d)/;
const LINKEDIN_RE = /(https?:\/\/)?(www\.)?linkedin\.com\/[^\s)]+/i;
const GITHUB_RE = /(https?:\/\/)?(www\.)?github\.com\/[^\s)]+/i;
const URL_RE = /https?:\/\/[^\s)]+/i;

export interface ResumeContact {
  email?: string;
  phone?: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
}

export function extractContact(text: string): ResumeContact {
  const email = text.match(EMAIL_RE)?.[0];
  const phone = text.match(PHONE_RE)?.[0]?.trim();
  const linkedin = text.match(LINKEDIN_RE)?.[0];
  const github = text.match(GITHUB_RE)?.[0];
  const urls = text.match(new RegExp(URL_RE, "gi")) ?? [];
  const portfolio = urls.find(
    (u) => !/linkedin\.com|github\.com/i.test(u),
  );
  return { email, phone, linkedin, github, portfolio };
}

const SECTION_LABELS: Record<string, RegExp> = {
  summary: /^(professional\s+summary|summary|profile|objective|about)\b/im,
  experience: /^(work\s+experience|experience|employment|professional\s+experience)\b/im,
  education: /^(education|academic)\b/im,
  skills: /^(skills|technical\s+skills|core\s+competencies)\b/im,
  projects: /^(projects|personal\s+projects|selected\s+projects)\b/im,
  certifications: /^(certifications?|licenses?)\b/im,
  achievements: /^(achievements?|awards?|honors?)\b/im,
};

export function detectSections(text: string): Record<string, boolean> {
  const found: Record<string, boolean> = {};
  for (const [key, re] of Object.entries(SECTION_LABELS)) {
    found[key] = re.test(text);
  }
  return found;
}

// ---------- Skill matching ----------

export interface SkillMatch {
  matched: string[];
  missing: string[];
  jdSkills: string[];
  resumeSkills: string[];
}

function findSkillsIn(text: string, skills: string[]): string[] {
  const lower = text.toLowerCase();
  const found = new Set<string>();
  for (const skill of skills) {
    const s = skill.toLowerCase();
    // word-ish boundary; support skills with symbols like C++, .NET, Node.js
    const escaped = s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|[^a-z0-9+#.])${escaped}([^a-z0-9+#.]|$)`, "i");
    if (re.test(lower)) found.add(skill);
  }
  return Array.from(found);
}

export function matchSkills(resumeText: string, jdText: string): SkillMatch {
  const resumeSkills = findSkillsIn(resumeText, SKILLS_DB);
  const jdSkills = findSkillsIn(jdText, SKILLS_DB);
  const resumeSet = new Set(resumeSkills.map((s) => s.toLowerCase()));
  const matched = jdSkills.filter((s) => resumeSet.has(s.toLowerCase()));
  const missing = jdSkills.filter((s) => !resumeSet.has(s.toLowerCase()));
  return { matched, missing, jdSkills, resumeSkills };
}

// ---------- Generic keyword overlap ----------

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#./\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

export function keywordOverlap(resumeText: string, jdText: string): number {
  const jd = new Set(tokenize(jdText));
  const rs = new Set(tokenize(resumeText));
  if (jd.size === 0) return 0;
  let hits = 0;
  for (const w of jd) if (rs.has(w)) hits++;
  return hits / jd.size;
}

// ---------- Formatting heuristics ----------

export interface FormattingReport {
  score: number; // 0-100
  issues: string[];
  passes: string[];
}

export function analyzeFormatting(text: string, sections: Record<string, boolean>): FormattingReport {
  const issues: string[] = [];
  const passes: string[] = [];

  const wordCount = text.trim().split(/\s+/).length;
  if (wordCount < 150) issues.push("Resume seems too short (fewer than 150 words) — ATS may reject sparse content.");
  else if (wordCount > 1500) issues.push("Resume is very long (over 1500 words). Aim for 1–2 pages.");
  else passes.push(`Resume length is appropriate (${wordCount} words).`);

  // Detect potential multi-column via lots of tabs/big whitespace runs
  const bigWhitespaceLines = (text.match(/[ \t]{6,}\S/g) ?? []).length;
  if (bigWhitespaceLines > 15) issues.push("Detected many wide whitespace gaps — likely a multi-column layout, which ATS often misreads.");
  else passes.push("No obvious multi-column layout detected.");

  // Standard sections
  const required = ["summary", "experience", "education", "skills"] as const;
  for (const key of required) {
    if (sections[key]) passes.push(`Contains "${key}" section.`);
    else issues.push(`Missing "${key}" section — add a clearly labeled heading.`);
  }

  // Contact info
  if (!EMAIL_RE.test(text)) issues.push("No email address found. Add it in plain text, not inside an image.");
  else passes.push("Email address found in plain text.");
  if (!PHONE_RE.test(text)) issues.push("No phone number detected.");
  else passes.push("Phone number found.");

  // Action verbs (loose)
  const actionVerbs = /\b(led|built|designed|developed|implemented|launched|reduced|increased|optimized|delivered|architected|created|managed|owned|drove|shipped)\b/gi;
  const verbCount = (text.match(actionVerbs) ?? []).length;
  if (verbCount < 5) issues.push("Few strong action verbs detected — start bullet points with impactful verbs.");
  else passes.push(`Uses strong action verbs (${verbCount} found).`);

  // Quantifiable results
  if (/\d+%|\$\d+|\d+\s*(users|customers|clients|requests|ms|seconds)/i.test(text)) {
    passes.push("Contains quantifiable metrics (numbers, %, $).");
  } else {
    issues.push("Add quantifiable results (percentages, revenue, users, latency) to strengthen impact.");
  }

  const total = issues.length + passes.length;
  const score = total === 0 ? 0 : Math.round((passes.length / total) * 100);
  return { score, issues, passes };
}

// ---------- Overall scoring ----------

export interface ScoreBreakdown {
  overall: number;
  keywordMatch: number;
  skillMatch: number;
  formatting: number;
  sectionCompleteness: number;
  contact: number;
}

export function computeScore(params: {
  keywordRatio: number;
  skillMatch: SkillMatch;
  formatting: FormattingReport;
  sections: Record<string, boolean>;
  contact: ResumeContact;
}): ScoreBreakdown {
  const { keywordRatio, skillMatch, formatting, sections, contact } = params;

  const skillPct = skillMatch.jdSkills.length === 0
    ? 60 // no JD skills detected — give a neutral middle score
    : Math.round((skillMatch.matched.length / skillMatch.jdSkills.length) * 100);
  const keywordPct = Math.round(keywordRatio * 100);
  const sectionKeys = ["summary", "experience", "education", "skills", "projects", "certifications"];
  const sectionPct = Math.round(
    (sectionKeys.filter((k) => sections[k]).length / sectionKeys.length) * 100,
  );
  const contactFields = [contact.email, contact.phone, contact.linkedin].filter(Boolean).length;
  const contactPct = Math.round((contactFields / 3) * 100);

  // Weights
  const overall = Math.round(
    skillPct * 0.35 +
      keywordPct * 0.25 +
      formatting.score * 0.15 +
      sectionPct * 0.15 +
      contactPct * 0.1,
  );

  return {
    overall: Math.max(0, Math.min(100, overall)),
    keywordMatch: keywordPct,
    skillMatch: skillPct,
    formatting: formatting.score,
    sectionCompleteness: sectionPct,
    contact: contactPct,
  };
}

// ---------- Full analysis ----------

export interface AnalysisResult {
  contact: ResumeContact;
  sections: Record<string, boolean>;
  skills: SkillMatch;
  formatting: FormattingReport;
  score: ScoreBreakdown;
  keywordRatio: number;
}

export function analyzeResume(resumeText: string, jdText: string): AnalysisResult {
  const contact = extractContact(resumeText);
  const sections = detectSections(resumeText);
  const skills = matchSkills(resumeText, jdText);
  const formatting = analyzeFormatting(resumeText, sections);
  const keywordRatio = keywordOverlap(resumeText, jdText);
  const score = computeScore({ keywordRatio, skillMatch: skills, formatting, sections, contact });
  return { contact, sections, skills, formatting, score, keywordRatio };
}
