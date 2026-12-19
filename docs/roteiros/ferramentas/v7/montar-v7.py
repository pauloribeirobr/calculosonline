#!/usr/bin/env python3
"""V7 (pedir demissão, acordo ou ser demitido) montada sobre a voz autoral — 19/12/2026. Não gasta crédito. A partir do montar-v5.py.

Rodar na pasta da V7:  cd ~/Vídeos/calculosonline/calculosonline-v7 && python3 -I <repo>/docs/roteiros/ferramentas/v7/montar-v7.py
Entradas: frames/ + quadros.json + marcas.json (gravar-v7.cjs), o clipe em ia/, a identidade do canal e voz/ (narrar.py com
docs/roteiros/voz/v7.json: falas/*.wav, falas.json).
Saídas: v7-tela-bruta.mp4, marcas-video.json, seg-voz/, v7-tela-voz.mp4 (sem áudio), cenas-voz.json e posicoes-voz.json
(para o mixar.py).

A voz veio ANTES da tela (o gravar-v7.cjs põe cada ação no instante da fala), então cada cena entra em velocidade normal,
do tamanho da gravação (ou segura o último quadro até a voz acabar). Abertura de 1 s depois do gancho e tela final de 10 s.
O gancho abre com 1,3 s do clipe de IA (ia/, sem o som), por cima da voz; trecho escolhido no roteiro, "Clipe de IA".
"""
import glob, json, os, shutil, subprocess

REPO = '/home/paulo/projects/next/calculosonline'
ID = f'{REPO}/docs/roteiros/identidade'
MUSICA = '/home/paulo/Vídeos/calculosonline/calculosonline-musica/calculosonline-trilha.mp3'
ENC = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '30', '-an']
OUT = 'seg-voz'
CLIPE = sorted(glob.glob('ia/hf_*.mp4'))[0]
CLIPE_DE, CLIPE_DUR = 0.8, 1.3


def run(args):
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *args], check=True)


q = json.load(open('quadros.json')); mj = json.load(open('marcas.json'))
t0 = q[0]['ts']
M = {x['nome']: round(x['epoch'] - t0, 3) for x in mj['marcas']}
json.dump(M, open('marcas-video.json', 'w'), indent=1)
if not os.path.exists('v7-tela-bruta.mp4') or os.path.getmtime('v7-tela-bruta.mp4') < os.path.getmtime('quadros.json'):
    with open('concat.txt', 'w') as f:
        for i, x in enumerate(q):
            d = (q[i + 1]['ts'] - x['ts']) if i + 1 < len(q) else (M['fim'] + t0 - x['ts'])
            f.write(f"file '{x['nome']}'\nduration {max(d, 0.001):.4f}\n")
        f.write(f"file '{q[-1]['nome']}'\n")
    run(['-f', 'concat', '-safe', '0', '-i', 'concat.txt', '-vf', 'fps=30,format=yuv420p', *ENC, 'v7-tela-bruta.mp4'])
BRUTA = 'v7-tela-bruta.mp4'
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
VOZ = json.load(open('voz/falas.json'))


def bruta(a, b, dur, saida):
    vf = (f'trim=start={a:.3f}:end={b:.3f},setpts=PTS-STARTPTS,'
          f'tpad=stop_mode=clone:stop_duration={dur:.3f},trim=duration={dur:.3f},fps=30')
    run(['-i', BRUTA, '-vf', vf, *ENC, saida])


def juntar(partes, saida):
    lista = f'{saida}.txt'
    base = os.path.dirname(lista) or '.'
    open(lista, 'w').writelines(f"file '{os.path.relpath(p, base)}'\n" for p in partes)
    run(['-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', saida])
    os.remove(lista)


def atraso(nome):
    return 0.1 if nome == '01-gancho' else 0.3


def fim_voz(nome):
    return atraso(nome) + VOZ[nome]['duracao']


ORDEM = ['01-gancho', '02-exemplo', '03-sem-justa-causa', '04-acordo', '05-pedido', '06-justa-causa',
         '07-seguro-desemprego', '08-fechamento']
CENAS = []
for i, n in enumerate(ORDEM):
    prox = ORDEM[i + 1] if i + 1 < len(ORDEM) else 'fim'
    CENAS.append((n, 'bruta', M[n], M[prox]))
    if n == '01-gancho':
        CENAS.append(('abertura', 'abertura', None, None))
CENAS.append(('tela-final', 'final', None, None))

partes, t, cenas, posicoes = [], 0.0, [], []
for i, (nome, origem, a, b) in enumerate(CENAS):
    saida = f'{OUT}/{i:02d}-{nome}.mp4'
    if origem == 'bruta':
        dur = round(max(b - a, fim_voz(nome) + 0.35), 3)
        if nome == '01-gancho':
            # Clipe de IA no lugar dos primeiros segundos da tela: 720p ampliado, 24 → 30 quadros.
            run(['-ss', f'{CLIPE_DE:.3f}', '-i', CLIPE, '-vf', f'scale=1920:1080:flags=lanczos,fps=30,trim=duration={CLIPE_DUR:.3f},'
                 'setpts=PTS-STARTPTS,format=yuv420p', *ENC, f'{OUT}/clipe.mp4'])
            bruta(a + CLIPE_DUR, b, dur - CLIPE_DUR, f'{OUT}/gancho-tela.mp4')
            juntar([f'{OUT}/clipe.mp4', f'{OUT}/gancho-tela.mp4'], saida)
        else:
            bruta(a, b, dur, saida)
        print(f'{nome:16s} bruta {b - a:5.1f}s → {dur:4.1f}s')
    elif origem == 'abertura':
        dur = 1.0
        run(['-i', f'{ID}/abertura-1s.mp4', '-vf', 'scale=1920:1080,fps=30', '-t', str(dur), *ENC, saida])
    else:
        dur = 10.0
        run(['-i', f'{ID}/tela-final-10s.mp4', '-vf', 'scale=1920:1080,fps=30', '-t', str(dur), *ENC, saida])
    if nome in VOZ:
        posicoes.append({'arquivo': f'voz/falas/{nome}.wav', 'inicio': round(t + atraso(nome), 3)})
        fv = fim_voz(nome)
        assert fv <= dur + 0.05, f'{nome}: a voz ({fv:.1f}s) passa da cena ({dur:.1f}s)'
    else:
        fv = None
    cenas.append({'cena': nome, 'inicio': round(t, 2), 'duracao': dur, 'voz_ate': None if fv is None else round(fv, 2)})
    t += dur
    partes.append(saida)

juntar(partes, 'v7-tela-voz.mp4')
json.dump(cenas, open('cenas-voz.json', 'w'), indent=1, ensure_ascii=False)
json.dump({'video': 'v7-tela-voz.mp4', 'saida': 'v7-final-voz.mp4', 'musica': MUSICA, 'falas': posicoes},
          open('posicoes-voz.json', 'w'), indent=1, ensure_ascii=False)
for c in cenas:
    print(f"  {int(c['inicio'] // 60)}:{c['inicio'] % 60:04.1f}  {c['cena']:16s} {c['duracao']:5.1f}s  voz até {c['voz_ate']}")
print(f'total {int(t // 60)}:{t % 60:04.1f}')
