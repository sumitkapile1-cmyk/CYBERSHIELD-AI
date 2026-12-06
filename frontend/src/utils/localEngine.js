/**
 * Browser-Local Fallback Engine for CYBERSHIELD AI.
 * Activates automatically when deployed as a standalone frontend (e.g. Vercel without a remote backend/MongoDB),
 * enabling Account Creation, Sign In, All Scanners, Dashboard, History, AI Fallback, Awareness, and Quiz on PC & Mobile.
 */

const KEYS = {
  USERS: 'cs_local_users_v1',
  SESSION: 'cs_local_session_v1',
  SCANS: 'cs_local_scans_v1',
  QUIZ_ATTEMPTS: 'cs_local_quiz_attempts_v1',
  ARTICLES: 'cs_local_articles_v1',
};

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 24);
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 14)}`;
}

async function hashPasswordSalted(password, saltHex) {
  const salt =
    saltHex ||
    Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  const encoded = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  const hashHex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${salt}$${hashHex}`;
}

async function verifyPasswordSalted(password, storedHash) {
  const [salt] = (storedHash || '').split('$');
  if (!salt) return false;
  const candidate = await hashPasswordSalted(password, salt);
  return candidate === storedHash;
}

function makeErr(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function getCurrentLocalUser() {
  const session = readStore(KEYS.SESSION, null);
  if (!session?.userId) return null;
  const users = readStore(KEYS.USERS, []);
  return users.find((u) => u.id === session.userId) || null;
}

function sanitizeUser(u) {
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    role: u.role || 'user',
    is_active: u.is_active !== false,
    created_at: u.created_at,
    last_login_at: u.last_login_at,
  };
}

// ---------------------------------------------------------------------------
// Seed Articles & Quiz (matches backend seed_data.py)
// ---------------------------------------------------------------------------
const SEED_ARTICLES = [
  {
    id: 'art-1',
    slug: 'spot-phishing-emails-and-fake-login-pages',
    title: 'How to Spot Phishing Emails & Fake Login Pages',
    category: 'phishing',
    summary:
      'Learn the 5 unmistakable red flags attackers leave behind in credential-harvesting emails and spoofed login portals.',
    read_time_minutes: 4,
    key_takeaways: [
      'Inspect the actual registrable domain right before the first single slash.',
      'Treat artificial urgency ("account suspended in 2 hours") as a primary red flag.',
      'Use a password manager—it refuses to autofill on lookalike phishing domains.',
    ],
    content:
      'Phishing remains the #1 initial access vector for online fraud.\n\n1. Domain Deception: Attackers register lookalike domains (e.g. paypa1-verify.xyz or login.microsoft.com.session-check.top). Always check the domain immediately before the first slash.\n\n2. Manufactured Urgency: Scammers push panic deadlines to stop you from verifying.\n\n3. HTTPS Does Not Guarantee Legitimacy: Phishing sites routinely use free TLS certificates. Always verify the exact domain name.',
  },
  {
    id: 'art-2',
    slug: 'online-scams-and-social-engineering-tactics',
    title: 'Common Online Fraud & Social Engineering Scams',
    category: 'online_fraud',
    summary:
      'Recognize courier customs traps, fake tech support, job task scams, and crypto-doubling fraud before sending money.',
    read_time_minutes: 5,
    key_takeaways: [
      'Never pay upfront fees to claim lottery prizes, loans, or remote job payouts.',
      'Legitimate couriers and banks do not ask for gift cards or crypto transfers.',
      'Verify family emergency money requests through a direct call to their saved number.',
    ],
    content:
      'Online fraudsters exploit trust, curiosity, and fear.\n\n• Parcel Fee Scams: Fake customs SMS links ask for a small fee to steal card + CVV details.\n\n• VIP Task Scams: Promise high daily returns for simple clicks, then demand crypto deposits.\n\n• Fake Support: Never install remote screen-sharing apps for unknown callers.',
  },
  {
    id: 'art-3',
    slug: 'safe-browsing-and-link-hygiene',
    title: 'Safe Browsing Practices & Link Hygiene',
    category: 'safe_browsing',
    summary:
      'Protect your browser against malicious redirects, drive-by downloads, malicious extensions, and poisoned search ads.',
    read_time_minutes: 4,
    key_takeaways: [
      'Avoid sponsored search ads when navigating to banking or crypto portals.',
      'Keep browser extensions minimal and audit permissions quarterly.',
      'Inspect shortened links and open-redirect parameters before visiting.',
    ],
    content:
      '1. Beware Malvertising: Scammers buy search ads mimicking popular tools or banks. Scroll past Sponsored links or use bookmarks.\n\n2. Open Redirect Abuse: Watch out for URLs with ?redirect=https://other-site.top.\n\n3. Keep your browser updated and remove unused extensions.',
  },
  {
    id: 'art-4',
    slug: 'modern-password-and-mfa-protection',
    title: 'Password Protection & Multi-Factor Authentication',
    category: 'password_security',
    summary:
      'Why length beats complexity tricks, how credential stuffing works, and why app-based MFA stops automated takeovers.',
    read_time_minutes: 4,
    key_takeaways: [
      'Aim for 14+ characters or a 4-word random passphrase.',
      'Never reuse passwords across email, banking, and social apps.',
      'Prefer Authenticator apps or hardware passkeys over SMS OTPs.',
    ],
    content:
      'Most account takeovers happen via credential stuffing from unrelated leaks.\n\nUse a unique 14+ character passphrase per site stored in a password manager, and enable app-based MFA starting with your primary email.',
  },
  {
    id: 'art-5',
    slug: 'digital-payment-and-upi-safety-guide',
    title: 'Digital Payment, Banking & UPI Safety Essentials',
    category: 'digital_payments',
    summary:
      'Essential rules to prevent unauthorized transfers, QR code traps, SIM-swap attacks, and screen-sharing payment theft.',
    read_time_minutes: 4,
    key_takeaways: [
      'Entering a PIN or scanning a QR ALWAYS sends money—never receives it.',
      'Never install screen-sharing apps (AnyDesk, TeamViewer) for "customer support".',
      'Set daily transaction limits and enable instant transaction alerts.',
    ],
    content:
      '1. PIN Only Debits Money: No legitimate buyer or refund agent ever asks for your PIN or QR scan to receive money.\n\n2. Reject Screen Sharing: Scammers use remote-access tools to steal OTPs.\n\n3. Enable carrier SIM PIN and instant bank alerts.',
  },
];

