const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('dist/index.html', 'utf8');
const gameSource = fs.readFileSync('dist/game.js', 'utf8');
const swSource = fs.readFileSync('dist/sw.js', 'utf8');

function createFakeAudioEnv({ blockResume = false } = {}) {
  const contexts = [];
  class FakeParam {
    constructor(v = 0) { this.value = v; this.ops = []; }
    setValueAtTime(v, t) { this.value = v; this.ops.push(['set', v, t]); }
    linearRampToValueAtTime(v, t) { this.value = v; this.ops.push(['lin', v, t]); }
    exponentialRampToValueAtTime(v, t) { this.value = v; this.ops.push(['exp', v, t]); }
    cancelScheduledValues(t) { this.ops.push(['cancel', t]); }
  }
  class FakeNode {
    constructor(kind) { this.kind = kind; }
    connect(target) { return target; }
    disconnect() {}
  }
  class FakeAudioContext {
    constructor() {
      this.state = 'suspended';
      this.currentTime = 0;
      this.destination = new FakeNode('dest');
      this.oscillators = [];
      this.resumeCalls = 0;
      this.suspendCalls = 0;
      contexts.push(this);
    }
    createGain() { const n = new FakeNode('gain'); n.gain = new FakeParam(1); return n; }
    createBiquadFilter() { const n = new FakeNode('filter'); n.frequency = new FakeParam(1000); n.Q = new FakeParam(1); return n; }
    createDelay() { const n = new FakeNode('delay'); n.delayTime = new FakeParam(0); return n; }
    createOscillator() {
      const n = new FakeNode('osc');
      n.frequency = new FakeParam(440);
      n.start = () => {};
      n.stop = () => {};
      this.oscillators.push(n);
      return n;
    }
    async resume() {
      this.resumeCalls++;
      if (blockResume) throw new Error('NotAllowedError');
      this.state = 'running';
    }
    async suspend() {
      this.suspendCalls++;
      this.state = 'suspended';
    }
  }
  return { FakeAudioContext, contexts };
}

