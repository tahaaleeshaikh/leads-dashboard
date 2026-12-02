/** Shared types. They mirror the backend API responses. */

export type LeadStatus = 'new' | 'audited' | 'emailed' | 'opened' | 'replied' | 'meeting' | 'won' | 'lost';
export type AuditStatus = 'queued' | 'running' | 'done' | 'failed' | 'cancelled';
export type Severity = 'critical' | 'warning' | 'info';
export type IssueCategory =
  | 'availability'
  | 'performance'
  | 'mobile'
  | 'functionality'
  | 'seo'
  | 'accessibility'
  | 'security'
  | 'branding'
  | 'email_dns'
  | 'technology';

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  csrfToken?: string;
}

export interface Lead {
  id: string;
  searchId?: string;
  placeId?: string;
  businessName: string;
  domain: string;
  websiteUrl: string;
  email: string;
  emailSource: string;
  emailCandidates?: ContactCandidate[];
  phone: string;
  /** Other phone numbers found on the website */
  phones?: string[];
  whatsappUrl: string;
  socials?: Partial<Record<SocialPlatform, string>>;
  ownerName?: string;
  ownerTitle?: string;
  apps?: LeadApp[];
  contactsStatus?: ContactsStatus;
  /** What kind of website, decided when contacts are found ('' = not known yet) */
  siteType?: SiteType | '';
  siteTypeReasons?: string[];
  sitePages?: number;
  contactsCheckedAt?: string;
  address: string;
  country: string;
  city: string;
  niche: string;
  rating?: number;
  ratingCount?: number;
  status: LeadStatus;
  tags: string[];
  notes: string;
  dealValue: number;
  healthScore?: number;
  leadScore?: number;
  leadScoreReason: string;
  issueCount: number;
  siteDown: boolean;
  lastAuditId?: string;
  lastAuditAt?: string;
  lastActivityAt: string;
  createdAt: string;
}

export interface LeadFilterOptions {
  niches: string[];
  countries: string[];
  tags: string[];
}

export interface Candidate {
  placeId: string;
  businessName: string;
  websiteUrl: string;
  domain: string;
  phone: string;
  address: string;
  rating?: number;
  ratingCount?: number;
  leadId?: string;
  leadStatus?: LeadStatus;
}

export interface SearchFilters {
  mustHaveWebsite: boolean;
  minRating?: number;
  maxRating?: number;
  excludeContacted: boolean;
  excludeDuplicates: boolean;
}

export interface SearchInput {
  country: string;
  city: string;
  niche: string;
  /** 5 to 40, in steps of 5 (older searches may have 50) */
  count: number;
  filters: SearchFilters;
}

export interface Search extends SearchInput {
  id: string;
  results: Candidate[];
  resultsCount: number;
  /** Results dropped because their website was a game/casino/spam site or not about the business (new searches only) */
  rejectedWebsites?: number;
  costEstimate: number;
  cost: number;
  apiRequests: number;
  fromCache: boolean;
  createdAt: string;
}

export interface SearchEstimate {
  query: string;
  cached: boolean;
  maxRequests: number;
  estimatedCostUsd: number;
  costPerRequestUsd: number;
}

export interface SaveResultsResponse {
  saved: { id: string; businessName: string; created: boolean }[];
  skipped: { businessName: string; reason: string }[];
  auditsQueued: number;
  auditsSkipped: { leadId: string; reason: string }[];
}

export interface Check {
  checkId: string;
  category: IssueCategory;
  status: 'passed' | 'failed' | 'skipped';
  reason?: string;
}

export interface Audit {
  id: string;
  leadId: string;
  status: AuditStatus;
  step: string;
  progress: number;
  attempts: number;
  startedAt?: string;
  finishedAt?: string;
  siteDown: boolean;
  healthScore?: number | null;
  scores: Partial<Record<IssueCategory, number>>;
  checks: Check[];
  error?: string | null;
  ai?: { status: AiStatus; error?: string | null; summary?: string; priorities?: { issueId: string; reason: string }[]; generatedAt?: string };
  createdAt: string;
}

export interface QueueAudit extends Omit<Audit, 'checks' | 'scores'> {
  lead: { id: string; businessName: string; websiteUrl: string } | null;
}

export interface Issue {
  id: string;
  auditId: string;
  leadId: string;
  checkId: string;
  category: IssueCategory;
  severity: Severity;
  title: string;
  explanation: string;
  impact: string;
  evidence?: { url?: string; value?: unknown; screenshotId?: string };
  fixHint: string;
  hidden: boolean;
  editedText: string;
}

export interface Screenshot {
  id: string;
  type: 'desktop' | 'mobile';
  width?: number;
  height?: number;
  url: string;
}

export interface AuditDetail {
  audit: Audit;
  issues: Issue[];
  screenshots: Screenshot[];
  stats: { checksRun: number; checksPassed: number; checksFailed: number; checksSkipped: number };
}

export interface Activity {
  id: string;
  leadId: string;
  type: string;
  data: Record<string, unknown>;
  createdAt: string;
}

