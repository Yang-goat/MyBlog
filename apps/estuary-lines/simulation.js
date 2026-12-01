// Money is measured in 万元. One rider takes one seat and one cargo lot takes two.
export const districts = [
  { id: 'willow', name: '柳岸里', x: 215, y: 250, bank: 'west', kind: 'home', homes: 720, description: '西岸的老住区，早高峰集中前往钟楼街。' },
  { id: 'clock', name: '钟楼街', x: 365, y: 370, bank: 'west', kind: 'center', jobs: 38, description: '钟楼下的商街，也是西岸最大的通勤目的地。' },
  { id: 'quarry', name: '青石采场', x: 190, y: 103, bank: 'west', kind: 'raw', description: '出产工业原料。用铁路或渡轮将原料运往东湾机造厂。' },
  { id: 'levee', name: '南堤新村', x: 172, y: 502, bank: 'west', kind: 'home', homes: 560, description: '堤岸新村正等待第一条通往就业区的线路。' },
  { id: 'works', name: '东湾机造厂', x: 686, y: 190, bank: 'east', kind: 'factory', jobs: 20, description: '需要工人和原料。当月到厂的原料加工为下月可运的成品。' },
  { id: 'harbor', name: '白帆港', x: 735, y: 483, bank: 'east', kind: 'port', jobs: 13, description: '收购机造厂的成品，港口扩建能提高每月装船量。' },
  { id: 'pine', name: '松岭里', x: 840, y: 92, bank: 'east', kind: 'home', homes: 510, description: '山脚住区，居民前往机造厂、渔市及对岸上班。' },
  { id: 'market', name: '渔市街', x: 870, y: 325, bank: 'east', kind: 'center', jobs: 30, description: '鱼货集市与沿街商铺吸引两岸的通勤客流。' },
  { id: 'reed', name: '芦汀围', x: 370, y: 535, bank: 'west', kind: 'plot', description: '南堤与钟楼之间的河滩，可规划为住宅或商业。' },
  { id: 'fields', name: '旧盐田', x: 660, y: 349, bank: 'east', kind: 'plot', description: '工厂与码头之间的平地，可规划为住宅或商业。' },
];

export const modes = {
  bus: { name: '公交', color: '#c05b32', capacity: 23, vehicleCost: 19, baseCost: 19, perKm: 2.3, baseUpkeep: 2, perKmUpkeep: 0.47, speed: 1, detail: '同岸运客，造价低；每名乘客占 1 个运力位。' },
  rail: { name: '铁路', color: '#3a7866', capacity: 58, vehicleCost: 46, baseCost: 52, perKm: 5.4, baseUpkeep: 5, perKmUpkeep: 0.61, speed: 1.55, detail: '客货共线，运量大；跨岸建桥另计 45 万。' },
  ferry: { name: '渡轮', color: '#397da0', capacity: 30, vehicleCost: 28, baseCost: 25, perKm: 2.55, baseUpkeep: 3, perKmUpkeep: 0.54, speed: 0.85, detail: '跨岸客货混运，省去桥费；每批货占 2 个运力位。' },
};

export const termMonths = 24;
const byId = new Map(districts.map(district => [district.id, district]));
const maxFleet = 5;
const maxLevel = 4;
const cargoSize = 2;

const contracts = [
  { id: 'commute', title: '晨间通勤', description: '单月送达 32 名通勤乘客', target: 32, reward: 55 },
  { id: 'export', title: '白帆出海', description: '接通采场、机造厂和港口，单月交付 8 批成品', target: 8, reward: 85 },
  { id: 'growth', title: '湾区扩容', description: '在单月运送 50 名乘客、交付 10 批成品的同时，开发或升级 2 次片区', target: 3, reward: 115 },
  { id: 'newtown', title: '滨岸新城', description: '让任意一个新规划的住宅或商业区单月到发 12 名乘客', target: 12, reward: 95 },
  { id: 'peak', title: '繁忙港湾', description: '第二年起，单月运送 75 名乘客、交付 18 批成品并获得 70 万运营利润', target: 3, reward: 135 },
];

