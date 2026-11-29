<script setup>
import { ref } from "vue";
import { cargoIcons } from "./cargo-icons.js";
import { recipeNetwork } from "./cargo-network.js";
import { layoutRecipes } from "./cargo-layout.js";

const chart = layoutRecipes(recipeNetwork());
const fit = ref(false);

function panWithWheel(event) {
  const { currentTarget: pan, deltaMode, deltaX, deltaY } = event;
  if (!event.cancelable || event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(deltaX) >= Math.abs(deltaY)) return;

  const maxScroll = pan.scrollWidth - pan.clientWidth;
  if (maxScroll <= 0 || (deltaY < 0 ? pan.scrollLeft <= 0 : pan.scrollLeft >= maxScroll - 1)) return;

  // Wheel deltas can be expressed in pixels, lines, or pages.
  const step = deltaMode === 1 ? 16 : deltaMode === 2 ? pan.clientWidth : 1;
  event.preventDefault();
  pan.scrollLeft += deltaY * step;
}
</script>

<template>
  <figure class="recipe-map">
    <figcaption>
      <div class="key">
        <span><i class="factory-key"></i>工厂</span>
        <span><i class="cargo-key"></i>货物</span>
        <span><i class="town-key"></i>可直接送城</span>
      </div>
      <button type="button" :aria-pressed="fit" @click="fit = !fit">{{ fit ? "恢复可读大小" : "整图适应屏宽" }}</button>
    </figcaption>
    <div class="pan" tabindex="0" role="region" aria-label="全产业配方图，可用滚轮横向浏览" @wheel="panWithWheel">
      <svg :viewBox="`0 0 ${chart.width} ${chart.height}`" :class="{ fit }"
           role="img" aria-labelledby="tf3-title tf3-desc">
        <title id="tf3-title">狂热运输 3 原版自由模式全产业配方</title>
        <desc id="tf3-desc">从左到右为原料产地、原料、加工厂、产物及城市收货。工厂两侧的彩带标明每批投入、产出的货名和数量。罐头厂用鱼或肉，两种配方共用金属板。</desc>
        <g v-for="stage in chart.layers" :key="stage.title" class="stage">
          <rect :x="stage.x" y="8" width="98" height="31" rx="6" />
          <text :x="stage.x + 49" y="24">{{ stage.title }}</text>
        </g>
        <g v-for="l in chart.links" :key="l.id" :data-from="l.from" :data-to="l.to" class="route">
          <title>{{ l.from }} → {{ l.b.label }} · {{ l.label || '可送' + l.b.note }}</title>
          <path v-if="l.destination" :d="l.path" class="city-route" />
          <path v-else :d="l.path" :fill="l.color" class="ribbon" />
        </g>
        <g v-for="n in chart.nodes" :key="n.id" :class="['node', n.kind]"
           :transform="`translate(${n.x},${n.y})`">
          <rect class="node-body" :y="-n.height / 2" :width="n.width" :height="n.height" rx="4" />
          <rect v-if="n.color" :y="-n.height / 2" width="3" :height="n.height" :fill="n.color" />
          <template v-if="cargoIcons[n.label]">
            <rect class="icon-back" x="8" y="-12" width="24" height="24" rx="5" />
            <image :href="cargoIcons[n.label]" x="9" y="-11" width="22" height="22" />
          </template>
          <text class="name" :x="cargoIcons[n.label] ? 65 : n.width / 2" :y="n.note ? -1 : 5">{{ n.label }}</text>
          <text v-if="n.note" class="sub" :x="cargoIcons[n.label] ? 65 : n.width / 2" y="13">{{ n.note }}</text>
        </g>
        <g class="labels">
          <template v-for="l in chart.links" :key="l.id">
            <text v-if="l.label" :class="{ harvest: l.type === 'harvest' }"
                  :x="l.labelX" :y="l.labelY" dy=".34em" :data-from="l.from" :data-to="l.to"
                  :aria-label="`${l.from}到${l.b.label}，${l.label}`">{{ l.label }}</text>
          </template>
        </g>
      </svg>
    </div>
    <div class="map-source">
      <a href="https://transportfever.guide/cargo/">原版配方 · TF3 Atlas 26129055</a>
      <a href="https://wiki.transportfever3.com/doku.php?id=gamemanual:simulation:industriescargos">官方手册 · 货物图标与产量范围</a>
    </div>
  </figure>