const SEED_QUIZ = {
  id: 'cyber-basics-quiz',
  title: 'Phishing, Scam & Digital Safety Challenge',
  description:
    'Test your ability to spot fake domains, OTP traps, password myths, and digital payment scams.',
  questions: [
    {
      id: 'q1',
      prompt:
        "You receive an SMS: 'Your bank KYC expires in 2 hours. Update immediately at http://hdfc-kyc-update.xyz'. What is the safest action?",
      options: [
        "Click the link quickly so your account doesn't freeze",
        'Reply with your customer ID to ask if it is real',
        'Ignore the link, delete/report the SMS, and check inside your official banking app',
        'Forward the link to friends to see if it opens for them',
      ],
      correct_index: 2,
      explanation:
        "Artificial urgency + a disposable '.xyz' domain + HTTP are classic smishing indicators. Always verify inside your official app.",
    },
    {
      id: 'q2',
      prompt: 'A website shows a closed padlock (HTTPS) in the address bar. What does that guarantee?',
      options: [
        'The website is verified legitimate and cannot be phishing',
        'Your connection to that server is encrypted, though the site itself could still be malicious',
        'The site is endorsed by Google Safe Browsing',
        'Your password cannot be stolen even if the site is fake',
      ],
      correct_index: 1,
      explanation:
        'HTTPS only encrypts traffic between you and the server. Phishing websites routinely obtain free HTTPS certificates.',
    },
    {
      id: 'q3',
      prompt: 'Which URL actually belongs to paypal.com?',
      options: [
        'https://paypal.com.account-verify.top/login',
        'https://secure-paypal-login.com/auth',
        'https://www.paypal.com/signin',
        'https://paypa1.com/wallet',
      ],
      correct_index: 2,
      explanation:
        "Always inspect the domain right before the first single '/'. Only www.paypal.com belongs to paypal.com.",
    },
    {
      id: 'q4',
      prompt:
        "A buyer sends a QR code and says: 'Scan this and enter your PIN to receive your ₹5,000 payment.' What happens if you do?",
      options: [
        'You receive ₹5,000 instantly',
        'You authorize a debit sending money FROM your account TO the scammer',
        'It verifies your bank KYC safely',
        'Nothing happens unless you share your card CVV',
      ],
      correct_index: 1,
      explanation:
        'Entering a UPI/banking PIN only authorizes outgoing payments—never incoming receipts.',
    },
    {
      id: 'q5',
      prompt: 'Which password practice provides the strongest protection against credential stuffing?',
      options: [
        "Using 'P@ssword2026!' on every website",
        'Changing one number at the end of the same password each month',
        'Using a unique 14+ character passphrase per site stored in a password manager + MFA',
        'Using your birth date with a capital letter',
      ],
      correct_index: 2,
      explanation:
        'Unique long passphrases stop one breach from compromising other accounts, and MFA blocks attackers.',
    },
    {
      id: 'q6',
      prompt:
        'A caller claiming to be bank support asks you to install AnyDesk/TeamViewer and read an OTP. What should you do?',
      options: [
        'Hang up immediately—legitimate support never asks for OTPs or remote screen access',
        'Share only the first 3 digits of the OTP',
        'Install the app only for 5 minutes',
        'Give them your card expiry date instead',
      ],
      correct_index: 0,
      explanation:
        'Remote-access apps + OTP harvesting are a hallmark of banking fraud. Hang up and call the official bank number.',
    },
  ],
};

