const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const finalScoreElement = document.getElementById('finalScore');
const gameOverElement = document.getElementById('gameOver');
const controls_pause = document.getElementById('controls_pause');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const restartBtn = document.getElementById('restartBtn');
const restartNewBtn = document.getElementById('restartNewBtn');
const resumeBtn = document.getElementById('resumeBtn');
const volumeBtn = document.getElementById("volumeBtn");
const newHighScoreElement = document.getElementById('newHighScore');
const scoresListElement = document.getElementById('scoresList');

let gameState = {
    score: 0,
    lives: 3,
    level: 1,
    highScore: 0,
    isRunning: false,
    isPaused: false,
    lastTime: 0,
    meteorSpawnCounter: 0,
    meteorSpawnRate: 120,
    animationId: null
};

let player = null;
let meteors = [];
let explosions = [];
let particles = [];

const bgMusic = new Audio('sounds/music_bg.mp3');
bgMusic.loop = true;
bgMusic.preload = 'auto';
bgMusic.volume = 0.25;
let musicEnabled = true;

function playBackgroundMusic() {
    if (!musicEnabled) return;
    bgMusic.play().catch(() => {});
}

function pauseBackgroundMusic() {
    try { bgMusic.pause(); } catch(e) {}
}

function toggleMusic() {
    musicEnabled = !musicEnabled;
    volumeBtn.innerHTML = musicEnabled ? '<img src="imgs/volume_up.svg" alt="Activar Audio">' : '<img src="imgs/volume_off.svg" alt="Silenciar Audio">';
    if (musicEnabled) {
        bgMusic.volume = 0.25;
        playBackgroundMusic();
    } else {
        pauseBackgroundMusic();
    }
}

function resizeCanvas() {
    const container = canvas.parentElement;
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

class Player {
    constructor() {
        this.width = 50;
        this.height = 30;
        this.x = canvas.width / 2 - this.width / 2;
        this.y = canvas.height - this.height - 20;
        this.speed = 8;
        this.color = '#4a47a3';
        this.isMovingLeft = false;
        this.isMovingRight = false;
    }

    update() {
        if (this.isMovingLeft && this.x > 0) {
            this.x -= this.speed;
        }
        if (this.isMovingRight && this.x < canvas.width - this.width) {
            this.x += this.speed;
        }
    }

    draw() {
    // Cuerpo principal
    ctx.fillStyle = '#0077ff';
    ctx.beginPath();
    ctx.moveTo(this.x + this.width / 2, this.y); // punta
    ctx.lineTo(this.x + this.width, this.y + this.height); // esquina derecha
    ctx.lineTo(this.x + this.width * 0.75, this.y + this.height); // ala derecha
    ctx.lineTo(this.x + this.width * 0.75, this.y + this.height + 10); // ala derecha inferior
    ctx.lineTo(this.x + this.width * 0.25, this.y + this.height + 10); // ala izquierda inferior
    ctx.lineTo(this.x + this.width * 0.25, this.y + this.height); // ala izquierda
    ctx.lineTo(this.x, this.y + this.height); // esquina izquierda
    ctx.closePath();
    ctx.fill();

    // Ventanita
    ctx.fillStyle = '#a0e0ff';
    ctx.beginPath();
    ctx.arc(this.x + this.width / 2, this.y + this.height / 3, 6, 0, Math.PI * 2);
    ctx.fill();

 

    // Partículas del motor
    if (Math.random() > 0.7) {
        particles.push({
            x: this.x + this.width / 2,
            y: this.y + this.height + 10,
            size: Math.random() * 3 + 1,
            speedY: Math.random() * 3 + 2,
            color: '#ff8a00',
            life: 20
        });
    }
}

}

class Meteor {
    constructor() {
        this.size = Math.random() * 40 + 30;
        this.radius = this.size / 2;
        this.x = Math.random() * (canvas.width - this.size);
        this.y = -this.size;
        this.speedY = Math.random() * 3 + 1 + gameState.level * 0.5;
        this.speedX = (Math.random() - 0.5) * 2;
        this.rotation = 0;
        this.rotationSpeed = (Math.random() - 0.5) * 0.05;
        this.colorType = this.getRandomColorType();
    }

    getRandomColorType() {
        const colorTypes = [
            { name: "verde1", inner: '#9fcd', outer: '#43fd' },
            { name: "verde2", inner: '#8fbd', outer: '#32ed' },
            { name: "rojo1", inner: '#f9cd', outer: '#f43d' },
            { name: "rojo2", inner: '#e9bd', outer: '#e32d' },
            { name: "azul1", inner: '#9cfd', outer: '#39fd' },
            { name: "azul2", inner: '#8ced', outer: '#28ed' },
            { name: "naranja1", inner: '#fc9d', outer: '#f93d' },
            { name: "naranja2", inner: '#ec8d', outer: '#e82d' },
            { name: "purpura1", inner: '#c9fd', outer: '#93fd' },
            { name: "purpura2", inner: '#b9ed', outer: '#82ed' },
            { name: "amarillo1", inner: '#ffcd', outer: '#ff3d' },
            { name: "amarillo2", inner: '#eebd', outer: '#ee2d' }
        ];
        return colorTypes[Math.floor(Math.random() * colorTypes.length)];
    }

    draw() {
        ctx.save();
        ctx.translate(this.x + this.radius, this.y + this.radius);
        ctx.rotate(this.rotation);
        this.drawMeteorWithGradient();
        ctx.restore();
    }

    drawMeteorWithGradient() {
        const gradiente = ctx.createRadialGradient(
            -this.radius/4,
            -this.radius/4,
            this.radius * 0.3,
            0,
            0,
            this.radius * 1.1
        );
        gradiente.addColorStop(0, this.colorType.inner);
        gradiente.addColorStop(0.7, this.colorType.inner);
        gradiente.addColorStop(1, this.colorType.outer);
        ctx.fillStyle = gradiente;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, 2 * Math.PI);
        ctx.fill();
    }

    update() {
        this.y += this.speedY;
        this.x += this.speedX;
        this.rotation += this.rotationSpeed;
        if (this.x <= 0 || this.x >= canvas.width - this.size) {
            this.speedX *= -1;
        }
    }
}

