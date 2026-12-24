/* XiaoMao脚本库 · XM脚本库 —— 交互逻辑（无依赖，纯静态） */
(function () {
  'use strict';
  var DATA = window.QX_DATA || [];
  var ADAPT = window.QX_ADAPT || {};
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
    qx:    { name:'Quantumult X', ext:'',          scheme:'',                              module:'',     path:'' },
    loon:  { name:'Loon',         ext:'plugin',     scheme:'loon://import?plugin=',        module:'插件', path:'Loon > 设置 > 插件' },
    surge: { name:'Surge',        ext:'sgmodule',   scheme:'surge:///install-module?url=', module:'模块', path:'Surge > 模块' },
    stash: { name:'Stash',        ext:'stoverride', scheme:'stash://install-override?url=',module:'覆写', path:'Stash > 覆写' }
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
    var m = adaptMeta(it);
    if (m && m.kind === 'boxsub') return m.subscribe || it.u;
    return APPS[app].scheme + encodeURIComponent(adaptURL(it, app));
  }
  // 非 QX 端：仅展示三端确有适配文件的脚本、自动任务与分流规则
  function supported(it, app) {
    if (app === 'qx') return true;
    return !!it.adapt && !!(ADAPT[it.id] && ADAPT[it.id][app]);
  }
  function adaptMeta(it) {
    var app = state.app;
    return app === 'qx' ? null : ((ADAPT[it.id] && ADAPT[it.id][app]) || null);
  }
  function ytypeFor(it) {
    if (state.app === 'qx') return YTYPE[it.y] || '资源';
    var meta = adaptMeta(it);
    if (meta && meta.kind === 'boxsub') return 'BoxJS 订阅';
    if (meta && meta.kind === 'filter') return '分流规则';
    if (meta && meta.kind === 'rewrite') return '重写规则';
    if (meta && meta.kind === 'bundle') return '定时合集';
    if (it.dual) return '脚本 + 任务';
    if (meta && meta.cron && meta.cron.length && !(meta.scripts > 0)) return '定时模块';
    return '脚本模块';
  }
  function isImportable(it) {
    if (state.app === 'qx') return it.y === 'rewrite' || it.y === 'task';
    var m = adaptMeta(it);
    return supported(it, state.app) && !(m && m.kind === 'boxsub');
  }
  function actionLabel(it) {
    var m = state.app === 'qx' ? null : adaptMeta(it);
    if (m && m.kind === 'boxsub') return '复制订阅';
    return isImportable(it) ? '一键导入' : '复制远程地址';
  }
  function syncApp() {
    $$('#appRow button').forEach(function (b) { b.classList.toggle('sel', b.dataset.app === state.app); });
    var qxOnly = state.app === 'qx';
    $$('#groups [data-qx-only]').forEach(function (b) { b.hidden = !qxOnly; });
    if (!qxOnly && $$('#groups button[data-group]').some(function (b) {
      return !b.hidden && b.dataset.group === state.group;
    }) === false) {
      state.group = 'all'; state.cat = 'all'; state.shown = state.per; syncOpts();
    }
    var warn = $('#adaptWarn');
    if (warn) {
      warn.hidden = qxOnly;
      if (!warn.hidden) {
        var n = DATA.filter(function (x) { return supported(x, state.app); }).length;
        $('#adaptWarnText').innerHTML = '<b>转换适配说明</b>：当前仅展示 ' + n + ' 条已适配的脚本、自动任务、规则与 BoxJS 订阅。' +
          esc(APPS[state.app].name) + ' 适配文件由 Quantumult X 脚本转换生成，可能存在适配问题；如遇导入或运行异常，请通过 ' +
          '<a href="' + FEEDBACK_URL + '" target="_blank" rel="noopener">意见反馈</a> 提交。';
      }
    }
    updateStats();
  }
  function updateStats(animate) {
    var list = DATA.filter(function (x) { return supported(x, state.app); });
    var isQX = state.app === 'qx';
    var scripts = list.filter(function (x) {
      if (isQX) return x.y === 'rewrite';
      var m = adaptMeta(x);
      return !(m && (m.kind === 'filter' || m.kind === 'boxsub')) && !(m && m.cron && m.cron.length);
    }).length;
    var tasks = list.filter(function (x) {
      if (isQX) return x.y === 'task';
      var m = adaptMeta(x);
      return !!(m && m.kind !== 'filter' && m.kind !== 'boxsub' && m.cron && m.cron.length);
    }).length;
    var nums = [list.length, scripts, tasks, isQX ? 7 : 5];
    ['statTotal', 'statRewrite', 'statTask', 'statCat'].forEach(function (id, i) {
      if (animate) countUp($('#' + id), nums[i]);
      else $('#' + id).textContent = nums[i];
    });
    var labels = ['资源总数', isQX ? '重写脚本' : '脚本模块', isQX ? '定时任务' : '定时模块', '资源大类'];
    ['statTotal', 'statRewrite', 'statTask', 'statCat'].forEach(function (id, i) {
      var el = $('#' + id);
      if (el && el.nextElementSibling) el.nextElementSibling.textContent = labels[i];
    });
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
      if (!supported(it, state.app)) return false;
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
    var ytype = ytypeFor(it);
    var adaptTag = state.app === 'qx'
      ? (it.adapt ? '<span class="tag tag-adapt">四端适配</span>' : '')
      : '<span class="tag tag-adapt">' + esc(APPS[state.app].name) + ' 适配</span>';
    return '<article class="reveal" data-id="' + esc(it.id) + '">' +
      (fav ? '<span class="favmark">♥</span>' : '') +
      '<div class="flex">' +
        '<div class="tile" style="background:' + col + '">' + ic + '</div>' +
        '<div class="title"><span class="t">' + esc(it.t || it.n) + '</span>' +
        '<span class="id">' + esc(it.n) + '</span>' +
        '<div class="data"><span class="tag" style="background:' + tc + '">' + (state.app !== 'qx' && it.c === 'tool' ? '其他脚本' : (CAT[it.c] || it.c)) + '</span>' + (it.dual ? '<span class="tag tag-dual">脚本 + 任务</span>' : '') + adaptTag + '<span class="dot"></span><span>' + ytype + '</span>' + (it.d ? '<span class="dot"></span><span>' + fmtDate(it.d) + '</span>' : '') + '</div></div>' +
      '</div>' +
      '<p class="desc">' + esc(it.t && it.t !== it.n ? it.t : ytype + '，支持一键导入或复制' + (state.app === 'qx' ? '远程地址' : '模块地址') + '。') + '</p>' +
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

  // 非 QX 端专属操作指引（不含 QX 风车 / [mitm] / [rewrite_local] 等术语）
  function appGuideHTML(app, meta) {
    var a = APPS[app];
    var hasCron = meta && meta.cron && meta.cron.length;
    var doms = meta && meta.mitm && meta.mitm.length;
    var hasRewrite = meta && meta.rewrites > 0;
    var cronOnly = hasCron && !(meta.scripts > 0) && !hasRewrite;
    var steps = [
      '点击「一键导入到 ' + a.name + '」，按提示确认安装' + a.module + '；若未自动唤起，可复制下方模块地址，在 ' + a.path + ' 中手动导入',
      cronOnly
        ? '该模块为定时任务，无需 MITM 证书；导入后按需启用并调整执行时间'
        : '开启 MITM 并信任证书' + (doms ? '，确认以下域名已加入 MITM 域名列表：' + meta.mitm.join('、') : ''),
      a.module + '已包含由 Quantumult X 脚本转换的' +
        (cronOnly ? '定时任务配置' : (hasRewrite ? '重写规则与脚本配置' : (hasCron ? '脚本与定时任务配置' : '脚本配置'))) + '，导入后按需启用',
      '如遇导入或运行异常，请通过意见反馈提交'
    ];
    return '<div class="guide">' + steps.map(function (s, i) {
      return '<div class="g-step"><span class="g-num">' + (i + 1) + '</span><span class="g-step-tx">' + inlineLinks(s) + '</span></div>';
    }).join('') + '</div>';
  }
  // BoxJS 订阅：端专属安装 + 订阅 + 持久化配置指引
  function boxsubGuideHTML(app, meta) {
    var a = APPS[app];
    var steps = [
      '点击「安装 BoxJS 本体」，按提示在 ' + a.name + ' 中安装；若未自动唤起，可复制手动模块地址，在 ' + a.path + ' 中安装',
      '打开 http://boxjs.com，进入「订阅」并添加下方订阅地址，保存后刷新应用列表',
      '在 BoxJS 应用卡片中填写配置：' + a.name + ' 下 BoxJS 将设置写入持久化存储，脚本通过跨端兼容层读取同一份数据，无需在客户端重复配置',
      '如遇导入或运行异常，请通过意见反馈提交'
    ];
    return '<div class="guide">' + steps.map(function (s, i) {
      return '<div class="g-step"><span class="g-num">' + (i + 1) + '</span><span class="g-step-tx">' + inlineLinks(s) + '</span></div>';
    }).join('') + '</div>';
  }
  function filterGuideHTML(app, meta) {
    var a = APPS[app];
    var pol = meta.policies && meta.policies.length
      ? '涉及策略：' + meta.policies.join(' / ') + '；若与当前配置中的策略组名称不一致，请在客户端内替换'
      : '规则已按当前客户端语法转换';
    var steps = [
      '点击「一键导入到 ' + a.name + '」，按提示确认安装' + a.module + '；若未自动唤起，可复制下方模块地址，在 ' + a.path + ' 中手动导入',
      '启用后 ' + meta.rules + ' 条规则将插入当前配置的规则列表顶部并优先匹配，分流规则无需 MITM 证书',
      pol,
      '如遇导入或运行异常，请通过意见反馈提交'
    ];
    return '<div class="guide">' + steps.map(function (s, i) {
      return '<div class="g-step"><span class="g-num">' + (i + 1) + '</span><span class="g-step-tx">' + inlineLinks(s) + '</span></div>';
    }).join('') + '</div>';
  }
  function appCronLines(app, crons) {
    return crons.map(function (c) {
      if (app === 'surge') return 'cronexp="' + c + '"';
      if (app === 'loon') return 'cron ' + c;
      return "cron: '" + c + "'";
    }).join('\n');
  }

  function openDetail(it) {
    var fav = favs.indexOf(it.id) >= 0;
    var app = state.app, isQX = app === 'qx';
    $('#dlgTitle').textContent = it.t || it.n;
    $('#dlgFav').classList.toggle('active', fav);
    $('#dlgFav').textContent = fav ? '♥' : '♡';
    function bindFav() {
      $('#dlgFav').onclick = function () {
        var i = favs.indexOf(it.id);
        if (i >= 0) { favs.splice(i, 1); toast('已取消收藏'); } else { favs.push(it.id); toast('已加入收藏'); }
        save('qx_favs', favs); this.classList.toggle('active', i < 0); this.textContent = i < 0 ? '♥' : '♡'; render();
      };
    }
    var body = $('#dlgBody');
    var meta = adaptMeta(it);
    var taskCfg = it.task || '';
    var grid =
      '<div class="meta-grid">' +
        '<div><span>标识</span><b>' + esc(it.id) + '</b></div>' +
        '<div><span>类型</span><b>' + (it.dual ? '脚本 + 任务' : (state.app === 'qx' ? (YTYPE[it.y] || '资源') : ytypeFor(it))) + '</b></div>' +
        '<div><span>分类</span><b>' + (CAT[it.c] || it.c) + '</b></div>' +
        '<div><span>更新</span><b>' + fmtDate(it.d) + '</b></div>' +
      '</div>';
    var warn = '<div class="adapt-warn"><span class="aw-ico" aria-hidden="true">!</span><span><b>转换适配</b>：当前 ' + esc(APPS[app].name) +
      ' 配置由 Quantumult X 脚本转换生成，可能存在适配问题；如遇异常请通过 <a href="' + FEEDBACK_URL + '" target="_blank" rel="noopener">意见反馈</a> 提交。</span></div>';
    if (isQX) {
      body.innerHTML = grid +
        '<div class="detail">' + esc(it.t && it.t !== it.n ? it.t : '该脚本来自 XiaoMao脚本库 · QxScript 仓库。') + '</div>' +
        (it.guide ? '<h3 class="sec-h">操作指引</h3><div class="guide">' + guideHTML(it.guide, it.task) + '</div>' : '') +
        '<h3 class="sec-h">脚本远程地址</h3><pre>' + esc(it.u) + '</pre>' +
        (isImportable(it)
          ? '<a class="btn main" href="' + esc(importLink(it)) + '">一键导入到 ' + esc(APPS[app].name) + '</a>'
          : '<a class="btn sub" href="#" id="dCopy">复制远程地址</a>') +
        (taskCfg ? '<h3 class="sec-h">定时任务配置</h3><div class="task-cfg"><pre class="task-cfg-pre">' + esc(taskCfg) + '</pre><button class="btn sub" id="dTaskCopy">复制定时任务配置</button></div>' : '') +
        '<a class="btn sub" target="_blank" rel="noopener" href="' + esc(it.u) + '">' + (it.y === 'doc' ? '在 GitHub 中查看文档 ↗' : '在浏览器中查看源码 ↗') + '</a>' +
        '<div class="note">导入后请确认已开启「资源解析器」；解锁类脚本请勿共存，使用后及时关闭。</div>';
      var cp = $('#dCopy');
      if (cp) cp.onclick = function (e) { e.preventDefault(); copy(it.u); };
      var tcp = $('#dTaskCopy');
      if (tcp) tcp.onclick = function () { copy(taskCfg); };
      $$('.g-copy', body).forEach(function (b) {
        b.onclick = function () { copy(b.getAttribute('data-copy')); };
      });
    } else if (meta && meta.kind === 'boxsub') {
      var a = APPS[app];
      body.innerHTML = grid +
        '<div class="detail">' + esc(meta.name) + ' · 四端通用 BoxJS 订阅，包含 ' + meta.apps +
        ' 个应用卡片与 ' + meta.settings + ' 项可持久化配置，同一订阅地址适用于 Quantumult X / Loon / Surge / Stash。</div>' +
        '<div class="g-hint"><b>持久化说明</b>：BoxJS 在 ' + esc(a.name) +
        ' 下将设置写入持久化存储（$persistentStore），脚本通过跨端兼容层读取同一份数据；设置项与脚本配置键一一对应，在卡片中填写后即可生效。</div>' +
        '<h3 class="sec-h">操作指引</h3>' + boxsubGuideHTML(app, meta) +
        '<h3 class="sec-h">订阅地址</h3><pre>' + esc(meta.subscribe) + '</pre>' +
        '<a class="btn main" href="#" id="dSubCopy">复制订阅地址</a>' +
        '<a class="btn sub" target="_blank" rel="noopener" href="' + esc(meta.install) + '">安装 BoxJS 本体（' + esc(a.name) + '）↗</a>' +
        '<h3 class="sec-h">手动安装模块地址</h3><pre>' + esc(meta.manual) + '</pre>' +
        '<a class="btn sub" target="_blank" rel="noopener" href="' + esc(meta.manual) + '">打开手动安装模块 ↗</a>' +
        '<a class="btn sub" target="_blank" rel="noopener" href="' + esc(meta.subscribe) + '">在浏览器中查看订阅 JSON ↗</a>' +
        '<div class="note">默认会话下配置键与卡片设置项一致；若使用 BoxJS 多会话，请在同一会话内配置。卡片内个别激活提示沿用 QX 路径表述，不影响 ' +
        esc(a.name) + ' 下的配置读写；如遇异常请通过意见反馈提交。</div>';
      $('#dSubCopy').onclick = function (e) { e.preventDefault(); copy(meta.subscribe); };
      bindFav();
    } else {
      var a = APPS[app], modURL = adaptURL(it, app);
      var isFilter = !!(meta && meta.kind === 'filter');
      var isRewrite = !!(meta && meta.kind === 'rewrite');
      var isBundle = !!(meta && meta.kind === 'bundle');
      var cronOnly = !!(meta && meta.cron && meta.cron.length && !(meta.scripts > 0) && !(meta.rewrites > 0));
      var cronCfg = !isFilter && !isBundle && meta && meta.cron && meta.cron.length ? appCronLines(app, meta.cron) : '';
      var desc = isBundle
        ? esc(meta.name) + ' · ' + esc(a.name) + ' 定时合集，收录 ' + meta.cron.length +
          ' 条本仓库定时任务，已按当前客户端语法转换。'
        : isFilter
        ? esc(meta.name) + ' · ' + esc(a.name) + ' 分流规则，共 ' + meta.rules + ' 条（策略：' +
          esc((meta.policies || []).join(' / ')) + '），已按当前客户端规则语法转换。'
        : isRewrite
          ? esc(meta.name) + ' · ' + esc(a.name) + ' ' + esc(a.module) + '，包含 ' + meta.rewrites +
            ' 条原生重写规则与 ' + (meta.scripts || 0) + ' 项脚本配置，已按当前客户端语法转换。'
          : esc(meta && meta.name ? meta.name : (it.t || it.n)) + ' · ' + esc(a.name) + ' ' + esc(a.module) +
            '，已按当前客户端格式转换，' +
            (cronOnly ? '包含定时任务配置。' : (meta && meta.scripts ? '包含 ' + meta.scripts + ' 项脚本配置。' : '包含脚本配置。'));
      body.innerHTML = grid +
        '<div class="detail">' + desc + '</div>' +
        warn +
        (meta && meta.note ? '<div class="g-hint">' + esc(meta.note) + '</div>' : '') +
        '<h3 class="sec-h">操作指引</h3>' + (isFilter ? filterGuideHTML(app, meta) : appGuideHTML(app, meta)) +
        '<h3 class="sec-h">适配模块地址</h3><pre>' + esc(modURL) + '</pre>' +
        '<a class="btn main" href="' + esc(importLink(it)) + '">一键导入到 ' + esc(a.name) + '</a>' +
        (cronCfg ? '<h3 class="sec-h">定时任务（已转换）</h3><div class="task-cfg"><pre class="task-cfg-pre">' + esc(cronCfg) + '</pre></div><div class="g-hint">已写入适配模块，无需另行添加定时任务。</div>' : '') +
        '<a class="btn sub" target="_blank" rel="noopener" href="' + esc(modURL) + '">在浏览器中查看适配模块源码 ↗</a>' +
        '<div class="note">' + (isFilter
          ? '导入后请在 ' + esc(a.name) + ' 中启用对应' + esc(a.module) + '，规则将置顶生效；如遇异常请通过意见反馈提交。'
          : cronOnly
            ? '请在 ' + esc(a.name) + ' 中启用对应' + esc(a.module) + '；定时任务执行时间可按需调整，如遇异常请通过意见反馈提交。'
            : '请在 ' + esc(a.name) + ' 中启用对应' + esc(a.module) + '并确认 MITM 证书已信任；适配文件由 Quantumult X 脚本转换生成，如遇异常请通过意见反馈提交。') + '</div>';
    }
    bindFav();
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
      '<div class="detail" style="margin-top:12px">切换目标应用后，仅展示该端已适配的脚本、自动任务、分流规则与 BoxJS 订阅；配置与文档类资源仅在 Quantumult X 下展示。</div>' +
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
      var n = DATA.filter(function (x) { return supported(x, state.app); }).length;
      toast('已切换至 ' + APPS[state.app].name + ' · ' + n + ' 条适配资源');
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
            toast('导入链接已复制，请在 ' + apName + ' 中粘贴导入');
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
  applyTheme(); syncOpts(); syncApp(); updateStats(true); render(); bind();
})();
