#!/usr/bin/env python3
"""Re-check the pages the ca-* cards could not read, and Nunavut's medical travel policy review.

  python3 scripts/recheck-walled.py [--since YYYYMMDD]     (needs pypdf for the Hansard part)

Reads only: plain requests, no wall is got around. "WALLED"/"DOWN" = still unread. "LOADED" = read it by hand
before adding anything to a card. "CHANGED" = a cited source differs from the reading the card rests on.
"""
import hashlib, io, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'
NU = 'https://assembly.nu.ca'
WALLED = [
    'https://www1.gnb.ca/0217/SurgicalWaitTimes/',
    'https://www1.gnb.ca/0217/SurgicalWaitTimes/BeInformed/02-e.aspx',
    'https://www.princeedwardisland.ca/en/information/health-pei/wait-times',
    'https://services.princeedwardisland.ca/en/service/request-access-or-disclose-personal-health-information',
    'https://yukon.ca/en/medical-travel-yukon-insured-health-simple-guide',
    'https://yukon.ca/en/learn-about-coverage-medical-travel-costs',
    'https://open.yukon.ca/',
    'https://www.gov.nu.ca/en/health/policies-legislations',
]
CITED = {
    'https://www.gov.nu.ca/sites/default/files/documents/2024-01/Medical%20Travel%20Clients%20-%20ENG.pdf': '50c0c0ea596aebff19ba03097b79615a',
    NU + '/sites/default/files/2025-09/TD-454-6%282%29-EN-Medical%20Travel%20Policy%20Review%20WWH.pdf': 'a196d2dcee31917706864c414fd87abd',
    NU + '/sites/default/files/2026-06/20260603_Blues_English_0.pdf': 'e4b252b6503e788c839e49f21e55fcde',
}


def get(url):
    r = subprocess.run(['curl', '-sL', '-m', '40', '-A', UA, '-w', '\n%{http_code}', url], capture_output=True)
    body, _, code = r.stdout.rpartition(b'\n')
    return code.decode(), body


def wall(url):
    code, body = get(url)
    if re.search(rb'Radware|perfdrive|Quick security check|Just a moment', body):
        return f'WALLED {code} {url}'
    return f'{"LOADED" if code == "200" else "DOWN"} {code} {url}'


def cited(item):
    code, body = get(item[0])
    same = hashlib.md5(body).hexdigest() == item[1]
    return f'{"same" if same else "CHANGED" if code == "200" else "DOWN"} {code} {item[0]}'


def hansard(path):
    import pypdf
    try:
        t = ' '.join(p.extract_text() or '' for p in pypdf.PdfReader(io.BytesIO(get(NU + path)[1])).pages)
    except Exception as e:
        return [f'UNREAD {path}: {e}']
    t = re.sub(r'\s+', ' ', t)
    return [f'{path.split("/")[-1]}: …{t[max(0, m.start() - 200):m.end() + 300]}…' for m in re.finditer(r'medical travel policy', t, re.I)]


if __name__ == '__main__':
    since = sys.argv[sys.argv.index('--since') + 1] if '--since' in sys.argv else '20261106'
    with ThreadPoolExecutor(5) as pool:
        print(*pool.map(wall, WALLED), *pool.map(cited, CITED.items()), sep='\n')
        _, tabled = get(NU + '/tabled-documents')
        docs = sorted(set(re.findall(r'href="([^"]*\.pdf)"', tabled.decode('utf8', 'ignore'))))
        print(f'tabled documents listed: {len(docs)}; naming medical travel:', [d for d in docs if re.search(r'medical.{0,3}travel', d, re.I)])
        code, index = get(NU + '/hansard')
        paths = sorted(p for p in set(re.findall(r'/sites/default/files/[^"]*?/\d{8}[^"]*English[^"]*\.pdf', index.decode('utf8', 'ignore')))
                       if re.search(r'/(\d{8})', p.replace('/files/', '/')).group(1) >= since)
        print(f'Hansard index {code}: {len(paths)} English transcripts since {since}')
        for hits in pool.map(hansard, paths):
            for h in hits:
                print(' ', h)
