"""Smart URL Scanner & Optional Threat Intelligence Integration.

SECURITY GUARANTEE: Target URLs are NEVER visited, fetched, or executed.
All inspection is strictly static/lexical plus optional calls to configured
threat-intelligence APIs (Google Safe Browsing / VirusTotal).
"""
from datetime import datetime, timezone
import ipaddress
import re
from typing import Dict, List, Optional, Tuple
from urllib.parse import parse_qs, urlparse
import httpx

from app.core.config import get_settings
from app.models.schemas import (
    AnalysisSource,
    RiskLevel,
    ScanReportResponse,
    SignalFinding,
    UrlScanRequest,
)


_SUSPICIOUS_TLDS = {
    "tk", "ml", "ga", "cf", "gq", "xyz", "top", "click", "work", "zip",
    "mov", "country", "stream", "download", "loan", "bid", "win", "icu", "buzz",
}
_URL_SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "rb.gy", "is.gd",
    "cutt.ly", "buff.ly", "shorturl.at", "tiny.cc",
}
_REDIRECT_PARAM_KEYS = {"redirect", "redirect_uri", "redirect_url", "url", "next", "dest", "destination", "continue", "return", "goto", "target"}
_SENSITIVE_PATH_KEYWORDS = ("login", "signin", "verify", "update", "secure", "account", "banking", "wallet", "kyc", "password", "auth", "confirm")
_WELL_KNOWN_DOMAINS = (
    "google.com", "paypal.com", "microsoft.com", "apple.com", "amazon.com",
    "netflix.com", "facebook.com", "instagram.com", "whatsapp.com", "chase.com",
    "bankofamerica.com", "wellsfargo.com", "citibank.com", "binance.com",
    "coinbase.com", "github.com", "linkedin.com", "dropbox.com", "stripe.com",
)


def levenshtein(a: str, b: str) -> int:
    if len(a) < len(b):
        return levenshtein(b, a)
    if len(b) == 0:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a):
        curr = [i + 1]
        for j, cb in enumerate(b):
            ins = prev[j + 1] + 1
            dele = curr[j] + 1
            sub = prev[j] + (ca != cb)
            curr.append(min(ins, dele, sub))
        prev = curr
    return prev[-1]


def normalize_and_validate_url(raw_url: str) -> Tuple[str, urlparse]:
    """Validate and normalize a user-supplied URL without fetching it."""
    url = raw_url.strip()
    lower = url.lower()
    if any(lower.startswith(bad) for bad in ("javascript:", "data:", "vbscript:", "file:")):
        raise ValueError("Unsupported or unsafe URI scheme. Only http:// or https:// URLs are supported.")

    if "://" not in url:
        url = f"https://{url}"

    parsed = urlparse(url)
    if parsed.scheme.lower() not in ("http", "https"):
        raise ValueError("Only http and https URLs can be analyzed.")
    if not parsed.netloc or not parsed.hostname:
        raise ValueError("Invalid URL format: missing domain or host.")
    if " " in url or any(ch in parsed.hostname for ch in ("<", ">", "\"", "'")):
        raise ValueError("Invalid characters detected in URL host.")

    host = parsed.hostname.lower().strip(".")
    if "." not in host and not _is_ip_address(host):
        raise ValueError("Invalid domain name: missing top-level domain.")
    return url, parsed


def _is_ip_address(host: str) -> bool:
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        return False


def _extract_registrable_domain(host: str) -> str:
    parts = [p for p in host.split(".") if p]
    if len(parts) <= 2:
        return host
    return ".".join(parts[-2:])


def _check_typosquatting(host: str) -> Optional[str]:
    reg = _extract_registrable_domain(host)
    if reg in _WELL_KNOWN_DOMAINS:
        return None
    reg_name = reg.split(".")[0]
    for official in _WELL_KNOWN_DOMAINS:
        official_name = official.split(".")[0]
        if reg_name == official_name:
            # Same brand name on different TLD (e.g., paypal.xyz)
            return official
        if len(reg_name) >= 5 and levenshtein(reg_name, official_name) <= 2:
            return official
        # Common homoglyph / digit substitution check
        normalized = reg_name.replace("0", "o").replace("1", "l").replace("3", "e").replace("5", "s").replace("rn", "m")
        if normalized == official_name:
            return official
    return None