</template>

<style>
.tf3-recipe-page { --content-width: 128rem; }
</style>

<style scoped>
.recipe-map {
  --paper: #fbfcf9; --surface: #fff; --ink: #172e37; --muted: #52666b;
  --rule: #cbd8d4; --factory: #254755; --producer: #3b5b4d; --city: #e7f0ed;
  --heading: #edf2ed; --icon-back: #eef3ef;
  margin: 1rem 0; overflow: hidden; border: 1px solid var(--rule); border-radius: 12px;
  background: var(--paper); color: var(--ink);
}
[data-theme="dark"] .recipe-map {
  --paper: #1e282a; --surface: #29383c; --ink: #f0f5f2; --muted: #becdca;
  --rule: #536663; --factory: #355c6b; --producer: #395c47; --city: #2e4541;
  --heading: #2c3a3c; --icon-back: #42514d;
}
.recipe-map figcaption, .key, .key span, .map-source { display: flex; align-items: center; }
.recipe-map figcaption {
  justify-content: space-between; flex-wrap: wrap; gap: .4rem; padding: .5rem .85rem;
  border-bottom: 1px solid var(--rule); color: var(--ink); font-size: .85rem;
}
.key { gap: 1rem; flex-wrap: wrap; }
.key span { gap: .32rem; }
.factory-key, .cargo-key { width: .8rem; height: .6rem; border-radius: 2px; }
.factory-key { background: var(--factory); }
.cargo-key { border: 1px solid var(--rule); border-left: 3px solid #608f82; background: var(--surface); }
.town-key { width: 1.4rem; border-bottom: 2px dashed var(--muted); }
.recipe-map button {
  padding: .3rem .6rem; border: 1px solid var(--rule); border-radius: 4px;
  background: var(--surface); color: var(--ink); font: inherit; cursor: pointer;
}
.pan { overflow-x: auto; }
.pan svg { display: block; width: 100%; min-width: 1650px; }
.pan svg.fit { min-width: 0; }
.pan text { text-anchor: middle; font-family: inherit; }
.stage text { fill: var(--ink); font-size: 15px; font-weight: 700; dominant-baseline: middle; }
.stage rect { fill: var(--heading); }
.ribbon { opacity: .65; }
.city-route { fill: none; stroke: var(--muted); stroke-width: 1.6; stroke-dasharray: 5 4; }
.node-body { fill: var(--surface); stroke: var(--rule); }
.factory .node-body { fill: var(--factory); stroke: var(--factory); }
.producer .node-body { fill: var(--producer); stroke: var(--producer); }
.city .node-body { fill: var(--city); }
.icon-back { fill: var(--icon-back); }
.name { fill: var(--ink); font-size: 15px; font-weight: 650; }
.sub { fill: var(--muted); font-size: 12px; }
.producer text, .factory text { fill: white; }
.labels text {
  fill: var(--ink); stroke: var(--paper); stroke-width: 3.5px; stroke-linejoin: round;
  paint-order: stroke fill; font-size: 14px; font-weight: 650;
}
.labels .harvest { font-size: 13px; }
.map-source { justify-content: flex-end; flex-wrap: wrap; gap: .4rem 1rem; padding: .4rem .85rem; border-top: 1px solid var(--rule); }
.map-source a { color: var(--muted); font-size: .75rem; }
@media (max-width: 760px) { .pan svg:not(.fit) { min-width: 2012px; } }
@media print { .pan svg, .pan svg:not(.fit) { min-width: 0; } figcaption button { display: none; } }
</style>
