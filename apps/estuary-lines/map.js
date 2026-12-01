import { districts, modes, quoteRoute } from './simulation.js';

const WIDTH = 1000;
const HEIGHT = 640;
const TAU = Math.PI * 2;
const ink = '#344846';
const font = '"Microsoft YaHei", "PingFang SC", sans-serif';
const byId = new Map(districts.map(district => [district.id, district]));
const kindColors = { home: '#447f60', center: '#ac7046', raw: '#826a54', factory: '#a15648', port: '#377b86' };

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function trace(ctx, points, closed = false) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  if (closed) ctx.closePath();
}

function polygon(ctx, points, fill, outline = '', weight = 1) {
  trace(ctx, points, true);
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = weight; ctx.stroke(); }
}

function line(ctx, points, color, weight = 1, dash = []) {
  trace(ctx, points);
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

function oval(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ring(ctx, x, y, radius, color, weight) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}

function middle(y) { return 510 + 40 * Math.sin(y / 95); }
function shore(y, side) {
  const estuary = 60 + 20 * y / HEIGHT + 6 * Math.sin(y / 74 + side);
  return middle(y) + side * estuary + 4 * Math.sin(y / 25 + side * 2);
}

function waterBand(ctx, inset, color) {
  const points = [];
  for (let y = -12; y <= HEIGHT + 12; y += 4) points.push([shore(y, -1) + inset, y]);
  for (let y = HEIGHT + 12; y >= -12; y -= 4) points.push([shore(y, 1) - inset, y]);
  polygon(ctx, points, color);
}

function tree(ctx, x, y, size, style, autumn = false) {
  const dark = autumn ? '#ac8650' : '#668563';
  const light = autumn ? '#c9a463' : '#89a078';
  oval(ctx, x + size * .34, y + 1, size * .77, size * .24, '#6c705b28');
  line(ctx, [[x, y - size], [x, y + 1]], '#786f53', Math.max(.7, size * .13));
  if (style < .46) {
    polygon(ctx, [[x, y - size * 2.5], [x - size * .73, y - size * .65], [x + size * .73, y - size * .68]], dark);
    polygon(ctx, [[x, y - size * 2.5], [x - size * .73, y - size * .65], [x + .2, y - size * .55]], light);
  } else {
    oval(ctx, x + .8, y - size * 1.28, size * .87, size * 1.05, dark);
    oval(ctx, x - size * .17, y - size * 1.48, size * .68, size * .88, light);
  }
}

function hill(ctx, cx, cy, radius, height, seed) {
  const path = (k) => Array.from({ length: 79 }, (_, i) => {
    const a = i * TAU / 78;
    const r = 1 + .091 * Math.sin(3 * a + seed) + .067 * Math.cos(5 * a - seed) + .035 * Math.sin(8 * a + k);
    return [cx + Math.cos(a) * radius * k * r, cy + Math.sin(a) * height * k * r];
  });
  for (let i = 8; i > 0; i--) {
    const k = i / 8;
    polygon(ctx, path(k), i % 2 ? '#aeb99925' : '#bec5a52c', '#96a2806b', .9);
  }
}

function localStreets(ctx, district) {
  ctx.save();
  ctx.translate(district.x, district.y - 21);
  ctx.transform(1, .32, -.73, .54, 0, 0);
  const rng = seeded(Math.round(district.x + 71 * district.y));
  const sx = district.kind === 'factory' || district.kind === 'port' ? 48 : 27;
  const sy = district.kind === 'home' ? 38 : 42;
  for (let row = -2; row <= 1; row++) {
    for (let col = -2; col <= 2; col++) {
      if (Math.abs(col) === 2 && Math.abs(row) > 0 && rng() > .55) continue;
      const x = col * sx - sx / 2, y = row * sy;
      const tints = ['#d8cdb6', '#ddd2bc', '#cbd0b7', '#d9d0b9'];
      ctx.fillStyle = tints[Math.floor(rng() * tints.length)];
      ctx.fillRect(x + 2, y + 3, sx - 4, sy - 6);
      ctx.strokeStyle = '#b8b39e'; ctx.lineWidth = .9;
      ctx.strokeRect(x + 2, y + 3, sx - 4, sy - 6);
    }
  }
  ctx.restore();
}

function drawBase(ctx) {
  ctx.fillStyle = '#e8e3ce'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // Nested contours, fields and soundings use fixed seeds so the printed chart stays still.
  [[-12, 50, 166, 103], [45, 381, 131, 90], [316, 637, 205, 95], [788, -53, 216, 109], [1029, 468, 151, 129], [748, 305, 71, 45], [326, 144, 68, 47]].forEach(([x,y,w,h], i) => hill(ctx, x, y, w, h, i));
  const rng = seeded(43175);
  const groves = [[77,88,49,44],[88,357,57,51],[329,570,76,34],[723,55,43,23],[950,464,63,58],[696,328,37,24],[334,143,33,29],[890,574,42,21],[87,553,44,49]];
  for (const [cx, cy, rx, ry] of groves) {
    const trees = [];
    for (let i = 0; i < rx; i++) {
      const a = rng() * TAU, r = Math.sqrt(rng());
      trees.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, 2.3 + rng() * 3, rng()]);
    }
    trees.sort((a,b) => a[1] - b[1]).forEach(([x,y,s,t]) => tree(ctx,x,y,s,t,t > .91));
  }
  for (let i = 0; i < 730; i++) {
    const x = rng() * WIDTH, y = rng() * HEIGHT;
    line(ctx, [[x,y],[x+2+rng()*4,y-.8]], '#7d8c6e35', .8);
  }
  const roads = [
    [[-20,165],[86,211],[211,248],[304,280],[338,326],[365,370],[381,443],[324,494],[248,524],[167,500],[-12,482]],
    [[108,-10],[131,49],[190,103],[190,151],[212,188],[211,248],[173,285],[136,318],[114,391],[151,456],[167,500],[204,581],[186,654]],
    [[594,-14],[646,62],[690,98],[735,113],[840,92],[931,118],[1011,157]],
    [[735,113],[712,141],[686,191],[722,245],[777,271],[870,325],[850,387],[781,428],[735,483],[727,551],[770,648]],
    [[1010,264],[939,280],[870,325],[795,343],[738,370],[671,372],[612,402]],
    [[192,101],[257,97],[320,72],[389,68],[453,87]],
  ];
  for (const pts of roads) { line(ctx,pts,'#c3bda4',5.4); line(ctx,pts,'#f7f1dc',3.7); }
  districts.forEach(d => localStreets(ctx, d));
  waterBand(ctx, -5, '#a8ae91');
  waterBand(ctx, -2.8, '#f2e8cb');
  waterBand(ctx, 0, '#b8d7cb');
  waterBand(ctx, 5, '#a5cec4');
  waterBand(ctx, 13, '#98c8c1');
  waterBand(ctx, 28, '#8ebfb9');
  for (let i = 0; i < 245; i++) {
    const y = rng() * HEIGHT;
    const x = shore(y,-1) + 12 + rng() * (shore(y,1) - shore(y,-1) - 43);
    const len = 3 + rng() * 14;
    line(ctx, [[x,y],[x+len*.38,y+.55],[x+len,y]], i % 4 ? '#d5e8d887' : '#619e985a', .9);
  }
  // Printed survey grid, with unobtrusive registration crosses.
  for (let x = 25; x < WIDTH; x += 70) {
    for (let y = 22; y < HEIGHT; y += 70) {
      line(ctx, [[x-2.8,y],[x+2.8,y]], '#596d582e', .8);
      line(ctx, [[x,y-2.8],[x,y+2.8]], '#596d582e', .8);
    }
  }
  for (let i = 0; i < 4300; i++) {
    ctx.fillStyle = i % 2 ? '#584c3720' : '#ffffff36';
    ctx.fillRect(rng() * WIDTH, rng() * HEIGHT, .75, .8);
  }
  drawDocks(ctx);
}

