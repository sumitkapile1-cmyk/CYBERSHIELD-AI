"""Hybrid AI + NLP + Rule-Based Scam Message Detector."""
from collections import Counter
from datetime import datetime, timezone
import math
import re
from typing import Dict, List, Tuple

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.pipeline import Pipeline
    HAS_SKLEARN = True
except ImportError:
    HAS_SKLEARN = False

from app.core.config import get_settings
from app.models.schemas import (
    AnalysisSource,
    RiskLevel,
    ScanReportResponse,
    ScamMessageRequest,
    SignalFinding,
)


# Curated training corpus (label 1 = scam/phishing, 0 = benign)
_TRAINING_SAMPLES: List[Tuple[str, int]] = [
    ("URGENT: Your bank account has been suspended. Click http://secure-bank-verify.xyz to update KYC immediately.", 1),
    ("Congratulations! You won $5,000 in our lucky draw. Claim now by paying a small processing fee.", 1),
    ("Hi, this is WhatsApp support. Your account will be deleted in 2 hours unless you send the 6-digit verification code.", 1),
    ("IRS Final Notice: Unpaid tax balance detected. Avoid arrest warrant by paying via gift cards today.", 1),
    ("Your Netflix payment failed. Update your credit card details immediately at bit.ly/3xVerify.", 1),
    ("Dear customer, your parcel is held at customs. Pay $2.99 clearance fee at http://track-parcel-fee.top.", 1),
    ("Earn $800 daily working from home! Just deposit $50 USDT to activate your VIP task account.", 1),
    ("Security Alert: Unauthorized login from Russia. Reply with your OTP PIN to block this transaction.", 1),
    ("Your Amazon Prime membership auto-renewed for $499. Call our support number immediately to cancel and get refund.", 1),
    ("Double your Bitcoin in 24 hours! Send 0.1 BTC to our verified institutional wallet for guaranteed return.", 1),
    ("Bank Alert: Your ATM card is blocked. Share your CVV and ATM PIN to reactivate within 30 minutes.", 1),
    ("Final warning: Your Microsoft 365 password expires today. Keep same password by signing in at login-ms365-check.ml.", 1),
    ("Hey mom, I dropped my phone and lost my wallet. Texting from a new number, can you wire $400 urgently?", 1),
    ("PayPal Notice: Unusual activity detected. Confirm your SSN and password to restore access.", 1),
    ("Exclusive pre-approved loan of $25,000 with zero credit check! Send bank routing and upfront insurance fee.", 1),
    ("FEDEX: Package delivery attempt failed due to incomplete address. Update details at http://192.168.10.4/fedex.", 1),
    ("Reminder: Your dentist appointment is scheduled for Thursday at 3:00 PM. Reply C to confirm.", 0),
    ("Hey, are we still meeting for lunch at 12:30 near the office?", 0),
    ("Your one-time verification code for Acme Portal is 482910. Never share this code with anyone, including support.", 0),
    ("Monthly statement ready: Log in directly through your official banking app to review October transactions.", 0),
    ("Team standup notes: Please review the pull request on GitHub before tomorrow morning's sprint review.", 0),
    ("Your package from BookStore has shipped. You can check status anytime inside your order history.", 0),
    ("Thanks for subscribing to our weekly engineering newsletter! You can manage preferences in account settings.", 0),
    ("Hi Alex, I sent over the updated quarterly budget spreadsheet on Slack. Let me know if you need edits.", 0),
    ("Flight UA412 update: Boarding begins at Gate B14 at 6:15 PM. Have a safe trip!", 0),
    ("Your electricity bill of $64.20 was paid via autopay on November 12. Thank you.", 0),
    ("Happy birthday! Hope you have a wonderful weekend celebrating with family.", 0),
    ("Library notice: Your reserved book is ready for pickup at the main branch desk until Friday.", 0),
    ("Security tip: Enable multi-factor authentication on your email account from official settings.", 0),
    ("Meeting rescheduled to 4 PM tomorrow. Calendar invite updated.", 0),
]

_URGENCY_PATTERNS = [
    r"\burgent\b",
    r"\bimmediately\b",
    r"\bwithin\s+\d+\s*(min|minute|minutes|hour|hours|hr|hrs)\b",
    r"\baccount\s+(suspended|blocked|locked|disabled|terminated|frozen|compromised)\b",
    r"\bfinal\s+(notice|warning)\b",
    r"\bact\s+now\b",
    r"\bexpires?\s+(today|soon|in\s+\d+)\b",
    r"\bavoid\s+(arrest|legal\s+action|suspension|penalty)\b",
]

