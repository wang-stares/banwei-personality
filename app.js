/* BURN 引擎 —— 无依赖，单题目流程 */
(function () {
  'use strict';
  var Q = window.QUIZ, AX = Q.axis, QS = Q.qs, N = QS.length;
  var st = { i: 0, ans: [] }, cur = null, locked = false;

  function $(s) { return document.querySelector(s); }
  function each(s, f) { [].forEach.call(document.querySelectorAll(s), f); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function show(v) {
    each('.view', function (x) { x.classList.remove('on'); });
    var el = $('#view-' + v); if (el) el.classList.add('on');
    window.scrollTo(0, 0);
  }
  function findType(code) {
    for (var i = 0; i < Q.types.length; i++) if (Q.types[i].c === code) return Q.types[i];
    var best = null, bs = -1;
    Q.types.forEach(function (t) {
      var s = 0; for (var k = 0; k < 4; k++) if (t.c[k] === code[k]) s++;
      if (s > bs) { bs = s; best = t; }
    });
    return best;
  }

  /* ——— 测试 ——— */
  function bar() {
    var p = Math.round(st.i / N * 100);
    $('#stepText').textContent = pad(Math.min(st.i + 1, N)) + ' / ' + pad(N);
    $('#pctText').textContent = p + '%';
    $('#pbar').style.width = p + '%';
  }
  function renderQ() {
    var q = QS[st.i], w = $('#qwrap');
    w.innerHTML = '<div class="qnum">Q' + pad(st.i + 1) + ' / ' + pad(N) + '</div>' +
      '<div class="qtext">' + q.t + '</div><div class="opts"></div>' +
      '<div class="qfoot"><button type="button" id="backBtn"' + (st.i ? '' : ' disabled') + '>← 上一题</button><span>按 1 / 2 / 3 也能选</span></div>';
    var box = w.querySelector('.opts');
    q.o.forEach(function (txt, k) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'opt';
      b.innerHTML = '<span class="k">' + 'ABC'[k] + '</span><span>' + txt + '</span>';
      if (st.ans[st.i] === 2 - k) b.classList.add('picked');
      b.onclick = function () { pick(k); };
      box.appendChild(b);
    });
    $('#backBtn').onclick = function () { if (st.i > 0) { st.i--; renderQ(); } };
    bar();
  }
  function pick(k) {
    if (locked) return; locked = true;
    var opts = document.querySelectorAll('.opt');
    [].forEach.call(opts, function (o) { o.classList.remove('picked'); });
    opts[k].classList.add('picked');
    st.ans[st.i] = 2 - k;
    setTimeout(function () {
      locked = false;
      st.i++;
      if (st.i >= N) { loading(); } else { renderQ(); }
    }, 200);
  }
  function loading() {
    show('loading');
    setTimeout(function () { finish(); }, 1500);
  }

  /* ——— 计分 ——— */
  function compute() {
    var s = [0, 0, 0, 0], last = [0, 0, 0, 0], code = '', dims = [];
    for (var i = 0; i < N; i++) { var a = i % 4; s[a] += st.ans[i]; }
    for (i = 16; i < N; i++) last[i % 4] = st.ans[i];
    for (i = 0; i < 4; i++) {
      var hi = s[i] >= 6 ? true : (s[i] <= 4 ? false : last[i] >= 2);
      code += hi ? AX[i].hi : AX[i].lo;
      dims.push({ p: Math.round(s[i] / 10 * 100), hi: hi });
    }
    var idx = st.ans.reduce(function (x, y) { return x + y; }, 0) / (N * 2) * 100;
    return { code: code, dims: dims, idx: Math.round(idx), type: findType(code) };
  }
  function shareText(t, r) {
    return '我的班味人格是「' + t.n + '」' + t.e + '，' + Q.metric + r.idx + '%。\n' +
      t.t + '\n' + '测一下你的：' + location.href.split('#')[0];
  }
  function finish() {
    var r = compute(); cur = r; show('result');
    history.replaceState(null, '', '#r=' + r.code);
    renderResult(r);
  }

  /* ——— 结果 ——— */
  function renderResult(r) {
    var t = r.type, d = r.dims;
    var h = '<div class="rh-label">你的班味人格 · ' + Q.code + ' / 16</div>' +
      '<div class="rh-code">' + r.code.split('').join(' · ') + '</div>' +
      '<h1 class="rh-name">' + t.n + '</h1>' +
      '<div class="rh-en">' + t.e + '</div>' +
      '<p class="rh-tag">' + t.t + '</p>' +
      '<p class="plain">' + t.q + '</p>' +
      '<div class="scorecard"><div class="scorebig"><small>' + Q.metric + '</small>' + r.idx + '%</div><div class="dims">';
    d.forEach(function (x, i) {
      h += '<div class="dim"><span>' + AX[i].ln + ' / ' + AX[i].hn + '</span><div class="dimtrack"><i class="' + (x.p >= 60 ? 'hot' : '') + '" style="width:' + Math.max(x.p, 4) + '%"></i></div><span>' + x.p + '</span></div>';
    });
    h += '</div></div>';
    h += '<div class="copy"><h3>#i — 你是怎么变成这样的</h3><p>' + t.i + '</p>' +
      '<h3>#o — 一句话说穿</h3><blockquote>' + t.o + '</blockquote>' +
      '<h3>#a — 三条不硬撑的建议</h3><ol>';
    t.a.forEach(function (x) { h += '<li>' + x + '</li>'; });
    h += '</ol></div>';
    h += '<div class="share"><h3>#发 出去</h3><div class="sharebtns">' +
      '<button class="btn primary" id="mkPoster">生成结果卡</button>' +
      '<button class="btn ghost" id="cpText">复制文案</button>' +
      '<button class="btn ghost" id="shBtn">分享给同事</button></div></div>' +
      '<div class="after"><button id="retest">重测一次</button><a href="#gallery">看看另外 15 种班味</a></div>';
    $('#resultWrap').innerHTML = h;
    $('#mkPoster').onclick = function () { poster(t, r); };
    $('#cpText').onclick = function () { copy(shareText(t, r)); };
    $('#shBtn').onclick = function () {
      if (navigator.share) navigator.share({ title: '班味耗损人格', text: shareText(t, r) }).catch(function () {});
      else copy(shareText(t, r));
    };
    $('#retest').onclick = function () { st = { i: 0, ans: [] }; history.replaceState(null, '', '#test'); show('test'); renderQ(); };
  }

  /* ——— 复制 ——— */
  function copy(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast('已复制，去发吧'); }, function () { fallback(txt); });
    } else fallback(txt);
  }
  function fallback(txt) {
    var ta = document.createElement('textarea'); ta.value = txt;
    ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta);
    ta.select(); try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta); toast('已复制，去发吧');
  }
  function toast(msg) {
    var old = $('#toast'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'toast'; d.textContent = msg;
    d.style.cssText = 'position:fixed;left:50%;bottom:44px;transform:translateX(-50%);background:#101010;color:#F2EFE6;padding:12px 20px;font-size:13px;letter-spacing:.06em;z-index:99';
    document.body.appendChild(d);
    setTimeout(function () { d.style.transition = '.3s'; d.style.opacity = '0'; }, 1300);
    setTimeout(function () { d.remove(); }, 1700);
  }

  /* ——— 海报 ——— */
  function poster(t, r) {
    var c = $('#poster'), W = 1080, H = 1440, x = c.getContext('2d');
    c.width = W; c.height = H;
    x.fillStyle = '#F2EFE6'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(16,16,16,.08)'; x.lineWidth = 1;
    for (var i = 0; i < H; i += 40) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
    x.fillStyle = '#101010'; x.fillRect(0, 0, W, 8);
    x.font = '500 26px ui-monospace, Menlo, monospace'; x.fillStyle = '#6B6A63';
    x.fillText('BURN / 班味耗损', 80, 110);
    x.fillStyle = '#FF3B1F'; x.fillRect(W - 330, 86, 250, 30);
    x.fillStyle = '#fff'; x.font = '700 20px ui-monospace, Menlo, monospace';
    x.fillText('PERSONALITY No.' + r.code, W - 322, 107);

    x.fillStyle = '#101010'; x.font = '900 92px "PingFang SC","Microsoft YaHei",sans-serif';
    x.fillText(t.n, 80, 300);
    x.font = '500 24px ui-monospace, Menlo, monospace'; x.fillStyle = '#6B6A63';
    x.fillText(t.e + '  ·  ' + r.code.split('').join('-'), 80, 348);

    x.fillStyle = '#101010'; x.fillRect(80, 400, 920, 3);
    x.font = '500 40px "PingFang SC",sans-serif'; x.fillStyle = '#101010';
    wrap(x, t.t, 80, 480, 900, 60);

    x.font = '400 30px "PingFang SC",sans-serif'; x.fillStyle = '#3B3A35';
    wrap(x, t.i, 80, 660, 900, 50);

    x.fillStyle = '#101010'; x.fillRect(80, 900, 920, 220);
    x.fillStyle = '#F2EFE6'; x.font = '500 22px ui-monospace, Menlo, monospace';
    x.fillText(Q.metric, 116, 950);
    x.font = '700 96px ui-monospace, Menlo, monospace';
    x.fillText(r.idx + '%', 112, 1050);
    x.font = '400 26px "PingFang SC",sans-serif';
    x.fillText('你的班味，也算进今天了。', 400, 1000);

    x.fillStyle = '#FF3B1F'; x.font = '500 24px ui-monospace, Menlo, monospace';
    x.fillText('# 班味耗损测试', 80, 1260);
    x.fillStyle = '#6B6A63'; x.font = '400 24px "PingFang SC",sans-serif';
    x.fillText('20 题 · 3 分钟 · 不登录 · 不上传', 80, 1310);
    x.fillText(location.host + location.pathname, 80, 1356);
    $('#posterbox').classList.add('on');
    $('#posterDownload').href = c.toDataURL('image/png');
    $('#posterCopy').onclick = function () { copy(shareText(t, r)); };
  }
  function wrap(x, txt, lx, ly, max, lh) {
    var line = '', y = ly;
    for (var i = 0; i < txt.length; i++) {
      var test = line + txt[i];
      if (x.measureText(test).width > max && line) { x.fillText(line, lx, y); line = txt[i]; y += lh; }
      else line = test;
    }
    x.fillText(line, lx, y);
    return y;
  }

  /* ——— 图鉴 ——— */
  function gallery() {
    var g = $('#ggrid'); if (g.dataset.done) return; g.dataset.done = '1';
    Q.types.forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'gcard';
      b.innerHTML = '<span class="gc">' + t.c.split('').join('·') + '</span><span class="gn">' + t.n + '</span><span class="gt">' + t.t + '</span>';
      b.onclick = function () { modal(t); };
      g.appendChild(b);
    });
  }
  function modal(t) {
    $('#modalBody').innerHTML = '<div class="rh-label">' + t.c.split('').join(' · ') + '</div><h1 class="rh-name" style="font-size:44px;margin:10px 0 6px">' + t.n + '</h1><div class="rh-en">' + t.e + '</div><p class="rh-tag" style="font-size:15px;margin-top:18px">' + t.t + '</p><p class="plain" style="margin-top:16px">' + t.i + '</p><p class="plain"><strong style="font-weight:900">' + t.o + '</strong></p>';
    $('#modal').classList.add('on');
  }

  /* ——— 路由 ——— */
  function route() {
    var h = location.hash;
    if (h.indexOf('#r=') === 0) {
      var code = h.slice(3).toUpperCase();
      var t = findType(code); cur = { type: t, code: t.c, idx: 68, dims: [{p:60},{p:60},{p:60},{p:60}] };
      show('result'); renderResult(cur); return;
    }
    if (h === '#gallery') { gallery(); show('gallery'); return; }
    if (h === '#test') { show('test'); if (!st.ans.length) renderQ(); return; }
    show('home');
  }

  function init() {
    // 好友直达
    var m = /[?&]t=([A-Za-z]{4})/.exec(location.search);
    if (m) {
      var ft = findType(m[1].toUpperCase());
      var bar = $('#friendbar');
      bar.hidden = false;
      bar.innerHTML = '<span>你的同事测出来是 <b>' + ft.n + '</b>（' + ft.c.split('').join('·') + '）</span><button class="mini" id="fbBtn">我也测一个 →</button>';
      $('#fbBtn').onclick = function () { location.hash = '#test'; };
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]');
      if (!b) return;
      var v = b.getAttribute('data-go');
      if (v === 'test') { st = { i: 0, ans: [] }; location.hash = '#test'; }
      else location.hash = '#/';
    });
    document.addEventListener('keydown', function (e) {
      if (location.hash !== '#test' && !$('#view-test').classList.contains('on')) return;
      if (e.key >= '1' && e.key <= '3') pick(+e.key - 1);
      if (e.key === 'ArrowLeft' && st.i > 0) { st.i--; renderQ(); }
    });
    $('#modalClose').onclick = function () { $('#modal').classList.remove('on'); };
    $('#modal').onclick = function (e) { if (e.target.id === 'modal') this.classList.remove('on'); };
    $('#posterClose').onclick = function () { $('#posterbox').classList.remove('on'); };
    window.addEventListener('hashchange', route);
    route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
