"""In-memory Password Security Checker.

SECURITY GUARANTEE: Passwords evaluated here are NEVER logged, stored in MongoDB,
written to scan history, or transmitted to third-party APIs.
"""
import math
import re
from typing import List

from app.models.schemas import PasswordCheckResponse


_COMMON_PASSWORDS = {
    "123456", "123456789", "1234567890", "password", "password123", "qwerty", "12345678", "111111", "1234567",
    "123123", "abc123", "password1", "iloveyou", "admin", "admin1234", "welcome", "monkey",
    "dragon", "letmein", "football", "baseball", "princess", "sunshine", "qwerty123",
    "passw0rd", "admin123", "root", "toor", "master", "trustno1", "p@ssw0rd",
    "changeme", "cybershield", "000000", "654321", "qwertyuiop", "asdfghjkl",
}

_KEYBOARD_WALKS = ("qwerty", "asdfgh", "zxcvbn", "123456", "654321", "qazwsx", "1q2w3e")


def _estimate_crack_time(entropy_bits: float) -> str:
    # Assume an offline GPU rig testing ~10^10 guesses/sec (10 billion/sec)
    guesses_per_sec = 1e10
    if entropy_bits <= 0:
        return "Instant"
    avg_guesses = (2 ** entropy_bits) / 2
    seconds = avg_guesses / guesses_per_sec
    if seconds < 1:
        return "Less than 1 second"
    if seconds < 60:
        return f"{int(seconds)} seconds"
    minutes = seconds / 60
    if minutes < 60:
        return f"{int(minutes)} minutes"
    hours = minutes / 60
    if hours < 24:
        return f"{int(hours)} hours"
    days = hours / 24
    if days < 365:
        return f"{int(days)} days"
    years = days / 365.25
    if years < 1000:
        return f"{int(years):,} years"
    if years < 1_000_000:
        return f"{int(years / 1000):,} thousand years"
    if years < 1_000_000_000:
        return f"{int(years / 1_000_000):,} million years"
    return "Centuries+"


def evaluate_password(password: str) -> PasswordCheckResponse:
    length = len(password)
    lower_pw = password.lower()
    weaknesses: List[str] = []
    suggestions: List[str] = []

    has_lower = bool(re.search(r"[a-z]", password))
    has_upper = bool(re.search(r"[A-Z]", password))
    has_digit = bool(re.search(r"\d", password))
    has_symbol = bool(re.search(r"[^A-Za-z0-9]", password))

    pool_size = 0
    if has_lower:
        pool_size += 26
    if has_upper:
        pool_size += 26
    if has_digit:
        pool_size += 10
    if has_symbol:
        pool_size += 32

    raw_entropy = length * math.log2(max(pool_size, 1))
    penalty_bits = 0.0

    # Length checks
    if length < 8:
        weaknesses.append("Too short: fewer than 8 characters can be cracked rapidly.")
        suggestions.append("Use at least 12–16 characters (a random passphrase of 4+ unrelated words works great).")
        penalty_bits += 16
    elif length < 12:
        weaknesses.append("Moderate length: 8–11 characters is below modern best practice.")
        suggestions.append("Increase length to 12+ characters to dramatically raise cracking resistance.")

    # Character diversity checks
    missing_classes = []
    if not has_upper:
        missing_classes.append("uppercase letters")
    if not has_lower:
        missing_classes.append("lowercase letters")
    if not has_digit:
        missing_classes.append("numbers")
    if not has_symbol:
        missing_classes.append("special symbols")

    if missing_classes:
        weaknesses.append(f"Missing character variety: {', '.join(missing_classes)}.")
        suggestions.append(f"Mix in {', '.join(missing_classes)}—or use a longer multi-word passphrase.")

    # Common password / substring check
    if lower_pw in _COMMON_PASSWORDS:
        weaknesses.append("Exact match for a widely breached common password.")
        suggestions.append("Replace immediately; breached passwords are tried first in credential-stuffing attacks.")
        penalty_bits += 45
    elif any(common in lower_pw for common in ("password", "admin", "welcome", "qwerty", "letmein")):
        weaknesses.append("Contains a predictable dictionary word commonly targeted in attacks.")
        suggestions.append("Avoid common words like 'password', 'admin', or 'qwerty', even with symbols substituted.")
        penalty_bits += 22

    # Keyboard walks & sequences
    if any(walk in lower_pw for walk in _KEYBOARD_WALKS):
        weaknesses.append("Contains sequential characters or keyboard walk patterns (e.g., '123456', 'qwerty').")
        suggestions.append("Break up predictable keyboard rows and number sequences.")
        penalty_bits += 18

    # Repeated characters (e.g., 'aaa', '1111')
    if re.search(r"(.)\1{2,}", password):
        weaknesses.append("Contains repeated identical characters (e.g., 'aaa' or '111').")
        suggestions.append("Avoid repeating characters consecutively.")
        penalty_bits += 10

    # Year / date patterns
    if re.search(r"(19\d{2}|20[0-2]\d)", password):
        weaknesses.append("Contains a recognizable year pattern (e.g., birth year or current year).")
        suggestions.append("Avoid personal dates, birth years, or phone numbers.")
        penalty_bits += 8

    # Unique character ratio
    if length >= 6 and len(set(password)) <= length * 0.45:
        weaknesses.append("Low character uniqueness: too many reused characters.")
        penalty_bits += 10

    effective_entropy = max(4.0, round(raw_entropy - penalty_bits, 1))

    # Normalized score 0-100
    score = int(min(100, max(5, round((effective_entropy / 85.0) * 100))))
    if lower_pw in _COMMON_PASSWORDS or length < 6:
        score = min(score, 20)

    if score >= 82 and length >= 12 and len(weaknesses) == 0:
        strength = "Very Strong"
    elif score >= 62 and length >= 10:
        strength = "Strong"
    elif score >= 36:
        strength = "Medium"
    else:
        strength = "Weak"

    if not suggestions:
        suggestions.append("Store this password in a reputable password manager and never reuse it across sites.")
        suggestions.append("Pair strong passwords with Multi-Factor Authentication (MFA) whenever available.")

    return PasswordCheckResponse(
        strength=strength,
        score=score,
        entropy_bits=effective_entropy,
        estimated_crack_time=_estimate_crack_time(effective_entropy),
        weaknesses=weaknesses,
        suggestions=suggestions,
    )
