"""Initial seed data for Educational Awareness Center, Interactive Quizzes, and optional Admin."""
from datetime import datetime, timezone
import logging
from typing import Any

from app.core.config import get_settings
from app.core.security import hash_password

logger = logging.getLogger("cybershield.seed")

DEFAULT_ARTICLES = [
    {
        "slug": "spot-phishing-emails-and-fake-login-pages",
        "title": "How to Spot Phishing Emails & Fake Login Pages",
        "category": "phishing",
        "summary": "Learn the 5 unmistakable red flags attackers leave behind in credential-harvesting emails and spoofed login portals.",
        "read_time_minutes": 4,
        "key_takeaways": [
            "Inspect the actual registrable domain right before the first single slash.",
            "Treat artificial urgency ('account suspended in 2 hours') as a primary red flag.",
            "Use a password manager—it refuses to autofill on lookalike phishing domains.",
        ],
        "content": (
            "Phishing remains the #1 initial access vector for both consumer fraud and enterprise breaches. "
            "Modern phishing kits replicate the exact logos, fonts, and CSS of major banks, cloud email providers, and streaming platforms.\n\n"
            "1. Domain Deception & Homographs: Attackers register lookalike domains (such as `paypa1-verify.xyz` or `login.microsoft.com.session-check.top`). Always read the two segments immediately preceding the first `/`.\n\n"
            "2. Manufactured Urgency: Scammers rely on panic—claiming unauthorized logins, tax penalties, or imminent account deletion—to stop you from verifying carefully.\n\n"
            "3. HTTPS Does Not Equal Trustworthy: Over 80% of phishing sites today use free TLS certificates so the browser shows a padlock. HTTPS encrypts the connection to *that* server; it does not verify who owns the server.\n\n"
            "4. Safe Verification Habit: Never follow a login link inside an SMS or email. Open a clean tab and use your saved bookmark or official mobile app."
        ),
    },
    {
        "slug": "online-scams-and-social-engineering-tactics",
        "title": "Common Online Fraud & Social Engineering Scams",
        "category": "online_fraud",
        "summary": "Recognize courier customs traps, fake tech support, job task scams, and crypto-doubling fraud before sending a cent.",
        "read_time_minutes": 5,
        "key_takeaways": [
            "Never pay upfront fees to claim lottery prizes, loans, or remote job payouts.",
            "Legitimate couriers and banks do not ask for gift cards or crypto transfers.",
            "Verify family emergency money requests through a direct voice call to their known number.",
        ],
        "content": (
            "Online fraudsters exploit human trust, curiosity, and fear rather than software vulnerabilities.\n\n"
            "• Parcel & Customs Fee Scams: An SMS claims your delivery is held at customs and asks for a $2.99 fee via a shortened link—actually harvesting your credit card and CVV.\n\n"
            "• VIP Task / Remote Job Scams: Fraudsters offer high daily payouts for liking posts or reviewing apps, then demand escalating crypto deposits to 'unlock' your earnings.\n\n"
            "• Fake Tech Support Popups: Full-screen browser warnings lock your screen with loud audio claiming your PC is infected and urging you to call a toll-free number. Press Esc/Ctrl+W and never grant remote desktop access.\n\n"
            "• Emergency Impersonation: Scammers clone voices or message from 'new numbers' pretending to be relatives in distress. Always call back on their previously saved number."
        ),
    },
    {
        "slug": "safe-browsing-and-link-hygiene",
        "title": "Safe Browsing Practices & Link Hygiene",
        "category": "safe_browsing",
        "summary": "Protect your browser against malicious redirects, drive-by downloads, malicious extensions, and poisoned search ads.",
        "read_time_minutes": 4,
        "key_takeaways": [
            "Avoid sponsored search ads when navigating to banking or crypto portals.",
            "Keep browser extensions minimal and audit permissions quarterly.",
            "Inspect shortened links and open-redirect parameters before visiting.",
        ],
        "content": (
            "Even cautious users encounter malicious links through sponsored search results, compromised social accounts, or QR codes.\n\n"
            "1. Beware Malvertising: Attackers buy search ads for popular software (like OBS, Notepad++, or banking logins) leading to malware droppers. Scroll past 'Sponsored' labels or use bookmarks.\n\n"
            "2. Open Redirect Abuse: Watch out for legitimate-looking URLs containing `?redirect=https://evil-site.xyz`. Always check the final destination.\n\n"
            "3. Browser Updates & Extension Hygiene: Apply browser updates promptly so zero-day sandbox escapes stay patched, and remove extensions you no longer actively need."
        ),
    },
    {
        "slug": "modern-password-and-mfa-protection",
        "title": "Password Protection & Multi-Factor Authentication",
        "category": "password_security",
        "summary": "Why length beats complexity tricks, how credential stuffing works, and why app-based MFA stops 99% of automated takeovers.",
        "read_time_minutes": 4,
        "key_takeaways": [
            "Length matters most: aim for 14+ characters or a 4-word random passphrase.",
            "Never reuse passwords—credential stuffing automates testing leaked passwords everywhere.",
            "Prefer Authenticator apps or hardware passkeys over SMS OTPs.",
        ],
        "content": (
            "Most account takeovers do not involve guessing a password live—they happen through credential stuffing using passwords leaked from unrelated websites.\n\n"
            "• Passphrases Over Predictable Substitutions: `P@ssw0rd1!` is trivial for modern cracking rulesets. A random 4-word passphrase like `cobalt-lantern-meadow-orbit` has dramatically higher entropy and is easier to remember.\n\n"
            "• Unique Passwords via a Password Manager: Use a dedicated password manager so every single login gets a random 16+ character credential.\n\n"
            "• Phishing-Resistant MFA: Enable passkeys or TOTP authenticator apps on your primary email first—your email is the master key to resetting every other account."
        ),
    },
    {
        "slug": "digital-payment-and-upi-safety-guide",
        "title": "Digital Payment, Banking & UPI Safety Essentials",
        "category": "digital_payments",
        "summary": "Essential rules to prevent unauthorized transfers, QR code traps, SIM-swap attacks, and screen-sharing payment theft.",
        "read_time_minutes": 4,
        "key_takeaways": [
            "Entering a PIN or approving a collect request ALWAYS sends money—never receives it.",
            "Never install screen-sharing apps (AnyDesk, TeamViewer) for 'customer support'.",
            "Set low daily transaction limits and enable instant SMS/push alerts.",
        ],
        "content": (
            "Instant digital payments make life convenient, but irreversible transfers are a prime target for scammers.\n\n"
            "1. PIN Only Debits Money: No legitimate buyer, refund agent, or prize giver ever needs you to scan a QR code or enter your UPI/banking PIN to *receive* funds.\n\n"
            "2. Reject Screen-Sharing Requests: Fraudsters posing as bank or courier staff ask victims to install remote screen-viewing apps so they can watch OTPs and banking sessions in real time.\n\n"
            "3. Lock SIM & Enable Transaction Alerts: Add a SIM PIN with your mobile carrier to reduce SIM-swap risk, and keep card international/online limits toggled off when unused."
        ),
    },
]

