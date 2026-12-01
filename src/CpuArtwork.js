export const busSize = {width: 700, height: 327};
export const modeSize = {width: 680, height: 284, density: 2};
export const pinLabels = [
  ["ale", "ALE · pin 25"], ["rd", "RD# · pin 32"], ["wr", "WR# · pin 29"],
  ["ready", "READY · pin 22"], ["ad", "AD7–AD0 · pins 9–16"]
];

export function busFrames(operation, waits) {
  const read = operation === "read";
  const stream = read ? "A7h" : "52h";
  const normal = {ale: 0, rd: 1, wr: 1, ready: 1, ad: null, owner: "", stored: "A7h"};
  const strobes = {rd: read ? 0 : 1, wr: read ? 1 : 0};
  const data = read ? {ad: null, owner: ""} : {ad: stream, owner: "CPU"};
  return [
    {...normal, id: "T1", ale: 1, ready: waits ? 0 : 1, ad: "34h", owner: "CPU", flow: ["capture", "ale"],
      title: "T1 · Put the address on the pins",
      why: "The CPU drives 34h on AD7–AD0. ALE is high, so the latch follows that byte. The latch will hold 34h when ALE falls, freeing those wires for data."},
    {...normal, ...strobes, ...data, id: "T2", ready: waits ? 0 : 1,
      flow: [read ? "rd" : "wr", ...(read ? [] : ["ad"])],
      title: read ? "T2 · Pull RD# low" : "T2 · Pull WR# low",
      why: read
        ? `The latch keeps the address while the CPU lets go of AD7–AD0. RD# = 0 tells memory to drive those wires. ${waits ? "READY = 0 at the end of T2, so the CPU inserts a wait." : "READY = 1 at the end of T2, so the CPU goes straight to T3."}`
        : `The CPU replaces the address on AD7–AD0 with 52h. WR# = 0 tells memory it is a write. ${waits ? "READY = 0 at the end of T2, so the CPU holds the byte for a wait." : "READY = 1 at the end of T2, so the CPU goes straight to T3."}`},
    ...Array.from({length: waits}, (_, i) => ({
      ...normal, ...strobes, ...data, id: `Tw${i + 1}`, ready: i === waits - 1 ? 1 : 0,
      flow: i === waits - 1 ? ["ready"] : [],
      title: `Tw${i + 1} · ${i === waits - 1 ? "READY comes back high" : "READY is still low"}`,
      why: i === waits - 1
        ? "The CPU checks READY again during the wait. It sees 1, so T3 can start after this extra clock period."
        : "READY is still 0 when the CPU checks. It keeps the command active and adds another full clock period before T3."
    })),
    {...normal, ...strobes, id: "T3", ad: stream, owner: read ? "RAM" : "CPU", flow: ["ad"],
      title: read ? "T3 · Sample the byte" : "T3 · Keep the byte steady",
      why: read
        ? "RAM now drives A7h on AD7–AD0. The CPU samples the data at the end of T3, using the same pins that sent the address."
        : "The CPU keeps driving 52h while WR# is low. The memory still sees the address from the latch."},
    {...normal, id: "T4", stored: read ? "A7h" : stream, flow: [],
      title: read ? "T4 · Release the bus" : "T4 · Finish the write",
      why: read
        ? "RD# goes high. RAM releases the shared pins, and the CPU keeps the byte it sampled."
        : "WR# goes high to finish the transfer. The CPU releases AD7–AD0. The byte at the latched address is now 52h."}
  ];
}

export function pinKind(pin, frame) {
  if (pin === "ad") return frame.ad ? "data" : "idle";
  const value = frame[pin];
  if (pin === "ready" && !value) return "wait";
  if ((pin === "rd" || pin === "wr") && !value) return "asserted";
  return value ? "high" : "idle";
}

const colors = {
  bg: "#101522", chip: "#192235", edge: "#42526e", muted: "#aebbd3",
  ink: "#eef0fa", idle: "#586781", lime: "#d3f7a5", cyan: "#9eeaf2",
  lavender: "#dacaff", amber: "#ffd398"
};
const wires = {
  ale: [[231, 102], [270, 102], [270, 63], [322, 63]],
  ad: [[231, 162], [526, 162]],
  capture: [[353, 162], [353, 104]],
  addr: [[453, 76], [499, 76], [499, 128], [526, 128]],
  rd: [[231, 209], [526, 209]],
  wr: [[231, 245], [526, 245]],
  ready: [[580, 274], [580, 284], [231, 284]]
};

function movingPoint(points, progress) {
  if (progress == null || progress >= 1) return null;
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let distance = progress * lengths.reduce((sum, length) => sum + length, 0);
  for (const [i, length] of lengths.entries()) {
    if (distance > length) {
      distance -= length;
      continue;
    }
    const [x, y] = points[i];
    const [nextX, nextY] = points[i + 1];
    const fraction = distance / length;
    return [x + (nextX - x) * fraction, y + (nextY - y) * fraction];
  }
  return null;
}

