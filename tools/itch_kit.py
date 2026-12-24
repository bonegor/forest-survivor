"""Assemble the local upload sheet. No itch.io account, network or credentials."""
from base64 import b64encode
from html import escape
from pathlib import Path
import re
import shutil

# The copy is deliberately limited to headings, paragraphs, lists, emphasis
# and HTTPS links. Produce fragments for itch's HTML editor, never a full page.
def store_html(text):
    def inline(line):
        line = escape(line, quote=False)
        line = re.sub(r'\[([^]]+)\]\((https://[a-zA-Z0-9._/#-]+)\)', r'<a href="\2">\1</a>', line)
        line = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', line)
        return re.sub(r'\*([^*]+)\*', r'<em>\1</em>', line)

    parts = []
    for block in text.strip().split('\n\n'):
        if block.startswith('# '):
            continue  # The title has a field of its own.
        if block.startswith('## '):
            parts.append('<h2>' + inline(block[3:]) + '</h2>')
        elif block.startswith('- '):
            parts.append('<ul>\n' + '\n'.join('<li>' + inline(row[2:]) + '</li>' for row in block.splitlines()) + '\n</ul>')
        else:
            parts.append('<p>' + inline(block) + '</p>')
    return '\n'.join(parts) + '\n'


def descriptions():
    full = Path('release/store-copy.md').read_text(encoding='utf-8')
    story, rest = full.split('## Free demo\n\n')
    demo, rest = rest.split('## Windows download\n\n')
    _, notes = rest.split('## Before playing\n\n')
    web = """## Playing in your browser

Click inside the game for sound. Progress saves in this browser when storage is available. If you see a session-only warning, use **Save to File** on the results screen before leaving. **Options → Save File** keeps a backup of your profile, restores it and moves it to another browser or the Windows game.

"""
    about = '## Before playing\n\n' + notes
    trial = '## Play the free demo\n\n' + demo + web + '## In the full game\n\n' + story.split('\n\n', 1)[1]
    return {key: store_html(text) for key, text in {
        'windows': full, 'browser': story + web + about, 'demo': trial + about,
    }.items()}


def build_launch(dist, sha):
    # This directory can be moved to another computer as a unit.
    root = dist / 'itch-launch'
    if root.is_symlink() or root.resolve().parent != dist.resolve():
        raise ValueError('Unexpected output directory')
    root.mkdir(exist_ok=True)
    kit = dist / 'press-kit'
    sheet = Path('release/launch.html').read_text(encoding='utf-8')

    def target(name):
        p = root / name
        if not p.resolve().is_relative_to(root.resolve()) or p.is_symlink():
            raise ValueError(p)
        p.parent.mkdir(parents=True, exist_ok=True)
        return p

    def copy(src, name, digest=None):
        out = target(name)
        digest = digest or sha(src)
        if not out.exists() or sha(out) != digest:
            shutil.copyfile(src, out)
            if sha(out) != digest:
                raise ValueError(out)

    checks = []
    for edition, suffix in [('WIN', 'windows-x64'), ('TRIAL', 'demo-windows-x64'),
                            ('WEB', 'itch'), ('DEMO', 'demo-itch'), ('PRESS', 'press-kit')]:
        path = dist / ('forest-survivor-' + suffix + '.zip')
        name = path.name
        checksum = Path(str(path) + '.sha256').read_text(encoding='ascii').strip()
        digest = checksum.split()[0]
        if checksum != f'{digest}  {name}' or sha(path) != digest:
            raise ValueError(path)
        copy(path, name, digest)
        checks.append(checksum)
        sheet = sheet.replace('@@' + edition + '@@', f'{path.stat().st_size/1e6:.1f} MB')
    target('SHA256SUMS.txt').write_text('\n'.join(checks) + '\n', encoding='ascii', newline='\n')
    for key, html in descriptions().items():
        copy(kit / ('listing-' + key + '.html'), 'Store/listing-' + key + '.html')
        sheet = sheet.replace('@@' + key.upper() + '_COPY@@', html)
    for name in ('captions.md', 'store-copy.md', 'cover.png', 'trailer-poster.png', 'share.png',
                 'forest-survivor.mp4', 'forest-survivor.vtt'):
        copy(kit / name, 'Store/' + name)
    # file:// isolates sibling files in Chrome. Keep the uploadable VTT and
    # embed identical cues in this offline player so captions can load there.
    vtt = (kit / 'forest-survivor.vtt').read_bytes()
    sheet = sheet.replace('@@TRACK@@', 'data:text/vtt;base64,' + b64encode(vtt).decode('ascii'))
    rows = (kit / 'captions.md').read_text(encoding='utf-8').splitlines()
    shots = sorted((kit / 'screenshots').glob('*.png'))
    if len(shots) != 10:
        raise ValueError('Expected ten stills')
    gallery = []
    for i, src in enumerate(shots, 1):
        key = f'{i:02} · '
        name, desc = next(row.strip('| ').split(' | ') for row in rows if row.startswith('| ' + key))
        if not src.name.startswith(f'{i:02}-'):
            raise ValueError(src)
        copy(src, 'Store/' + src.name)
        gallery.append(f'<figure><a href="Store/{src.name}"><img width="1920" height="1080" alt="{escape(desc)}" '
                       f'src="Store/{src.name}" loading="lazy"></a><figcaption>{escape(name)} '
                       f'<button type="button" data-alt>Copy alt text</button></figcaption></figure>')
    sheet = sheet.replace('@@GALLERY@@', '\n'.join(gallery))
    if '@@' in sheet:
        raise ValueError('Unfilled field in launch sheet')
    target('index.html').write_text(sheet, encoding='utf-8', newline='\n')
    print('Local publishing kit:', root / 'index.html')