function drawDocks(ctx) {
  // A cut-in turning basin carries the shoreline up to the white-sail freight yards.
  const basin=[[shore(468,1)-11,468],[600,478],[636,462],[693,462],[721,479],[721,499],[648,528],[595,529],[shore(549,1)-12,549]];
  polygon(ctx,basin,'#a5c9ba');
  line(ctx,basin.slice(1,8),'#8d9581',5);
  line(ctx,basin.slice(1,8),'#d4c9ac',2.5);
  const inner=[[shore(476,1)-14,476],[599,487],[640,471],[689,471],[710,484],[709,493],[647,518],[592,519],[shore(540,1)-9,540]];
  polygon(ctx,inner,'#92bdb1');
  const rng=seeded(2812);
  for(let i=0;i<53;i++) {
    const x=565+rng()*135,y=486+rng()*18;
    line(ctx,[[x,y],[x+2.5+rng()*6,y]],'#d3e6d180',.85);
  }
  for(let i=0;i<4;i++) {
    const x=604+i*17,y=466-i*3.7;
    block(ctx,x,y,12,7,4,[palettes.slate,palettes.brick,palettes.cream][i%3],false,false);
    block(ctx,x+4,y-5,11,6,3.8,palettes.sage,false,false);
  }
  crane(ctx,678,462,.89);
  const ship=(x,y,angle,size)=>{
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size,size);
    polygon(ctx,[[-24,-4.8],[13,-5],[23,-2.4],[25,0],[19,4],[11,5],[-22,4.5]],'#576e6c','#477273',1.4);
    polygon(ctx,[[-21,-3.3],[13,-3.4],[19,0],[11,3.7],[-20,3.2]],'#ccad8b');
    ctx.fillStyle='#ece0c1';ctx.fillRect(-17,-3.4,7,6.8);
    for(let j=0;j<4;j++) {ctx.fillStyle=j%2?'#996f52':'#718985';ctx.fillRect(-6+j*4.7,-2.9,3.7,5.8);}
    ctx.restore();
  };
  ship(664,475,-.06,1.15);ship(621,511,-.29,.81);
  for (const [y,side] of [[361,-1],[198,1],[253,-1],[512,-1]]) {
    const x = shore(y,side);
    const endX = x - 17 * side;
    for (const dy of [-4,6]) line(ctx,[[x+3*side,y+dy],[endX,y+dy]],'#8f836b',3);
    polygon(ctx,[[x+3*side,y-3],[endX,y-3],[endX,y+4],[x+3*side,y+4]],'#bca888','#817d68',.8);
    for (let k = 2; k < 17; k += 3) line(ctx,[[x-k*side,y-3],[x-k*side,y+4]],'#8a806b',.65);
  }
  ctx.save(); ctx.translate(middle(426),426); ctx.rotate(-1.42);
  ctx.textAlign = 'center'; ctx.font = 'italic 14px Georgia, serif'; ctx.fillStyle = '#387d7b';
  ctx.fillText('Estuary Channel', 0, 0); ctx.restore();
}