const seasons = [
  { title: '春日开工', description: '工地开工，采场原料增产 25%。', commuters: 1, raw: 1.25, exports: 1 },
  { title: '滨海市集', description: '市集开幕，全城通勤需求增加 20%。', commuters: 1.2, raw: 1, exports: 1 },
  { title: '秋季船期', description: '外贸船集中进港，成品需求和单价各提高 25%。', commuters: 1, raw: 1, exports: 1.25 },
  { title: '冬港慢行', description: '淡季通勤需求减少 10%，采场原料减产 15%。', commuters: 0.9, raw: 0.85, exports: 1 },
];

const decisions = [
  { month: 6, until: 10, id: 'summer', title: '暑运分流', description: '市政厅将从第 6 至 10 月试行一项暑运方案。',
    options: [
      { id: 'commute-pass', title: '通勤联票', detail: '全城通勤需求增加 30%，每人票价降低 15%。' },
      { id: 'industry-orders', title: '工贸揽货', detail: '采场供料、工厂加工上限各增加 5 批/月，原料运价降低 12%。' },
    ] },
  { month: 12, until: 16, id: 'frequency', title: '加密班次', description: '第 12 至 16 月可增开一组夜班，所选方式的所有线路一并调整。',
    options: [
      { id: 'bus-night', title: '夜间公交', detail: '公交运力增加 40%，公交运营费增加 25%。' },
      { id: 'trunk-night', title: '干线夜班', detail: '铁路和渡轮运力增加 30%，相应线路运营费增加 30%。' },
    ] },
  { month: 18, until: 24, id: 'tariffs', title: '年度定价', description: '港务委员会要求为第 18 至 24 月确定一套运价。',
    options: [
      { id: 'export-contract', title: '外贸长约', detail: '成品运价提高 35%，原料运价降低 25%。' },
      { id: 'peak-fares', title: '高峰票制', detail: '每人票价提高 25%，全城通勤需求降低 12%。' },
    ] },
];

export function pendingDecision(state) {
  return decisions.find(decision => decision.month === state.month && !state.policies?.some(policy => policy.decisionId === decision.id)) || null;
}

export function resolveDecision(state, optionId) {
  const decision = pendingDecision(state);
  const option = decision?.options.find(item => item.id === optionId);
  if (!option) return { ok: false, message: '请选择当前议案中的一个方案' };
  state.policies ??= [];
  state.policies.push({ ...option, decisionId: decision.id, since: state.month, until: decision.until });
  refreshTimetables(state);
  return { ok: true, message: option.title + '已采纳，执行至第 ' + decision.until + ' 月' };
}

function policyActive(state, optionId) {
  return state.policies?.some(policy => policy.id === optionId && policy.since <= state.month && state.month <= policy.until);
}

export function forecast(month) {
  const season = Math.floor(((month - 1) % 12) / 3);
  return seasons[season] || seasons[0];
}

function marketConditions(state) {
  const conditions = {
    ...forecast(state.month), rawBonus: 0, fare: { passengers: 1, raw: 1, goods: 1 },
  };
  if (policyActive(state, 'commute-pass')) {
    conditions.commuters *= 1.3;
    conditions.fare.passengers = 0.85;
  }
  if (policyActive(state, 'industry-orders')) {
    conditions.rawBonus = 5;
    conditions.fare.raw = 0.88;
  }
  if (policyActive(state, 'export-contract')) {
    conditions.fare.goods = 1.35;
    conditions.fare.raw = 0.75;
  }
  if (policyActive(state, 'peak-fares')) {
    conditions.commuters *= 0.88;
    conditions.fare.passengers = 1.25;
  }
  return conditions;
}

export function effectiveKind(state, id) {
  const district = byId.get(id);
  return district?.kind === 'plot' ? state.zones[id] || 'plot' : district?.kind;
}

function distanceBetween(from, to) {
  const a = byId.get(from);
  const b = byId.get(to);
  return Math.round(Math.hypot(a.x - b.x, a.y - b.y) / 3.5) / 10;
}

