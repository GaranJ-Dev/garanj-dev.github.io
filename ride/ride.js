import * as THREE from './vendor/three.module.js';

const canvas = document.getElementById('board');
let renderer;
try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (error) {
    // No 3D support: show everything as a normal page.
    document.documentElement.classList.add('no-3d');
    throw error;
}

// Same colors as the main site
const BG = 0x1c2024, TEAL = 0x4a8c8c, DARK = 0x2f4f4f, ORANGE = 0xff6347;

const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 15, 70);
const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 200);

// A path made of straight traces with rounded corners, like a circuit board.
// Each point is [x, z].
function trace(points, radius = 4) {
    const path = new THREE.CurvePath();
    const v = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
    let start = v[0];
    for (let i = 1; i < v.length - 1; i++) {
        const before = v[i].clone().addScaledVector(v[i - 1].clone().sub(v[i]).normalize(), radius);
        const after = v[i].clone().addScaledVector(v[i + 1].clone().sub(v[i]).normalize(), radius);
        path.add(new THREE.LineCurve3(start, before));
        path.add(new THREE.QuadraticBezierCurve3(before, v[i], after));
        start = after;
    }
    path.add(new THREE.LineCurve3(start, v[v.length - 1]));
    return path;
}

// Both routes share the start and end, and split at the fork.
const start = [[0, 0], [0, -40], [20, -40], [20, -80], [0, -80], [0, -120]];
const end = [[0, -185], [0, -220]];
const routes = {
    projects: trace([...start, [-24, -120], [-24, -185], ...end]),
    skills: trace([...start, [24, -120], [24, -185], ...end]),
};
let route = 'projects';

// Glowing traces
for (const path of Object.values(routes)) {
    const length = path.getLength();
    const line = new THREE.TubeGeometry(path, Math.ceil(length * 3), 0.12, 6);
    const mesh = new THREE.Mesh(line, new THREE.MeshBasicMaterial({ color: ORANGE }));
    mesh.position.y = -0.6;
    scene.add(mesh);
}

// Maze walls: chips along both sides, never on top of a path
const samples = Object.values(routes).flatMap((path) => path.getSpacedPoints(500));
const box = new THREE.BoxGeometry(1, 1, 1);
const edges = new THREE.EdgesGeometry(box);
const chip = new THREE.MeshBasicMaterial({ color: DARK });
const outline = new THREE.LineBasicMaterial({ color: TEAL });

function addChip(x, z, w, h, d) {
    const mesh = new THREE.Mesh(box, chip);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, h / 2 - 1, z);
    mesh.add(new THREE.LineSegments(edges, outline));
    scene.add(mesh);
}

for (let x = -42; x <= 42; x += 4) {
    for (let z = 12; z >= -240; z -= 4) {
        const gap = Math.min(...samples.map((p) => Math.hypot(p.x - x, p.z - z)));
        if (gap > 3.6 && gap < 13) {
            const n = Math.abs(Math.sin(x * 12.9 + z * 78.2));
            addChip(x, z, 3, 1.5 + n * 3.5, 3);
        }
    }
}

const floor = new THREE.GridHelper(600, 150, DARK, DARK);
floor.position.y = -1;
scene.add(floor);

// The ball of energy
function glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, 'rgba(255,255,255,1)');
    fade.addColorStop(0.25, 'rgba(255,99,71,0.9)');
    fade.addColorStop(1, 'rgba(255,99,71,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
}
const glow = glowTexture();
function spark(size) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glow, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    sprite.scale.setScalar(size);
    scene.add(sprite);
    return sprite;
}
const ball = spark(1.1);
const tail = Array.from({ length: 14 }, (_, i) => spark(0.6 - i * 0.04));

// Scroll = distance travelled
const panels = [...document.querySelectorAll('.panel')];
const fill = document.getElementById('fill');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let progress = 0;
// Arriving here counts as having seen the popup on the main site
try { sessionStorage.setItem('boostSeen', 'yes'); } catch {}

function target() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return Math.min(1, Math.max(0, window.scrollY / max));
}

function updatePanels() {
    for (const panel of panels) {
        const { from, to, route: only } = panel.dataset;
        const inRange = progress >= Number(from) && progress <= Number(to);
        panel.classList.toggle('show', inRange && (!only || only === route));
    }
    fill.style.width = `${progress * 100}%`;
}

// Where is a given scroll amount on the current route?
// The ball stays a little ahead of the camera.
const at = (t) => routes[route].getPointAt(Math.min(1, Math.max(0, t)));

function frame(time) {
    progress += (target() - progress) * (calm ? 1 : 0.08);
    const t = progress * 0.95;
    const length = routes[route].getLength();
    const step = (distance) => distance / length;

    const eye = at(t);
    camera.position.set(eye.x, 1.3, eye.z);
    const ahead = at(t + step(window.innerWidth < 700 ? 5 : 8));
    camera.lookAt(ahead.x, 0, ahead.z);

    ball.position.copy(at(t + step(4)));
    ball.scale.setScalar(1.1 + (calm ? 0 : Math.sin(time / 120) * 0.12));
    tail.forEach((s, i) => s.position.copy(at(t + step(4 - (i + 1) * 0.18))));

    updatePanels();
    renderer.render(scene, camera);
}

function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
renderer.setAnimationLoop(frame);

// The fork
function choose(name) {
    route = name;
    for (const key of Object.keys(routes)) {
        document.getElementById(`go-${key}`).setAttribute('aria-pressed', String(key === name));
    }
    window.gtag?.('event', 'ride_fork', { choice: name });
}
document.getElementById('go-projects').addEventListener('click', () => choose('projects'));
document.getElementById('go-skills').addEventListener('click', () => choose('skills'));
window.addEventListener('keydown', (e) => {
    // Only at the fork, so switching never teleports the rider
    if (!document.getElementById('fork').classList.contains('show')) return;
    if (e.key === 'ArrowLeft') choose('projects');
    if (e.key === 'ArrowRight') choose('skills');
});
document.getElementById('again').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