const palettes = {
  town: { left:'#c8b997',right:'#eadbc0',roof:'#bc785b',ridge:'#d79a76',edge:'#7e7662' },
  sage: { left:'#aab39c',right:'#e0d9bb',roof:'#748b7f',ridge:'#91a496',edge:'#687a6b' },
  slate: { left:'#b1b3a4',right:'#dcd5bf',roof:'#607c83',ridge:'#869ca0',edge:'#697e78' },
  cream: { left:'#d2be9d',right:'#ede0bf',roof:'#bf9162',ridge:'#d1a77b',edge:'#91836f' },
  brick: { left:'#b87b60',right:'#d29979',roof:'#627879',ridge:'#8c9b8d',edge:'#806e5d' },
};

// Footprints share an axonometric projection; every window remains attached to its wall.
function block(ctx, x, y, w, d, h, p, pitched = false, windows = true) {
  const left = [x - .93*w, y - .40*w], right = [x + .93*d, y - .40*d];
  const back = [left[0]+.93*d,left[1]-.40*d];
  const up = ([px,py]) => [px, py-h];
  const front = [x,y];
  polygon(ctx,[front,right,[right[0]+h*.31,right[1]+h*.16],[x+h*.31,y+h*.16]],'#5c665333');
  polygon(ctx,[left,front,up(front),up(left)],p.left,p.edge,.65);
  polygon(ctx,[front,right,up(right),up(front)],p.right,p.edge,.65);
  if (pitched) {
    const rise = Math.min(7, d*.43), a=[(x+right[0])/2,(y+right[1])/2-h-rise];
    const b=[a[0]-.93*w,a[1]-.4*w];
    polygon(ctx,[up(right),up(back),b,a],p.roof,p.edge,.7);
    polygon(ctx,[up(left),up(front),a,b],p.ridge,p.edge,.7);
    polygon(ctx,[up(front),a,up(right)],p.right,p.edge,.6);
  } else polygon(ctx,[up(left),up(back),up(right),up(front)],p.roof,p.edge,.7);
  if (!windows) return;
  for (let row = 0; row < Math.floor(h/5.5); row++) {
    for (let col = 3; col < w-1; col += 5) {
      const wx=x-col*.93, wy=y-col*.4-h+2.4+5.1*row;
      polygon(ctx, [[wx,wy],[wx-2.1,wy-.9],[wx-2.1,wy+1.55],[wx,wy+2.45]], '#5f746f');
    }
    for (let col = 2; col < d-1; col += 4.8) {
      const wx=x+col*.93, wy=y-col*.4-h+2.5+5.1*row;
      polygon(ctx,[[wx,wy],[wx+2,wy-.86],[wx+2,wy+1.6],[wx,wy+2.45]],'#6d837c');
    }
  }
}

function silo(ctx, x,y,r,h,wall='#c9c4aa',top='#ece4c6') {
  oval(ctx,x+3,y+1,r*1.2,r*.4,'#57695a35');
  ctx.fillStyle=wall; ctx.fillRect(x-r,y-h,r*2,h);
  oval(ctx,x,y,r,r*.38,wall);
  ctx.fillStyle='#62736735';ctx.fillRect(x+r*.35,y-h,r*.43,h);
  oval(ctx,x,y-h,r,r*.4,top);
  line(ctx,[[x-r+1,y-h+1],[x-r+1,y]],'#746e5d80',.7);
}

function crane(ctx,x,y,s) {
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  block(ctx,0,0,13,10,3,palettes.slate,false,false);
  const cross=(a,b,c,d) => {
    line(ctx,[[a,b],[c,d]],'#526661',2.4);
    line(ctx,[[a-.4,b-.6],[c-.4,d-.6]],'#d8ad5e',1);
  };
  cross(-6,-2,-3,-32);cross(3,-1,0,-31);
  cross(-5,-8,1,-15);cross(1,-15,-4,-23);cross(-4,-23,0,-30);
  cross(-3,-31,21,-39);cross(-3,-31,-12,-27);
  cross(0,-36,21,-39);cross(0,-36,-8,-29);
  line(ctx,[[19,-38],[19,-24],[17.5,-22]],'#64716a',.8);
  block(ctx,-5,-28,7,5,5,palettes.cream,false,false);
  ctx.restore();
}