export interface KeyStatus {
  set: boolean;
  /** Last 4 characters only */
  masked: string | null;
  /** Variable in backend/.env that holds the key */
  envVar: string;
}

export interface Settings {
  agencyName: string;
  logoUrl: string;
  brandColor: string;
  signature: string;
  website: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  services: string;
  dailyLimit: number;
  autoApprove: boolean;
  monthlyBudget: number;
  monthSpendUsd: number;
  capabilities: { ai: boolean; email: boolean };
  keys: { ai: KeyStatus; places: KeyStatus; pagespeed: KeyStatus };
}

export type KeyName = 'ai' | 'places' | 'pagespeed';

export interface DayCount {
  date: string;
  count: number;
}

export interface DashboardOverview {
  kpis: {
    leadsFound: number;
    auditsCompleted: number;
    auditsFailed: number;
    auditsActive: number;
    siteDownLeads: number;
    avgHealthScore: number | null;
  };
  leadsPerDay: DayCount[];
  auditsPerDay: DayCount[];
  emailsPerDay: DayCount[];
  /** Every lead by its current status (not limited to the period) */
  pipeline: { status: LeadStatus; count: number }[];
  /** Audited leads by health score: poor 0-49, fair 50-79, good 80-100 */
  health: { poor: number; fair: number; good: number };
  categoryScores: { category: IssueCategory; avg: number; leads: number }[];
  siteTypes: { type: SiteType | ''; count: number }[];
  reach: { total: number; email: number; phone: number; whatsapp: number; socials: number; owner: number; apps: number };
  topNiches: { name: string; leads: number; avgHealth: number | null }[];
  topCities: { name: string; leads: number; avgHealth: number | null }[];
  outreach: { emailsSent: number; contacted: number; replied: number; won: number; wonValue: number };
  topIssues: { checkId: string; title: string; category: IssueCategory; severity: Severity; leads: number }[];
  needsAttention: { failedAudits: { id: string; leadId: string; businessName: string; error?: string; finishedAt?: string }[] };
}

export interface AuditEvent {
  auditId: string;
  leadId: string;
  status: AuditStatus;
  step: string;
  progress: number;
  healthScore?: number | null;
  error?: string;
}

export type AiStatus = 'none' | 'queued' | 'running' | 'done' | 'failed' | 'skipped';

export interface Report {
  id: string;
  leadId: string;
  auditId: string;
  fileName: string;
  sizeBytes: number;
  issueCount: number;
  healthScore?: number;
  note: string;
  createdAt: string;
  businessName?: string;
}

export type EmailStatus = 'draft' | 'approved' | 'sending' | 'sent' | 'failed';
export type Tone = 'friendly' | 'professional' | 'short';
export type Language = 'english' | 'urdu' | 'roman_urdu';

export interface Email {
  id: string;
  leadId: string;
  reportId?: string;
  to: string;
  subject: string;
  body: string;
  tone: Tone;
  language: Language;
  status: EmailStatus;
  sentAt?: string;
  error?: string;
  createdAt: string;
}

export interface SendCheck {
  ok: boolean;
  problems: string[];
  warnings: string[];
}

export interface ContactCandidate {
  email: string;
  source: string;
  kind: 'found' | 'verified' | 'guessed';
  /** owner = contains the owner's name, generic = info@/sales@..., other = anything else */
  role?: 'owner' | 'generic' | 'other';
}

export type SocialPlatform = 'facebook' | 'instagram' | 'linkedin' | 'x' | 'tiktok' | 'youtube';

export interface LeadApp {
  store: 'apple' | 'google';
  appId: string;
  url: string;
  /** linked = the website links to it; confirmed = developer is the business; possible = only the name matches */
  match?: 'linked' | 'confirmed' | 'possible';
  name: string;
  developer?: string;
  supportEmail?: string;
  reviewsRead?: number;
  complaints?: { topic: string; count: number; quote: string }[];
  designIssues?: { severity: Severity; text: string }[];
  feedbackSummary?: string;
  /** What the app offers, from its store description */
  features?: { name: string; note?: string }[];
  /** The store's "What's new" text for the latest version */
  whatsNew?: string;
  /** The owner confirmed this app found by name */
  confirmedByUser?: boolean;
  rating?: number;
  ratingCount?: number;
  lastUpdated?: string;
  /** First published in the store */
  releasedAt?: string;
  version?: string;
  available: boolean;
  problems: { severity: Severity; text: string }[];
  checkedAt?: string;
}

export type ContactsStatus = '' | 'running' | 'done' | 'failed';

export type SiteType = 'landing' | 'app_landing' | 'website' | 'webapp';

export interface ContactsResult {
  candidates: ContactCandidate[];
  applied: { email: string; kind: string } | null;
  pagesChecked: number;
  phones: string[];
  socials: Partial<Record<SocialPlatform, string>>;
  owner: { name: string; title: string } | null;
  apps: LeadApp[];
}
