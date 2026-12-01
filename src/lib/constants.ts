import type { AuditStatus, IssueCategory, LeadStatus, Severity, SiteType } from '@/types';

export const SITE_TYPES: { value: SiteType; label: string; hint: string }[] = [
  { value: 'landing', label: 'Landing page', hint: 'One page, or only a few pages' },
  { value: 'app_landing', label: 'App landing page', hint: 'A short page that sends visitors to its app' },
  { value: 'website', label: 'Full website', hint: 'Several pages (menu, about, branches...)' },
  { value: 'webapp', label: 'Web app', hint: 'Customers log in or order on the site itself' },
];

export const LEAD_STATUSES: { value: LeadStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'audited', label: 'Audited' },
  { value: 'emailed', label: 'Emailed' },
  { value: 'opened', label: 'Opened' },
  { value: 'replied', label: 'Replied' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
];

export const AUDIT_STATUS_LABEL: Record<AuditStatus, string> = {
  queued: 'Queued',
  running: 'Scanning',
  done: 'Done',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

export const SEVERITY_LABEL: Record<Severity, string> = { critical: 'Critical', warning: 'Warning', info: 'Info' };

export const CATEGORY_LABEL: Record<IssueCategory, string> = {
  availability: 'Availability',
  performance: 'Performance',
  mobile: 'Mobile',
  functionality: 'Functionality',
  seo: 'SEO',
  accessibility: 'Accessibility',
  security: 'Security',
  branding: 'Branding',
  email_dns: 'Email / DNS',
  technology: 'Technology',
};

export const NICHE_SUGGESTIONS = [
  'dentist', 'restaurant', 'real estate agent', 'lawyer', 'plumber', 'electrician', 'gym', 'beauty salon', 'hotel',
  'accountant', 'car repair', 'veterinarian', 'photographer', 'wedding planner', 'school', 'clinic', 'cafe', 'bakery',
];

/** ISO 3166-1 alpha-2 codes; names come from the browser (Intl.DisplayNames) so the list is always complete. */
const COUNTRY_CODES =
  'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW'.split(' ');

export function countryNames(): string[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames(['en'], { type: 'region' });
  } catch {
    names = null;
  }
  return COUNTRY_CODES.map((c) => names?.of(c) ?? c)
    .filter((n, i, all) => !!n && all.indexOf(n) === i)
    .sort((a, b) => a.localeCompare(b));
}

/** Suggestions only: any city can be typed. */
export const CITY_SUGGESTIONS: Record<string, string[]> = {
  Pakistan: ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala'],
  India: ['Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad'],
  'United States': ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Dallas', 'Miami', 'Seattle', 'Austin'],
  'United Kingdom': ['London', 'Manchester', 'Birmingham', 'Leeds', 'Glasgow', 'Liverpool', 'Bristol'],
  'United Arab Emirates': ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman'],
  'Saudi Arabia': ['Riyadh', 'Jeddah', 'Dammam', 'Mecca', 'Medina'],
  Canada: ['Toronto', 'Vancouver', 'Montreal', 'Calgary', 'Ottawa'],
  Australia: ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide'],
  Germany: ['Berlin', 'Munich', 'Hamburg', 'Frankfurt', 'Cologne'],
  Bangladesh: ['Dhaka', 'Chittagong', 'Sylhet', 'Khulna'],
  Turkey: ['Istanbul', 'Ankara', 'Izmir', 'Antalya'],
  Egypt: ['Cairo', 'Alexandria', 'Giza'],
  Nigeria: ['Lagos', 'Abuja', 'Kano', 'Port Harcourt'],
};

export const EU_UK_COUNTRIES = new Set([
  'Austria', 'Belgium', 'Bulgaria', 'Croatia', 'Cyprus', 'Czechia', 'Denmark', 'Estonia', 'Finland', 'France', 'Germany', 'Greece', 'Hungary',
  'Ireland', 'Italy', 'Latvia', 'Lithuania', 'Luxembourg', 'Malta', 'Netherlands', 'Poland', 'Portugal', 'Romania', 'Slovakia', 'Slovenia',
  'Spain', 'Sweden', 'United Kingdom',
]);
