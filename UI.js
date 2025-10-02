class UI {
    constructor() {
        this.menuDiv = document.getElementById('menu');
        this.hudDiv = document.getElementById('hud');
        this.statusDiv = document.getElementById('hud-bottom');
        this.svg = document.getElementById('hud-svg');
        this.slingDot = null;
        this.slingLine = null;
    }

    showMenu() {
        this.menuDiv.innerHTML = `
            <h1>Leap Froggy</h1>
            <button class="menu-btn" onclick="window.ui.startGame()">Start Game</button>
        `;
        this.menuDiv.style.display = 'block';
        this.hudDiv.style.display = 'none';
        if (this.statusDiv) this.statusDiv.style.display = 'none';
    }

    startGame() {
        this.menuDiv.style.display = 'none';
        this.hudDiv.style.display = 'block';
        if (this.statusDiv) this.statusDiv.style.display = 'block';
        game.start();
    }

    updateHUD(score, collectibles) {
        this.hudDiv.innerHTML = `
            Score: ${score}<br>
            Collectibles: ${collectibles}
        `;
    }

    showCredits() {
        this.hudDiv.style.display = 'none';
        this.menuDiv.innerHTML = `
            <h1>Game Over!</h1>
            <p>Score: ${game.score}</p>
            <p>Collectibles: ${game.collectibles}</p>
            <button class="menu-btn" onclick="window.ui.startGame()">Play Again</button>
            <button class="menu-btn" onclick="window.ui.showMenu()">Back to Title</button>
        `;
        this.menuDiv.style.display = 'block';
        if (this.statusDiv) this.statusDiv.style.display = 'none';
    }

    updateStatus(playerPos, launchVec) {
        if (!this.statusDiv) return;
        const fmt = (n) => (typeof n === 'number' ? n.toFixed(2) : '0.00');
        const px = fmt(playerPos.x), py = fmt(playerPos.y), pz = fmt(playerPos.z);
        const vx = fmt(launchVec?.x || 0), vy = fmt(launchVec?.y || 0), vz = fmt(launchVec?.z || 0);
        this.statusDiv.innerHTML = `Player: X ${px} | Y ${py} | Z ${pz} &nbsp;&nbsp;|&nbsp;&nbsp; Launch: [${vx}, ${vy}, ${vz}]`;
    }

    startSlingshot(x, y) {
        if (!this.svg) return;
        if (!this.slingLine) {
            this.slingLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            this.slingLine.setAttribute('stroke', '#888');
            this.slingLine.setAttribute('stroke-width', '2');
            this.slingLine.setAttribute('stroke-linecap', 'round');
            this.svg.appendChild(this.slingLine);
        }
        if (!this.slingDot) {
            this.slingDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            this.slingDot.setAttribute('r', '8');
            this.slingDot.setAttribute('fill', '#888');
            this.svg.appendChild(this.slingDot);
        }
        this.slingDot.style.display = 'block';
        this.slingLine.style.display = 'block';
        this.slingDot.setAttribute('cx', String(x));
        this.slingDot.setAttribute('cy', String(y));
        this.slingLine.setAttribute('x1', String(x));
        this.slingLine.setAttribute('y1', String(y));
        this.slingLine.setAttribute('x2', String(x));
        this.slingLine.setAttribute('y2', String(y));
    }

    updateSlingshotLine(x, y) {
        if (!this.slingLine) return;
        this.slingLine.setAttribute('x2', String(x));
        this.slingLine.setAttribute('y2', String(y));
    }

    endSlingshot() {
        if (this.slingDot) this.slingDot.style.display = 'none';
        if (this.slingLine) this.slingLine.style.display = 'none';
    }
}