export function drawBus(ctx, frame, progress) {
  function tone(kind) {
    return ({wait: colors.amber, asserted: colors.lavender, high: colors.lime, data: colors.cyan})[kind] || colors.idle;
  }

  function text(value, x, y, {color = colors.ink, size = 15, bold = false, align = "left", mono = false} = {}) {
    ctx.font = `${bold ? 700 : 500} ${size}px ${mono ? "ui-monospace, monospace" : "system-ui, sans-serif"}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(value, x, y);
  }

  function path(points, color, lineWidth = 2) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }

  function mark(x, y, color, radius = 4) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function card(x, y, w, h, r = 7) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = colors.chip;
    ctx.fill();
    ctx.strokeStyle = colors.edge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function pulse(points, progress, color) {
    const point = movingPoint(points, progress);
    if (point) {
      mark(...point, color, 6);
      mark(...point, colors.ink, 2);
    }
  }

  function arrow(points, color) {
    const [x, y] = points.at(-1);
    const [beforeX, beforeY] = points.at(-2);
    const angle = Math.atan2(y - beforeY, x - beforeX);
    path([
      [x - Math.cos(angle - .57) * 9, y - Math.sin(angle - .57) * 9],
      [x, y],
      [x - Math.cos(angle + .57) * 9, y - Math.sin(angle + .57) * 9]
    ], color, 2);
  }

  const {width, height} = busSize;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, width, height);
  for (let y = 10; y < height; y += 16) for (let x = 10; x < width; x += 16) mark(x, y, "#24314a", .72);

  card(47, 34, 184, 269, 12);
  card(322, 43, 131, 61);
  card(526, 108, 138, 157, 8);
  text("8088 CPU", 139, 55, {align: "center", size: 20, bold: true});
  text("Minimum mode", 139, 76, {align: "center", size: 13, color: colors.muted});
  text("74LS373 latch", 387, 61, {align: "center", size: 15, bold: true});
  text(frame.ale ? "Follows 34h" : "Holds 34h", 387, 84, {align: "center", color: colors.cyan, mono: true, size: 13});
  text("RAM", 600, 146, {align: "center", size: 20, bold: true});
  text("[00034h]", 600, 181, {align: "center", size: 15, color: colors.muted, mono: true});
  text(frame.stored, 600, 220, {align: "center", size: 26, color: colors.lime, mono: true, bold: true});
  text("READY logic", 631, 284, {align: "center", size: 12, color: colors.muted});

  const signalEntries = [["ALE", "ale", 102], ["AD7–0", "ad", 162], ["RD#", "rd", 209], ["WR#", "wr", 245], ["READY", "ready", 284]];
  for (const [label, key, y] of signalEntries) {
    const kind = pinKind(key, frame);
    const color = tone(kind);
    text(label, 207, y, {align: "right", size: 12, color: colors.muted, mono: true});
    mark(222, y, color, 4);
  }

  const byte = frame.ad === null ? null : Number.parseInt(frame.ad, 16);
  for (let i = 0; i < 8; i++) {
    const bit = 7 - i;
    const value = byte === null ? "–" : String(byte >> bit & 1);
    const y = 108 + i * 22;
    const color = value === "1" ? colors.lime : colors.idle;
    path([[37, y], [47, y]], colors.idle, 1);
    mark(37, y, color, 3.5);
    text(`AD${bit}`, 57, y, {size: 12, color: colors.muted, mono: true});
    text(value, 96, y, {size: 13, color, mono: true, bold: true});
  }

  const colorsByWire = {
    ale: frame.ale ? colors.lime : colors.idle,
    ad: frame.ad && !frame.ale ? colors.cyan : colors.idle,
    capture: frame.ale ? colors.cyan : colors.idle,
    addr: colors.cyan,
    rd: frame.rd ? colors.idle : colors.lavender,
    wr: frame.wr ? colors.idle : colors.lavender,
    ready: frame.ready ? colors.lime : colors.amber
  };
  const directions = {
    ...wires,
    ad: frame.owner === "RAM" ? [...wires.ad].reverse() : wires.ad
  };
  for (const key of ["ale", "ad", "capture", "addr", "rd", "wr", "ready"]) {
    const color = colorsByWire[key];
    const points = directions[key];
    path(points, color, key === "ad" ? 3 : 1.8);
    if (key !== "ad" || (frame.ad && !frame.ale)) arrow(points, color);
    if (key === "capture" && frame.ale) {
      const addressOnAd = [wires.ad[0], ...points];
      path(addressOnAd, color, 2.8);
      pulse(addressOnAd, progress, color);
    } else if (frame.flow.includes(key)) pulse(points, progress, color);
  }

  text("Latched address →", 476, 58, {size: 11, color: colors.cyan});
  if (frame.ale) text("34h · address", 289, 144, {align: "center", color: colors.cyan, size: 13, mono: true});
  else text(frame.ad ? `${frame.ad} · data` : "no valid byte", 388, 143, {align: "center", color: colorsByWire.ad, mono: true, size: 14});
}

const modeColors = {
  canvas: "#101522", border: "#2c394f", wire: "#55667f",
  ink: "#eef0fa", muted: "#aab4c9",
  cyan: "#9eeaf2", lime: "#d3f7a5", lavender: "#dacaff"
};
const routes = {
  direct: {points: [[194, 131], [503, 131]], color: modeColors.cyan},
  status: {points: [[194, 131], [276, 131]], color: modeColors.cyan},
  read: {points: [[427, 131], [503, 131]], color: modeColors.lime},
  queue: {points: [[141, 179], [141, 231], [267, 231]], color: modeColors.lavender}
};
export const modeFrames = {
  min: [
    {action: "Set the mode pin high", why: "MN/MX# = 1 selects minimum mode. The CPU drives the control signals itself, so this wiring needs no 8288.", lit: ["cpu"], next: "Start read →"},
    {action: "CPU asserts RD#", why: "RD# goes low to request a read. M/IO = 1 says it is a memory read. The board uses both signals to control RAM.", lit: ["cpu", "memory"], route: "direct", next: "Replay ↻"}
  ],
  max: [
    {action: "Set the mode pin low", why: "MN/MX# = 0 selects maximum mode. The CPU gives the controller a status code for the bus operation.", lit: ["cpu"], next: "Send status →"},
    {action: "8086 sends status 101", why: "The bits on S2:S0 are 101 for a memory read. They tell the 8288 which command to produce.", lit: ["cpu", "controller"], route: "status", next: "Decode status →"},
    {action: "8288 asserts MRDC#", why: "The 8288 turns 101 into a low signal on MRDC#, the memory-read command the board sends to RAM.", lit: ["controller", "memory"], route: "read", next: "See what 8087 gets →"},
    {action: "8087 watches queue status", why: "QS1:QS0 tell the 8087 what the CPU’s instruction queue is doing. This is a separate path from the read command.", lit: ["cpu", "coprocessor"], route: "queue", next: "Replay ↻"}
  ]
};

export function drawMode(ctx, mode, current, progress) {
  const colors = modeColors;
  function label(text, x, y, color, size = 13, alignment = "left") {
    ctx.fillStyle = color;
    ctx.font = `600 ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = alignment;
    ctx.fillText(text, x, y);
  }

  function wire(route, active) {
    const points = route.points;
    const end = points.at(-1);
    ctx.beginPath();
    for (const [index, [x, y]] of points.entries()) {
      if (index) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.strokeStyle = active ? route.color : colors.wire;
    ctx.lineWidth = active ? 3 : 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(end[0] - 7, end[1] - 4);
    ctx.lineTo(end[0], end[1]);
    ctx.lineTo(end[0] - 7, end[1] + 4);
    ctx.stroke();
  }

  function chip(x, y, w, h, title, detail, tone, active) {
    ctx.fillStyle = active ? "#1e2b40" : "#182033";
    ctx.strokeStyle = active ? tone : colors.border;
    ctx.lineWidth = active ? 2 : 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();
    ctx.stroke();
    label(title, x + w / 2, y + h / 2 - 4, active ? tone : colors.ink, 17, "center");
    label(detail, x + w / 2, y + h / 2 + 17, colors.muted, 11, "center");
  }

  const {width, height} = modeSize;
  const lit = id => current.lit.includes(id);
  ctx.fillStyle = colors.canvas;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#25314a";
  for (let x = 12; x < width; x += 16) {
    for (let y = 12; y < height; y += 16) ctx.fillRect(x, y, 1, 1);
  }

  const maximum = mode === "max";
  label(`MN/MX# = ${maximum ? "0" : "1"}`, 41, 43, colors.lavender, 13);
  label(maximum ? "8086 → 8288 → RAM" : "8086 → RAM", 639, 43, colors.muted, 13, "right");
  if (maximum) {
    wire(routes.status, current.route === "status");
    wire(routes.read, current.route === "read");
    wire(routes.queue, current.route === "queue");
    label("S2:S0", 234, 116, colors.cyan, 12, "center");
    label("MRDC#", 467, 116, colors.lime, 12, "center");
    label("QS1:QS0", 194, 220, colors.lavender, 12, "center");
    chip(276, 84, 151, 95, "8288", "BUS CONTROLLER", colors.cyan, lit("controller"));
    chip(267, 201, 160, 62, "8087", "COPROCESSOR", colors.lavender, lit("coprocessor"));
  } else {
    wire(routes.direct, current.route === "direct");
    label("RD# + M/IO", 347, 116, colors.cyan, 13, "center");
  }
  chip(41, 84, 153, 95, "8086", "CPU", colors.cyan, lit("cpu"));
  chip(503, 84, 135, 95, "RAM", "MEMORY", colors.lime, lit("memory"));

  if (current.route) {
    const route = routes[current.route];
    const point = movingPoint(route.points, progress);
    if (point) {
      ctx.fillStyle = route.color;
      ctx.beginPath();
      ctx.arc(...point, 5, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
}
