#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""全量扫描 QxScript 仓库，生成网站 data.js。
保留原有 609 条脚本记录，追加分流 / 配置 / 订阅 / 文档 / 辅助脚本等资源。
"""
import json, re, subprocess, os

REPO = '/Users/xiaomao/Documents/Projects/QuantumultX/QxScript'
WEB = '/Users/xiaomao/Documents/Projects/QuantumultX/QxWeb'
RAW = 'https://raw.githubusercontent.com/xiaomaoJT/QxScript/main/'
BLOB = 'https://github.com/xiaomaoJT/QxScript/blob/main/'
OLD_WEB_DATA = WEB + '/data.js'

def load_existing():
    s = open(OLD_WEB_DATA, encoding='utf-8').read()
    m = re.search(r'window\.QX_DATA\s*=\s*(\[.*\])\s*;?\s*$', s, re.S)
    return json.loads(m.group(1)), set(x['u'].split('/main/')[-1] for x in json.loads(m.group(1)))

def git_files():
    out = subprocess.check_output(['git', '-C', REPO, 'ls-files', '-z']).decode('utf-8')
    return [f for f in out.split('\0') if f]

def clean_title(t):
    """清理转义反斜杠与噪声。"""
    t = re.sub(r'\\(.)', r'\1', t)  # \阿\里\ -> 阿里
    t = re.sub(r'\s*#\s*小版本更新.*$', '', t)  # 去掉拼接进来的频道宣传语
    t = re.sub(r'[\*#\\]+$', '', t).strip()
    t = re.sub(r'\s+', ' ', t)
    return t.strip(' */#:\\')

DATE_RE = re.compile(r'(?:最近)?更新时间[：:\s]*(\d{8})|@LastMod[：:\s]*(\d{4}-\d{2}-\d{2})')

def extract_date(head):
    m = DATE_RE.search(head)
    if not m: return ''
    d = m.group(1) or m.group(2)
    return d[:4]+'-'+d[4:6]+'-'+d[6:] if len(d)==8 else d

def title_from_head(path, fallback):
    """从文件头部注释提取标题与日期；提取不到时用命名语义兜底。"""
    try:
        head = open(path, encoding='utf-8').read(2000)
    except (UnicodeDecodeError, OSError):
        return fallback, ''
    date = extract_date(head)
    t = ''
    # 1) 规范化标题字段：@Name / @Desc / @description / 脚本功能 / # 头部标题 / HTML title
    for pat in [r'@Desc(?:ription)?\s*[：:]\s*(.+)', r'脚本功能\s*[：:]\s*(.+)',
                r'@Name\s*[：:]\s*(.+)', r'<title>(.+?)</title>',
                r'#\s*>\s*/\*\s*(.+)', r'(?:脚本类型)\s*[：:]\s*.*?·\s*(.+)']:
        m = re.search(pat, head)
        if m:
            cand = clean_title(m.group(1))
            if cand and not cand.lower().endswith('.js'):
                t = cand; break
    # 2) 注释行里的首个有意义中文描述行（跳过元信息/警告/链接/配置/代码）
    if not t:
        stop = ('使用方法', '小版本', '更新时间', '最近更新', '仅供', '脚本发布', '下载地址',
                '微信公众号', '提示', '建议', '配置内', '基于', '感谢', '本配置核心节点')
        for line in head.splitlines():
            s = line.strip().lstrip('#').strip().lstrip('*').strip()
            if not s or s.startswith(('http', 'const ', 'let ', 'var ', '{', '}', '<', '[', 'payload', 'if ', '$', '//', 'geo_')):
                continue
            if s.startswith('[') or re.match(r'^(mitm|rewrite|task_local|filter|hostname)\b', s):
                continue
            if any(s.startswith(k) for k in stop):
                continue
            if re.match(r'^(Author|Name|Desc|LastMod)', s):
                continue
            if re.match(r'^XiaoMao[\s·_]*[:：@]', s):
                continue
            if re.match(r'^[🚨⚠❕❌✅★↗⬇️]', s):
                continue
            if 'http://' in s or 'https://' in s or 't.me/' in s:
                continue
            # 代码行不是标题
            if re.search(r'[`\[\]{}()]|=>|\bmsg\(|\blg\.|\bkv\.|\$\w+\(|["\']\s*[:,}]', s):
                continue
            # 使用步骤 / 编号列表不是标题
            if re.match(r'^\d+[、.．]', s) or re.match(r'^[（(]\d+[)）]', s):
                continue
            if ('>' in s and 'QX' in s) or s.startswith(('1、', '2、', '3、')):
                continue
            # 必须是中文标题行，纯英文 App 名（如 ParkFee）不作标题
            if re.search(r'[\u4e00-\u9fff]', s):
                t = clean_title(s); break
    # 3) 纯英文文件名/标识兜底，避免代码味标题
    if not t:
        t = fallback
    if re.match(r'^[\{\}\[\]<>/\\]|^(payload|const|let|var|if)\b|^\[|https?://|hostname\b', t) or t in ('test.js','test'):
        t = fallback
    # 过长标题截断到 40 字，避免弹窗标题溢出
    if len(t) > 40:
        t = t[:40].rstrip(' ，,·、#') + '…'
    return t, date

def script_path_from_url(u):
    """把 raw/blob URL 还原为仓库内路径。"""
    for prefix in (RAW, BLOB):
        if u.startswith(prefix):
            return u[len(prefix):]
    return None

def extract_guide(path):
    """从脚本头部提取使用方法；返回 (是否有定时任务配置行, 指引文本, 定时任务配置行)。"""
    try:
        head = open(path, encoding='utf-8').read(4000)
    except (UnicodeDecodeError, OSError):
        return False, '', ''
    # 锚点：优先「使用方法」，其次 [task_local] / 自动任务 说明块（覆盖 script/js 纯任务脚本）
    anchors = [x for x in (head.find('使用方法'), head.find('[task_local]')) if x >= 0]
    if not anchors:
        return False, '', ''
    i = min(anchors)
    tail = head[i:]
    ends = [x for x in (tail.find('[mitm]'), tail.find('[rewrite_local]'),
                        tail.find('[filter_local]'), tail.find('********************************/')) if x > 0]
    m = re.search(r'\n\s*\*/', tail)  # JSDoc 注释块结尾
    if m:
        ends.append(m.start())
    block = tail[:min(ends)] if ends else tail
    lines = []
    for raw in block.splitlines():
        s = raw.strip().lstrip('*#').strip()
        if s:
            lines.append(s)
    # cron 可能是 5 段（0 8 * * *）或 6 段（0 0 1 * * ?），后面紧跟脚本 URL
    task_re = re.compile(r'^(?:\S+\s+){5,6}https?://\S+')
    task = '\n'.join(l for l in lines if task_re.match(l))
    return bool(task), '\n'.join(lines), task

TAG_RE = re.compile(r'tag=([^,\n]+)')

def task_tag_for_self(task, path):
    """定时任务配置行指向脚本自身时，返回该行 tag 名称；否则返回空串。"""
    base = os.path.basename(path)
    for line in (task or '').splitlines():
        m = re.search(r'https?://\S+', line)
        if not m:
            continue
        url = m.group(0).rstrip(',')
        if os.path.basename(url) != base:
            continue
        tm = TAG_RE.search(line)
        if tm:
            return tm.group(1).strip()
    return ''

def has_rewrite_cfg(full, guide):
    """脚本是否带重写相关配置（mitm / rewrite_local / 引用重写脚本步骤）。
    注意：guide 里作为「解决方案」示例出现的 [filter_local] 不代表脚本本身是重写脚本。"""
    if re.search(r'^\s*\[(mitm|rewrite_local)\]', full, re.M):
        return True
    return '引用以下脚本' in (guide or '')

def enrich_item(x):
    """补充操作指引、按脚本配置修正命名与归属（生成前先清掉旧值）。"""
    for k in ('dual', 'guide', 'task', 'adapt'):
        x.pop(k, None)
    # 四端适配标记：三端均存在对应适配模块，或属于跨端通用 BoxJS 订阅
    if x.get('id') and (x['id'] in BOXSUBS or all(
            os.path.exists(os.path.join(REPO, 'adapt', app, x['id'] + '.' + ext))
            for app, ext in ADAPT_EXTS.items())):
        x['adapt'] = 1
    p = script_path_from_url(x.get('u', ''))
    if not p or not p.endswith('.js'):
        return
    fp = os.path.join(REPO, p)
    if not os.path.exists(fp):
        return
    try:
        full = open(fp, encoding='utf-8').read()
    except (UnicodeDecodeError, OSError):
        return
    has_task, guide, task = extract_guide(fp)
    if guide:
        x['guide'] = guide
    if task:
        x['task'] = task
    # 归属：只有定时任务配置、没有重写/mitm 配置 → 自动任务；两者都有 → 脚本 + 任务
    rewrite_cfg = has_rewrite_cfg(full, guide)
    if has_task and not rewrite_cfg:
        x['y'] = 'task'
        x['c'] = 'task'
        x.pop('dual', None)
    elif has_task and rewrite_cfg and x.get('y') == 'rewrite':
        x['dual'] = True
    # 命名：配置行指向自身时用其 tag；纯自动任务统一用配置行 tag（如「XiaoMao_Apple验证通道」）
    tg = task_tag_for_self(task, p)
    if not tg and x.get('y') == 'task':
        tm = TAG_RE.search(task or '')
        if tm:
            tg = tm.group(1).strip()
    if tg:
        tg = clean_title(tg)
        if tg:
            x['t'] = tg

def classify(path):
    """返回 (type_y, category_c, 是否收录)。"""
    p = path
    # 明确排除
    if p.startswith('adapt/') or '/source/' in p or '/backup/' in p or '/icon/' in p or '/demo/' in p:
        return None
    if p.endswith(('.png', '.jpg', '.jpeg', '.gif', '.DS_Store', '.gitignore')) or '配置图解' in p:
        return None
    # 分流规则
    if p.startswith('filter/') and p.endswith(('.list', '.yaml', '.yml')):
        return ('filter', 'filter', True)
    # 懒人完整配置 / 重写配置
    if p.endswith('.conf'):
        return ('config', 'config', True)
    if p.startswith('lazy/') and p.endswith(('.yaml', '.yml')):
        return ('config', 'config', True)
    # BoxJS 订阅 json
    if p.endswith('.json') and p.startswith('rewrite/boxJS/'):
        return ('sub', 'sub', True)
    # 文本规则 / snippet
    if p.endswith(('.txt', '.snippet')):
        return ('tool', 'tool', True)
    # 辅助脚本（非已收录的 boxJS 主脚本 / 任务脚本）
    if p.endswith('.js'):
        return ('tool', 'tool', True)  # 未被 existing 覆盖的 js
    # 文档
    if p.endswith('.md'):
        return ('doc', 'doc', True)
    if p.endswith(('.html',)):
        return ('doc', 'doc', True)
    return None

ADAPT_EXTS = {'surge': 'sgmodule', 'loon': 'plugin', 'stash': 'stoverride'}

# BoxJS 订阅为跨端通用 JSON，四端共用同一地址；配置键由 BoxJS 写入各端持久化存储
BOXSUBS = {
    'rewrite_boxJS_XiaoMao': {'name': 'BoxJS 辅助脚本订阅', 'apps': 22, 'settings': 90,
                              'url': 'https://raw.githubusercontent.com/xiaomaoJT/QxScript/main/rewrite/boxJS/XiaoMao.json'},
    'rewrite_boxJS_XiaoMaoReverseTools_json': {'name': '逆向工具箱订阅', 'apps': 4, 'settings': 49,
                              'url': 'https://raw.githubusercontent.com/xiaomaoJT/QxScript/main/rewrite/boxJS/XiaoMaoReverseTools.json'},
}
BOXJS_INSTALL = {
    'surge': ('https://api.boxjs.app/surge-install',
              'https://raw.githubusercontent.com/chavyleung/scripts/master/box/rewrite/boxjs.rewrite.surge.sgmodule'),
    'loon':  ('https://api.boxjs.app/loon-install',
              'https://raw.githubusercontent.com/chavyleung/scripts/master/box/rewrite/boxjs.rewrite.loon.plugin'),
    'stash': ('https://api.boxjs.app/stash-install',
              'https://raw.githubusercontent.com/chavyleung/scripts/master/box/rewrite/boxjs.rewrite.stash.stoverride'),
}

def parse_adapt(app, text):
    """解析三端适配模块，提取端专属元信息供详情页使用。"""
    name = ''
    mitm = []
    crons = []
    scripts = 0
    rules = []
    policies = set()
    rewrites = 0
    lines = text.splitlines()
    if app == 'stash':
        m = re.search(r'^name:\s*"?(.*?)"?\s*$', text, re.M)
        if m: name = m.group(1).strip()
        in_rules = False
        for i, l in enumerate(lines):
            if re.match(r'^\s*mitm:\s*$', l):
                for sub in lines[i + 1:]:
                    hm = re.match(r'^\s*-\s*"?([\w.\-*:]+)"?\s*$', sub)
                    if hm: mitm.append(hm.group(1))
                    elif sub.strip() and not sub.startswith(' '): break
            cm = re.search(r"^\s*cron:\s*'([^']+)'", l)
            if cm: crons.append(cm.group(1))
            if re.match(r'^rules:\s*$', l): in_rules = True; continue
            if in_rules:
                rm = re.match(r'^\s*-\s*[\'"]?([^,\'"]+),([^,\'"]+),([^,\'"]+)', l)
                if rm:
                    rules.append(rm.group(1))
                    policies.add(rm.group(3).strip().upper())
                elif l.strip() and not l.startswith(' '):
                    in_rules = False
        section = ''
        for idx, l in enumerate(lines):
            sm = re.match(r'^([a-z_-]+):\s*$', l)
            if sm: section = sm.group(1)
            if section == 'http' and re.match(r'^  script:\s*$', l):
                for sub in lines[idx + 1:]:
                    if re.match(r'^    - name:', sub): scripts += 1
                    elif sub.strip() and not sub.startswith(' '): break
            if section == 'http' and re.match(r'^  url-rewrite:\s*$', l):
                for sub in lines[idx + 1:]:
                    if re.match(r"^    -\s+'\S", sub): rewrites += 1
                    elif sub.strip() and not sub.startswith(' '): break
    else:
        nm = re.search(r'^#!name\s*=\s*(.+)$', text, re.M)
        if nm: name = nm.group(1).strip()
        in_script = in_mitm = in_rule = in_rewrite = False
        for l in lines:
            if re.match(r'^\[Script\]', l): in_script, in_mitm, in_rule, in_rewrite = True, False, False, False; continue
            if re.match(r'^\[Rule\]', l): in_script, in_mitm, in_rule, in_rewrite = False, False, True, False; continue
            if re.match(r'^\[(Rewrite|URL Rewrite|Header Rewrite)\]', l): in_script, in_mitm, in_rule, in_rewrite = False, False, False, True; continue
            if re.match(r'^\[(MITM|Mitm)\]', l): in_script, in_mitm, in_rule, in_rewrite = False, True, False, False; continue
            if l.startswith('['): in_script = in_mitm = in_rule = in_rewrite = False; continue
            if l.lstrip().startswith('#'): continue
            if in_script and l.strip():
                is_cron = ('type=cron' in l or bool(re.match(r'^cron\s+', l.strip())))
                if not is_cron: scripts += 1
                cm = re.search(r'cronexp="([^"]+)"', l)
                if cm: crons.append(cm.group(1))
                else:
                    lm = re.match(r'^cron\s+([0-9*/,\-\\\s]+?)\s+script-path=', l.strip())
                    if lm: crons.append(lm.group(1).strip().replace('\\', ''))
            if in_rewrite and l.strip() and not l.lstrip().startswith('#'):
                rewrites += 1
            if in_rule and l.strip() and not l.lstrip().startswith('#'):
                parts = [p.strip() for p in l.split(',')]
                if len(parts) >= 3:
                    rules.append(parts[0])
                    policies.add(parts[2].upper())
            if in_mitm:
                hm = re.match(r'^\s*hostname\s*=\s*(.*)$', l)
                if hm:
                    mitm = [h.replace('%INSERT%', '').strip() for h in hm.group(1).split(',') if h.replace('%INSERT%', '').strip()]
    crons = [c.replace('\\', '') for c in crons]
    out = {'name': name, 'mitm': mitm, 'cron': crons, 'scripts': scripts}
    if rules:
        out['kind'] = 'filter'
        out['rules'] = len(rules)
        out['policies'] = sorted(policies)
    elif rewrites:
        out['kind'] = 'rewrite'
        out['rewrites'] = rewrites
    return out

def build_adapt_meta():
    """扫描 adapt/ 下三端模块，生成轻量端专属元数据（不含 QX 指引）。"""
    root = os.path.join(REPO, 'adapt')
    meta = {}
    for app, ext in ADAPT_EXTS.items():
        d = os.path.join(root, app)
        if not os.path.isdir(d): continue
        for fn in sorted(os.listdir(d)):
            if not fn.endswith('.' + ext): continue
            ident = fn[:-(len(ext) + 1)]
            try:
                txt = open(os.path.join(d, fn), encoding='utf-8').read()
            except (UnicodeDecodeError, OSError):
                continue
            m = parse_adapt(app, txt)
            if ident == 'XiaoMaoNewBing':
                m['note'] = '需将 bing.com 分流至非国内节点，并通过 MITM 访问 www.bing.com/new 生效。'
            elif ident == 'XiaoMaoIP':
                m['note'] = 'Loon / Surge / Stash 无 Quantumult X 的 geo_location_checker 回调，此适配改为拦截 ip-api.com/json/ 响应并格式化输出出口 IP 信息，需开启 MITM 后主动访问该地址触发。'
            elif ident in ('ali_sign_auto', 'auto_githubMonitor'):
                m['note'] = '此模块为定时任务，无需 MITM 证书；执行时间可在客户端内按需调整。'
            elif ident == 'rewrite_boxJS_XiaoMaoAutoTask':
                m['kind'] = 'bundle'
                m['note'] = '由 Quantumult X 自动任务订阅重写，收录 34 条本仓库定时任务；不含 8 条事件脚本、6 条第三方脚本与 1 个文本片段。与对应单条定时模块二选一，避免重复运行。'
            meta.setdefault(ident, {})[app] = m
    for ident, info in BOXSUBS.items():
        for app, (install, manual) in BOXJS_INSTALL.items():
            meta.setdefault(ident, {})[app] = {
                'name': info['name'], 'kind': 'boxsub',
                'apps': info['apps'], 'settings': info['settings'],
                'subscribe': info['url'], 'install': install, 'manual': manual,
            }
    out = 'window.QX_ADAPT = ' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ';\n'
    open(os.path.join(WEB, 'adapt_data.js'), 'w', encoding='utf-8').write(out)
    print('adapt meta:', len(meta), 'ids; by app:',
          {app: sum(1 for v in meta.values() if app in v) for app in ADAPT_EXTS})

def main():
    existing, covered = load_existing()
    # 已有文档条目：raw 地址改为 GitHub blob 页面，Markdown 才能渲染查看
    for x in existing:
        if x.get('y') == 'doc' and x.get('u', '').startswith(RAW):
            x['u'] = BLOB + x['u'][len(RAW):]
        enrich_item(x)
    files = git_files()
    added = []
    for p in files:
        if p in covered:
            continue
        cls = classify(p)
        if not cls:
            continue
        y, c, _ = cls
        name = os.path.basename(p)
        ident = re.sub(r'\.[^.]+$', '', name)
        # id 全局唯一：用完整路径扁平化；不同扩展名的同名文件保留扩展名区分
        same_stem = [q for q in files if q.rsplit('.', 1)[0] == p.rsplit('.', 1)[0]]
        stem = p if len(same_stem) > 1 else p.rsplit('.', 1)[0]
        ident = re.sub(r'[^0-9A-Za-z\u4e00-\u9fff]+', '_', stem).strip('_')

        # 语义兜底标题（按类型 + 路径）
        sem = {
            'rewrite/boxJS/XiaoMao.json': 'BoxJS 辅助脚本订阅',
            'rewrite/boxJS/XiaoMaoAutoTask.json': '自动任务合集订阅',
            'rewrite/boxJS/XiaoMaoReverseTools.json': '逆向工具箱订阅',
        }
        fallback = sem.get(p, name)
        title, date = title_from_head(REPO + '/' + p, fallback)
        # 代码味 / JSON 片段标题退回语义兜底
        if re.match(r'^[\{\}\[`"\']|^(const|let|var|function)\b|^\W*msg\(', title) or title.count('`') >= 2:
            title = fallback
        if y == 'doc' and title in ('环境信息',):
            title = '使用说明 · ' + os.path.basename(os.path.dirname(p))
        item = {
            'id': ident,
            'n': name,
            't': title,
            'd': date,
            'c': c,
            'y': y,
            'u': (BLOB if y == 'doc' else RAW) + p,
        }
        enrich_item(item)
        added.append(item)
    data = existing + added
    out = 'window.QX_DATA = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
    open(OLD_WEB_DATA, 'w', encoding='utf-8').write(out)
    from collections import Counter
    print('existing:', len(existing), 'added:', len(added), 'total:', len(data))
    print('added by y:', Counter(x['y'] for x in added))
    print('added by c:', Counter(x['c'] for x in added))
    build_adapt_meta()

if __name__ == '__main__':
    main()
