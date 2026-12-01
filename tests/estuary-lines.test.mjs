import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceMonth, buildRoute, changeFleet, develop, districtInfo, districts,
  effectiveKind, forecast, newGame, quoteDevelopment, quoteFleet, quoteRoute,
  quoteZone, removeRoute, routeSalvage, termMonths, zoneDistrict, pendingDecision, resolveDecision,
  restoreRouteServices, routeService, setService,
} from '../apps/estuary-lines/simulation.js';

function accept(result) {
  assert.equal(result.ok, true, result.message);
  return result;
}

function rejectWithoutChanges(state, action) {
  const before = structuredClone(state);
  assert.equal(action().ok, false);
  assert.deepEqual(state, before);
}

function operate(state, choice) {
  const decision = pendingDecision(state);
  if (decision) accept(resolveDecision(state, choice || decision.options[0].id));
  accept(advanceMonth(state));
}

test('opening concession includes a paid bus; shape, duplicate and affordability checks are reversible', () => {
  const s = newGame();
  assert.equal(s.routes.length, 1);
  assert.equal(s.cash, 260);
  assert.equal(s.population, 1790);
  assert.equal(districts.length, 10);
  const invalid = [
    ['clock', 'willow', 'bus'], ['willow', 'works', 'bus'],
    ['willow', 'clock', 'ferry'], ['clock', 'clock', 'rail'],
    ['clock', 'unknown', 'rail'], ['willow', 'reed', 'bus'],
  ];
  for (const args of invalid) rejectWithoutChanges(s, () => buildRoute(s, ...args));
  const bridge = quoteRoute(s, 'clock', 'works', 'rail');
  assert.equal(bridge.bridge, 45);
  assert.ok(bridge.cost > quoteRoute(s, 'clock', 'works', 'ferry').cost);
  s.cash = 0;
  rejectWithoutChanges(s, () => buildRoute(s, 'clock', 'levee', 'bus'));
  rejectWithoutChanges(s, () => changeFleet(s, s.routes[0].id, 1));
  rejectWithoutChanges(s, () => zoneDistrict(s, 'fields', 'home'));
});

test('raw supply becomes cargo one month later and export requires a freight-capable end-to-end path', () => {
  const s = newGame();
  accept(buildRoute(s, 'quarry', 'works', 'ferry'));
  accept(buildRoute(s, 'works', 'harbor', 'bus'));
  for (let month = 0; month < 5; month++) {
    const previous = s.stock;
    accept(advanceMonth(s));
    assert.equal(s.last.goods, 0);
    assert.equal(s.stock, previous + s.last.raw);
    assert.ok(s.stock <= 28);
  }
  assert.equal(s.last.raw, 0, 'a full warehouse stops incoming raw deliveries');
  accept(buildRoute(s, 'works', 'harbor', 'rail'));
  const previous = s.stock;
  operate(s);
  assert.ok(s.last.goods > 0 && s.last.goods <= previous);
  assert.equal(s.stock, previous + s.last.raw - s.last.goods);
  assert.equal(s.last.freight, s.last.raw + s.last.goods);
  assert.ok(s.routes.filter(r => r.mode === 'bus').every(r => r.freight === 0));
});

test('passengers transfer at a hub, cargo competes for ferry slots and each delivered order is counted once', () => {
  const s = newGame();
  accept(buildRoute(s, 'quarry', 'willow', 'rail'));
  const { routeId } = accept(buildRoute(s, 'willow', 'works', 'ferry'));
  accept(advanceMonth(s));
  const feeder = s.routes.find(r => r.mode === 'rail');
  const trunk = s.routes.find(r => r.id === routeId);
  assert.ok(trunk.passengers > 0 && trunk.freight > 0);
  assert.ok(s.last.raw > 0);
  assert.equal(feeder.freight, s.last.raw);
  assert.equal(trunk.freight, s.last.raw);
  assert.ok(s.routes.every(r => r.load === r.passengers + 2 * r.freight && r.load <= r.capacity));
  const pressure = s.last.raw;
  const before = s.cash;
  const quote = quoteFleet(s, routeId, 1);
  accept(changeFleet(s, routeId, 1));
  assert.equal(s.cash, before - quote.cost);
  assert.equal(trunk.capacity, quote.capacity);
  accept(advanceMonth(s));
  assert.ok(s.last.raw > pressure);
  const shrink = quoteFleet(s, routeId, -1);
  assert.ok(shrink.cost < 0);
  accept(changeFleet(s, routeId, -1));
  rejectWithoutChanges(s, () => changeFleet(s, routeId, -1));
  const refund = routeSalvage(trunk);
  const balance = s.cash;
  accept(removeRoute(s, routeId));
  assert.equal(s.cash, balance + refund);
  accept(advanceMonth(s));
  assert.equal(s.last.raw, 0);
});