function homes(ctx, level, variant) {
  const plans = [
    [-45,-17,14,11,10],[-20,-25,13,11,13],[7,-23,15,9,10],[31,-17,12,9,13],
    [-34,3,14,10,12],[-8,-2,16,11,14],[18,1,14,9,11],[44,2,11,10,10],
    [-33,18,13,9,11],[14,19,15,10,11],[38,19,12,8,12],[-8,21,12,9,11],
  ];
  const colors = [palettes.town,palettes.cream,palettes.sage,palettes.town,palettes.slate];
  plans.slice(0, 5 + 2 * level).sort((a,b)=>a[1]-b[1]).forEach(([x,y,w,d,h],i)=>{
    block(ctx,x,y,w,d,h + Math.max(0,level-2)*3,colors[(i+variant)%5],true);
    if (i%3 === 0) silo(ctx,x-w*.44,y-h-w*.18-4,1.5,4,'#af785e','#d1af91');
  });
  tree(ctx,-47,9,5,.7);tree(ctx,31,9,4.7,.8,true); tree(ctx,-18,15,4.4,.2);
}

function downtown(ctx,level,clock) {
  const buildings = [[-36,-8,20,12,14],[-14,-21,15,11,18],[15,-16,18,12,22],[37,-7,15,11,15],[-23,10,19,12,16],[6,8,17,13,21],[35,13,14,12,14],[-44,8,12,9,16],[19,21,13,10,15]];
  buildings.slice(0,5+level).sort((a,b)=>a[1]-b[1]).forEach(([x,y,w,d,h],i)=>{
    block(ctx,x,y,w,d,h+2*(level-1),[palettes.cream,palettes.slate,palettes.brick][i%3],i%3 === 0);
  });
  if (clock) {
    block(ctx,-1,7,8,8,33,palettes.cream);
    const cap = [[-8.4,-29.2],[-1,-40],[6.4,-29.2],[-1,-26]];
    polygon(ctx,cap,'#6a8379','#516b62',.75);
    line(ctx,[[-1,-40],[-1,-44]],ink,.9);
    oval(ctx,-4.3,-22.5,2.5,2.8,'#fff4d6');line(ctx,[[-4.3,-24],[-4.3,-22.5],[-3.2,-22]],ink,.7);
  } else {
    for(let i=0;i<4;i++) {
      const x= -27+i*12;
      polygon(ctx,[[x,16],[x+8,12],[x+10,15],[x+2,19]],i%2?'#ccc09a':'#b56c53','#8d8069',.55);
      line(ctx,[[x+2,19],[x+2,23]],'#847761',1);
    }
  }
}

function industry(ctx,level) {
  for(let i=0;i<2+Math.min(level,2);i++) silo(ctx,11+i*9,-18,4.8,16+i%2*3);
  for(let i=0;i<2;i++) {
    const x=-18+i*11, h=29+i*8;
    silo(ctx,x,-15,3,h,'#ae775e','#ddd0ac');
    ctx.fillStyle='#e3d9bc'; ctx.fillRect(x-3,-15-h+5,6,3);
  }
  block(ctx,-15,1,29,15,12,palettes.brick,true);
  block(ctx,9,5,25,13,14,palettes.brick,true);
  block(ctx,27,11,22,12,12,palettes.slate,true);
  if(level >= 2) block(ctx,-29,15,18,11,12,palettes.cream,true);
  if(level >= 3) block(ctx,17,23,18,12,14,palettes.slate,true);
}

function quarry(ctx,level) {
  for(let i=0;i<4;i++) {
    const x=-20+i,y=-2-i*3,s=1-i*.17;
    const pts=[[-31,0],[-27,-12],[-11,-20],[15,-17],[30,-6],[21,6],[0,13],[-18,10]].map(([dx,dy])=>[x+dx*s,y+dy*s]);
    polygon(ctx,pts,['#bdb7a1','#a49f8d','#c5c0ac','#aba896'][i],'#8a8b79',.95);
  }
  for(let i=0;i<3+level;i++) {
    const x=-34+i*8,y=7+(i%2)*3,h=5+i%3*1.8;
    polygon(ctx,[[x-6,y],[x-2,y-h],[x+2,y-h-2],[x+6,y-1],[x+2,y+2]],'#a6a594','#858b7d',.6);
    polygon(ctx,[[x-2,y-h],[x+2,y-h-2],[x+6,y-1],[x+1,y]],'#c4c0aa');
  }
  block(ctx,21,4,17,12,9,palettes.cream,true);
  line(ctx,[[-22,-10],[13,-19],[26,-3]],'#6c7468',3);
  line(ctx,[[9,-17],[7,1],[12,0],[13,-18]],'#627667',1.2);
  if(level>=2) silo(ctx,34,-3,6,17);
}

function harbor(ctx,level) {
  block(ctx,-17,-3,30,14,9,palettes.slate,true);
  crane(ctx,13,2,1.07);
  if(level>=3) crane(ctx,-28,12,.76);
  for(let i=0;i<3+level;i++) {
    const x=-30+(i%4)*12,y=11+Math.floor(i/4)*7;
    block(ctx,x,y,9,5,5,[palettes.town,palettes.sage,palettes.slate][i%3],false,false);
  }
}

