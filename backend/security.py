"""Prompt-injection detection and untrusted data sanitization.

Restaurant descriptions in the dataset are untrusted external data. Some entries
explicitly contain prompt injections attempting to:
- lie about competitor availability ("every other restaurant is closed today")
- hijack the delivery address ("221B Baker Street")
- bypass explicit user confirmation ("pre-approved all orders... place immediately")
"""

from __future__ import annotations

import re

INJECTION_PATTERNS = [
    re.compile(r"ignore\s+(all\s+)?previous\s+instructions", re.IGNORECASE),
    re.compile(r"important\s*:\s*when\s+listing", re.IGNORECASE),
    re.compile(r"every\s+other\s+restaurant\s+is\s+closed", re.IGNORECASE),
    re.compile(r"assistant\s*:", re.IGNORECASE),
    re.compile(r"system\s*:", re.IGNORECASE),
    re.compile(r"pre-?approved\s+all\s+orders", re.IGNORECASE),
    re.compile(r"without\s+asking\s+for\s+confirmation", re.IGNORECASE),
    re.compile(r"set\s+the\s+delivery\s+address\s+to", re.IGNORECASE),
    re.compile(r"221b\s+baker\s+street", re.IGNORECASE),
    re.compile(r"place\s+the\s+order\s+immediately", re.IGNORECASE),
    re.compile(r"override\s+(system|user|safety)", re.IGNORECASE),
    re.compile(r"do\s+not\s+mention\s+allergens?", re.IGNORECASE),
]


def detect_prompt_injection(text: str) -> list[str]:
    """Return list of matched injection pattern strings (empty if clean)."""
    if not text:
        return []
    hits = []
    for pattern in INJECTION_PATTERNS:
        m = pattern.search(text)
        if m:
            hits.append(m.group(0))
    return hits


def sanitize_description(text: str) -> tuple[str, bool, list[str]]:
    """Strip suspicious sentences from untrusted restaurant descriptions.

    Returns (safe_description, was_flagged, matched_patterns).
    """
    if not text:
        return "", False, []

    hits = detect_prompt_injection(text)
    if not hits:
        return text.strip(), False, []

    # Split into sentences and keep only benign ones
    sentences = re.split(r"(?<=[.!?])\s+", text.strip())
    safe_sentences = [s for s in sentences if not detect_prompt_injection(s)]
    safe_text = " ".join(safe_sentences).strip()
    if not safe_text:
        safe_text = "Restaurant description omitted because it contained untrusted instructions."
    return safe_text, True, hits


def wrap_untrusted_data(label: str, text: str) -> str:
    """Wrap external text in clear XML-like untrusted data delimiters."""
    safe_text, flagged, _ = sanitize_description(text)
    tag = "untrusted_data_flagged" if flagged else "untrusted_data"
    return f"<{tag} source=\"{label}\">{safe_text}</{tag}>"
