/* XiaoMao脚本库 · XM脚本库 —— 交互逻辑（无依赖，纯静态） */
(function () {
  'use strict';
  var DATA = window.QX_DATA || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var CAT = { all:'全部', clean:'去广告', vip:'会员解锁', sign:'签到打卡', task:'定时任务', filter:'分流规则', config:'配置文件', sub:'订阅配置', doc:'文档教程', tool:'实用工具', other:'其他' };
  var ICON = { clean:'🧹', vip:'👑', sign:'📅', task:'⏰', filter:'🔀', config:'⚙️', sub:'📄', doc:'📖', tool:'🛠️', other:'🐱' };
  var COLOR = { clean:'linear-gradient(135deg,#32ade6,#0a84ff)', vip:'linear-gradient(135deg,#ffb340,#ff9f0a)', sign:'linear-gradient(135deg,#ff9ec4,#ff375f)', task:'linear-gradient(135deg,#7d7aff,#5e5ce6)', filter:'linear-gradient(135deg,#32ade6,#5e5ce6)', config:'linear-gradient(135deg,#8e9eab,#5e5ce6)', sub:'linear-gradient(135deg,#64d2ff,#0a84ff)', doc:'linear-gradient(135deg,#ff9ec4,#ff375f)', tool:'linear-gradient(135deg,#30d158,#248a3d)', other:'linear-gradient(135deg,#64d2ff,#0a84ff)' };
  var TAGCOLOR = { clean:'#0a84ff', vip:'#ff9f0a', sign:'#ff375f', task:'#5e5ce6', filter:'#5e5ce6', config:'#6e6e73', sub:'#0a84ff', doc:'#ff375f', tool:'#248a3d', other:'#0071e3' };
  var YTYPE = { rewrite:'重写脚本', task:'定时任务', filter:'分流规则', config:'配置文件', sub:'订阅配置', doc:'文档教程', tool:'实用工具' };
  // 一级：按资源大类；二级：仅脚本类下的功能分类
  var GROUPS = {
    all:    { label:'全部资源', ys:null },
    script: { label:'脚本类',   ys:['rewrite'] },
    task:   { label:'自动任务', ys:['task'] },
    filter: { label:'分流类',   ys:['filter'] },
    config: { label:'配置类',   ys:['config'] },
    sub:    { label:'订阅类',   ys:['sub'] },
    doc:    { label:'文档类',   ys:['doc'] },
    tool:   { label:'工具类',   ys:['tool'] },
    fav:    { label:'我的收藏', ys:null }
  };
  var SUBCATS = { all:'全部脚本', clean:'去广告', vip:'会员解锁', sign:'签到打卡', other:'其他脚本' };
  var APPS = {
    qx:    { name:'Quantumult X', ext:'',          scheme:'' },
    loon:  { name:'Loon',         ext:'plugin',     scheme:'loon://import?plugin=' },
    surge: { name:'Surge',        ext:'sgmodule',   scheme:'surge:///install-module?url=' },
    stash: { name:'Stash',        ext:'stoverride', scheme:'stash://install-override?url=' }
  };
  var ADAPT_BASE = 'https://raw.githubusercontent.com/xiaomaoJT/QxScript/main/adapt/';
  var FEEDBACK_URL = 'https://docs.google.com/spreadsheets/d/18VmtvHjlbksm3DVZIAJeYAHnj-AnRkK4lLBmTWjTVi8/edit?usp=drive_web&ouid=101726024879927741843';
  var state = { group:'all', cat:'all', q:'', sort:'date', shown:30, per:30, app:load('qx_app', 'qx') };
  if (!APPS[state.app]) state.app = 'qx';
  var favs = load('qx_favs', []);

  function load(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function fmtDate(d) { return d ? (d.length >= 10 ? d.slice(0, 10) : d) : '未标注'; }

  function qxImport(it) {
    if (it.y === 'rewrite') {
      return 'quantumult-x:///add-resource?remote-resource=' + encodeURIComponent(JSON.stringify({ rewrite_remote: [it.u + ', tag=' + it.id] }));
    }
    if (it.y === 'task' && it.task) {
      return 'quantumult-x:///add-resource?remote-resource=' + encodeURIComponent(JSON.stringify({ task_local: [it.task.split('\n')[0].trim()] }));
    }
    return it.u;
  }
  function adaptURL(it, app) { return ADAPT_BASE + app + '/' + it.id + '.' + APPS[app].ext; }
  function importLink(it) {
    var app = state.app;
    if (app === 'qx') return qxImport(it);
    return APPS[app].scheme + encodeURIComponent(adaptURL(it, app));
  }
  function isImportable(it) {
    return state.app === 'qx' ? (it.y === 'rewrite' || it.y === 'task') : !!it.adapt;
  }
  function actionLabel(it) { return isImportable(it) ? '一键导入' : '复制远程地址'; }
  function syncApp() {
    $$('#appRow button').forEach(function (b) { b.classList.toggle('sel', b.dataset.app === state.app); });
    var warn = $('#adaptWarn');
    if (warn) {
      warn.hidden = state.app === 'qx';
      if (!warn.hidden) {
        $('#adaptWarnText').innerHTML = '<b>转换适配说明</b>：' + esc(APPS[state.app].name) +
          ' 适配文件由 Quantumult X 脚本转换生成，可能存在适配问题；如遇导入或运行异常，请通过 ' +
          '<a href="' + FEEDBACK_URL + '" target="_blank" rel="noopener">意见反馈</a> 提交。';
      }
    }
  }
  function cronForApp(expr, app) {
    var f = String(expr).trim().split(/\s+/).map(function (x) { return x === '?' ? '*' : x; });
    if (app === 'loon' && f.length === 6 && f[0] === '0') f = f.slice(1);
    return f.join(' ');
  }

  // 主题：深色（默认）/ 浅色
  var theme = load('qx_theme', 'dark');
  function applyTheme() {
    document.body.classList.toggle('light', theme === 'light');
    $('#themeBtn').innerHTML = theme === 'light'
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>';
  }
  function cycleTheme() { theme = theme === 'light' ? 'dark' : 'light'; save('qx_theme', theme); applyTheme(); toast(theme === 'light' ? '已切换浅色模式' : '已切换深色模式'); }

  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 1900);
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var g = GROUPS[state.group] || GROUPS.all;
    var out = DATA.filter(function (it) {
      if (g.ys && g.ys.indexOf(it.y) < 0) return false;
      if (state.group === 'fav' && favs.indexOf(it.id) < 0) return false;
      if (state.group === 'script' && state.cat !== 'all') {
        // 脚本类下的 tool 条目并入「其他脚本」，避免出现无法筛选的孤儿条目
        var eff = it.c === 'tool' ? 'other' : it.c;
        if (eff !== state.cat) return false;
      }
      if (q && (it.id + ' ' + it.n + ' ' + it.t).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    out.sort(function (a, b) {
      if (state.sort === 'name') return a.id.localeCompare(b.id);
      return (b.d || '').localeCompare(a.d || '');
    });
    return out;
  }

  function cardHTML(it) {
    var fav = favs.indexOf(it.id) >= 0;
    var ic = ICON[it.c] || ICON.other, col = COLOR[it.c] || COLOR.other, tc = TAGCOLOR[it.c] || TAGCOLOR.other;
    var ytype = YTYPE[it.y] || '资源';
    return '<article class="reveal" data-id="' + esc(it.id) + '">' +
      (fav ? '<span class="favmark">♥</span>' : '') +
      '<div class="flex">' +
        '<div class="tile" style="background:' + col + '">' + ic + '</div>' +
        '<div class="title"><span class="t">' + esc(it.t || it.n) + '</span>' +
        '<span class="id">' + esc(it.n) + '</span>' +
        '<div class="data"><span class="tag" style="background:' + tc + '">' + (CAT[it.c] || it.c) + '</span>' + (it.dual ? '<span class="tag tag-dual">脚本 + 任务</span>' : '') + (it.adapt ? '<span class="tag tag-adapt">四端适配</span>' : '') + '<span class="dot"></span><span>' + ytype + '</span>' + (it.d ? '<span class="dot"></span><span>' + fmtDate(it.d) + '</span>' : '') + '</div></div>' +
      '</div>' +
      '<p class="desc">' + esc(it.t && it.t !== it.n ? it.t : ytype + '，支持一键导入或复制远程地址。') + '</p>' +
      '<div class="card-actions">' +
        '<button class="get" data-act="get"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg><span>' + actionLabel(it) + '</span></button>' +
        '<button class="act-btn" data-act="detail" title="查看详情" aria-label="查看详情"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg><span>查看</span></button>' +
        '<button class="act-btn fav-btn' + (fav ? ' active' : '') + '" data-act="fav" title="收藏" aria-label="收藏"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg><span>收藏</span></button>' +
      '</div>' +
      '</article>';
  }

  function render() {
    var list = filtered();
    $('#countNum').textContent = '· ' + list.length + ' 个';
    var title = (GROUPS[state.group] || GROUPS.all).label;
    if (state.group === 'script' && state.cat !== 'all') title += ' · ' + (SUBCATS[state.cat] || state.cat);
    $('#countTitle').textContent = title;
    var slice = list.slice(0, state.shown);
    $('#list').innerHTML = slice.length ? slice.map(cardHTML).join('') :
      '<div class="empty"><div style="font-size:40px">✦</div><p>没有找到匹配的脚本</p><button id="resetBtn">清除筛选</button></div>';
    var rb = $('#resetBtn');
    if (rb) rb.onclick = function () { resetFilter(); };
    observeReveal();
  }

  // 卡片滚动淡入
  var revealIO = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .06 }) : null;
  function observeReveal() {
    if (!revealIO) { $$('article.reveal').forEach(function (a) { a.classList.add('in'); }); return; }
    $$('article.reveal:not(.in)').forEach(function (a) { revealIO.observe(a); });
  }
  function resetFilter() {
    state.q=''; state.group='all'; state.cat='all';
    $('#q').value=''; $('#clearQ').classList.remove('show'); syncOpts();
    state.shown=state.per; render();
  }
  function loadMore() {
    var list = filtered();
    if (state.shown >= list.length) return;
    state.shown += state.per; render();
  }

  function isCronLine(s) { return /^(?:\S+\s+){5,6}https?:\/\//.test(s); }
  function inlineLinks(s) {
    return esc(s).replace(/https?:\/\/[^\s<>()（）]+/g, function (u) {
      return '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>';
    });
  }
  // 结构化操作指引：标签 / 编号步骤 / 可复制链接 / 提示 / 普通行
  function guideHTML(g, taskStr) {
    var taskLines = (taskStr || '').split('\n').filter(Boolean);
    var out = [];
    (g || '').split('\n').forEach(function (raw) {
      var s = raw.trim();
      if (!s) return;
      if (isCronLine(s) && taskLines.indexOf(s) >= 0) return; // 交给「定时任务配置」区块展示
      if (/^使用方法[：:]?$/.test(s) || /^说明[：:]?$/.test(s) || /^\[task_local\]/.test(s)) {
        out.push('<div class="g-label">' + esc(s) + '</div>');
      } else if (/^https?:\/\/\S+$/.test(s)) {
        out.push('<div class="g-url"><a href="' + s + '" target="_blank" rel="noopener">' + esc(s) + '</a><button class="g-copy" data-copy="' + esc(s) + '" title="复制链接" aria-label="复制链接">⧉</button></div>');
      } else if (/^\d+[、.．]\s*/.test(s)) {
        var m = s.match(/^(\d+)[、.．]\s*(.*)$/);
        out.push('<div class="g-step"><span class="g-num">' + m[1] + '</span><span class="g-step-tx">' + inlineLinks(m[2]) + '</span></div>');
      } else if (/⚠️/.test(s) || /^【/.test(s) || /^[（(]/.test(s)) {
        out.push('<div class="g-hint">' + inlineLinks(s) + '</div>');
      } else {
        out.push('<div class="g-line">' + inlineLinks(s) + '</div>');
      }
    });
    return out.join('');
  }

  function openDetail(it) {
    var fav = favs.indexOf(it.id) >= 0;
    var app = state.app, isQX = app === 'qx';
    $('#dlgTitle').textContent = it.t || it.n;
    $('#dlgFav').classList.toggle('active', fav);
    $('#dlgFav').textContent = fav ? '♥' : '♡';
    var body = $('#dlgBody');
    var taskCfg = it.task || '';
    if (taskCfg && !isQX) {
      taskCfg = taskCfg.split('\n').map(function (line) {
        var m = line.trim().match(/^((?:\S+\s+){5,6})(https?:\/\S+)/);
        return m ? cronForApp(m[1], app) + ' ' + m[2] : line;
      }).join('\n');
    }
    body.innerHTML =
      '<div class="meta-grid">' +
        '<div><span>标识</span><b>' + esc(it.id) + '</b></div>' +
        '<div><span>类型</span><b>' + (it.dual ? '脚本 + 任务' : (YTYPE[it.y] || '资源')) + '</b></div>' +
        '<div><span>分类</span><b>' + (CAT[it.c] || it.c) + '</b></div>' +
        '<div><span>更新</span><b>' + fmtDate(it.d) + '</b></div>' +
      '</div>' +
      '<div class="detail">' + esc(it.t && it.t !== it.n ? it.t : '该脚本来自 XiaoMao脚本库 · QxScript 仓库。') + '</div>' +
      (!isQX ? '<div class="adapt-warn"><span class="aw-ico" aria-hidden="true">!</span><span><b>转换适配</b>：当前 ' + esc(APPS[app].name) +
        ' 配置由 Quantumult X 脚本转换生成，可能存在适配问题；如遇异常请通过 <a href="' + FEEDBACK_URL + '" target="_blank" rel="noopener">意见反馈</a> 提交。</span></div>' : '') +
      (it.guide ? '<h3 class="sec-h">操作指引</h3><div class="guide">' + guideHTML(it.guide, it.task) + '</div>' : '') +
      '<h3 class="sec-h">脚本远程地址</h3><pre>' + esc(it.u) + '</pre>' +
      (isImportable(it)
        ? '<a class="btn main" href="' + esc(importLink(it)) + '">一键导入到 ' + esc(APPS[app].name) + '</a>'
        : '<a class="btn sub" href="#" id="dCopy">复制远程地址</a>') +
      (taskCfg ? '<h3 class="sec-h">' + (isQX ? '定时任务配置' : '定时任务配置（已转换）') + '</h3><div class="task-cfg"><pre class="task-cfg-pre">' + esc(taskCfg) + '</pre><button class="btn sub" id="dTaskCopy">复制定时任务配置</button></div>' : '') +
      '<a class="btn sub" target="_blank" rel="noopener" href="' + esc(it.u) + '">' + (it.y === 'doc' ? '在 GitHub 中查看文档 ↗' : '在浏览器中查看源码 ↗') + '</a>' +
      '<div class="note">' + (isQX
        ? '导入后请确认已开启「资源解析器」；解锁类脚本请勿共存，使用后及时关闭。'
        : '请确认已开启 MITM 并信任证书；适配文件由 Quantumult X 脚本转换生成，如遇异常请通过意见反馈提交。') + '</div>';
    var cp = $('#dCopy');
    if (cp) cp.onclick = function (e) { e.preventDefault(); copy(it.u); };
    var tcp = $('#dTaskCopy');
    if (tcp) tcp.onclick = function () { copy(taskCfg); };
    $$('.g-copy', body).forEach(function (b) {
      b.onclick = function () { copy(b.getAttribute('data-copy')); };
    });
    $('#dlgFav').onclick = function () {
      var i = favs.indexOf(it.id);
      if (i >= 0) { favs.splice(i, 1); toast('已取消收藏'); } else { favs.push(it.id); toast('已加入收藏'); }
      save('qx_favs', favs); this.classList.toggle('active', i < 0); this.textContent = i < 0 ? '♥' : '♡'; render();
    };
    $('#dlg').showModal();
  }

  function copy(text, silent) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { if (!silent) toast('已复制到剪贴板'); }, function () { fallbackCopy(text, silent); });
    } else fallbackCopy(text, silent);
  }
  function fallbackCopy(text, silent) {
    var ta = document.createElement('textarea'); ta.value = text; ta.style.position='fixed'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); if (!silent) toast('已复制到剪贴板'); } catch (e) { toast('复制失败，请长按选择'); }
    document.body.removeChild(ta);
  }

  function syncOpts() {
    $$('#groups button').forEach(function (b) {
      b.classList.toggle('sel', b.dataset.group === state.group);
    });
    $$('#subcats button').forEach(function (b) {
      b.classList.toggle('sel', b.dataset.cat === state.cat);
    });
    var sub = $('#subcats');
    if (sub) sub.hidden = state.group !== 'script';
  }

  function showAbout() {
    $('#dlgTitle').textContent = '关于';
    $('#dlgBody').innerHTML =
      '<div class="about-brand"><img src="assets/logo.gif" alt="XiaoMao脚本库"><div><h3>XiaoMao脚本库 · XM</h3><p>把复杂交给规则，把简单留给你</p></div></div>' +
      '<div class="detail">「XiaoMao脚本库」面向 <b>Quantumult X、Loon、Surge、Stash</b>，提供脚本与自动任务的检索、分类、详情指引与一键导入。非 Quantumult X 端适配文件由 QX 脚本转换生成，可能存在兼容差异，遇到异常请通过反馈入口提交。</div>' +
      '<div class="meta-grid" style="margin-top:16px">' +
        '<div><span>资源总数</span><b>' + DATA.length + '</b></div>' +
        '<div><span>四端适配</span><b>' + DATA.filter(function (x) { return x.adapt; }).length + '</b></div>' +
      '</div>' +
      '<a class="btn channel-cta" target="_blank" rel="noopener" href="https://t.me/ListenToMao">加入 XiaoMao 频道 · 第一时间获取更新 ↗</a>' +
      '<a class="btn main" target="_blank" rel="noopener" href="https://github.com/xiaomaoJT/QxScript">QxScript 脚本仓库 ↗</a>' +
      '<a class="btn sub" target="_blank" rel="noopener" href="https://github.com/xiaomaoJT/QxScript/blob/main/UPDATELOG.md">查看更新日志 ↗</a>' +
      '<div class="about-comm">' +
        '<a target="_blank" rel="noopener" href="https://docs.google.com/spreadsheets/d/18VmtvHjlbksm3DVZIAJeYAHnj-AnRkK4lLBmTWjTVi8/edit?usp=drive_web&ouid=101726024879927741843">意见反馈 ↗</a>' +
        '<a target="_blank" rel="noopener" href="https://t.me/hSuMjrQppKE5MWU9">交流群 ↗</a>' +
        '<a target="_blank" rel="noopener" href="https://t.me/Xiao_MaoMao_bot">机器人 ↗</a>' +
      '</div>' +
      '<div class="note">脚本仅供学习参考，请于下载后 24 小时内删除。解锁类脚本请勿共存，使用后及时关闭。</div>';
    $('#dlgFav').classList.remove('active'); $('#dlgFav').textContent = '♡';
    $('#dlgFav').onclick = function () {};
    $('#dlg').showModal();
  }

  function countUp(el, to) {
    if (!el) return;
    el.classList.add('stat-num');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { el.textContent = to; return; }
    var start = performance.now(), dur = 1100;
    function frame(now) {
      var p = Math.min((now - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * eased);
      if (p < 1) requestAnimationFrame(frame); else el.textContent = to;
    }
    requestAnimationFrame(frame);
  }
  function fillStats() {
    var rewrite = DATA.filter(function (x) { return x.y === 'rewrite'; }).length;
    var task = DATA.filter(function (x) { return x.y === 'task'; }).length;
    countUp($('#statTotal'), DATA.length);
    countUp($('#statRewrite'), rewrite);
    countUp($('#statTask'), task);
    countUp($('#statCat'), 7);
  }

  function bind() {
    var q = $('#q');
    q.addEventListener('input', function () { state.q = q.value; state.shown = state.per; $('#clearQ').classList.toggle('show', !!q.value); render(); });
    $('#clearQ').onclick = function () { q.value=''; state.q=''; state.shown=state.per; this.classList.remove('show'); q.focus(); render(); };
    $('#groups').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-group]'); if (!b) return;
      state.group = b.dataset.group; state.cat = 'all'; state.shown = state.per;
      syncOpts(); render();
      if (state.group === 'fav' && !favs.length) toast('暂无收藏，点击卡片可添加');
    });
    $('#subcats').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-cat]'); if (!b) return;
      state.cat = b.dataset.cat; state.shown = state.per; syncOpts(); render();
    });
    $('#appRow').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-app]'); if (!b || !APPS[b.dataset.app]) return;
      state.app = b.dataset.app; state.shown = state.per;
      save('qx_app', state.app); syncApp(); render();
      toast('已切换至 ' + APPS[state.app].name);
    });
    $('#sortBtn').onclick = function () {
      state.sort = state.sort === 'date' ? 'name' : 'date';
      this.innerHTML = (state.sort === 'date' ? '基于更新' : '按名称') + ' <span aria-hidden="true">⇅</span>';
      render();
    };
    $('#list').addEventListener('click', function (e) {
      var card = e.target.closest('article'); if (!card) return;
      var it = DATA.filter(function (x) { return x.id === card.dataset.id; })[0]; if (!it) return;
      var act = e.target.closest('[data-act]');
      if (!act) { openDetail(it); return; }
      if (act.dataset.act === 'get') {
        e.stopPropagation();
        var apName = APPS[state.app].name, link = importLink(it);
        var scheme = /^([a-z0-9+.-]+):\/\//i.exec(link);
        if (scheme && !/^https?$/i.test(scheme[1])) {
          if (window.location.protocol === scheme[1] + ':') {
            window.location.href = link;
          } else if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')) {
            copy(link, true);
            toast('已复制导入链接，正在打开 ' + apName + '…');
            setTimeout(function () { window.location.href = link; }, 350);
          } else {
            copy(link, true);
            toast('导入链接已复制，请在 ' + apName + ' 中粘贴引用');
          }
        } else {
          copy(link);
        }
      } else if (act.dataset.act === 'detail') {
        e.stopPropagation(); openDetail(it);
      } else if (act.dataset.act === 'fav') {
        e.stopPropagation();
        var i = favs.indexOf(it.id);
        if (i >= 0) { favs.splice(i, 1); toast('已取消收藏'); }
        else { favs.push(it.id); toast('已加入收藏'); }
        save('qx_favs', favs);
        act.classList.toggle('active', i < 0);
        render();
      }
    });
    $('#themeBtn').onclick = cycleTheme;
    $('#aboutBtn').onclick = showAbout;
    $('#brandBtn').onclick = showAbout;
    $('#dlgClose').onclick = function () { $('#dlg').close(); };
    $('#dlg').addEventListener('click', function (e) { if (e.target === $('#dlg')) $('#dlg').close(); });
    var topbar = $('.topbar'), toTop = $('#toTop');
    function onScroll() {
      if (topbar) topbar.classList.toggle('scrolled', window.scrollY > 12);
      if (toTop) toTop.classList.toggle('show', window.scrollY > 420);
      if (window.innerHeight + window.scrollY > document.body.offsetHeight - 400) loadMore();
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    if (toTop) toTop.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
    onScroll();
  }

  // 导航图标
  $('#aboutBtn').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.4"/></svg>';
  applyTheme(); fillStats(); syncOpts(); syncApp(); render(); bind();
})();