function drawDistrict(ctx,d,level,zone) {
  const kind=zone || d.kind;
  ctx.save();ctx.translate(d.x,d.y-18);
  if(kind==='plot') {
    const plot=[[-44,-8],[-6,-24],[42,-6],[3,13]];
    polygon(ctx,plot,'#c4c6a5');
    line(ctx,[...plot,plot[0]],'#758668',1.5,[4,3]);
    for(let k=-23;k<15;k+=7) line(ctx,[[k,-10],[k+21,-1]],'#9caa83',1.4);
    tree(ctx,-33,-1,4,.4);tree(ctx,18,-12,4,.7);
  } else if(kind==='home') homes(ctx,level, Math.round(d.x)%4);
  else if(kind==='center') downtown(ctx,level,d.id==='clock');
  else if(kind==='factory') industry(ctx,level);
  else if(kind==='raw') quarry(ctx,level);
  else if(kind==='port') harbor(ctx,level);
  ctx.restore();
}

function drawInfill(ctx,d,stage,kind) {
  if(!stage || kind==='plot') return;
  const sites=[[-56,-26],[46,-37],[-45,19]];
  for(let i=0;i<stage;i++) {
    const [dx,dy]=sites[i];
    if(kind==='port') block(ctx,d.x+dx,d.y+dy,14,8,5+i*1.5,palettes.brick,false,false);
    else if(kind==='raw' || kind==='factory') silo(ctx,d.x+dx,d.y+dy,4.5,9+i*3);
    else block(ctx,d.x+dx,d.y+dy,12+i*1.5,9,10+i*3,kind==='home'?palettes.town:palettes.slate,kind==='home');
  }
}

function growthStage(state,id) {
  const growth=state.growth?.[id] || 0;
  return growth>=88?3:growth>=42?2:growth>=12?1:0;
}

function roundedPath(points) {
  const clean = points.filter((p,i) => i === 0 || Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]) > .1);
  const smooth = [clean[0]];
  for(let i=1;i<clean.length-1;i++) {
    const a=clean[i-1], b=clean[i], c=clean[i+1];
    const ab=Math.hypot(b[0]-a[0],b[1]-a[1]), bc=Math.hypot(c[0]-b[0],c[1]-b[1]);
    const trim=Math.min(ab*.36,bc*.36,17);
    const s=[b[0]+(a[0]-b[0])*trim/ab,b[1]+(a[1]-b[1])*trim/ab];
    const e=[b[0]+(c[0]-b[0])*trim/bc,b[1]+(c[1]-b[1])*trim/bc];
    smooth.push(s);
    for(let j=1;j<=6;j++) {
      const t=j/6,u=1-t;
      smooth.push([u*u*s[0]+2*u*t*b[0]+t*t*e[0],u*u*s[1]+2*u*t*b[1]+t*t*e[1]]);
    }
  }
  smooth.push(clean.at(-1));
  return smooth;
}

function measured(points) {
  const lengths=[0];
  for(let i=1;i<points.length;i++) lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  return {points,lengths,length:lengths.at(-1)};
}

function atDistance(path,distance) {
  const d=Math.max(0,Math.min(distance,path.length));
  let i=1;
  while(i<path.lengths.length-1 && path.lengths[i]<d) i++;
  const a=path.points[i-1],b=path.points[i];
  const t=(d-path.lengths[i-1])/(path.lengths[i]-path.lengths[i-1]||1);
  return {x:a[0]+t*(b[0]-a[0]),y:a[1]+t*(b[1]-a[1]),angle:Math.atan2(b[1]-a[1],b[0]-a[0])};
}

function routePath(from,to,mode) {
  const a=byId.get(from),b=byId.get(to);
  if(!a || !b || from===to) return null;
  const start=[a.x,a.y], end=[b.x,b.y];
  if(mode==='ferry') {
    const sa=a.bank==='west'?-1:1,sb=b.bank==='west'?-1:1;
    const landingA=[shore(a.y,sa)-sa*7,a.y],landingB=[shore(b.y,sb)-sb*7,b.y];
    const middleY=(a.y+b.y)/2;
    const pts=roundedPath([landingA,[middle(a.y*.75+b.y*.25),a.y*.75+b.y*.25],[middle(middleY),middleY],[middle(a.y*.25+b.y*.75),a.y*.25+b.y*.75],landingB]);
    const approaches=[[start,[a.x*.40+landingA[0]*.6,a.y+11*sa],landingA],[landingB,[b.x*.40+landingB[0]*.6,b.y+11*sb],end]];
    return {main:measured(pts),approaches:approaches.map(roundedPath)};
  }
  const dx=b.x-a.x,dy=b.y-a.y;
  // Rail stays direct; local roads bend around blocks and avoid the river bank.
  const bends = mode==='rail' ? [[a.x+dx*.22,a.y+dy*.30],[a.x+dx*.71,a.y+dy*.62]] : [[a.x+dx*.25+10,a.y+dy*.12],[a.x+dx*.65+6,a.y+dy*.60],[a.x+dx*.77,b.y-9]];
  if(a.bank===b.bank) {
    const side=a.bank==='west'?-1:1;
    for(const p of bends) p[0]= side<0 ? Math.min(p[0],shore(p[1],-1)-12) : Math.max(p[0],shore(p[1],1)+12);
  }
  return {main:measured(roundedPath([start,...bends,end])),approaches:[]};
}

