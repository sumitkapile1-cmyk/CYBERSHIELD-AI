"""AI Cybersecurity Assistant with External AI API + Deterministic Fallback."""
from typing import Any, Dict, List, Optional
import httpx

from app.core.config import get_settings
from app.models.schemas import AssistantChatRequest, AssistantChatResponse


_SYSTEM_PROMPT = (
    "You are CYBERSHIELD AI, an expert cybersecurity assistant helping everyday users and beginners "
    "understand phishing, online scams, malicious URLs, password hygiene, and digital safety. "
    "Rules: Never ask for or collect passwords, PINs, OTPs, or card details. Never claim 100% protection. "
    "Be clear, structured, practical, and concise."
)


def _format_scan_context(scan: Optional[Dict[str, Any]]) -> str:
    if not scan:
        return ""
    findings = "; ".join(f"{f.get('title')}: {f.get('detail')}" for f in scan.get("findings", [])[:5])
    return (
        f"\n\n[User's Referenced Scan Report]\n"
        f"- Scan Type: {scan.get('scan_type')}\n"
        f"- Target: {scan.get('target_summary')}\n"
        f"- Risk Score: {scan.get('risk_score')}/100 ({scan.get('risk_level')})\n"
        f"- Verdict: {scan.get('verdict_label')}\n"
        f"- Findings: {findings or 'None triggered'}\n"
        f"- Explanation: {scan.get('explanation')}\n"
    )


