"""Candidate request matches only. Never infer a category from a match."""
import re


def request_key(text):
    tokens = re.findall(r"[a-z0-9']+", text.lower())
    if re.search(r"[^a-zA-Z0-9\s?!.,']", text) or set(tokens) & {
        "not", "don't", "never", "no", "instead", "or", "another", "yeah", "great"
    }:
        return None
    phrase = " ".join(tokens)
    phrase = re.sub(r"^(?:(?:please|pls|can you|could you|make a|do a|show us|show|cover|explain|tutorial on|video on) )+", "", phrase)
    phrase = re.sub(r"(?: (?:please|pls|next|tutorial))+$", "", phrase)
    words = tuple(phrase.split())
    if len(set(words) - {"a", "the", "and", "more", "on", "it", "this", "that", "how", "to", "video", "tutorial"}) >= 2:
        return words
    return None
