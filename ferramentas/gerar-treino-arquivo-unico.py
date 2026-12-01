#!/usr/bin/env python3
"""Junta o app Meu Treino (treino/) em um único arquivo: meutreino.html.

Uso:  python3 ferramentas/gerar-treino-arquivo-unico.py [--fragmento SAIDA]
  --fragmento  gera também uma versão sem <html>/<head>/<body>,
               usada para publicar como artefato no Claude.
"""
import pathlib, re, sys

raiz = pathlib.Path(__file__).resolve().parent.parent
pasta = raiz / 'treino'
html = (pasta / 'index.html').read_text(encoding='utf-8')
css = (pasta / 'treino.css').read_text(encoding='utf-8')
scripts = re.findall(r'<script src="([^"]+)"></script>', html)
js = '\n'.join((pasta / s).read_text(encoding='utf-8') for s in scripts)

html = html.replace('<link rel="stylesheet" href="treino.css">', f'<style>\n{css}\n</style>')
html = re.sub(r'\s*<script src="[^"]+"></script>', '', html)
html = html.replace('</body>', f'<script>\n{js.replace("</script", "<\\/script")}\n</script>\n</body>')
for linha in ['<link rel="manifest" href="manifest.webmanifest">', '<link rel="icon" href="icon.svg" type="image/svg+xml">', '<link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">']:
    html = html.replace(linha, '')
# no arquivo único, o link de volta aponta para o arquivo único do Meu Ano
html = html.replace("'../index.html'", "'meuano-2027.html'")

(raiz / 'meutreino.html').write_text(html, encoding='utf-8')
print('Gerado:', raiz / 'meutreino.html')

if '--fragmento' in sys.argv:
    saida = pathlib.Path(sys.argv[sys.argv.index('--fragmento') + 1])
    cabeca = re.search(r'<head>(.*?)</head>', html, re.S).group(1)
    corpo = re.search(r'<body>(.*)</body>', html, re.S).group(1)
    cabeca = re.sub(r'<meta (charset|name="viewport"|name="apple[^"]*")[^>]*>', '', cabeca)
    saida.write_text(cabeca.strip() + '\n' + corpo.strip() + '\n', encoding='utf-8')
    print('Fragmento:', saida)