function residents(state, district) {
  if (effectiveKind(state, district.id) !== 'home') return 0;
  return (district.homes || 380) + 115 * (state.levels[district.id] - 1) + state.growth[district.id];
}

function population(state) {
  return districts.reduce((sum, district) => sum + residents(state, district), 0);
}

function transportSpecs(state, mode, distance, fleet) {
  const spec = modes[mode];
  // Longer round trips complete fewer service cycles per month.
  const perVehicle = Math.round(spec.capacity * Math.max(0.64, 1.13 - distance * 0.022));
  const night = policyActive(state, mode === 'bus' ? 'bus-night' : 'trunk-night');
  const baseUpkeep = Math.ceil((spec.baseUpkeep + distance * spec.perKmUpkeep) * (0.4 + 0.6 * fleet));
  return {
    capacity: Math.round(perVehicle * fleet * (night ? (mode === 'bus' ? 1.4 : 1.3) : 1)),
    upkeep: Math.ceil(baseUpkeep * (night ? (mode === 'bus' ? 1.25 : 1.3) : 1)),
  };
}

function refreshTimetables(state) {
  for (const route of state.routes) {
    Object.assign(route, transportSpecs(state, route.mode, route.distance, route.fleet));
  }
}

export function quoteRoute(state, from, to, mode) {
  const spec = modes[mode];
  let reason = '';
  if (!byId.has(from) || !byId.has(to)) reason = '请选择两个片区';
  else if (from === to) reason = '起点和终点需要不同';
  else if (!spec) reason = '请选择交通方式';
  else if ([from, to].some(id => effectiveKind(state, id) === 'plot')) reason = '先为这片空地选定用地';
  if (reason) return { ok: false, reason, cost: 0, upkeep: 0, capacity: 0, distance: 0 };
  const crossing = byId.get(from).bank !== byId.get(to).bank;
  const distance = distanceBetween(from, to);
  const bridge = mode === 'rail' && crossing ? 45 : 0;
  const cost = Math.round(spec.baseCost + spec.perKm * distance) + bridge;
  if (mode === 'bus' && crossing) reason = '公交只在同岸运行，跨岸可选渡轮或铁路';
  else if (mode === 'ferry' && !crossing) reason = '渡轮需要连接两岸不同片区';
  else if (state.routes.some(route => route.mode === mode && (
    (route.from === from && route.to === to) || (route.from === to && route.to === from)
  ))) reason = '两地之间已有同类型线路，可为它增购车辆';
  else if (state.cash < cost) reason = '建设资金不足';
  return { ok: !reason, reason, cost, distance, bridge, ...transportSpecs(state, mode, distance, 1) };
}

function newRoute(state, from, to, mode, quote) {
  return {
    id: 'r' + state.nextRouteId++, from, to, mode, fleet: 1,
    service: mode === 'bus' ? 'passenger' : 'mixed',
    buildCost: quote.cost, distance: quote.distance, upkeep: quote.upkeep,
    load: 0, capacity: quote.capacity, lastCapacity: quote.capacity, passengers: 0, freight: 0,
  };
}

export function buildRoute(state, from, to, mode) {
  const quote = quoteRoute(state, from, to, mode);
  if (!quote.ok) return { ok: false, message: quote.reason };
  const route = newRoute(state, from, to, mode, quote);
  state.routes.push(route);
  state.cash -= quote.cost;
  return { ok: true, message: modes[mode].name + '已开通，月末开始结算客货量', routeId: route.id };
}

export function quoteFleet(state, routeId, delta) {
  const route = state.routes.find(line => line.id === routeId);
  if (!route || ![-1, 1].includes(delta)) return { ok: false, reason: '请选择线路和调度数量', cost: 0 };
  const fleet = route.fleet + delta;
  const vehicleCost = modes[route.mode].vehicleCost;
  const cost = delta > 0 ? vehicleCost : -Math.floor(vehicleCost / 2);
  let reason = '';
  if (fleet < 1) reason = '至少保留一辆，停运请撤销线路';
  else if (fleet > maxFleet) reason = '本线最多可配置 5 辆车船';
  else if (delta > 0 && cost > state.cash) reason = '增购资金不足';
  return { ok: !reason, reason, cost, fleet, ...transportSpecs(state, route.mode, route.distance, fleet) };
}