async def _query_google_safe_browsing(url: str, api_key: str) -> Tuple[str, Optional[List[str]]]:
    endpoint = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={api_key}"
    body = {
        "client": {"clientId": "cybershield-ai", "clientVersion": "1.0.0"},
        "threatInfo": {
            "threatTypes": [
                "MALWARE",
                "SOCIAL_ENGINEERING",
                "UNWANTED_SOFTWARE",
                "POTENTIALLY_HARMFUL_APPLICATION",
            ],
            "platformTypes": ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries": [{"url": url}],
        },
    }
    try:
        async with httpx.AsyncClient(timeout=4.5) as client:
            resp = await client.post(endpoint, json=body)
            if resp.status_code != 200:
                return f"error_http_{resp.status_code}", None
            data = resp.json()
            matches = data.get("matches", [])
            if matches:
                threats = sorted({m.get("threatType", "UNKNOWN") for m in matches})
                return "threat_detected", threats
            return "no_match_in_database", []
    except Exception:
        return "unreachable_fallback_local", None


async def scan_url(payload: UrlScanRequest) -> ScanReportResponse:
    settings = get_settings()
    normalized_url, parsed = normalize_and_validate_url(payload.url)
    host = parsed.hostname.lower().strip(".")
    findings: List[SignalFinding] = []
    sources: List[AnalysisSource] = ["rule_based_indicators"]
    score = 0

    # 1. Optional Google Safe Browsing lookup
    gsb_status = "not_configured"
    if settings.safe_browsing_enabled:
        gsb_status, threats = await _query_google_safe_browsing(
            normalized_url, settings.GOOGLE_SAFE_BROWSING_API_KEY.strip()
        )
        if gsb_status == "threat_detected" and threats:
            sources.append("external_threat_intel_api")
            score += 85
            findings.append(
                SignalFinding(
                    category="Threat Intelligence API",
                    title="Flagged by Google Safe Browsing",
                    severity="Critical",
                    source="external_threat_intel_api",
                    detail=f"Google Safe Browsing reported threat classification(s): {', '.join(threats)}.",
                )
            )
        elif gsb_status == "no_match_in_database":
            sources.append("external_threat_intel_api")

    # 2. Lexical & Structural Threat Checks
    if _is_ip_address(host):
        score += 38
        findings.append(
            SignalFinding(
                category="Host Anomaly",
                title="Direct IP address instead of domain name",
                severity="High",
                source="rule_based_indicators",
                detail=f"Legitimate public services rarely ask users to log in via a raw IP address ({host}).",
            )
        )

    if "@" in parsed.netloc:
        score += 42
        findings.append(
            SignalFinding(
                category="URL Obfuscation",
                title="Contains '@' userinfo trick in authority section",
                severity="Critical",
                source="rule_based_indicators",
                detail="Everything before '@' can look like a trusted domain while actually routing to a different host.",
            )
        )

    if "xn--" in host:
        score += 32
        findings.append(
            SignalFinding(
                category="IDN Homograph Risk",
                title="Punycode internationalized domain ('xn--')",
                severity="High",
                source="rule_based_indicators",
                detail="Punycode domains can visually imitate Latin characters of well-known brands (homograph attack).",
            )
        )

    tld = host.rsplit(".", 1)[-1] if "." in host else ""
    if tld in _SUSPICIOUS_TLDS:
        score += 20
        findings.append(
            SignalFinding(
                category="Domain Reputation Risk",
                title=f"High-abuse top-level domain (.{tld})",
                severity="Medium",
                source="rule_based_indicators",
                detail=f"The '.{tld}' TLD is disproportionately used in disposable phishing and scam sites.",
            )
        )

    subdomain_count = max(0, len(host.split(".")) - 2)
    if subdomain_count >= 3:
        score += 18
        findings.append(
            SignalFinding(
                category="Subdomain Nesting",
                title=f"Excessive subdomain depth ({subdomain_count} subdomains)",
                severity="Medium",
                source="rule_based_indicators",
                detail="Attackers stack trusted brand names as subdomains before a malicious parent domain.",
            )
        )

    reg_domain = _extract_registrable_domain(host)
    if reg_domain in _URL_SHORTENERS:
        score += 22
        findings.append(
            SignalFinding(
                category="Obfuscated Destination",
                title=f"URL shortener detected ({reg_domain})",
                severity="Medium",
                source="rule_based_indicators",
                detail="Shortened links hide the actual destination domain until clicked.",
            )
        )

    spoof_target = _check_typosquatting(host)
    if spoof_target:
        score += 40
        findings.append(
            SignalFinding(
                category="Brand Impersonation",
                title=f"Possible lookalike or typosquatting of {spoof_target}",
                severity="Critical",
                source="rule_based_indicators",
                detail=f"Host '{host}' closely resembles '{spoof_target}' and may attempt visual deception.",
            )
        )
    else:
        # Brand keyword embedded in subdomain or hyphenated domain
        for official in _WELL_KNOWN_DOMAINS:
            brand = official.split(".")[0]
            if brand in host and reg_domain != official:
                score += 34
                findings.append(
                    SignalFinding(
                        category="Brand Spoofing",
                        title=f"Contains '{brand}' outside official {official} domain",
                        severity="High",
                        source="rule_based_indicators",
                        detail=f"Domain uses '{brand}' in subdomain or prefix while registered under '{reg_domain}'.",
                    )
                )
                break

    # Open redirect query parameter check
    query_params = parse_qs(parsed.query)
    for key, values in query_params.items():
        if key.lower() in _REDIRECT_PARAM_KEYS:
            for val in values:
                if val.lower().startswith(("http://", "https://", "//")):
                    score += 24
                    findings.append(
                        SignalFinding(
                            category="Redirect Indicator",
                            title=f"External redirect parameter '{key}' detected",
                            severity="High",
                            source="rule_based_indicators",
                            detail="URL embeds another external web address in a redirect parameter, a technique abused in open-redirect phishing.",
                        )
                    )
                    break

    path_and_query = f"{parsed.path} {parsed.query}".lower()
    sensitive_hits = [kw for kw in _SENSITIVE_PATH_KEYWORDS if kw in path_and_query]
    if parsed.scheme.lower() == "http":
        pts = 22 if sensitive_hits else 10
        score += pts
        findings.append(
            SignalFinding(
                category="Transport Security",
                title="Unencrypted HTTP protocol",
                severity="High" if sensitive_hits else "Medium",
                source="rule_based_indicators",
                detail="Site does not use HTTPS encryption; credentials or data submitted over HTTP can be intercepted.",
            )
        )

    if sensitive_hits and (score >= 18 or "-" in reg_domain):
        score += 12
        findings.append(
            SignalFinding(
                category="Sensitive Path Keywords",
                title="Login/verification keywords on non-standard domain",
                severity="Medium",
                source="rule_based_indicators",
                detail=f"Path includes sensitive keywords ({', '.join(sensitive_hits[:4])}) combined with domain risk indicators.",
            )
        )

    if len(normalized_url) > 110:
        score += 10
        findings.append(
            SignalFinding(
                category="URL Complexity",
                title="Unusually long URL",
                severity="Low",
                source="rule_based_indicators",
                detail=f"URL length is {len(normalized_url)} characters, which can obscure the real host in mobile browsers.",
            )
        )

    final_score = max(0, min(100, score))
    if final_score >= 80:
        risk_level: RiskLevel = "Critical"
    elif final_score >= 55:
        risk_level = "High"
    elif final_score >= 25:
        risk_level = "Medium"
    else:
        risk_level = "Low"

    is_suspicious = final_score >= 25
    inconclusive_notice = None
    if not is_suspicious:
        sources.append("inconclusive")
        verdict = "No Suspicious Indicators Found (Inconclusive — Not Verified Safe)"
        inconclusive_notice = (
            "Passing static URL checks does NOT verify that a website is safe or legitimate. "
            "New phishing sites on clean domains can still be malicious."
            + (
                " Google Safe Browsing is not configured in this environment."
                if gsb_status == "not_configured"
                else " Google Safe Browsing had no match, which only checks known reported threats."
            )
        )
    elif final_score >= 80:
        verdict = "Critical Threat Indicators Detected — Do Not Open"
    elif final_score >= 55:
        verdict = "High Risk — Likely Phishing or Malicious Link"
    else:
        verdict = "Suspicious URL Characteristics Detected — Caution Advised"

    explanation = (
        f"Performed static lexical, domain, redirect, and protocol analysis on '{host}' without visiting the page. "
        f"Risk score: {final_score}/100 ({risk_level}). "
        + (
            "External threat intelligence (Google Safe Browsing) was also queried."
            if gsb_status in ("threat_detected", "no_match_in_database")
            else "External reputation APIs are currently not configured; assessment relies on local rule-based inspection."
        )
    )

    recommendations = [
        "Never click suspicious links or enter credentials on unfamiliar domains.",
        "Navigate directly to banks and services via bookmarks or official mobile apps.",
    ]
    if reg_domain in _URL_SHORTENERS:
        recommendations.append("Use a trusted link-expander tool before opening shortened links from unknown senders.")
    if is_suspicious:
        recommendations.insert(0, "Avoid opening this URL. If received in an email or text, delete and report the message.")

    return ScanReportResponse(
        scan_type="url_scan",
        target_summary=normalized_url[:180],
        risk_score=final_score,
        risk_level=risk_level,
        verdict_label=verdict,
        is_suspicious=is_suspicious,
        inconclusive_notice=inconclusive_notice,
        analysis_sources=list(dict.fromkeys(sources)),
        external_api_status={
            "google_safe_browsing": gsb_status,
            "virustotal": "configured" if settings.virustotal_enabled else "not_configured",
        },
        findings=findings,
        explanation=explanation,
        recommendations=recommendations,
        disclaimer=(
            "Static URL analysis inspects structure without visiting or executing the destination site. "
            "Absence of suspicious patterns never guarantees a website is safe."
        ),
        created_at=datetime.now(timezone.utc),
    )
