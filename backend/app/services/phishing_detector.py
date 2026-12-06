"""Phishing Website & Fake Login Page Indicator Detector.

SECURITY GUARANTEE: Never visits target websites, never fetches external HTML,
and never submits credentials. Analyzes domain traits and user-supplied page indicators.
"""
from datetime import datetime, timezone
from typing import List
from urllib.parse import urlparse

from app.models.schemas import (
    AnalysisSource,
    PhishingCheckRequest,
    RiskLevel,
    ScanReportResponse,
    SignalFinding,
)
from app.services.url_scanner import (
    _SUSPICIOUS_TLDS,
    _WELL_KNOWN_DOMAINS,
    _check_typosquatting,
    _extract_registrable_domain,
    _is_ip_address,
    normalize_and_validate_url,
)


_SUSPICIOUS_TITLE_TERMS = (
    "verify your account",
    "account suspended",
    "urgent login",
    "security check",
    "confirm identity",
    "update billing",
    "unlock wallet",
    "kyc verification",
    "webmail login",
)


def analyze_phishing_indicators(payload: PhishingCheckRequest) -> ScanReportResponse:
    normalized_url, parsed = normalize_and_validate_url(payload.domain_or_url)
    host = parsed.hostname.lower().strip(".")
    reg_domain = _extract_registrable_domain(host)
    findings: List[SignalFinding] = []
    sources: List[AnalysisSource] = ["rule_based_indicators"]
    score = 0

    # 1. Domain & Brand Mismatch Checks
    if _is_ip_address(host):
        score += 36
        findings.append(
            SignalFinding(
                category="Fake Login Infrastructure",
                title="Login page hosted on raw IP address",
                severity="Critical",
                source="rule_based_indicators",
                detail=f"Host '{host}' is an IP literal. Legitimate authentication portals use verified domains.",
            )
        )

    if "xn--" in host:
        score += 30
        findings.append(
            SignalFinding(
                category="Homograph Spoofing",
                title="Punycode internationalized characters in domain",
                severity="High",
                source="rule_based_indicators",
                detail="Domain contains 'xn--' punycode encoding, often used to mimic trusted brand spelling.",
            )
        )

    spoof_target = _check_typosquatting(host)
    if spoof_target:
        score += 42
        findings.append(
            SignalFinding(
                category="Typosquatting",
                title=f"Domain visually mimics {spoof_target}",
                severity="Critical",
                source="rule_based_indicators",
                detail=f"'{host}' closely resembles '{spoof_target}' via character substitution or typo.",
            )
        )

    if payload.claimed_brand:
        brand_clean = payload.claimed_brand.strip().lower().replace(" ", "")
        if brand_clean and brand_clean not in reg_domain:
            score += 38
            findings.append(
                SignalFinding(
                    category="Brand Mismatch",
                    title=f"Domain '{reg_domain}' does not match claimed brand '{payload.claimed_brand}'",
                    severity="Critical",
                    source="rule_based_indicators",
                    detail=f"The site claims to represent {payload.claimed_brand}, yet the root domain is '{reg_domain}'.",
                )
            )

    if reg_domain.count("-") >= 2:
        score += 18
        findings.append(
            SignalFinding(
                category="Domain Pattern",
                title="Multi-hyphenated domain name",
                severity="Medium",
                source="rule_based_indicators",
                detail=f"Domain '{reg_domain}' uses multiple hyphens (e.g., 'secure-login-verify'), a common phishing naming pattern.",
            )
        )

    tld = host.rsplit(".", 1)[-1] if "." in host else ""
    if tld in _SUSPICIOUS_TLDS:
        score += 18
        findings.append(
            SignalFinding(
                category="High-Risk TLD",
                title=f"Disposable or frequently abused TLD (.{tld})",
                severity="Medium",
                source="rule_based_indicators",
                detail=f"Phishing kits commonly deploy on low-cost .{tld} domains.",
            )
        )

    # 2. Fake Login Page & Credential Harvesting Indicators
    if parsed.scheme.lower() == "http" and (payload.asks_for_credentials or payload.asks_for_otp_or_payment):
        score += 30
        findings.append(
            SignalFinding(
                category="Insecure Credential Form",
                title="Requests sensitive inputs over unencrypted HTTP",
                severity="Critical",
                source="rule_based_indicators",
                detail="Entering passwords, OTPs, or payment details on an HTTP page exposes them in plaintext.",
            )
        )
    elif payload.asks_for_credentials and (score >= 18 or any(b.split(".")[0] in host and reg_domain != b for b in _WELL_KNOWN_DOMAINS)):
        score += 22
        findings.append(
            SignalFinding(
                category="Credential Harvesting Risk",
                title="Password/login prompt on unverified or suspicious domain",
                severity="High",
                source="rule_based_indicators",
                detail="Page asks for login credentials while exhibiting suspicious domain characteristics.",
            )
        )

    if payload.asks_for_otp_or_payment:
        score += 24
        findings.append(
            SignalFinding(
                category="High-Risk Input Request",
                title="Requests OTP, banking PIN, or card/payment details",
                severity="High",
                source="rule_based_indicators",
                detail="Phishing pages frequently ask for an immediate second-factor OTP or payment verification right after login.",
            )
        )

    if payload.page_title:
        title_l = payload.page_title.lower()
        matched_terms = [t for t in _SUSPICIOUS_TITLE_TERMS if t in title_l]
        if matched_terms:
            score += 16
            findings.append(
                SignalFinding(
                    category="Deceptive Page Title",
                    title="Urgent or verification lure in page title",
                    severity="Medium",
                    source="rule_based_indicators",
                    detail=f"Page title contains phishing lure phrasing: '{matched_terms[0]}'.",
                )
            )

    if payload.suspicious_form_action:
        action = payload.suspicious_form_action.strip()
        try:
            action_parsed = urlparse(action if "://" in action else f"https://{action}")
            action_host = (action_parsed.hostname or "").lower()
            if action_host and _extract_registrable_domain(action_host) != reg_domain:
                score += 34
                findings.append(
                    SignalFinding(
                        category="External Form Exfiltration",
                        title="Login form submits data to a different external domain",
                        severity="Critical",
                        source="rule_based_indicators",
                        detail=f"Form action targets '{action_host}' instead of '{reg_domain}', a classic credential-theft indicator.",
                    )
                )
        except Exception:
            pass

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
        verdict = "No Obvious Phishing Indicators Detected (Inconclusive)"
        inconclusive_notice = (
            "Static domain and metadata inspection did not flag known phishing traits, but this does NOT guarantee the website is authentic. "
            "Always confirm the exact domain in your browser address bar before signing in."
        )
    elif final_score >= 80:
        verdict = "Critical Phishing Warning — Likely Fake Login Page"
    elif final_score >= 55:
        verdict = "High Phishing Risk — Do Not Enter Credentials"
    else:
        verdict = "Moderate Phishing Indicators — Verify Domain Authenticity"

    explanation = (
        f"Evaluated domain '{host}' and provided page indicators offline without connecting to the target website. "
        f"Detected {len(findings)} indicator(s) resulting in a phishing risk score of {final_score}/100 ({risk_level})."
    )

    recommendations = [
        "Do NOT enter passwords, OTPs, PINs, or payment details if any domain mismatch exists.",
        "Open a new browser tab and manually type the official company URL or use a saved bookmark.",
        "Use a password manager: autofill will refuse to fill credentials on lookalike phishing domains.",
    ]

    return ScanReportResponse(
        scan_type="phishing_check",
        target_summary=f"{host}" + (f" (claimed: {payload.claimed_brand})" if payload.claimed_brand else ""),
        risk_score=final_score,
        risk_level=risk_level,
        verdict_label=verdict,
        is_suspicious=is_suspicious,
        inconclusive_notice=inconclusive_notice,
        analysis_sources=list(dict.fromkeys(sources)),
        external_api_status={"remote_fetch": "disabled_for_safety"},
        findings=findings,
        explanation=explanation,
        recommendations=recommendations,
        disclaimer=(
            "CYBERSHIELD AI never visits or submits credentials to suspected phishing pages. "
            "Results reflect static domain and metadata indicators."
        ),
        created_at=datetime.now(timezone.utc),
    )