_CREDENTIAL_HARVEST_PATTERNS = [
    r"\b(otp|one[- ]time\s+password|verification\s+code|pin|cvv|cvc|ssn|social\s+security)\b",
    r"\b(share|send|reply\s+with|enter|confirm)\s+(your\s+)?(otp|pin|password|cvv|card|code)\b",
    r"\bupdate\s+(your\s+)?(kyc|payment|card|billing|bank)\b",
    r"\bverify\s+(your\s+)?(account|identity|wallet|login)\b",
]

_FINANCIAL_LURE_PATTERNS = [
    r"\b(won|winner|lottery|prize|jackpot|sweepstakes|reward|inheritance)\b",
    r"\b(double\s+your|guaranteed\s+return|risk[- ]free\s+profit|crypto\s+giveaway)\b",
    r"\b(gift\s*card|google\s*play\s*card|itunes\s*card|wire\s+transfer|usdt|bitcoin|btc)\b",
    r"\b(processing\s+fee|clearance\s+fee|customs\s+fee|activation\s+fee|upfront\s+fee)\b",
    r"\bearn\s+\$?\d+\s*(daily|per\s+day|weekly)\b",
]

_URL_REGEX = re.compile(r"(https?://[^\s<>\"']+|www\.[^\s<>\"']+)", re.IGNORECASE)
_SHORTENER_DOMAINS = ("bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "rb.gy", "is.gd", "cutt.ly")
_SUSPICIOUS_TLDS = (".xyz", ".top", ".tk", ".ml", ".ga", ".cf", ".gq", ".click", ".work", ".zip")
_IP_URL_REGEX = re.compile(r"https?://\d{1,3}(?:\.\d{1,3}){3}", re.IGNORECASE)


class _PurePythonNaiveBayes:
    """Lightweight unigram+bigram Naive Bayes fallback when scikit-learn isn't bundled."""

    def __init__(self) -> None:
        self.class_counts: Counter = Counter()
        self.token_counts: Dict[int, Counter] = {0: Counter(), 1: Counter()}
        self.vocab: set = set()

    def _tokens(self, text: str) -> List[str]:
        words = re.findall(r"[a-z0-9]+", text.lower())
        bigrams = [f"{words[i]}_{words[i + 1]}" for i in range(len(words) - 1)]
        return words + bigrams

    def fit(self, texts: List[str], labels: List[int]) -> None:
        for text, label in zip(texts, labels):
            self.class_counts[label] += 1
            for tok in self._tokens(text):
                self.token_counts[label][tok] += 1
                self.vocab.add(tok)

    def predict_proba(self, texts: List[str]) -> List[List[float]]:
        v = max(len(self.vocab), 1)
        total_docs = sum(self.class_counts.values()) or 1
        totals = {c: sum(self.token_counts[c].values()) for c in (0, 1)}
        results = []
        for text in texts:
            toks = self._tokens(text)
            log_probs = {}
            for c in (0, 1):
                lp = math.log((self.class_counts[c] + 1) / (total_docs + 2))
                for tok in toks:
                    lp += math.log((self.token_counts[c][tok] + 1) / (totals[c] + v))
                log_probs[c] = lp
            m = max(log_probs[0], log_probs[1])
            p0 = math.exp(log_probs[0] - m)
            p1 = math.exp(log_probs[1] - m)
            s = p0 + p1
            results.append([p0 / s, p1 / s])
        return results


class ScamMessageAnalyzer:
    """Combines an NLP TF-IDF classifier with deterministic cybersecurity rule checks."""

    def __init__(self) -> None:
        texts = [t for t, _ in _TRAINING_SAMPLES]
        labels = [y for _, y in _TRAINING_SAMPLES]
        if HAS_SKLEARN:
            self.pipeline = Pipeline(
                [
                    (
                        "tfidf",
                        TfidfVectorizer(
                            lowercase=True,
                            ngram_range=(1, 2),
                            max_features=2500,
                            sublinear_tf=True,
                        ),
                    ),
                    ("clf", LogisticRegression(C=1.8, max_iter=500)),
                ]
            )
            self.pipeline.fit(texts, labels)
        else:
            self.pipeline = _PurePythonNaiveBayes()
            self.pipeline.fit(texts, labels)

    def _classify_risk_level(self, score: int) -> RiskLevel:
        if score >= 80:
            return "Critical"
        if score >= 55:
            return "High"
        if score >= 28:
            return "Medium"
        return "Low"

    def analyze(self, payload: ScamMessageRequest) -> ScanReportResponse:
        settings = get_settings()
        text = payload.message.strip()
        text_lower = text.lower()
        findings: List[SignalFinding] = []
        sources: List[AnalysisSource] = ["ml_nlp_classifier", "rule_based_indicators"]

        # 1. NLP Classifier Probability
        scam_prob = float(self.pipeline.predict_proba([text])[0][1])
        ml_points = round(scam_prob * 45)
        if scam_prob >= 0.65:
            findings.append(
                SignalFinding(
                    category="NLP Classification",
                    title="High similarity to known scam language patterns",
                    severity="High" if scam_prob >= 0.8 else "Medium",
                    source="ml_nlp_classifier",
                    detail=f"TF-IDF + Logistic Regression model estimated {scam_prob * 100:.1f}% scam-pattern similarity.",
                )
            )
        elif scam_prob >= 0.42:
            findings.append(
                SignalFinding(
                    category="NLP Classification",
                    title="Moderate linguistic similarity to suspicious messages",
                    severity="Medium",
                    source="ml_nlp_classifier",
                    detail=f"NLP classifier scored {scam_prob * 100:.1f}% similarity to scam phrasing.",
                )
            )

        # 2. Rule-Based Heuristic Indicators
        rule_points = 0

        urgency_hits = [p for p in _URGENCY_PATTERNS if re.search(p, text_lower)]
        if urgency_hits:
            rule_points += min(22, 10 + len(urgency_hits) * 6)
            findings.append(
                SignalFinding(
                    category="Social Engineering",
                    title="Artificial urgency or account threat language",
                    severity="High" if len(urgency_hits) > 1 else "Medium",
                    source="rule_based_indicators",
                    detail="Uses pressure tactics (urgent deadlines, suspension threats, or legal warnings) to rush decisions.",
                )
            )

        # Check protective phrasing vs harvesting
        has_do_not_share = bool(
            re.search(r"\b(never|do\s+not|don't)\s+share\b", text_lower)
        )
        cred_hits = [p for p in _CREDENTIAL_HARVEST_PATTERNS if re.search(p, text_lower)]
        if cred_hits and not has_do_not_share:
            rule_points += min(32, 16 + len(cred_hits) * 8)
            findings.append(
                SignalFinding(
                    category="Credential / OTP Harvesting",
                    title="Requests sensitive codes, KYC, or financial credentials",
                    severity="Critical" if len(cred_hits) > 1 else "High",
                    source="rule_based_indicators",
                    detail="Legitimate institutions never ask you to send OTPs, PINs, CVVs, or passwords via SMS/WhatsApp/email.",
                )
            )

        lure_hits = [p for p in _FINANCIAL_LURE_PATTERNS if re.search(p, text_lower)]
        if lure_hits:
            rule_points += min(28, 14 + len(lure_hits) * 7)
            findings.append(
                SignalFinding(
                    category="Financial Lure",
                    title="Unusual prize, upfront fee, gift card, or crypto lure",
                    severity="High",
                    source="rule_based_indicators",
                    detail="Contains common fraud hooks such as unexpected winnings, upfront fees, gift cards, or guaranteed crypto profits.",
                )
            )

        # 3. Embedded Links Inspection (never fetched!)
        urls = _URL_REGEX.findall(text)
        if urls:
            for u in urls[:5]:
                u_lower = u.lower()
                if _IP_URL_REGEX.search(u_lower):
                    rule_points += 24
                    findings.append(
                        SignalFinding(
                            category="Suspicious Link",
                            title="Raw IP address used inside embedded URL",
                            severity="Critical",
                            source="rule_based_indicators",
                            detail=f"Link '{u}' uses a numeric IP address instead of a legitimate domain name.",
                        )
                    )
                elif any(s in u_lower for s in _SHORTENER_DOMAINS):
                    rule_points += 14
                    findings.append(
                        SignalFinding(
                            category="Obfuscated Link",
                            title="Shortened URL hides true destination",
                            severity="Medium",
                            source="rule_based_indicators",
                            detail=f"Short link '{u}' masks the final website domain.",
                        )
                    )
                elif any(tld in u_lower for tld in _SUSPICIOUS_TLDS):
                    rule_points += 16
                    findings.append(
                        SignalFinding(
                            category="Suspicious Domain",
                            title="High-risk or commonly abused top-level domain",
                            severity="High",
                            source="rule_based_indicators",
                            detail=f"Embedded link '{u}' uses a TLD frequently abused in phishing campaigns.",
                        )
                    )
                elif u_lower.startswith("http://"):
                    rule_points += 8
                    findings.append(
                        SignalFinding(
                            category="Transport Security",
                            title="Unencrypted HTTP link in message",
                            severity="Medium",
                            source="rule_based_indicators",
                            detail=f"Link '{u}' uses unencrypted HTTP rather than HTTPS.",
                        )
                    )

        # 4. Sender mismatch check if sender_info provided
        if payload.sender_info:
            sender_l = payload.sender_info.lower()
            claimed_brands = ["paypal", "amazon", "apple", "microsoft", "netflix", "chase", "whatsapp", "google"]
            for brand in claimed_brands:
                if brand in text_lower and "@" in sender_l:
                    domain_part = sender_l.split("@")[-1]
                    if brand not in domain_part or any(
                        free in domain_part for free in ("gmail.com", "yahoo.com", "outlook.com", "hotmail.com")
                    ):
                        rule_points += 22
                        findings.append(
                            SignalFinding(
                                category="Sender Impersonation",
                                title=f"Sender address does not match claimed brand ({brand.title()})",
                                severity="High",
                                source="rule_based_indicators",
                                detail=f"Message references {brand.title()}, but sender '{payload.sender_info}' uses an unrelated or free webmail domain.",
                            )
                        )
                        break

        total_score = max(0, min(100, ml_points + rule_points))
        if has_do_not_share and rule_points == 0:
            total_score = min(total_score, 22)

        risk_level = self._classify_risk_level(total_score)
        is_suspicious = total_score >= 28

        if total_score >= 80:
            verdict = "Critical Scam / Phishing Indicators Detected"
        elif total_score >= 55:
            verdict = "High Probability of Scam or Phishing"
        elif total_score >= 28:
            verdict = "Suspicious Patterns Detected — Exercise Caution"
        else:
            verdict = "No Strong Scam Indicators Detected (Verify Sender Independently)"
            sources.append("inconclusive")

        if findings:
            explanation = (
                f"Analyzed {payload.channel.upper()} message using CYBERSHIELD's local TF-IDF NLP classifier "
                f"and deterministic fraud-pattern rules. Detected {len(findings)} risk signal(s) totaling a "
                f"risk score of {total_score}/100 ({risk_level})."
            )
        else:
            explanation = (
                f"Analyzed {payload.channel.upper()} message using NLP classification ({scam_prob * 100:.1f}% scam similarity) "
                f"and rule-based checks. No explicit fraud triggers matched, though novel social engineering can still exist."
            )

        recommendations = self._build_recommendations(risk_level, bool(urls), bool(cred_hits))
        target_preview = text[:90] + ("..." if len(text) > 90 else "")

        return ScanReportResponse(
            scan_type="scam_message",
            target_summary=f"[{payload.channel.upper()}] {target_preview}",
            risk_score=total_score,
            risk_level=risk_level,
            verdict_label=verdict,
            is_suspicious=is_suspicious,
            inconclusive_notice=(
                "No obvious rule or NLP scam triggers matched, which does NOT guarantee authenticity. Always verify unexpected requests through official channels."
                if not is_suspicious
                else None
            ),
            analysis_sources=list(dict.fromkeys(sources)),
            external_api_status={
                "ai_api": settings.active_ai_provider,
            },
            ml_confidence=round(scam_prob * 100, 1),
            findings=findings,
            explanation=explanation,
            recommendations=recommendations,
            disclaimer=(
                "Automated NLP and rule-based threat assessment. Cannot guarantee 100% detection against zero-day or highly personalized social engineering."
            ),
            created_at=datetime.now(timezone.utc),
        )

    def _build_recommendations(self, risk_level: RiskLevel, has_urls: bool, asks_creds: bool) -> List[str]:
        recs = []
        if risk_level in ("High", "Critical"):
            recs.append("Do NOT reply, click any links, download attachments, or call phone numbers listed in this message.")
            recs.append("Block the sender and report the message as spam/phishing inside your messaging or email app.")
        if asks_creds:
            recs.append("Never share OTPs, banking PINs, CVV codes, or passwords. Legitimate support never asks for them.")
        if has_urls:
            recs.append("If you need to check an account, open your browser and type the official website address manually—never use message links.")
        if risk_level in ("Low", "Medium"):
            recs.append("Verify unexpected requests by contacting the person or organization using a known, trusted phone number or official app.")
        recs.append("Enable hardware or app-based multi-factor authentication (MFA) on financial and email accounts.")
        return recs


scam_analyzer = ScamMessageAnalyzer()