// ---------------------------------------------------------------------------
// Threat Analysis Helpers (client-side mirrors of backend heuristics)
// ---------------------------------------------------------------------------
const SUSPICIOUS_TLDS = new Set([
  'tk', 'ml', 'ga', 'cf', 'gq', 'xyz', 'top', 'click', 'work', 'zip', 'mov', 'icu', 'buzz',
]);
const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'rb.gy', 'is.gd', 'cutt.ly']);
const BRANDS = ['paypal.com', 'google.com', 'microsoft.com', 'apple.com', 'amazon.com', 'netflix.com', 'whatsapp.com', 'chase.com', 'instagram.com'];
const REDIRECT_KEYS = new Set(['redirect', 'redirect_uri', 'redirect_url', 'url', 'next', 'dest', 'continue', 'return', 'goto']);

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

function classifyRisk(score) {
  if (score >= 80) return 'Critical';
  if (score >= 55) return 'High';
  if (score >= 25) return 'Medium';
  return 'Low';
}

function parseSafeUrl(raw) {
  let u = (raw || '').trim();
  const lower = u.toLowerCase();
  if (['javascript:', 'data:', 'vbscript:', 'file:'].some((bad) => lower.startsWith(bad))) {
    throw makeErr('Unsupported or unsafe URI scheme. Only http:// or https:// URLs are supported.', 422);
  }
  if (!u.includes('://')) u = `https://${u}`;
  let parsed;
  try {
    parsed = new URL(u);
  } catch {
    throw makeErr('Invalid URL format.', 422);
  }
  const host = parsed.hostname.toLowerCase();
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  if (!host || (!host.includes('.') && !isIp)) {
    throw makeErr('Invalid domain name in URL.', 422);
  }
  return { normalizedUrl: u, parsed, host, isIp };
}

function saveScanIfSignedIn(report) {
  const user = getCurrentLocalUser();
  if (!user) return report;
  const scans = readStore(KEYS.SCANS, []);
  const id = makeId();
  const saved = { ...report, id, user_id: user.id, saved_to_history: true };
  scans.unshift(saved);
  writeStore(KEYS.SCANS, scans);
  return saved;
}

