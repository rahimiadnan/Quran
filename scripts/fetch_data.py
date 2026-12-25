"""Download pinned source datasets into data/raw and verify them against data/sources.json.

Usage:
  python scripts/fetch_data.py            # download (if needed) and verify
  python scripts/fetch_data.py --record   # download and record SHA-256 values (only when changing sources)

Requires the GitHub CLI (`gh`), authenticated (in CI, GH_TOKEN is enough).
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCES = os.path.join(ROOT, 'data', 'sources.json')
RAW = os.path.join(ROOT, 'data', 'raw')


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def gh_json(path):
    r = subprocess.run(['gh', 'api', path], capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        raise RuntimeError(f'gh api {path}: {r.stderr.strip()}')
    return json.loads(r.stdout)


def gh_blob(repo, sha):
    r = subprocess.run(['gh', 'api', '--allow-escape-sequences', '-H', 'Accept: application/vnd.github.raw',
                        f'repos/{repo}/git/blobs/{sha}'], capture_output=True)
    if r.returncode:
        raise RuntimeError(f'blob {repo}@{sha}: {r.stderr.decode(errors="replace").strip()}')
    return r.stdout


def download(repo, blob_sha, size, out):
    if os.path.exists(out) and os.path.getsize(out) == size:
        return
    os.makedirs(os.path.dirname(out), exist_ok=True)
    data = gh_blob(repo, blob_sha)
    if len(data) != size:
        raise RuntimeError(f'{out}: expected {size} bytes, got {len(data)}')
    with open(out, 'wb') as f:
        f.write(data)


def fetch_file(src):
    meta = gh_json(f"repos/{src['repo']}/contents/{src['path']}?ref={src['ref']}")
    out = os.path.join(RAW, src['dest'])
    download(src['repo'], meta['sha'], meta['size'], out)
    return sha256_file(out)


def fetch_dir(src):
    """Download every file in a directory; the recorded hash covers the sorted (name, sha256) list."""
    listing = [x for x in gh_json(f"repos/{src['repo']}/contents/{src['path']}?ref={src['ref']}")
               if x['type'] == 'file' and x['name'].lower().endswith(src.get('suffix', '').lower())]
    dest = os.path.join(RAW, src['dest'])
    with ThreadPoolExecutor(12) as ex:
        list(ex.map(lambda x: download(src['repo'], x['sha'], x['size'], os.path.join(dest, x['name'])), listing))
    lines = ''.join(f"{x['name']} {sha256_file(os.path.join(dest, x['name']))}\n" for x in sorted(listing, key=lambda x: x['name']))
    return hashlib.sha256(lines.encode()).hexdigest(), len(listing)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--record', action='store_true', help='record SHA-256 values in data/sources.json')
    args = ap.parse_args()
    manifest = json.load(open(SOURCES, encoding='utf-8'))
    failed = False
    for src in manifest['sources']:
        if src['kind'] == 'dir':
            actual, n = fetch_dir(src)
            label = f"{src['id']} ({n} files)"
        else:
            actual = fetch_file(src)
            label = src['id']
        if args.record:
            src['sha256'] = actual
            print('recorded', label)
        elif actual != src.get('sha256'):
            print(f"MISMATCH {label}: expected {src.get('sha256')}, got {actual}", file=sys.stderr)
            failed = True
        else:
            print('ok', label)
    if args.record:
        with open(SOURCES, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(manifest, f, ensure_ascii=False, indent=2)
            f.write('\n')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