test('dedicated freight frees real ferry slots while commuters detour with two transfers; reversing the policy restores mixed service', () => {
  const city = newGame();
  const feeder = accept(buildRoute(city, 'quarry', 'willow', 'rail')).routeId;
  const trunk = accept(buildRoute(city, 'willow', 'works', 'ferry')).routeId;
  const alternative = accept(buildRoute(city, 'clock', 'harbor', 'ferry')).routeId;
  const lastMile = accept(buildRoute(city, 'harbor', 'works', 'bus')).routeId;
  const route = (state, id) => state.routes.find(r => r.id === id);
  const getCommuters = state => state.last.journeys.find(j => j.from === 'willow' && j.to === 'works').sent;

  const mixed = structuredClone(city);
  operate(mixed);
  assert.equal(route(mixed, trunk).passengers, 4);
  assert.equal(route(mixed, lastMile).passengers, 0);
  const freight = structuredClone(city);
  accept(setService(freight, trunk, 'freight'));
  assert.equal(freight.cash, city.cash);
  assert.deepEqual(freight.last, city.last);
  operate(freight);
  assert.equal(route(freight, trunk).passengers, 0);
  assert.ok(freight.last.raw > mixed.last.raw);
  assert.equal(getCommuters(freight), getCommuters(mixed));
  assert.ok(route(freight, alternative).passengers > route(mixed, alternative).passengers);
  assert.equal(route(freight, lastMile).passengers, getCommuters(freight));

  const passengerOnly = structuredClone(city);
  accept(setService(passengerOnly, feeder, 'passenger'));
  operate(passengerOnly);
  assert.equal(passengerOnly.last.raw, 0, 'no other cargo-capable route leaves the quarry');
  const restored = structuredClone(city);
  accept(setService(restored, trunk, 'freight'));
  accept(setService(restored, trunk, 'mixed'));
  operate(restored);
  assert.deepEqual(restored, mixed);
  for (const invalid of ['mixed', 'freight']) rejectWithoutChanges(city, () => setService(city, 'r1', invalid));
  rejectWithoutChanges(city, () => setService(city, trunk, 'broken'));
});

test('unversioned route policies in older previews migrate by mode; explicitly selected policies survive a save and reload', () => {
  const original = newGame();
  const rail = accept(buildRoute(original, 'works', 'harbor', 'rail')).routeId;
  const ferry = accept(buildRoute(original, 'quarry', 'works', 'ferry')).routeId;
  const legacy = JSON.parse(JSON.stringify(original));
  legacy.routes.forEach(r => { delete r.service; });
  assert.deepEqual(legacy.routes.map(routeService), ['passenger', 'mixed', 'mixed']);
  assert.deepEqual(restoreRouteServices(legacy), original);
  accept(setService(legacy, rail, 'passenger'));
  accept(setService(legacy, ferry, 'freight'));
  const reloaded = restoreRouteServices(JSON.parse(JSON.stringify(legacy)));
  assert.deepEqual(reloaded, legacy);
  operate(reloaded);
  operate(legacy);
  assert.deepEqual(legacy, reloaded);
});

test('zoning changes actual origin-destination demand; connection and level limits govern urban upgrades', () => {
  for (const kind of ['home', 'center']) {
    const s = newGame();
    assert.equal(effectiveKind(s, 'fields'), 'plot');
    assert.equal(districtInfo(s, 'fields').destinations.length, 0);
    accept(zoneDistrict(s, 'fields', kind));
    assert.equal(effectiveKind(s, 'fields'), kind);
    assert.equal(quoteZone(s, 'fields', kind).ok, false);
    assert.equal(quoteDevelopment(s, 'fields').ok, false);
    assert.equal(s.population > 1790, kind === 'home');
    const destination = kind === 'home' ? 'works' : 'pine';
    accept(buildRoute(s, 'fields', destination, 'bus'));
    const development = quoteDevelopment(s, 'fields');
    const cash = s.cash;
    accept(develop(s, 'fields'));
    assert.equal(s.cash, cash - development.cost);
    accept(advanceMonth(s));
    const info = districtInfo(s, 'fields');
    assert.ok(info.activity > 0);
    assert.ok(info.destinations.some(order => order.id === destination && order.served > 0));
    assert.equal(s.levels.fields, 2);
    s.cash = 500;
    accept(develop(s, 'fields'));
    accept(develop(s, 'fields'));
    rejectWithoutChanges(s, () => develop(s, 'fields'));
  }
});

