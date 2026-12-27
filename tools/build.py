# Arma la página completa desde src/ (motor + bot + interfaz en un solo HTML).
#   build/index.html    versión web (la tipografía Averia Libre viene de Google Fonts)
#   app/web/index.html  versión de las apps de Mac y Windows (todo local, anda sin internet)
# Uso: python3 tools/build.py
import pathlib, re

R = pathlib.Path(__file__).resolve().parent.parent


def body(name):
    s = (R / 'src' / name).read_text(encoding='utf-8')
    return re.sub(r'^if \(typeof module.*$', '', s, flags=re.M)


src = (R / 'src' / 'index.src.html').read_text(encoding='utf-8')
page = src.replace('/*ENGINE*/', body('engine.js')).replace('/*AI*/', body('ai.js')).replace('/*UI*/', body('ui.js'))
(R / 'build').mkdir(exist_ok=True)
(R / 'build' / 'index.html').write_text(page, encoding='utf-8')

faces = []
for w in (300, 400, 700):
    for st in ('normal', 'italic'):
        faces.append(f"@font-face{{font-family:'Averia Libre';font-style:{st};font-weight:{w};font-display:block;"
                     f"src:url(fonts/averia-libre-latin-{w}-{st}.woff2) format('woff2')}}")
offline = re.sub(r'<link rel="preconnect"[^>]*>\s*', '', page)
offline, n = re.subn(r'<link href="https://fonts\.googleapis\.com/css2\?[^"]*" rel="stylesheet">',
                     '<style>\n' + '\n'.join(faces) + '\n</style>', offline)
assert n == 1, 'no encontré el link de Google Fonts'
assert 'googleapis' not in offline and 'gstatic' not in offline
(R / 'app' / 'web' / 'index.html').write_text(offline, encoding='utf-8')
print('build/index.html y app/web/index.html listos', len(page), 'bytes')