class Explosion {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 30;
        this.life = 30;
        this.maxLife = 30;
    }

    update() {
        this.life--;
        this.size += 1;
    }

    draw() {
        const alpha = this.life / this.maxLife;
        const radius = this.size * (1 - alpha);
        ctx.fillStyle = `rgba(255, 138, 0, ${alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 5; i++) {
            if (Math.random() > 0.5) {
                const angle = Math.random() * Math.PI * 2;
                const distance = Math.random() * radius;
                const particleX = this.x + Math.cos(angle) * distance;
                const particleY = this.y + Math.sin(angle) * distance;
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
                ctx.beginPath();
                ctx.arc(particleX, particleY, 2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
}

function checkCollision(player, meteor) {
    return player.x < meteor.x + meteor.size &&
            player.x + player.width > meteor.x &&
            player.y < meteor.y + meteor.size &&
            player.y + player.height > meteor.y;
}

function initGame() {
    gameState.score = 0;
    gameState.lives = 3;
    gameState.level = 1;
    gameState.isRunning = true;
    gameState.isPaused = false;
    gameState.meteorSpawnCounter = 0;
    player = new Player();
    meteors = [];
    explosions = [];
    particles = [];
    gameOverElement.style.display = 'none';
    controls_pause.style.display = 'none';
    if (gameState.animationId) {
        cancelAnimationFrame(gameState.animationId);
    }
    gameState.lastTime = performance.now();
    gameState.animationId = requestAnimationFrame(gameLoop);
}

function updateGame(deltaTime) {
    if (!gameState.isRunning || gameState.isPaused) return;
    player.update();
    gameState.meteorSpawnCounter++;
    if (gameState.meteorSpawnCounter >= gameState.meteorSpawnRate) {
        meteors.push(new Meteor());
        gameState.meteorSpawnCounter = 0;
        gameState.meteorSpawnRate = Math.max(30, 120 - gameState.level * 10);
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
        meteors[i].update();
        if (checkCollision(player, meteors[i])) {
            explosions.push(new Explosion(
                meteors[i].x + meteors[i].size / 2,
                meteors[i].y + meteors[i].size / 2
            ));
            meteors.splice(i, 1);
            gameState.lives--;
            if (gameState.lives <= 0) {
                endGame();
                return;
            }
            continue;
        }
        if (meteors[i].y > canvas.height) {
            gameState.score += 5;
            meteors.splice(i, 1);
        }
    }
    for (let i = explosions.length - 1; i >= 0; i--) {
        explosions[i].update();
        if (explosions[i].life <= 0) {
            explosions.splice(i, 1);
        }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].y += particles[i].speedY;
        particles[i].life--;
        if (particles[i].life <= 0) {
            particles.splice(i, 1);
        }
    }
    if (gameState.score >= gameState.level * 100) {
        gameState.level++;
    }
}

function drawGame() {
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawStars();
    particles.forEach(particle => {
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
    });
    meteors.forEach(meteor => meteor.draw());
    explosions.forEach(explosion => explosion.draw());
    player.draw();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.font = '16px Arial';
    ctx.fillText(`Puntos: ${gameState.score}`, 10, 25);
    ctx.fillText(`Vidas: ${gameState.lives}`, 10, 50);
    ctx.fillText(`Nivel: ${gameState.level}`, 10, 75);
}

function drawStars() {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 100; i++) {
        const x = (i * 123) % canvas.width;
        const y = (i * 321) % canvas.height;
        const size = (i % 3) / 2;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }
}

function gameLoop(currentTime) {
    const deltaTime = currentTime - gameState.lastTime;
    gameState.lastTime = currentTime;
    updateGame(deltaTime);
    drawGame();
    if (gameState.isRunning) {
        gameState.animationId = requestAnimationFrame(gameLoop);
    }
}

function loadHighScore() {
    const savedHighScore = localStorage.getItem('galaxyDefenderHighScore');
    if (savedHighScore) {
        gameState.highScore = parseInt(savedHighScore);
    }
    loadHighScoresList();
}

function saveHighScore(score) {
    localStorage.setItem('galaxyDefenderHighScore', score.toString());
    saveToHighScoresList(score);
}

function loadHighScoresList() {
    const savedScores = localStorage.getItem('galaxyDefenderScores');
    let scores = [];
    if (savedScores) {
        scores = JSON.parse(savedScores);
    }
    scores.sort((a, b) => b - a);
    scoresListElement.innerHTML = '';
    for (let i = 0; i < Math.min(5, scores.length); i++) {
        const scoreItem = document.createElement('div');
        scoreItem.className = 'score-item';
        scoreItem.innerHTML = `
            <div>#${i + 1}</div>
            <div style="color: #ff8a00; font-weight: bold;">${scores[i]}</div>
        `;
        scoresListElement.appendChild(scoreItem);
    }
}

function saveToHighScoresList(score) {
    let scores = [];
    const savedScores = localStorage.getItem('galaxyDefenderScores');
    if (savedScores) {
        scores = JSON.parse(savedScores);
    }
    scores.push(score);
    scores.sort((a, b) => b - a);
    scores = scores.slice(0, 10);
    localStorage.setItem('galaxyDefenderScores', JSON.stringify(scores));
    loadHighScoresList();
}

function endGame() {
    gameState.isRunning = false;
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        saveHighScore(gameState.score);
        newHighScoreElement.style.display = 'block';
    } else {
        newHighScoreElement.style.display = 'none';
    }
    const savedScores = localStorage.getItem('galaxyDefenderScores');
    let scores = [];
    if (savedScores) {
        scores = JSON.parse(savedScores);
    }
    scores.sort((a, b) => b - a);
    if (scores.length < 10 || gameState.score > scores[scores.length - 1]) {
        saveToHighScoresList(gameState.score);
    }
    finalScoreElement.textContent = gameState.score;
    gameOverElement.style.display = 'block';
    cancelAnimationFrame(gameState.animationId);
    gameState.animationId = null;
}

document.addEventListener('keydown', (e) => {
    if (!gameState.isRunning || gameState.isPaused || !player) return;
    if (e.key === 'ArrowLeft') {
        player.isMovingLeft = true;
    } else if (e.key === 'ArrowRight') {
        player.isMovingRight = true;
    }
});

document.addEventListener('keyup', (e) => {
    if (!player) return;
    if (e.key === 'ArrowLeft') {
        player.isMovingLeft = false;
    } else if (e.key === 'ArrowRight') {
        player.isMovingRight = false;
    }
});

startBtn.addEventListener('click', () => {
    if (!gameState.isRunning) {
        if (musicEnabled) playBackgroundMusic();
        initGame();
        startBtn.style.display = 'none';
    }
});

pauseBtn.addEventListener('click', () => {
    if (gameState.isRunning && !gameState.isPaused) {
        gameState.isPaused = true;
        cancelAnimationFrame(gameState.animationId);
        controls_pause.style.display = 'block';
        pauseBackgroundMusic();
    }
});

resumeBtn.addEventListener('click', () => {
    if (gameState.isRunning && gameState.isPaused) {
        gameState.isPaused = false;
        gameState.lastTime = performance.now();
        gameState.animationId = requestAnimationFrame(gameLoop);
        controls_pause.style.display = 'none';
        if (musicEnabled) playBackgroundMusic();
    }
});

restartNewBtn.addEventListener('click', () => {
    initGame();
    controls_pause.style.display = 'none';
    if (musicEnabled) playBackgroundMusic();
});

restartBtn.addEventListener('click', () => {
    initGame();
    if (musicEnabled) playBackgroundMusic();
});

volumeBtn.addEventListener('click', toggleMusic);

window.addEventListener('load', () => {
    loadHighScore();
    player = new Player();
    drawGame();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.font = '24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('¡GALAXY DEFENDER!', canvas.width / 2, canvas.height / 2 - 50);
    ctx.font = '18px Arial';
    ctx.fillText('Usa las flechas izquierda y derecha para moverte', canvas.width / 2, canvas.height / 2);
    ctx.fillText('Presiona INICIAR JUEGO para comenzar', canvas.width / 2, canvas.height / 2 + 30);
    ctx.textAlign = 'left';
});
