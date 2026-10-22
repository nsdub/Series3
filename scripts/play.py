#!/usr/bin/env python3
"""Google Play from the command line, through the Play Developer API.

Copied from 3 Seconds. Runs as Citrus's Play service account,
play-publisher@three-seconds.iam.gserviceaccount.com, by impersonation: no key
file. Your gcloud login needs the Token Creator role on that account, and the
account needs access to this app in Play Console (Users and permissions).

  scripts/play.py status                  tracks and their releases
  scripts/play.py listing                 text, contact details, icon and
                                          feature graphic from docs/store
  scripts/play.py screenshots [DIR]       replaces the phone screenshots with
                                          DIR/*.png (default the store set)
  scripts/play.py bundle [AAB] [TRACK]    uploads a bundle (default the
                                          release build) and releases it to
                                          TRACK (default internal)
  scripts/play.py release CODE [TRACK]    releases an uploaded version code
                                          to TRACK (default production)
"""
import json
import pathlib
import re
import subprocess
import sys
import urllib.error
import urllib.request

PACKAGE = 'app.series3examprep'
ACCOUNT = 'play-publisher@three-seconds.iam.gserviceaccount.com'
LANGUAGE = 'en-US'
ROOT = pathlib.Path(__file__).resolve().parents[1]
LISTING = ROOT / 'docs/store/play-listing.md'
GRAPHICS = ROOT / 'docs/store/screenshots/play'
ICON = ROOT / 'assets/play-icon-512.png'
AAB = ROOT / 'android/app/build/outputs/bundle/release/app-release.aab'
API = f'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PACKAGE}'
UPLOAD = f'https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/{PACKAGE}'

_token = None


def token():
    global _token
    if _token is None:
        _token = subprocess.run(
            ['gcloud', 'auth', 'print-access-token', f'--impersonate-service-account={ACCOUNT}',
             '--scopes=https://www.googleapis.com/auth/androidpublisher'],
            check=True, capture_output=True, text=True).stdout.strip()
    return _token


def call(method, url, body=None, data=None, content_type='application/json'):
    if body is not None:
        data = json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header('Authorization', f'Bearer {token()}')
    if data is not None:
        req.add_header('Content-Type', content_type)
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raise PlayError(f'{method} {url}\n{e.code}: {e.read().decode()}') from None


class PlayError(Exception):
    pass


class Edit:
    """One edit: everything in it lands together on commit, or not at all."""

    def __init__(self, commit=True):
        self.commit = commit

    def __enter__(self):
        self.id = call('POST', f'{API}/edits', data=b'')['id']
        self.url = f'{API}/edits/{self.id}'
        self.upload = f'{UPLOAD}/edits/{self.id}'
        return self

    def __exit__(self, kind, *_):
        if kind is None and self.commit:
            call('POST', f'{self.url}:commit', data=b'')
            print('committed')
        else:
            # Play may already have dropped the edit; the error that got us
            # here is the one worth seeing.
            try:
                call('DELETE', self.url)
            except PlayError:
                pass


def sections():
    """The listing file's '## Heading' sections, keyed by heading without the limit."""
    out, name = {}, None
    for line in LISTING.read_text().splitlines():
        if line.startswith('## '):
            name = re.sub(r'\s*\(\d+\)$', '', line[3:]).strip()
            out[name] = []
        elif name:
            out[name].append(line)
    return {k: '\n'.join(v).strip() for k, v in out.items()}


def field(text, label):
    m = re.search(rf'^- {label}: (.+)$', text, re.M)
    return m.group(1).strip() if m else None


def replace_images(edit, kind, paths):
    call('DELETE', f'{edit.url}/listings/{LANGUAGE}/{kind}')
    for p in paths:
        call('POST', f'{edit.upload}/listings/{LANGUAGE}/{kind}?uploadType=media',
             data=p.read_bytes(), content_type='image/png')
        print(f'{kind}: {p.name}')


def listing():
    """Three edits, so a refusal names the part it refuses."""
    s = sections()
    title, short, full = s['App name'], s['Short description'], s['Full description']
    assert len(title) <= 30 and len(short) <= 80 and len(full) <= 4000, 'over a Play limit'
    contact = s['Contact details']
    assert 'CONTACT_EMAIL' not in contact, 'fill in the contact email first'
    print('text:')
    with Edit() as e:
        call('PUT', f'{e.url}/listings/{LANGUAGE}', {
            'language': LANGUAGE, 'title': title, 'shortDescription': short, 'fullDescription': full,
        })
        print(f'  {title} / {len(short)} / {len(full)} characters')
    print('graphics:')
    with Edit() as e:
        replace_images(e, 'icon', [ICON])
        replace_images(e, 'featureGraphic', [GRAPHICS / 'feature-graphic.png'])
    print('contact details:')
    with Edit() as e:
        call('PATCH', f'{e.url}/details', {
            'defaultLanguage': LANGUAGE,
            'contactEmail': field(contact, 'Email'),
            'contactWebsite': field(contact, 'Website'),
        })


def screenshots(folder=GRAPHICS):
    paths = sorted(p for p in pathlib.Path(folder).glob('*.png') if p.name != 'feature-graphic.png')
    assert 2 <= len(paths) <= 8, 'Play takes 2 to 8 phone screenshots'
    with Edit() as e:
        replace_images(e, 'phoneScreenshots', paths)


def bundle(path=AAB, track='internal'):
    with Edit() as e:
        b = call('POST', f'{e.upload}/bundles?uploadType=media',
                 data=pathlib.Path(path).read_bytes(), content_type='application/octet-stream')
        code = b['versionCode']
        print(f'bundle: version code {code}')
        call('PUT', f'{e.url}/tracks/{track}', {
            'track': track,
            'releases': [{'versionCodes': [str(code)], 'status': 'completed'}],
        })
        print(f'{track}: version code {code}')


def release(code, track='production', notes='First release.', status='completed'):
    """Releases an already uploaded version code to TRACK, in full. An app
    never published accepts only status 'draft'; finish it in Play Console."""
    with Edit() as e:
        call('PUT', f'{e.url}/tracks/{track}', {
            'track': track,
            'releases': [{
                'versionCodes': [str(code)],
                'status': status,
                'releaseNotes': [{'language': LANGUAGE, 'text': notes}],
            }],
        })
        print(f'{track}: version code {code}')


def status():
    with Edit(commit=False) as e:
        for t in call('GET', f'{e.url}/tracks').get('tracks', []):
            for r in t.get('releases', []):
                print(f"{t['track']}: {r.get('name', '')} {r.get('versionCodes', [])} {r['status']}")


if __name__ == '__main__':
    cmd, *args = sys.argv[1:] or ['status']
    try:
        {'status': status, 'listing': listing, 'screenshots': screenshots, 'bundle': bundle, 'release': release}[cmd](*args)
    except PlayError as e:
        sys.exit(str(e))
