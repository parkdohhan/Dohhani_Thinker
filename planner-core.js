/* ============================================================
   플래너 — 데이터 모델 · 정규화 · 노션 내보내기 파서 (UI 없음)
   ------------------------------------------------------------
   브라우저에서는 window.PILSA_PLANNER_CORE 로, Node 에서는 module.exports
   로 붙는다. DOM 에 기대지 않으므로 가져오기 로직을 Node 로 검증할 수 있다.

   모델
   ─────
   Item  = Database | Page              (planner_items 테이블: 한 행 = 한 item)
   Database { id, kind:"db", title, icon, props:[Prop], views:[View],
              template:[Block], order, createdAt, updatedAt }
   Prop     { id, name, type, options:[{id,name,color,group}],
              relation:{dbId, syncedPropId}, formula:{fn, propId},
              rollup:{relPropId, targetPropId, fn}, width, hidden }
            type: title · text · number · select · multi_select · status ·
                  date · checkbox · url · relation · formula · rollup · created_time
   View     { id, name, type:"table"|"board"|"calendar"|"gallery"|"list",
              groupBy, dateProp, sort:{propId,dir}, filters:[{propId,op,value}],
              hidden:[propId] }
   Page     { id, kind:"page", dbId, parentId, title, icon, props:{propId:value},
              blocks:[Block], deleted, order, createdAt, updatedAt }
            value: text/url → string · number → number|null · select/status → option name
                   multi_select → [name] · date → {start,end} · checkbox → bool
                   relation → [pageId]
   Block    { id, type, text(html 일부 허용), checked, indent, open, pageId, dbId, viewId, lang }
            type: paragraph h1 h2 h3 bulleted numbered todo toggle quote callout
                  divider code page database
   ============================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.PILSA_PLANNER_CORE = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  /* ─────────────────────── 기본 도구 ─────────────────────── */
  const uid = () => {
    const c = (typeof crypto !== "undefined" && crypto.randomUUID) ? crypto.randomUUID() : null;
    if (c) return c;
    // uuid v4 모양 — Supabase 의 uuid 컬럼에 그대로 들어간다
    const h = "0123456789abcdef"; let s = "";
    for (let i = 0; i < 36; i++) {
      if (i === 8 || i === 13 || i === 18 || i === 23) s += "-";
      else if (i === 14) s += "4";
      else if (i === 19) s += h[(Math.random() * 4 | 0) + 8];
      else s += h[Math.random() * 16 | 0];
    }
    return s;
  };
  const nowISO = () => new Date().toISOString();
  const todayISO = () => {
    const d = new Date(), z = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  };
  const isStr = (x) => typeof x === "string";
  const str = (x, d = "") => (isStr(x) ? x : d);
  const arr = (x) => (Array.isArray(x) ? x : []);
  const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});

  const PROP_TYPES = ["title", "text", "number", "select", "multi_select", "status", "date", "checkbox", "url", "relation", "formula", "rollup", "created_time"];
  const VIEW_TYPES = ["table", "board", "calendar", "gallery", "list"];
  const BLOCK_TYPES = ["paragraph", "h1", "h2", "h3", "bulleted", "numbered", "todo", "toggle", "quote", "callout", "divider", "code", "page", "database"];
  const COLORS = ["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"];
  const STATUS_GROUPS = ["todo", "inprogress", "done"];
  const FORMULA_FNS = ["is_done", "percent_done", "count", "days_until", "checked_ratio"];
  const ROLLUP_FNS = ["count", "count_done", "count_not_done", "percent_done", "sum"];

  /* ─────────────────────── 본문 HTML 정리 ─────────────────────── */
  // 블록 text 에는 굵게·기울임·취소선·밑줄·코드·링크만 남긴다
  const ALLOWED_TAGS = { b: "b", strong: "b", i: "i", em: "i", s: "s", del: "s", strike: "s", u: "u", code: "code", a: "a", br: "br" };
  function sanitizeInline(html) {
    html = str(html);
    if (!html) return "";
    let out = "";
    const re = /<\/?([a-zA-Z0-9]+)(\s[^<>]*)?>|[^<]+|</g;
    let m;
    const stack = [];
    while ((m = re.exec(html))) {
      const tok = m[0];
      if (tok[0] !== "<") { out += tok.replace(/</g, "&lt;"); continue; }
      if (tok === "<") { out += "&lt;"; continue; }
      const closing = tok[1] === "/";
      const name = m[1].toLowerCase();
      const mapped = ALLOWED_TAGS[name];
      if (!mapped) continue; // 허용 밖 태그는 벗기고 속은 남긴다
      if (mapped === "br") { out += "<br>"; continue; }
      if (closing) {
        const i = stack.lastIndexOf(mapped);
        if (i >= 0) { stack.splice(i, 1); out += `</${mapped}>`; }
        continue;
      }
      if (mapped === "a") {
        const href = (m[2] || "").match(/href\s*=\s*"([^"]*)"|href\s*=\s*'([^']*)'/i);
        const url = href ? (href[1] || href[2] || "") : "";
        if (!/^(https?:|mailto:|#)/i.test(url)) { continue; }
        out += `<a href="${url.replace(/"/g, "&quot;")}" target="_blank" rel="noopener">`;
        stack.push("a");
        continue;
      }
      out += `<${mapped}>`; stack.push(mapped);
    }
    while (stack.length) out += `</${stack.pop()}>`;
    return out;
  }
  const htmlToText = (html) => str(html).replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  const escHtml = (s) => String(s == null ? "" : s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

  /* ─────────────────────── 정규화 ─────────────────────── */
  function normOption(o) {
    o = obj(o);
    const name = str(o.name).trim();
    return { id: str(o.id) || uid(), name, color: COLORS.includes(o.color) ? o.color : "default", group: STATUS_GROUPS.includes(o.group) ? o.group : undefined };
  }
  function normProp(p) {
    p = obj(p);
    const type = PROP_TYPES.includes(p.type) ? p.type : "text";
    const out = { id: str(p.id) || uid(), name: str(p.name).trim() || "속성", type };
    if (type === "select" || type === "multi_select" || type === "status") {
      out.options = arr(p.options).map(normOption).filter((o) => o.name);
      if (type === "status") out.options.forEach((o) => { if (!o.group) o.group = "todo"; });
    }
    if (type === "relation") out.relation = { dbId: str(obj(p.relation).dbId), syncedPropId: str(obj(p.relation).syncedPropId) || "" };
    if (type === "formula") out.formula = { fn: FORMULA_FNS.includes(obj(p.formula).fn) ? p.formula.fn : "count", propId: str(obj(p.formula).propId) };
    if (type === "rollup") out.rollup = { relPropId: str(obj(p.rollup).relPropId), targetPropId: str(obj(p.rollup).targetPropId), fn: ROLLUP_FNS.includes(obj(p.rollup).fn) ? p.rollup.fn : "count" };
    if (typeof p.width === "number" && p.width > 40) out.width = Math.round(p.width);
    if (p.hidden) out.hidden = true;
    return out;
  }
  function normView(v) {
    v = obj(v);
    return {
      id: str(v.id) || uid(),
      name: str(v.name).trim() || "보기",
      type: VIEW_TYPES.includes(v.type) ? v.type : "table",
      groupBy: str(v.groupBy),
      dateProp: str(v.dateProp),
      mode: v.mode === "week" ? "week" : "month",
      sort: v.sort && isStr(v.sort.propId) ? { propId: v.sort.propId, dir: v.sort.dir === "desc" ? "desc" : "asc" } : null,
      filters: arr(v.filters).filter((f) => f && isStr(f.propId)).map((f) => ({ propId: f.propId, op: str(f.op) || "is", value: f.value == null ? "" : f.value })),
      hidden: arr(v.hidden).filter(isStr),
    };
  }
  function normBlock(b) {
    b = obj(b);
    const type = BLOCK_TYPES.includes(b.type) ? b.type : "paragraph";
    const out = { id: str(b.id) || uid(), type, text: type === "code" ? str(b.text) : sanitizeInline(b.text), indent: Math.max(0, Math.min(4, b.indent | 0)) };
    if (type === "todo") out.checked = !!b.checked;
    if (type === "toggle") out.open = b.open !== false;
    if (type === "page") out.pageId = str(b.pageId);
    if (type === "database") { out.dbId = str(b.dbId); out.viewId = str(b.viewId); }
    if (type === "code") out.lang = str(b.lang);
    if (type === "callout") out.icon = str(b.icon) || "💡";
    return out;
  }
  function normDatabase(d) {
    d = obj(d);
    const props = arr(d.props).map(normProp);
    if (!props.some((p) => p.type === "title")) props.unshift({ id: uid(), name: "이름", type: "title" });
    const views = arr(d.views).map(normView);
    if (!views.length) views.push(normView({ name: "표", type: "table" }));
    return {
      id: str(d.id) || uid(), kind: "db",
      title: str(d.title).trim() || "제목 없음", icon: str(d.icon),
      props, views,
      template: arr(d.template).map(normBlock),
      parentId: str(d.parentId),
      order: typeof d.order === "number" ? d.order : 0,
      deleted: !!d.deleted,
      createdAt: str(d.createdAt) || nowISO(), updatedAt: str(d.updatedAt) || nowISO(),
    };
  }
  function normValue(type, v) {
    switch (type) {
      case "title": case "text": case "url": return str(v);
      case "number": return typeof v === "number" && isFinite(v) ? v : (isStr(v) && v.trim() && isFinite(Number(v)) ? Number(v) : null);
      case "select": case "status": return str(v);
      case "multi_select": return arr(v).filter(isStr);
      case "date": {
        if (isStr(v)) return v ? { start: v.slice(0, 10), end: "" } : null;
        v = obj(v); const s = str(v.start).slice(0, 10); return s ? { start: s, end: str(v.end).slice(0, 10) } : null;
      }
      case "checkbox": return !!v;
      case "relation": return arr(v).filter(isStr);
      default: return v == null ? null : v;
    }
  }
  function normPage(p, dbById) {
    p = obj(p);
    const db = dbById && dbById.get ? dbById.get(str(p.dbId)) : null;
    const props = {};
    if (db) for (const pr of db.props) { if (pr.type === "title" || pr.type === "formula" || pr.type === "rollup" || pr.type === "created_time") continue; const raw = obj(p.props)[pr.id]; if (raw !== undefined) props[pr.id] = normValue(pr.type, raw); }
    else for (const [k, v] of Object.entries(obj(p.props))) props[k] = v;
    return {
      id: str(p.id) || uid(), kind: "page",
      dbId: str(p.dbId), parentId: str(p.parentId),
      title: str(p.title), icon: str(p.icon),
      props, blocks: arr(p.blocks).map(normBlock),
      deleted: !!p.deleted,
      order: typeof p.order === "number" ? p.order : 0,
      createdAt: str(p.createdAt) || nowISO(), updatedAt: str(p.updatedAt) || nowISO(),
    };
  }
  function normItem(it, dbById) { return obj(it).kind === "db" ? normDatabase(it) : normPage(it, dbById); }

  /* ─────────────────────── 계산 속성 ─────────────────────── */
  function optionOf(prop, name) { return prop && prop.options ? prop.options.find((o) => o.name === name) : null; }
  function isDoneValue(prop, v) {
    if (!prop) return false;
    if (prop.type === "checkbox") return !!v;
    if (prop.type === "status") { const o = optionOf(prop, v); return !!(o && o.group === "done"); }
    if (prop.type === "select") return /^(done|complete|completed|완료|끝)$/i.test(str(v).trim());
    return false;
  }
  // 한 페이지의 속성값. formula/rollup/created_time 은 여기서 계산된다.
  function pageValue(page, prop, ctx) {
    if (!prop) return null;
    if (prop.type === "title") return page.title;
    if (prop.type === "created_time") return page.createdAt;
    if (prop.type === "formula") return formulaValue(page, prop, ctx);
    if (prop.type === "rollup") return rollupValue(page, prop, ctx);
    const v = page.props[prop.id];
    return v === undefined ? null : v;
  }
  function relatedPages(page, relProp, ctx) {
    if (!relProp || relProp.type !== "relation") return [];
    return arr(page.props[relProp.id]).map((id) => ctx.pageById.get(id)).filter((p) => p && !p.deleted);
  }
  function formulaValue(page, prop, ctx) {
    const db = ctx.dbById.get(page.dbId); if (!db) return null;
    const f = prop.formula || {}; const target = db.props.find((p) => p.id === f.propId);
    switch (f.fn) {
      case "is_done": return isDoneValue(target, target ? pageValue(page, target, ctx) : null);
      case "count": return relatedPages(page, target, ctx).length;
      case "percent_done": {
        const rel = relatedPages(page, target, ctx); if (!rel.length) return null;
        const tdb = ctx.dbById.get(target.relation.dbId); if (!tdb) return null;
        const sp = tdb.props.find((p) => p.type === "status") || tdb.props.find((p) => p.type === "checkbox");
        if (!sp) return null;
        const done = rel.filter((r) => isDoneValue(sp, r.props[sp.id])).length;
        return Math.round((done / rel.length) * 100);
      }
      case "days_until": {
        const d = target ? pageValue(page, target, ctx) : null; if (!d || !d.start) return null;
        return Math.round((Date.parse(d.start + "T00:00:00") - Date.parse(todayISO() + "T00:00:00")) / 86400000);
      }
      case "checked_ratio": {
        const cbs = db.props.filter((p) => p.type === "checkbox"); if (!cbs.length) return null;
        const n = cbs.filter((p) => !!page.props[p.id]).length;
        return Math.round((n / cbs.length) * 100);
      }
      default: return null;
    }
  }
  function rollupValue(page, prop, ctx) {
    const db = ctx.dbById.get(page.dbId); if (!db) return null;
    const r = prop.rollup || {}; const relProp = db.props.find((p) => p.id === r.relPropId);
    if (!relProp || relProp.type !== "relation") return null;
    const rel = relatedPages(page, relProp, ctx);
    const tdb = ctx.dbById.get(relProp.relation.dbId); if (!tdb) return rel.length;
    const tp = tdb.props.find((p) => p.id === r.targetPropId);
    switch (r.fn) {
      case "count": return rel.length;
      case "count_done": return rel.filter((x) => isDoneValue(tp, tp ? pageValue(x, tp, ctx) : null)).length;
      case "count_not_done": return rel.filter((x) => !isDoneValue(tp, tp ? pageValue(x, tp, ctx) : null)).length;
      case "percent_done": return rel.length ? Math.round(rel.filter((x) => isDoneValue(tp, tp ? pageValue(x, tp, ctx) : null)).length / rel.length * 100) : null;
      case "sum": return rel.reduce((s, x) => s + (Number(tp ? pageValue(x, tp, ctx) : 0) || 0), 0);
      default: return rel.length;
    }
  }
  // 화면에 찍을 문자열
  function displayValue(prop, v) {
    if (v == null || v === "") return "";
    switch (prop.type) {
      case "date": return v.start ? (v.end ? `${v.start} → ${v.end}` : v.start) : "";
      case "checkbox": return v ? "✓" : "";
      case "multi_select": case "relation": return arr(v).join(", ");
      case "formula": return typeof v === "boolean" ? (v ? "✓" : "") : (prop.formula && (prop.formula.fn === "percent_done" || prop.formula.fn === "checked_ratio") ? v + "%" : String(v));
      case "rollup": return prop.rollup && prop.rollup.fn === "percent_done" ? v + "%" : String(v);
      case "created_time": return str(v).slice(0, 10);
      default: return String(v);
    }
  }
  // 정렬 키
  function sortKey(prop, v) {
    if (v == null) return null;
    switch (prop.type) {
      case "date": return v.start || null;
      case "checkbox": return v ? 1 : 0;
      case "number": return v;
      case "status": case "select": { const i = prop.options.findIndex((o) => o.name === v); return i < 0 ? 9999 : i; }
      case "multi_select": case "relation": return arr(v).length;
      default: return typeof v === "number" || typeof v === "boolean" ? v : String(v).toLowerCase();
    }
  }

  /* ─────────────────────── 양방향 관계 ─────────────────────── */
  // 관계 속성은 쌍으로 묶인다(syncedPropId). 한쪽을 바꾸면 반대쪽도 맞춘다.
  function syncRelation(page, prop, nextIds, ctx) {
    const prevIds = arr(page.props[prop.id]);
    page.props[prop.id] = nextIds.slice();
    const touched = [];
    const tdb = ctx.dbById.get(prop.relation.dbId);
    const back = tdb && prop.relation.syncedPropId ? tdb.props.find((p) => p.id === prop.relation.syncedPropId) : null;
    if (!back) return touched;
    for (const id of prevIds) if (!nextIds.includes(id)) { const o = ctx.pageById.get(id); if (o) { o.props[back.id] = arr(o.props[back.id]).filter((x) => x !== page.id); touched.push(o); } }
    for (const id of nextIds) if (!prevIds.includes(id)) { const o = ctx.pageById.get(id); if (o) { const cur = arr(o.props[back.id]); if (!cur.includes(page.id)) { o.props[back.id] = cur.concat(page.id); touched.push(o); } } }
    return touched;
  }

  /* ─────────────────────── 날짜 ─────────────────────── */
  function parseKoDate(s) {
    // "2026년 6월 8일", "2026년 5월 25일 오후 10:17", "6월 13" (연도 없음 → null), "June 1, 2026"
    s = str(s).trim(); if (!s) return null;
    let m = s.match(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일(?:\s*(오전|오후)\s*(\d{1,2}):(\d{2}))?/);
    if (m) {
      let hh = m[5] ? Number(m[5]) : 0; if (m[4] === "오후" && hh < 12) hh += 12; if (m[4] === "오전" && hh === 12) hh = 0;
      return { date: `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`, time: m[5] ? `${String(hh).padStart(2, "0")}:${m[6]}` : "" };
    }
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return { date: m[0], time: "" };
    const en = Date.parse(s); if (!isNaN(en) && /\d{4}/.test(s)) { const d = new Date(en); const z = (n) => String(n).padStart(2, "0"); return { date: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`, time: "" }; }
    return null;
  }
  function parseKoMD(s) { const m = str(s).match(/(\d{1,2})월\s*(\d{1,2})/); return m ? `${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : ""; }

  /* ─────────────────────── CSV ─────────────────────── */
  function parseCSV(t) {
    t = str(t).replace(/^﻿/, "");
    const rows = []; let row = [], f = "", q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; }
      else if (c !== "\r") f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows.filter((r) => r.length > 1 || (r[0] || "").trim());
  }

  /* ─────────────────────── 작은 HTML 파서 ─────────────────────── */
  // 노션 내보내기 HTML 은 기계가 찍은 규칙적인 마크업이라 이 정도면 충분하다.
  const VOID = new Set(["img", "br", "hr", "input", "meta", "link", "col"]);
  function parseHTML(html) {
    const root = { tag: "#root", attrs: {}, children: [] };
    const stack = [root];
    const re = /<!--[\s\S]*?-->|<(\/)?([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^\s=\/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/)?>|[^<]+|</g;
    let m;
    while ((m = re.exec(html))) {
      const tok = m[0];
      if (tok.startsWith("<!--")) continue;
      if (tok[0] !== "<" || tok === "<") { stack[stack.length - 1].children.push({ text: tok === "<" ? "&lt;" : tok }); continue; }
      const tag = m[2].toLowerCase();
      if (tag === "style" || tag === "script") { // 통째로 건너뛴다
        const end = html.indexOf(`</${tag}`, re.lastIndex); if (end > 0) re.lastIndex = html.indexOf(">", end) + 1; continue;
      }
      if (m[1]) { // 닫는 태그
        for (let i = stack.length - 1; i > 0; i--) if (stack[i].tag === tag) { stack.length = i; break; }
        continue;
      }
      const attrs = {};
      for (const a of (m[3] || "").matchAll(/([^\s=\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1].toLowerCase()] = a[2] != null ? a[2] : a[3] != null ? a[3] : a[4] != null ? a[4] : "";
      const node = { tag, attrs, children: [] };
      stack[stack.length - 1].children.push(node);
      if (!m[4] && !VOID.has(tag)) stack.push(node);
    }
    return root;
  }
  const decodeEntities = (s) => str(s).replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
  function textOf(n) { if (!n) return ""; if (n.text != null) return decodeEntities(n.text); return n.children.map(textOf).join(""); }
  function cls(n) { return n && n.attrs ? str(n.attrs.class).split(/\s+/) : []; }
  function hasCls(n, c) { return cls(n).includes(c); }
  function find(n, pred) { if (!n) return null; if (n.tag && pred(n)) return n; for (const c of n.children || []) { const r = find(c, pred); if (r) return r; } return null; }
  function findAll(n, pred, out = []) { if (!n) return out; if (n.tag && pred(n)) out.push(n); for (const c of n.children || []) findAll(c, pred, out); return out; }
  // 인라인 HTML 을 다시 문자열로 (허용 태그만)
  function inlineHtml(n) {
    if (n.text != null) return n.text.replace(/</g, "&lt;");
    const inner = n.children.map(inlineHtml).join("");
    const t = n.tag;
    if (t === "strong" || t === "b") return `<b>${inner}</b>`;
    if (t === "em" || t === "i") return `<i>${inner}</i>`;
    if (t === "del" || t === "s") return `<s>${inner}</s>`;
    if (t === "u") return `<u>${inner}</u>`;
    if (t === "code") return `<code>${inner}</code>`;
    if (t === "br") return "<br>";
    if (t === "a") { const href = str(n.attrs.href); return /^https?:/i.test(href) ? `<a href="${href.replace(/"/g, "&quot;")}">${inner}</a>` : inner; }
    if (t === "img") return "";
    if (t === "mark" || t === "span") { const c = str(n.attrs.class); return /highlight-/.test(c) && !/highlight-default/.test(c) ? `<b>${inner}</b>` : inner; }
    if (t === "div" && hasCls(n, "indented")) return "";
    return inner;
  }
  const notionIdFromName = (name) => { const m = str(name).match(/([0-9a-f]{32})(?:\.html|\.csv|\.md)?$/i); return m ? m[1].toLowerCase() : ""; };
  const dashId = (hex32) => hex32 ? `${hex32.slice(0, 8)}-${hex32.slice(8, 12)}-${hex32.slice(12, 16)}-${hex32.slice(16, 20)}-${hex32.slice(20)}` : "";
  const idFromHref = (href) => { let h = str(href); try { h = decodeURIComponent(h); } catch (_) {} const m = h.match(/([0-9a-f]{32})(?:\.html|\?|$)/i) || h.match(/-([0-9a-f]{32})/i); return m ? dashId(m[1].toLowerCase()) : ""; };
  const colorFromCls = (n) => { const m = str(n && n.attrs && n.attrs.class).match(/select-value-color-(\w+)/); return m && COLORS.includes(m[1]) ? m[1] : "default"; };

  /* ─────────────────────── 노션 페이지 HTML → 페이지 ─────────────────────── */
  function parseNotionPage(html, fileName) {
    const doc = parseHTML(html);
    const article = find(doc, (n) => n.tag === "article") || doc;
    const id = str(article.attrs && article.attrs.id) || dashId(notionIdFromName(fileName)) || uid();
    const titleNode = find(article, (n) => n.tag === "h1" && hasCls(n, "page-title"));
    const title = textOf(titleNode).trim();
    const iconMeta = find(doc, (n) => n.tag === "meta" && n.attrs.name === "data-notion-page-icon");
    const iconRaw = iconMeta ? str(iconMeta.attrs.content) : "";
    const icon = /^\/icons\//.test(iconRaw) || /^https?:/.test(iconRaw) ? "" : iconRaw; // svg 아이콘은 버리고 이모지만 남긴다
    // 속성 표
    const props = []; // [{name, type, value, color?, options?}]
    const table = find(article, (n) => n.tag === "table" && hasCls(n, "properties"));
    if (table) {
      for (const tr of findAll(table, (n) => n.tag === "tr")) {
        const type = (cls(tr).find((c) => c.startsWith("property-row-")) || "").replace("property-row-", "");
        const th = find(tr, (n) => n.tag === "th"), td = find(tr, (n) => n.tag === "td");
        const name = textOf(th).trim();
        let value = null, meta = {};
        if (type === "date") { const t = find(td, (n) => n.tag === "time"); const dt = t ? str(t.attrs.datetime) : ""; value = dt ? { start: dt.slice(0, 10), end: "" } : null; const raw = textOf(td).trim(); const rng = raw.match(/→\s*(\d{4}년\s*\d{1,2}월\s*\d{1,2}일)/); if (value && rng) { const e = parseKoDate(rng[1]); if (e) value.end = e.date; } }
        else if (type === "checkbox" || type === "formula" && find(td, (n) => n.tag === "input")) { const inp = find(td, (n) => n.tag === "input"); value = inp ? hasCls(inp, "checkbox-on") : false; if (type === "formula") meta.formulaIsCheckbox = true; }
        else if (type === "select" || type === "status" || type === "multi_select") {
          const spans = findAll(td, (n) => n.tag === "span" && (hasCls(n, "selected-value") || hasCls(n, "status-value")));
          const vals = spans.map((s) => ({ name: textOf(s).trim(), color: colorFromCls(s) })).filter((v) => v.name);
          meta.options = vals;
          value = type === "multi_select" ? vals.map((v) => v.name) : (vals[0] ? vals[0].name : "");
        }
        else if (type === "relation") { const as = findAll(td, (n) => n.tag === "a"); value = as.map((a) => ({ id: idFromHref(a.attrs.href), name: textOf(a).trim() })); }
        else if (type === "number") { const t = textOf(td).trim(); value = t && isFinite(Number(t)) ? Number(t) : null; }
        else if (type === "url") { const a = find(td, (n) => n.tag === "a"); value = a ? str(a.attrs.href) : textOf(td).trim(); }
        else value = textOf(td).trim();
        props.push({ name, type, value, ...meta });
      }
    }
    // 본문
    const bodyNode = find(article, (n) => n.tag === "div" && hasCls(n, "page-body"));
    const { blocks, dbRefs, pageRefs } = bodyNode ? bodyToBlocks(bodyNode) : { blocks: [], dbRefs: [], pageRefs: [] };
    return { id, title, icon, props, blocks, dbRefs, pageRefs, fileName };
  }
  // 본문 노드 → 평평한 블록 목록(indent 로 중첩 표현)
  function bodyToBlocks(bodyNode) {
    const blocks = [], dbRefs = [], pageRefs = [];
    const push = (b) => { blocks.push(b); return b; };
    function walk(n, indent) {
      if (n.text != null) { if (n.text.trim()) push({ type: "paragraph", text: n.text.trim(), indent }); return; }
      const t = n.tag;
      if (t === "h1" || t === "h2" || t === "h3") { push({ type: t, text: inlineHtml(n), indent }); return; }
      if (t === "p") { push({ type: "paragraph", text: inlineHtml(n), indent }); return; }
      if (t === "hr") { push({ type: "divider", text: "", indent }); return; }
      if (t === "blockquote") { push({ type: "quote", text: inlineHtml(n), indent }); return; }
      if (t === "pre") { push({ type: "code", text: textOf(n), indent, lang: "" }); return; }
      if (t === "ul" || t === "ol") {
        const todo = hasCls(n, "to-do-list");
        for (const li of n.children.filter((c) => c.tag === "li")) {
          const sub = li.children.find((c) => c.tag === "div" && hasCls(c, "indented"));
          const own = { ...li, children: li.children.filter((c) => c !== sub) };
          if (todo) { const inp = find(own, (c) => c.tag === "input"); push({ type: "todo", text: inlineHtml({ ...own, children: own.children.filter((c) => c.tag !== "input") }), indent, checked: inp ? hasCls(inp, "checkbox-on") : false }); }
          else push({ type: t === "ul" ? "bulleted" : "numbered", text: inlineHtml(own), indent });
          if (sub) for (const c of sub.children) walk(c, indent + 1);
        }
        return;
      }
      if (t === "details") {
        const summary = n.children.find((c) => c.tag === "summary");
        const inner = n.children.find((c) => c.tag === "div" && hasCls(c, "indented"));
        push({ type: "toggle", text: inlineHtml(summary || { children: [] }), indent, open: "open" in (n.attrs || {}) });
        if (inner) for (const c of inner.children) walk(c, indent + 1);
        return;
      }
      if (t === "figure") {
        if (hasCls(n, "callout")) { const iconN = find(n, (c) => c.tag === "span" && hasCls(c, "icon")); const body = n.children.find((c) => c.tag === "div" && c !== iconN) || n; push({ type: "callout", text: inlineHtml(body), indent, icon: iconN ? textOf(iconN).trim() : "💡" }); return; }
        if (hasCls(n, "link-to-page")) { const a = find(n, (c) => c.tag === "a"); const ref = a ? { id: idFromHref(a.attrs.href), name: textOf(a).trim() } : null; if (ref && ref.id) { pageRefs.push(ref); push({ type: "page", text: ref.name, indent, pageId: ref.id }); } return; }
        if (hasCls(n, "image")) { const img = find(n, (c) => c.tag === "img"); const src = img ? str(img.attrs.src) : ""; push({ type: "paragraph", text: src ? `<a href="${/^https?:/.test(src) ? src : "#"}">🖼 ${escHtml(src.split("/").pop() || "image")}</a>` : "🖼", indent }); return; }
        if (hasCls(n, "bookmark")) { const a = find(n, (c) => c.tag === "a"); push({ type: "paragraph", text: a ? `<a href="${str(a.attrs.href)}">${inlineHtml(a)}</a>` : inlineHtml(n), indent }); return; }
        for (const c of n.children) walk(c, indent); return;
      }
      if (t === "div" && hasCls(n, "collection-content")) {
        const titleN = find(n, (c) => c.tag === "h4" && hasCls(c, "collection-title"));
        const ref = { name: textOf(titleN).trim(), id: str(n.attrs.id) };
        dbRefs.push(ref);
        push({ type: "database", text: ref.name, indent, dbId: "", viewId: "", __ref: ref });
        return;
      }
      if (t === "table" && hasCls(n, "collection-content")) return; // 인라인 DB 표의 행들은 CSV 가 맡는다
      if (t === "table") { // 단순 표 → 줄마다 한 문단
        for (const tr of findAll(n, (c) => c.tag === "tr")) { const cells = findAll(tr, (c) => c.tag === "td" || c.tag === "th").map((c) => textOf(c).trim()); if (cells.join("").trim()) push({ type: "paragraph", text: escHtml(cells.join(" · ")), indent }); }
        return;
      }
      if (t === "img" || t === "style" || t === "script") return;
      // column-list / column / indented / 그 밖의 div 는 그냥 속을 편다
      for (const c of n.children) walk(c, indent);
    }
    for (const c of bodyNode.children) walk(c, 0);
    // 비어 있는 꼬리 문단 정리
    while (blocks.length && blocks[blocks.length - 1].type === "paragraph" && !htmlToText(blocks[blocks.length - 1].text).trim()) blocks.pop();
    return { blocks: blocks.map((b) => { const nb = normBlock(b); if (b.__ref) nb.__ref = b.__ref; return nb; }), dbRefs, pageRefs };
  }

  /* ─────────────────────── 노션 내보내기 전체 → 플래너 ─────────────────────── */
  // files: [{ name, text }]  (zip 을 풀어 html/csv 만 넘긴다)
  // 돌려주는 것: { databases:[Database], pages:[Page], home: Page|null, report:{…} }
  const CSV_DB_TITLE = (name) => str(name).replace(/\.csv$/i, "").replace(/\s*[0-9a-f]{32}$/i, "").replace(/_all$/i, "").trim();
  const HTML_TITLE_OF = (name) => str(name).replace(/\.html$/i, "").replace(/\s*[0-9a-f]{32}$/i, "").trim();
  const normName = (s) => str(s).replace(/\s+/g, " ").trim().toLowerCase();

  function guessTypeFromValues(vals) {
    const v = vals.filter((x) => x !== "");
    if (!v.length) return "text";
    if (v.every((x) => x === "Yes" || x === "No")) return "checkbox";
    if (v.every((x) => isFinite(Number(x)))) return "number";
    if (v.every((x) => parseKoDate(x) || parseKoMD(x))) return "date";
    if (v.every((x) => /\([^()]*\.html\)|\(https?:\/\/app\.notion\.com[^)]*\)/.test(x))) return "relation";
    const distinct = new Set(v.map((x) => x.trim()));
    if (distinct.size <= Math.max(12, v.length / 4) && [...distinct].every((x) => x.length <= 40)) return v.some((x) => x.includes(",")) && [...distinct].some((x) => x.split(",").length > 1 && x.split(",").every((y) => distinct.has(y.trim()))) ? "multi_select" : "select";
    return "text";
  }
  function splitRelationCell(cell) {
    // "이름 (링크), 이름2 (링크2)" → [{name,id}]
    const out = [];
    for (const m of str(cell).matchAll(/([^,()]*(?:\([^()]*\)[^,()]*)*?)\s*\(((?:[^()]|\([^()]*\))*?(?:\.html|pvs=21))\)/g)) {
      const name = m[1].trim(); const id = idFromHref(m[2]);
      if (name || id) out.push({ name, id });
    }
    return out;
  }

  function importNotion(files, opts) {
    opts = opts || {};
    const now = nowISO();
    const htmlFiles = files.filter((f) => /\.html?$/i.test(f.name));
    const csvFiles = files.filter((f) => /\.csv$/i.test(f.name) && !/_all\.csv$/i.test(f.name));
    const report = { pages: 0, databases: 0, diary: 0, skipped: 0, notes: [] };

    // 1) 모든 HTML 페이지
    const pages = htmlFiles.map((f) => { try { return parseNotionPage(f.text, f.name); } catch (e) { report.skipped++; return null; } }).filter(Boolean);
    const pageById = new Map(pages.map((p) => [p.id, p]));
    const pagesByTitle = new Map(); for (const p of pages) { const k = normName(p.title); if (!pagesByTitle.has(k)) pagesByTitle.set(k, []); pagesByTitle.get(k).push(p); }

    // 2) CSV → 데이터베이스 (제목이 같은 CSV 는 복제본 → 하나로 합친다)
    const dbs = []; // { id, title, header, rows, props:[Prop], colToProp:Map }
    const seenTitle = new Map();
    for (const f of csvFiles) {
      const rows = parseCSV(f.text); if (!rows.length) continue;
      const title = CSV_DB_TITLE(f.name);
      const key = normName(title);
      if (seenTitle.has(key)) { seenTitle.get(key).rows.push(...rows.slice(1)); seenTitle.get(key).dupFiles++; continue; }
      const db = { id: dashId(notionIdFromName(f.name)) || uid(), title, header: rows[0].map((h) => h.trim()), rows: rows.slice(1), dupFiles: 0 };
      dbs.push(db); seenTitle.set(key, db);
    }
    report.databases = dbs.length;

    // 어느 페이지가 어느 DB 의 것인가: 속성 이름 겹침으로 판단
    const dbOfPage = new Map();
    for (const p of pages) {
      if (!p.props.length) continue;
      const names = new Set(p.props.map((x) => normName(x.name)).filter(Boolean));
      let best = null, bestN = 0;
      for (const db of dbs) { const n = db.header.filter((h) => names.has(normName(h))).length; if (n > bestN) { bestN = n; best = db; } }
      if (best && bestN >= 2) dbOfPage.set(p.id, best);
    }

    // 3) DB 속성 정의 — HTML 의 타입을 우선, 없으면 값으로 추정
    for (const db of dbs) {
      const htmlPages = pages.filter((p) => dbOfPage.get(p.id) === db);
      db.props = []; db.colToProp = new Map();
      const typeByName = new Map(), colorByName = new Map(), formulaCheckbox = new Set();
      for (const p of htmlPages) for (const pr of p.props) {
        const k = normName(pr.name);
        if (!typeByName.has(k) && pr.type) typeByName.set(k, pr.type);
        if (pr.formulaIsCheckbox) formulaCheckbox.add(k);
        if (pr.options) { if (!colorByName.has(k)) colorByName.set(k, new Map()); for (const o of pr.options) if (!colorByName.get(k).has(o.name)) colorByName.get(k).set(o.name, o.color); }
      }
      db.header.forEach((col, i) => {
        const k = normName(col);
        if (!col) return;
        let type = typeByName.get(k);
        const vals = db.rows.map((r) => str(r[i]));
        if (!type) type = guessTypeFromValues(vals);
        if (i === 0) type = "title";
        if (/^(생성일|생성 일시|created time|created)$/i.test(col.trim())) type = "created_time";
        if (type === "formula" && formulaCheckbox.has(k)) type = "formula";
        if (type === "rollup" || type === "formula") { /* 뒤에서 특별 처리 */ }
        const prop = { id: uid(), name: col, type: PROP_TYPES.includes(type) ? type : "text", __col: i };
        if (type === "select" || type === "multi_select" || type === "status") {
          const names = new Set();
          for (const v of vals) { if (!v) continue; if (type === "multi_select") v.split(",").forEach((x) => { if (x.trim()) names.add(x.trim()); }); else names.add(v.trim()); }
          const cmap = colorByName.get(k) || new Map();
          for (const [n] of cmap) names.add(n);
          prop.options = [...names].map((n) => ({ id: uid(), name: n, color: cmap.get(n) || "default" }));
          prop.options.forEach((o) => { if (o.color !== "default") return; const n = o.name.toLowerCase(); o.color = /^(done|complete|완료)/.test(n) ? "green" : /not started|시작 전|not yet/.test(n) ? "gray" : /progress|진행/.test(n) ? "blue" : /실패|fail|high|긴급/.test(n) ? "red" : /부분|medium|보통/.test(n) ? "yellow" : /low|낮음/.test(n) ? "gray" : "default"; });
          if (type === "status") prop.options.forEach((o) => { o.group = /^(done|complete|완료|끝)/i.test(o.name) ? "done" : /progress|진행|waiting|대기/i.test(o.name) ? "inprogress" : /성공|실패|fail/i.test(o.name) ? "done" : "todo"; });
        }
        db.props.push(prop); db.colToProp.set(i, prop);
      });
      db.props.forEach((p, i) => { if (i > 0 && p.type === "title") p.type = "text"; });
    }

    // 4) 관계 속성의 상대 DB 찾기 — 셀의 링크가 어느 DB 의 페이지를 가리키나 / 같은 DB 인가
    const dbById = new Map(dbs.map((d) => [d.id, d]));
    const rowTitleIndex = new Map(); for (const db of dbs) for (const r of db.rows) { const k = normName(r[0]); if (k && !rowTitleIndex.has(k)) rowTitleIndex.set(k, db); }
    const dbByRowTitle = (name) => rowTitleIndex.get(normName(name)) || null;
    for (const db of dbs) for (const prop of db.props) {
      if (prop.type !== "relation") continue;
      const col = prop.__col; let target = null, votes = new Map();
      for (const r of db.rows) for (const ref of splitRelationCell(r[col])) {
        const p = ref.id && pageById.get(ref.id); const d = (p && dbOfPage.get(p.id)) || dbByRowTitle(ref.name);
        if (d) votes.set(d.id, (votes.get(d.id) || 0) + 1);
      }
      for (const [id, n] of votes) if (!target || n > votes.get(target.id)) target = dbById.get(id);
      if (!target) { // 내보내기에 없는 DB 를 가리킨다 → 이름 목록으로 select/multi_select 로 바꾼다
        const names = new Set(); for (const r of db.rows) for (const ref of splitRelationCell(r[col])) if (ref.name) names.add(ref.name);
        if (!names.size) { prop.type = "text"; continue; }
        prop.type = "multi_select"; prop.options = [...names].map((n) => ({ id: uid(), name: n, color: "default" })); prop.__wasRelation = true;
        report.notes.push(`「${db.title}」의 ${prop.name}: 상대 데이터베이스가 내보내기에 없어 선택 속성으로 바꿨습니다`);
        continue;
      }
      prop.relation = { dbId: target.id, syncedPropId: "" };
    }
    // 짝 맞추기: A.x → B, B.y → A 이고 서로가 아직 짝이 없으면 동기화 쌍으로
    for (const db of dbs) for (const prop of db.props) {
      if (prop.type !== "relation" || prop.relation.syncedPropId) continue;
      const target = dbById.get(prop.relation.dbId); if (!target) continue;
      const back = target.props.find((q) => q !== prop && q.type === "relation" && q.relation && q.relation.dbId === db.id && !q.relation.syncedPropId);
      if (back) { prop.relation.syncedPropId = back.id; back.relation.syncedPropId = prop.id; }
    }
    // 롤업·수식 열은 계산 가능한 것으로 바꾸거나 버린다
    for (const db of dbs) {
      const statusProp = db.props.find((p) => p.type === "status");
      const relToTasks = db.props.find((p) => p.type === "relation");
      db.props = db.props.filter((prop) => {
        const k = normName(prop.name);
        if (prop.type === "formula") {
          if (/progress|진행률|달성률/.test(k)) { if (relToTasks) { prop.formula = { fn: "percent_done", propId: relToTasks.id }; return true; } prop.formula = { fn: "checked_ratio", propId: "" }; return true; }
          if (/complete|완료/.test(k)) { if (statusProp) { prop.formula = { fn: "is_done", propId: statusProp.id }; return true; } }
          report.notes.push(`「${db.title}」의 수식 ${prop.name} 은 옮기지 못해 뺐습니다`); return false;
        }
        if (prop.type === "rollup") {
          if (relToTasks && /remaining|남은/.test(k)) { const t = dbById.get(relToTasks.relation.dbId); const sp = t && t.props.find((p) => p.type === "status"); if (sp) { prop.rollup = { relPropId: relToTasks.id, targetPropId: sp.id, fn: "count_not_done" }; return true; } }
          report.notes.push(`「${db.title}」의 롤업 ${prop.name} 은 옮기지 못해 뺐습니다`); return false;
        }
        if (/displayed$/.test(k)) return false;
        return true;
      });
    }

    // 5) 행 → 페이지
    const outPages = [];
    const usedPageIds = new Set();
    const diaryKey = (db) => db.props.find((p) => p.type === "date" && /날짜|date/i.test(p.name));
    for (const db of dbs) {
      const htmlPages = pages.filter((p) => dbOfPage.get(p.id) === db);
      // HTML 페이지 찾기: 제목 → 후보들 → 속성값이 가장 많이 겹치는 것
      const htmlByTitle = new Map(); for (const p of htmlPages) { const k = normName(p.title); if (!htmlByTitle.has(k)) htmlByTitle.set(k, []); htmlByTitle.get(k).push(p); }
      // 같은 제목이 수백 개(일기)면 날짜의 월-일로 먼저 좁힌다
      const htmlByMD = new Map(); for (const p of htmlPages) for (const pr of p.props) if (pr.type === "date" && pr.value) { const k = normName(pr.name) + "|" + pr.value.start.slice(5); if (!htmlByMD.has(k)) htmlByMD.set(k, []); htmlByMD.get(k).push(p); }
      const claimed = new Set();
      const byDateKey = new Map(); // 중복 DB(일기) 판별용
      for (const r of db.rows) {
        const title = str(r[0]).trim();
        const page = { id: "", kind: "page", dbId: db.id, parentId: db.id, title, icon: "", props: {}, blocks: [], deleted: false, order: outPages.length, createdAt: now, updatedAt: now };
        // 값
        for (const prop of db.props) {
          if (prop.__col == null || prop.type === "title" || prop.type === "formula" || prop.type === "rollup") continue;
          const raw = str(r[prop.__col]);
          switch (prop.type) {
            case "checkbox": page.props[prop.id] = raw === "Yes"; break;
            case "number": page.props[prop.id] = raw.trim() && isFinite(Number(raw)) ? Number(raw) : null; break;
            case "date": { const d = parseKoDate(raw); if (d) page.props[prop.id] = { start: d.date, end: "" }; else { const md = parseKoMD(raw); if (md) page.props[prop.id] = { start: "????-" + md, end: "" }; } const rng = raw.match(/→\s*(.+)$/); if (rng && page.props[prop.id]) { const e = parseKoDate(rng[1]); if (e) page.props[prop.id].end = e.date; } break; }
            case "select": case "status": page.props[prop.id] = raw.trim(); break;
            case "multi_select": page.props[prop.id] = prop.__wasRelation ? splitRelationCell(raw).map((x) => x.name).filter(Boolean) : raw.split(",").map((x) => x.trim()).filter(Boolean); break;
            case "relation": page.props[prop.id] = splitRelationCell(raw).map((x) => x.id || ("name:" + x.name)); break;
            case "url": case "text": default: page.props[prop.id] = raw; break;
          }
        }
        // 생성일 열이 있으면 createdAt 으로
        const ci = db.header.findIndex((h) => /^(생성일|created time|created)$/i.test(h.trim()));
        if (ci >= 0) { const d = parseKoDate(r[ci]); if (d) page.createdAt = d.date + "T" + (d.time || "00:00") + ":00.000Z"; }
        // HTML 짝
        let hp = null; let cands = (htmlByTitle.get(normName(title)) || []);
        if (cands.length > 20) { const dp = db.props.find((q) => q.type === "date" && page.props[q.id]); const md = dp ? page.props[dp.id].start.slice(5) : ""; if (md) cands = (htmlByMD.get(normName(dp.name) + "|" + md) || []).filter((p) => normName(p.title) === normName(title)); }
        cands = cands.filter((p) => !claimed.has(p.id));
        if (cands.length === 1) hp = cands[0];
        else if (cands.length > 1) {
          let best = null, bestScore = -1;
          for (const c of cands) {
            let score = 0;
            for (const pr of c.props) { const prop = db.props.find((q) => normName(q.name) === normName(pr.name)); if (!prop) continue; const mine = page.props[prop.id];
              if (prop.type === "date" && pr.value && mine && (mine.start === pr.value.start || (mine.start.startsWith("????") && pr.value.start.endsWith(mine.start.slice(4))))) score += 3;
              else if ((prop.type === "select" || prop.type === "status") && pr.value === mine) score += 1;
              else if (prop.type === "checkbox" && pr.value === mine) score += 0.5;
              else if (prop.type === "multi_select" && arr(pr.value).join() === arr(mine).join()) score += 1; }
            if (score > bestScore) { bestScore = score; best = c; }
          }
          hp = best;
        }
        if (hp) {
          claimed.add(hp.id); page.id = hp.id; page.icon = hp.icon || "";
          page.blocks = hp.blocks.map((b) => { const nb = { ...b }; delete nb.__ref; return nb; });
          // HTML 쪽 값이 더 정확한 것: 연도 있는 날짜, 선택값(색)
          for (const pr of hp.props) { const prop = db.props.find((q) => normName(q.name) === normName(pr.name)); if (!prop) continue;
            if (prop.type === "date" && pr.value) page.props[prop.id] = pr.value;
            else if (prop.type === "relation" && Array.isArray(pr.value) && pr.value.length) page.props[prop.id] = pr.value.map((x) => x.id || ("name:" + x.name));
          }
        } else page.id = uid();
        // 연도 없는 날짜는 생성일 연도로 메운다
        for (const prop of db.props) { const v = page.props[prop.id]; if (prop.type === "date" && v && v.start.startsWith("????")) { v.start = page.createdAt.slice(0, 4) + v.start.slice(4); } }
        // 중복 DB(같은 제목의 CSV 둘) → 같은 날짜 행은 채워진 값이 많은 쪽만
        const dk = diaryKey(db);
        if (db.dupFiles && dk && page.props[dk.id]) {
          const key = page.props[dk.id].start;
          const filled = Object.values(page.props).filter((v) => v !== "" && v !== false && v != null && !(Array.isArray(v) && !v.length)).length;
          const prev = byDateKey.get(key);
          if (prev) { if (filled > prev.filled) { outPages.splice(outPages.indexOf(prev.page), 1); byDateKey.set(key, { page, filled }); } else { report.skipped++; continue; } }
          else byDateKey.set(key, { page, filled });
        }
        usedPageIds.add(page.id);
        outPages.push(page);
      }
      if (db.dupFiles) report.notes.push(`「${db.title}」: 같은 이름의 데이터베이스가 ${db.dupFiles + 1}개 있어 날짜별로 하나로 합쳤습니다`);
      // 템플릿: 모든 페이지 본문이 같은 꼴이면(일기) 그것을 새 페이지 템플릿으로
      const sig = (p) => p.blocks.map((b) => b.type + ":" + htmlToText(b.text)).join("|");
      const mine = outPages.filter((p) => p.dbId === db.id && p.blocks.length);
      if (mine.length >= 5) { const counts = new Map(); for (const p of mine) counts.set(sig(p), (counts.get(sig(p)) || 0) + 1); const [topSig, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]; if (n >= mine.length * 0.6) db.template = mine.find((p) => sig(p) === topSig).blocks.map((b) => ({ ...b, id: uid(), checked: false })); }
    }
    // 관계값의 "name:…" 를 실제 id 로
    const idByDbTitle = new Map(); for (const p of outPages) idByDbTitle.set(p.dbId + "|" + normName(p.title), p.id);
    for (const db of dbs) for (const prop of db.props) if (prop.type === "relation") for (const p of outPages) if (p.dbId === db.id) {
      p.props[prop.id] = arr(p.props[prop.id]).map((x) => x.startsWith("name:") ? (idByDbTitle.get(prop.relation.dbId + "|" + normName(x.slice(5))) || "") : x).filter((x) => x && usedPageIds.has(x));
    }
    // 동기화 쌍의 반대쪽 채우기
    const outById = new Map(outPages.map((p) => [p.id, p]));
    for (const db of dbs) for (const prop of db.props) if (prop.type === "relation" && prop.relation.syncedPropId) for (const p of outPages) if (p.dbId === db.id) for (const tid of arr(p.props[prop.id])) { const o = outById.get(tid); if (!o) continue; const cur = arr(o.props[prop.relation.syncedPropId]); if (!cur.includes(p.id)) o.props[prop.relation.syncedPropId] = cur.concat(p.id); }

    // 6) 데이터베이스에 속하지 않은 페이지들 (홈 + 자유 페이지)
    const freePages = pages.filter((p) => !dbOfPage.get(p.id) && !usedPageIds.has(p.id));
    const dbTitleToId = new Map(dbs.map((d) => [normName(d.title), d.id]));
    const dbPageIds = new Set(pages.filter((p) => dbs.some((d) => normName(d.title) === normName(p.title)) && p.blocks.some((b) => b.type === "database" || b.type === "paragraph")).map((p) => p.id));
    let home = null;
    const freeOut = [];
    for (const p of freePages) {
      if (dbTitleToId.has(normName(p.title)) && !p.props.length) continue; // DB 자체를 찍은 HTML(표만) 은 건너뛴다
      const hasBody = p.blocks.some((b) => htmlToText(b.text).trim() || b.type === "database" || b.type === "page" || b.type === "divider");
      const refsDb = p.blocks.some((b) => b.type === "database");
      if (!hasBody && !refsDb) { report.skipped++; continue; }
      const page = { id: p.id, kind: "page", dbId: "", parentId: "", title: p.title || "제목 없음", icon: p.icon, props: {}, blocks: p.blocks.map((b) => {
        const nb = { ...b };
        if (b.type === "database") { nb.dbId = dbTitleToId.get(normName(b.__ref && b.__ref.name)) || ""; nb.text = (b.__ref && b.__ref.name) || b.text; }
        delete nb.__ref; return nb;
      }).filter((b) => b.type !== "database" || b.dbId), deleted: false, order: 0, createdAt: now, updatedAt: now };
      // 빈 문단 연속 정리
      page.blocks = page.blocks.filter((b, i, a) => !(b.type === "paragraph" && !htmlToText(b.text).trim() && (i === 0 || (a[i - 1].type === "paragraph" && !htmlToText(a[i - 1].text).trim()))));
      freeOut.push(page);
      if (!home || page.blocks.filter((b) => b.type === "database").length > home.blocks.filter((b) => b.type === "database").length) home = page;
    }
    // 홈이 가리키는 페이지 블록 중 내보내기에 없는 것은 글로 남긴다
    for (const p of freeOut) for (const b of p.blocks) if (b.type === "page" && !outById.has(b.pageId) && !freeOut.some((x) => x.id === b.pageId)) { b.type = "paragraph"; b.text = "📄 " + escHtml(b.text); delete b.pageId; }
    for (const p of freeOut) if (p !== home) p.parentId = home ? home.id : "";

    // 7) 데이터베이스 완성 (보기 포함)
    const databases = dbs.map((db, i) => {
      const dateP = db.props.find((p) => p.type === "date"), statusP = db.props.find((p) => p.type === "status") || (db.rows.length <= 300 ? db.props.find((p) => p.type === "select") : null);
      const views = [];
      const isDiary = db.rows.length > 300 && dateP;
      const title = db.title.toLowerCase();
      const byName = (re, types) => db.props.find((p) => types.includes(p.type) && re.test(p.name));
      const optNamed = (sp, re) => { const o = sp && sp.options.find((x) => re.test(x.name)); return o ? o.name : ""; };
      if (isDiary) {
        // 일기: 이번 주 표(최신순) · 캘린더 · 전체
        views.push({ name: "표", type: "table", sort: { propId: dateP.id, dir: "desc" }, filters: [{ propId: dateP.id, op: "this_week", value: "" }] });
        views.push({ name: "캘린더", type: "calendar", dateProp: dateP.id });
        views.push({ name: "전체", type: "table", sort: { propId: dateP.id, dir: "desc" } });
      } else if (statusP && statusP.type === "status" && dateP && /task|할 ?일|todo/i.test(title)) {
        // 할 일: 할 일 목록(완료 제외) · 일주일 · 월 · 보드
        const due = byName(/due|마감/i, ["date"]) || dateP;
        const done = statusP.options.find((o) => o.group === "done") || statusP.options.find((o) => /done|완료/i.test(o.name));
        views.push({ name: "할 일 목록", type: "table", sort: { propId: due.id, dir: "asc" }, filters: done ? [{ propId: statusP.id, op: "is_not", value: done.name }] : [] });
        views.push({ name: "일주일", type: "calendar", dateProp: due.id, mode: "week" });
        views.push({ name: "월", type: "calendar", dateProp: due.id });
        views.push({ name: "보드", type: "board", groupBy: statusP.id });
      } else if (statusP && statusP.type === "status" && /project|프로젝트/i.test(title)) {
        // 프로젝트: 상태별 보드(영역으로 묶음) · 표 · 캘린더
        const area = db.props.find((p) => (p.type === "multi_select" || p.type === "select") && p !== statusP);
        const gb = area ? area.id : statusP.id;
        const prog = optNamed(statusP, /progress|진행|going/i), done = optNamed(statusP, /done|완료/i), notyet = optNamed(statusP, /not yet/i) || optNamed(statusP, /not started|시작 전/i);
        views.push({ name: "On Going", type: "board", groupBy: gb, filters: prog ? [{ propId: statusP.id, op: "is", value: prog }] : [] });
        if (done) views.push({ name: "Done!", type: "board", groupBy: gb, filters: [{ propId: statusP.id, op: "is", value: done }] });
        if (notyet) views.push({ name: "Not yet", type: "board", groupBy: gb, filters: [{ propId: statusP.id, op: "is", value: notyet }] });
        views.push({ name: "표", type: "table" });
        if (dateP) views.push({ name: "캘린더", type: "calendar", dateProp: dateP.id });
      } else {
        views.push({ name: "표", type: "table", sort: dateP ? { propId: dateP.id, dir: "desc" } : null });
        if (statusP) views.push({ name: "보드", type: "board", groupBy: statusP.id });
        if (dateP) views.push({ name: "캘린더", type: "calendar", dateProp: dateP.id });
        if (db.rows.length <= 60) views.push({ name: "갤러리", type: "gallery" });
      }
      const props = db.props.map((p) => { const q = { ...p }; delete q.__col; delete q.__wasRelation; return q; });
      return normDatabase({ id: db.id, title: db.title, icon: /일기|mood/i.test(db.title) ? "📓" : /task|할 일/i.test(db.title) ? "✅" : /project|프로젝트/i.test(db.title) ? "📁" : "", props, views, template: db.template || [], parentId: home ? home.id : "", order: i, createdAt: now, updatedAt: now });
    });
    report.pages = outPages.length + freeOut.length;
    report.diary = outPages.filter((p) => { const d = dbById.get(p.dbId); return d && d.rows.length > 300; }).length;
    const dbMap = new Map(databases.map((d) => [d.id, d]));
    return { databases, pages: outPages.concat(freeOut).map((p) => normPage(p, dbMap)), home, report };
  }

  /* ─────────────────────── zip (브라우저) ─────────────────────── */
  // 노션 zip 을 풀어 [{name,text}] 로. DecompressionStream("deflate-raw") 사용.
  async function unzipTextFiles(arrayBuffer) {
    const buf = new DataView(arrayBuffer), u8 = new Uint8Array(arrayBuffer);
    const td = new TextDecoder("utf-8");
    let eocd = u8.length - 22; while (eocd >= 0 && buf.getUint32(eocd, true) !== 0x06054b50) eocd--;
    if (eocd < 0) throw new Error("zip 이 아닙니다");
    let n = buf.getUint16(eocd + 10, true), off = buf.getUint32(eocd + 16, true);
    if (n === 0xffff || off === 0xffffffff) { // zip64
      let loc = eocd - 20; if (buf.getUint32(loc, true) !== 0x07064b50) throw new Error("zip64 를 읽지 못했습니다");
      const z64 = Number(buf.getBigUint64(loc + 8, true)); n = Number(buf.getBigUint64(z64 + 32, true)); off = Number(buf.getBigUint64(z64 + 48, true));
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      if (buf.getUint32(off, true) !== 0x02014b50) throw new Error("중앙 디렉터리가 깨졌습니다");
      const method = buf.getUint16(off + 10, true), csize = buf.getUint32(off + 20, true);
      const nl = buf.getUint16(off + 28, true), el = buf.getUint16(off + 30, true), cl = buf.getUint16(off + 32, true);
      const lho = buf.getUint32(off + 42, true);
      const name = td.decode(u8.subarray(off + 46, off + 46 + nl));
      off += 46 + nl + el + cl;
      if (name.endsWith("/") || !/\.(html?|csv|md)$/i.test(name)) continue;
      const lnl = buf.getUint16(lho + 26, true), lel = buf.getUint16(lho + 28, true);
      const start = lho + 30 + lnl + lel;
      const data = u8.subarray(start, start + csize);
      let bytes;
      if (method === 0) bytes = data;
      else if (method === 8) { const ds = new DecompressionStream("deflate-raw"); const stream = new Blob([data]).stream().pipeThrough(ds); bytes = new Uint8Array(await new Response(stream).arrayBuffer()); }
      else continue;
      out.push({ name: name.split("/").pop(), text: td.decode(bytes) });
    }
    return out;
  }

  /* ─────────────────────── 새 것 만들기 ─────────────────────── */
  function blankDatabase(title) {
    const t = { id: uid(), name: "이름", type: "title" };
    const s = { id: uid(), name: "상태", type: "status", options: [{ id: uid(), name: "시작 전", color: "gray", group: "todo" }, { id: uid(), name: "진행 중", color: "blue", group: "inprogress" }, { id: uid(), name: "완료", color: "green", group: "done" }] };
    const d = { id: uid(), name: "날짜", type: "date" };
    return normDatabase({ title: title || "제목 없음", props: [t, s, d], views: [{ name: "표", type: "table" }, { name: "보드", type: "board", groupBy: s.id }, { name: "캘린더", type: "calendar", dateProp: d.id }] });
  }
  function blankPage(dbId, parentId) { return normPage({ dbId: dbId || "", parentId: parentId || dbId || "", title: "", blocks: [{ type: "paragraph", text: "" }] }); }
  function blankProp(type, name) {
    const p = { id: uid(), name: name || ({ text: "텍스트", number: "숫자", select: "선택", multi_select: "다중 선택", status: "상태", date: "날짜", checkbox: "체크박스", url: "URL", relation: "관계", formula: "수식", rollup: "롤업", created_time: "생성 일시" }[type] || "속성"), type };
    if (type === "status") p.options = [{ id: uid(), name: "시작 전", color: "gray", group: "todo" }, { id: uid(), name: "진행 중", color: "blue", group: "inprogress" }, { id: uid(), name: "완료", color: "green", group: "done" }];
    if (type === "select" || type === "multi_select") p.options = [];
    return normProp(p);
  }

  return {
    uid, nowISO, todayISO, PROP_TYPES, VIEW_TYPES, BLOCK_TYPES, COLORS, STATUS_GROUPS, FORMULA_FNS, ROLLUP_FNS,
    sanitizeInline, htmlToText, escHtml,
    normDatabase, normPage, normItem, normBlock, normProp, normView, normOption, normValue,
    pageValue, displayValue, sortKey, isDoneValue, optionOf, relatedPages, syncRelation,
    parseKoDate, parseCSV, parseHTML, parseNotionPage, importNotion, unzipTextFiles,
    blankDatabase, blankPage, blankProp,
  };
});
