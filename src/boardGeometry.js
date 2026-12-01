export const boardView = {
  width: 584,
  height: 272,
  origin: [195, 47],
  scale: 1.24,
  yaw: 0.635,
  elevation: 0.49,
};
export const ink = { lime: "#c4f19b", cyan: "#9be7ec", violet: "#c6b5f5" };
export function project([x, z], height = 0) {
  const { origin, scale, yaw, elevation } = boardView;
  return [
    origin[0] + scale * (x * Math.cos(yaw) - z * Math.sin(yaw)),
    origin[1] +
      scale *
        ((x * Math.sin(yaw) + z * Math.cos(yaw)) * Math.sin(elevation) -
          height * Math.cos(elevation)),
  ];
}
export const outline = [
  [-5, 8],
  [3, 0],
  [365, 0],
  [374, 9],
  [374, 195],
  [366, 203],
  [3, 203],
  [-5, 195],
];
export const parts = [
  {
    x: 124,
    y: 17,
    w: 61,
    d: 28,
    height: 12,
    pins: 10,
    name: "74LS373",
    color: ink.violet,
  },
  {
    x: 21,
    y: 98,
    w: 92,
    d: 57,
    height: 15,
    pins: 20,
    name: "8088",
    color: ink.cyan,
  },
  {
    x: 248,
    y: 70,
    w: 68,
    d: 39,
    height: 12,
    pins: 12,
    name: "RAM",
    color: ink.lime,
  },
];
export const nets = {
  address: [
    [106, 119],
    [126, 119],
    [126, 69],
    [152, 69],
    [152, 44],
  ],
  held: [
    [184, 40],
    [208, 40],
    [208, 60],
    [268, 60],
    [268, 72],
  ],
  command: [
    [108, 145],
    [143, 145],
    [173, 115],
    [237, 115],
    [253, 99],
  ],
  data: [
    [105, 127],
    [133, 127],
    [154, 106],
    [226, 106],
    [250, 82],
  ],
  ready: [
    [110, 153],
    [169, 153],
    [200, 126],
    [239, 126],
    [261, 104],
  ],
};
export const routes = {
  T1: { net: "address", tone: ink.cyan },
  T2: { net: "command", tone: ink.violet },
  Tw1: { net: "ready", tone: ink.lime, reverse: true },
  T3: { net: "data", tone: ink.cyan, reverse: true },
};