DEFAULT_QUIZZES = [
    {
        "id": "cyber-basics-quiz",
        "title": "Phishing, Scam & Digital Safety Challenge",
        "description": "Test your ability to spot fake domains, OTP traps, password myths, and digital payment scams.",
        "questions": [
            {
                "id": "q1",
                "prompt": "You receive an SMS: 'Your bank KYC expires in 2 hours. Update immediately at http://hdfc-kyc-update.xyz'. What is the safest action?",
                "options": [
                    "Click the link quickly so your account doesn't freeze",
                    "Reply with your customer ID to ask if it is real",
                    "Ignore the link, delete/report the SMS, and check inside your official banking app",
                    "Forward the link to friends to see if it opens for them",
                ],
                "correct_index": 2,
                "explanation": "Artificial urgency + a disposable '.xyz' domain + HTTP are classic smishing indicators. Always verify directly inside your official app.",
            },
            {
                "id": "q2",
                "prompt": "A website shows a green/closed padlock (HTTPS) in the address bar. What does that guarantee?",
                "options": [
                    "The website is verified legitimate and cannot be phishing",
                    "Your connection to that server is encrypted, though the site itself could still be malicious",
                    "The site is endorsed by Google Safe Browsing",
                    "Your password cannot be stolen even if the site is fake",
                ],
                "correct_index": 1,
                "explanation": "HTTPS only encrypts data in transit between you and the server. Phishing websites routinely obtain free HTTPS certificates.",
            },
            {
                "id": "q3",
                "prompt": "Which URL actually belongs to paypal.com?",
                "options": [
                    "https://paypal.com.account-verify.top/login",
                    "https://secure-paypal-login.com/auth",
                    "https://www.paypal.com/signin",
                    "https://paypa1.com/wallet",
                ],
                "correct_index": 2,
                "explanation": "Always inspect the registrable domain right before the first single '/'. Option 1 belongs to 'account-verify.top', Option 2 to 'secure-paypal-login.com', and Option 4 uses a '1' homoglyph.",
            },
            {
                "id": "q4",
                "prompt": "A buyer on an online marketplace sends a QR code and says: 'Scan this and enter your PIN to receive your ₹5,000 payment.' What happens if you do?",
                "options": [
                    "You receive ₹5,000 instantly",
                    "You authorize a debit sending money FROM your account TO the scammer",
                    "It verifies your bank KYC safely",
                    "Nothing happens unless you share your card CVV",
                ],
                "correct_index": 1,
                "explanation": "In UPI and digital wallets, scanning a payment QR or entering your PIN only authorizes outgoing payments—never incoming receipts.",
            },
            {
                "id": "q5",
                "prompt": "Which password practice provides the strongest protection against credential-stuffing breaches?",
                "options": [
                    "Using 'P@ssword2026!' on every website so you never forget it",
                    "Changing one number at the end of the same password each month",
                    "Using a unique 14+ character passphrase per site stored in a password manager + MFA",
                    "Using your birth date with a capital letter",
                ],
                "correct_index": 2,
                "explanation": "Unique long passphrases prevent a single site breach from compromising other accounts, and MFA blocks attackers even if a password leaks.",
            },
            {
                "id": "q6",
                "prompt": "A caller claiming to be bank support asks you to install AnyDesk/TeamViewer and read out a 6-digit OTP to 'cancel a fraudulent charge'. What should you do?",
                "options": [
                    "Hang up immediately—legitimate support never asks for OTPs or remote screen access",
                    "Share only the first 3 digits of the OTP",
                    "Install the app only for 5 minutes",
                    "Give them your card expiry date instead",
                ],
                "correct_index": 0,
                "explanation": "Remote-access apps + OTP harvesting are a hallmark of banking fraud. Hang up and call the official number printed on the back of your card.",
            },
        ],
    }
]


