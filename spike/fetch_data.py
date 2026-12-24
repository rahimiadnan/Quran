"""Download spike datasets into spike/data using the GitHub CLI (gh must be authenticated)."""
import json
import os
import subprocess
from concurrent.futures import ThreadPoolExecutor

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')
FILES = [
    ('mustafa0x/quran-morphology', 'quran-morphology.txt', 'quran-morphology.txt'),
    ('quran/quran.com-images', 'sql/01-schema.sql', 'images-schema.sql'),
    ('quran/quran.com-images', 'sql/02-database.sql', 'images-database.sql'),
]


def gh_json(path):
    r = subprocess.run(['gh', 'api', path], capture_output=True, text=True, encoding='utf-8', check=True)
    return json.loads(r.stdout)


def download(repo, sha, size, out):
    if os.path.exists(out) and os.path.getsize(out) == size:
        return
    r = subprocess.run(['gh', 'api', '-H', 'Accept: application/vnd.github.raw', f'repos/{repo}/git/blobs/{sha}'],
                       capture_output=True, check=True)
    with open(out, 'wb') as f:
        f.write(r.stdout)


def main():
    os.makedirs(os.path.join(D, 'fonts'), exist_ok=True)
    for repo, path, name in FILES:
        meta = gh_json(f'repos/{repo}/contents/{path}')
        download(repo, meta['sha'], meta['size'], os.path.join(D, name))
        print('ok', name)
    fonts = [x for x in gh_json('repos/quran/quran.com-images/contents/res/fonts')
             if x['type'] == 'file' and x['name'].upper().endswith('.TTF')]
    with ThreadPoolExecutor(12) as ex:
        list(ex.map(lambda x: download('quran/quran.com-images', x['sha'], x['size'],
                                       os.path.join(D, 'fonts', x['name'])), fonts))
    print('ok fonts', len(fonts))


if __name__ == '__main__':
    main()
