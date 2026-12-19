#!/usr/bin/env python3
"""Text summarization and readability scores, standard library only."""
import json
import math
import re
import sys

STOPWORDS = set("""a about above after again against all am an and any are as at be because been before being below
between both but by can did do does doing down during each few for from further had has have having he her here hers
herself him himself his how i if in into is it its itself just me more most my myself no nor not now of off on once
only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves
then there these they this those through to too under until up very was we were what when where which while who whom
why will with would you your yours yourself yourselves""".split())


def fail(message):
    print(json.dumps({"error": message}))
    sys.exit(0)


def read_text(path):
    with open(path, encoding="utf-8", errors="replace") as handle:
        return handle.read()


def sentences(text):
    parts = re.split(r"(?<=[.!?])\s+", re.sub(r"\s+", " ", text).strip())
    return [p.strip() for p in parts if len(p.strip()) > 1]


def words(text):
    return re.findall(r"[A-Za-z']+", text.lower())


def summarize(text, limit):
    sents = sentences(text)
    if len(sents) <= limit:
        return {"ok": True, "summary": " ".join(sents), "sentences": len(sents), "picked": len(sents)}
    freq = {}
    for word in words(text):
        if word in STOPWORDS or len(word) < 3:
            continue
        freq[word] = freq.get(word, 0) + 1
    scored = []
    for index, sent in enumerate(sents):
        tokens = [w for w in words(sent) if w not in STOPWORDS]
        if not tokens:
            scored.append((0.0, index))
            continue
        scored.append((sum(freq.get(w, 0) for w in tokens) / math.sqrt(len(tokens)), index))
    picked = sorted(sorted(scored, reverse=True)[:limit], key=lambda item: item[1])
    summary = " ".join(sents[i] for _, i in picked)
    return {"ok": True, "summary": summary, "sentences": len(sents), "picked": len(picked)}


def syllables(word):
    word = word.lower()
    groups = re.findall(r"[aeiouy]+", word)
    count = len(groups)
    if word.endswith("e") and not word.endswith(("le", "ee")) and count > 1:
        count -= 1
    return max(1, count)


def readability(text):
    sents = sentences(text)
    tokens = words(text)
    if not sents or not tokens:
        return {"ok": False, "error": "not enough text"}
    syl = sum(syllables(w) for w in tokens)
    wps = len(tokens) / len(sents)
    spw = syl / len(tokens)
    ease = 206.835 - 1.015 * wps - 84.6 * spw
    grade = 0.39 * wps + 11.8 * spw - 15.59
    level = ("very easy" if ease >= 80 else "easy" if ease >= 60 else
             "plain" if ease >= 50 else "fairly hard" if ease >= 30 else "difficult")
    return {"ok": True, "ease": round(ease, 1), "grade": round(grade, 1), "level": level,
            "words": len(tokens), "sentences": len(sents), "syllables": syl,
            "avgWordsPerSentence": round(wps, 1)}


def main():
    args = sys.argv[1:]
    if not args:
        fail("usage: textsum <summary|readability> --file <path> [--sentences N]")
    command = args[0].lower()
    path = args[args.index("--file") + 1] if "--file" in args else None
    if not path:
        fail("missing --file <path>")
    limit = 5
    if "--sentences" in args:
        try:
            limit = max(1, min(20, int(args[args.index("--sentences") + 1])))
        except ValueError:
            pass
    try:
        text = read_text(path)
    except OSError as err:
        fail("cannot read file: %s" % err.strerror)
    if not text.strip():
        fail("the text is empty")
    if command == "summary":
        print(json.dumps(summarize(text, limit)))
    elif command == "readability":
        print(json.dumps(readability(text)))
    else:
        fail("unknown command: %s (use summary or readability)" % command)


if __name__ == "__main__":
    main()