test('monthly accounts, seasons and JSON save continuity', () => {
  const s = newGame();
  accept(buildRoute(s, 'levee', 'clock', 'bus'));
  const balance = s.cash;
  accept(advanceMonth(s));
  assert.equal(s.last.net, s.last.revenue - s.last.upkeep);
  assert.equal(s.cash - balance, s.last.net + s.last.reward + s.last.grant);
  assert.equal(s.last.reward, 55);
  assert.ok(s.growth.willow > 0 && s.growth.levee > 0);
  assert.equal(s.growth.pine, 0);
  assert.notDeepEqual(forecast(1), forecast(4));
  assert.deepEqual(forecast(1), forecast(13));
  const restored = JSON.parse(JSON.stringify(s));
  accept(advanceMonth(s));
  accept(advanceMonth(restored));
  assert.deepEqual(s, restored);
});

test('full concession: fund each connection from the starting budget, unlock five milestones, retain score in sandbox', () => {
  const s = newGame();
  const line = (a, b, mode) => accept(buildRoute(s, a, b, mode));
  const upgrade = id => accept(develop(s, id));
  const plan = [
    () => { line('quarry', 'works', 'ferry'); line('works', 'harbor', 'rail'); line('levee', 'clock', 'bus'); line('pine', 'market', 'bus'); },
    () => line('clock', 'market', 'ferry'),
    () => { upgrade('quarry'); upgrade('works'); },
    () => upgrade('harbor'),
    () => { accept(zoneDistrict(s, 'fields', 'home')); line('fields', 'works', 'bus'); },
    () => { line('fields', 'market', 'bus'); line('pine', 'works', 'bus'); },
    () => { accept(changeFleet(s, s.routes[1].id, 1)); line('market', 'harbor', 'bus'); },
    () => { upgrade('fields'); line('clock', 'works', 'ferry'); },
  ];
  while (s.month <= termMonths) {
    plan[s.month - 1]?.();
    assert.equal(s.evaluation, null);
    operate(s);
    assert.ok(s.routes.every(r => r.load <= r.lastCapacity));
    assert.ok(s.cash >= 0);
  }
  assert.ok(s.contracts.every(c => c.done));
  assert.ok(s.contracts.at(-1).completedMonth >= 13);
  assert.equal(s.evaluation.grade, 'S');
  const frozenScore = structuredClone(s.evaluation);
  for (let i = 0; i < 48; i++) accept(advanceMonth(s));
  assert.equal(s.month, 73);
  assert.deepEqual(s.evaluation, frozenScore);
  assert.equal(s.history.length, 36);
});

test('leaving the network idle earns a lower rating; a dissolved insolvent operator can restart', () => {
  const idle = newGame();
  for (let i = 0; i < termMonths; i++) operate(idle);
  assert.equal(idle.evaluation.grade, 'C');
  assert.ok(idle.contracts.filter(c => c.done).length <= 1);
  assert.equal(idle.last.goods, 0);
  const s = newGame();
  accept(buildRoute(s, 'quarry', 'harbor', 'rail'));
  accept(removeRoute(s, 'r1'));
  for (let i = 0; i < 20; i++) operate(s);
  assert.ok(s.cash < 0, 'running an empty route incurs debt');
  accept(removeRoute(s, s.routes[0].id));
  accept(advanceMonth(s));
  assert.ok(s.last.grant > 0);
  assert.equal(s.rescues, 1);
  accept(buildRoute(s, 'willow', 'clock', 'bus'));
});