export function changeFleet(state, routeId, delta) {
  const quote = quoteFleet(state, routeId, delta);
  if (!quote.ok) return { ok: false, message: quote.reason };
  const route = state.routes.find(line => line.id === routeId);
  Object.assign(route, { fleet: quote.fleet, capacity: quote.capacity, upkeep: quote.upkeep });
  state.cash -= quote.cost;
  return { ok: true, message: delta > 0 ? '增购完成，下月将使用新的运力' : '缩编完成，已回收部分购置款' };
}

export function routeService(route) {
  if (route.mode === 'bus') return 'passenger';
  return route.service === 'freight' || route.service === 'passenger' ? route.service : 'mixed';
}

// The first local preview used the same save version and did not persist a service class.
export function restoreRouteServices(state) {
  for (const route of state.routes) route.service = routeService(route);
  return state;
}

export function setService(state, routeId, service) {
  const route = state.routes.find(line => line.id === routeId);
  if (!route) return { ok: false, message: '未找到这条线路' };
  if (!['mixed', 'passenger', 'freight'].includes(service)) return { ok: false, message: '请选择有效的服务方式' };
  if (route.mode === 'bus' && service !== 'passenger') return { ok: false, message: '公交线路只能载客' };
  route.service = service;
  const label = { mixed: '客货混跑', passenger: '客运专线', freight: '货运专线' }[service];
  return { ok: true, message: '已设为' + label + '，下次结算时生效' };
}

export function routeSalvage(route) {
  return Math.floor(route.buildCost * 0.35) + (route.fleet - 1) * Math.floor(modes[route.mode].vehicleCost / 2);
}

export function removeRoute(state, routeId) {
  const index = state.routes.findIndex(route => route.id === routeId);
  if (index < 0) return { ok: false, message: '未找到这条线路' };
  const [route] = state.routes.splice(index, 1);
  const refund = routeSalvage(route);
  state.cash += refund;
  return { ok: true, message: '线路已撤销，清算回收 ' + refund + ' 万' };
}

export function quoteZone(state, id, kind) {
  const cost = kind === 'home' ? 54 : 64;
  let reason = '';
  if (effectiveKind(state, id) !== 'plot') reason = '只有待开发地块可以划分用地';
  else if (!['home', 'center'].includes(kind)) reason = '请选择住宅或商业用地';
  else if (state.cash < cost) reason = '开发资金不足';
  return { ok: !reason, reason, cost };
}

export function zoneDistrict(state, id, kind) {
  const quote = quoteZone(state, id, kind);
  if (!quote.ok) return { ok: false, message: quote.reason };
  state.zones[id] = kind;
  state.cash -= quote.cost;
  state.developments++;
  state.population = population(state);
  return { ok: true, message: byId.get(id).name + (kind === 'home' ? '已划为住宅，居民开始通勤' : '已划为商区，新的就业岗位开放') };
}

export function quoteDevelopment(state, id) {
  const kind = effectiveKind(state, id);
  const level = state.levels[id] || 1;
  const cost = (kind === 'factory' || kind === 'port' ? 65 : 45) + (level - 1) * 26;
  let reason = '';
  if (!kind || kind === 'plot') reason = '先选定片区用地';
  else if (level >= maxLevel) reason = '片区已达最高等级';
  else if (!state.routes.some(route => route.from === id || route.to === id)) reason = '先将片区接入运输网络';
  else if (state.cash < cost) reason = '升级资金不足';
  return { ok: !reason, reason, cost };
}

export function develop(state, id) {
  const quote = quoteDevelopment(state, id);
  if (!quote.ok) return { ok: false, message: quote.reason };
  state.cash -= quote.cost;
  state.levels[id]++;
  state.developments++;
  state.population = population(state);
  return { ok: true, message: byId.get(id).name + '已提升至 ' + state.levels[id] + ' 级' };
}

