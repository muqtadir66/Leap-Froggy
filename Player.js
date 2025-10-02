const JUMP_MAX_DISTANCE = 10;
const JUMP_MAX_HEIGHT = 5;

class Player {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.position = new THREE.Vector3(0, 1, 0);
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.isJumping = false;
        this.tongueAvailable = true;
        this.tongueDuration = 0;
        this.lastLaunchVector = new THREE.Vector3(0, 0, 0);
        this.previewTrajectory = null;
        this.landingMarker = null;

        this.mesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.5 * window.SCALE, 16, 16),
            new THREE.MeshLambertMaterial({ color: 0x00ff00 })
        );
        this.mesh.position.copy(this.position);
        this.scene.add(this.mesh);

        this.slingshot = { isDragging: false, startScreenPos: null, marker: null, line: null, originalCursor: null };
        this.tongue = null;

        this.setupControls();
        document.addEventListener('click', this.onClick.bind(this));
    }

    screenToGround(screenX, screenY) {
        const ndcX = (screenX / window.innerWidth) * 2 - 1;
        const ndcY = -(screenY / window.innerHeight) * 2 + 1;
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); // Ground plane at y=0
        const intersection = new THREE.Vector3();
        raycaster.ray.intersectPlane(plane, intersection);
        return intersection;
    }

    onClick(event) {
        if (this.slingshot.isDragging) return;
        this.attackTongue();
    }

    updateSlingshotVisual(screenX, screenY) {
        if (window.ui && typeof window.ui.updateSlingshotLine === 'function') {
            window.ui.updateSlingshotLine(screenX, screenY);
        }

        // Update trajectory preview and landing marker
        this.updateTrajectoryPreview(screenX, screenY);
    }

    clearSlingshotVisual() {
        if (window.ui && typeof window.ui.endSlingshot === 'function') {
            window.ui.endSlingshot();
        }
        this.clearTrajectoryPreview();
    }

    getScreenPosition(camera) {
        const vector = this.position.clone();
        vector.project(camera);
        const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-vector.y * 0.5 + 0.5) * window.innerHeight;
        return { x, y };
    }

    setupControls() {
        const canvas = document.getElementById('game-canvas');
        canvas.addEventListener('mousedown', this.onMouseDown.bind(this));
        canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
        canvas.addEventListener('mouseup', this.onMouseUp.bind(this));
        canvas.addEventListener('touchstart', this.onTouchStart.bind(this));
        canvas.addEventListener('touchmove', this.onTouchMove.bind(this));
        canvas.addEventListener('touchend', this.onTouchEnd.bind(this));
    }

    onMouseDown(event) {
        if (this.isJumping) return;
        this.slingshot.isDragging = true;
        this.slingshot.originalCursor = document.body.style.cursor;
        document.body.style.cursor = 'crosshair';
        this.slingshot.startScreenPos = new THREE.Vector2(event.clientX, event.clientY);
        if (window.ui && typeof window.ui.startSlingshot === 'function') {
            window.ui.startSlingshot(event.clientX, event.clientY);
        }
    }

    onMouseMove(event) {
        if (!this.slingshot.isDragging) return;
        this.updateSlingshotVisual(event.clientX, event.clientY);
    }

    onMouseUp(event) {
        if (!this.slingshot.isDragging) return;
        document.body.style.cursor = this.slingshot.originalCursor || '';
        this.clearSlingshotVisual();
        const endPos = new THREE.Vector2(event.clientX, event.clientY);
        this.launchWithSlingshot(this.slingshot.startScreenPos, endPos);
        this.slingshot.isDragging = false;
    }

    onTouchStart(event) {
        event.preventDefault();
        if (this.isJumping) return;
        this.slingshot.isDragging = true;
        const touch = event.touches[0];
        this.slingshot.startScreenPos = new THREE.Vector2(touch.clientX, touch.clientY);
        if (window.ui && typeof window.ui.startSlingshot === 'function') {
            window.ui.startSlingshot(touch.clientX, touch.clientY);
        }
    }

    onTouchMove(event) {
        event.preventDefault();
        if (!this.slingshot.isDragging) return;
        this.updateSlingshotVisual(event.touches[0].clientX, event.touches[0].clientY);
    }

    onTouchEnd(event) {
        event.preventDefault();
        if (!this.slingshot.isDragging) return;
        this.clearSlingshotVisual();
        const touch = event.changedTouches[0];
        const endPos = new THREE.Vector2(touch.clientX, touch.clientY);
        this.launchWithSlingshot(this.slingshot.startScreenPos, endPos);
        this.slingshot.isDragging = false;
    }

    launchWithSlingshot(start, end) {
        if (!start || !end) return;

        const dragVector = start.sub(end); // Vector from end to start (opposite of pull direction)
        const dragLength = dragVector.length();
        const dragDirection = dragVector.normalize();
        const strength = Math.min(dragLength / 50, 3); // Cap strength

        // Horizontal direction projected onto ground
        const horizDir = new THREE.Vector3(dragDirection.x, 0, dragDirection.y);
        if (horizDir.lengthSq() > 0) horizDir.normalize();

        // Base lift derived from pull strength
        const baseLift = strength * 0.3;
        const angleDeg = (typeof window.LAUNCH_ANGLE === 'number') ? window.LAUNCH_ANGLE : 45;
        const theta = angleDeg * Math.PI / 180;

        // Split base lift into vertical and forward components by angle
        const extraForward = baseLift * Math.cos(theta);
        const vertical = baseLift * Math.sin(theta);

        // Combine primary horizontal strength with forward component
        this.velocity.copy(horizDir).multiplyScalar(strength + extraForward);
        this.velocity.y = vertical;
        this.isJumping = true;

        // Track last launch vector for HUD
        this.lastLaunchVector = this.velocity.clone();

        // Clear preview after launching
        this.clearTrajectoryPreview();
    }

    update() {
        if (this.isJumping) {
            // Apply gravity
            this.velocity.y += window.GRAVITY;

            // Update position
            this.position.add(this.velocity);
            this.mesh.position.copy(this.position);

            // Check ground collision
            if (this.position.y <= 1) {
                this.position.y = 1;
                // Immediate stop on ground contact
                this.velocity.set(0, 0, 0);
                this.isJumping = false;
            }
        }

        // Update tongue
        if (this.tongue) {
            this.tongueDuration--;
            if (this.tongueDuration <= 0) {
                this.scene.remove(this.tongue);
                this.tongue = null;
                this.tongueAvailable = true;
            }
        }
    }

    attackTongue() {
        if (!this.tongueAvailable || this.tongue) return;

        this.tongueAvailable = false;
        this.tongueDuration = 60; // Frames

        const tongueMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 2, 8),
            new THREE.MeshLambertMaterial({ color: 0xff0000 })
        );
        tongueMesh.position.copy(this.position);
        tongueMesh.position.z += 1; // Extend forward
        this.scene.add(tongueMesh);
        this.tongue = tongueMesh;

        // TODO: Raycast for collectibles
    }

    reset() {
        this.position.set(0, 1, 0);
        this.velocity.set(0, 0, 0);
        this.isJumping = false;
        this.mesh.position.copy(this.position);
        this.lastLaunchVector = new THREE.Vector3(0, 0, 0);
        this.clearTrajectoryPreview();
    }

    updateTrajectoryPreview(screenX, screenY) {
        if (!this.slingshot || !this.slingshot.startScreenPos) return;
        const start = this.slingshot.startScreenPos.clone();
        const current = new THREE.Vector2(screenX, screenY);
        const dragVector = start.clone().sub(current);
        const dragLength = dragVector.length();
        if (dragLength === 0) { this.clearTrajectoryPreview(); return; }
        const dragDirection = dragVector.clone().normalize();
        const strength = Math.min(dragLength / 50, 3);

        const horizDir = new THREE.Vector3(dragDirection.x, 0, dragDirection.y);
        if (horizDir.lengthSq() > 0) horizDir.normalize();
        const baseLift = strength * 0.3;
        const angleDeg = (typeof window.LAUNCH_ANGLE === 'number') ? window.LAUNCH_ANGLE : 45;
        const theta = angleDeg * Math.PI / 180;
        const extraForward = baseLift * Math.cos(theta);
        const vertical = baseLift * Math.sin(theta);
        const initialVel = horizDir.multiplyScalar(strength + extraForward);
        initialVel.y = vertical;

        const g = (typeof window.GRAVITY === 'number') ? window.GRAVITY : -0.01;
        const startPos = this.position.clone();

        // Time to land solving y(t) = 1
        let tLand = 0;
        if (initialVel.y > 0 && g !== 0) {
            tLand = -2 * initialVel.y / g; // g is negative
            if (tLand < 0) tLand = 0;
        } else {
            tLand = 0;
        }

        const points = [];
        const steps = Math.max(5, Math.min(60, Math.floor(tLand / 0.02))); // ~50 fps sampling
        const totalSteps = tLand > 0 ? steps : 1;
        for (let i = 0; i <= totalSteps; i++) {
            const t = totalSteps === 0 ? 0 : (tLand * i / totalSteps);
            const p = new THREE.Vector3();
            p.x = startPos.x + initialVel.x * t;
            p.z = startPos.z + initialVel.z * t;
            p.y = startPos.y + initialVel.y * t + 0.5 * g * t * t;
            if (p.y < 1) p.y = 1; // clamp to ground for visualization
            points.push(p);
        }

        // Create or update dashed trajectory line
        if (!this.previewTrajectory) {
            const geom = new THREE.BufferGeometry().setFromPoints(points);
            const mat = new THREE.LineDashedMaterial({ color: 0x000000, dashSize: 0.5, gapSize: 0.3 });
            this.previewTrajectory = new THREE.Line(geom, mat);
            this.previewTrajectory.computeLineDistances();
            this.scene.add(this.previewTrajectory);
        } else {
            this.previewTrajectory.geometry.setFromPoints(points);
            this.previewTrajectory.computeLineDistances();
            this.previewTrajectory.geometry.attributes.position.needsUpdate = true;
        }

        // Landing marker
        const landPos = points[points.length - 1].clone();
        if (!this.landingMarker) {
            const ringGeom = new THREE.RingGeometry(0.35, 0.45, 32);
            const ringMat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
            this.landingMarker = new THREE.Mesh(ringGeom, ringMat);
            this.landingMarker.rotation.x = -Math.PI / 2;
            this.scene.add(this.landingMarker);
        }
        this.landingMarker.position.set(landPos.x, 1 + 0.01, landPos.z);
    }

    clearTrajectoryPreview() {
        if (this.previewTrajectory) {
            this.scene.remove(this.previewTrajectory);
            this.previewTrajectory.geometry.dispose?.();
            this.previewTrajectory.material.dispose?.();
            this.previewTrajectory = null;
        }
        if (this.landingMarker) {
            this.scene.remove(this.landingMarker);
            this.landingMarker.geometry.dispose?.();
            this.landingMarker.material.dispose?.();
            this.landingMarker = null;
        }
    }
}