test('summer council choices block settlement until selected, affect real passenger versus industrial demand and expire', () => {
  const city = newGame();
  for (let i = 1; i < 6; i++) operate(city);
  assert.equal(pendingDecision(city).id, 'summer');
  rejectWithoutChanges(city, () => advanceMonth(city));
  rejectWithoutChanges(city, () => resolveDecision(city, 'export-contract'));
  const industrial = structuredClone(city);
  city.cash = -10;
  accept(resolveDecision(city, 'commute-pass'));
  accept(resolveDecision(industrial, 'industry-orders'));
  assert.equal(city.cash, -10);
  assert.equal(pendingDecision(city), null);
  rejectWithoutChanges(city, () => resolveDecision(city, 'industry-orders'));
  assert.equal(districtInfo(industrial, 'quarry').supply - districtInfo(city, 'quarry').supply, 5);
  assert.equal(districtInfo(industrial, 'works').demand - districtInfo(city, 'works').demand, 5);
  accept(advanceMonth(city));
  accept(advanceMonth(industrial));
  assert.ok(city.last.passengerDemand > industrial.last.passengerDemand);
  assert.ok(city.last.revenue < industrial.last.revenue, 'the saturated starter bus sells the same seats at discounted fares');
  while (city.month <= 10) operate(city);
  const neutral = structuredClone(city);
  neutral.policies = [];
  assert.deepEqual(districtInfo(city, 'willow'), districtInfo(neutral, 'willow'));
});

test('night frequency changes current and prospective lines, increases actual service and ends after month 16', () => {
  const city = newGame();
  accept(buildRoute(city, 'quarry', 'works', 'ferry'));
  accept(buildRoute(city, 'works', 'harbor', 'rail'));
  while (city.month < 12) operate(city);
  const trunk = structuredClone(city);
  const busCap = city.routes[0].capacity;
  const busCost = city.routes[0].upkeep;
  const ferryCap = city.routes[1].capacity;
  accept(resolveDecision(city, 'bus-night'));
  accept(resolveDecision(trunk, 'trunk-night'));
  assert.ok(city.routes[0].capacity > busCap && city.routes[0].upkeep > busCost);
  assert.equal(city.routes[1].capacity, ferryCap);
  assert.equal(trunk.routes[0].capacity, busCap);
  assert.ok(trunk.routes[1].capacity > ferryCap);
  assert.ok(quoteRoute(city, 'pine', 'market', 'bus').capacity > quoteRoute(trunk, 'pine', 'market', 'bus').capacity);
  assert.ok(quoteFleet(trunk, 'r2', 1).capacity > quoteFleet(city, 'r2', 1).capacity);
  accept(advanceMonth(city));
  accept(advanceMonth(trunk));
  assert.ok(trunk.last.raw > city.last.raw);
  accept(advanceMonth(city));
  accept(advanceMonth(trunk));
  assert.ok(city.last.passengers > trunk.last.passengers);
  while (city.month <= 16) operate(city);
  assert.equal(city.routes[0].capacity, busCap);
  assert.equal(city.routes[0].upkeep, busCost);
});

test('final tariffs distinguish an export network from a passenger-only network until the end of the concession', () => {
  const base = newGame();
  accept(buildRoute(base, 'quarry', 'works', 'ferry'));
  accept(buildRoute(base, 'works', 'harbor', 'rail'));
  while (base.month < 18) operate(base);
  // Dispatch only existing stock so the isolated comparison measures the export price.
  accept(removeRoute(base, 'r1'));
  accept(removeRoute(base, 'r2'));
  const premium = structuredClone(base);
  operate(base, 'peak-fares');
  operate(premium, 'export-contract');
  assert.ok(premium.last.goods > 0 && premium.last.goods === base.last.goods);
  assert.ok(premium.last.revenue > base.last.revenue);
  const commute = newGame();
  while (commute.month < 18) operate(commute);
  const exportTariff = structuredClone(commute);
  operate(commute, 'peak-fares');
  operate(exportTariff, 'export-contract');
  assert.ok(commute.last.passengerDemand < exportTariff.last.passengerDemand);
  assert.ok(commute.last.revenue > exportTariff.last.revenue);
  while (commute.month <= termMonths) operate(commute);
  assert.equal(pendingDecision(commute), null);
  assert.equal(commute.policies.length, 3);
  const neutral = structuredClone(commute);
  neutral.policies = [];
  assert.deepEqual(districtInfo(commute, 'willow'), districtInfo(neutral, 'willow'));
});