async def seed_initial_data(db: Any) -> None:
    now = datetime.now(timezone.utc)
    # Seed articles idempotently
    for art in DEFAULT_ARTICLES:
        existing = await db.articles.find_one({"slug": art["slug"]})
        if not existing:
            doc = {**art, "created_at": now, "updated_at": now}
            await db.articles.insert_one(doc)

    # Seed quizzes idempotently
    for quiz in DEFAULT_QUIZZES:
        existing_q = await db.quizzes.find_one({"id": quiz["id"]})
        if not existing_q:
            await db.quizzes.insert_one({**quiz, "created_at": now})

    # Seed optional admin account from environment variables (never hardcoded!)
    settings = get_settings()
    if settings.SEED_ADMIN_EMAIL.strip() and settings.SEED_ADMIN_PASSWORD.strip():
        email = settings.SEED_ADMIN_EMAIL.strip().lower()
        existing_admin = await db.users.find_one({"email": email})
        if not existing_admin:
            await db.users.insert_one(
                {
                    "full_name": "CyberShield Admin",
                    "email": email,
                    "password_hash": hash_password(settings.SEED_ADMIN_PASSWORD.strip()),
                    "role": "admin",
                    "is_active": True,
                    "created_at": now,
                    "last_login_at": None,
                }
            )
            logger.info("Seeded configured admin account '%s'", email)