function districtMetrics(state, district, season) {
  const { id } = district;
  const kind = effectiveKind(state, id);
  const level = state.levels[id];
  const people = residents(state, district);
  const occupancy = state.growth[id];
  const common = {
    kind, level, residents: people, description: district.description,
    supply: 0, demand: 0, supplyLabel: '供给', demandLabel: '需求',
    activity: state.last.byDistrict[id]?.activity || 0,
  };
  switch (kind) {
    case 'home':
      return { ...common, supply: Math.round(people / 23 * season.commuters), supplyLabel: '通勤出发 / 人', description: '居民前往商街、工厂和港口工作。成功通勤会吸引更多居民入住。' };
    case 'center':
      return { ...common, demand: Math.round((district.jobs || 24) * (1 + (level - 1) * 0.50) + occupancy / 24), demandLabel: '岗位吸引力', description: '多个住宅区的居民会在这里就业，升级商区能吸引更多通勤。' };
    case 'raw':
      return { ...common, supply: Math.round((14 + 7 * (level - 1) + occupancy / 20) * season.raw) + season.rawBonus, supplyLabel: '可供原料 / 批' };
    case 'factory':
      return { ...common, supply: state.stock, supplyLabel: '成品库存 / 批', demand: 14 + 7 * (level - 1) + season.rawBonus, demandLabel: '加工上限 / 批' };
    case 'port':
      return { ...common, demand: Math.round((13 + 7 * (level - 1) + occupancy / 32) * season.exports), demandLabel: '收购成品 / 批' };
    default:
      return common;
  }
}

export function districtInfo(state, id) {
  const district = byId.get(id);
  if (!district) return null;
  const season = marketConditions(state);
  const metrics = districtMetrics(state, district, season);
  const journeys = ordersForMonth(state, season).filter(order => order.from === id || order.to === id);
  metrics.destinations = journeys.map(order => {
    const outbound = order.from === id;
    const other = outbound ? order.to : order.from;
    const served = state.last.journeys?.find(previous => previous.from === order.from && previous.to === order.to && previous.type === order.type)?.sent || 0;
    return { id: other, name: byId.get(other).name, demand: order.requested, served, type: order.type, outbound };
  }).sort((a, b) => b.demand - a.demand);
  return metrics;
}

// Allocate trips to fixed destinations before checking the network. A missing
// connection loses those trips; connecting two arbitrary points cannot invent riders.
function commuterOrders(state, season) {
  const workplaces = districts.filter(d => ['center', 'factory', 'port'].includes(effectiveKind(state, d.id)));
  const orders = [];
  for (const home of districts.filter(d => effectiveKind(state, d.id) === 'home')) {
    const total = districtMetrics(state, home, season).supply;
    const destinations = workplaces.map(workplace => {
      const jobs = (workplace.jobs || 24) * (1 + (state.levels[workplace.id] - 1) * 0.50) + state.growth[workplace.id] / 24;
      const nearby = 3.5 + distanceBetween(home.id, workplace.id);
      return { id: workplace.id, weight: jobs / nearby * (home.bank === workplace.bank ? 1.7 : 1) };
    });
    const sum = destinations.reduce((value, d) => value + d.weight, 0);
    for (const destination of destinations) {
      const expected = total * destination.weight / sum;
      destination.units = Math.floor(expected);
      destination.remainder = expected - destination.units;
    }
    destinations.sort((a, b) => b.remainder - a.remainder);
    const extra = total - destinations.reduce((value, d) => value + d.units, 0);
    destinations.forEach((d, index) => {
      const requested = d.units + Number(index < extra);
      if (requested) orders.push({ from: home.id, to: d.id, type: 'passengers', requested, sent: 0 });
    });
  }
  return orders;
}