async def _call_gemini(prompt_messages: List[Dict[str, str]], api_key: str, model: str) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    contents = []
    for msg in prompt_messages:
        role = "model" if msg["role"] == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": msg["content"]}]})
    payload = {
        "systemInstruction": {"parts": [{"text": _SYSTEM_PROMPT}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.4, "maxOutputTokens": 700},
    }
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(url, json=payload)
        resp.raise_for_status()
        data = resp.json()
        candidates = data.get("candidates", [])
        if not candidates:
            raise ValueError("Empty response from Gemini API")
        parts = candidates[0].get("content", {}).get("parts", [])
        return "".join(p.get("text", "") for p in parts).strip()


async def _call_openai(prompt_messages: List[Dict[str, str]], api_key: str, model: str) -> str:
    url = "https://api.openai.com/v1/chat/completions"
    messages = [{"role": "system", "content": _SYSTEM_PROMPT}] + prompt_messages
    payload = {"model": model, "messages": messages, "temperature": 0.4, "max_tokens": 700}
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(url, json=payload, headers=headers)
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"].strip()


def _local_security_fallback(user_message: str, scan: Optional[Dict[str, Any]]) -> AssistantChatResponse:
    q = user_message.lower()
    suggested_actions: List[str] = []

    if scan:
        risk_score = scan.get("risk_score", 0)
        risk_level = scan.get("risk_level", "Low")
        findings = scan.get("findings", [])
        finding_lines = "\n".join(f"• **{f.get('title')}** ({f.get('severity')}): {f.get('detail')}" for f in findings[:4])
        if not finding_lines:
            finding_lines = "• No automated threat signatures or heuristic patterns were triggered."

        reply = (
            f"### Scan Report Breakdown ({scan.get('scan_type', '').replace('_', ' ').title()})\n"
            f"- **Target:** `{scan.get('target_summary')}`\n"
            f"- **Risk Score:** **{risk_score}/100 ({risk_level})**\n"
            f"- **Assessment:** {scan.get('verdict_label')}\n\n"
            f"**Key Indicators Found:**\n{finding_lines}\n\n"
            f"**What you should do next:**\n"
            + (
                "1. **Do not interact** with this link or sender, and never enter passwords or OTPs.\n"
                "2. Verify any urgent claim by opening the official app or website manually.\n"
                "3. If you already clicked or shared details, change your password immediately and contact your bank."
                if risk_score >= 28
                else "1. Even with a low risk score, treat unexpected messages with caution.\n"
                     "2. Always double-check the exact domain spelling before entering any credentials."
            )
        )
        suggested_actions = ["Run URL Scanner", "Check Password Strength", "Read Phishing Guide"]
        return AssistantChatResponse(
            reply=reply,
            provider="local_cybersecurity_engine",
            is_fallback=True,
            referenced_scan_id=scan.get("id"),
            suggested_actions=suggested_actions,
        )

    if any(k in q for k in ("phish", "fake login", "spoof", "email scam")):
        reply = (
            "**Understanding Phishing Attacks:**\n"
            "Phishing attackers impersonate trusted banks, couriers, or tech brands to steal passwords, OTPs, or payment info.\n\n"
            "**5 Red Flags to Check Before Clicking:**\n"
            "1. **Lookalike domains** (`paypa1-secure.xyz` instead of `paypal.com`)\n"
            "2. **Artificial urgency** (\"Account suspended in 2 hours\")\n"
            "3. **Requests for OTPs, PINs, or card CVVs** via text or email\n"
            "4. **Shortened or IP-based URLs** hiding the real destination\n"
            "5. **Mismatched sender email** (e.g., `@gmail.com` claiming to be bank support)\n\n"
            "You can paste suspicious text in our **Scam Message Detector** or inspect links safely in **Phishing Detection**."
        )
        suggested_actions = ["Open Phishing Detector", "Open Scam Detector", "Take Security Quiz"]
    elif any(k in q for k in ("url", "link", "website", "safe browsing", "domain")):
        reply = (
            "**How to Verify a Suspicious Link Safely:**\n"
            "- **Never click** an unfamiliar link just to 'check' what it is.\n"
            "- **Read the registrable domain right-to-left** before the first `/` (e.g., in `login.bank.com.verify-user.top`, the real domain is `verify-user.top`).\n"
            "- **Watch for HTTPS + lock icon**, remembering that HTTPS only encrypts traffic—phishing sites can have HTTPS too!\n"
            "- **Use CYBERSHIELD URL Scanner** to run static lexical and reputation checks without loading the page."
        )
        suggested_actions = ["Open URL Scanner", "Open Awareness Center"]
    elif any(k in q for k in ("password", "2fa", "mfa", "otp", "passphrase")):
        reply = (
            "**Strong Password & Account Protection Best Practices:**\n"
            "- Use **12–16+ characters** or a 4-word random passphrase unique to every account.\n"
            "- **Never reuse passwords** across email, banking, and social apps—one data breach exposes all reused accounts.\n"
            "- Enable **App-based or Hardware MFA** (Authenticator app / passkey) rather than SMS where possible.\n"
            "- Test your strength privately in our **Password Security Checker** (passwords are evaluated in-memory and never stored)."
        )
        suggested_actions = ["Open Password Checker"]
    elif any(k in q for k in ("malware", "ransomware", "virus", "trojan", "download")):
        reply = (
            "**Malware & Suspicious Attachment Prevention:**\n"
            "- Never open unexpected `.exe`, `.bat`, `.scr`, `.iso`, `.zip`, or macro-enabled `.docm`/`.xlsm` attachments.\n"
            "- Keep your OS, browser, and security patches updated.\n"
            "- If you suspect malware on a device: disconnect from Wi-Fi, run a full OS antivirus scan, and change critical passwords from a **clean device**."
        )
        suggested_actions = ["Open Awareness Center", "Take Security Quiz"]
    elif any(k in q for k in ("upi", "payment", "bank", "fraud", "scam", "money", "clicked", "hacked")):
        reply = (
            "**If You Encounter Online Payment Fraud or Already Clicked a Scam Link:**\n"
            "1. **Do NOT enter your UPI PIN or OTP** to 'receive' money—PINs are only required to *send* money.\n"
            "2. If you entered credentials on a fake page: **change that password immediately** and enable MFA.\n"
            "3. If financial details or OTPs were exposed: **contact your bank's official fraud helpline immediately** to freeze cards/accounts.\n"
            "4. Save screenshots and report the incident to your national cybercrime portal."
        )
        suggested_actions = ["Open Scam Detector", "Read Digital Payment Safety"]
    else:
        reply = (
            "I am **CYBERSHIELD AI**, your cybersecurity advisor. Here is how I can help right now:\n"
            "- **Analyze threats:** Paste suspicious SMS/emails in the *Scam Detector* or inspect links in the *URL Scanner*.\n"
            "- **Explain reports:** Select any scan from your history above to get a plain-English breakdown.\n"
            "- **Answer questions:** Ask me about phishing red flags, fake login pages, password hygiene, malware, or UPI/payment scams."
        )
        suggested_actions = ["Open Scam Detector", "Open URL Scanner", "Take Security Quiz"]

    return AssistantChatResponse(
        reply=reply,
        provider="local_cybersecurity_engine",
        is_fallback=True,
        referenced_scan_id=scan.get("id") if scan else None,
        suggested_actions=suggested_actions,
    )


async def generate_assistant_reply(
    payload: AssistantChatRequest,
    referenced_scan: Optional[Dict[str, Any]] = None,
) -> AssistantChatResponse:
    settings = get_settings()
    provider = settings.active_ai_provider

    if provider in ("gemini", "openai"):
        context_block = _format_scan_context(referenced_scan)
        msgs = [{"role": m.role, "content": m.content} for m in payload.history[-6:]]
        msgs.append({"role": "user", "content": payload.message + context_block})
        try:
            if provider == "gemini":
                text = await _call_gemini(msgs, settings.GEMINI_API_KEY.strip(), settings.GEMINI_MODEL)
            else:
                text = await _call_openai(msgs, settings.OPENAI_API_KEY.strip(), settings.OPENAI_MODEL)
            return AssistantChatResponse(
                reply=text,
                provider=provider,
                is_fallback=False,
                referenced_scan_id=referenced_scan.get("id") if referenced_scan else None,
                suggested_actions=["Open URL Scanner", "Open Scam Detector"],
            )
        except Exception:
            # Graceful fallback if external AI API times out, errors, or lacks quota
            pass

    return _local_security_fallback(payload.message, referenced_scan)
