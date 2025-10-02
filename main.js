window.GRAVITY = -0.01;
window.FRICTION = 0.98;
window.SCALE = 1;
window.LAUNCH_ANGLE = 45; // degrees
window.CAMERA_LOOK_OFFSET_Y = 3; // raises camera target so player sits lower on screen

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas });

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);

const camera = new THREE.PerspectiveCamera(75, canvas.clientWidth / canvas.clientHeight, 0.1, 1000);
camera.position.set(0, 5, 10);
camera.lookAt(0, 0, 0);

const game = new Game(scene, camera, renderer);
window.ui = new UI();
window.game = game;

let animationId;

function gameLoop() {
    game.update();
    renderer.render(scene, camera);
    animationId = requestAnimationFrame(gameLoop);
}

function resizeCanvas() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Debug panel: sliders + inputs + apply
const gravitySlider = document.getElementById('gravity-slider');
const frictionSlider = document.getElementById('friction-slider');
const scaleSlider = document.getElementById('scale-slider');
const angleSlider = document.getElementById('angle-slider');

const gravityInput = document.getElementById('gravity-input');
const frictionInput = document.getElementById('friction-input');
const scaleInput = document.getElementById('scale-input');
const angleInput = document.getElementById('angle-input');
const applyBtn = document.getElementById('apply-btn');

// Pending values (only applied when clicking the button)
const pending = {
    gravity: parseFloat(gravitySlider.value),
    friction: parseFloat(frictionSlider.value),
    scale: parseFloat(scaleSlider.value),
    angle: parseFloat(angleSlider.value)
};

// Initialize number inputs to match sliders
gravityInput.value = pending.gravity;
frictionInput.value = pending.friction;
scaleInput.value = pending.scale;
angleInput.value = pending.angle;

function clamp(val, min, max) {
    const n = parseFloat(val);
    if (Number.isNaN(n)) return min;
    return Math.min(max, Math.max(min, n));
}

function syncFromSlider(kind) {
    if (kind === 'gravity') {
        pending.gravity = parseFloat(gravitySlider.value);
        gravityInput.value = pending.gravity;
    } else if (kind === 'friction') {
        pending.friction = parseFloat(frictionSlider.value);
        frictionInput.value = pending.friction;
    } else if (kind === 'scale') {
        pending.scale = parseFloat(scaleSlider.value);
        scaleInput.value = pending.scale;
    } else if (kind === 'angle') {
        pending.angle = parseFloat(angleSlider.value);
        angleInput.value = pending.angle;
    }
}

function syncFromInput(kind) {
    if (kind === 'gravity') {
        const min = parseFloat(gravityInput.min), max = parseFloat(gravityInput.max);
        pending.gravity = clamp(gravityInput.value, min, max);
        gravityInput.value = pending.gravity;
        gravitySlider.value = pending.gravity;
    } else if (kind === 'friction') {
        const min = parseFloat(frictionInput.min), max = parseFloat(frictionInput.max);
        pending.friction = clamp(frictionInput.value, min, max);
        frictionInput.value = pending.friction;
        frictionSlider.value = pending.friction;
    } else if (kind === 'scale') {
        const min = parseFloat(scaleInput.min), max = parseFloat(scaleInput.max);
        pending.scale = clamp(scaleInput.value, min, max);
        scaleInput.value = pending.scale;
        scaleSlider.value = pending.scale;
    } else if (kind === 'angle') {
        const min = parseFloat(angleInput.min), max = parseFloat(angleInput.max);
        pending.angle = clamp(angleInput.value, min, max);
        angleInput.value = pending.angle;
        angleSlider.value = pending.angle;
    }
}

gravitySlider.addEventListener('input', () => syncFromSlider('gravity'));
frictionSlider.addEventListener('input', () => syncFromSlider('friction'));
scaleSlider.addEventListener('input', () => syncFromSlider('scale'));
angleSlider.addEventListener('input', () => syncFromSlider('angle'));

gravityInput.addEventListener('input', () => syncFromInput('gravity'));
frictionInput.addEventListener('input', () => syncFromInput('friction'));
scaleInput.addEventListener('input', () => syncFromInput('scale'));
angleInput.addEventListener('input', () => syncFromInput('angle'));

applyBtn.addEventListener('click', () => {
    window.GRAVITY = pending.gravity;
    window.FRICTION = pending.friction;
    window.SCALE = pending.scale;
    window.LAUNCH_ANGLE = pending.angle;
});

window.ui.showMenu();
gameLoop();