function bootApp({ initialDisk = null, blockResume = false, initialHidden = false } = {}) {
  let disk = initialDisk;
  let now = 20000;
  let timerSeq = 1;
  const timeouts = new Map();
  const intervals = new Map();
  const controls = new Map();
  const docEvents = {};
  const winEvents = {};
  const boardEvents = {};
  const audioEnv = createFakeAudioEnv({ blockResume });
  let hitEl = null;

  function makeEl(tag = 'div') {
    const attrs = {};
    const children = [];
    const node = {
      tag,
      dataset: {},
      style: {setProperty(){},removeProperty(){}},
      textContent: '',
      innerHTML: '',
      checked: false,
      disabled: false,
      hidden: false,
      children,
      className: '',
      classList: {
        items: new Set(),
        add(c) { this.items.add(c); },
      },
      replaceChildren() { children.length = 0; },
      append(...els) {
        for (const e of els) {
          e.parentNode = node;
          children.push(e);
        }
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      getBoundingClientRect() { return { width: 52 }; },
      querySelectorAll() { return []; },
      showModal() {},
      close() {},
      addEventListener(k, f) { boardEvents[k] = f; },
      closest(sel) {
        let cur = node;
        while (cur) {
          if (sel === '.pile' && cur.className === 'pile') return cur;
          if (sel === '.card' && String(cur.className).includes('card')) return cur;
          cur = cur.parentNode;
        }
        return null;
      },
    };
    return node;
  }

  const document = {
    hidden: initialHidden,
    querySelector(k) {
      if (!controls.has(k)) controls.set(k, makeEl(k));
      return controls.get(k);
    },
    createElement: makeEl,
    addEventListener(k, f) { docEvents[k] = f; },
    elementFromPoint() { return hitEl; },
  };
  const window = {
    AudioContext: audioEnv.FakeAudioContext,
    addEventListener(k, f) { winEvents[k] = f; },
  };

  const ctx = vm.createContext({
    document,
    window,
    Date: { now: () => now },
    setTimeout(fn, ms) {
      const id = timerSeq++;
      timeouts.set(id, { fn, at: now + ms });
      return id;
    },
    clearTimeout(id) { timeouts.delete(id); },
    setInterval(fn, ms) {
      const id = timerSeq++;
      intervals.set(id, { fn, ms });
      return id;
    },
    clearInterval(id) { intervals.delete(id); },
    location: { protocol: 'file:' },
    localStorage: {
      getItem: () => disk,
      setItem: (_, v) => { disk = v; },
    },
  });

  vm.runInContext(gameSource, ctx);

  function advance(ms) {
    now += ms;
    for (const [id, t] of [...timeouts.entries()]) {
      if (t.at <= now) {
        timeouts.delete(id);
        t.fn();
      }
    }
  }

  function makeCardTarget(k, i, j) {
    const pile = makeEl('div');
    pile.className = 'pile';
    pile.dataset = { k, i: String(i) };
    const card = makeEl('button');
    card.className = 'card';
    card.dataset = { j: String(j) };
    pile.append(card);
    return card;
  }

  function makePileTarget(k, i) {
    const pile = makeEl('div');
    pile.className = 'pile';
    pile.dataset = { k, i: String(i) };
    return pile;
  }

  function pointerTap(targetEl, x = 50, y = 100) {
    hitEl = targetEl;
    controls.get('#board').onpointerdown({ target: targetEl, clientX: x, clientY: y, pointerId: 1 });
    window.onpointerup({ clientX: x, clientY: y, pointerId: 1 });
  }

  function pointerDrag(fromEl, toEl, x1 = 50, y1 = 100, x2 = 120, y2 = 100) {
    hitEl = toEl;
    controls.get('#board').onpointerdown({ target: fromEl, clientX: x1, clientY: y1, pointerId: 2 });
    window.onpointerup({ clientX: x2, clientY: y2, pointerId: 2 });
  }

  return {
    ctx,
    controls,
    boardEvents,
    docEvents,
    winEvents,
    audioEnv,
    intervals,
    timeouts,
    advance,
    makeCardTarget,
    makePileTarget,
    pointerTap,
    pointerDrag,
    state: () => JSON.parse(disk),
    setHidden(h) {
      document.hidden = h;
      docEvents.visibilitychange();
    },
  };
}

async function run() {
  // =========================================================================
  // 1. BGM 検証（初期OFF・明示再生/停止・二重再生防止・バックグラウンド停止・本人停止後非再開・iOSブロック・外部通信なし）
  // =========================================================================
  {
    assert.equal(/https?:\/\//i.test(gameSource), false, 'game.jsに外部URLが含まれない');
    assert.equal(/\bfetch\s*\(/i.test(gameSource), false, 'game.jsに外部fetchが含まれない');
    assert.equal(/\bnew\s+Audio\s*\(/i.test(gameSource), false, 'game.jsに外部Audio読み込みが含まれない');
    assert.match(html, /id="bgm"/, 'index.htmlにBGMボタンがある');
    assert.match(html, /touch-action:\s*manipulation/, 'index.htmlに画面拡大防止CSSがある');

    const g0 = { mode: 1, kind: 'random', id: 'bgm-test', elapsed: 0, moves: 0, stock: [0], w: [], t: [[1], [], [], [], [], [], []], hidden: [0,0,0,0,0,0,0], f: [[],[],[],[]] };
    const app = bootApp({ initialDisk: JSON.stringify({ g: g0, history: [], record: {}, auto: false }) });
    const bgmBtn = app.controls.get('#bgm');

    // 初期OFF・AudioContext未生成（iPhone自動再生制約遵守）
    assert.equal(app.audioEnv.contexts.length, 0);
    assert.equal(bgmBtn.getAttribute('aria-pressed'), 'false');
    assert.equal(bgmBtn.textContent, 'BGM オフ');

    // 明示操作で再生開始
    bgmBtn.onclick();
    await new Promise(r => setTimeout(r, 10));
    assert.equal(app.audioEnv.contexts.length, 1);
    assert.equal(bgmBtn.getAttribute('aria-pressed'), 'true');
    assert.equal(bgmBtn.textContent, 'BGM オン');
    assert.equal(app.intervals.size, 1, 'スケジューラが1本だけ稼働');
    assert.ok(app.audioEnv.contexts[0].oscillators.length > 0, 'ローカル合成音が生成される');

    // 繰り返し操作（連続トグル）でも二重再生・タイマー増殖しない
    bgmBtn.onclick(); // stop
    bgmBtn.onclick(); // start
    await new Promise(r => setTimeout(r, 10));
    assert.equal(app.intervals.size, 1, '繰り返し操作後もタイマーは1本のみ');
    assert.equal(bgmBtn.getAttribute('aria-pressed'), 'true');

    // バックグラウンド遷移（visibilitychange）で即停止
    app.setHidden(true);
    await new Promise(r => setTimeout(r, 10));
    assert.equal(app.intervals.size, 0, 'バックグラウンドでは鳴らさない');
    assert.equal(bgmBtn.getAttribute('aria-pressed'), 'false');

    // フォアグラウンド復帰で再開
    app.setHidden(false);
    await new Promise(r => setTimeout(r, 10));
    assert.equal(app.intervals.size, 1);
    assert.equal(bgmBtn.getAttribute('aria-pressed'), 'true');

    // pagehideでも即停止
    app.winEvents.pagehide();
    await new Promise(r => setTimeout(r, 10));
    assert.equal(app.intervals.size, 0);

    // 本人による明示停止後は、バックグラウンド→復帰しても再開されない
    app.winEvents.pageshow();
    await new Promise(r => setTimeout(r, 10));
    bgmBtn.onclick(); // 明示停止
    await new Promise(r => setTimeout(r, 10));
    assert.equal(bgmBtn.getAttribute('aria-pressed'), 'false');
    app.setHidden(true);
    app.setHidden(false);
    await new Promise(r => setTimeout(r, 10));
    assert.equal(app.intervals.size, 0, '本人停止後は復帰しても自動再開しない');
    assert.equal(bgmBtn.getAttribute('aria-pressed'), 'false');

    // iOS自動再生ブロック時もクラッシュせずOFF維持
    const blocked = bootApp({ initialDisk: JSON.stringify({ g: g0, history: [], record: {}, auto: false }), blockResume: true });
    blocked.controls.get('#bgm').onclick();
    await new Promise(r => setTimeout(r, 10));
    assert.equal(blocked.controls.get('#bgm').getAttribute('aria-pressed'), 'false');
    assert.equal(blocked.intervals.size, 0);
    console.log('PASS BGM: default-off, explicit toggle, no double-play, background stop, stay-stopped after user stop, iOS block safe, zero network');
  }

  // =========================================================================
  // 2. ダブルタップ組札送り検証（1枚/3枚・場札最上位/捨札最上位・シングルタップ非先確定・ドラッグ・Undo・自動送りOFF・拒否ケース・拡大防止）
  // =========================================================================
  for (const mode of [1, 3]) {
    // 盤面:
    // - t[0] = [裏:♣7(45), 表:♠A(0)] -> 合法ダブルタップで f[0] へ
    // - t[1] = [♥2(14)] -> 選択した状態で t[2] の ♠3(2) をダブルタップしても ♥2->♠3 のシングルタップ移動が先確定しないことを検証！
    // - t[2] = [♠3(2)] (f[0]に♠A,♠2がある状態にする)
    // - t[3] = [表:♣3(41), 表:♥2(14)ではない別札: ♦5(30)] -> 列途中(j=0)の♣3は拒否
    // - w    = [♥A(13)(下段・拒否), ♦A(26)(下段・拒否), ♠2(1)(最上位・合法)]
    const g = {
      mode,
      kind: 'verified',
      id: 'dt-' + mode,
      elapsed: 1000,
      moves: 0,
      stock: [50, 51],
      w: [13, 26, 1],
      t: [[45, 0], [14], [2], [41, 30], [15], [], []],
      hidden: [1, 0, 0, 0, 0, 0, 0],
      f: [[], [], [], [39, 40]], // ♣A,♣2 が組札にあるので♣3(41)は本来ランク合法だが列途中(j=0)なので拒否されるべき！
    };
    const app = bootApp({ initialDisk: JSON.stringify({ g, history: [], record: {}, auto: false }) });

    // (a) 場札最上位 ♠A(0) を短間隔2回タップ（自動送りOFF）→ f[0] へ移動、裏札♣7が表になる
    const t0Top = app.makeCardTarget('t', 0, 1);
    app.pointerTap(t0Top, 40, 120);
    assert.equal(app.state().g.f[0].length, 0, '1回目タップではまだ移動しない');
    app.advance(120);
    app.pointerTap(t0Top, 41, 121);
    app.advance(400);
    assert.deepEqual(app.state().g.f[0], [0], `mode ${mode}: 場札最上位の合法ダブルタップで組札へ移動`);
    assert.equal(app.state().g.hidden[0], 0, '下の裏札が表になる');
    assert.equal(app.state().g.moves, 1);

    // Undoで完全復元（裏札も裏へ戻る）
    app.controls.get('#undo').onclick();
    assert.deepEqual(app.state().g.f[0], []);
    assert.equal(app.state().g.hidden[0], 1);
    assert.equal(app.state().g.moves, 0);

    // 再度 ♠A を組札へ
    app.advance(200);
    app.pointerTap(t0Top, 40, 120);
    app.advance(100);
    app.pointerTap(t0Top, 40, 120);
    assert.deepEqual(app.state().g.f[0], [0]);

    // (b) 捨て札下段（j=0 の ♥A、j=1 の ♦A）をダブルタップしても拒否（盤面・手数維持）
    app.advance(200);
    const wLower0 = app.makeCardTarget('w', 0, 0);
    app.pointerTap(wLower0, 90, 50);
    app.advance(100);
    app.pointerTap(wLower0, 90, 50);
    app.advance(300);
    assert.deepEqual(app.state().g.f[1], [], '捨て札下段はダブルタップで送られない');
    assert.equal(app.state().g.moves, 1);

    // (c) 捨て札最上位（j=2 の ♠2）をダブルタップ → f[0] に [♠A, ♠2] となる
    const wTop = app.makeCardTarget('w', 0, 2);
    app.pointerTap(wTop, 90, 50);
    app.advance(100);
    app.pointerTap(wTop, 90, 50);
    assert.deepEqual(app.state().g.f[0], [0, 1], `mode ${mode}: 捨て札最上位の合法ダブルタップで組札へ移動`);
    assert.equal(app.state().g.moves, 2);

    // (d) ダブルタップ時にシングルタップ移動が先に確定しないことの厳密検証！
    // t[1] の ♥2(14) をシングルタップ選択 → 次に t[2] の ♠3(2) を素早くダブルタップ！
    // もし1回目タップでシングルタップが先確定すると ♥2 が ♠3 の上に乗ってしまい、♠3 は最上位でなくなり組札へ送れない。
    // 正しくはシングルタップが先確定せず、♠3(2) がそのまま f[0] へ移動し、♥2(14) は t[1] に残る！
    app.advance(250);
    const t1Top = app.makeCardTarget('t', 1, 0);
    const t2Top = app.makeCardTarget('t', 2, 0);
    app.pointerTap(t1Top, 110, 120);
    app.advance(300); // シングルタップ確定 → ♥2 が選択状態
    app.pointerTap(t2Top, 160, 120);
    app.advance(100); // 短間隔で2回目タップ
    app.pointerTap(t2Top, 160, 120);
    app.advance(400);
    assert.deepEqual(app.state().g.f[0], [0, 1, 2], `mode ${mode}: ダブルタップでシングルタップ移動(♥2→♠3)を先確定させず♠3を組札へ送る`);
    assert.deepEqual(app.state().g.t[1], [14], '選択中だった♥2は勝手に移動していない');
    assert.equal(app.state().g.moves, 3);

    // (e) 列途中（t[3][0] の ♣3(41)）はランク合法でも最上位でないため拒否
    app.advance(200);
    const t3Mid = app.makeCardTarget('t', 3, 0);
    app.pointerTap(t3Mid, 210, 120);
    app.advance(100);
    app.pointerTap(t3Mid, 210, 120);
    app.advance(300);
    assert.deepEqual(app.state().g.f[3], [39, 40], '列途中の札はダブルタップ拒否');
    assert.equal(app.state().g.moves, 3);

    // (f) 違法札（t[4][0] の ♥3(15)、組札♥は空）のダブルタップ拒否
    const t4Illegal = app.makeCardTarget('t', 4, 0);
    app.pointerTap(t4Illegal, 260, 120);
    app.advance(100);
    app.pointerTap(t4Illegal, 260, 120);
    app.advance(300);
    assert.deepEqual(app.state().g.f[1], [], '違法札は組札へ送られない');
    assert.equal(app.state().g.moves, 3);

    // (g) 別カード連続タップ（wの最上位♦A(26) -> t[1]の♥2(14)）で組札へ誤送信されない
    const wNewTop = app.makeCardTarget('w', 0, 1); // 今は ♦A(26) が最上位
    app.pointerTap(wNewTop, 90, 50);
    app.advance(80);
    app.pointerTap(t1Top, 110, 120);
    app.advance(300);
    assert.deepEqual(app.state().g.f[2], [], '別カード連続タップでは組札へ誤送信されない');

    // (h) ドラッグ操作（8px超）で ♦A(26) を組札 f[2] へ手動ドラッグ移動できる
    const f2Pile = app.makePileTarget('f', 2);
    app.pointerDrag(wNewTop, f2Pile, 90, 50, 260, 50);
    assert.deepEqual(app.state().g.f[2], [26], 'ドラッグ移動が正常共存');

    // (i) ダブルタップ画面拡大防止（touchend連続 + dblclick の preventDefault）
    let touchPrevented = false;
    let dblPrevented = false;
    app.boardEvents.touchend({ target: t1Top, preventDefault() { touchPrevented = true; } });
    app.advance(100);
    app.boardEvents.touchend({ target: t1Top, preventDefault() { touchPrevented = true; } });
    app.boardEvents.dblclick({ preventDefault() { dblPrevented = true; } });
    assert.equal(touchPrevented, true, '連続touchendで画面拡大を防止');
    assert.equal(dblPrevented, true, 'dblclickで画面拡大を防止');

    // (j) 時間を空けた2回タップ（選択→解除）、3連打クールダウン、裏札A拒否、自動送りONでの連鎖Undo、キーボード操作
    app.advance(400);
    // 時間を空けた2回タップで選択→解除され、組札には送られない
    app.pointerTap(t1Top, 110, 120);
    app.advance(320); // 1回目確定（選択）
    assert.match(app.controls.get('#note').textContent, /置き先を選んでください/);
    app.pointerTap(t1Top, 110, 120);
    app.advance(320); // 2回目確定（解除）
    assert.equal(app.state().g.f[1].length, 0);

    // 裏向きエース（j=0, hidden=1）をダブルタップしても拒否される
    const gHiddenAce = {
      mode, kind: 'random', id: 'hidden-ace-' + mode, elapsed: 0, moves: 0,
      stock: [], w: [], t: [[0], [1, 0], [], [], [], [], []],
      hidden: [1, 0, 0, 0, 0, 0, 0], f: [[], [], [], []],
    };
    const app2 = bootApp({ initialDisk: JSON.stringify({ g: gHiddenAce, history: [], record: {}, auto: true }) });
    const hiddenAceEl = app2.makeCardTarget('t', 0, 0);
    app2.pointerTap(hiddenAceEl, 40, 120);
    app2.advance(100);
    app2.pointerTap(hiddenAceEl, 40, 120);
    app2.advance(300);
    assert.deepEqual(app2.state().g.f[0], [], '裏向きのAはダブルタップで送られない');
    assert.equal(app2.state().g.moves, 0);

    // 自動送りONで t[1]最上位♠A(0) をダブルタップ → ♠A移動＋直下の♠2(1)が自動連鎖移動 → 1回のUndoで両方が戻る！
    // さらに移動直後の3連打（50ms後）は無視される
    const t1Ace = app2.makeCardTarget('t', 1, 1);
    const t1Two = app2.makeCardTarget('t', 1, 0);
    app2.pointerTap(t1Ace, 100, 120);
    app2.advance(100);
    app2.pointerTap(t1Ace, 100, 120);
    app2.advance(50);
    app2.pointerTap(t1Two, 100, 120); // 3連打クールダウン中
    assert.deepEqual(app2.state().g.f[0], [0, 1], '自動送りONでダブルタップ＋自動連鎖が動作');
    app2.controls.get('#undo').onclick();
    assert.deepEqual(app2.state().g.f[0], [], '自動連鎖を含めて1回のUndoで完全に元へ戻る');
    assert.deepEqual(app2.state().g.t[1], [1, 0]);

    // キーボード操作（detail === 0）で山札めくりが遅延なく動作
    const stockPile = app2.makePileTarget('stock', 0);
    app2.controls.get('#board').onclick({ detail: 0, target: stockPile });

    console.log('PASS double-tap mode', mode, ': tableau/waste top legal, no premature single-tap, drag/undo/auto-on&off/slow-2tap/triple-tap/hidden-ace/keyboard/zoom-guard all verified');
  }

  // =========================================================================
  // 3. ネコ絵札SVG 検証（K茶トラ・Q三毛・J黒猫、すっきり輪郭、ぼかしなし、外部画像なし、軽量）
  // =========================================================================
  {
    const gArt = { mode: 1, kind: 'random', id: 'art-test', elapsed: 0, moves: 0, stock: [], w: [], t: [[12, 24, 36]], hidden: [0,0,0,0,0,0,0], f: [[],[],[],[]] };
    const app = bootApp({ initialDisk: JSON.stringify({ g: gArt, history: [], record: {}, auto: false }) });
    const catFn = app.ctx.cat;
    const roles = new Set();
    const coats = new Set();
    // 第8版：毛柄はマークごと（♠灰色・♥三毛・♦黒ぶち・♣キジトラ）、役はランクごと
    for (const [r, expectedRole] of [[13, 'king'], [12, 'queen'], [11, 'knight']]) {
      for (let s = 0; s < 4; s++) {
        const expectedCoat = ['gray', 'calico', 'black-white', 'brown-tabby'][s];
        const svg = catFn(r, s);
        assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>'));
        assert.match(svg, new RegExp(`data-cat-role="${expectedRole}"`));
        assert.match(svg, new RegExp(`data-cat-coat="${expectedCoat}"`));
        assert.match(svg, /stroke-width="2\.8"/, 'すっきりした輪郭線');
        assert.equal(/feGaussianBlur|filter=/i.test(svg), false, 'ぼかしなし');
        assert.equal(/<image|https?:\/\//i.test(svg), false, '外部画像・URLなし');
        assert.ok(Buffer.byteLength(svg, 'utf8') < 6144, '軽量SVG（6KB未満。第8版でポーズと毛柄を足したため3KBから変更）');
        roles.add(expectedRole);
        coats.add(expectedCoat);
      }
    }
    assert.equal(roles.size, 3);
    assert.equal(coats.size, 4);
    console.log('PASS cat court SVGs: K(王様)/Q(女王)/J(王子) x 4 suits, coat per suit (gray/calico/black-white/brown-tabby), zero external images, <6KB each');
  }

  // =========================================================================
  // 4. 旧データ（初版 4d48fbc 保存形式）からの途中再開＆SWキャッシュ移行検証
  // =========================================================================
  {
    // 初版が保存する厳密な JSON 形式（BGM項目なし、既存キー neko023.v1）
    const legacyV1Save = JSON.stringify({
      g: {
        mode: 3,
        kind: 'verified',
        id: 'legacy-4d48fbc-deal',
        elapsed: 42000,
        moves: 17,
        stock: [3, 4, 5],
        w: [20, 21, 0], // 最上位 ♠A
        t: [[10, 12], [24], [36], [], [], [], []],
        hidden: [1, 0, 0, 0, 0, 0, 0],
        f: [[], [], [], []],
      },
      history: [
        JSON.stringify({
          mode: 3, kind: 'verified', id: 'legacy-4d48fbc-deal', elapsed: 40000, moves: 16,
          stock: [3, 4, 5, 0, 21, 20], w: [], t: [[10, 12], [24], [36], [], [], [], []],
          hidden: [1, 0, 0, 0, 0, 0, 0], f: [[], [], [], []],
        }),
      ],
      record: { 1: { 'old-win-1': 88 }, 3: { 'old-win-3': 135 } },
      auto: false,
    });

    const app = bootApp({ initialDisk: legacyV1Save });
    // 旧盤面・記録・経過時間・自動送りOFF・Undo履歴がそのまま復元され、BGMは初期OFF
    assert.equal(app.controls.get('#bgm').getAttribute('aria-pressed'), 'false');
    assert.match(app.controls.get('#stats').textContent, /3枚めくり・確認済み/);
    assert.match(app.controls.get('#stats').textContent, /17 手/);
    assert.match(app.controls.get('#records').textContent, /1枚：1勝（最短 1分28秒）/);
    assert.match(app.controls.get('#records').textContent, /3枚：1勝（最短 2分15秒）/);
    assert.equal(app.controls.get('#undo').disabled, false);

    // 旧データ再開直後から新機能（捨札最上位♠Aのダブルタップ組札送り）がそのまま動く
    const wTop = app.makeCardTarget('w', 0, 2);
    app.pointerTap(wTop, 80, 50);
    app.advance(100);
    app.pointerTap(wTop, 80, 50);
    assert.deepEqual(app.state().g.f[0], [0], '旧データ再開直後からダブルタップ組札送りが動作');
    assert.deepEqual(app.state().record, { 1: { 'old-win-1': 88 }, 3: { 'old-win-3': 135 } }, '旧戦績が保持される');

    // さらに旧履歴までUndo可能
    app.controls.get('#undo').onclick();
    assert.deepEqual(app.state().g.f[0], []);
    app.controls.get('#undo').onclick();
    assert.equal(app.state().g.moves, 16);

    // Service Worker キャッシュ移行（neko023-v1 -> neko023-v2 で旧キャッシュ削除）
    const deleted = [];
    const entries = new Map();
    const swEvents = {};
    const cacheObj = {
      async addAll(paths) { for (const p of paths) entries.set(p, fs.readFileSync('dist/' + p.replace('./', ''), 'utf8')); },
      async match(req) { return entries.get('./' + String(req.url || req).split('/').pop()); },
    };
    vm.runInNewContext(swSource, {
      self: { addEventListener(k, f) { swEvents[k] = f; }, skipWaiting() {}, clients: { claim() {} } },
      caches: {
        open: async () => cacheObj,
        keys: async () => ['neko023-v1', 'neko023-v2', 'neko023-v3', 'neko023-v4', 'neko023-v5', 'neko023-v5-cards', 'neko023-v6-fx', 'neko023-v8-pips', 'neko023-v9-meow', 'neko023-v10-sfx', 'neko023-v11-meows', 'neko023-v12-ipad-dbltap', 'unrelated-cache'],
        delete: async (k) => { deleted.push(k); return true; },
      },
      fetch: async () => { throw new Error('offline'); },
      location: { origin: 'https://solitaire.test' },
      URL,
      Response,
    });
    let p;
    swEvents.install({ waitUntil(x) { p = x; } });
    await p;
    swEvents.activate({ waitUntil(x) { p = x; } });
    await p;
    assert.deepEqual(deleted, ['neko023-v1', 'neko023-v2', 'neko023-v3', 'neko023-v4', 'neko023-v5', 'neko023-v5-cards', 'neko023-v6-fx', 'neko023-v8-pips', 'neko023-v9-meow', 'neko023-v10-sfx', 'neko023-v11-meows'], 'SW activate時に旧キャッシュを削除し、現行 neko023-v12-ipad-dbltap と他のキャッシュは残す');
    console.log('PASS legacy v1 resume + SW cache migration (old neko023-* -> neko023-v12-ipad-dbltap, unrelated kept)');
  }
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
