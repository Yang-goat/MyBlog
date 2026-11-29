const titles = ["原料产地", "原材料", "初加工厂", "初级产物", "二级工厂", "二级产物", "三级工厂", "三级产物", "总装厂", "城市货物"];
const nodeWidth = 98;
const pitch = 210;
const labelRun = 83;
const harvestLabelRun = 136;
const harvestGutter = harvestLabelRun - labelRun;
const scale = 2.1;
const labelHeight = 19;
const gap = 8;

function boundary(points, offset, start) {
  const first = points[0];
  let result = `${start}${first.x1},${first.y + offset}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const mid = (a.x1 + b.x0) / 2;
    result += ` C${mid},${a.y + offset} ${mid},${b.y + offset} ${b.x0},${b.y + offset}`;
    if (i < points.length - 1) result += ` H${b.x1}`;
  }
  return result;
}

function outline(stops, thickness) {
  const top = boundary(stops, -thickness / 2, "M");
  const reverse = stops.slice().reverse().map(s => ({ x0: s.x1, x1: s.x0, y: s.y }));
  return top + boundary(reverse, thickness / 2, "L") + " Z";
}

// The labelled part of each band stays horizontal next to its factory.
// Layout reserves separate port rows for the text, even for one-unit bands.
export function layoutRecipes(network) {
  const layers = titles.map((title, index) => ({
    title, x: 12 + pitch * index + (index ? harvestGutter : 0), slots: [],
  }));
  const byId = new Map();
  const nodes = network.nodes.map(data => {
    const column = layers[data.layer];
    const n = { ...data, x: column.x, width: nodeWidth, incoming: [], outgoing: [] };
    column.slots.push(n);
    byId.set(n.id, n);
    return n;
  });
  const links = network.links.map(data => {
    const a = byId.get(data.from), b = byId.get(data.to);
    const input = data.type === "input" || data.type === "alternative";
    const destination = data.type === "destination";
    const thickness = destination ? 1.6 : data.units * scale;
    const l = { ...data, a, b, input, destination, thickness, vias: [] };
    a.outgoing.push(l);
    b.incoming.push(l);
    for (let i = a.layer + 1; i < b.layer; i++) {
      const t = (i - a.layer) / (b.layer - a.layer);
      const via = { x: layers[i].x, rank: a.rank * (1 - t) + b.rank * t, height: thickness };
      layers[i].slots.push(via);
      l.vias.push(via);
    }
    return l;
  });

  const portSize = (l, incoming) => !l.destination && l.input === incoming
    ? Math.max(l.thickness, labelHeight) : l.thickness;
  const stack = (links, incoming) => links.reduce((h, l) => h + portSize(l, incoming), 0);
  for (const n of nodes) {
    n.height = Math.max(32, stack(n.incoming, true), stack(n.outgoing, false));
  }
  const totals = layers.map(layer => layer.slots.reduce((h, s) => h + s.height + gap, -gap));
  const height = Math.max(...totals);
  layers.forEach((layer, index) => {
    layer.slots.sort((a, b) => a.rank - b.rank);
    const spare = height - totals[index];
    let top = 49;
    for (const slot of layer.slots) {
      slot.y = top + (spare * slot.rank / 17) + slot.height / 2;
      top += slot.height + gap;
    }
  });

  for (const n of nodes) {
    for (const incoming of [true, false]) {
      const ports = incoming ? n.incoming : n.outgoing;
      const adjacentY = l => incoming ? (l.vias.at(-1) ?? l.a).y : (l.vias[0] ?? l.b).y;
      ports.sort((a, b) => adjacentY(a) - adjacentY(b));
      let top = n.y - stack(ports, incoming) / 2;
      for (const l of ports) {
        const h = portSize(l, incoming);
        if (incoming) l.endY = top + h / 2;
        else l.startY = top + h / 2;
        top += h;
      }
    }
  }

  for (const l of links) {
    const x0 = l.a.x + nodeWidth, x1 = l.b.x;
    const bandLabelRun = l.type === "harvest" ? harvestLabelRun : labelRun;
    const stops = [{ x1: x0, y: l.startY }];
    if (!l.destination && !l.input) stops.push({ x0, x1: x0 + bandLabelRun, y: l.startY });
    stops.push(...l.vias.map(v => ({ x0: v.x, x1: v.x + nodeWidth, y: v.y })));
    if (l.input) stops.push({ x0: x1 - labelRun, x1, y: l.endY });
    stops.push({ x0: x1, y: l.endY });
    l.path = l.destination ? boundary(stops, 0, "M") : outline(stops, l.thickness);
    if (!l.destination) {
      l.labelX = l.input ? x1 - labelRun / 2 : x0 + bandLabelRun / 2;
      l.labelY = l.input ? l.endY : l.startY;
      const number = l.type === "harvest" ? "每批 1–" + l.units + " 件" : "×" + l.units;
      l.label = l.item + " " + number;
    }
  }
  return { layers, nodes, links, width: layers.at(-1).x + nodeWidth + 12, height: height + 62 };
}
