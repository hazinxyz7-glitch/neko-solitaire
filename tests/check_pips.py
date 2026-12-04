"""案件023 第7版ベース：A〜10の中央マーク自動確認とスクリーンショット作成。
使い方: python3 check_pips.py <アプリのフォルダ> <出力フォルダ>
"""
import json, sys, threading, functools, http.server, socketserver, os
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np

APP, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
SUITS = ['♠', '♥', '♦', '♣']
FACE = {1: 'A', 11: 'J', 12: 'Q', 13: 'K'}
cid = lambda s, r: s * 13 + r - 1

# 盤面：列0〜3＝A〜10の全40枚（赤黒交互の降順で重ねる）、列4〜6＝J・Q・Kの猫札と裏向き札
def col(start_suits):
    return [cid(start_suits[(10 - r) % 2], r) for r in range(10, 0, -1)]
cols = [col([0, 1]), col([1, 0]), col([3, 2]), col([2, 3])]
cats = [cid(s, r) for r in (13, 12, 11) for s in range(4)]
cols += [cats[0:4], cats[4:8], cats[8:12]]
hidden = [0, 0, 0, 0, 1, 1, 2]
g = dict(mode=1, t=cols, hidden=hidden, f=[[], [], [], []], stock=[], w=[], moves=0,
         id='pip-test', kind='verified', diff='normal', elapsed=0)
STATE = json.dumps(dict(g=g, history=[], record={}, auto=False, sfx=False))

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=APP))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'

MEASURE = """() => {
  const out = [];
  const band = parseFloat(getComputedStyle(document.querySelector('#board')).getPropertyValue('--band'));
  for (const el of document.querySelectorAll('#board .card[data-c]:not(.back)')) {
    const c = +el.dataset.c, r = c % 13 + 1; if (r > 10) continue;
    const cr = el.getBoundingClientRect();
    const label = el.querySelector(':scope>span:first-child').getBoundingClientRect();
    const pips = [...el.querySelectorAll('.pips .pp')].map(p => {
      const b = p.querySelector('path').getBoundingClientRect(); return {l:b.left,t:b.top,r:b.right,b:b.bottom}});
    // 手前の札に覆われているか：各マークの中心で一番上にある要素を調べる
    const covered = pips.map(p => {
      const x=(p.l+p.r)/2, y=(p.t+p.b)/2, hit=document.elementFromPoint(x,y);
      const hc = hit && hit.closest('.card'); return hc ? hc !== el : true });
    const next = el.nextElementSibling && el.nextElementSibling.classList.contains('card') ? el.nextElementSibling.getBoundingClientRect() : null;
    out.push({c, r, s: Math.floor(c/13), card:{l:cr.left,t:cr.top,r:cr.right,b:cr.bottom,w:cr.width,h:cr.height},
      label:{l:label.left,t:label.top,r:label.right,b:label.bottom},
      labelText: el.querySelector(':scope>span:first-child').textContent,
      labelFont: parseFloat(getComputedStyle(el).fontSize),
      pips, covered, nextTop: next ? next.top : null, band, inPipSpan: el.querySelectorAll('.pips').length});
  }
  return out;
}"""

def overlap(a, b, eps=0.01):
    return a['l'] < b['r'] - eps and b['l'] < a['r'] - eps and a['t'] < b['b'] - eps and b['t'] < a['b'] - eps

def count_blobs(img, card, label_bottom, red):
    """画像から中央マークの塊を数える（DOMとは独立の確認）。左上の数字の行は除く。"""
    a = np.asarray(img.convert('RGB')).astype(int)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    if red: m = (R > 110) & (G < 90) & (B < 110) & (R - G > 60)
    else:   m = (R < 90) & (G < 90) & (B < 100)
    h, w = m.shape
    top = int(np.ceil(label_bottom)) + 1
    m[:top, :] = False
    k = 12; m[:, :k] = False; m[:, w-k:] = False; m[h-k:, :] = False
    seen = np.zeros_like(m); n = 0
    for y in range(h):
        for x in range(w):
            if m[y, x] and not seen[y, x]:
                stack = [(y, x)]; seen[y, x] = True; size = 0
                while stack:
                    cy, cx = stack.pop(); size += 1
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy+dy, cx+dx
                            if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not seen[ny, nx]:
                                seen[ny, nx] = True; stack.append((ny, nx))
                if size >= 4: n += 1
    return n

