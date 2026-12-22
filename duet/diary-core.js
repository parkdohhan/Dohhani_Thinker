/* Diary records are stored with the existing account-scoped DUET state.
 * Records are merged independently by date / goal id, including deletion tombstones.
 * Calendar arithmetic uses local dates rather than UTC days. */
(function (root) {
  "use strict";
  const str = x => typeof x === "string" ? x : "";
  const dict = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
  const pad = n => String(n).padStart(2, "0");
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth()+1) + "-" + pad(d.getDate()); }
  function date(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return null;
    const d = new Date(s + "T12:00:00");
    return !isNaN(d) && iso(d) === s ? d : null;
  }
  const today = () => new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul"}).format(new Date());
  const validDay = s => !!date(s);
  const validMonth = s => /^\d{4}-\d{2}$/.test(s || "") && validDay(s+"-01");
  const validId = s => /^[a-zA-Z0-9-]{1,80}$/.test(s || "") && !Object.hasOwn(Object.prototype,s)&&s!=="prototype";
  function shiftDay(s, n) { const d = date(s) || date(today()); d.setDate(d.getDate()+n); return iso(d); }
  function shiftMonth(m,n) { const d = date(m+"-01") || date(today().slice(0,7)+"-01"); d.setMonth(d.getMonth()+n); return iso(d).slice(0,7); }
  function weekStart(s) { const d = date(s) || date(today()); return shiftDay(iso(d), -((d.getDay()+6)%7)); }
  function monthCells(m) {
    const first = m+"-01", start = weekStart(first), end = shiftDay(shiftMonth(m,1)+"-01",-1);
    const cells = [];
    for (let d = start; cells.length < 42; d = shiftDay(d,1)) {
      cells.push(d);
      if (d >= end && cells.length%7 === 0) return cells;
    }
    return cells;
  }
  const healthKeys = ["sleep","meal","exercise","mood","lowMood"];
  function blankDay() {
    return { updatedAt:"", schedule:["","",""], tasks:Array.from({length:10},()=>({text:"",done:false})), health:Object.fromEntries(healthKeys.map(k=>[k,""])), journal:["",""] };
  }
  function normDay(raw) {
    const v = dict(raw), fallback=blankDay();
    return {
      updatedAt:str(v.updatedAt),
      schedule:Array.isArray(v.schedule) && v.schedule.length ? Array.from(v.schedule,str) : fallback.schedule,
      tasks:Array.isArray(v.tasks) && v.tasks.length ? Array.from(v.tasks,t=>({text:str(dict(t).text),done:!!dict(t).done})) : fallback.tasks,
      health:Object.fromEntries(healthKeys.map(k=>[k,str(dict(v.health)[k])])),
      journal:[str(v.journal?.[0]),str(v.journal?.[1])]
    };
  }
  const COLORS=["ink","blue","red"];
  const PAPER_DEFAULT=1.7, PAPER_MAX=5.3, LEGACY_HEIGHT=1/1.65;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const paperHeight=n=>Number.isFinite(n)?clamp(n,PAPER_DEFAULT,PAPER_MAX):PAPER_DEFAULT;
  const canDraw=(type,mouse=false)=>type==="pen"||(mouse&&type==="mouse");
  function normStroke(s) {
    const v=dict(s), legacy=v.space!=="paper";
    const points=Array.isArray(v.points) ? v.points.filter(p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])).map(p=>[clamp(p[0],0,1),clamp(p[1]*(legacy?LEGACY_HEIGHT:1),0,PAPER_MAX),Number.isFinite(p[2])?clamp(p[2],0,1):.5]) : [];
    const tool=v.tool==="eraser"?"eraser":v.tool==="pencil"?"pencil":"pen";
    return {space:"paper",tool,size:Number.isFinite(v.size)?(tool==="eraser"?clamp(v.size,8,64):clamp(v.size,1,9)):(tool==="eraser"?24:3),color:COLORS.includes(v.color)?v.color:"ink",points};
  }
  function normGoal(raw) {
    const v=dict(raw);
    return {month:str(v.month),title:str(v.title),createdAt:str(v.createdAt),updatedAt:str(v.updatedAt),deleted:!!v.deleted,
      paperHeight:paperHeight(v.paperHeight),strokes:Array.isArray(v.strokes)?v.strokes.map(normStroke).filter(s=>s.points.length):[],
      brainstorm:str(v.brainstorm), notes:[str(v.notes?.[0]),str(v.notes?.[1])]};
  }
  function normalize(raw) {
    const v=dict(raw), days={}, goals={};
    for (const [k,d] of Object.entries(dict(v.days))) if(validDay(k)) days[k]=normDay(d);
    for (const [k,g] of Object.entries(dict(v.goals))) {
      if(!validId(k)) continue;
      const goal=normGoal(g); if(validMonth(goal.month)) goals[k]=goal;
    }
    return {version:1,days,goals};
  }
  function merge(local, remote) {
    const a=normalize(local),b=normalize(remote);
    for(const field of ["days","goals"]) for(const [id,r] of Object.entries(b[field])){
      const l=a[field][id]; if(!l || r.updatedAt>=l.updatedAt) a[field][id]=r;
    }
    return a;
  }
  function localIsNewer(local,remote) {
    const a=normalize(local), b=normalize(remote);
    return ["days","goals"].some(field=>Object.entries(a[field]).some(([id,r])=>!b[field][id]||r.updatedAt>b[field][id].updatedAt));
  }
  function touch(record) {
    const previous=Date.parse(record.updatedAt);
    record.updatedAt=new Date(Math.max(Date.now(),Number.isFinite(previous)?previous+1:0)).toISOString();
    return record;
  }
  function hasNotes(d) {return !!(d && (d.journal?.some(x=>x.trim()) || Object.values(d.health||{}).some(x=>x.trim()) || d.tasks?.some(t=>t.text.trim())));}
  const api={iso,date,today,validDay,validMonth,validId,shiftDay,shiftMonth,weekStart,monthCells,blankDay,normDay,normGoal,normalize,merge,localIsNewer,touch,healthKeys,hasNotes,normStroke,paperHeight,PAPER_DEFAULT,PAPER_MAX,canDraw};
  if(typeof module!=="undefined"&&module.exports) module.exports=api; else root.DUET_DIARY_CORE=api;
})(typeof window !== "undefined" ? window : globalThis);
