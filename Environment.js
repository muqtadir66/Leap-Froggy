class Environment {
    constructor(scene) {
        this.scene = scene;
        this.collectibles = [];
        this.hazards = [];
        this.platforms = [];

        // Add lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(-10, 10, 5);
        scene.add(directionalLight);

        this.buildWorld();
    }

    buildWorld() {
        // Ground plane (3x wider, 10x longer)
        const groundWidth = 200 * 3;
        const groundLength = 200 * 10;
        const groundGeometry = new THREE.PlaneGeometry(groundWidth, groundLength);
        const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x228B22 });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = 0;
        this.scene.add(ground);

        // Grid lines covering the whole ground
        const gridSize = groundLength; // base size
        const gridDivisions = 100; // adjust density as needed
        const grid = new THREE.GridHelper(gridSize, gridDivisions, 0x000000, 0x333333);
        // Scale X so it spans the full ground width
        grid.scale.set(groundWidth / gridSize, 1, 1);
        grid.position.y = 0.01; // Just above ground
        grid.material.opacity = 0.3;
        grid.material.transparent = true;
        this.scene.add(grid);

        // Platforms
        this.platforms = [];
        // First platform (original size)
        const platform1 = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 2), new THREE.MeshLambertMaterial({ color: 0xD2691E }));
        platform1.position.set(0, 1.25, 5);
        this.scene.add(platform1);
        this.platforms.push(platform1);

        // Second platform
        const platform2 = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 2), new THREE.MeshLambertMaterial({ color: 0xD2691E }));
        platform2.position.set(0, 1.25, 10);
        this.scene.add(platform2);
        this.platforms.push(platform2);

        // Hazards - pit (remove ground section)
        // For simplicity, a cube obstacle
        const hazard = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshLambertMaterial({ color: 0xff0000 }));
        hazard.position.set(0, 1, 15);
        this.scene.add(hazard);
        this.hazards.push({ mesh: hazard, type: 'obstacle' });

        // Collectibles removed per request (yellow orbs)
        this.collectibles = [];
    }

    checkCollectibles(playerPos) {
        let collected = 0;
        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const collectible = this.collectibles[i];
            const dist = playerPos.distanceTo(collectible.position);
            if (dist < 1) { // Collection radius
                this.scene.remove(collectible);
                this.collectibles.splice(i, 1);
                collected++;
            }
        }
        return collected;
    }

    checkHazards(playerPos) {
        for (const hazard of this.hazards) {
            if (hazard.type === 'obstacle') {
                const dist = playerPos.distanceTo(hazard.mesh.position);
                if (dist < 1) {
                    return true;
                }
            }
        }
        return false;
    }

    checkTongue(tongueMesh) {
        if (!tongueMesh) return 0;
        let collected = 0;
        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const collectible = this.collectibles[i];
            const dist = collectible.position.distanceTo(tongueMesh.position);
            if (dist < 1.5) { // Tongue collection radius
                this.scene.remove(collectible);
                this.collectibles.splice(i, 1);
                collected++;
            }
        }
        return collected;
    }

    reset() {
        // Remove existing collectibles from scene if not already removed
        this.collectibles.forEach(c => this.scene.remove(c));
        this.buildWorld();
    }
}
