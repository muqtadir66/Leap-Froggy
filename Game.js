class Game {
    constructor(scene, camera, renderer) {
        this.scene = scene;
        this.camera = camera;
        this.renderer = renderer;
        this.player = new Player(scene, camera);
        this.environment = new Environment(scene);
        this.isPlaying = false;
        this.score = 0;
        this.collectibles = 0;
    }

    start() {
        this.isPlaying = true;
        this.score = 0;
        this.collectibles = 0;
        this.player.reset();
        this.environment.reset();
    }

    update() {
        if (!this.isPlaying) return;

        this.player.update();
        this.camera.position.set(this.player.position.x, this.player.position.y + 5, this.player.position.z + 10);
        const lookOffsetY = (typeof window.CAMERA_LOOK_OFFSET_Y === 'number') ? window.CAMERA_LOOK_OFFSET_Y : 3;
        this.camera.lookAt(new THREE.Vector3(
            this.player.position.x,
            this.player.position.y + lookOffsetY,
            this.player.position.z
        ));

        // Update bottom HUD with player position and last launch vector
        if (window.ui && typeof window.ui.updateStatus === 'function') {
            window.ui.updateStatus(this.player.position, this.player.lastLaunchVector || {x:0,y:0,z:0});
        }

        // Removed always-on aim dot; the red dot now appears only
        // when the player starts dragging (handled in Player) and
        // disappears on release.

        // Check tongue collectibles
        const collectedTongue = this.environment.checkTongue(this.player.tongue);
        if (collectedTongue > 0) {
            this.collectibles += collectedTongue;
            this.score += collectedTongue * 10;
            window.ui.updateHUD(this.score, this.collectibles);
        }

        // Check collectibles
        const collected = this.environment.checkCollectibles(this.player.position);
        if (collected > 0) {
            this.collectibles += collected;
            this.score += collected * 10;
            window.ui.updateHUD(this.score, this.collectibles);
        }

        // Check hazards
        if (this.environment.checkHazards(this.player.position)) {
            this.gameOver();
        }
    }

    gameOver() {
        this.isPlaying = false;
        window.ui.showCredits();
    }

    reset() {
        this.start();
    }
}
