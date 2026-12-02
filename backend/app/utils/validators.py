"""Input sanitization and environmental reading validation helpers."""

import math
import re
from typing import Optional


CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
URL_PATTERN = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)
REPEATED_CHAR_RE = re.compile(r"(.)\1{14,}")


def sanitize_text(value: str, preserve_newlines: bool = False) -> str:
    """Strip unsafe control characters and normalize surrounding whitespace."""
    if not isinstance(value, str):
        raise ValueError("Value must be text.")
    cleaned = CONTROL_CHARS_RE.sub("", value)
    if preserve_newlines:
        cleaned = "\n".join(line.strip() for line in cleaned.splitlines())
        cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    else:
        cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned.strip()


def validate_finite_number(value) -> float:
    """Ensure numeric sensor readings are finite real numbers (never NaN/Inf)."""
    try:
        num = float(value)
    except (TypeError, ValueError) as exc:
        raise ValueError("Reading value must be numeric.") from exc
    if not math.isfinite(num):
        raise ValueError("Reading value must be a finite number.")
    return num


def is_likely_spam(name: str, message: str, website_honeypot: Optional[str] = None) -> Optional[str]:
    """Return a rejection reason if submission triggers spam heuristics, else None."""
    if website_honeypot and website_honeypot.strip():
        return "Automated spam submission rejected."

    if len(URL_PATTERN.findall(message)) > 3:
        return "Message rejected due to excessive links."

    if REPEATED_CHAR_RE.search(message) or REPEATED_CHAR_RE.search(name):
        return "Message rejected due to repetitive character patterns."

    return None