function ordersForMonth(state, season) {
  const orders = commuterOrders(state, season);
  const factory = districtMetrics(state, byId.get('works'), season);
  const source = districtMetrics(state, byId.get('quarry'), season);
  const port = districtMetrics(state, byId.get('harbor'), season);
  // A finite warehouse prevents repeatedly selling inbound freight without ever exporting it.
  const freeStorage = Math.max(0, 2 * factory.demand - state.stock);
  orders.push({ from: 'quarry', to: 'works', type: 'raw', requested: Math.min(source.supply, factory.demand, freeStorage), sent: 0 });
  orders.push({ from: 'works', to: 'harbor', type: 'goods', requested: Math.min(state.stock, port.demand), sent: 0 });
  return orders;
}

function pathFor(routes, order) {
  const passenger = order.type === 'passengers';
  const size = passenger ? 1 : cargoSize;
  const pending = new Map([[order.from, 0]]);
  const visited = new Set();
  const parent = new Map();
  while (pending.size) {
    let here;
    let best = Infinity;
    for (const [node, time] of pending) {
      if (time < best) { best = time; here = node; }
    }
    if (here === order.to) {
      const path = [];
      while (parent.has(here)) {
        const leg = parent.get(here);
        path.push(leg.route);
        here = leg.previous;
      }
      return path;
    }
    pending.delete(here);
    visited.add(here);
    for (const route of routes) {
      const service = routeService(route);
      if ((passenger && service === 'freight') || (!passenger && service === 'passenger')) continue;
      if (route.capacity - route.load < size) continue;
      let next;
      if (route.from === here) next = route.to;
      else if (route.to === here) next = route.from;
      else continue;
      if (visited.has(next)) continue;
      // Travel time and headway influence the path; relieved congestion can move demand to a parallel line.
      const time = best + route.distance / modes[route.mode].speed + 2 / route.fleet + 3 * route.load / route.capacity;
      if (time >= (pending.get(next) ?? Infinity)) continue;
      pending.set(next, time);
      parent.set(next, { previous: here, route });
    }
  }
  return [];
}

function assignTraffic(routes, orders, month) {
  // Rotate the starting order so passenger districts and factories take turns on a shared bottleneck.
  const rotation = month % orders.length;
  const queue = [...orders.slice(rotation), ...orders.slice(0, rotation)];
  let moved;
  do {
    moved = false;
    for (const order of queue) {
      if (order.sent >= order.requested) continue;
      const path = pathFor(routes, order);
      if (!path.length) continue;
      const passenger = order.type === 'passengers';
      for (const leg of path) {
        leg.load += passenger ? 1 : cargoSize;
        leg[passenger ? 'passengers' : 'freight']++;
      }
      order.sent++;
      moved = true;
    }
  } while (moved);
}

function blankReport(month = 0) {
  return {
    month, passengers: 0, raw: 0, goods: 0, freight: 0,
    net: 0, revenue: 0, upkeep: 0, reward: 0, grant: 0, served: 0,
    demand: 0, passengerDemand: 0, freightDemand: 0, event: '', journeys: [],
    byDistrict: Object.fromEntries(districts.map(({ id }) => [id, { passengers: 0, raw: 0, goods: 0, activity: 0 }])),
  };
}

function monthlyReport(state, orders, season) {
  const report = blankReport(state.month);
  report.event = season.title;
  report.journeys = orders;
  for (const order of orders) {
    const { from, to, type, requested, sent } = order;
    report[type] += sent;
    report.demand += requested;
    report[type === 'passengers' ? 'passengerDemand' : 'freightDemand'] += requested;
    for (const district of [from, to]) {
      report.byDistrict[district][type] += sent;
      report.byDistrict[district].activity += sent;
    }
    // Direct distance sets the fare, not the number of transfers the operator built.
    const km = distanceBetween(from, to);
    const fare = type === 'passengers' ? 0.46 + km * 0.048
      : type === 'raw' ? 0.62 + km * 0.088 : (1.65 + km * 0.12) * season.exports;
    report.revenue += sent * fare * season.fare[type];
  }
  report.revenue = Math.round(report.revenue);
  report.freight = report.raw + report.goods;
  report.served = report.passengers + report.freight;
  report.upkeep = state.routes.reduce((sum, route) => sum + route.upkeep, 0);
  report.net = report.revenue - report.upkeep;
  return report;
}