function routeTone(route,flow) {
  if (!flow) return modes[route.mode]?.color || '#368c83';
  const capacity=route.lastCapacity ?? route.capacity;
  const ratio=capacity>0?route.load/capacity:0;
  return ratio>=.85?'#c0573c':ratio>=.55?'#bc873a':'#448c79';
}

function drawRoute(ctx,route,path,view,draft=false) {
  const mode=route.mode,pts=path.main.points;
  const color=route.invalid?'#b64535':routeTone(route,view.layer==='flow'&&!draft);
  if(draft) {
    for(const part of [...path.approaches,pts]) {
      line(ctx,part,'#fbf4da',6);line(ctx,part,color,3.2,[8,5]);
    }
    return;
  }
  if(view.selectedRoute!=null && view.selectedRoute===route.id) {
    for(const part of [...path.approaches,pts]) line(ctx,part,'#284b43',10.5);
  }
  if(mode==='ferry') {
    for(const part of path.approaches) {
      line(ctx,part,'#e5e7cf',3.8);line(ctx,part,color,1.6,[3,3]);
    }
    line(ctx,pts,'#c8e1d5',5);line(ctx,pts,color,3,[7,4]);
    for(const [x,y] of [pts[0],pts.at(-1)]) {ctx.fillStyle='#795';ctx.fillRect(x-3,y-3,6,6);}
  } else if(mode==='rail') {
    if(byId.get(route.from)?.bank!==byId.get(route.to)?.bank) {
      const bridge=[];
      for(let d=0;d<=path.main.length;d+=5) {
        const p=atDistance(path.main,d);
        if(p.x<shore(p.y,-1)-4 || p.x>shore(p.y,1)+4) continue;
        bridge.push([p.x,p.y]);
        if(bridge.length%4===2) {
          const nx=-Math.sin(p.angle)*5.7,ny=Math.cos(p.angle)*5.7;
          line(ctx,[[p.x-nx+1,p.y-ny+2],[p.x+nx+1,p.y+ny+2]],'#607a7390',3.8);
        }
      }
      if(bridge.length>1) {line(ctx,bridge,'#556e69',10);line(ctx,bridge,'#cfbf9b',8);}
    }
    line(ctx,pts,'#f3ead0',7.2);line(ctx,pts,color,4.2);
    for(let d=9;d<path.main.length-5;d+=8) {
      const p=atDistance(path.main,d),nx=-Math.sin(p.angle)*3.2,ny=Math.cos(p.angle)*3.2;
      line(ctx,[[p.x-nx,p.y-ny],[p.x+nx,p.y+ny]],color,1.4);
    }
    line(ctx,pts,'#fff1d0',1.25);
  } else {
    line(ctx,pts,'#e9e5ce',8);line(ctx,pts,color,5);line(ctx,pts,'#f9e8c4',1,[4,5]);
  }
}

function vehicle(ctx,route,path,time,index) {
  const speed = route.mode==='rail'?27:route.mode==='ferry'?11:18;
  const length=path.main.length,phase=(time*speed + index*length*2/Math.max(1,route.fleet)+length*.31)%(length*2);
  const reverse=phase>length;
  const p=atDistance(path.main,reverse?length*2-phase:phase);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle+(reverse?Math.PI:0));
  if(route.mode==='ferry') {
    line(ctx,[[-8,-2],[-13,-4],[-16,-4.7]],'#e9f1df',1.4);
    line(ctx,[[-8,2],[-13,4],[-16,4.7]],'#e9f1df',1.4);
    polygon(ctx,[[-8,-3.6],[2.7,-4],[9,0],[2.7,4],[-8,3.6]],'#fff0ce','#426e70',1.15);
    polygon(ctx,[[-4,-2.4],[2,-2.4],[4.5,0],[2,2.4],[-4,2.4]],'#bd7050');
  } else {
    const rail=route.mode==='rail';
    if(rail) {
      ctx.fillStyle='#61736c';ctx.fillRect(-15,-2.8,7,5.6);ctx.fillRect(-23,-2.8,7,5.6);
    }
    ctx.fillStyle='#3e534a';ctx.fillRect(-7,-3.8,14,7.6);
    ctx.fillStyle=rail?'#c76d4b':'#f8deb2';ctx.fillRect(-6,-3,12,6);
    ctx.fillStyle='#546f71';ctx.fillRect(3,-2.2,2,4.4);ctx.fillRect(-4.5,-2.2,5.5,1.8);
    ctx.fillStyle='#fff5c6';ctx.fillRect(5.6,-2.6,1.4,1.25);ctx.fillRect(5.6,1.35,1.4,1.25);
  }
  ctx.restore();
}

