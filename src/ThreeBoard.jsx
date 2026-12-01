import { useEffect, useRef } from "react";
import {
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  EdgesGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { boardView, nets, outline, parts, routes } from "./boardGeometry.js";

function faceTexture(part) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = Math.round((512 * part.d) / part.w);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#242428";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#52525b";
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.fillStyle = part.color;
  ctx.beginPath();
  ctx.arc(29, 30, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font =
    "600 " + (part.name.length > 4 ? 68 : 89) + "px ui-monospace, monospace";
  ctx.fillText(part.name, canvas.width / 2, canvas.height / 2);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function buildBoard(scene) {
  const resources = new Set();
  function own(resource) {
    resources.add(resource);
    return resource;
  }
  const standard = (color, metalness = 0) =>
    own(new MeshStandardMaterial({ color, roughness: 0.68, metalness }));
  const flat = (color) => own(new MeshBasicMaterial({ color }));
  const silver = standard("#b9b9c2", 0.36);
  const resin = standard("#41414a", 0.08);
  const paths = new Map();
  const box = own(new BoxGeometry(1, 1, 1));
  function mesh(geometry, material, x, y, z, parent = scene) {
    const item = new Mesh(geometry, material);
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  function block(x, y, z, w, h, d, material, parent) {
    const node = mesh(box, material, x, y, z, parent);
    node.scale.set(w, h, d);
    return node;
  }
  function traces(points, material, width = 1.3, height = 0.6) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [u, v] = points[i];
      const node = block(
        (x + u) / 2,
        height,
        (z + v) / 2,
        Math.hypot(u - x, v - z) + 0.35,
        0.38,
        width,
        material,
      );
      node.rotation.y = -Math.atan2(v - z, u - x);
    }
  }
  const shape = new Shape(outline.map(([x, z]) => ({ x, y: -z })));
  const slab = own(
    new ExtrudeGeometry(shape, {
      depth: 4.5,
      bevelEnabled: true,
      bevelSegments: 1,
      steps: 1,
      bevelSize: 0.7,
      bevelThickness: 0.6,
    }),
  );
  slab.rotateX(-Math.PI / 2);
  mesh(slab, standard("#303037"), 0, -5, 0);
  const edging = own(new EdgesGeometry(slab, 25));
  const edge = new LineSegments(
    edging,
    own(new LineBasicMaterial({ color: "#52525b" })),
  );
  edge.position.y = -5;
  scene.add(edge);
  const muted = flat("#52525b");
  for (const offset of [-8, -4, 4, 8])
    traces(
      nets.data.map(([x, z]) => [x, z + offset]),
      muted,
      0.84,
    );
  for (const offset of [17, 23, 29, 35])
    traces(
      [
        [17, offset],
        [62, offset],
        [79, offset + 17],
        [99, offset + 17],
        [117, offset + 35],
      ],
      muted,
      0.85,
    );
  for (const offset of [0, 6, 12])
    traces(
      [
        [221, 151 + offset],
        [253, 151 + offset],
        [272, 132 + offset],
        [339, 132 + offset],
      ],
      muted,
      0.85,
    );
  const viaGeometry = own(new CylinderGeometry(1, 1, 1, 18));
  function disk(x, y, z, r, h, material) {
    const node = mesh(viaGeometry, material, x, y, z);
    node.scale.set(r, h, r);
  }
  const inside = flat("#18181b");
  for (const [x, z] of [
    [9, 13],
    [358, 13],
    [9, 189],
    [358, 189],
  ]) {
    disk(x, 0.1, z, 4.3, 1.2, silver);
    disk(x, 0.8, z, 2.7, 0.4, inside);
  }
  for (const [id, line] of Object.entries(nets)) {
    const material = flat("#62626c");
    paths.set(id, material);
    traces(line, material, 2.15, 1);
    for (const [x, z] of [line[0], line.at(-1)])
      disk(x, 1.1, z, 2, 0.6, material);
  }
  const dummy = new Object3D();
  const leads = [];
  for (const part of parts) {
    const { x, y: z, w, d, height: h, pins } = part;
    const group = new Group();
    scene.add(group);
    block(x + w / 2, h / 2 + 1, z + d / 2, w, h - 1, d, resin, group);
    block(
      x + w / 2,
      h - 0.35,
      z + d / 2,
      w - 1,
      2,
      d - 1,
      standard("#52525b"),
      group,
    );
    const face = mesh(
      own(new PlaneGeometry(w - 1, d - 1)),
      own(new MeshBasicMaterial({ map: own(faceTexture(part)) })),
      x + w / 2,
      h + 1.15,
      z + d / 2,
      group,
    );
    face.rotation.x = -Math.PI / 2;
    for (let i = 0; i < pins; i++) {
      const px = x + 5 + ((w - 10) * (i + 0.5)) / pins;
      for (const side of [-1, 1]) {
        const pz = side === 1 ? z + d : z;
        leads.push(
          [px, 2, pz + side * 3.6, 2.25, 2.4, 6.4],
          [px, 3.7, pz + side * 0.75, 2.25, 5, 2.2],
        );
      }
    }
  }
  const pins = new InstancedMesh(box, silver, leads.length);
  leads.forEach(([x, y, z, w, h, d], i) => {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    pins.setMatrixAt(i, dummy.matrix);
  });
  scene.add(pins);
  return {
    phase(id) {
      const active = routes[id];
      for (const [name, material] of paths)
        material.color.set(
          active?.net === name
            ? active.tone
            : name === "held" && id !== "T1"
              ? "#a1a1aa"
              : "#62626c",
        );
    },
    dispose() {
      pins.dispose();
      for (const r of resources) r.dispose();
    },
  };
}

export default function ThreeBoard({ phase, onReady }) {
  const canvas = useRef(null);
  const engine = useRef(null);
  useEffect(() => {
    const element = canvas.current;
    let renderer;
    try {
      renderer = new WebGLRenderer({
        canvas: element,
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const {
      origin: [ox, oy],
      width,
      height,
      scale,
      yaw,
      elevation,
    } = boardView;
    const camera = new OrthographicCamera(
      -ox / scale,
      (width - ox) / scale,
      oy / scale,
      (oy - height) / scale,
      0.1,
      2000,
    );
    camera.position
      .set(
        Math.sin(yaw) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(yaw) * Math.cos(elevation),
      )
      .multiplyScalar(900);
    camera.lookAt(new Vector3());
    const scene = new Scene();
    scene.add(new AmbientLight(0xffffff, 1.65));
    const light = new DirectionalLight(0xe7faff, 2.8);
    light.position.set(-150, 280, 150);
    scene.add(light);
    const board = buildBoard(scene);
    const render = () => renderer.render(scene, camera);
    function resize() {
      const { width, height } = element.getBoundingClientRect();
      if (width > 0 && height > 0) {
        renderer.setSize(width, height, false);
        render();
      }
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    const lost = () => onReady(false);
    const restored = () => {
      resize();
      onReady(true);
    };
    element.addEventListener("webglcontextlost", lost);
    element.addEventListener("webglcontextrestored", restored);
    engine.current = (id) => {
      board.phase(id);
      render();
    };
    resize();
    onReady(true);
    return () => {
      observer.disconnect();
      element.removeEventListener("webglcontextlost", lost);
      element.removeEventListener("webglcontextrestored", restored);
      engine.current = null;
      board.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [onReady]);
  useEffect(() => {
    engine.current?.(phase);
  }, [phase]);
  return <canvas ref={canvas} className="three-board" aria-hidden="true" />;
}
