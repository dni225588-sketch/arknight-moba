"""Freeze already-reviewed transforms as exact, context-checked source edits."""
import difflib, hashlib, json, pathlib, sys
before_path, after_path, output = map(pathlib.Path, sys.argv[1:])
before = before_path.read_bytes().decode("utf-8")
after = after_path.read_bytes().decode("utf-8")
a, b = before.splitlines(keepends=True), after.splitlines(keepends=True)
changes = [x for x in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes() if x[0] != "equal"]
groups = []
for _, a0, a1, b0, b1 in changes:
    if groups and a0 - groups[-1][1] <= 6:
        groups[-1][1], groups[-1][3] = a1, b1
    else:
        groups.append([a0, a1, b0, b1])
edits = []
for i, (a0, a1, b0, b1) in enumerate(groups):
    lead, tail = min(2, a0), min(2, len(a) - a1)
    old = "".join(a[a0-lead:a1+tail])
    new = "".join(b[b0-lead:b1+tail])
    if before.count(old) != 1:
        raise ValueError(f"Nonunique frozen edit {i}")
    edits.append({"before": old, "after": new})
check = before
for edit in edits:
    if check.count(edit["before"]) != 1:
        raise ValueError("Overlapping edits")
    check = check.replace(edit["before"], edit["after"], 1)
if check != after:
    raise ValueError("Frozen edits do not reproduce reviewed output")
output.write_text(json.dumps({"format":"sanctuary203-context-edits-v1", "canonicalSourceSHA256":hashlib.sha256(before.encode()).hexdigest(), "canonicalTargetSHA256":hashlib.sha256(after.encode()).hexdigest(), "edits":edits}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(json.dumps({"edits":len(edits),"bytes":output.stat().st_size}))
