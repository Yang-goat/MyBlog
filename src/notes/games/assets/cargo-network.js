// Free-game recipes from TF3 Atlas (base build 26129055). Raw producers have
// plot-dependent yields; their upper bounds are the base recipe quantities.
const producers = [
  ["农场", 1.6, "肥料", { 蔬菜: 16, 谷物: 24 }],
  ["渔场", 1, "工具", { 鱼: 12 }],
  ["棉花农场", 4.3, "肥料", { 羊毛: 12 }],
  ["采砂场", 5.7, "工具", { 沙子: 8 }],
  ["挖沙设施", 6.2, "机械", { 沙子: 8 }],
  ["伐木场", 8, "机械", { 原木: 8 }],
  ["油井", 10, "机械", { 原油: 6 }],
  ["海上石油平台", 10.5, "机械", { 原油: 4 }],
  ["铁矿", 12, "机械", { 铁矿石: 16 }],
  ["煤矿", 13, "工具", { 煤炭: 16 }],
  ["橡胶种植园", 14.5, "肥料", { 橡胶: 32 }],
  ["黏土矿", 16, "工具", { 黏土: 16 }],
  ["采石场", 17, "工具", { 石料: 16 }],
];

const districts = {
  商业区: ["蔬菜", "鱼", "肉类", "罐头食品", "饮料", "服装", "书籍"],
  工业区: ["家具", "木板", "工具", "燃料", "机械", "车辆", "砖块", "水泥"],
};

// Factory order is topological. Position is the preferred vertical order within
// its processing tier. A second input recipe is an alternative, never a co-input.
const factories = [
  ["畜牧场", 1, 2.6, { 谷物: 8 }, { 肉类: 4, 羊毛: 5 }],
  ["玻璃厂", 1, 6, { 沙子: 4 }, { 玻璃: 2 }],
  ["锯木厂", 1, 8, { 原木: 4 }, { 木板: 8, 锯末: 4 }],
  ["炼油厂", 1, 10.4, { 原油: 4 }, { 燃料: 2, 化学品: 4, 肥料: 1 }],
  ["钢铁厂", 1, 12.4, { 铁矿石: 6, 煤炭: 6 }, { 金属板: 4, 钢材: 3 }],
  ["轮胎厂", 1, 14.5, { 橡胶: 4 }, { 轮胎: 2 }],
  ["砖厂", 1, 16, { 黏土: 4 }, { 砖块: 4 }],
  ["水泥厂", 1, 17, { 石料: 4 }, { 水泥: 2 }],
  ["罐头厂", 3, 2.9, { 鱼: 2, 金属板: 1 }, { 罐头食品: 2 }, { 肉类: 2, 金属板: 1 }],
  ["酿造厂", 3, 4, { 谷物: 8, 玻璃: 3 }, { 饮料: 8 }],
  ["织布厂", 3, 5.2, { 羊毛: 4 }, { 布料: 4 }],
  ["造纸厂", 3, 7, { 锯末: 4 }, { 纸张: 2 }],
  ["家具厂", 3, 8.2, { 木板: 4, 玻璃: 1 }, { 家具: 2 }],
  ["化工厂", 3, 10.4, { 化学品: 6 }, { 染料: 2, 塑料: 5 }],
  ["服装厂", 5, 5.2, { 布料: 4, 染料: 2 }, { 服装: 3 }],
  ["印刷厂", 5, 7, { 纸张: 4, 染料: 2 }, { 书籍: 4 }],
  ["工具厂", 5, 9.4, { 木板: 4, 塑料: 2 }, { 工具: 5 }],
  ["机械厂", 5, 12.3, { 钢材: 7, 塑料: 4 }, { 机械: 7 }],
  ["车辆厂", 7, 14, { 轮胎: 1, 金属板: 4, 机械: 1 }, { 车辆: 1 }],
].map(([name, layer, rank, input, output, alternate]) => ({ name, layer, rank, input, output, alternate }));

