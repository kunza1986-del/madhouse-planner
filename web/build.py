"""Baut den Madhouse Planner aus web/ zu einer einzigen HTML-Datei.
python3 web/build.py            -> dist/ (Web-App für GitHub Pages: index.html, sw.js, Manifest, Symbole, Schriften)
python3 web/build.py --android  -> app/src/main/assets/www/ (Android-App)
"""
import os, sys, shutil
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
rd = lambda n: open(os.path.join(here, n), encoding='utf-8').read()
s = rd('page.html').replace('/*SORT*/', rd('sortieren.js') + '\n' + rd('karte.js') + '\n' + rd('airports.js')).replace('/*APP*/', rd('main.js'))
ver = os.environ.get('GITHUB_RUN_NUMBER')
s = s.replace('__BUILD__', ('1.0.' + ver) if ver else 'dev')
android = '--android' in sys.argv
out = os.path.join(root, 'app', 'src', 'main', 'assets', 'www') if android else os.path.join(root, 'dist')
os.makedirs(os.path.join(out, 'fonts'), exist_ok=True)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(s)
for f in os.listdir(os.path.join(here, 'fonts')):
    shutil.copy(os.path.join(here, 'fonts', f), os.path.join(out, 'fonts', f))
if not android:
    for f in ('sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'):
        shutil.copy(os.path.join(here, f), os.path.join(out, f))
print(out, len(s))