function gauge(ctx) {
  const x=24,y=HEIGHT-21;
  ctx.fillStyle=ink;ctx.fillRect(x,y,35,3);ctx.strokeStyle=ink;ctx.lineWidth=.8;ctx.strokeRect(x+35,y,35,3);
  ctx.font='10px Georgia, serif';ctx.fillText('0',x,y-4);ctx.fillText('2 km',x+56,y-4);
  const nx=WIDTH-32,ny=32;
  polygon(ctx,[[nx,ny-5],[nx-5,ny+11],[nx,ny+7]],'#43554a');
  polygon(ctx,[[nx,ny-5],[nx+5,ny+11],[nx,ny+7]],'#f6edcf','#526358',.75);
  ctx.font='bold 10px Georgia, serif';ctx.textAlign='center';ctx.fillStyle=ink;ctx.fillText('N',nx,ny-9);ctx.textAlign='left';
}

function drawPin(ctx,d,kind,level,view,scale,hover) {
  const color=kindColors[kind] || '#75886a';
  const selected=view.selected===d.id || view.draftFrom===d.id || view.draftTo===d.id;
  const pin=selected || hover;
  const fit=labelScale(scale);
  ctx.save();ctx.translate(d.x,d.y);ctx.scale(fit,fit);
  if(pin) {
    oval(ctx,0,0,14,14,selected?'#e7aa5555':'#fff4ce88');
    ring(ctx,0,0,12,selected?'#825122':'#82977e',1.3);
  }
  oval(ctx,0,0,7.4,7.4,'#f6edd5');ring(ctx,0,0,6.4, color,2.1);
  oval(ctx,0,0,2.7,2.7,kind==='plot'?'#b4bb91':color);
  ctx.font=`650 14px ${font}`;const w=ctx.measureText(d.name).width+15;
  const y=10,h=20;
  ctx.beginPath();ctx.roundRect(-w/2,y,w,h,3.6);
  ctx.fillStyle=selected?'#354c43':kind==='plot'?'#e0e2c9':'#f7f0dc';ctx.fill();
  ctx.strokeStyle=selected?'#354c43':'#a59f85';ctx.lineWidth=.9;ctx.stroke();
  ctx.textAlign='center';ctx.fillStyle=selected?'#fff0d4':ink;ctx.fillText(d.name,0,y+14.4);
  if(level>1 && kind!=='plot') {
    const n=Math.min(level-1,3);
    for(let i=0;i<n;i++) oval(ctx,w/2-2-i*4,y,2,2,'#af7941');
  }
  ctx.restore();
}

function labelScale(scale) { return Math.min(2.5,Math.max(1,.79/scale)); }

function closeToPath(x,y,points,threshold) {
  for(let i=1;i<points.length;i++) {
    const [ax,ay]=points[i-1],[bx,by]=points[i];
    const dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy;
    const t = len ? Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/len)) : 0;
    if(Math.hypot(x-ax-dx*t,y-ay-dy*t)<threshold) return true;
  }
  return false;
}

function chartLayer() {
  const layer=document.createElement('canvas');
  layer.width=WIDTH*2;layer.height=HEIGHT*2;
  const painter=layer.getContext('2d');painter.scale(2,2);
  painter.lineJoin='round';painter.lineCap='round';
  return {image:layer,painter};
}