report = {}
with sync_playwright() as p:
    br = p.chromium.launch()
    for W in (320, 390):
        ctx = br.new_context(viewport={'width': W, 'height': 780}, device_scale_factor=3, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        pg.add_init_script(f"localStorage.setItem('neko023.v1', {json.dumps(STATE)})")
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_selector('#board .card'); pg.wait_for_timeout(400)
        data = pg.evaluate(MEASURE)
        problems = []
        seen = set()
        for d in data:
            name = SUITS[d['s']] + FACE.get(d['r'], str(d['r']))
            seen.add(d['c'])
            if len(d['pips']) != d['r']: problems.append(f'{name}: DOMのマーク数 {len(d["pips"])}')
            if d['inPipSpan'] != 1: problems.append(f'{name}: 中央マーク領域が{d["inPipSpan"]}個')
            ps = d['pips']
            for i in range(len(ps)):
                for j in range(i+1, len(ps)):
                    if overlap(ps[i], ps[j]): problems.append(f'{name}: マーク{i}と{j}が重なる')
                q = ps[i]; c = d['card']
                if q['l'] < c['l'] or q['r'] > c['r'] or q['b'] > c['b']: problems.append(f'{name}: マークが札の外にはみ出す')
                if q['t'] < c['t'] + d['band'] + 0.5: problems.append(f'{name}: マークが露出帯に入る')
                if overlap(q, d['label']): problems.append(f'{name}: マークが左上の数字に重なる')
            if d['nextTop'] is not None:
                if not all(d['covered']): problems.append(f'{name}: 奥の札の中央マークが手前に見える')
                if abs((d['nextTop'] - d['card']['t']) - d['band']) > 0.6: problems.append(f'{name}: 露出帯の幅がずれている')
                if d['label']['b'] > d['nextTop'] + 0.5: problems.append(f'{name}: 露出帯で数字が隠れる')
        if len(seen) != 40: problems.append(f'A〜10の札が{len(seen)}種類しか表示されていない')

        # 画像からの独立確認：40枚を1枚ずつ、重なりのない状態で撮って塊を数える
        blob = {}
        single = pg.evaluate("""() => { const pile=document.querySelector('.pile[data-k=w]'); return pile.getBoundingClientRect().toJSON() }""")
        for s in range(4):
            for r in range(1, 11):
                c = cid(s, r)
                pg.evaluate("""(c) => { const src=document.querySelector(`.card[data-c="${c}"]`);
                  let host=document.getElementById('solo'); if(!host){host=document.createElement('div');host.id='solo';
                  host.className='pile';host.style.cssText='position:fixed;left:8px;top:8px;width:'+document.querySelector('.pile[data-k=w]').getBoundingClientRect().width+'px;z-index:99';
                  document.querySelector('#board').append(host)}
                  host.replaceChildren(src.cloneNode(true)); host.firstChild.style.top='0px'; host.firstChild.classList.remove('sel') }""", c)
                el = pg.locator('#solo .card')
                path = os.path.join(OUT, f'_solo.png'); el.screenshot(path=path)
                lb = pg.evaluate("""() => { const c=document.querySelector('#solo .card').getBoundingClientRect(), l=document.querySelector('#solo .card>span').getBoundingClientRect(); return (l.bottom-c.top) }""")
                img = Image.open(path)
                n = count_blobs(img, None, lb * 3, s in (1, 2))
                blob[SUITS[s] + FACE.get(r, str(r))] = n
                if n != r: problems.append(f'{SUITS[s]}{FACE.get(r, r)}: 画像上のマーク数 {n}')
        os.remove(os.path.join(OUT, '_solo.png'))
        pg.evaluate("() => document.getElementById('solo').remove()")

        # スクリーンショット：10の札全体（4スート、重なりなし）と、重なった盤面
        pg.evaluate("""() => { const host=document.createElement('div'); host.id='tens';
          const w=document.querySelector('.pile[data-k=w]').getBoundingClientRect().width;
          host.style.cssText=document.querySelector('#board').style.cssText+';position:fixed;left:0;top:0;display:flex;gap:10px;padding:12px;background:#0f3d33;z-index:99';
          for (const c of [9,22,35,48]) { const p=document.createElement('div'); p.className='pile'; p.style.width=w+'px';
            const k=document.querySelector(`.card[data-c="${c}"]`).cloneNode(true); k.style.top='0px'; p.append(k); host.append(p) }
          document.body.append(host) }""")
        pg.locator('#tens').screenshot(path=os.path.join(OUT, f'{W}px_10の札全体.png'))
        pg.evaluate("() => document.getElementById('tens').remove()")
        pg.locator('main').screenshot(path=os.path.join(OUT, f'{W}px_札が重なった状態.png'))

        m = data[0]
        report[W] = dict(problems=problems, errors=errs, blob=blob, cards=len(seen),
                         card_px=[round(m['card']['w'], 1), round(m['card']['h'], 1)], band_px=round(m['band'], 1),
                         label_font_px=m['labelFont'],
                         pip_px=round(next(d for d in data if d['r'] == 10)['pips'][0]['r'] - next(d for d in data if d['r'] == 10)['pips'][0]['l'], 1))
        ctx.close()
    br.close()
srv.shutdown()
print(json.dumps(report, ensure_ascii=False, indent=1))
ok = all(not v['problems'] and not v['errors'] for v in report.values())
print('合格' if ok else '不合格')
sys.exit(0 if ok else 1)