function settleContract(state, report) {
  const contract = state.contracts.find(item => !item.done);
  if (!contract) return;
  const milestones = {
    commute: report.passengers,
    export: report.goods,
    growth: Number(report.passengers >= 50) + Number(report.goods >= 10) + Number(state.developments >= 2),
    newtown: Math.max(0, ...Object.keys(state.zones).map(id => report.byDistrict[id].passengers)),
    peak: state.month < 13 ? 0 : Number(report.passengers >= 75) + Number(report.goods >= 18) + Number(report.net >= 70),
  };
  const progress = milestones[contract.id];
  contract.progress = Math.min(progress, contract.target);
  if (contract.progress >= contract.target) {
    contract.done = true;
    contract.completedMonth = state.month;
    report.reward = contract.reward;
  }
}

function evaluation(state) {
  const recent = state.history.slice(-3);
  const mean = field => recent.reduce((sum, item) => sum + item[field], 0) / recent.length;
  const points = {
    contracts: state.contracts.filter(item => item.done).length * 6,
    commuters: Math.round(20 * Math.min(1, mean('passengers') / 74)),
    exports: Math.round(20 * Math.min(1, mean('goods') / 15)),
    city: Math.round(15 * Math.min(1, (state.population - 1790) / 510)),
    finances: Math.round(15 * Math.min(1, Math.max(0, mean('net')) / 55)),
    rescues: -5 * state.rescues,
  };
  const score = Math.max(0, Object.values(points).reduce((sum, value) => sum + value, 0));
  const [grade, title] = score >= 88 ? ['S', '两岸同城'] : score >= 70 ? ['A', '港湾骨干']
    : score >= 45 ? ['B', '区域联营'] : ['C', '初创线路'];
  return { month: termMonths, score, grade, title, points };
}

export function newGame() {
  const state = {
    version: 1, month: 1, cash: 260, stock: 0, population: 0, routes: [],
    nextRouteId: 1, developments: 0, rescues: 0, zones: {}, last: blankReport(),
    levels: Object.fromEntries(districts.map(({ id }) => [id, 1])),
    growth: Object.fromEntries(districts.map(({ id }) => [id, 0])),
    contracts: contracts.map(contract => ({ ...contract, progress: 0, done: false })),
    history: [], policies: [], evaluation: null,
  };
  state.population = population(state);
  const quote = quoteRoute(state, 'willow', 'clock', 'bus');
  state.routes.push(newRoute(state, 'willow', 'clock', 'bus', quote));
  return state;
}

export function advanceMonth(state) {
  const decision = pendingDecision(state);
  if (decision) return { ok: false, message: '请先审议《' + decision.title + '》' };
  const season = marketConditions(state);
  const orders = ordersForMonth(state, season);
  for (const route of state.routes) {
    route.load = 0;
    route.passengers = 0;
    route.freight = 0;
    route.lastCapacity = route.capacity;
  }
  assignTraffic(state.routes, orders, state.month);
  const report = monthlyReport(state, orders, season);
  state.stock += report.raw - report.goods;
  for (const district of districts) {
    const id = district.id;
    const increment = Math.min(16, Math.floor(report.byDistrict[id].activity * 0.48));
    state.growth[id] = Math.min(state.growth[id] + increment, 128 * state.levels[id]);
  }
  state.population = population(state);
  settleContract(state, report);
  state.cash += report.net + report.reward;
  if (!state.routes.length && state.cash < 70) {
    report.grant = 70 - state.cash;
    state.cash = 70;
    state.rescues++;
  }
  state.last = report;
  state.history.push({
    month: state.month, passengers: report.passengers, goods: report.goods, freight: report.freight,
    net: report.net, cash: state.cash, population: state.population,
  });
  // A rolling history also bounds the size of an endless-mode save.
  if (state.history.length > 36) state.history.shift();
  if (state.month === termMonths) state.evaluation = evaluation(state);
  state.month++;
  refreshTimetables(state);
  return { ok: true, message: report.month + ' 月已结算' + (report.reward ? '，获得委托奖金 ' + report.reward + ' 万' : '') };
}