export const localEngine = {
  async register({ full_name, email, password }) {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      throw makeErr('Please enter a valid email address.', 422);
    }
    if ((password || '').length < 8) {
      throw makeErr('Password must be at least 8 characters long.', 422);
    }
    const users = readStore(KEYS.USERS, []);
    if (users.some((u) => u.email === cleanEmail)) {
      throw makeErr('An account with this email already exists.', 409);
    }
    const now = new Date().toISOString();
    const newUser = {
      id: makeId(),
      full_name: full_name.trim(),
      email: cleanEmail,
      password_hash: await hashPasswordSalted(password),
      role: 'user',
      is_active: true,
      created_at: now,
      last_login_at: now,
    };
    users.push(newUser);
    writeStore(KEYS.USERS, users);
    const token = `local_${makeId()}`;
    writeStore(KEYS.SESSION, { token, userId: newUser.id });
    return { access_token: token, token_type: 'bearer', user: sanitizeUser(newUser) };
  },

  async login({ email, password }) {
    const cleanEmail = email.trim().toLowerCase();
    const users = readStore(KEYS.USERS, []);
    const found = users.find((u) => u.email === cleanEmail);
    if (!found || !(await verifyPasswordSalted(password, found.password_hash))) {
      throw makeErr('Invalid email or password.', 401);
    }
    found.last_login_at = new Date().toISOString();
    writeStore(KEYS.USERS, users);
    const token = `local_${makeId()}`;
    writeStore(KEYS.SESSION, { token, userId: found.id });
    return { access_token: token, token_type: 'bearer', user: sanitizeUser(found) };
  },

  async logout() {
    localStorage.removeItem(KEYS.SESSION);
    return { message: 'Logged out successfully.' };
  },

  async getMe() {
    const user = getCurrentLocalUser();
    if (!user) throw makeErr('Authentication required.', 401);
    return sanitizeUser(user);
  },

  async updateProfile({ full_name }) {
    const users = readStore(KEYS.USERS, []);
    const session = readStore(KEYS.SESSION, null);
    const idx = users.findIndex((u) => u.id === session?.userId);
    if (idx === -1) throw makeErr('Authentication required.', 401);
    users[idx].full_name = full_name.trim();
    writeStore(KEYS.USERS, users);
    return sanitizeUser(users[idx]);
  },

  async changePassword({ current_password, new_password }) {
    const users = readStore(KEYS.USERS, []);
    const session = readStore(KEYS.SESSION, null);
    const idx = users.findIndex((u) => u.id === session?.userId);
    if (idx === -1) throw makeErr('Authentication required.', 401);
    const ok = await verifyPasswordSalted(current_password, users[idx].password_hash);
    if (!ok) throw makeErr('Current password is incorrect.', 400);
    users[idx].password_hash = await hashPasswordSalted(new_password);
    writeStore(KEYS.USERS, users);
    return { message: 'Password updated successfully.' };
  },

  async scanMessage({ channel = 'sms', sender_info, message }) {
    const text = (message || '').trim();
    const lower = text.toLowerCase();
    const findings = [];
    let score = 0;

    if (/\b(urgent|immediately|suspended|blocked|final notice|within \d+ (min|hour|hours)|act now)\b/i.test(lower)) {
      score += 24;
      findings.push({
        category: 'Social Engineering',
        title: 'Artificial urgency or account threat language',
        severity: 'High',
        source: 'rule_based_indicators',
        detail: 'Uses pressure tactics to rush you before verifying.',
      });
    }

    const hasDoNotShare = /\b(never|do not|don't) share\b/i.test(lower);
    if (!hasDoNotShare && /\b(otp|pin|cvv|kyc|password|verification code|update.*bank|verify.*account)\b/i.test(lower)) {
      score += 34;
      findings.push({
        category: 'Credential / OTP Harvesting',
        title: 'Requests sensitive codes, KYC, or financial credentials',
        severity: 'Critical',
        source: 'rule_based_indicators',
        detail: 'Legitimate institutions never ask for OTPs, PINs, or CVVs via messages.',
      });
    }

    if (/\b(won|lottery|prize|jackpot|gift card|usdt|bitcoin|btc|processing fee|customs fee|guaranteed return)\b/i.test(lower)) {
      score += 28;
      findings.push({
        category: 'Financial Lure',
        title: 'Prize, upfront fee, gift card, or crypto lure',
        severity: 'High',
        source: 'rule_based_indicators',
        detail: 'Contains common fraud hooks such as unexpected winnings or upfront fees.',
      });
    }

    const urlMatches = text.match(/https?:\/\/[^\s]+/gi) || [];
    for (const u of urlMatches.slice(0, 3)) {
      if (/https?:\/\/\d{1,3}(?:\.\d{1,3}){3}/.test(u)) {
        score += 24;
        findings.push({
          category: 'Suspicious Link',
          title: 'Raw IP address used inside embedded URL',
          severity: 'Critical',
          source: 'rule_based_indicators',
          detail: `Link '${u}' uses a numeric IP address instead of a legitimate domain.`,
        });
      } else if ([...SUSPICIOUS_TLDS].some((t) => u.toLowerCase().includes(`.${t}`))) {
        score += 18;
        findings.push({
          category: 'Suspicious Domain',
          title: 'High-abuse top-level domain in link',
          severity: 'High',
          source: 'rule_based_indicators',
          detail: `Embedded link '${u}' uses a TLD frequently abused in phishing.`,
        });
      }
    }

    if (sender_info && sender_info.includes('@')) {
      const domain = sender_info.split('@').pop().toLowerCase();
      if (['gmail.com', 'yahoo.com', 'outlook.com'].includes(domain) && /\b(bank|paypal|amazon|apple|irs)\b/i.test(lower)) {
        score += 20;
        findings.push({
          category: 'Sender Impersonation',
          title: 'Brand mentioned from free webmail address',
          severity: 'High',
          source: 'rule_based_indicators',
          detail: `Sender '${sender_info}' uses a free webmail domain while claiming an organization.`,
        });
      }
    }

    score = Math.min(100, Math.max(0, score));
    const risk_level = classifyRisk(score);
    const is_suspicious = score >= 28;

    return saveScanIfSignedIn({
      id: null,
      scan_type: 'scam_message',
      target_summary: `[${channel.toUpperCase()}] ${text.slice(0, 90)}${text.length > 90 ? '...' : ''}`,
      risk_score: score,
      risk_level,
      verdict_label: is_suspicious
        ? `${risk_level} Scam / Phishing Indicators Detected`
        : 'No Strong Scam Indicators Detected (Verify Sender Independently)',
      is_suspicious,
      inconclusive_notice: !is_suspicious
        ? 'Passing local rule checks does not guarantee authenticity. Always verify unexpected requests via official channels.'
        : null,
      analysis_sources: is_suspicious ? ['rule_based_indicators', 'hybrid_local_engine'] : ['rule_based_indicators', 'inconclusive'],
      external_api_status: { engine: 'browser_local_engine' },
      findings,
      explanation: `Evaluated ${channel.toUpperCase()} message locally in your browser. Detected ${findings.length} risk signal(s) totaling ${score}/100 (${risk_level}).`,
      recommendations: [
        'Do not click links or share OTPs, PINs, or card details.',
        'Verify requests by opening the official app or typing the known website manually.',
      ],
      disclaimer: 'Client-side rule assessment. Cannot guarantee 100% detection against novel social engineering.',
      saved_to_history: false,
      created_at: new Date().toISOString(),
    });
  },

  async scanUrl({ url }) {
    const { normalizedUrl, parsed, host, isIp } = parseSafeUrl(url);
    const findings = [];
    let score = 0;

    if (isIp) {
      score += 38;
      findings.push({
        category: 'Host Anomaly',
        title: 'Direct IP address instead of domain name',
        severity: 'High',
        source: 'rule_based_indicators',
        detail: `Host '${host}' is a raw IP address.`,
      });
    }
    if (parsed.username || normalizedUrl.includes('@')) {
      score += 40;
      findings.push({
        category: 'URL Obfuscation',
        title: "Contains '@' deception in URL authority",
        severity: 'Critical',
        source: 'rule_based_indicators',
        detail: "Text before '@' can disguise the real destination host.",
      });
    }
    if (host.includes('xn--')) {
      score += 32;
      findings.push({
        category: 'IDN Homograph Risk',
        title: "Punycode internationalized domain ('xn--')",
        severity: 'High',
        source: 'rule_based_indicators',
        detail: 'Punycode domains can visually imitate trusted brands.',
      });
    }

    const parts = host.split('.');
    const tld = parts[parts.length - 1];
    const regDomain = parts.length > 2 ? parts.slice(-2).join('.') : host;
    const regName = regDomain.split('.')[0];

    if (SUSPICIOUS_TLDS.has(tld)) {
      score += 20;
      findings.push({
        category: 'Domain Reputation Risk',
        title: `High-abuse top-level domain (.${tld})`,
        severity: 'Medium',
        source: 'rule_based_indicators',
        detail: `The '.${tld}' TLD is frequently abused in disposable phishing campaigns.`,
      });
    }
    if (SHORTENERS.has(regDomain)) {
      score += 22;
      findings.push({
        category: 'Obfuscated Destination',
        title: `URL shortener detected (${regDomain})`,
        severity: 'Medium',
        source: 'rule_based_indicators',
        detail: 'Shortened links mask the final destination domain.',
      });
    }

    for (const official of BRANDS) {
      const offName = official.split('.')[0];
      const norm = regName.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's');
      if (regDomain !== official && (regName === offName || norm === offName || (regName.length >= 5 && levenshtein(regName, offName) <= 2))) {
        score += 42;
        findings.push({
          category: 'Brand Impersonation',
          title: `Possible lookalike or typosquatting of ${official}`,
          severity: 'Critical',
          source: 'rule_based_indicators',
          detail: `Host '${host}' closely resembles '${official}'.`,
        });
        break;
      }
    }

    for (const [k, v] of parsed.searchParams.entries()) {
      if (REDIRECT_KEYS.has(k.toLowerCase()) && /^(https?:)?\/\//i.test(v)) {
        score += 24;
        findings.push({
          category: 'Redirect Indicator',
          title: `External redirect parameter '${k}' detected`,
          severity: 'High',
          source: 'rule_based_indicators',
          detail: 'Embeds an external destination inside a redirect query parameter.',
        });
        break;
      }
    }

    if (parsed.protocol === 'http:') {
      score += 14;
      findings.push({
        category: 'Transport Security',
        title: 'Unencrypted HTTP protocol',
        severity: 'Medium',
        source: 'rule_based_indicators',
        detail: 'Data sent over HTTP is not encrypted.',
      });
    }

    score = Math.min(100, Math.max(0, score));
    const risk_level = classifyRisk(score);
    const is_suspicious = score >= 25;

    return saveScanIfSignedIn({
      id: null,
      scan_type: 'url_scan',
      target_summary: normalizedUrl.slice(0, 180),
      risk_score: score,
      risk_level,
      verdict_label: is_suspicious
        ? `${risk_level} Risk — Suspicious URL Indicators Detected`
        : 'No Suspicious Indicators Found (Inconclusive — Not Verified Safe)',
      is_suspicious,
      inconclusive_notice: !is_suspicious
        ? 'Passing static URL checks does NOT verify that a website is safe. Never enter credentials on unfamiliar domains.'
        : null,
      analysis_sources: is_suspicious ? ['rule_based_indicators'] : ['rule_based_indicators', 'inconclusive'],
      external_api_status: { engine: 'browser_local_engine', google_safe_browsing: 'not_configured_in_static_mode' },
      findings,
      explanation: `Performed static URL inspection on '${host}' without visiting the page. Risk score: ${score}/100 (${risk_level}).`,
      recommendations: [
        'Never click unfamiliar links or enter passwords on unverified domains.',
        'Navigate directly to banks and services using saved bookmarks.',
      ],
      disclaimer: 'Static URL analysis never visits target sites. Absence of patterns never guarantees safety.',
      saved_to_history: false,
      created_at: new Date().toISOString(),
    });
  },

  async detectPhishing({ domain_or_url, claimed_brand, page_title, asks_for_credentials, asks_for_otp_or_payment, suspicious_form_action }) {
    const { parsed, host, isIp } = parseSafeUrl(domain_or_url);
    const parts = host.split('.');
    const regDomain = parts.length > 2 ? parts.slice(-2).join('.') : host;
    const findings = [];
    let score = 0;

    if (isIp) {
      score += 36;
      findings.push({
        category: 'Fake Login Infrastructure',
        title: 'Login hosted on raw IP address',
        severity: 'Critical',
        source: 'rule_based_indicators',
        detail: `Host '${host}' is an IP literal rather than an official domain.`,
      });
    }
    if (claimed_brand) {
      const cleanBrand = claimed_brand.trim().toLowerCase().replace(/\s+/g, '');
      if (cleanBrand && !regDomain.includes(cleanBrand)) {
        score += 38;
        findings.push({
          category: 'Brand Mismatch',
          title: `Domain '${regDomain}' does not match claimed brand '${claimed_brand}'`,
          severity: 'Critical',
          source: 'rule_based_indicators',
          detail: `Site claims to represent ${claimed_brand}, but root domain is '${regDomain}'.`,
        });
      }
    }
    if ((regDomain.match(/-/g) || []).length >= 2) {
      score += 18;
      findings.push({
        category: 'Domain Pattern',
        title: 'Multi-hyphenated domain name',
        severity: 'Medium',
        source: 'rule_based_indicators',
        detail: `Domain '${regDomain}' uses multiple hyphens common in phishing kits.`,
      });
    }
    if (SUSPICIOUS_TLDS.has(parts[parts.length - 1])) {
      score += 18;
      findings.push({
        category: 'High-Risk TLD',
        title: `Disposable top-level domain (.${parts[parts.length - 1]})`,
        severity: 'Medium',
        source: 'rule_based_indicators',
        detail: 'Commonly used for short-lived phishing portals.',
      });
    }
    if (parsed.protocol === 'http:' && (asks_for_credentials || asks_for_otp_or_payment)) {
      score += 30;
      findings.push({
        category: 'Insecure Credential Form',
        title: 'Requests sensitive inputs over unencrypted HTTP',
        severity: 'Critical',
        source: 'rule_based_indicators',
        detail: 'Credentials sent over HTTP can be intercepted in plaintext.',
      });
    }
    if (asks_for_otp_or_payment) {
      score += 24;
      findings.push({
        category: 'High-Risk Input Request',
        title: 'Requests OTP, banking PIN, or card details',
        severity: 'High',
        source: 'rule_based_indicators',
        detail: 'Phishing pages commonly request immediate OTP or payment verification.',
      });
    }
    if (page_title && /(verify|suspended|urgent login|security check|unlock)/i.test(page_title)) {
      score += 16;
      findings.push({
        category: 'Deceptive Page Title',
        title: 'Urgent or verification lure in page title',
        severity: 'Medium',
        source: 'rule_based_indicators',
        detail: 'Page title matches common phishing lure phrasing.',
      });
    }
    if (suspicious_form_action) {
      try {
        const act = new URL(suspicious_form_action.includes('://') ? suspicious_form_action : `https://${suspicious_form_action}`);
        if (!act.hostname.toLowerCase().endsWith(regDomain)) {
          score += 34;
          findings.push({
            category: 'External Form Exfiltration',
            title: 'Login form submits data to an external domain',
            severity: 'Critical',
            source: 'rule_based_indicators',
            detail: `Form action targets '${act.hostname}' instead of '${regDomain}'.`,
          });
        }
      } catch {
        // ignore invalid optional form action
      }
    }

    score = Math.min(100, Math.max(0, score));
    const risk_level = classifyRisk(score);
    const is_suspicious = score >= 25;

    return saveScanIfSignedIn({
      id: null,
      scan_type: 'phishing_check',
      target_summary: `${host}${claimed_brand ? ` (claimed: ${claimed_brand})` : ''}`,
      risk_score: score,
      risk_level,
      verdict_label: is_suspicious
        ? `${risk_level} Phishing Warning — Do Not Enter Credentials`
        : 'No Obvious Phishing Indicators Detected (Inconclusive)',
      is_suspicious,
      inconclusive_notice: !is_suspicious
        ? 'Static domain checks did not trigger known indicators, which does not guarantee authenticity.'
        : null,
      analysis_sources: is_suspicious ? ['rule_based_indicators'] : ['rule_based_indicators', 'inconclusive'],
      external_api_status: { engine: 'browser_local_engine', remote_fetch: 'disabled_for_safety' },
      findings,
      explanation: `Evaluated '${host}' and provided page indicators offline. Risk score: ${score}/100 (${risk_level}).`,
      recommendations: [
        'Do not enter passwords, OTPs, or payment details if any domain mismatch exists.',
        'Open a clean browser tab and use official bookmarks.',
      ],
      disclaimer: 'CYBERSHIELD AI never visits or submits credentials to suspected phishing pages.',
      saved_to_history: false,
      created_at: new Date().toISOString(),
    });
  },

  async checkPassword({ password }) {
    const pw = password || '';
    const lower = pw.toLowerCase();
    const weaknesses = [];
    const suggestions = [];
    let pool = 0;
    if (/[a-z]/.test(pw)) pool += 26;
    if (/[A-Z]/.test(pw)) pool += 26;
    if (/\d/.test(pw)) pool += 10;
    if (/[^A-Za-z0-9]/.test(pw)) pool += 32;

    const rawEntropy = pw.length * Math.log2(Math.max(pool, 1));
    let penalty = 0;

    if (pw.length < 8) {
      weaknesses.push('Too short: fewer than 8 characters can be cracked rapidly.');
      suggestions.push('Use at least 12–16 characters or a 4-word random passphrase.');
      penalty += 16;
    } else if (pw.length < 12) {
      weaknesses.push('Moderate length: 8–11 characters is below modern best practice.');
      suggestions.push('Increase length to 12+ characters.');
    }

    const common = new Set(['123456', 'password', 'password123', 'qwerty', 'admin', 'welcome', 'letmein', '12345678', '123456789']);
    if (common.has(lower)) {
      weaknesses.push('Exact match for a widely breached common password.');
      suggestions.push('Replace immediately; breached passwords are tried first in attacks.');
      penalty += 45;
    }
    if (/(.)\1{2,}/.test(pw)) {
      weaknesses.push('Contains repeated identical characters.');
      penalty += 10;
    }
    if (/(qwerty|12345|asdf)/i.test(lower)) {
      weaknesses.push('Contains predictable keyboard or number sequences.');
      penalty += 16;
    }

    const entropy = Math.max(4, Math.round((rawEntropy - penalty) * 10) / 10);
    let score = Math.min(100, Math.max(5, Math.round((entropy / 85) * 100)));
    if (common.has(lower) || pw.length < 6) score = Math.min(score, 20);

    let strength = 'Weak';
    if (score >= 82 && pw.length >= 12 && weaknesses.length === 0) strength = 'Very Strong';
    else if (score >= 62 && pw.length >= 10) strength = 'Strong';
    else if (score >= 36) strength = 'Medium';

    if (suggestions.length === 0) {
      suggestions.push('Store unique passwords in a reputable password manager and enable MFA.');
    }

    return {
      strength,
      score,
      entropy_bits: entropy,
      estimated_crack_time: entropy < 35 ? 'Seconds to minutes' : entropy < 55 ? 'Days to years' : 'Centuries+',
      weaknesses,
      suggestions,
      privacy_notice: 'Evaluated locally in memory. Your password was never stored or added to scan history.',
    };
  },

  async getHistory({ scan_type, risk_level } = {}) {
    const user = getCurrentLocalUser();
    if (!user) throw makeErr('Authentication required.', 401);
    let scans = readStore(KEYS.SCANS, []).filter((s) => s.user_id === user.id);
    if (scan_type) scans = scans.filter((s) => s.scan_type === scan_type);
    if (risk_level) scans = scans.filter((s) => s.risk_level === risk_level);
    return { items: scans, total: scans.length };
  },

  async deleteScan(id) {
    const user = getCurrentLocalUser();
    if (!user) throw makeErr('Authentication required.', 401);
    const scans = readStore(KEYS.SCANS, []);
    const next = scans.filter((s) => !(s.id === id && s.user_id === user.id));
    writeStore(KEYS.SCANS, next);
    return { message: 'Scan report deleted.' };
  },

  async getDashboardStats() {
    const user = getCurrentLocalUser();
    if (!user) throw makeErr('Authentication required.', 401);
    const scans = readStore(KEYS.SCANS, []).filter((s) => s.user_id === user.id);
    const suspicious_messages = scans.filter((s) => s.scan_type === 'scam_message' && s.is_suspicious).length;
    const suspicious_urls = scans.filter((s) => ['url_scan', 'phishing_check'].includes(s.scan_type) && s.is_suspicious).length;
    const high_risk_threats = scans.filter((s) => ['High', 'Critical'].includes(s.risk_level)).length;

    const riskCounts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    for (const s of scans) riskCounts[s.risk_level] = (riskCounts[s.risk_level] || 0) + 1;

    const days = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(Date.now() - offset * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const dayScans = scans.filter((s) => (s.created_at || '').slice(0, 10) === iso);
      days.push({
        date: label,
        total: dayScans.length,
        threats: dayScans.filter((s) => s.is_suspicious).length,
      });
    }

    return {
      total_scans: scans.length,
      suspicious_messages,
      suspicious_urls,
      high_risk_threats,
      risk_distribution: Object.entries(riskCounts).map(([name, value]) => ({ name, value })),
      activity_timeline: days,
      recent_scans: scans.slice(0, 6),
      recommendations: [
        scans.length === 0
          ? 'Run your first Scam Message or URL Scan to begin building threat analytics.'
          : `Analyzed ${scans.length} item(s). Keep verifying unfamiliar links before clicking.`,
        'Never share OTPs, banking PINs, or remote screen access with unknown callers.',
      ],
    };
  },

  async getPublicStats() {
    const scans = readStore(KEYS.SCANS, []);
    const users = readStore(KEYS.USERS, []);
    return {
      total_scans: scans.length,
      suspicious_detected: scans.filter((s) => s.is_suspicious).length,
      high_risk_threats: scans.filter((s) => ['High', 'Critical'].includes(s.risk_level)).length,
      articles_count: SEED_ARTICLES.length,
      registered_users: users.length,
    };
  },

  async getAssistantStatus() {
    return { provider: 'local_cybersecurity_engine', external_ai_connected: false, fallback_ready: true };
  },

  async chatAssistant({ message, scan_id }) {
    const user = getCurrentLocalUser();
    let refScan = null;
    if (scan_id && user) {
      refScan = readStore(KEYS.SCANS, []).find((s) => s.id === scan_id && s.user_id === user.id) || null;
    }
    const q = (message || '').toLowerCase();
    let reply = '';
    if (refScan) {
      reply = `**Scan Report Breakdown**\n• Target: ${refScan.target_summary}\n• Risk Score: ${refScan.risk_score}/100 (${refScan.risk_level})\n• Verdict: ${refScan.verdict_label}\n\nNext Step: Avoid interacting with unverified links or sharing OTPs.`;
    } else if (q.includes('phish') || q.includes('email')) {
      reply = 'Phishing impersonates trusted brands to steal logins or OTPs. Always check the domain name before the first "/" and avoid urgent links.';
    } else if (q.includes('upi') || q.includes('payment') || q.includes('scam')) {
      reply = 'Never enter your UPI PIN or scan a QR code to receive money—PINs only send money. Contact your bank immediately if details were shared.';
    } else if (q.includes('password')) {
      reply = 'Use unique 14+ character passphrases per site in a password manager and enable app-based MFA.';
    } else {
      reply = 'I am CYBERSHIELD AI (Local Engine). Ask me about phishing, URL safety, UPI scams, password security, or attach a scan report!';
    }
    return {
      reply,
      provider: 'local_cybersecurity_engine',
      is_fallback: true,
      referenced_scan_id: refScan?.id || null,
      suggested_actions: ['Open Scam Detector', 'Open URL Scanner'],
    };
  },

  async getArticles({ category, search } = {}) {
    let items = SEED_ARTICLES;
    if (category && category !== 'all') items = items.filter((a) => a.category === category);
    if (search) {
      const s = search.toLowerCase();
      items = items.filter((a) => a.title.toLowerCase().includes(s) || a.summary.toLowerCase().includes(s));
    }
    return { items, total: items.length };
  },

  async getQuizzes() {
    return {
      items: [
        {
          id: SEED_QUIZ.id,
          title: SEED_QUIZ.title,
          description: SEED_QUIZ.description,
          questions: SEED_QUIZ.questions.map(({ id, prompt, options }) => ({ id, prompt, options })),
        },
      ],
    };
  },

  async submitQuiz({ quiz_id, answers }) {
    if (quiz_id !== SEED_QUIZ.id) throw makeErr('Quiz not found.', 404);
    let score = 0;
    const results = SEED_QUIZ.questions.map((q) => {
      const selected = answers[q.id];
      const is_correct = selected === q.correct_index;
      if (is_correct) score += 1;
      return {
        question_id: q.id,
        prompt: q.prompt,
        selected_index: selected,
        correct_index: q.correct_index,
        is_correct,
        explanation: q.explanation,
      };
    });
    const score_percent = Math.round((score / SEED_QUIZ.questions.length) * 100);
    const attempt = {
      id: makeId(),
      quiz_id: SEED_QUIZ.id,
      quiz_title: SEED_QUIZ.title,
      score,
      total_questions: SEED_QUIZ.questions.length,
      score_percent,
      created_at: new Date().toISOString(),
    };
    const user = getCurrentLocalUser();
    if (user) {
      const all = readStore(KEYS.QUIZ_ATTEMPTS, []);
      all.unshift({ ...attempt, user_id: user.id });
      writeStore(KEYS.QUIZ_ATTEMPTS, all);
    }
    return {
      ...attempt,
      feedback:
        score_percent >= 80
          ? 'Cyber Defender! Strong awareness against scams and phishing.'
          : 'Review the explanations above to sharpen your fraud defense.',
      results,
      saved: Boolean(user),
    };
  },

  async getQuizAttempts() {
    const user = getCurrentLocalUser();
    if (!user) throw makeErr('Authentication required.', 401);
    const items = readStore(KEYS.QUIZ_ATTEMPTS, []).filter((a) => a.user_id === user.id);
    return { items };
  },
};