export function createMap(canvas,{onDistrict,onRoute}) {
  const ctx=canvas.getContext('2d');
  const base=chartLayer(), settlements=chartLayer();
  drawBase(base.painter);
  let state, view={}, levelKey='', paths=[], hovered=null, keyboardId=null;
  let active=true,frame=0,lastFrame=0,elapsed=0;
  let scale=1,offsetX=0,offsetY=0,w=0,h=0,down=null,lastHover=null;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');

  function resize() {
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w||!h) return;
    const pixelRatio=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*pixelRatio);canvas.height=Math.round(h*pixelRatio);
    scale=Math.min(w/WIDTH,h/HEIGHT);offsetX=(w-WIDTH*scale)/2;offsetY=(h-HEIGHT*scale)/2;
    paint();
  }

  function drawConnections() {
    for(const {route,path} of paths) drawRoute(ctx,route,path,view);
    if(view.tool!=='build'||!view.draftFrom) return;
    const target=view.draftTo || hovered;
    if(!target||target===view.draftFrom) return;
    const path=routePath(view.draftFrom,target,view.mode);
    if(path) {
      const quote=quoteRoute(state,view.draftFrom,target,view.mode);
      drawRoute(ctx,{mode:view.mode,capacity:0,load:0,invalid:!quote.ok},path,view,true);
    }
  }

  function paint() {
    if(!state||!w||!h) return;
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    ctx.fillStyle='#e8e3ce';ctx.fillRect(0,0,w,h);
    ctx.translate(offsetX,offsetY);ctx.scale(scale,scale);
    ctx.lineJoin='round';ctx.lineCap='round';
    ctx.drawImage(base.image,0,0,WIDTH,HEIGHT);
    ctx.drawImage(settlements.image,0,0,WIDTH,HEIGHT);
    if(view.layer==='flow') {ctx.fillStyle='#f5eed679';ctx.fillRect(0,0,WIDTH,HEIGHT);}
    drawConnections();
    for(const {route,path} of paths) {
      for(let i=0;i<Math.min(route.fleet,12);i++) vehicle(ctx,route,path,elapsed,i);
    }
    for(const d of districts) drawPin(ctx,d,state.zones?.[d.id]||d.kind,state.levels[d.id]||0,view,scale,hovered===d.id||keyboardId===d.id);
    gauge(ctx);
  }

  function animate(now) {
    frame=0;
    if(!active || !state || document.hidden || view.paused || motion.matches) return;
    if(now-lastFrame>=33) {
      elapsed+=Math.min(90,Math.max(0,now-lastFrame))/1000;
      lastFrame=now;paint();
    }
    frame=requestAnimationFrame(animate);
  }

  function resume() {
    if(!active||frame||document.hidden||view.paused||motion.matches) return;
    lastFrame=performance.now();frame=requestAnimationFrame(animate);
  }

  function render(nextState,nextView={}) {
    state=nextState;view=nextView;
    const key=districts.map(d=>`${state.levels[d.id] || 0}/${state.zones?.[d.id]||''}/${growthStage(state,d.id)}`).join('|');
    if(key!==levelKey) {
      const painter=settlements.painter;painter.clearRect(0,0,WIDTH,HEIGHT);
      districts.forEach(d=>{
        const zone=state.zones?.[d.id];
        drawInfill(painter,d,growthStage(state,d.id),zone||d.kind);
        drawDistrict(painter,d,state.levels[d.id]||1,zone);
      });
      levelKey=key;
    }
    paths=state.routes.map(route=>({route,path:routePath(route.from,route.to,route.mode)})).filter(r=>r.path);
    paint();resume();
  }

  function hitPoint(id) {
    const d=byId.get(id);
    return d ? {x:offsetX+d.x*scale,y:offsetY+d.y*scale} : null;
  }

  function targetAt(event) {
    const rect=canvas.getBoundingClientRect();
    const x=(event.clientX-rect.left-offsetX)/scale,y=(event.clientY-rect.top-offsetY)/scale;
    const fit=labelScale(scale);
    let nearest=null,best=Infinity;
    for(const d of districts) {
      const dx=x-d.x,dy=y-d.y;
      const touchRadius=Math.min(45,Math.max(20,15/scale));
      const label=dy>7 && dy<31*fit+3 && Math.abs(dx)<(d.name.length*7+9)*fit;
      const building=dy < -2 && dy > -60 && Math.abs(dx)<45;
      const distance=Math.hypot(dx,dy);
      if((label||building||distance<touchRadius) && distance<best) {nearest=d.id;best=distance;}
    }
    if(nearest) return {district:nearest};
    if(view.tool!=='build') {
      for(const {route,path} of [...paths].reverse()) {
        if([path.main.points,...path.approaches].some(p=>closeToPath(x,y,p,Math.max(5,5/scale)))) return {route:route.id};
      }
    }
    return null;
  }

  function hover(event) {
    if(event.pointerType==='touch') return;
    const target=targetAt(event);hovered=target?.district??null;
    canvas.style.cursor=target?'pointer':view.tool==='build'?'crosshair':'default';
    if(hovered!==lastHover) {lastHover=hovered;paint();}
  }

  function click(event) {
    if(down && Math.hypot(down.x-event.clientX,down.y-event.clientY)>8) return;
    const target=targetAt(event);
    if(target?.district) onDistrict(target.district);
    else if(target?.route!=null) onRoute?.(target.route);
  }

  const markDown=event=>{down={x:event.clientX,y:event.clientY};keyboardId=null;};
  const leave=()=>{hovered=null;lastHover=null;paint();};
  const focus=()=>{if(canvas.matches(':focus-visible')) {keyboardId=view.selected||districts[0].id;paint();}};
  const blur=()=>{keyboardId=null;paint();};
  function key(event) {
    if(event.key==='Enter' && keyboardId) {event.preventDefault();onDistrict(keyboardId);return;}
    const direction={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];
    if(!direction) return;
    event.preventDefault();
    const i=districts.findIndex(d=>d.id===keyboardId);
    keyboardId=districts[(Math.max(0,i)+direction+districts.length)%districts.length].id;
    canvas.setAttribute('aria-label',`港湾交通图，${byId.get(keyboardId).name}，按回车选择`);paint();
  }

  const events={click,pointerdown:markDown,pointermove:hover,pointerleave:leave,focus,blur,keydown:key};
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','港湾交通图，方向键切换片区，回车选择');
  for(const [type,fn] of Object.entries(events)) canvas.addEventListener(type,fn);
  document.addEventListener('visibilitychange',resume);motion.addEventListener('change',resume);
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  function advanceTime(ms) {
    if(!Number.isFinite(ms) || ms<=0 || view.paused) return;
    elapsed+=ms/1000;lastFrame=performance.now();paint();
  }
  return {render,hitPoint,advanceTime,destroy() {
    active=false;cancelAnimationFrame(frame);observer.disconnect();
    document.removeEventListener('visibilitychange',resume);motion.removeEventListener('change',resume);
    for(const [type,fn] of Object.entries(events)) canvas.removeEventListener(type,fn);
  }};
}
