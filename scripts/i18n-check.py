"""R20 i18n check: run from repo root `python scripts/i18n-check.py`. Exit 1 if any count > 0.
(a) same English key with different BM across src/i18n/*.ts
(b) t()/tr()/tx() literal keys with no exact dictionary match (admin is English-only, skipped)"""
import re, glob, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
Q = r"""(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")"""
un = lambda s: s.replace("\\'", "'").replace('\\"', '"')
pick = lambda m, a, b: un(m.group(a) if m.group(a) is not None else m.group(b))
vals = {}
for f in sorted(glob.glob('src/i18n/*.ts')):
    for m in re.finditer(Q + r'\s*:\s*' + Q, open(f, encoding='utf-8').read()):
        vals.setdefault(pick(m, 1, 2), {}).setdefault(pick(m, 3, 4), []).append(f)
conflicts = {k: v for k, v in vals.items() if len(v) > 1}
missing = []
for f in glob.glob('src/**/*.ts*', recursive=True):
    if 'i18n' in f or 'admin' in f: continue
    for m in re.finditer(r'\b(?:(?:t|tx|tl)\(|tr\(\s*\w+\s*,)\s*' + Q, open(f, encoding='utf-8').read()):
        k = pick(m, 1, 2)
        if k not in vals: missing.append((f, k))
for k, v in conflicts.items(): print('CONFLICT', repr(k), {b: fs for b, fs in v.items()})
for f, k in missing: print('MISSING ', f, repr(k))
print(f'keys {len(vals)} · conflicts {len(conflicts)} · missing {len(missing)}')
sys.exit(1 if conflicts or missing else 0)
