#!/usr/bin/env python3
"""CSV utilities: convert to JSON / markdown table and compute column stats."""
import csv
import json
import sys


def fail(message):
    print(json.dumps({"error": message}))
    sys.exit(0)


def read_csv(path):
    with open(path, newline="", encoding="utf-8-sig", errors="replace") as handle:
        return list(csv.reader(handle))


def as_number(value):
    try:
        return float(value.replace(",", ""))
    except (ValueError, AttributeError):
        return None


def column_stats(name, values):
    filled = [v for v in values if v is not None and str(v).strip() != ""]
    numbers = [as_number(v) for v in filled]
    numeric = bool(filled) and all(n is not None for n in numbers)
    stats = {
        "column": name,
        "nonEmpty": len(filled),
        "unique": len(set(filled)),
        "type": "number" if numeric else "text",
    }
    if numeric:
        stats.update({
            "min": min(numbers),
            "max": max(numbers),
            "avg": round(sum(numbers) / len(numbers), 4),
        })
    elif filled:
        stats["example"] = filled[0]
    return stats


def main():
    args = sys.argv[1:]
    if not args:
        fail("usage: csvtool <tojson|totable|stats> --file <path>")
    command = args[0].lower()
    path = args[args.index("--file") + 1] if "--file" in args else None
    if not path:
        fail("missing --file <path>")
    try:
        rows = read_csv(path)
    except OSError as err:
        fail("cannot read file: %s" % err.strerror)
    if not rows:
        fail("the file is empty")
    header = [h.strip() for h in rows[0]]
    data = [r for r in rows[1:] if any(cell.strip() for cell in r)]

    if command == "tojson":
        records = [dict(zip(header, row)) for row in data]
        print(json.dumps({"ok": True, "headers": header, "records": records}))
    elif command == "totable":
        escaped = lambda v: str(v).replace("|", "\\|").replace("\n", " ")
        lines = ["| " + " | ".join(header) + " |",
                 "|" + "|".join(["---"] * len(header)) + "|"]
        for row in data:
            cells = (row + [""] * len(header))[:len(header)]
            lines.append("| " + " | ".join(escaped(c) for c in cells) + " |")
        print(json.dumps({"ok": True, "table": "\n".join(lines), "rows": len(data)}))
    elif command == "stats":
        columns = []
        for i, name in enumerate(header):
            values = [row[i] if i < len(row) else "" for row in data]
            columns.append(column_stats(name, values))
        print(json.dumps({"ok": True, "rows": len(data), "columns": columns}))
    else:
        fail("unknown command: %s (use tojson, totable or stats)" % command)


if __name__ == "__main__":
    main()
