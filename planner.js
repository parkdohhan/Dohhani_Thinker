/* ============================================================
   플래너 — 노션을 대신하는 작업 공간 (UI)
   ------------------------------------------------------------
   app.js 가 mount(api) 로 붙인다. 데이터 모델·가져오기는 planner-core.js.
   저장: 로컬 캐시(localStorage) → Supabase planner_items (행 단위 upsert).

   화면
     #planner                      홈 페이지 (블록 편집기 + 인라인 데이터베이스)
     #planner/db/<id>[/<viewId>]   데이터베이스 (표 · 보드 · 캘린더 · 갤러리 · 목록)
     #planner/page/<id>            페이지 (속성 + 블록)
     #planner/trash                휴지통
   ============================================================ */
(function () {
  "use strict";
  const C = window.PILSA_PLANNER_CORE;
  if (!C) return;
  const { uid, nowISO, todayISO, esc: _e } = { ...C, esc: C.escHtml };
  const esc = C.escHtml;
  const escAttr = (s) => esc(s).replace(/"/g, "&quot;");

  let api = null;          // { sb, getUser, toast, openModal, closeModal, go, setCount, setSync }
  let root = null;         // #plannerView
  let items = new Map();   // id → db | page
  let homeId = "";
  const dirty = new Set(), deleted = new Set();
  let syncBusy = false, syncAgain = false, pulledOnce = false;
  let nav = { kind: "home" };
  let uiState = { search: "", searchDb: "", searchOpen: "", calMonth: "", calWeek: "", tablePage: 0 };
  const addDaysISO = (iso, n) => { const dt = new Date(iso + "T00:00:00"); dt.setDate(dt.getDate() + n); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`; };
  const weekStartISO = (iso) => addDaysISO(iso, -new Date(iso + "T00:00:00").getDay());
  // 데이터베이스 화면의 뿌리(독립 화면 .pl-db 또는 인라인 블록 .pl-dbblock)
  const hostOf = (el) => el.closest(".pl-db, .pl-dbblock");
  const hostsOf = (d) => [...root.querySelectorAll(`.pl-db[data-db="${CSS.escape(d.id)}"], .pl-dbblock[data-db="${CSS.escape(d.id)}"]`)];
  const viewOfHost = (host, d) => (d || get(host.dataset.db)).views.find((v) => v.id === host.dataset.view) || (d || get(host.dataset.db)).views[0];
  const anchorFor = (d, act) => { const h = hostsOf(d)[0]; return h ? h.querySelector(`.pl-viewtools [data-act="${act}"]`) : null; };
  const ICONS = {
    filter: '<svg viewBox="0 0 16 16"><path d="M2.5 4h11M4.5 8h7M6.5 12h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/></svg>',
    sort: '<svg viewBox="0 0 16 16"><path d="M5 3v10M5 13 2.5 10.5M5 13l2.5-2.5M11 13V3M11 3 8.5 5.5M11 3l2.5 2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    props: '<svg viewBox="0 0 16 16"><path d="M2 4.5h12M2 8h12M2 11.5h12" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="6" cy="4.5" r="1.7" fill="currentColor"/><circle cx="10.5" cy="8" r="1.7" fill="currentColor"/><circle cx="5" cy="11.5" r="1.7" fill="currentColor"/></svg>',
    search: '<svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.3" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="m10.3 10.3 3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    expand: '<svg viewBox="0 0 16 16"><path d="M9.5 2.5H13.5V6.5M13.5 2.5 9 7M6.5 13.5H2.5V9.5M2.5 13.5 7 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/></svg>',
    more: '<svg viewBox="0 0 16 16"><circle cx="3" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="13" cy="8" r="1.4" fill="currentColor"/></svg>',
    table: '<svg viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" stroke-width="1.3" fill="none"/><path d="M2 7h12M6.5 3v10" stroke="currentColor" stroke-width="1.3"/></svg>',
    board: '<svg viewBox="0 0 16 16"><rect x="2" y="3" width="3.2" height="10" rx="1" stroke="currentColor" stroke-width="1.3" fill="none"/><rect x="6.4" y="3" width="3.2" height="7" rx="1" stroke="currentColor" stroke-width="1.3" fill="none"/><rect x="10.8" y="3" width="3.2" height="5" rx="1" stroke="currentColor" stroke-width="1.3" fill="none"/></svg>',
    calendar: '<svg viewBox="0 0 16 16"><rect x="2" y="3.5" width="12" height="10" rx="1.5" stroke="currentColor" stroke-width="1.3" fill="none"/><path d="M2 7h12M5 2v3M11 2v3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    gallery: '<svg viewBox="0 0 16 16"><rect x="2" y="2" width="5" height="5" rx="1" fill="currentColor"/><rect x="9" y="2" width="5" height="5" rx="1" fill="currentColor"/><rect x="2" y="9" width="5" height="5" rx="1" fill="currentColor"/><rect x="9" y="9" width="5" height="5" rx="1" fill="currentColor"/></svg>',
    list: '<svg viewBox="0 0 16 16"><path d="M5 4h9M5 8h9M5 12h9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="2.5" cy="4" r="1" fill="currentColor"/><circle cx="2.5" cy="8" r="1" fill="currentColor"/><circle cx="2.5" cy="12" r="1" fill="currentColor"/></svg>',
  };
  const ic = (n) => `<span class="pl-ic">${ICONS[n] || ""}</span>`;
  const SAVE_DEBOUNCE = 650;

  /* ─────────────────────── 저장소 ─────────────────────── */
  const cacheKey = () => { const u = api.getUser(); return u ? `pilsa-planner:${u.id}` : ""; };
  function cacheLocal() {
    const k = cacheKey(); if (!k) return;
    try { localStorage.setItem(k, JSON.stringify({ homeId, items: [...items.values()], dirty: [...dirty], deleted: [...deleted] })); } catch (_) {}
  }
  function loadCache() {
    const k = cacheKey(); if (!k) return;
    try {
      const raw = localStorage.getItem(k); if (!raw) return;
      const v = JSON.parse(raw);
      const dbs = (v.items || []).filter((x) => x && x.kind === "db").map(C.normDatabase);
      const dbById = new Map(dbs.map((d) => [d.id, d]));
      items = new Map();
      for (const d of dbs) items.set(d.id, d);
      for (const p of (v.items || []).filter((x) => x && x.kind !== "db")) { const n = C.normPage(p, dbById); items.set(n.id, n); }
      homeId = typeof v.homeId === "string" ? v.homeId : "";
      (v.dirty || []).forEach((id) => dirty.add(id)); (v.deleted || []).forEach((id) => deleted.add(id));
    } catch (_) {}
  }
  function debounce(fn, ms) { let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); }; }
  const scheduleSync = debounce(() => flush(), SAVE_DEBOUNCE);
  function touch(item) {
    if (!item) return;
    item.updatedAt = nowISO();
    items.set(item.id, item);
    dirty.add(item.id);
    cacheLocal(); scheduleSync();
  }
  function rowOf(it) { return { id: it.id, user_id: api.getUser().id, kind: it.kind, parent_id: isUuid(it.parentId) ? it.parentId : null, data: it, updated_at: it.updatedAt }; }
  const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s || "");
  async function flush() {
    const user = api.getUser(); if (!user) return;
    if (!dirty.size && !deleted.size) return;
    if (syncBusy) { syncAgain = true; return; }
    syncBusy = true; api.setSync("syncing");
    try {
      for (const id of [...deleted]) { const { error } = await api.sb.from("planner_items").delete().eq("id", id); if (!error) deleted.delete(id); }
      const ids = [...dirty];
      for (let i = 0; i < ids.length; i += 50) {
        const chunk = ids.slice(i, i + 50).map((id) => items.get(id)).filter(Boolean);
        if (!chunk.length) { ids.slice(i, i + 50).forEach((id) => dirty.delete(id)); continue; }
        const { error } = await api.sb.from("planner_items").upsert(chunk.map(rowOf), { onConflict: "id" });
        if (error) { if (/planner_items/.test(String(error.message || ""))) console.warn("[planner] planner_items 테이블이 없습니다 — supabase/migrations/0004_planner.sql 을 적용하세요"); throw error; }
        chunk.forEach((it) => dirty.delete(it.id));
      }
      // 홈 id 는 app_state.settings 대신 로컬 + 홈 페이지 자체의 표식으로 (parentId 없고 dbId 없는 페이지 중 isHome)
      api.setSync(dirty.size ? "offline" : "ok");
    } catch (err) { console.warn("[planner] sync failed", err); api.setSync("offline"); }
    finally { syncBusy = false; cacheLocal(); if (syncAgain) { syncAgain = false; flush(); } }
  }
  async function pull() {
    const user = api.getUser(); if (!user) return;
    try {
      const { data, error } = await api.sb.from("planner_items").select("*");
      if (error) { if (/planner_items/.test(String(error.message || "")) && !pull._warned) { pull._warned = true; console.warn("[planner] planner_items 테이블이 없습니다 — migration 0004 를 적용하세요"); api.toast("플래너는 아직 이 기기에만 저장됩니다 — Supabase에 0004_planner.sql 을 적용하면 동기화됩니다"); } return; }
      const remote = (data || []).map((r) => r.data && typeof r.data === "object" ? { ...r.data, id: r.id, kind: r.kind, updatedAt: r.data.updatedAt || r.updated_at } : null).filter(Boolean);
      const dbs = remote.filter((x) => x.kind === "db").map(C.normDatabase);
      const dbById = new Map([...items.values()].filter((x) => x.kind === "db").map((d) => [d.id, d]));
      for (const d of dbs) dbById.set(d.id, d);
      const seen = new Set();
      for (const r of remote) {
        const it = r.kind === "db" ? C.normDatabase(r) : C.normPage(r, dbById);
        seen.add(it.id);
        const loc = items.get(it.id);
        if (!loc) { if (!deleted.has(it.id)) items.set(it.id, it); }
        else if (String(loc.updatedAt) > String(it.updatedAt)) dirty.add(loc.id);
        else if (!dirty.has(loc.id)) items.set(it.id, it);
      }
      for (const it of [...items.values()]) if (!seen.has(it.id) && !deleted.has(it.id)) { if (pulledOnce || dirty.has(it.id)) dirty.add(it.id); else dirty.add(it.id); }
      pulledOnce = true;
      ensureHome();
      cacheLocal();
      if (dirty.size || deleted.size) flush();
      render(); api.setCount(countToday());
    } catch (err) { console.warn("[planner] pull failed", err); }
  }

  /* ─────────────────────── 조회 ─────────────────────── */
  const live = () => [...items.values()].filter((x) => !x.deleted);
  const dbs = () => live().filter((x) => x.kind === "db").sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
  const pagesOf = (dbId) => live().filter((x) => x.kind === "page" && x.dbId === dbId);
  const ctx = () => ({ dbById: new Map([...items.values()].filter((x) => x.kind === "db").map((d) => [d.id, d])), pageById: new Map([...items.values()].filter((x) => x.kind === "page").map((p) => [p.id, p])) });
  const get = (id) => items.get(id) || null;
  const homePage = () => get(homeId);
  function ensureHome() {
    let h = homeId && get(homeId) && !get(homeId).deleted ? get(homeId) : null;
    if (!h) h = live().find((p) => p.kind === "page" && !p.dbId && !p.parentId && p.isHome) || live().find((p) => p.kind === "page" && !p.dbId && !p.parentId);
    if (!h) {
      h = C.normPage({ title: "플래너", icon: "🧠", blocks: [{ type: "paragraph", text: "여기가 홈입니다. 「/」를 눌러 블록을, 오른쪽 위 「가져오기」로 노션 내보내기를 들여올 수 있습니다." }] });
      h.isHome = true; items.set(h.id, h); dirty.add(h.id);
    }
    if (!h.isHome) { h.isHome = true; dirty.add(h.id); }
    homeId = h.id;
    // 홈에 아직 없는 DB 는 홈 블록으로 붙여 둔다
    for (const d of dbs()) if (!h.blocks.some((b) => b.type === "database" && b.dbId === d.id)) { h.blocks.push(C.normBlock({ type: "database", dbId: d.id, text: d.title })); dirty.add(h.id); }
  }
  function countToday() {
    const t = todayISO(); let n = 0;
    for (const d of dbs()) { const dp = d.props.filter((p) => p.type === "date"); if (!dp.length) continue; for (const p of pagesOf(d.id)) if (dp.some((q) => p.props[q.id] && p.props[q.id].start === t)) n++; }
    return n;
  }
  function titleOf(p) { return p.title && p.title.trim() ? p.title : "제목 없음"; }
  function dbTitleProp(db) { return db.props.find((p) => p.type === "title"); }
  function breadcrumb(item) {
    const chain = []; let cur = item; let guard = 0;
    while (cur && guard++ < 12) { chain.unshift(cur); cur = cur.parentId ? get(cur.parentId) : (cur.dbId ? get(cur.dbId) : null); }
    if (!chain.length || chain[0].id !== homeId) chain.unshift(homePage());
    return chain.filter(Boolean);
  }

  /* ─────────────────────── 라우팅 ─────────────────────── */
  function route(arg) {
    arg = arg || [];
    closePop();
    if (!arg.length) nav = { kind: "home" };
    else if (arg[0] === "db" && arg[1]) nav = { kind: "db", id: arg[1], viewId: arg[2] || "" };
    else if (arg[0] === "page" && arg[1]) nav = { kind: "page", id: arg[1] };
    else if (arg[0] === "trash") nav = { kind: "trash" };
    else nav = { kind: "home" };
    uiState.search = ""; uiState.tablePage = 0;
    render();
  }
  const hashFor = (it, viewId) => it.kind === "db" ? `#planner/db/${it.id}${viewId ? "/" + viewId : ""}` : (it.id === homeId ? "#planner" : `#planner/page/${it.id}`);
  const open = (it, viewId) => api.go(hashFor(it, viewId));

  /* ─────────────────────── 렌더 ─────────────────────── */
  function render() {
    if (!root || root.hidden) return;
    ensureHome();
    if (nav.kind === "trash") return renderTrash();
    if (nav.kind === "db") { const d = get(nav.id); if (!d || d.kind !== "db" || d.deleted) { nav = { kind: "home" }; return render(); } return renderDatabase(d); }
    const p = nav.kind === "page" ? get(nav.id) : homePage();
    if (!p || p.kind !== "page" || p.deleted) { nav = { kind: "home" }; return render(); }
    renderPage(p);
  }
  function topbar(item, extraHtml) {
    const crumbs = breadcrumb(item).map((c, i, a) => `<a class="pl-crumb${i === a.length - 1 ? " is-here" : ""}" href="${hashFor(c)}">${c.icon ? esc(c.icon) + " " : ""}${esc(c.kind === "db" ? c.title : titleOf(c))}</a>`).join('<span class="pl-crumb-sep">›</span>');
    return `<div class="pl-top">
      <div class="pl-crumbs">${crumbs}</div>
      <div class="pl-top-tools">${extraHtml || ""}
        <button type="button" class="pl-tool" data-act="new-menu" title="새 페이지·데이터베이스">+ 새로</button>
        <button type="button" class="pl-tool" data-act="import" title="노션 내보내기(zip) 가져오기">가져오기</button>
        <a class="pl-tool" href="#planner/trash" title="휴지통">휴지통</a>
      </div></div>`;
  }

  /* ───────── 페이지 ───────── */
  function renderPage(p) {
    const db = p.dbId ? get(p.dbId) : null;
    const cx = ctx();
    let propsHtml = "";
    if (db) {
      propsHtml = `<div class="pl-props">` + db.props.filter((pr) => pr.type !== "title").map((pr) =>
        `<div class="pl-prop-row"><div class="pl-prop-name"><span class="pl-ptype">${typeIcon(pr.type)}</span>${esc(pr.name)}</div><div class="pl-prop-val pl-cell" data-page="${p.id}" data-prop="${pr.id}" data-ro="${isReadOnly(pr) ? 1 : 0}">${cellHtml(p, pr, cx)}</div></div>`).join("")
        + `<button type="button" class="pl-prop-add" data-act="add-prop" data-db="${db.id}">+ 속성 추가</button></div>`;
    }
    const children = live().filter((x) => x.parentId === p.id && x.id !== p.id && !(x.kind === "page" && x.dbId)).filter((x) => !p.blocks.some((b) => (b.type === "page" && b.pageId === x.id) || (b.type === "database" && b.dbId === x.id)));
    root.innerHTML = topbar(p, db ? `<button type="button" class="pl-tool" data-act="prev-next" data-dir="-1" title="이전 항목">‹</button><button type="button" class="pl-tool" data-act="prev-next" data-dir="1" title="다음 항목">›</button><button type="button" class="pl-tool pl-tool--danger" data-act="delete-page" data-id="${p.id}">삭제</button>` : (p.id === homeId ? "" : `<button type="button" class="pl-tool pl-tool--danger" data-act="delete-page" data-id="${p.id}">삭제</button>`)) +
      `<article class="pl-page" data-page="${p.id}">
        <div class="pl-page-head">
          <button type="button" class="pl-icon-btn" data-act="icon" data-id="${p.id}" title="아이콘">${p.icon ? esc(p.icon) : '<span class="pl-icon-empty">＋ 아이콘</span>'}</button>
          <h1 class="pl-title" contenteditable="true" data-ph="${db ? "제목 없음" : "제목 없음"}" data-title="${p.id}">${esc(p.title)}</h1>
        </div>
        ${propsHtml}
        <div class="pl-blocks" data-blocks="${p.id}">${blocksHtml(p)}</div>
        ${children.length ? `<div class="pl-children"><div class="pl-children-lbl">이 페이지 안</div>${children.map((c) => `<a class="pl-child" href="${hashFor(c)}">${c.icon ? esc(c.icon) : (c.kind === "db" ? "▦" : "📄")} ${esc(c.kind === "db" ? c.title : titleOf(c))}</a>`).join("")}</div>` : ""}
      </article>`;
    uiState.dbCache = null;
    root.querySelectorAll(".pl-dbblock").forEach((el) => renderInlineDb(el));
  }

  /* ───────── 블록 편집기 ───────── */
  const BLOCK_LABEL = { paragraph: "텍스트", h1: "제목 1", h2: "제목 2", h3: "제목 3", bulleted: "글머리 기호 목록", numbered: "번호 매기기 목록", todo: "할 일 목록", toggle: "토글 목록", quote: "인용", callout: "콜아웃", divider: "구분선", code: "코드", page: "페이지", database: "데이터베이스" };
  const BLOCK_ICON = { paragraph: "Aa", h1: "H1", h2: "H2", h3: "H3", bulleted: "•", numbered: "1.", todo: "☑", toggle: "▸", quote: "❝", callout: "💡", divider: "—", code: "</>", page: "📄", database: "▦" };
  function blocksHtml(p) {
    const out = []; let hiddenBelow = -1; let num = 0, numIndent = -1;
    for (let i = 0; i < p.blocks.length; i++) {
      const b = p.blocks[i];
      if (hiddenBelow >= 0 && b.indent > hiddenBelow) continue; else hiddenBelow = -1;
      if (b.type === "numbered") { if (numIndent !== b.indent || (i > 0 && p.blocks[i - 1].type !== "numbered" && p.blocks[i - 1].indent <= b.indent)) num = 0; numIndent = b.indent; num++; } else if (b.indent <= numIndent) { num = 0; numIndent = -1; }
      out.push(blockHtml(b, num));
      if (b.type === "toggle" && !b.open) hiddenBelow = b.indent;
    }
    return out.join("") + `<div class="pl-block-tail" data-act="add-block-end">+ 블록 추가 — 「/」로 유형 고르기</div>`;
  }
  function blockHtml(b, num) {
    const ind = `style="--ind:${b.indent}"`;
    const handle = `<span class="pl-handle" draggable="true" data-drag="${b.id}" title="끌어서 옮기기 · 눌러서 메뉴">⋮⋮</span>`;
    const text = (ph) => `<div class="pl-bt" contenteditable="true" data-ph="${ph}" data-bid="${b.id}">${b.text}</div>`;
    switch (b.type) {
      case "divider": return `<div class="pl-block pl-b-divider" data-block="${b.id}" ${ind}>${handle}<hr/></div>`;
      case "page": { const t = get(b.pageId); return `<div class="pl-block pl-b-page" data-block="${b.id}" ${ind}>${handle}<a class="pl-pagelink" href="${t ? hashFor(t) : "#planner"}">${t && t.icon ? esc(t.icon) : "📄"} <span>${esc(t ? titleOf(t) : (b.text || "삭제된 페이지"))}</span></a></div>`; }
      case "database": { const d = get(b.dbId); return `<div class="pl-block pl-b-db" data-block="${b.id}" ${ind}>${handle}${d && !d.deleted ? `<div class="pl-dbblock" data-db="${d.id}" data-view="${b.viewId || ""}"></div>` : `<div class="pl-muted">삭제된 데이터베이스</div>`}</div>`; }
      case "code": return `<div class="pl-block pl-b-code" data-block="${b.id}" ${ind}>${handle}<pre class="pl-bt pl-code" contenteditable="true" data-ph="코드" data-bid="${b.id}">${esc(b.text)}</pre></div>`;
      case "todo": return `<div class="pl-block pl-b-todo${b.checked ? " is-done" : ""}" data-block="${b.id}" ${ind}>${handle}<input type="checkbox" class="pl-todo-cb" data-todo="${b.id}" ${b.checked ? "checked" : ""}/>${text("할 일")}</div>`;
      case "toggle": return `<div class="pl-block pl-b-toggle${b.open ? " is-open" : ""}" data-block="${b.id}" ${ind}>${handle}<button type="button" class="pl-tgl" data-toggle="${b.id}">▸</button>${text("토글")}</div>`;
      case "bulleted": return `<div class="pl-block pl-b-bulleted" data-block="${b.id}" ${ind}>${handle}<span class="pl-bullet">•</span>${text("목록")}</div>`;
      case "numbered": return `<div class="pl-block pl-b-numbered" data-block="${b.id}" ${ind}>${handle}<span class="pl-bullet pl-num">${num}.</span>${text("목록")}</div>`;
      case "quote": return `<div class="pl-block pl-b-quote" data-block="${b.id}" ${ind}>${handle}${text("인용")}</div>`;
      case "callout": return `<div class="pl-block pl-b-callout" data-block="${b.id}" ${ind}>${handle}<button type="button" class="pl-callout-icon" data-callout-icon="${b.id}">${esc(b.icon || "💡")}</button>${text("콜아웃")}</div>`;
      case "h1": case "h2": case "h3": return `<div class="pl-block pl-b-${b.type}" data-block="${b.id}" ${ind}>${handle}${text(BLOCK_LABEL[b.type])}</div>`;
      default: return `<div class="pl-block pl-b-paragraph" data-block="${b.id}" ${ind}>${handle}${text("내용을 입력하거나 「/」로 명령…")}</div>`;
    }
  }
  function renderInlineDb(el) {
    const d = get(el.dataset.db); if (!d) return;
    const view = d.views.find((v) => v.id === el.dataset.view) || d.views[0];
    el.dataset.view = view.id;
    el.innerHTML = `<div class="pl-dbblock-head"><a class="pl-dbblock-title" href="${hashFor(d, view.id)}">${d.icon ? `<span class="pl-dbblock-ic">${esc(d.icon)}</span>` : ""}${esc(d.title)}</a></div>${viewbarHtml(d, view, true)}<div class="pl-viewbody">${viewBodyHtml(d, view, { compact: true })}</div>`;
    const s = el.querySelector(".pl-search"); if (s && uiState.searchOpen === d.id) s.focus();
  }
  // 보기 탭 + 도구 아이콘 + 새로 만들기 — 독립 화면과 인라인 블록이 같은 줄을 쓴다
  function viewbarHtml(d, view, inline) {
    const q = uiState.searchDb === d.id ? uiState.search : "";
    const VN = { table: "표", board: "보드", calendar: "캘린더", gallery: "갤러리", list: "목록" };
    return `<div class="pl-viewbar">
      <div class="pl-viewtabs">${d.views.map((v) => `<button type="button" class="pl-vtab${v.id === view.id ? " is-on" : ""}" data-view-tab="${v.id}" title="${VN[v.type]}">${ic(v.type)}<span>${esc(v.name)}</span></button>`).join("")}<button type="button" class="pl-vtab pl-vtab--add" data-act="add-view" title="보기 추가">+</button></div>
      <div class="pl-viewtools">
        ${q || uiState.searchOpen === d.id ? `<input class="pl-search" placeholder="검색…" value="${escAttr(q)}" data-act="search"/>` : ""}
        <button type="button" class="pl-ibtn${view.filters.length ? " is-on" : ""}" data-act="filter" title="필터">${ic("filter")}</button>
        <button type="button" class="pl-ibtn${view.sort ? " is-on" : ""}" data-act="sort" title="정렬">${ic("sort")}</button>
        <button type="button" class="pl-ibtn" data-act="props" title="속성">${ic("props")}</button>
        <button type="button" class="pl-ibtn${uiState.searchOpen === d.id ? " is-on" : ""}" data-act="search-toggle" title="검색">${ic("search")}</button>
        ${inline ? `<a class="pl-ibtn" href="${hashFor(d, view.id)}" title="전체 페이지로 열기">${ic("expand")}</a>` : ""}
        <button type="button" class="pl-ibtn" data-act="view-menu" title="보기 설정">${ic("more")}</button>
        <span class="pl-newbtn"><button type="button" class="pl-newbtn-main" data-act="new-row" data-db="${d.id}">새로 만들기</button><button type="button" class="pl-newbtn-arrow" data-act="new-row-menu" data-db="${d.id}" title="옵션"><svg viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg></button></span>
      </div></div><div class="pl-chips">${chipsHtml(d, view)}</div>`;
  }
  // 필터·정렬 칩 줄 — 노션처럼 「↓ 날짜」「날짜: 이번 주」「+ 필터」
  function chipsHtml(d, view) {
    const parts = [];
    if (view.sort) { const pr = d.props.find((p) => p.id === view.sort.propId); if (pr) parts.push(`<button type="button" class="pl-fchip is-on" data-act="sort">${view.sort.dir === "desc" ? "↓" : "↑"} ${esc(pr.name)}<i>⌄</i></button>`); }
    view.filters.forEach((f, i) => { const pr = d.props.find((p) => p.id === f.propId); if (!pr) return; parts.push(`<button type="button" class="pl-fchip is-on" data-act="filter" data-fi="${i}">${esc(pr.name)}: ${esc(filterLabel(pr, f))}<i>⌄</i></button>`); });
    if (!parts.length) return "";
    parts.push(`<button type="button" class="pl-fchip pl-fchip--add" data-act="filter">+ 필터</button>`);
    return parts.join("");
  }
  const OPL = { contains: "포함", is: "같음", is_not: "같지 않음", is_empty: "비어 있음", is_not_empty: "비어 있지 않음", on: "날짜가", today: "오늘", this_week: "이번 주", this_month: "이번 달", past_week: "지난 7일", past_month: "지난 30일", next_week: "앞으로 7일", before: "이전", after: "이후" };
  function filterLabel(pr, f) {
    const v = f.value == null ? "" : String(f.value);
    switch (f.op) {
      case "is": return pr.type === "checkbox" || (pr.type === "formula" && pr.formula.fn === "is_done") ? (v === "true" ? "체크됨" : "체크 안 됨") : (v || "—");
      case "is_not": return "≠ " + (v || "—");
      case "contains": return `“${v}” 포함`;
      case "on": return v || "—";
      case "before": return (v || "—") + " 이전";
      case "after": return (v || "—") + " 이후";
      default: return OPL[f.op] || f.op;
    }
  }

  /* ───────── 데이터베이스 ───────── */
  function renderDatabase(d) {
    const view = d.views.find((v) => v.id === nav.viewId) || d.views[0];
    root.innerHTML = topbar(d, `<button type="button" class="pl-tool pl-tool--danger" data-act="delete-db" data-id="${d.id}">데이터베이스 삭제</button>`) +
      `<section class="pl-db" data-db="${d.id}" data-view="${view.id}">
        <div class="pl-db-head">
          <button type="button" class="pl-icon-btn" data-act="icon" data-id="${d.id}">${d.icon ? esc(d.icon) : '<span class="pl-icon-empty">＋</span>'}</button>
          <h1 class="pl-title pl-title--db" contenteditable="true" data-ph="제목 없음" data-dbtitle="${d.id}">${esc(d.title)}</h1>
        </div>
        ${viewbarHtml(d, view, false)}
        <div class="pl-viewbody">${viewBodyHtml(d, view, {})}</div>
      </section>`;
    const s = root.querySelector(".pl-db .pl-search"); if (s && uiState.searchOpen === d.id) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
  }
  const viewIcon = (t) => ic(ICONS[t] ? t : "table");
  function visibleProps(d, view) { return d.props.filter((p) => !view.hidden.includes(p.id) && !p.hidden); }
  function filteredPages(d, view, opts) {
    const cx = ctx();
    let list = pagesOf(d.id);
    const q = (uiState.searchDb === d.id ? uiState.search : "").trim().toLowerCase();
    if (q) list = list.filter((p) => titleOf(p).toLowerCase().includes(q) || d.props.some((pr) => { const v = p.props[pr.id]; return (typeof v === "string" && v.toLowerCase().includes(q)) || (Array.isArray(v) && v.some((x) => String(x).toLowerCase().includes(q))); }) || p.blocks.some((b) => C.htmlToText(b.text).toLowerCase().includes(q)));
    for (const f of view.filters) { const pr = d.props.find((p) => p.id === f.propId); if (!pr) continue; list = list.filter((p) => matchFilter(C.pageValue(p, pr, cx), pr, f)); }
    const sort = view.sort && d.props.find((p) => p.id === view.sort.propId) ? view.sort : null;
    if (sort) { const pr = d.props.find((p) => p.id === sort.propId); const dir = sort.dir === "desc" ? -1 : 1; list.sort((a, b) => { const ka = C.sortKey(pr, C.pageValue(a, pr, cx)), kb = C.sortKey(pr, C.pageValue(b, pr, cx)); if (ka == null && kb == null) return 0; if (ka == null) return 1; if (kb == null) return -1; return (ka < kb ? -1 : ka > kb ? 1 : 0) * dir; }); }
    else list.sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
    return list;
  }
  function matchFilter(v, pr, f) {
    const s = (x) => (x == null ? "" : Array.isArray(x) ? x.join(", ") : typeof x === "object" ? (x.start || "") : String(x)).toLowerCase();
    const val = String(f.value == null ? "" : f.value).toLowerCase();
    switch (f.op) {
      case "is": return pr.type === "checkbox" || typeof v === "boolean" ? (!!v) === (val === "true") : (Array.isArray(v) ? v.map((x) => String(x).toLowerCase()).includes(val) : s(v) === val);
      case "is_not": return Array.isArray(v) ? !v.map((x) => String(x).toLowerCase()).includes(val) : s(v) !== val;
      case "contains": return s(v).includes(val);
      case "is_empty": return v == null || v === "" || v === false || (Array.isArray(v) && !v.length);
      case "is_not_empty": return !(v == null || v === "" || v === false || (Array.isArray(v) && !v.length));
      case "before": return !!(v && v.start && v.start < val);
      case "after": return !!(v && v.start && v.start > val);
      case "on": return !!(v && v.start && v.start === val);
      case "today": return !!(v && v.start && v.start === todayISO());
      case "this_week": { if (!v || !v.start) return false; const a = weekStartISO(todayISO()); return v.start >= a && v.start <= addDaysISO(a, 6); }
      case "this_month": return !!(v && v.start && v.start.slice(0, 7) === todayISO().slice(0, 7));
      case "past_week": { if (!v || !v.start) return false; const t = todayISO(); return v.start >= addDaysISO(t, -7) && v.start <= t; }
      case "past_month": { if (!v || !v.start) return false; const t = todayISO(); return v.start >= addDaysISO(t, -30) && v.start <= t; }
      case "next_week": { if (!v || !v.start) return false; const t = todayISO(); return v.start >= t && v.start <= addDaysISO(t, 7); }
      default: return true;
    }
  }
  const PAGE_SIZE = 150;
  function viewBodyHtml(d, view, opts) {
    const list = filteredPages(d, view, opts);
    switch (view.type) {
      case "board": return boardHtml(d, view, list);
      case "calendar": return calendarHtml(d, view, list);
      case "gallery": return galleryHtml(d, view, list);
      case "list": return listHtml(d, view, list);
      default: return tableHtml(d, view, list, opts);
    }
  }
  function tableHtml(d, view, list, opts) {
    const cx = ctx(); const props = visibleProps(d, view);
    const limit = opts && opts.compact ? 25 : PAGE_SIZE * (uiState.tablePage + 1);
    const shown = list.slice(0, limit);
    const head = props.map((pr) => `<th data-prop-head="${pr.id}" style="${pr.width ? `width:${pr.width}px` : ""}"><span class="pl-ptype">${typeIcon(pr.type)}</span>${esc(pr.name)}</th>`).join("");
    const rows = shown.map((p) => `<tr data-row="${p.id}">${props.map((pr) => pr.type === "title"
      ? `<td class="pl-cell pl-cell--title" data-page="${p.id}" data-prop="${pr.id}"><span class="pl-row-icon">${p.icon ? esc(p.icon) : ""}</span><span class="pl-cell-title" contenteditable="true" data-rowtitle="${p.id}">${esc(p.title)}</span><a class="pl-open" href="${hashFor(p)}" title="열기">열기</a></td>`
      : `<td class="pl-cell" data-page="${p.id}" data-prop="${pr.id}" data-ro="${isReadOnly(pr) ? 1 : 0}">${cellHtml(p, pr, cx)}</td>`).join("")}</tr>`).join("");
    if (!list.length && view.filters.length) return `<div class="pl-tablewrap"><table class="pl-table"><thead><tr>${head}<th class="pl-th-add" data-act="add-prop" data-db="${d.id}" title="속성 추가">+</th></tr></thead></table>
      <div class="pl-filtered-empty"><button type="button" class="pl-tool pl-tool--sm" data-act="filter">${ic("filter")} 필터 편집하기</button><button type="button" class="pl-tool pl-tool--sm" data-act="new-row" data-db="${d.id}">+ 새 페이지</button></div></div>`;
    return `<div class="pl-tablewrap"><table class="pl-table"><thead><tr>${head}<th class="pl-th-add" data-act="add-prop" data-db="${d.id}" title="속성 추가">+</th></tr></thead><tbody>${rows}</tbody>
      <tfoot><tr><td colspan="${props.length + 1}"><button type="button" class="pl-newrow" data-act="new-row" data-db="${d.id}">+ 새 페이지</button><span class="pl-count">${list.length}개${list.length > shown.length ? ` · ${shown.length}개 표시` : ""}</span>${list.length > shown.length ? (opts && opts.compact ? `<a class="pl-more" href="${hashFor(d, view.id)}">전체 보기</a>` : `<button type="button" class="pl-more" data-act="more">더 보기</button>`) : ""}</td></tr></tfoot></table></div>`;
  }
  const GROUPABLE = ["select", "status", "multi_select"];
  function boardHtml(d, view, list) {
    const cx = ctx();
    let gp = d.props.find((p) => p.id === view.groupBy && GROUPABLE.includes(p.type));
    if (!gp) gp = d.props.find((p) => p.type === "status") || d.props.find((p) => p.type === "select") || d.props.find((p) => p.type === "multi_select");
    if (!gp) return `<div class="pl-empty">보드로 보려면 선택·상태 속성이 하나 있어야 합니다. 「속성」에서 추가하세요.</div>`;
    const multi = gp.type === "multi_select";
    const props = visibleProps(d, view).filter((p) => p.type !== "title" && p.id !== gp.id).slice(0, 4);
    const inGroup = (p, name) => { const v = p.props[gp.id]; return multi ? (name ? (v || []).includes(name) : !(v || []).length) : (v || "") === name; };
    // 값 없음 열은 비어 있으면 숨긴다 (노션과 같게)
    const cols = [{ name: "", color: "default" }].concat(gp.options).map((o) => ({ o, mine: list.filter((p) => inGroup(p, o.name)) })).filter((c) => c.o.name || c.mine.length);
    const card = (p) => `<div class="pl-card" draggable="true" data-card="${p.id}" data-row="${p.id}"><a class="pl-card-title" href="${hashFor(p)}">${p.icon ? `<span class="pl-card-ic">${esc(p.icon)}</span>` : ""}<span>${esc(titleOf(p))}</span></a>${props.map((pr) => { const h = cellHtml(p, pr, cx); return h ? `<div class="pl-card-prop">${h}</div>` : ""; }).join("")}</div>`;
    const col = ({ o, mine }) => `<div class="pl-col" data-col="${escAttr(o.name)}"><div class="pl-col-head"><span class="pl-tag pl-c-${o.color}">${o.name ? esc(o.name) : "값 없음"}</span><span class="pl-col-n">${mine.length}</span></div>
        ${mine.map(card).join("")}
        <button type="button" class="pl-newrow pl-newrow--col" data-act="new-row" data-db="${d.id}" data-preset-prop="${gp.id}" data-preset-val="${escAttr(o.name)}">+ 새 페이지</button></div>`;
    return `<div class="pl-board" data-group="${gp.id}">${cols.map(col).join("")}<button type="button" class="pl-col-add" data-act="add-option" data-db="${d.id}" data-prop="${gp.id}">+ 신규 그룹</button></div>`;
  }
  function calendarHtml(d, view, list) {
    let dp = d.props.find((p) => p.id === view.dateProp && p.type === "date") || d.props.find((p) => p.type === "date");
    if (!dp) return `<div class="pl-empty">캘린더로 보려면 날짜 속성이 하나 있어야 합니다.</div>`;
    const today = todayISO();
    const week = view.mode === "week";
    const z = (n) => String(n).padStart(2, "0");
    // 보여줄 날짜 목록 — 월이면 앞뒤 달 며칠까지, 주면 일요일부터 7일
    const dayList = []; let label;
    if (week) {
      const start = weekStartISO(/^\d{4}-\d{2}-\d{2}$/.test(uiState.calWeek) ? uiState.calWeek : today);
      for (let i = 0; i < 7; i++) dayList.push({ iso: addDaysISO(start, i), out: false });
      const e = dayList[6].iso; label = `${Number(start.slice(5, 7))}월 ${Number(start.slice(8))}일 – ${Number(e.slice(5, 7))}월 ${Number(e.slice(8))}일`;
    } else {
      const ym = /^\d{4}-\d{2}$/.test(uiState.calMonth) ? uiState.calMonth : today.slice(0, 7);
      const [Y, M] = ym.split("-").map(Number); const firstIso = `${ym}-01`; const startDow = new Date(firstIso + "T00:00:00").getDay(); const days = new Date(Y, M, 0).getDate();
      for (let i = startDow; i > 0; i--) dayList.push({ iso: addDaysISO(firstIso, -i), out: true });
      for (let dd = 1; dd <= days; dd++) dayList.push({ iso: `${ym}-${z(dd)}`, out: false });
      let tail = dayList[dayList.length - 1].iso; while (dayList.length % 7) { tail = addDaysISO(tail, 1); dayList.push({ iso: tail, out: true }); }
      label = `${Y}년 ${M}월`;
    }
    const want = new Set(dayList.map((x) => x.iso)); const lo = dayList[0].iso, hi = dayList[dayList.length - 1].iso;
    const byDay = new Map();
    for (const p of list) { const v = p.props[dp.id]; if (!v || !v.start) continue; const s = v.start, e = v.end && v.end > s ? v.end : s; if (e < lo || s > hi) continue; let cur = s < lo ? lo : s; let guard = 0; while (cur <= e && cur <= hi && guard++ < 62) { if (want.has(cur)) { if (!byDay.has(cur)) byDay.set(cur, []); byDay.get(cur).push(p); } cur = addDaysISO(cur, 1); } }
    const max = week ? 12 : 4;
    const cells = dayList.map(({ iso, out }) => { const ps = byDay.get(iso) || []; const dd = Number(iso.slice(8));
      return `<div class="pl-day${out ? " is-out" : ""}${iso === today ? " is-today" : ""}" data-day="${iso}"><div class="pl-day-n">${out && dd === 1 ? `${Number(iso.slice(5, 7))}월 ` : ""}${dd}</div><div class="pl-day-items">${ps.slice(0, max).map((p) => `<a class="pl-chip" href="${hashFor(p)}" data-row="${p.id}" title="${escAttr(titleOf(p))}">${p.icon ? esc(p.icon) + " " : ""}${esc(titleOf(p))}${chipSub(d, p)}</a>`).join("")}${ps.length > max ? `<span class="pl-chip pl-chip--more" data-act="day-more" data-day="${iso}">+${ps.length - max}</span>` : ""}</div><button type="button" class="pl-day-add" data-act="new-row" data-db="${d.id}" data-preset-prop="${dp.id}" data-preset-val="${iso}" title="이 날에 추가">+</button></div>`; });
    return `<div class="pl-cal${week ? " pl-cal--week" : ""}" data-dateprop="${dp.id}"><div class="pl-cal-head"><span class="pl-cal-month">${label}</span><span class="pl-count">${list.length}개</span><span class="pl-cal-nav"><button type="button" class="pl-ibtn" data-act="cal-nav" data-dir="-1" title="이전">‹</button><button type="button" class="pl-tool pl-tool--sm" data-act="cal-today">오늘</button><button type="button" class="pl-ibtn" data-act="cal-nav" data-dir="1" title="다음">›</button></span></div>
      <div class="pl-cal-dow">${["일", "월", "화", "수", "목", "금", "토"].map((x) => `<div>${x}</div>`).join("")}</div><div class="pl-cal-grid">${cells.join("")}</div></div>`;
  }
  // 캘린더 칩 밑에 붙는 짧은 요약 — 일기면 기분, 할 일이면 상태
  function chipSub(d, p) {
    const sp = d.props.find((q) => q.type === "status"); if (sp && p.props[sp.id]) { const o = C.optionOf(sp, p.props[sp.id]); return `<i class="pl-dot pl-c-${o ? o.color : "default"}"></i>`; }
    const sel = d.props.find((q) => q.type === "select" && /기분|mood/i.test(q.name)); if (sel && p.props[sel.id]) { const o = C.optionOf(sel, p.props[sel.id]); return `<i class="pl-dot pl-c-${o ? o.color : "default"}"></i>`; }
    return "";
  }
  function galleryHtml(d, view, list) {
    const cx = ctx(); const props = visibleProps(d, view).filter((p) => p.type !== "title").slice(0, 5);
    return `<div class="pl-gallery">${list.map((p) => { const snippet = p.blocks.map((b) => C.htmlToText(b.text)).filter((t) => t.trim()).slice(0, 3).join(" · ").slice(0, 140); return `<a class="pl-gcard" href="${hashFor(p)}" data-row="${p.id}"><div class="pl-gcard-title">${p.icon ? esc(p.icon) + " " : ""}${esc(titleOf(p))}</div>${snippet ? `<div class="pl-gcard-snip">${esc(snippet)}</div>` : ""}<div class="pl-gcard-props">${props.map((pr) => { const h = cellHtml(p, pr, cx); return h ? `<div class="pl-gcard-prop"><span class="pl-gcard-pn">${esc(pr.name)}</span>${h}</div>` : ""; }).join("")}</div></a>`; }).join("")}
      <button type="button" class="pl-gcard pl-gcard--new" data-act="new-row" data-db="${d.id}">+ 새 페이지</button></div>`;
  }
  function listHtml(d, view, list) {
    const cx = ctx(); const props = visibleProps(d, view).filter((p) => p.type !== "title").slice(0, 3);
    return `<div class="pl-list">${list.map((p) => `<div class="pl-lrow" data-row="${p.id}"><a class="pl-lrow-title" href="${hashFor(p)}">${p.icon ? esc(p.icon) + " " : ""}${esc(titleOf(p))}</a><div class="pl-lrow-props">${props.map((pr) => `<span class="pl-cell" data-page="${p.id}" data-prop="${pr.id}" data-ro="${isReadOnly(pr) ? 1 : 0}">${cellHtml(p, pr, cx)}</span>`).join("")}</div></div>`).join("")}<button type="button" class="pl-newrow" data-act="new-row" data-db="${d.id}">+ 새로 만들기</button></div>`;
  }

  /* ───────── 셀 ───────── */
  const isReadOnly = (pr) => pr.type === "formula" || pr.type === "rollup" || pr.type === "created_time";
  function typeIcon(t) { return { title: "Aa", text: "≡", number: "#", select: "◉", multi_select: "☰", status: "◐", date: "▤", checkbox: "☑", url: "🔗", relation: "↗", formula: "ƒ", rollup: "∑", created_time: "⏱" }[t] || "≡"; }
  function tag(name, color) { return `<span class="pl-tag pl-c-${color || "default"}">${esc(name)}</span>`; }
  function cellHtml(p, pr, cx) {
    const v = C.pageValue(p, pr, cx);
    switch (pr.type) {
      case "title": return esc(p.title);
      case "select": case "status": { if (!v) return ""; const o = C.optionOf(pr, v); return tag(v, o ? o.color : "default"); }
      case "multi_select": return (v || []).map((n) => { const o = C.optionOf(pr, n); return tag(n, o ? o.color : "default"); }).join(" ");
      case "checkbox": return `<input type="checkbox" class="pl-cb" ${v ? "checked" : ""} data-cb="1"/>`;
      case "date": return v && v.start ? `<span class="pl-date">${esc(v.start)}${v.end ? ` → ${esc(v.end)}` : ""}</span>` : "";
      case "relation": return (v || []).map((id) => { const t = cx.pageById.get(id); return t && !t.deleted ? `<a class="pl-rel" href="${hashFor(t)}">${esc(titleOf(t))}</a>` : ""; }).join(" ");
      case "url": return v ? `<a class="pl-url" href="${escAttr(/^https?:/.test(v) ? v : "https://" + v)}" target="_blank" rel="noopener">${esc(v)}</a>` : "";
      case "formula": if (typeof v === "boolean") return `<input type="checkbox" class="pl-cb" ${v ? "checked" : ""} disabled/>`; if (v == null) return ""; if (pr.formula.fn === "percent_done" || pr.formula.fn === "checked_ratio") return `<span class="pl-bar"><i style="width:${v}%"></i></span><span class="pl-bar-n">${v}%</span>`; return esc(String(v));
      case "rollup": if (v == null) return ""; return pr.rollup.fn === "percent_done" ? `<span class="pl-bar"><i style="width:${v}%"></i></span><span class="pl-bar-n">${v}%</span>` : esc(String(v));
      case "created_time": return esc(C.displayValue(pr, v));
      case "number": return v == null ? "" : esc(String(v));
      default: return esc(v == null ? "" : String(v));
    }
  }

  /* ─────────────────────── 팝오버 ─────────────────────── */
  let pop = null, popAnchor = null;
  function closePop() { if (pop) { pop.remove(); pop = null; popAnchor = null; } }
  function popover(anchor, html, onMount, opts) {
    closePop();
    pop = document.createElement("div"); pop.className = "pl-pop" + (opts && opts.wide ? " pl-pop--wide" : ""); pop.innerHTML = html; popAnchor = anchor;
    document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect();
    const w = pop.offsetWidth, h = pop.offsetHeight;
    let left = Math.min(r.left, window.innerWidth - w - 8), top = r.bottom + 4;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);
    pop.style.left = Math.max(8, left) + "px"; pop.style.top = top + "px";
    if (onMount) onMount(pop);
    const f = pop.querySelector("[autofocus]"); if (f) setTimeout(() => f.focus(), 0);
    return pop;
  }
  document.addEventListener("mousedown", (ev) => { if (pop && !pop.contains(ev.target) && ev.target !== popAnchor && !(popAnchor && popAnchor.contains(ev.target))) closePop(); }, true);

  /* ───────── 값 편집 ───────── */
  function setValue(p, pr, v) {
    const cx = ctx();
    if (pr.type === "relation") { const touched = C.syncRelation(p, pr, v, cx); touched.forEach(touch); }
    else p.props[pr.id] = C.normValue(pr.type, v);
    touch(p);
  }
  function editCell(p, pr, anchor) {
    const d = get(p.dbId); if (!d) return;
    const cur = p.props[pr.id];
    const refresh = () => render();
    if (pr.type === "checkbox") { setValue(p, pr, !cur); refresh(); return; }
    if (pr.type === "text" || pr.type === "url" || pr.type === "number") {
      popover(anchor, `<textarea class="pl-pop-ta" autofocus rows="${pr.type === "text" ? 4 : 1}">${esc(cur == null ? "" : String(cur))}</textarea><div class="pl-pop-hint">${pr.type === "number" ? "숫자" : "⌘↵ 저장 · Esc 닫기"}</div>`, (el) => {
        const ta = el.querySelector("textarea");
        const save = () => { setValue(p, pr, pr.type === "number" ? (ta.value.trim() === "" ? null : Number(ta.value)) : ta.value); };
        ta.addEventListener("input", debounce(save, 300));
        ta.addEventListener("keydown", (ev) => { if (ev.key === "Escape" || ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") || (pr.type !== "text" && ev.key === "Enter")) { ev.preventDefault(); save(); closePop(); refresh(); } });
        ta.addEventListener("blur", () => { save(); setTimeout(() => { if (!pop) refresh(); }, 50); });
      }, { wide: pr.type === "text" });
      return;
    }
    if (pr.type === "date") {
      const v = cur || { start: "", end: "" };
      popover(anchor, `<div class="pl-pop-row"><label>시작</label><input type="date" value="${escAttr(v.start)}" data-k="start" autofocus/></div><div class="pl-pop-row"><label>끝</label><input type="date" value="${escAttr(v.end)}" data-k="end"/></div><div class="pl-pop-actions"><button type="button" class="pl-tool pl-tool--sm" data-k="today">오늘</button><button type="button" class="pl-tool pl-tool--sm" data-k="clear">지우기</button></div>`, (el) => {
        const upd = () => { const s = el.querySelector('[data-k="start"]').value, e = el.querySelector('[data-k="end"]').value; setValue(p, pr, s ? { start: s, end: e && e > s ? e : "" } : null); };
        el.querySelectorAll("input").forEach((i) => i.addEventListener("change", () => { upd(); refresh(); }));
        el.querySelector('[data-k="today"]').addEventListener("click", () => { el.querySelector('[data-k="start"]').value = todayISO(); upd(); closePop(); refresh(); });
        el.querySelector('[data-k="clear"]').addEventListener("click", () => { setValue(p, pr, null); closePop(); refresh(); });
      });
      return;
    }
    if (pr.type === "select" || pr.type === "status" || pr.type === "multi_select") {
      const multi = pr.type === "multi_select";
      const selected = multi ? (cur || []) : (cur ? [cur] : []);
      const list = () => pr.options.map((o) => `<div class="pl-opt${selected.includes(o.name) ? " is-on" : ""}" data-opt="${escAttr(o.name)}"><span class="pl-tag pl-c-${o.color}">${esc(o.name)}</span>${selected.includes(o.name) ? '<span class="pl-opt-chk">✓</span>' : ""}<button type="button" class="pl-opt-edit" data-opt-edit="${escAttr(o.name)}" title="옵션 편집">⋯</button></div>`).join("");
      popover(anchor, `<input class="pl-pop-in" placeholder="${multi ? "고르거나 새 옵션 입력 후 ↵" : "찾거나 새 옵션 입력 후 ↵"}" autofocus/><div class="pl-opts">${list()}</div>${selected.length && !multi ? '<button type="button" class="pl-pop-link" data-clear="1">값 지우기</button>' : ""}`, (el) => {
        const inp = el.querySelector("input");
        const apply = (name) => { if (multi) { const next = selected.includes(name) ? selected.filter((x) => x !== name) : selected.concat(name); setValue(p, pr, next); } else { setValue(p, pr, name); closePop(); } refresh(); };
        el.addEventListener("click", (ev) => {
          const e = ev.target.closest("[data-opt-edit]"); if (e) { ev.stopPropagation(); editOption(d, pr, e.dataset.optEdit, e); return; }
          const o = ev.target.closest("[data-opt]"); if (o) { apply(o.dataset.opt); return; }
          if (ev.target.closest("[data-clear]")) { setValue(p, pr, ""); closePop(); refresh(); }
        });
        inp.addEventListener("input", () => { const q = inp.value.trim().toLowerCase(); el.querySelectorAll("[data-opt]").forEach((o) => { o.style.display = !q || o.dataset.opt.toLowerCase().includes(q) ? "" : "none"; }); });
        inp.addEventListener("keydown", (ev) => {
          if (ev.key === "Escape") { closePop(); return; }
          if (ev.key !== "Enter" || ev.isComposing) return; ev.preventDefault();
          const name = inp.value.trim(); if (!name) return;
          if (!pr.options.some((o) => o.name === name)) { pr.options.push(C.normOption({ name, color: C.COLORS[1 + (pr.options.length % (C.COLORS.length - 1))], group: pr.type === "status" ? "todo" : undefined })); touch(d); }
          apply(name);
        });
      });
      return;
    }
    if (pr.type === "relation") {
      const target = get(pr.relation.dbId); if (!target) return;
      const selected = cur || [];
      const cands = pagesOf(target.id).filter((x) => x.id !== p.id);
      popover(anchor, `<input class="pl-pop-in" placeholder="「${escAttr(target.title)}」에서 찾기 — 없으면 ↵로 새로 만들기" autofocus/><div class="pl-opts pl-opts--tall">${cands.map((x) => `<div class="pl-opt${selected.includes(x.id) ? " is-on" : ""}" data-rel="${x.id}">${x.icon ? esc(x.icon) + " " : ""}${esc(titleOf(x))}${selected.includes(x.id) ? '<span class="pl-opt-chk">✓</span>' : ""}</div>`).join("")}</div>`, (el) => {
        const inp = el.querySelector("input");
        el.addEventListener("click", (ev) => { const o = ev.target.closest("[data-rel]"); if (!o) return; const id = o.dataset.rel; const next = selected.includes(id) ? selected.filter((x) => x !== id) : selected.concat(id); setValue(p, pr, next); refresh(); editCell(get(p.id), pr, anchor); });
        inp.addEventListener("input", () => { const q = inp.value.trim().toLowerCase(); el.querySelectorAll("[data-rel]").forEach((o) => { o.style.display = !q || o.textContent.toLowerCase().includes(q) ? "" : "none"; }); });
        inp.addEventListener("keydown", (ev) => { if (ev.key === "Escape") { closePop(); return; } if (ev.key !== "Enter" || ev.isComposing) return; ev.preventDefault(); const name = inp.value.trim(); if (!name) return; const np = newPage(target, {}, name); setValue(p, pr, selected.concat(np.id)); closePop(); refresh(); });
      }, { wide: true });
      return;
    }
  }
  function editOption(d, pr, name, anchor) {
    const o = pr.options.find((x) => x.name === name); if (!o) return;
    popover(anchor, `<input class="pl-pop-in" value="${escAttr(o.name)}" autofocus/><div class="pl-colors">${C.COLORS.map((c) => `<button type="button" class="pl-color pl-c-${c}${o.color === c ? " is-on" : ""}" data-color="${c}" title="${c}"></button>`).join("")}</div>${pr.type === "status" ? `<div class="pl-pop-row"><label>그룹</label><select data-group>${[["todo", "할 일"], ["inprogress", "진행 중"], ["done", "완료"]].map(([g, l]) => `<option value="${g}"${o.group === g ? " selected" : ""}>${l}</option>`).join("")}</select></div>` : ""}<button type="button" class="pl-pop-link pl-pop-link--danger" data-del="1">옵션 삭제</button>`, (el) => {
      const inp = el.querySelector("input");
      const rename = () => { const nn = inp.value.trim(); if (!nn || nn === o.name || pr.options.some((x) => x.name === nn)) return; const old = o.name; o.name = nn; for (const p of pagesOf(d.id)) { const v = p.props[pr.id]; if (Array.isArray(v) && v.includes(old)) { p.props[pr.id] = v.map((x) => (x === old ? nn : x)); touch(p); } else if (v === old) { p.props[pr.id] = nn; touch(p); } } touch(d); };
      inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); rename(); closePop(); render(); } if (ev.key === "Escape") closePop(); });
      inp.addEventListener("blur", rename);
      el.querySelectorAll("[data-color]").forEach((b) => b.addEventListener("click", () => { o.color = b.dataset.color; touch(d); el.querySelectorAll("[data-color]").forEach((x) => x.classList.toggle("is-on", x === b)); render(); }));
      const g = el.querySelector("[data-group]"); if (g) g.addEventListener("change", () => { o.group = g.value; touch(d); render(); });
      el.querySelector("[data-del]").addEventListener("click", () => { if (!confirm(`옵션 「${o.name}」을 지웁니다. 이 값을 가진 항목은 값이 비워집니다.`)) return; pr.options = pr.options.filter((x) => x !== o); for (const p of pagesOf(d.id)) { const v = p.props[pr.id]; if (Array.isArray(v) && v.includes(o.name)) { p.props[pr.id] = v.filter((x) => x !== o.name); touch(p); } else if (v === o.name) { p.props[pr.id] = ""; touch(p); } } touch(d); closePop(); render(); });
    });
  }

  /* ───────── 속성 관리 ───────── */
  const TYPE_LABEL = { title: "제목", text: "텍스트", number: "숫자", select: "선택", multi_select: "다중 선택", status: "상태", date: "날짜", checkbox: "체크박스", url: "URL", relation: "관계형", formula: "수식", rollup: "롤업", created_time: "생성 일시" };
  function addPropFlow(d, anchor) {
    popover(anchor, `<input class="pl-pop-in" placeholder="속성 이름" autofocus/><div class="pl-opts">${C.PROP_TYPES.filter((t) => t !== "title").map((t) => `<div class="pl-opt" data-type="${t}"><span class="pl-ptype">${typeIcon(t)}</span>${TYPE_LABEL[t]}</div>`).join("")}</div>`, (el) => {
      const inp = el.querySelector("input");
      el.addEventListener("click", (ev) => { const o = ev.target.closest("[data-type]"); if (!o) return; const t = o.dataset.type; const pr = C.blankProp(t, inp.value.trim()); d.props.push(pr); touch(d); closePop(); if (t === "relation" || t === "formula" || t === "rollup") propMenu(d, pr, anchor, true); else render(); });
      inp.addEventListener("keydown", (ev) => { if (ev.key === "Escape") closePop(); });
    });
  }
  function propMenu(d, pr, anchor, configure) {
    const view = currentView(d);
    const relTargets = dbs();
    const relProps = d.props.filter((p) => p.type === "relation");
    let cfg = "";
    if (pr.type === "relation") cfg = `<div class="pl-pop-row"><label>연결 대상</label><select data-rel-db>${relTargets.map((t) => `<option value="${t.id}"${pr.relation.dbId === t.id ? " selected" : ""}>${esc(t.title)}</option>`).join("")}</select></div><div class="pl-pop-row"><label>양방향</label><input type="checkbox" data-rel-sync ${pr.relation.syncedPropId ? "checked" : ""}/></div>`;
    if (pr.type === "formula") cfg = `<div class="pl-pop-row"><label>계산</label><select data-f-fn>${[["is_done", "완료 여부 (상태/체크 →)"], ["percent_done", "완료 비율 % (관계 →)"], ["count", "개수 (관계 →)"], ["days_until", "남은 일수 (날짜 →)"], ["checked_ratio", "체크박스 달성률 %"]].map(([f, l]) => `<option value="${f}"${pr.formula.fn === f ? " selected" : ""}>${l}</option>`).join("")}</select></div><div class="pl-pop-row"><label>대상 속성</label><select data-f-prop><option value="">—</option>${d.props.filter((p) => p.id !== pr.id).map((p) => `<option value="${p.id}"${pr.formula.propId === p.id ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>`;
    if (pr.type === "rollup") { const rel = d.props.find((p) => p.id === pr.rollup.relPropId); const tdb = rel ? get(rel.relation.dbId) : null; cfg = `<div class="pl-pop-row"><label>관계</label><select data-r-rel><option value="">—</option>${relProps.map((p) => `<option value="${p.id}"${pr.rollup.relPropId === p.id ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div><div class="pl-pop-row"><label>속성</label><select data-r-prop><option value="">—</option>${(tdb ? tdb.props : []).map((p) => `<option value="${p.id}"${pr.rollup.targetPropId === p.id ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div><div class="pl-pop-row"><label>계산</label><select data-r-fn>${[["count", "개수"], ["count_done", "완료 개수"], ["count_not_done", "미완료 개수"], ["percent_done", "완료 비율 %"], ["sum", "합계"]].map(([f, l]) => `<option value="${f}"${pr.rollup.fn === f ? " selected" : ""}>${l}</option>`).join("")}</select></div>`; }
    popover(anchor, `<input class="pl-pop-in" value="${escAttr(pr.name)}" autofocus/>
      ${pr.type === "title" ? "" : `<div class="pl-pop-row"><label>유형</label><select data-ptype>${C.PROP_TYPES.filter((t) => t !== "title").map((t) => `<option value="${t}"${pr.type === t ? " selected" : ""}>${TYPE_LABEL[t]}</option>`).join("")}</select></div>`}
      ${cfg}
      ${(pr.type === "select" || pr.type === "multi_select" || pr.type === "status") ? `<div class="pl-pop-lbl">옵션</div><div class="pl-opts pl-opts--short">${pr.options.map((o) => `<div class="pl-opt" data-opt-edit="${escAttr(o.name)}"><span class="pl-tag pl-c-${o.color}">${esc(o.name)}</span><span class="pl-opt-edit">⋯</span></div>`).join("")}</div><button type="button" class="pl-pop-link" data-add-opt>+ 옵션 추가</button>` : ""}
      ${pr.type === "title" ? "" : `<div class="pl-pop-actions"><button type="button" class="pl-tool pl-tool--sm" data-move="-1">← 왼쪽으로</button><button type="button" class="pl-tool pl-tool--sm" data-move="1">오른쪽으로 →</button><button type="button" class="pl-tool pl-tool--sm" data-hide>${view && view.hidden.includes(pr.id) ? "이 보기에 표시" : "이 보기에서 숨기기"}</button><button type="button" class="pl-tool pl-tool--sm pl-tool--danger" data-del>속성 삭제</button></div>`}`, (el) => {
      const inp = el.querySelector("input");
      const rename = () => { const n = inp.value.trim(); if (n && n !== pr.name) { pr.name = n; touch(d); } };
      inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); rename(); closePop(); render(); } if (ev.key === "Escape") closePop(); });
      inp.addEventListener("blur", rename);
      const sel = el.querySelector("[data-ptype]"); if (sel) sel.addEventListener("change", () => { changePropType(d, pr, sel.value); closePop(); render(); propMenu(d, d.props.find((p) => p.id === pr.id), anchor); });
      const rdb = el.querySelector("[data-rel-db]"); if (rdb) rdb.addEventListener("change", () => { pr.relation.dbId = rdb.value; pr.relation.syncedPropId = ""; for (const p of pagesOf(d.id)) if (Array.isArray(p.props[pr.id]) && p.props[pr.id].length) { p.props[pr.id] = []; touch(p); } touch(d); render(); });
      const rs = el.querySelector("[data-rel-sync]"); if (rs) rs.addEventListener("change", () => { toggleRelSync(d, pr, rs.checked); render(); });
      const ffn = el.querySelector("[data-f-fn]"), fp = el.querySelector("[data-f-prop]"); if (ffn) { ffn.addEventListener("change", () => { pr.formula.fn = ffn.value; touch(d); render(); }); fp.addEventListener("change", () => { pr.formula.propId = fp.value; touch(d); render(); }); }
      const rr = el.querySelector("[data-r-rel]"), rp = el.querySelector("[data-r-prop]"), rf = el.querySelector("[data-r-fn]"); if (rr) { rr.addEventListener("change", () => { pr.rollup.relPropId = rr.value; pr.rollup.targetPropId = ""; touch(d); closePop(); render(); propMenu(d, pr, anchor); }); rp.addEventListener("change", () => { pr.rollup.targetPropId = rp.value; touch(d); render(); }); rf.addEventListener("change", () => { pr.rollup.fn = rf.value; touch(d); render(); }); }
      el.querySelectorAll("[data-opt-edit]").forEach((o) => o.addEventListener("click", () => editOption(d, pr, o.dataset.optEdit, o)));
      const ao = el.querySelector("[data-add-opt]"); if (ao) ao.addEventListener("click", () => { const n = prompt("새 옵션 이름"); if (!n || !n.trim() || pr.options.some((o) => o.name === n.trim())) return; pr.options.push(C.normOption({ name: n.trim(), color: C.COLORS[1 + (pr.options.length % (C.COLORS.length - 1))], group: pr.type === "status" ? "todo" : undefined })); touch(d); closePop(); render(); propMenu(d, pr, anchor); });
      el.querySelectorAll("[data-move]").forEach((b) => b.addEventListener("click", () => { const i = d.props.indexOf(pr), j = i + Number(b.dataset.move); if (j < 1 || j >= d.props.length) return; d.props.splice(i, 1); d.props.splice(j, 0, pr); touch(d); render(); }));
      const h = el.querySelector("[data-hide]"); if (h) h.addEventListener("click", () => { if (!view) return; view.hidden = view.hidden.includes(pr.id) ? view.hidden.filter((x) => x !== pr.id) : view.hidden.concat(pr.id); touch(d); closePop(); render(); });
      const del = el.querySelector("[data-del]"); if (del) del.addEventListener("click", () => { if (!confirm(`속성 「${pr.name}」과 그 값을 모두 지웁니다. 계속할까요?`)) return; deleteProp(d, pr); closePop(); render(); });
    }, { wide: true });
  }
  function changePropType(d, pr, type) {
    if (pr.type === "relation") toggleRelSync(d, pr, false);
    const old = pr.type;
    const next = C.normProp({ ...pr, type, options: pr.options || [], relation: type === "relation" ? { dbId: (dbs()[0] || {}).id || "", syncedPropId: "" } : undefined, formula: type === "formula" ? { fn: "count", propId: "" } : undefined, rollup: type === "rollup" ? { relPropId: "", targetPropId: "", fn: "count" } : undefined });
    Object.keys(pr).forEach((k) => delete pr[k]); Object.assign(pr, next);
    // 값 옮기기
    for (const p of pagesOf(d.id)) {
      const v = p.props[pr.id]; if (v === undefined) continue;
      let nv;
      if ((type === "select" || type === "status") && (old === "multi_select")) nv = (v || [])[0] || "";
      else if (type === "multi_select" && (old === "select" || old === "status")) nv = v ? [v] : [];
      else if (type === "text" || type === "url") nv = C.displayValue({ type: old, options: pr.options, formula: {}, rollup: {} }, v);
      else if (type === "select" || type === "multi_select" || type === "status") { const s = typeof v === "string" ? v : C.displayValue({ type: old, options: [], formula: {}, rollup: {} }, v); nv = type === "multi_select" ? (s ? [s] : []) : s; if (s && !pr.options.some((o) => o.name === s)) pr.options.push(C.normOption({ name: s })); }
      else nv = C.normValue(type, v);
      p.props[pr.id] = nv; touch(p);
    }
    touch(d);
  }
  function toggleRelSync(d, pr, on) {
    const tdb = get(pr.relation.dbId); if (!tdb) return;
    if (on && !pr.relation.syncedPropId) {
      const back = C.normProp({ name: d.title, type: "relation", relation: { dbId: d.id, syncedPropId: pr.id } });
      tdb.props.push(back); pr.relation.syncedPropId = back.id;
      for (const p of pagesOf(d.id)) for (const tid of (p.props[pr.id] || [])) { const o = get(tid); if (o) { const cur = o.props[back.id] || []; if (!cur.includes(p.id)) { o.props[back.id] = cur.concat(p.id); touch(o); } } }
      touch(tdb); touch(d);
    } else if (!on && pr.relation.syncedPropId) {
      const back = tdb.props.find((p) => p.id === pr.relation.syncedPropId);
      if (back) { back.relation.syncedPropId = ""; touch(tdb); }
      pr.relation.syncedPropId = ""; touch(d);
    }
  }
  function deleteProp(d, pr) {
    if (pr.type === "relation") toggleRelSync(d, pr, false);
    d.props = d.props.filter((p) => p !== pr);
    for (const v of d.views) { v.hidden = v.hidden.filter((x) => x !== pr.id); v.filters = v.filters.filter((f) => f.propId !== pr.id); if (v.sort && v.sort.propId === pr.id) v.sort = null; if (v.groupBy === pr.id) v.groupBy = ""; if (v.dateProp === pr.id) v.dateProp = ""; }
    for (const p of pagesOf(d.id)) if (pr.id in p.props) { delete p.props[pr.id]; touch(p); }
    touch(d);
  }
  function currentView(d) { if (nav.kind === "db" && nav.id === d.id) return d.views.find((v) => v.id === nav.viewId) || d.views[0]; return null; }

  /* ───────── 보기 관리 ───────── */
  function viewMenu(d, view, anchor) {
    popover(anchor, `<input class="pl-pop-in" value="${escAttr(view.name)}" autofocus/><div class="pl-pop-row"><label>유형</label><select data-vtype>${C.VIEW_TYPES.map((t) => `<option value="${t}"${view.type === t ? " selected" : ""}>${{ table: "표", board: "보드", calendar: "캘린더", gallery: "갤러리", list: "목록" }[t]}</option>`).join("")}</select></div>
      ${view.type === "board" ? `<div class="pl-pop-row"><label>그룹 기준</label><select data-groupby>${d.props.filter((p) => GROUPABLE.includes(p.type)).map((p) => `<option value="${p.id}"${view.groupBy === p.id ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>` : ""}
      ${view.type === "calendar" ? `<div class="pl-pop-row"><label>날짜 기준</label><select data-dateprop>${d.props.filter((p) => p.type === "date").map((p) => `<option value="${p.id}"${view.dateProp === p.id ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div><div class="pl-pop-row"><label>단위</label><select data-cmode><option value="month"${view.mode !== "week" ? " selected" : ""}>월</option><option value="week"${view.mode === "week" ? " selected" : ""}>주</option></select></div>` : ""}
      <div class="pl-pop-actions"><button type="button" class="pl-tool pl-tool--sm" data-dup>복제</button><button type="button" class="pl-tool pl-tool--sm pl-tool--danger" data-del ${d.views.length < 2 ? "disabled" : ""}>보기 삭제</button></div>`, (el) => {
      const inp = el.querySelector("input");
      inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); view.name = inp.value.trim() || view.name; touch(d); closePop(); render(); } if (ev.key === "Escape") closePop(); });
      inp.addEventListener("blur", () => { const n = inp.value.trim(); if (n && n !== view.name) { view.name = n; touch(d); render(); } });
      el.querySelector("[data-vtype]").addEventListener("change", (ev) => { view.type = ev.target.value; if (view.type === "board" && !view.groupBy) { const g = d.props.find((p) => p.type === "status") || d.props.find((p) => p.type === "select"); view.groupBy = g ? g.id : ""; } if (view.type === "calendar" && !view.dateProp) { const dp = d.props.find((p) => p.type === "date"); view.dateProp = dp ? dp.id : ""; } touch(d); closePop(); render(); });
      const g = el.querySelector("[data-groupby]"); if (g) g.addEventListener("change", () => { view.groupBy = g.value; touch(d); render(); });
      const dp = el.querySelector("[data-dateprop]"); if (dp) dp.addEventListener("change", () => { view.dateProp = dp.value; touch(d); render(); });
      const cm = el.querySelector("[data-cmode]"); if (cm) cm.addEventListener("change", () => { view.mode = cm.value; touch(d); render(); });
      el.querySelector("[data-dup]").addEventListener("click", () => { const nv = C.normView({ ...view, id: "", name: view.name + " 사본" }); d.views.push(nv); touch(d); closePop(); api.go(hashFor(d, nv.id)); });
      el.querySelector("[data-del]").addEventListener("click", () => { if (d.views.length < 2) return; d.views = d.views.filter((v) => v !== view); touch(d); closePop(); api.go(hashFor(d, d.views[0].id)); });
    });
  }
  function addViewFlow(d, anchor) {
    popover(anchor, `<div class="pl-opts">${C.VIEW_TYPES.map((t) => `<div class="pl-opt" data-vt="${t}">${viewIcon(t)} ${{ table: "표", board: "보드", calendar: "캘린더", gallery: "갤러리", list: "목록" }[t]}</div>`).join("")}</div>`, (el) => {
      el.addEventListener("click", (ev) => { const o = ev.target.closest("[data-vt]"); if (!o) return; const t = o.dataset.vt; const v = C.normView({ name: { table: "표", board: "보드", calendar: "캘린더", gallery: "갤러리", list: "목록" }[t], type: t }); if (t === "board") { const g = d.props.find((p) => p.type === "status") || d.props.find((p) => p.type === "select"); v.groupBy = g ? g.id : ""; } if (t === "calendar") { const dp = d.props.find((p) => p.type === "date"); v.dateProp = dp ? dp.id : ""; } d.views.push(v); touch(d); closePop(); api.go(hashFor(d, v.id)); });
    });
  }
  function filterMenu(d, view, anchor) {
    const OPS = { text: ["contains", "is", "is_not", "is_empty", "is_not_empty"], select: ["is", "is_not", "is_empty", "is_not_empty"], date: ["today", "this_week", "this_month", "past_week", "past_month", "next_week", "on", "before", "after", "is_empty", "is_not_empty"], checkbox: ["is"], number: ["is", "is_not", "is_empty", "is_not_empty"], rel: ["contains", "is_empty", "is_not_empty"] };
    const reopen = () => filterMenu(d, view, anchorFor(d, "filter") || anchor);
    const kindOf = (p) => p.type === "select" || p.type === "status" || p.type === "multi_select" ? "select" : p.type === "date" ? "date" : p.type === "checkbox" || (p.type === "formula" && p.formula.fn === "is_done") ? "checkbox" : p.type === "number" || p.type === "rollup" || p.type === "formula" ? "number" : p.type === "relation" ? "rel" : "text";
    const row = (f, i) => { const pr = d.props.find((p) => p.id === f.propId); if (!pr) return ""; const k = kindOf(pr); const needsVal = !["is_empty", "is_not_empty", "today", "this_week", "this_month", "past_week", "past_month", "next_week"].includes(f.op); let valHtml = "";
      if (needsVal) { if (k === "select") valHtml = `<select data-fval="${i}"><option value="">—</option>${pr.options.map((o) => `<option value="${escAttr(o.name)}"${f.value === o.name ? " selected" : ""}>${esc(o.name)}</option>`).join("")}</select>`; else if (k === "checkbox") valHtml = `<select data-fval="${i}"><option value="true"${String(f.value) === "true" ? " selected" : ""}>체크됨</option><option value="false"${String(f.value) === "false" ? " selected" : ""}>체크 안 됨</option></select>`; else if (k === "date") valHtml = `<input type="date" data-fval="${i}" value="${escAttr(f.value)}"/>`; else valHtml = `<input data-fval="${i}" value="${escAttr(f.value)}" placeholder="값"/>`; }
      return `<div class="pl-frow"><span class="pl-frow-name">${esc(pr.name)}</span><select data-fop="${i}">${OPS[k].map((o) => `<option value="${o}"${f.op === o ? " selected" : ""}>${OPL[o]}</option>`).join("")}</select>${valHtml}<button type="button" class="pl-opt-edit" data-fdel="${i}" title="필터 지우기">✕</button></div>`; };
    popover(anchor, `<div class="pl-pop-lbl">필터</div>${view.filters.map(row).join("") || '<div class="pl-muted">필터가 없습니다</div>'}<div class="pl-pop-row"><label>추가</label><select data-fadd><option value="">속성 고르기…</option>${d.props.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select></div>`, (el) => {
      el.querySelector("[data-fadd]").addEventListener("change", (ev) => { const pr = d.props.find((p) => p.id === ev.target.value); if (!pr) return; view.filters.push({ propId: pr.id, op: OPS[kindOf(pr)][0], value: kindOf(pr) === "checkbox" ? "true" : "" }); touch(d); closePop(); render(); reopen(); });
      el.querySelectorAll("[data-fop]").forEach((s) => s.addEventListener("change", () => { view.filters[Number(s.dataset.fop)].op = s.value; touch(d); closePop(); render(); reopen(); }));
      el.querySelectorAll("[data-fval]").forEach((s) => s.addEventListener(s.tagName === "SELECT" || s.type === "date" ? "change" : "input", () => { view.filters[Number(s.dataset.fval)].value = s.value; touch(d); renderBodyOnly(d, view); }));
      el.querySelectorAll("[data-fdel]").forEach((b) => b.addEventListener("click", () => { view.filters.splice(Number(b.dataset.fdel), 1); touch(d); closePop(); render(); }));
    }, { wide: true });
  }
  function sortMenu(d, view, anchor) {
    popover(anchor, `<div class="pl-pop-row"><label>정렬 기준</label><select data-sprop><option value="">없음 (만든 순서)</option>${d.props.map((p) => `<option value="${p.id}"${view.sort && view.sort.propId === p.id ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div><div class="pl-pop-row"><label>방향</label><select data-sdir><option value="asc"${!view.sort || view.sort.dir === "asc" ? " selected" : ""}>오름차순</option><option value="desc"${view.sort && view.sort.dir === "desc" ? " selected" : ""}>내림차순</option></select></div>`, (el) => {
      const upd = () => { const pid = el.querySelector("[data-sprop]").value; view.sort = pid ? { propId: pid, dir: el.querySelector("[data-sdir]").value } : null; touch(d); renderBodyOnly(d, view); };
      el.querySelectorAll("select").forEach((s) => s.addEventListener("change", upd));
    });
  }
  function propsMenu(d, view, anchor) {
    popover(anchor, `<div class="pl-pop-lbl">이 보기에 표시할 속성</div><div class="pl-opts pl-opts--tall">${d.props.map((p) => `<div class="pl-opt" data-pvis="${p.id}"><span class="pl-ptype">${typeIcon(p.type)}</span>${esc(p.name)}<span class="pl-opt-chk">${view.hidden.includes(p.id) ? "○" : "●"}</span><button type="button" class="pl-opt-edit" data-pedit="${p.id}">⋯</button></div>`).join("")}</div><button type="button" class="pl-pop-link" data-padd>+ 속성 추가</button>`, (el) => {
      el.addEventListener("click", (ev) => {
        const e = ev.target.closest("[data-pedit]"); if (e) { const pr = d.props.find((p) => p.id === e.dataset.pedit); propMenu(d, pr, anchor); return; }
        const o = ev.target.closest("[data-pvis]"); if (o) { const id = o.dataset.pvis; if (d.props.find((p) => p.id === id).type === "title") return; view.hidden = view.hidden.includes(id) ? view.hidden.filter((x) => x !== id) : view.hidden.concat(id); touch(d); render(); propsMenu(d, view, anchorFor(d, "props") || anchor); return; }
        if (ev.target.closest("[data-padd]")) addPropFlow(d, anchor);
      });
    });
  }
  // 보기 본문과 칩 줄만 다시 그린다 — 팝오버·검색창의 초점을 잃지 않으려고
  function renderBodyOnly(d, view) {
    const hosts = hostsOf(d).filter((h) => viewOfHost(h, d) === view);
    if (!hosts.length) return render();
    for (const h of hosts) { const body = h.querySelector(".pl-viewbody"); if (body) body.innerHTML = viewBodyHtml(d, view, { compact: h.classList.contains("pl-dbblock") }); const chips = h.querySelector(".pl-chips"); if (chips) chips.innerHTML = chipsHtml(d, view); h.querySelectorAll('.pl-viewtools [data-act="filter"], .pl-viewtools [data-act="sort"]').forEach((b) => b.classList.toggle("is-on", b.dataset.act === "filter" ? view.filters.length > 0 : !!view.sort)); }
  }
  function rerenderHost(host) { if (host.classList.contains("pl-dbblock")) renderInlineDb(host); else render(); }

  /* ───────── 만들기 · 지우기 ───────── */
  function newPage(d, preset, title, noTemplate) {
    const p = C.blankPage(d ? d.id : "", d ? d.id : (nav.kind === "page" ? nav.id : homeId));
    if (title) p.title = title;
    if (d) {
      for (const pr of d.props) { if (pr.type === "checkbox") p.props[pr.id] = false; }
      if (d.template && d.template.length && !noTemplate) p.blocks = d.template.map((b) => C.normBlock({ ...b, id: "", checked: false }));
      if (preset) for (const [k, v] of Object.entries(preset)) { const pr = d.props.find((x) => x.id === k); if (!pr) continue; if (pr.type === "date") p.props[k] = { start: v, end: "" }; else if (pr.type === "multi_select") p.props[k] = v ? [v] : []; else p.props[k] = v; }
      p.order = pagesOf(d.id).length;
    }
    touch(p);
    return p;
  }
  function softDelete(it) { it.deleted = true; touch(it); if (it.kind === "db") for (const p of pagesOf(it.id)) { p.deleted = true; touch(p); } }
  function restore(it) { it.deleted = false; touch(it); if (it.kind === "db") for (const p of [...items.values()].filter((x) => x.kind === "page" && x.dbId === it.id)) { p.deleted = false; touch(p); } }
  function hardDelete(it) {
    const ids = [it.id]; if (it.kind === "db") for (const p of [...items.values()].filter((x) => x.kind === "page" && x.dbId === it.id)) ids.push(p.id);
    for (const id of ids) { items.delete(id); dirty.delete(id); deleted.add(id); }
    cacheLocal(); scheduleSync();
  }
  function renderTrash() {
    const list = [...items.values()].filter((x) => x.deleted && !(x.kind === "page" && x.dbId && get(x.dbId) && get(x.dbId).deleted)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    root.innerHTML = topbar(homePage()) + `<section class="pl-page"><h1 class="pl-title pl-title--static">휴지통</h1><p class="pl-muted">지운 페이지와 데이터베이스입니다. 복원하거나 영구 삭제할 수 있습니다.</p>
      <div class="pl-trash">${list.map((it) => `<div class="pl-trash-row"><span>${it.icon ? esc(it.icon) : (it.kind === "db" ? "▦" : "📄")} ${esc(it.kind === "db" ? it.title : titleOf(it))}${it.kind === "page" && it.dbId && get(it.dbId) ? ` <span class="pl-muted">· ${esc(get(it.dbId).title)}</span>` : ""}</span><span class="pl-trash-tools"><button type="button" class="pl-tool pl-tool--sm" data-act="restore" data-id="${it.id}">복원</button><button type="button" class="pl-tool pl-tool--sm pl-tool--danger" data-act="hard-delete" data-id="${it.id}">영구 삭제</button></span></div>`).join("") || '<div class="pl-empty">비어 있습니다</div>'}</div>
      ${list.length ? `<button type="button" class="pl-tool pl-tool--danger" data-act="empty-trash">휴지통 비우기</button>` : ""}</section>`;
  }

  /* ───────── 가져오기 ───────── */
  function importFlow() {
    const node = document.createElement("div");
    node.innerHTML = `<p>노션에서 <b>내보내기 → HTML</b> (하위 페이지 포함) 으로 받은 <b>.zip</b> 을 고르세요. 압축을 풀었다면 html·csv 파일을 모두 선택해도 됩니다.</p>
      <input type="file" id="plImportFile" accept=".zip,.html,.csv,application/zip" multiple style="margin-top:10px"/>
      <div id="plImportReport" class="pl-import-report" hidden></div>`;
    let parsed = null;
    api.openModal("노션 가져오기", node, [
      { label: "합쳐서 가져오기", primary: true, close: false, onClick: () => applyImport(false) },
      { label: "비우고 가져오기", close: false, onClick: () => applyImport(true) },
      { label: "닫기" },
    ]);
    const inp = node.querySelector("#plImportFile"), rep = node.querySelector("#plImportReport");
    inp.addEventListener("change", async () => {
      const files = [...inp.files]; if (!files.length) return;
      rep.hidden = false; rep.textContent = "읽는 중…";
      try {
        let texts = [];
        for (const f of files) {
          if (/\.zip$/i.test(f.name)) texts.push(...await C.unzipTextFiles(await f.arrayBuffer()));
          else texts.push({ name: f.name, text: await f.text() });
        }
        parsed = C.importNotion(texts);
        const r = parsed.report;
        rep.innerHTML = `<div><b>${parsed.databases.length}</b>개 데이터베이스 · <b>${r.pages}</b>개 페이지${r.diary ? ` (일기 ${r.diary}일치)` : ""}${parsed.home ? ` · 홈: ${esc(parsed.home.title)}` : ""}</div><ul>${parsed.databases.map((d) => `<li>${d.icon ? esc(d.icon) + " " : ""}${esc(d.title)} — ${parsed.pages.filter((p) => p.dbId === d.id).length}개, 속성 ${d.props.length}개</li>`).join("")}</ul>${r.notes.length ? `<div class="pl-muted">${r.notes.map(esc).join("<br/>")}</div>` : ""}`;
      } catch (err) { console.warn(err); rep.textContent = "읽지 못했습니다: " + (err && err.message ? err.message : err); parsed = null; }
    });
    function applyImport(replace) {
      if (!parsed) { api.toast("먼저 파일을 고르세요"); return; }
      if (replace && !confirm("지금 플래너의 모든 페이지·데이터베이스를 휴지통 없이 지우고 가져옵니다. 계속할까요?")) return;
      if (replace) { for (const it of [...items.values()]) { items.delete(it.id); dirty.delete(it.id); deleted.add(it.id); } homeId = ""; }
      const n = { db: 0, page: 0 };
      for (const d of parsed.databases) { const ex = get(d.id); if (ex && ex.kind === "db" && !replace) { d.views = ex.views.length ? ex.views : d.views; } items.set(d.id, d); dirty.add(d.id); n.db++; }
      for (const p of parsed.pages) { items.set(p.id, p); dirty.add(p.id); n.page++; }
      if (parsed.home) { const h = get(parsed.home.id); if (h) { h.isHome = true; const prev = homeId && get(homeId); if (prev && prev !== h && !replace) { prev.isHome = false; prev.parentId = h.id; touch(prev); } homeId = h.id; } }
      ensureHome(); cacheLocal(); scheduleSync();
      api.closeModal(); api.toast(`${n.db}개 데이터베이스, ${n.page}개 페이지를 가져왔습니다`);
      api.go("#planner"); render(); api.setCount(countToday());
    }
  }

  /* ───────── 새로 만들기 메뉴 ───────── */
  function newMenu(anchor) {
    popover(anchor, `<div class="pl-opts"><div class="pl-opt" data-new="page">📄 새 페이지</div><div class="pl-opt" data-new="db">▦ 새 데이터베이스</div>${dbs().map((d) => `<div class="pl-opt" data-new="row" data-db="${d.id}">${d.icon ? esc(d.icon) : "＋"} ${esc(d.title)}에 새 항목</div>`).join("")}</div>`, (el) => {
      el.addEventListener("click", (ev) => { const o = ev.target.closest("[data-new]"); if (!o) return; closePop();
        if (o.dataset.new === "page") { const p = newPage(null); const cur = nav.kind === "page" ? get(nav.id) : homePage(); if (cur) { cur.blocks.push(C.normBlock({ type: "page", pageId: p.id, text: "" })); touch(cur); } open(p); }
        else if (o.dataset.new === "db") { const d = C.blankDatabase(""); d.parentId = homeId; d.order = dbs().length; touch(d); const cur = nav.kind === "page" ? get(nav.id) : homePage(); if (cur) { cur.blocks.push(C.normBlock({ type: "database", dbId: d.id, text: "" })); touch(cur); } open(d); }
        else { const d = get(o.dataset.db); const p = newPage(d); open(p); } });
    });
  }

  /* ─────────────────────── 블록 편집 동작 ─────────────────────── */
  const activePage = () => (nav.kind === "page" ? get(nav.id) : nav.kind === "home" ? homePage() : null);
  const blockEl = (id) => root.querySelector(`[data-block="${CSS.escape(id)}"]`);
  const textEl = (id) => root.querySelector(`[data-bid="${CSS.escape(id)}"]`);
  function focusBlock(id, where) {
    const el = textEl(id); if (!el) return;
    el.focus();
    const sel = window.getSelection(); const r = document.createRange();
    if (where === "start") { r.setStart(el, 0); r.collapse(true); }
    else { r.selectNodeContents(el); r.collapse(false); }
    sel.removeAllRanges(); sel.addRange(r);
  }
  function caretAtStart(el) { const s = window.getSelection(); if (!s.rangeCount) return false; const r = s.getRangeAt(0).cloneRange(); r.setStart(el, 0); return r.toString().length === 0; }
  function caretAtEnd(el) { const s = window.getSelection(); if (!s.rangeCount) return false; const r = s.getRangeAt(0).cloneRange(); r.setEnd(el, el.childNodes.length); return r.toString().length === 0; }
  function splitAtCaret(el) { const s = window.getSelection(); if (!s.rangeCount) return ["", ""]; const r = s.getRangeAt(0); const after = document.createRange(); after.setStart(r.endContainer, r.endOffset); after.setEnd(el, el.childNodes.length); const frag = after.extractContents(); const tmp = document.createElement("div"); tmp.appendChild(frag); return [el.innerHTML, tmp.innerHTML]; }
  function rerenderBlocks(p, focusId, where) { const wrap = root.querySelector(`[data-blocks="${CSS.escape(p.id)}"]`); if (!wrap) return; wrap.innerHTML = blocksHtml(p); wrap.querySelectorAll(".pl-dbblock").forEach(renderInlineDb); if (focusId) focusBlock(focusId, where); }
  const saveText = debounce(() => {}, 1);
  function commitText(p, b, el) { const html = b.type === "code" ? el.textContent : C.sanitizeInline(el.innerHTML.replace(/<div><br><\/div>/g, "<br>").replace(/<div>/g, "<br>").replace(/<\/div>/g, "")); if (html !== b.text) { b.text = html; touch(p); } }
  const LIST_TYPES = new Set(["bulleted", "numbered", "todo", "toggle"]);
  function onBlockKeydown(ev, p, b, el) {
    const mod = ev.metaKey || ev.ctrlKey;
    if (mod && !ev.shiftKey && /^b$/i.test(ev.key)) { ev.preventDefault(); document.execCommand("bold"); return; }
    if (mod && !ev.shiftKey && /^i$/i.test(ev.key)) { ev.preventDefault(); document.execCommand("italic"); return; }
    if (mod && !ev.shiftKey && /^u$/i.test(ev.key)) { ev.preventDefault(); document.execCommand("underline"); return; }
    if (mod && ev.shiftKey && /^s$/i.test(ev.key)) { ev.preventDefault(); document.execCommand("strikeThrough"); return; }
    if (mod && /^e$/i.test(ev.key)) { ev.preventDefault(); wrapSelection("code"); return; }
    if (ev.key === "Escape") { closePop(); el.blur(); return; }
    if (slashState && slashState.bid === b.id) { if (ev.key === "ArrowDown" || ev.key === "ArrowUp" || ev.key === "Enter") { ev.preventDefault(); slashNav(ev.key); return; } }
    const i = p.blocks.indexOf(b);
    if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing && b.type !== "code") {
      ev.preventDefault(); commitText(p, b, el);
      const plain = C.htmlToText(b.text).trim();
      if (LIST_TYPES.has(b.type) && !plain) { b.type = "paragraph"; b.indent = Math.max(0, b.indent - (b.indent ? 1 : 0)); touch(p); rerenderBlocks(p, b.id, "end"); return; }
      const [before, after] = splitAtCaret(el);
      b.text = C.sanitizeInline(before);
      const nb = C.normBlock({ type: LIST_TYPES.has(b.type) ? (b.type === "toggle" ? "paragraph" : b.type) : "paragraph", text: after, indent: b.type === "toggle" && b.open ? b.indent + 1 : b.indent });
      p.blocks.splice(i + 1, 0, nb); touch(p); rerenderBlocks(p, nb.id, "start"); return;
    }
    if (ev.key === "Backspace" && caretAtStart(el) && !ev.isComposing) {
      const empty = !el.textContent.length;
      if (b.type !== "paragraph" && b.type !== "code") { ev.preventDefault(); commitText(p, b, el); b.type = "paragraph"; touch(p); rerenderBlocks(p, b.id, "start"); return; }
      if (b.indent > 0) { ev.preventDefault(); b.indent--; touch(p); rerenderBlocks(p, b.id, "start"); return; }
      if (i > 0) { ev.preventDefault(); commitText(p, b, el); const prev = p.blocks[i - 1]; if (prev.type === "divider" || prev.type === "page" || prev.type === "database") { if (empty) { p.blocks.splice(i, 1); touch(p); rerenderBlocks(p, p.blocks[i - 1] && textEl(p.blocks[i - 1].id) ? p.blocks[i - 1].id : null, "end"); } return; } const prevLen = C.htmlToText(prev.text).length; prev.text = (prev.type === "code" ? prev.text + el.textContent : C.sanitizeInline(prev.text + el.innerHTML)); p.blocks.splice(i, 1); touch(p); rerenderBlocks(p, prev.id, "end"); const te = textEl(prev.id); if (te && prevLen) placeCaretAtOffset(te, prevLen); return; }
      return;
    }
    if (ev.key === "Delete" && caretAtEnd(el) && i < p.blocks.length - 1 && !ev.isComposing) { const nx = p.blocks[i + 1]; if (["divider", "page", "database", "code"].includes(nx.type)) return; ev.preventDefault(); commitText(p, b, el); const len = C.htmlToText(b.text).length; b.text = C.sanitizeInline(b.text + nx.text); p.blocks.splice(i + 1, 1); touch(p); rerenderBlocks(p, b.id, "end"); const te = textEl(b.id); if (te) placeCaretAtOffset(te, len); return; }
    if (ev.key === "Tab") { ev.preventDefault(); commitText(p, b, el); if (ev.shiftKey) b.indent = Math.max(0, b.indent - 1); else if (i > 0) b.indent = Math.min(4, b.indent + 1, p.blocks[i - 1].indent + 1); touch(p); rerenderBlocks(p, b.id, "end"); return; }
    if (ev.key === "ArrowUp" && !ev.shiftKey && i > 0 && isFirstLine(el)) { const prev = prevEditable(p, i); if (prev) { ev.preventDefault(); commitText(p, b, el); focusBlock(prev.id, "end"); } return; }
    if (ev.key === "ArrowDown" && !ev.shiftKey && i < p.blocks.length - 1 && isLastLine(el)) { const nx = nextEditable(p, i); if (nx) { ev.preventDefault(); commitText(p, b, el); focusBlock(nx.id, "start"); } return; }
    if (mod && ev.shiftKey && (ev.key === "ArrowUp" || ev.key === "ArrowDown")) { ev.preventDefault(); const j = ev.key === "ArrowUp" ? i - 1 : i + 1; if (j < 0 || j >= p.blocks.length) return; commitText(p, b, el); p.blocks.splice(i, 1); p.blocks.splice(j, 0, b); touch(p); rerenderBlocks(p, b.id, "end"); return; }
    if (mod && /^d$/i.test(ev.key)) { ev.preventDefault(); commitText(p, b, el); const nb = C.normBlock({ ...b, id: "" }); p.blocks.splice(i + 1, 0, nb); touch(p); rerenderBlocks(p, nb.id, "end"); return; }
  }
  function prevEditable(p, i) { for (let j = i - 1; j >= 0; j--) if (textEl(p.blocks[j].id)) return p.blocks[j]; return null; }
  function nextEditable(p, i) { for (let j = i + 1; j < p.blocks.length; j++) if (textEl(p.blocks[j].id)) return p.blocks[j]; return null; }
  function isFirstLine(el) { const s = window.getSelection(); if (!s.rangeCount) return true; const r = s.getRangeAt(0).getClientRects()[0] || el.getBoundingClientRect(); return r.top - el.getBoundingClientRect().top < 14; }
  function isLastLine(el) { const s = window.getSelection(); if (!s.rangeCount) return true; const rects = s.getRangeAt(0).getClientRects(); const r = rects[rects.length - 1] || el.getBoundingClientRect(); return el.getBoundingClientRect().bottom - r.bottom < 14; }
  function placeCaretAtOffset(el, off) { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n, acc = 0; while ((n = w.nextNode())) { if (acc + n.nodeValue.length >= off) { const r = document.createRange(); r.setStart(n, off - acc); r.collapse(true); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); return; } acc += n.nodeValue.length; } focusBlock(el.dataset.bid, "end"); }
  function wrapSelection(tagName) { const s = window.getSelection(); if (!s.rangeCount || s.isCollapsed) return; const r = s.getRangeAt(0); const node = document.createElement(tagName); try { r.surroundContents(node); } catch (_) { const frag = r.extractContents(); node.appendChild(frag); r.insertNode(node); } }
  // 마크다운 단축: "- ", "1. ", "[] ", "# ", "> ", "``` "
  function onBlockInput(p, b, el) {
    if (b.type === "paragraph" || LIST_TYPES.has(b.type)) {
      const t = el.textContent;
      const m = t.match(/^(#{1,3}|-|\*|\d+\.|\[\]|\[ \]|>|```|\|)\s/);
      if (m && caretAfterPrefix(el, m[0].length)) {
        const map = { "#": "h1", "##": "h2", "###": "h3", "-": "bulleted", "*": "bulleted", "[]": "todo", "[ ]": "todo", ">": "quote", "```": "code", "|": "toggle" };
        const type = /^\d+\.$/.test(m[1]) ? "numbered" : map[m[1]];
        if (type && type !== b.type) { b.type = type; b.text = C.sanitizeInline(el.innerHTML).replace(/^[^<]*?\s/, ""); if (type === "toggle") b.open = true; if (type === "todo") b.checked = false; if (type === "code") b.text = C.htmlToText(b.text); touch(p); rerenderBlocks(p, b.id, "end"); return; }
      }
    }
    // 슬래시 메뉴
    const txt = el.textContent;
    const m2 = txt.match(/(?:^|\s)\/([^\s/]*)$/);
    if (m2 && b.type !== "code") openSlash(p, b, el, m2[1]); else if (slashState) closeSlash();
    commitText(p, b, el);
  }
  function caretAfterPrefix(el, n) { const s = window.getSelection(); if (!s.rangeCount) return false; const r = s.getRangeAt(0).cloneRange(); r.setStart(el, 0); return r.toString().length === n; }
  // 슬래시 메뉴
  let slashState = null;
  const SLASH_ALIAS = { paragraph: ["text", "p", "텍스트"], h1: ["h1", "heading1", "heading"], h2: ["h2", "heading2", "heading"], h3: ["h3", "heading3", "heading"], bulleted: ["bullet", "ul", "list"], numbered: ["number", "ol", "list"], todo: ["todo", "check", "task"], toggle: ["toggle"], quote: ["quote"], callout: ["callout"], divider: ["divider", "hr", "line"], code: ["code"], page: ["page"], database: ["database", "db", "table"] };
  const SLASH_ITEMS = ["paragraph", "h1", "h2", "h3", "bulleted", "numbered", "todo", "toggle", "quote", "callout", "divider", "code", "page", "database"];
  function openSlash(p, b, el, q) {
    const ql = q.toLowerCase();
    const list = SLASH_ITEMS.filter((t) => !ql || BLOCK_LABEL[t].toLowerCase().includes(ql) || (SLASH_ALIAS[t] || []).some((al) => al.startsWith(ql)));
    const extra = dbs().filter((d) => !q || d.title.toLowerCase().includes(q.toLowerCase())).slice(0, 6);
    if (!list.length && !extra.length) { closeSlash(); return; }
    slashState = { bid: b.id, idx: 0, items: list.map((t) => ({ kind: "type", t })).concat(extra.map((d) => ({ kind: "db", d }))) };
    const html = `<div class="pl-slash">${slashState.items.map((it, i) => it.kind === "type" ? `<div class="pl-opt${i === 0 ? " is-cur" : ""}" data-si="${i}"><span class="pl-slash-ic">${BLOCK_ICON[it.t]}</span>${BLOCK_LABEL[it.t]}</div>` : `<div class="pl-opt${i === 0 ? " is-cur" : ""}" data-si="${i}"><span class="pl-slash-ic">▦</span>${esc(it.d.title)} 보기 넣기</div>`).join("")}</div>`;
    popover(el, html, (pp) => { pp.addEventListener("mousedown", (ev) => { const o = ev.target.closest("[data-si]"); if (!o) return; ev.preventDefault(); slashPick(Number(o.dataset.si)); }); });
    slashState.pop = pop;
  }
  function closeSlash() { if (slashState) { slashState = null; closePop(); } }
  function slashNav(key) {
    if (!slashState) return;
    if (key === "Enter") { slashPick(slashState.idx); return; }
    slashState.idx = (slashState.idx + (key === "ArrowDown" ? 1 : -1) + slashState.items.length) % slashState.items.length;
    pop.querySelectorAll("[data-si]").forEach((o, i) => o.classList.toggle("is-cur", i === slashState.idx));
  }
  function slashPick(i) {
    const p = activePage(); if (!p || !slashState) return;
    const b = p.blocks.find((x) => x.id === slashState.bid); const it = slashState.items[i]; const el = textEl(b.id);
    closeSlash(); if (!b || !it) return;
    const html = el ? el.innerHTML : b.text;
    b.text = C.sanitizeInline(html.replace(/\/[^\s/]*$/, "").replace(/(\s|&nbsp;)+$/, ""));
    const idx = p.blocks.indexOf(b);
    if (it.kind === "db") { const nb = C.normBlock({ type: "database", dbId: it.d.id, text: it.d.title, indent: b.indent }); if (!C.htmlToText(b.text).trim()) p.blocks.splice(idx, 1, nb); else p.blocks.splice(idx + 1, 0, nb); touch(p); rerenderBlocks(p, null); return; }
    const t = it.t;
    if (t === "page") { const np = newPage(null); np.parentId = p.id; touch(np); const nb = C.normBlock({ type: "page", pageId: np.id, indent: b.indent }); if (!C.htmlToText(b.text).trim()) p.blocks.splice(idx, 1, nb); else p.blocks.splice(idx + 1, 0, nb); touch(p); open(np); return; }
    if (t === "database") { const d = C.blankDatabase("제목 없음"); d.parentId = p.id; d.order = dbs().length; touch(d); const nb = C.normBlock({ type: "database", dbId: d.id, indent: b.indent }); if (!C.htmlToText(b.text).trim()) p.blocks.splice(idx, 1, nb); else p.blocks.splice(idx + 1, 0, nb); touch(p); rerenderBlocks(p, null); return; }
    if (t === "divider") { const nb = C.normBlock({ type: "divider", indent: b.indent }); if (!C.htmlToText(b.text).trim()) { p.blocks.splice(idx, 1, nb); const after = C.normBlock({ type: "paragraph", indent: b.indent }); p.blocks.splice(idx + 1, 0, after); touch(p); rerenderBlocks(p, after.id, "start"); } else { p.blocks.splice(idx + 1, 0, nb); touch(p); rerenderBlocks(p, b.id, "end"); } return; }
    b.type = t; if (t === "toggle") b.open = true; if (t === "todo") b.checked = false; if (t === "code") b.text = C.htmlToText(b.text); if (t === "callout") b.icon = b.icon || "💡";
    touch(p); rerenderBlocks(p, b.id, "end");
  }
  function blockMenu(p, b, anchor) {
    popover(anchor, `<div class="pl-pop-lbl">유형 바꾸기</div><div class="pl-opts pl-opts--short">${SLASH_ITEMS.filter((t) => t !== "page" && t !== "database" && t !== "divider").map((t) => `<div class="pl-opt${b.type === t ? " is-on" : ""}" data-bt="${t}"><span class="pl-slash-ic">${BLOCK_ICON[t]}</span>${BLOCK_LABEL[t]}</div>`).join("")}</div><div class="pl-pop-actions"><button type="button" class="pl-tool pl-tool--sm" data-dup>복제</button><button type="button" class="pl-tool pl-tool--sm" data-up>위로</button><button type="button" class="pl-tool pl-tool--sm" data-down>아래로</button><button type="button" class="pl-tool pl-tool--sm pl-tool--danger" data-del>삭제</button></div>`, (el) => {
      const i = p.blocks.indexOf(b);
      el.addEventListener("click", (ev) => {
        const o = ev.target.closest("[data-bt]"); if (o) { if (b.type === "code") b.text = esc(b.text); b.type = o.dataset.bt; if (b.type === "code") b.text = C.htmlToText(b.text); if (b.type === "toggle") b.open = true; touch(p); closePop(); rerenderBlocks(p, b.id, "end"); return; }
        if (ev.target.closest("[data-dup]")) { const nb = C.normBlock({ ...b, id: "" }); p.blocks.splice(i + 1, 0, nb); touch(p); closePop(); rerenderBlocks(p, nb.id, "end"); }
        else if (ev.target.closest("[data-up]") && i > 0) { p.blocks.splice(i, 1); p.blocks.splice(i - 1, 0, b); touch(p); closePop(); rerenderBlocks(p, b.id, "end"); }
        else if (ev.target.closest("[data-down]") && i < p.blocks.length - 1) { p.blocks.splice(i, 1); p.blocks.splice(i + 1, 0, b); touch(p); closePop(); rerenderBlocks(p, b.id, "end"); }
        else if (ev.target.closest("[data-del]")) { if (b.type === "page" && get(b.pageId) && !confirm("안의 페이지도 휴지통으로 갑니다. 계속할까요?")) return; if (b.type === "page" && get(b.pageId)) softDelete(get(b.pageId)); p.blocks.splice(i, 1); if (!p.blocks.length) p.blocks.push(C.normBlock({ type: "paragraph" })); touch(p); closePop(); rerenderBlocks(p, null); }
      });
    });
  }

  /* ─────────────────────── 이벤트 배선 ─────────────────────── */
  let dragBid = null, dragCard = null;
  function wire() {
    root.addEventListener("click", onClick);
    root.addEventListener("input", onInput);
    root.addEventListener("keydown", onKeydown);
    root.addEventListener("focusout", onFocusOut);
    root.addEventListener("change", onChange);
    root.addEventListener("paste", (ev) => { const el = ev.target.closest && ev.target.closest("[contenteditable]"); if (!el) return; ev.preventDefault(); const t = (ev.clipboardData || window.clipboardData).getData("text/plain"); if (el.classList.contains("pl-bt") && !el.classList.contains("pl-code") && /\n/.test(t)) { const p = activePage(); const b = p && p.blocks.find((x) => x.id === el.dataset.bid); if (p && b) { const lines = t.split(/\r?\n/); document.execCommand("insertText", false, lines[0]); commitText(p, b, el); const i = p.blocks.indexOf(b); const nbs = lines.slice(1).map((l) => C.normBlock({ type: "paragraph", text: esc(l), indent: b.indent })); p.blocks.splice(i + 1, 0, ...nbs); touch(p); rerenderBlocks(p, nbs.length ? nbs[nbs.length - 1].id : b.id, "end"); return; } } document.execCommand("insertText", false, t); });
    // 드래그: 블록
    root.addEventListener("dragstart", (ev) => { const h = ev.target.closest && ev.target.closest("[data-drag]"); if (h) { dragBid = h.dataset.drag; ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", dragBid); const bl = blockEl(dragBid); if (bl) ev.dataTransfer.setDragImage(bl, 0, 0); return; } const c = ev.target.closest && ev.target.closest("[data-card]"); if (c) { dragCard = c.dataset.card; ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", dragCard); } });
    root.addEventListener("dragover", (ev) => { if (dragBid) { const bl = ev.target.closest && ev.target.closest("[data-block]"); if (bl) { ev.preventDefault(); const r = bl.getBoundingClientRect(); root.querySelectorAll(".pl-drop-before,.pl-drop-after").forEach((x) => x.classList.remove("pl-drop-before", "pl-drop-after")); bl.classList.add(ev.clientY < r.top + r.height / 2 ? "pl-drop-before" : "pl-drop-after"); } } else if (dragCard) { const col = ev.target.closest && ev.target.closest("[data-col]"); if (col) { ev.preventDefault(); root.querySelectorAll(".pl-col.is-over").forEach((x) => x.classList.remove("is-over")); col.classList.add("is-over"); } } });
    root.addEventListener("dragleave", (ev) => { const bl = ev.target.closest && ev.target.closest("[data-block]"); if (bl && !bl.contains(ev.relatedTarget)) bl.classList.remove("pl-drop-before", "pl-drop-after"); });
    root.addEventListener("drop", (ev) => {
      if (dragBid) { const bl = ev.target.closest && ev.target.closest("[data-block]"); const p = activePage(); root.querySelectorAll(".pl-drop-before,.pl-drop-after").forEach((x) => x.classList.remove("pl-drop-before", "pl-drop-after")); if (bl && p && bl.dataset.block !== dragBid) { ev.preventDefault(); const from = p.blocks.findIndex((b) => b.id === dragBid); const b = p.blocks[from]; p.blocks.splice(from, 1); let to = p.blocks.findIndex((x) => x.id === bl.dataset.block); const r = bl.getBoundingClientRect(); if (ev.clientY >= r.top + r.height / 2) to++; p.blocks.splice(to, 0, b); touch(p); rerenderBlocks(p, null); } dragBid = null; return; }
      if (dragCard) { const col = ev.target.closest && ev.target.closest("[data-col]"); root.querySelectorAll(".pl-col.is-over").forEach((x) => x.classList.remove("is-over")); if (col) { ev.preventDefault(); const board = col.closest("[data-group]"); const p = get(dragCard); const d = p && get(p.dbId); const pr = d && d.props.find((x) => x.id === board.dataset.group); if (p && pr) { setValue(p, pr, pr.type === "multi_select" ? (col.dataset.col ? [col.dataset.col] : []) : col.dataset.col); render(); } } dragCard = null; }
    });
    root.addEventListener("dragend", () => { dragBid = null; dragCard = null; root.querySelectorAll(".pl-drop-before,.pl-drop-after,.is-over").forEach((x) => x.classList.remove("pl-drop-before", "pl-drop-after", "is-over")); });
  }
  function onClick(ev) {
    const t = ev.target;
    const act = t.closest("[data-act]");
    // 블록 손잡이 → 메뉴
    const h = t.closest("[data-drag]"); if (h) { const p = activePage(); const b = p && p.blocks.find((x) => x.id === h.dataset.drag); if (b) blockMenu(p, b, h); return; }
    const tg = t.closest("[data-toggle]"); if (tg) { const p = activePage(); const b = p.blocks.find((x) => x.id === tg.dataset.toggle); b.open = !b.open; touch(p); rerenderBlocks(p, null); return; }
    const ci = t.closest("[data-callout-icon]"); if (ci) { const p = activePage(); const b = p.blocks.find((x) => x.id === ci.dataset.calloutIcon); const v = prompt("아이콘(이모지)", b.icon || "💡"); if (v != null) { b.icon = v.trim() || "💡"; touch(p); rerenderBlocks(p, null); } return; }
    const vt = t.closest("[data-view-tab]"); if (vt) {
      const host = hostOf(vt); const d = get(host.dataset.db); const vid = vt.dataset.viewTab;
      if (vt.classList.contains("is-on")) { viewMenu(d, d.views.find((v) => v.id === vid), vt); return; }
      if (host.classList.contains("pl-dbblock")) { const p = activePage(); const b = p && (p.blocks.find((x) => x.type === "database" && x.dbId === d.id && (x.viewId || "") === (host.dataset.view || "")) || p.blocks.find((x) => x.type === "database" && x.dbId === d.id)); if (b) { b.viewId = vid; touch(p); } host.dataset.view = vid; renderInlineDb(host); }
      else api.go(hashFor(d, vid));
      return;
    }
    const iv = t.closest("[data-inline-view]"); if (iv) { const blk = iv.closest(".pl-dbblock"); const p = activePage(); const b = p && p.blocks.find((x) => x.type === "database" && x.dbId === blk.dataset.db && (x.viewId || "") === (blk.dataset.view || "")) || (p && p.blocks.find((x) => x.type === "database" && x.dbId === blk.dataset.db)); if (b) { b.viewId = iv.dataset.inlineView; touch(p); } blk.dataset.view = iv.dataset.inlineView; renderInlineDb(blk); return; }
    const ph = t.closest("[data-prop-head]"); if (ph) { const d = get(ph.closest("[data-db]").dataset.db); propMenu(d, d.props.find((p) => p.id === ph.dataset.propHead), ph); return; }
    if (t.closest("a") && !t.closest(".pl-cell:not(.pl-cell--title)")) return; // 링크는 그대로
    const cell = t.closest(".pl-cell"); if (cell && !cell.classList.contains("pl-cell--title")) { if (t.closest("a")) return; const p = get(cell.dataset.page); const d = p && get(p.dbId); const pr = d && d.props.find((x) => x.id === cell.dataset.prop); if (p && pr && cell.dataset.ro !== "1") { if (pr.type === "checkbox") { setValue(p, pr, !p.props[pr.id]); const cb = cell.querySelector("input"); if (cb) cb.checked = !!p.props[pr.id]; if (nav.kind === "db") { const d2 = get(nav.id); const v = currentView(d2); if (v && v.type === "board") render(); } return; } editCell(p, pr, cell); } return; }
    if (!act) return;
    const a = act.dataset.act;
    if (a === "new-menu") return newMenu(act);
    if (a === "import") return importFlow();
    if (a === "new-row") { const d = get(act.dataset.db); const preset = act.dataset.presetProp ? { [act.dataset.presetProp]: act.dataset.presetVal } : {}; const p = newPage(d, preset); if (nav.kind === "db" || act.closest(".pl-dbblock")) { render(); const te = root.querySelector(`[data-rowtitle="${CSS.escape(p.id)}"]`); if (te) { te.focus(); } else open(p); } else open(p); return; }
    if (a === "add-prop") { const d = get(act.dataset.db); addPropFlow(d, act); return; }
    if (a === "add-option") { const d = get(act.dataset.db); const pr = d.props.find((p) => p.id === act.dataset.prop); const n = prompt("새 그룹(옵션) 이름"); if (n && n.trim() && !pr.options.some((o) => o.name === n.trim())) { pr.options.push(C.normOption({ name: n.trim(), color: C.COLORS[1 + (pr.options.length % (C.COLORS.length - 1))], group: pr.type === "status" ? "todo" : undefined })); touch(d); render(); } return; }
    if (a === "add-view") { const d = get(hostOf(act).dataset.db); addViewFlow(d, act); return; }
    if (a === "view-menu") { const h = hostOf(act); const d = get(h.dataset.db); viewMenu(d, viewOfHost(h, d), act); return; }
    if (a === "filter") { const h = hostOf(act); const d = get(h.dataset.db); filterMenu(d, viewOfHost(h, d), act); return; }
    if (a === "sort") { const h = hostOf(act); const d = get(h.dataset.db); sortMenu(d, viewOfHost(h, d), act); return; }
    if (a === "props") { const h = hostOf(act); const d = get(h.dataset.db); propsMenu(d, viewOfHost(h, d), act); return; }
    if (a === "search-toggle") { const h = hostOf(act); const d = get(h.dataset.db); if (uiState.searchOpen === d.id) { uiState.searchOpen = ""; if (uiState.searchDb === d.id) { uiState.search = ""; uiState.searchDb = ""; } } else { uiState.searchOpen = d.id; } uiState.tablePage = 0; rerenderHost(h); return; }
    if (a === "new-row-menu") { const d = get(act.dataset.db); popover(act, `<div class="pl-opts"><div class="pl-opt" data-nt="0">📄 새 페이지${d.template && d.template.length ? ' <span class="pl-muted">(템플릿 적용)</span>' : ""}</div><div class="pl-opt" data-nt="1">빈 페이지</div></div>`, (el) => el.addEventListener("click", (ev) => { const o = ev.target.closest("[data-nt]"); if (!o) return; closePop(); open(newPage(d, {}, "", o.dataset.nt === "1")); })); return; }
    if (a === "more") { uiState.tablePage++; render(); return; }
    if (a === "cal-nav") { const h = hostOf(act); const d = get(h.dataset.db); const v = viewOfHost(h, d); const dir = Number(act.dataset.dir);
      if (v.mode === "week") { uiState.calWeek = addDaysISO(weekStartISO(uiState.calWeek || todayISO()), dir * 7); }
      else { const cur = uiState.calMonth || todayISO().slice(0, 7); const [y, m] = cur.split("-").map(Number); const dt = new Date(y, m - 1 + dir, 1); uiState.calMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`; }
      renderBodyOnly(d, v); return; }
    if (a === "cal-today") { uiState.calMonth = ""; uiState.calWeek = ""; const h = hostOf(act); const d = get(h.dataset.db); renderBodyOnly(d, viewOfHost(h, d)); return; }
    if (a === "day-more") { const h = hostOf(act); const d = get(h.dataset.db); const v = viewOfHost(h, d); const dp = d.props.find((p) => p.id === v.dateProp) || d.props.find((p) => p.type === "date"); const list = pagesOf(d.id).filter((p) => p.props[dp.id] && p.props[dp.id].start === act.dataset.day); popover(act, `<div class="pl-opts pl-opts--tall">${list.map((p) => `<a class="pl-opt" href="${hashFor(p)}">${p.icon ? esc(p.icon) + " " : ""}${esc(titleOf(p))}</a>`).join("")}</div>`); return; }
    if (a === "icon") { const it = get(act.dataset.id); const v = prompt("아이콘(이모지). 비우면 없앱니다", it.icon || ""); if (v != null) { it.icon = v.trim().slice(0, 4); touch(it); render(); } return; }
    if (a === "delete-page") { const p = get(act.dataset.id); if (!p || !confirm(`「${titleOf(p)}」을 휴지통으로 보냅니다.`)) return; softDelete(p); api.toast("휴지통으로 보냈습니다"); api.go(p.dbId ? hashFor(get(p.dbId)) : "#planner"); return; }
    if (a === "delete-db") { const d = get(act.dataset.id); if (!d || !confirm(`데이터베이스 「${d.title}」과 그 안의 ${pagesOf(d.id).length}개 항목을 휴지통으로 보냅니다.`)) return; softDelete(d); api.go("#planner"); return; }
    if (a === "restore") { restore(get(act.dataset.id)); render(); return; }
    if (a === "hard-delete") { const it = get(act.dataset.id); if (!confirm("되돌릴 수 없습니다. 영구 삭제할까요?")) return; hardDelete(it); render(); return; }
    if (a === "empty-trash") { if (!confirm("휴지통을 비웁니다. 되돌릴 수 없습니다.")) return; for (const it of [...items.values()].filter((x) => x.deleted)) hardDelete(it); render(); return; }
    if (a === "prev-next") { const p = activePage(); const d = p && get(p.dbId); if (!d) return; const list = filteredPages(d, d.views[0], { compact: true }); const i = list.findIndex((x) => x.id === p.id); const nx = list[i + Number(act.dataset.dir)]; if (nx) open(nx); return; }
    if (a === "add-block-end") { const p = activePage(); if (!p) return; const last = p.blocks[p.blocks.length - 1]; if (last && last.type === "paragraph" && !C.htmlToText(last.text).trim()) { focusBlock(last.id, "end"); return; } const nb = C.normBlock({ type: "paragraph" }); p.blocks.push(nb); touch(p); rerenderBlocks(p, nb.id, "start"); return; }
  }
  function onInput(ev) {
    const t = ev.target;
    if (t.matches && t.matches("[data-act='search']")) { const h = hostOf(t); const d = get(h.dataset.db); uiState.search = t.value; uiState.searchDb = d.id; uiState.tablePage = 0; renderBodyOnly(d, viewOfHost(h, d)); return; }
    if (t.dataset && t.dataset.title) { const p = get(t.dataset.title); const v = t.textContent.replace(/\n/g, " "); if (p && p.title !== v) { p.title = v; touch(p); } return; }
    if (t.dataset && t.dataset.dbtitle) { const d = get(t.dataset.dbtitle); const v = t.textContent.replace(/\n/g, " "); if (d && d.title !== v) { d.title = v; touch(d); } return; }
    if (t.dataset && t.dataset.rowtitle) { const p = get(t.dataset.rowtitle); const v = t.textContent.replace(/\n/g, " "); if (p && p.title !== v) { p.title = v; touch(p); } return; }
    if (t.dataset && t.dataset.bid) { const p = activePage(); const b = p && p.blocks.find((x) => x.id === t.dataset.bid); if (b) onBlockInput(p, b, t); }
  }
  function onKeydown(ev) {
    const t = ev.target;
    if (t.dataset && (t.dataset.title || t.dataset.dbtitle || t.dataset.rowtitle)) {
      if (ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); if (t.dataset.title) { const p = activePage(); if (p) { if (!p.blocks.length) { p.blocks.push(C.normBlock({ type: "paragraph" })); touch(p); rerenderBlocks(p, null); } focusBlock(p.blocks[0].id, "start"); } } else t.blur(); }
      if (ev.key === "Escape") t.blur();
      return;
    }
    if (t.dataset && t.dataset.bid) { const p = activePage(); const b = p && p.blocks.find((x) => x.id === t.dataset.bid); if (b) onBlockKeydown(ev, p, b, t); }
  }
  function onFocusOut(ev) {
    const t = ev.target;
    if (t.dataset && t.dataset.bid) { const p = activePage(); const b = p && p.blocks.find((x) => x.id === t.dataset.bid); if (b) commitText(p, b, t); if (slashState && slashState.bid === t.dataset.bid) setTimeout(() => { if (slashState && !(pop && pop.matches(":hover"))) closeSlash(); }, 150); }
    if (t.dataset && (t.dataset.title || t.dataset.dbtitle)) { const r = root.querySelector(".pl-crumbs"); if (r) render(); }
  }
  function onChange(ev) {
    const t = ev.target;
    if (t.dataset && t.dataset.todo) { const p = activePage(); const b = p.blocks.find((x) => x.id === t.dataset.todo); b.checked = t.checked; touch(p); blockEl(b.id).classList.toggle("is-done", b.checked); }
  }

  /* ─────────────────────── 공개 API ─────────────────────── */
  window.PILSA_PLANNER = {
    mount(a) {
      api = a; root = a.root; wire();
      loadCache(); ensureHome();
      api.setCount(countToday());
      window.addEventListener("focus", () => { if (api.getUser()) { flush(); pull(); } });
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { cacheLocal(); flush(); } });
      window.addEventListener("pagehide", () => { cacheLocal(); });
      setInterval(() => { if (!api.getUser() || document.hidden) return; if (dirty.size || deleted.size) flush(); }, 20000);
    },
    onAuthed() { items = new Map(); dirty.clear(); deleted.clear(); homeId = ""; pulledOnce = false; loadCache(); ensureHome(); api.setCount(countToday()); pull(); },
    route, render, pull, flush,
    search(q) { q = String(q || "").trim().toLowerCase(); if (!q) return []; return live().filter((x) => x.kind === "page").filter((p) => titleOf(p).toLowerCase().includes(q) || p.blocks.some((b) => C.htmlToText(b.text).toLowerCase().includes(q))).slice(0, 8).map((p) => ({ id: p.id, title: titleOf(p), icon: p.icon, sub: p.dbId && get(p.dbId) ? get(p.dbId).title : "플래너", hash: hashFor(p) })); },
    isDirty: () => dirty.size > 0 || deleted.size > 0,
    handleKey(ev) {
      if (!root || root.hidden) return false;
      const mod = ev.metaKey || ev.ctrlKey;
      if (mod && /^n$/i.test(ev.key)) { ev.preventDefault(); if (nav.kind === "db") { const d = get(nav.id); const p = newPage(d); open(p); } else { const p = newPage(null); const cur = activePage(); if (cur) { cur.blocks.push(C.normBlock({ type: "page", pageId: p.id })); touch(cur); } open(p); } return true; }
      if (ev.key === "Escape" && pop) { closePop(); return true; }
      return false;
    },
  };
})();
