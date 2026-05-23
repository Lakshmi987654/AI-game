from __future__ import annotations

from collections import Counter, defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List

from flask import Flask, jsonify, render_template, request

BASE_DIR = Path(__file__).resolve().parent
WORDS_FILE = BASE_DIR / "words.txt"


@dataclass(frozen=True)
class WordEntry:
    word: str
    counter: Counter
    mask: int


app = Flask(__name__)


def build_mask(word: str) -> int:
    mask = 0
    for letter in set(word):
        mask |= 1 << (ord(letter) - 97)
    return mask


def load_dictionary() -> Dict[int, List[WordEntry]]:
    words_by_length: Dict[int, List[WordEntry]] = defaultdict(list)
    words = set()

    if WORDS_FILE.exists():
        for raw_word in WORDS_FILE.read_text(encoding="utf-8").splitlines():
            word = raw_word.strip().lower()
            if word.isalpha() and len(word) > 1:
                words.add(word)

    if not words:
        fallback_words = {
            "act",
            "cat",
            "tac",
            "dog",
            "god",
            "tone",
            "note",
            "stone",
            "tones",
            "trace",
            "crate",
            "react",
            "cater",
            "later",
        }
        words.update(fallback_words)

    for word in words:
        words_by_length[len(word)].append(WordEntry(word=word, counter=Counter(word), mask=build_mask(word)))

    for entries in words_by_length.values():
        entries.sort(key=lambda item: item.word)

    return words_by_length


WORD_INDEX = load_dictionary()
MAX_WORD_LENGTH = max(WORD_INDEX.keys(), default=0)


def normalize_letters(letters: str) -> str:
    return "".join(character for character in letters.lower() if character.isalpha())


def solve_letters(letters: str) -> List[str]:
    normalized = normalize_letters(letters)
    if not normalized:
        return []

    available = Counter(normalized)
    input_mask = build_mask(normalized)
    matches = []

    for length in range(2, min(len(normalized), MAX_WORD_LENGTH) + 1):
        for entry in WORD_INDEX.get(length, []):
            if entry.mask & ~input_mask:
                continue
            if all(entry.counter[letter] <= available[letter] for letter in entry.counter):
                matches.append(entry.word)

    return sorted(set(matches), key=lambda word: (-len(word), word))


@app.route("/")
def index():
    return render_template("index.html", dictionary_size=sum(len(entries) for entries in WORD_INDEX.values()))


@app.route("/solve", methods=["POST"])
def solve():
    payload = request.get_json(silent=True) or {}
    letters = payload.get("letters", "")

    if not isinstance(letters, str):
        return jsonify({"error": "Letters must be a string."}), 400

    normalized = normalize_letters(letters)
    if not normalized:
        return jsonify({"error": "Enter at least one letter."}), 400

    words = solve_letters(normalized)
    return jsonify({"words": words})


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