const order = Object.values(districts).flat();
const cityRank = [0, 1, 2, 3, 4, 5.2, 7, 8.2, 9, 10, 11, 12.3, 14, 16, 17];
const productRank = {
  肉类: 2, 羊毛: 4.1, 玻璃: 6, 锯末: 7, 木板: 8.6,
  燃料: 11, 化学品: 10.3, 肥料: 9.7, 金属板: 12.5, 钢材: 13.3, 轮胎: 14.5,
  布料: 5.2, 纸张: 7, 染料: 8.8, 塑料: 10.7, 机械: 12.3,
};

const colors = {
  蔬菜: "#578a51", 鱼: "#367f86", 谷物: "#b38b39", 肉类: "#ad6761", 罐头食品: "#708963", 饮料: "#ab8845",
  羊毛: "#ae7899", 布料: "#9c6d9d", 服装: "#885582", 书籍: "#8a7699",
  原木: "#9b692f", 木板: "#bb813f", 锯末: "#cd9e65", 纸张: "#b79c67", 家具: "#9d7546",
  原油: "#6c6384", 燃料: "#8b75a8", 化学品: "#7e669f", 肥料: "#78864e", 染料: "#995d9e", 塑料: "#9a86bb",
  橡胶: "#667a72", 轮胎: "#6b686f", 铁矿石: "#966d5e", 煤炭: "#545e68", 钢材: "#5c81a5",
  金属板: "#3f6b99", 机械: "#437f9a", 工具: "#527996", 车辆: "#315c7d",
  沙子: "#b7a06b", 玻璃: "#46979b", 黏土: "#b37c5f", 砖块: "#ad6e56", 石料: "#798b91", 水泥: "#72858b",
};
const rawRank = { 蔬菜: 0, 鱼: 1, 谷物: 2.6, 沙子: 6, 原木: 8, 原油: 10.4,
  铁矿石: 12, 煤炭: 13, 橡胶: 14.5, 黏土: 16, 石料: 17 };

export function recipeNetwork() {
  const nodes = [];
  const links = [];
  function addNode(id, kind, layer, rank, label = id, note = "") {
    nodes.push({ id, kind, layer, rank, label, note, color: colors[label] });
  }
  function addLink(from, to, item, units, type) {
    links.push({ id: from + "/" + to, from, to, item, units, type, color: colors[item] });
  }

  for (const [item, rank] of Object.entries(rawRank)) addNode(item, "raw", 1, rank);
  for (const [site, rank, boost, outputs] of producers) {
    addNode(site, "producer", 0, rank, site, boost + "增产");
    for (const [item, units] of Object.entries(outputs)) addLink(site, item, item, units, "harvest");
  }

  for (const [district, items] of Object.entries(districts)) {
    for (const item of items) {
      addNode("城市/" + item, "city", 9, cityRank[order.indexOf(item)], item, district);
    }
  }
  for (const f of factories) {
    const layer = f.layer + 1;
    addNode(f.name, "factory", layer, f.rank, f.name, f.alternate ? "鱼、肉二选一" : "");
    // Shared ingredients and outputs belong to both canning recipes at the
    // same rate. Each alternative protein gets its own labelled input.
    for (const [item, units] of Object.entries({ ...f.input, ...f.alternate })) {
      const either = f.alternate && !(item in f.input && item in f.alternate);
      addLink(item, f.name, item, units, either ? "alternative" : "input");
    }
    for (const [item, units] of Object.entries(f.output)) {
      const isIntermediate = item in productRank;
      if (isIntermediate) addNode(item, "goods", layer + 1, productRank[item]);
      addLink(f.name, isIntermediate ? item : "城市/" + item, item, units, "output");
    }
  }
  for (const item of order) {
    if (item in rawRank || item in productRank) addLink(item, "城市/" + item, item, null, "destination");
  }
  return { nodes, links };
}
