import {
  districts, modes, newGame, effectiveKind, districtInfo, forecast, quoteRoute,
  buildRoute, quoteDevelopment, develop, quoteZone, zoneDistrict, quoteFleet,
  changeFleet, routeSalvage, removeRoute, advanceMonth, pendingDecision, resolveDecision,
  setService, routeService, restoreRouteServices
} from "./simulation.js";
import { createMap } from "./map.js";

const $ = id => document.getElementById(id);
const number = new Intl.NumberFormat("zh-CN");
const fmt = value => number.format(Math.round(value || 0));
const signed = value => (value > 0 ? "+" : "") + fmt(value);
const money = value => `${fmt(value)} 万`;
const district = id => districts.find(item => item.id === id);
const station = id => district(id)?.name || "未选片区";
const typeName = { home: "住宅区", center: "商业区", raw: "原料产地", factory: "加工区", port: "外贸港", plot: "待规划用地" };
const functionsByType = {
  home: "居民前往商业区和就业地通勤。稳定的交通服务会吸引新住户。",
  center: "商铺和办公楼吸引两岸居民通勤。扩大商圈可增加就业需求。",
  raw: "矿石可经铁路或渡轮送往机造厂。货物可以在相连线路之间中转。",
  factory: "收到的原料在厂内加工，下个月可将成品运到白帆港。",
  port: "接收机造厂的成品。提高港口等级可以扩大吞吐量。",
  plot: "决定这块土地的用途，再把新区接入交通网。"
};
const SAVE_KEY = "estuary-lines:save:v1";
const blankView = () => ({ selected: null, selectedRoute: null, tool: "inspect", layer: "city", mode: "bus", draftFrom: null, draftTo: null, paused: false });
let view = blankView();
let state = newGame();
let undo = null;
let saveWarning = "";
let toastTimer;
const validRoutes = routes => Array.isArray(routes) && routes.every(r => district(r.from) && district(r.to) && modes[r.mode] && Number.isSafeInteger(r.fleet) && r.fleet > 0);
try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (saved) {
    const s = saved.state;
    if (!s || !Number.isSafeInteger(s.month) || s.month < 1 || !Number.isFinite(s.cash) || !validRoutes(s.routes)
      || !Array.isArray(s.contracts) || !Array.isArray(s.history) || !s.levels || !s.last?.byDistrict || !s.growth || !s.zones) throw new Error("invalid save");
    state = restoreRouteServices(s);
  }
} catch { saveWarning = "上次的进度无法读取，已打开新局。"; }
const map = createMap($("map"), { onDistrict: selectDistrict, onRoute: selectRoute });
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({state})); saveWarning = ""; }
  catch { saveWarning = "进度未能写入，请保留此页面。"; }
}
function notify(message) {
  const el = $("toast");
  el.textContent = saveWarning && message !== saveWarning ? `${message}　${saveWarning}` : message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.textContent = ""; }, 4200);
}
function button(action, label, style = "secondary", disabled = false, value = "") {
  return `<button type="button" class="${style}" data-action="${action}" data-value="${value}" ${disabled ? "disabled" : ""}>${label}</button>`;
}
function pair(label, value) {
  return `<div class="pair"><span>${label}</span><strong>${value}</strong></div>`;
}
function stat(label, value) { return `<div><small>${label}</small><b>${value}</b></div>`; }
function selectOptions(selected, placeholder, choices = districts) {
  return `<option value="">${placeholder}</option>` + choices.map(d => `<option value="${d.id}" ${d.id === selected ? "selected" : ""}>${d.name} · ${typeName[effectiveKind(state,d.id)]}</option>`).join("");
}
function heading(title, subtitle = "") {
  return `<div class="panel-head">${subtitle ? `<small class="eyebrow">${subtitle}</small>` : ""}<h2>${title}</h2></div>`;
}
function routeList(routes) {
  return `<div class="route-list">${routes.map(r => `<button type="button" class="route-row" data-action="route" data-value="${r.id}" style="--line-color:${modes[r.mode].color}">
    <i class="dot" aria-hidden="true"></i><span>${station(r.from)} — ${station(r.to)}<small>${modes[r.mode].name} · ${r.fleet} 组运力</small></span><strong>${Math.round(100 * r.load / (r.lastCapacity || r.capacity || 1))}%</strong></button>`).join("")}</div>`;
}
function demandBrief() {
  const unmet = (state.last.journeys || [])
    .filter(order => order.requested > order.sent)
    .sort((a,b) => (b.requested - b.sent) - (a.requested - a.sent))[0];
  if (!unmet) return "";
  const amount = unmet.requested - unmet.sent;
  const subject = unmet.type === "passengers" ? `${amount} 人未能到达` : `${amount} 批货物待运`;
  return `<p class="hint"><strong>上月缺口</strong>　${station(unmet.from)} → ${station(unmet.to)}，${subject}。</p>`;
}
function itinerary(info) {
  const flows = info.destinations.filter(d => d.demand > 0).slice(0,3);
  if (!flows.length) return "";
  return `<details class="quote" open><summary>主要流向 · 本月需求</summary>${flows.map(d => {
    const unit = d.type === "passengers" ? "人" : "批";
    return pair(`${d.outbound ? "前往" : "来自"}${d.name}`, `${fmt(d.demand)} ${unit}`);
  }).join("")}</details>`;
}
function selectedPolicy() {
  return (state.policies || []).find(p => p.until >= state.month);
}
function showDecision() {
  const decision = pendingDecision(state);
  if (!decision) return;
  const options = decision.options.map(o => `<section class="quote"><h3>${o.title}</h3><p>${o.detail}</p>${button("policy",`采用${o.title}`,"secondary",false,o.id)}</section>`).join("");
  showDialog(decision.title,`<p>${decision.description}</p>${options}`,button("close","返回地图查看线网"));
}
function overviewPanel() {
  const forecastNow = forecast(state.month);
  const due = pendingDecision(state);
  const connections = state.routes.length;
  return heading("线路调度", "运营中心") +
    `<p class="hint">${state.month === 1 ? "柳岸里至钟楼街已通车。试着把南堤新村接入钟楼街，再结算本月查看客流。" : forecastNow.description}</p>` +
    (due ? `<div class="quote">${pair("待议事项",due.title)}${button("decision","审议本月方案","primary")}</div>` : "") +
    (state.month > 1 ? demandBrief() : "") +
    `<div class="actions">${button("build", "＋ 规划新线", "primary")}${undo ? button("undo", "撤销上步") : ""}</div>` +
    `<label class="field">片区档案<select id="district-picker">${selectOptions(null, "选择片区或在地图上点选")}</select></label>` +
    `<h3>运营线路 <small>${connections}</small></h3>${connections ? routeList(state.routes) : `<p class="hint">尚无线网，可从住宅区和商业区之间开设公交。</p>`}`;
}
function buildPanel() {
  const active = districts.filter(d => effectiveKind(state, d.id) !== "plot");
  const {draftFrom: from, draftTo: to, mode} = view;
  const q = from && to ? quoteRoute(state, from, to, mode) : null;
  const modeButtons = Object.entries(modes).map(([id,m]) => `<button type="button" data-action="mode" data-value="${id}" aria-pressed="${id === mode}"><i class="mode-mark" style="background:${m.color}"></i><strong>${m.name}</strong></button>`).join("");
  return heading("规划新线", "线路建设") + `<div class="mode-grid">${modeButtons}</div>
    <p class="hint">${modes[mode].detail}</p>
    <label class="field">起点<select id="from-picker">${selectOptions(from, "点选地图或选择起点",active)}</select></label>
    <label class="field">终点<select id="to-picker">${selectOptions(to, "点选地图或选择终点",active)}</select></label>` +
    (q ? `<div class="quote">${pair("线路长度",`${q.distance} km`)}${pair(q.bridge ? "投资（含跨河桥梁）" : "建设投资",money(q.cost))}${pair("月运营费 / 运力位",`${money(q.upkeep)} / ${q.capacity}`)}${!q.ok ? `<p class="hint">${q.reason}</p>` : ""}</div>` : `<p class="hint">按顺序点选两个片区，确认前可以更改线路方案。</p>`) +
    `<div class="actions">${button("construct","确认开通","primary",!q?.ok)}${button("overview","取消")}</div>`;
}
function districtPanel(id) {
  const kind = effectiveKind(state,id);
  const info = districtInfo(state,id);
  const title = heading(station(id), `${district(id).bank === "west" ? "西岸" : "东岸"} · ${typeName[kind]}`);
  if (kind === "plot") {
    return title + `<p class="hint">${functionsByType.plot}</p><div class="zone-choices">` +
      ["home","center"].map(z => {
        const q = quoteZone(state,id,z);
        return `<div class="quote">${pair(z === "home" ? "新建住宅" : "开设商圈",money(q.cost))}<p class="hint">${z === "home" ? "新增居民与通勤起点。" : "增加商业岗位，吸引客流。"}${q.ok ? "" : q.reason}</p>${button("zone",`规划为${typeName[z]}`,"secondary",!q.ok,z)}</div>`;
      }).join("") + `</div><div class="actions">${button("overview","返回线路总览")}</div>`;
  }
  const q = quoteDevelopment(state,id);
  const routes = state.routes.filter(r => r.from === id || r.to === id);
  const benefits = {home:"扩大可入住人口和通勤需求",center:"增加商业就业岗位",raw:"提高原料月产量",factory:"提高每月加工能力",port:"扩大成品接收能力"};
  return title + `<p class="hint">${functionsByType[kind]}</p><div class="stat-grid">` +
    stat("片区等级",`Lv. ${state.levels[id]}`) + stat("上月客货到发",fmt(info.activity)) +
    (info.supplyLabel !== "供给" ? stat(info.supplyLabel,fmt(info.supply)) : "") +
    (info.demandLabel !== "需求" ? stat(info.demandLabel,fmt(info.demand)) : "") + `</div>` + itinerary(info) +
    `<div class="quote"><p class="hint">${benefits[kind]}。</p>` +
    (q.ok ? pair("扩建投资",money(q.cost)) : `<p class="hint">${q.reason}</p>`) +
    button("upgrade","扩建片区","secondary",!q.ok) + `</div>` +
    `<div class="actions">${button("from","从这里建线","primary")}${button("overview","总览")}</div>` +
    (routes.length ? `<h3>停靠线路</h3>${routeList(routes)}` : "");
}
function serviceControl(route) {
  if (route.mode === "bus") return "";
  const active = routeService(route);
  const labels = {mixed:"客货混跑", passenger:"客运专线", freight:"货运专线"};
  const options = Object.entries(labels).map(([id,label]) =>
    `<option value="${id}" ${id === active ? "selected" : ""}>${label}</option>`
  ).join("");
  return `<label class="field">服务方式<select id="service-picker">${options}</select></label>`;
}
function routePanel(r) {
  const buy = quoteFleet(state,r.id,1), sell = quoteFleet(state,r.id,-1);
  return heading(`${station(r.from)} — ${station(r.to)}`,`${modes[r.mode].name} · 线路调度`) +
    `<div class="stat-grid">${stat("车船编组",r.fleet)}${stat("运力位 / 月",r.capacity)}</div>` +
    `<div class="quote">${pair("上月占用运力位", `${fmt(r.load)} / ${fmt(r.lastCapacity || r.capacity)}`)}${pair("上月承运",`${fmt(r.passengers)} 人 · ${fmt(r.freight)} 批`)}${pair("本月运营费",money(r.upkeep))}${pair("运力增购价",money(modes[r.mode].vehicleCost))}</div>` +
    serviceControl(r) +
    `<p class="hint">每位旅客占 1 位，每单位货物占 2 位。换乘会占用每一段线路的运力。</p>` +
    `<div class="actions">${button("fleet","＋ 增购","primary",!buy.ok,"1")}${button("fleet","− 缩编","secondary",!sell.ok,"-1")}</div>` +
    (!buy.ok ? `<p class="hint">${buy.reason}</p>` : "") +
    `<div class="actions">${button("overview","返回总览")}${button("retire","撤线清算","danger")}</div>`;
}
function showContracts() {
  const next = state.contracts.find(c => !c.done);
  const done = state.contracts.filter(c => c.done);
  $("contracts").innerHTML = (next ? `<div class="contract"><strong>${next.title}</strong><p>${next.description}</p><progress value="${next.progress}" max="${next.target}"></progress>
    <small>${fmt(next.progress)} / ${fmt(next.target)} · 拨款 ${money(next.reward)}</small></div>` : `<strong>所有委托已完成</strong>`) +
    (done.length ? `<details><summary>已交付 ${done.length} 项</summary>${done.map(c => `<p>✓ ${c.title}　+${money(c.reward)}</p>`).join("")}</details>` : "") +
    (state.evaluation ? button("score","查看任期评定") : "") +
    (selectedPolicy() ? `<div class="quote"><strong>${selectedPolicy().title}</strong><p class="hint">${selectedPolicy().detail}　执行至第 ${selectedPolicy().until} 月。</p></div>` : "") +
    (pendingDecision(state) ? button("decision","审议本月方案","secondary") : "");
}
function showReport() {
  const l = state.last;
  const month = state.month - 1;
  const f = forecast(state.month);
  const history = state.history.slice(-12).map(m => m.passengers + m.freight);
  const max = Math.max(1,...history);
  const bars = history.map((value,i) => `<i style="--height:${Math.max(3,100*value/max)}%" title="第 ${state.month-history.length+i} 月：到达 ${value}"></i>`).join("");
  $("report").innerHTML = `<div class="report-grid">${stat("到达旅客",`${fmt(l.passengers)} 人`)}${stat("到港成品",`${fmt(l.goods)} 批`)}${stat("工厂库存",`${fmt(state.stock)} 批`)}${stat("运营净收益",`${signed(l.net)} 万`)}</div>` +
    (month ? `<p class="report-note">第 ${month} 月 · 收入 ${money(l.revenue)}　运营费 ${money(l.upkeep)}${l.reward ? `　委托拨款 +${money(l.reward)}` : ""}${l.grant ? `　重启补贴 +${money(l.grant)}` : ""}</p>` : `<p class="report-note">首次结算后可查看客货运量和收支。</p>`) +
    (history.length > 1 ? `<div class="report-trend"><small>近期客货到达量</small><div class="bars" aria-label="近月客货到达量">${bars}</div></div>` : "") +
    `<p class="report-note"><strong>本月预报 · ${f.title}</strong>　${f.description}</p>`;
}
function currentRoute() {
  return state.routes.find(r => String(r.id) === String(view.selectedRoute));
}
function render() {
  $("cash").textContent = fmt(state.cash);
  $("population").textContent = fmt(state.population);
  $("month").textContent = `${String(state.month).padStart(2,"0")} / ${state.evaluation ? "∞" : "24"}`;
  $("tool-build").setAttribute("aria-pressed",String(view.tool === "build"));
  $("tool-inspect").setAttribute("aria-pressed",String(view.tool === "inspect"));
  $("layer").setAttribute("aria-pressed",String(view.layer === "flow"));
  const route = currentRoute();
  const panel = $("panel");
  if (view.tool === "build") panel.innerHTML = buildPanel();
  else if (route) panel.innerHTML = routePanel(route);
  else if (view.selected) panel.innerHTML = districtPanel(view.selected);
  else panel.innerHTML = overviewPanel();
  showContracts();
  showReport();
  map.render(state,view);
}
function overview() {
  view = {...blankView(), layer:view.layer};
  render();
}
function beginBuild(from = null) {
  view = {...blankView(), tool:"build", draftFrom:from, layer:view.layer};
  render();
}
function selectDistrict(id) {
  if (!district(id)) return;
  if (view.tool === "build" && effectiveKind(state,id) === "plot") {
    notify("这里还未开发，可以在查看模式中规划用地。");
    return;
  }
  if (view.tool !== "build") {
    view.selected = id;
    view.selectedRoute = null;
  } else if (!view.draftFrom || view.draftTo) {
    view.draftFrom = id;
    view.draftTo = null;
    notify(`${station(id)}出发，请点选终点。`);
  } else {
    view.draftTo = id;
    const q = quoteRoute(state,view.draftFrom,id,view.mode);
    notify(q.ok ? `线路报价 ${money(q.cost)}，请在规划面板确认。` : q.reason);
  }
  render();
}
function selectRoute(id) {
  if (view.tool === "build") return;
  const route = state.routes.find(r => String(r.id) === String(id));
  if (!route) return;
  view.selected = null;
  view.selectedRoute = route.id;
  render();
}
function applyPlan(fn, onSuccess) {
  const before = structuredClone(state);
  const result = fn();
  if (result.ok) {
    undo = before;
    onSuccess?.();
    persist();
  }
  notify(result.message);
  render();
}
function nextMonth(checkDraft = true) {
  if ($("dialog").open) return;
  if (checkDraft && view.tool === "build" && (view.draftFrom || view.draftTo)) {
    showDialog("当前线路尚未开通", "<p>本月会按已经开通的线路运营。可以返回确认方案，或舍弃这条草案后结算。</p>",button("close","返回线路规划","primary")+button("discard-settle","放弃草案并结算"));
    return;
  }
  if (pendingDecision(state)) { showDecision(); return; }
  const old = state.month;
  const completed = state.contracts.filter(c => c.done).length;
  const result = advanceMonth(state);
  if (!result.ok) { notify(result.message); return; }
  undo = null;
  persist();
  render();
  const earned = state.contracts.filter(c => c.done)[completed];
  if (old === 24 && state.evaluation) showScore();
  else notify(`第 ${old} 月结束 · ${state.last.passengers} 人到达 · 成品到港 ${state.last.goods} 批${earned ? ` · 完成「${earned.title}」` : ""}`);
}
function showDialog(title,html,actions) {
  const dialog = $("dialog");
  dialog.innerHTML = `<h2>${title}</h2>${html}<div class="dialog-actions">${actions}</div>`;
  dialog.setAttribute("aria-label",title);
  if (!dialog.open) dialog.showModal();
  map.render(state,{...view,paused:true});
}
function showHelp() {
  showDialog("调度员手册",`<p>你有 24 个月经营鹤湾的交通。每次「结算本月」才会推进时间，规划期间可以慢慢考虑。</p>
  <h3>第一条新线</h3><p>切换到「建线」，选择公交，依次点选南堤新村和钟楼街，查看投资和月费后确认开通。结算后点线路，就能看到实际使用了多少运力。</p>
  <h3>客流与产业链</h3><p>居民从住宅通勤到工作地点。青石采场的原料要先送达东湾机造厂，下个月才能把制成品送到白帆港。两端可以通过多条线路换乘。公交只载客。铁路和渡轮可混跑，也可在调度面板改为客运或货运专线，让某一类客货独享运力。</p>
  <h3>经营与扩城</h3><p>铁路架桥需要额外投资。线路满载时可增购车船，闲置线路也有运营费。在查看模式点选片区可扩建，点选空地可决定兴建住宅还是商圈。</p>
  <p>经营进度自动保存在本机浏览器。第 24 月结算后可继续经营。快捷键 B 建线、空格结算、F 全屏、Esc 返回。</p>`,button("close","回到调度台","primary"));
}
function showScore() {
  const e = state.evaluation;
  if (!e) return;
  const names = {contracts:"城市委托",commuters:"通勤服务",exports:"港口交付",city:"城区发展",finances:"财务表现",rescues:"重启补贴扣分"};
  const breakdown = Object.entries(e.points).map(([key,n]) => pair(names[key],`${n} 分`)).join("");
  showDialog("两年任期评定",`<p><b>${e.grade} · ${e.title}</b></p><h3>${e.score} / 100 分</h3><div class="quote">${breakdown}</div><p>客运、出口和盈利按任期最后三个月的平均表现计分。任期成绩已保存，可继续发展鹤湾。</p>`,button("close","继续经营","primary")+button("restart-prompt","新开一局"));
}
function restartPrompt() {
  showDialog("重新接管鹤湾？","<p>新局会替换此浏览器里的当前存档，从第 1 月和起步公交重新开始。</p>",button("close","保留当前进度","primary")+button("restart","开始新局","danger"));
}
function dispatch(action,value) {
  const r = currentRoute();
  switch(action) {
    case "overview": overview(); break;
    case "build": beginBuild(); break;
    case "from": beginBuild(view.selected); break;
    case "mode": view.mode = value; render(); break;
    case "construct":
      applyPlan(() => buildRoute(state,view.draftFrom,view.draftTo,view.mode), () => {
        const latest = state.routes.at(-1);
        view = {...blankView(),selectedRoute:latest.id,layer:view.layer};
      }); break;
    case "route": selectRoute(value); break;
    case "zone": applyPlan(() => zoneDistrict(state,view.selected,value)); break;
    case "upgrade": applyPlan(() => develop(state,view.selected)); break;
    case "fleet": if (r) applyPlan(() => changeFleet(state,r.id,Number(value))); break;
    case "retire":
      if (r) showDialog("撤销运营线路？",`<p>${station(r.from)} — ${station(r.to)} 将停止运营，可回收 ${money(routeSalvage(r))}。经由本线换乘的客货也将重新寻找路径。</p>`,button("close","继续运营","primary")+button("remove","确认撤线","danger"));
      break;
    case "remove":
      $("dialog").close();
      if (r) applyPlan(() => removeRoute(state,r.id), () => {view.selectedRoute=null;});
      break;
    case "undo":
      if (undo) {state = undo; undo = null; persist(); overview(); notify("已撤销上一次规划操作。");}
      break;
    case "discard-settle": $("dialog").close(); overview(); nextMonth(false); break;
    case "decision": showDecision(); break;
    case "policy": {
      const outcome = resolveDecision(state,value);
      if (outcome.ok) { undo = null; $("dialog").close(); persist(); render(); }
      notify(outcome.message);
      break;
    }
    case "score": showScore(); break;
    case "restart-prompt": restartPrompt(); break;
    case "restart":
      state = newGame(); undo=null;
      $("dialog").close(); persist(); overview(); notify("新的运营任期开始。"); break;
    case "close": $("dialog").close(); break;
  }
}
document.addEventListener("click",event => {
  const b = event.target.closest?.("button[data-action]");
  if (b && !b.disabled) dispatch(b.dataset.action,b.dataset.value);
});
$("panel").addEventListener("change",event => {
  const el = event.target;
  if (el.id === "district-picker") { if (el.value) selectDistrict(el.value); return; }
  if (el.id === "service-picker") {
    const route = currentRoute();
    if (route) applyPlan(() => setService(state,route.id,el.value));
    $("service-picker")?.focus({preventScroll:true});
    return;
  }
  if (el.id === "from-picker") view.draftFrom = el.value || null;
  if (el.id === "to-picker") view.draftTo = el.value || null;
  render();
  $(el.id)?.focus({preventScroll:true});
});
$("tool-build").onclick = () => beginBuild();
$("tool-inspect").onclick = overview;
$("layer").onclick = () => {
  view.layer = view.layer === "city" ? "flow" : "city";
  render();
  notify(view.layer === "flow" ? "流量图已开启，查看上月各线运力使用情况。" : "已回到城市地图。");
};
$("help").onclick = showHelp;
$("new-game").onclick = restartPrompt;
$("next-month").onclick = () => nextMonth();
$("dialog").addEventListener("close", () => map.render(state,view));
document.addEventListener("keydown",event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || $("dialog").open || event.target.closest("input, select, textarea, [contenteditable=true]")) return;
  if (event.code === "KeyB") beginBuild();
  if (event.code === "Escape") overview();
  if (event.code === "Space" && !event.target.closest("button, a, summary")) {event.preventDefault();nextMonth();}
  if (event.code === "KeyF") {
    if (document.fullscreenElement) document.exitFullscreen()?.catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => notify("当前浏览器未启用全屏。"));
  }
});
window.render_game_to_text = () => JSON.stringify({
  coordinates:"Map x 0–1000 east, y 0–640 south", ...view, month:state.month, cash:state.cash, population:state.population,
  policies:state.policies, decision:pendingDecision(state)?.title || null,
  districts:districts.map(d => ({id:d.id,name:d.name,x:d.x,y:d.y,kind:effectiveKind(state,d.id),level:state.levels[d.id]})),
  routes:state.routes, stock:state.stock, last:state.last, contracts:state.contracts,evaluation:state.evaluation
});
window.advanceTime = ms => { map.advanceTime?.(ms); };
render();
if (saveWarning) notify(saveWarning);
