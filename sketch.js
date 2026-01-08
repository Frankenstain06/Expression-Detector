/**
 * ChromaFlow - Main Visual Engine (p5.js)
 * Creates emotion-driven particle systems, flow fields, and visualizations
 */

// ============================================
// GLOBAL VARIABLES
// ============================================

// Core systems
let emotionDetector;
let soundEngine;

// State
let isRunning = false;
let isInitialized = false;

// Current emotion data
let currentEmotions = {
    happy: 0,
    sad: 0,
    angry: 0,
    surprised: 0,
    fearful: 0,
    neutral: 1
};
let dominantEmotion = 'neutral';
let emotionIntensity = 0;

// Visual elements
let particles = [];
let flowField = [];
let waves = [];
let geometricShapes = [];

// Settings
let settings = {
    particleCount: 200,
    trailLength: 20,
    sensitivity: 5,
    visualMode: 'particles',
    colorPalette: 'neon'
};

// Color palettes
const colorPalettes = {
    neon: {
        happy: [[255, 217, 61], [255, 200, 87], [255, 183, 77]],
        sad: [[74, 144, 217], [100, 149, 237], [65, 105, 225]],
        angry: [[231, 76, 60], [255, 99, 71], [220, 20, 60]],
        surprised: [[255, 110, 199], [255, 105, 180], [219, 112, 147]],
        fearful: [[155, 89, 182], [138, 43, 226], [148, 0, 211]],
        neutral: [[149, 165, 166], [176, 190, 197], [144, 164, 174]],
        background: [10, 10, 15]
    },
    sunset: {
        happy: [[255, 183, 77], [255, 140, 66], [255, 107, 107]],
        sad: [[100, 100, 140], [80, 80, 120], [60, 60, 100]],
        angry: [[220, 20, 60], [178, 34, 34], [139, 0, 0]],
        surprised: [[255, 127, 80], [255, 99, 71], [255, 69, 0]],
        fearful: [[139, 69, 19], [160, 82, 45], [128, 0, 0]],
        neutral: [[210, 180, 140], [188, 143, 143], [205, 133, 63]],
        background: [25, 15, 20]
    },
    ocean: {
        happy: [[0, 210, 211], [72, 219, 251], [116, 185, 255]],
        sad: [[0, 91, 150], [0, 119, 182], [0, 150, 199]],
        angry: [[0, 168, 150], [0, 128, 128], [32, 178, 170]],
        surprised: [[127, 255, 212], [64, 224, 208], [0, 255, 255]],
        fearful: [[0, 51, 102], [25, 25, 112], [0, 0, 128]],
        neutral: [[119, 136, 153], [176, 196, 222], [135, 206, 235]],
        background: [5, 15, 30]
    },
    forest: {
        happy: [[167, 243, 208], [110, 231, 183], [52, 211, 153]],
        sad: [[34, 139, 34], [46, 139, 87], [60, 179, 113]],
        angry: [[128, 128, 0], [107, 142, 35], [85, 107, 47]],
        surprised: [[144, 238, 144], [152, 251, 152], [127, 255, 0]],
        fearful: [[47, 79, 79], [0, 100, 0], [34, 139, 34]],
        neutral: [[143, 188, 143], [154, 205, 50], [107, 142, 35]],
        background: [10, 20, 15]
    },
    cosmic: {
        happy: [[255, 110, 199], [255, 182, 193], [255, 105, 180]],
        sad: [[75, 0, 130], [72, 61, 139], [106, 90, 205]],
        angry: [[199, 21, 133], [255, 20, 147], [219, 112, 147]],
        surprised: [[186, 85, 211], [238, 130, 238], [218, 112, 214]],
        fearful: [[48, 25, 52], [25, 25, 112], [72, 61, 139]],
        neutral: [[147, 112, 219], [138, 43, 226], [153, 50, 204]],
        background: [15, 10, 25]
    }
};

// Flow field settings
let flowCols, flowRows;
let flowScale = 20;
let flowZoff = 0;

// UI Elements
let ui = {};

// ============================================
// P5.JS SETUP
// ============================================

function setup() {
    // Create canvas
    const canvas = createCanvas(windowWidth, windowHeight);
    canvas.parent('canvas-container');
    
    // Initialize flow field grid
    flowCols = floor(width / flowScale);
    flowRows = floor(height / flowScale);
    flowField = new Array(flowCols * flowRows);
    
    // Cache UI elements
    cacheUIElements();
    
    // Bind UI events
    bindUIEvents();
    
    // Initialize systems
    initializeSystems();
    
    // Set drawing modes
    colorMode(RGB, 255, 255, 255, 1);
    
    console.log('ChromaFlow: p5.js setup complete');
}

// ============================================
// INITIALIZATION
// ============================================

function cacheUIElements() {
    ui = {
        loadingScreen: document.getElementById('loading-screen'),
        loadProgress: document.getElementById('load-progress'),
        loadingText: document.querySelector('.loading-text'),
        startBtn: document.getElementById('start-btn'),
        stopBtn: document.getElementById('stop-btn'),
        statusDot: document.getElementById('status-dot'),
        statusText: document.getElementById('status-text'),
        emotionIcon: document.getElementById('emotion-icon'),
        emotionName: document.getElementById('emotion-name'),
        confidenceFill: document.getElementById('confidence-fill'),
        confidenceValue: document.getElementById('confidence-value'),
        emotionBars: document.getElementById('emotion-bars'),
        soundToggle: document.getElementById('sound-toggle'),
        volumeSlider: document.getElementById('volume-slider'),
        volumeValue: document.getElementById('volume-value'),
        particleCount: document.getElementById('particle-count'),
        particleValue: document.getElementById('particle-value'),
        trailLength: document.getElementById('trail-length'),
        trailValue: document.getElementById('trail-value'),
        sensitivity: document.getElementById('sensitivity'),
        sensitivityValue: document.getElementById('sensitivity-value'),
        controlPanel: document.getElementById('control-panel'),
        togglePanel: document.getElementById('toggle-panel'),
        infoBtn: document.getElementById('info-btn'),
        infoModal: document.getElementById('info-modal'),
        closeModal: document.getElementById('close-modal'),
        webcamPreview: document.getElementById('webcam-preview'),
        togglePreview: document.getElementById('toggle-preview')
    };
}

function bindUIEvents() {
    // Start/Stop buttons
    ui.startBtn.addEventListener('click', startExperience);
    ui.stopBtn.addEventListener('click', stopExperience);
    
    // Sound controls
    ui.soundToggle.addEventListener('click', toggleSound);
    ui.volumeSlider.addEventListener('input', (e) => {
        const value = e.target.value / 100;
        soundEngine.setVolume(value);
        ui.volumeValue.textContent = `${e.target.value}%`;
    });
    
    // Settings sliders
    ui.particleCount.addEventListener('input', (e) => {
        settings.particleCount = parseInt(e.target.value);
        ui.particleValue.textContent = e.target.value;
        adjustParticleCount();
    });
    
    ui.trailLength.addEventListener('input', (e) => {
        settings.trailLength = parseInt(e.target.value);
        ui.trailValue.textContent = e.target.value;
    });
    
    ui.sensitivity.addEventListener('input', (e) => {
        settings.sensitivity = parseInt(e.target.value);
        ui.sensitivityValue.textContent = e.target.value;
    });
    
    // Panel toggle
    ui.togglePanel.addEventListener('click', () => {
        ui.controlPanel.classList.toggle('collapsed');
    });
    
    // Webcam preview toggle
    ui.togglePreview.addEventListener('click', () => {
        ui.webcamPreview.classList.toggle('hidden');
    });
    
    // Info modal
    ui.infoBtn.addEventListener('click', () => {
        ui.infoModal.classList.remove('hidden');
    });
    
    ui.closeModal.addEventListener('click', () => {
        ui.infoModal.classList.add('hidden');
    });
    
    ui.infoModal.addEventListener('click', (e) => {
        if (e.target === ui.infoModal) {
            ui.infoModal.classList.add('hidden');
        }
    });
    
    // Palette buttons
    document.querySelectorAll('.palette-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.palette-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            settings.colorPalette = btn.dataset.palette;
        });
    });
    
    // Mode buttons
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            settings.visualMode = btn.dataset.mode;
        });
    });
}

async function initializeSystems() {
    try {
        // Create instances
        emotionDetector = new EmotionDetector();
        soundEngine = new SoundEngine();
        
        // Set up emotion detector callbacks
        emotionDetector.onLoadProgress = (percent, message) => {
            ui.loadProgress.style.width = `${percent}%`;
            ui.loadingText.textContent = message;
        };
        
        emotionDetector.onEmotionUpdate = (emotions, dominant, confidence) => {
            updateEmotionState(emotions, dominant, confidence);
        };
        
        emotionDetector.onFaceDetected = () => {
            console.log('Face detected');
        };
        
        emotionDetector.onFaceLost = () => {
            console.log('Face lost');
        };
        
        // Load emotion detection models
        await emotionDetector.loadModels();
        
        // Initialize webcam
        await emotionDetector.initWebcam();
        
        // Initialize sound engine
        await soundEngine.init();
        
        // Hide loading screen
        setTimeout(() => {
            ui.loadingScreen.classList.add('hidden');
            ui.startBtn.disabled = false;
            updateStatus('ready', 'Ready');
        }, 500);
        
        isInitialized = true;
        console.log('ChromaFlow: All systems initialized');
        
    } catch (error) {
        console.error('ChromaFlow: Initialization failed', error);
        ui.loadingText.textContent = 'Error: ' + error.message;
        updateStatus('error', 'Error');
    }
}

// ============================================
// EXPERIENCE CONTROL
// ============================================

function startExperience() {
    if (!isInitialized || isRunning) return;
    
    isRunning = true;
    
    // Start systems
    emotionDetector.start();
    soundEngine.start();
    
    // Initialize particles
    initializeParticles();
    
    // Update UI
    ui.startBtn.disabled = true;
    ui.stopBtn.disabled = false;
    updateStatus('active', 'Running');
    
    console.log('ChromaFlow: Experience started');
}

function stopExperience() {
    if (!isRunning) return;
    
    isRunning = false;
    
    // Stop systems
    emotionDetector.stop();
    soundEngine.stop();
    
    // Update UI
    ui.startBtn.disabled = false;
    ui.stopBtn.disabled = true;
    updateStatus('ready', 'Ready');
    
    console.log('ChromaFlow: Experience stopped');
}

function toggleSound() {
    const isMuted = soundEngine.toggleMute();
    
    if (isMuted) {
        ui.soundToggle.classList.remove('active');
        ui.soundToggle.querySelector('.icon-on').style.display = 'none';
        ui.soundToggle.querySelector('.icon-off').style.display = 'block';
    } else {
        ui.soundToggle.classList.add('active');
        ui.soundToggle.querySelector('.icon-on').style.display = 'block';
        ui.soundToggle.querySelector('.icon-off').style.display = 'none';
    }
}

// ============================================
// STATE UPDATES
// ============================================

function updateEmotionState(emotions, dominant, confidence) {
    currentEmotions = emotions;
    dominantEmotion = dominant;
    emotionIntensity = confidence;
    
    // Update sound engine
    soundEngine.setEmotion(dominant, confidence);
    
    // Update UI
    updateEmotionUI(emotions, dominant, confidence);
    
    // Trigger visual burst on high intensity
    if (confidence > 0.8 && Math.random() < 0.1) {
        triggerEmotionBurst();
    }
}

function updateEmotionUI(emotions, dominant, confidence) {
    // Update main emotion display
    const emotionIcons = {
        happy: '😊',
        sad: '😢',
        angry: '😠',
        surprised: '😲',
        fearful: '😨',
        disgusted: '🤢',
        neutral: '😐'
    };
    
    ui.emotionIcon.textContent = emotionIcons[dominant] || '😐';
    ui.emotionName.textContent = dominant.charAt(0).toUpperCase() + dominant.slice(1);
    
    // Update confidence bar
    const confidencePercent = Math.round(confidence * 100);
    ui.confidenceFill.style.width = `${confidencePercent}%`;
    ui.confidenceValue.textContent = `${confidencePercent}%`;
    
    // Color the confidence bar based on emotion
    const palette = colorPalettes[settings.colorPalette];
    const colors = palette[dominant] || palette.neutral;
    const [r, g, b] = colors[0];
    ui.confidenceFill.style.background = `rgb(${r}, ${g}, ${b})`;
    
    // Update emotion bars
    const barItems = ui.emotionBars.querySelectorAll('.emotion-bar-item');
    barItems.forEach(item => {
        const emotion = item.dataset.emotion;
        const value = emotions[emotion] || 0;
        const percent = Math.round(value * 100);
        
        const fill = item.querySelector('.bar-fill');
        const valueSpan = item.querySelector('.bar-value');
        
        fill.style.width = `${percent}%`;
        valueSpan.textContent = `${percent}%`;
    });
}

function updateStatus(state, text) {
    ui.statusText.textContent = text;
    ui.statusDot.classList.remove('active', 'error');
    
    if (state === 'active') {
        ui.statusDot.classList.add('active');
    } else if (state === 'error') {
        ui.statusDot.classList.add('error');
    }
}

// ============================================
// PARTICLE SYSTEM
// ============================================

function initializeParticles() {
    particles = [];
    for (let i = 0; i < settings.particleCount; i++) {
        particles.push(createParticle());
    }
}

function createParticle() {
    return {
        x: random(width),
        y: random(height),
        vx: 0,
        vy: 0,
        history: [],
        maxHistory: settings.trailLength,
        size: random(2, 6),
        emotion: dominantEmotion,
        alpha: random(0.5, 1)
    };
}

function adjustParticleCount() {
    const diff = settings.particleCount - particles.length;
    
    if (diff > 0) {
        // Add particles
        for (let i = 0; i < diff; i++) {
            particles.push(createParticle());
        }
    } else if (diff < 0) {
        // Remove particles
        particles = particles.slice(0, settings.particleCount);
    }
}

function updateParticle(p, index) {
    // Get flow field angle at particle position
    const col = floor(p.x / flowScale);
    const row = floor(p.y / flowScale);
    const fieldIndex = col + row * flowCols;
    
    if (fieldIndex >= 0 && fieldIndex < flowField.length) {
        const angle = flowField[fieldIndex];
        const force = settings.sensitivity * 0.1;
        
        p.vx += cos(angle) * force;
        p.vy += sin(angle) * force;
    }
    
    // Add emotion-based behavior
    const emotionForce = emotionIntensity * settings.sensitivity * 0.05;
    
    switch (dominantEmotion) {
        case 'happy':
            // Upward, bouncy movement
            p.vy -= emotionForce * 0.5;
            p.vx += sin(frameCount * 0.1 + index) * emotionForce;
            break;
        case 'sad':
            // Slow, downward drift
            p.vy += emotionForce * 0.3;
            p.vx *= 0.98;
            break;
        case 'angry':
            // Chaotic, fast movement
            p.vx += random(-1, 1) * emotionForce * 2;
            p.vy += random(-1, 1) * emotionForce * 2;
            break;
        case 'surprised':
            // Explosive outward
            const centerX = width / 2;
            const centerY = height / 2;
            const dx = p.x - centerX;
            const dy = p.y - centerY;
            const dist = sqrt(dx * dx + dy * dy);
            if (dist > 0) {
                p.vx += (dx / dist) * emotionForce;
                p.vy += (dy / dist) * emotionForce;
            }
            break;
        case 'fearful':
            // Trembling, clustered
            p.vx += sin(frameCount * 0.5 + index * 0.1) * emotionForce;
            p.vy += cos(frameCount * 0.5 + index * 0.1) * emotionForce;
            break;
        default:
            // Neutral - gentle drift
            p.vx += sin(frameCount * 0.02 + index * 0.01) * emotionForce * 0.5;
            p.vy += cos(frameCount * 0.02 + index * 0.01) * emotionForce * 0.5;
    }
    
    // Apply velocity limits
    const maxSpeed = 5 + emotionIntensity * 5;
    const speed = sqrt(p.vx * p.vx + p.vy * p.vy);
    if (speed > maxSpeed) {
        p.vx = (p.vx / speed) * maxSpeed;
        p.vy = (p.vy / speed) * maxSpeed;
    }
    
    // Apply friction
    p.vx *= 0.99;
    p.vy *= 0.99;
    
    // Update position
    p.x += p.vx;
    p.y += p.vy;
    
    // Wrap around edges
    if (p.x < 0) p.x = width;
    if (p.x > width) p.x = 0;
    if (p.y < 0) p.y = height;
    if (p.y > height) p.y = 0;
    
    // Store history for trails
    p.history.push({ x: p.x, y: p.y });
    if (p.history.length > p.maxHistory) {
        p.history.shift();
    }
    
    // Update particle's emotion assignment occasionally
    if (random() < 0.01) {
        p.emotion = dominantEmotion;
    }
}

function drawParticle(p) {
    const palette = colorPalettes[settings.colorPalette];
    const colors = palette[p.emotion] || palette.neutral;
    const color = colors[floor(random(colors.length))];
    
    // Draw trail
    if (p.history.length > 1) {
        noFill();
        beginShape();
        for (let i = 0; i < p.history.length; i++) {
            const pos = p.history[i];
            const alpha = map(i, 0, p.history.length, 0, p.alpha * 0.5);
            stroke(color[0], color[1], color[2], alpha);
            strokeWeight(map(i, 0, p.history.length, 0.5, p.size));
            vertex(pos.x, pos.y);
        }
        endShape();
    }
    
    // Draw particle
    noStroke();
    const glowSize = p.size * (1 + emotionIntensity);
    
    // Glow
    for (let r = glowSize * 2; r > 0; r -= glowSize / 3) {
        const glowAlpha = map(r, 0, glowSize * 2, p.alpha * 0.3, 0);
        fill(color[0], color[1], color[2], glowAlpha);
        ellipse(p.x, p.y, r, r);
    }
    
    // Core
    fill(color[0], color[1], color[2], p.alpha);
    ellipse(p.x, p.y, p.size, p.size);
}

// ============================================
// FLOW FIELD
// ============================================

function updateFlowField() {
    let yoff = 0;
    
    for (let y = 0; y < flowRows; y++) {
        let xoff = 0;
        for (let x = 0; x < flowCols; x++) {
            const index = x + y * flowCols;
            
            // Base noise angle
            let angle = noise(xoff, yoff, flowZoff) * TWO_PI * 2;
            
            // Add emotion influence
            switch (dominantEmotion) {
                case 'happy':
                    angle += sin(frameCount * 0.05) * 0.5;
                    break;
                case 'sad':
                    angle = PI / 2 + noise(xoff, yoff) * 0.5; // Downward bias
                    break;
                case 'angry':
                    angle += random(-PI, PI) * emotionIntensity * 0.3;
                    break;
                case 'surprised':
                    // Radial from center
                    const cx = x - flowCols / 2;
                    const cy = y - flowRows / 2;
                    angle = atan2(cy, cx) + noise(xoff, yoff, flowZoff) * PI;
                    break;
                case 'fearful':
                    angle += sin(frameCount * 0.2 + x * 0.1) * emotionIntensity;
                    break;
            }
            
            flowField[index] = angle;
            xoff += 0.1;
        }
        yoff += 0.1;
    }
    
    flowZoff += 0.003 + emotionIntensity * 0.005;
}

function drawFlowField() {
    const palette = colorPalettes[settings.colorPalette];
    const colors = palette[dominantEmotion] || palette.neutral;
    
    for (let y = 0; y < flowRows; y++) {
        for (let x = 0; x < flowCols; x++) {
            const index = x + y * flowCols;
            const angle = flowField[index];
            
            const px = x * flowScale + flowScale / 2;
            const py = y * flowScale + flowScale / 2;
            
            const len = flowScale * 0.4 * (0.5 + emotionIntensity * 0.5);
            
            const color = colors[0];
            const alpha = 0.2 + emotionIntensity * 0.3;
            
            stroke(color[0], color[1], color[2], alpha);
            strokeWeight(1);
            
            push();
            translate(px, py);
            rotate(angle);
            line(0, 0, len, 0);
            
            // Arrow head
            translate(len, 0);
            line(0, 0, -4, -3);
            line(0, 0, -4, 3);
            pop();
        }
    }
}

// ============================================
// WAVES MODE
// ============================================

function drawWaves() {
    const palette = colorPalettes[settings.colorPalette];
    const colors = palette[dominantEmotion] || palette.neutral;
    
    noFill();
    
    const numWaves = 8;
    const waveHeight = height / numWaves;
    
    for (let w = 0; w < numWaves; w++) {
        const baseY = (w + 1) * waveHeight;
        const color = colors[w % colors.length];
        const alpha = map(w, 0, numWaves, 0.8, 0.2);
        
        stroke(color[0], color[1], color[2], alpha);
        strokeWeight(2 + emotionIntensity * 2);
        
        beginShape();
        for (let x = 0; x <= width; x += 10) {
            const noiseVal = noise(
                x * 0.005 + w * 0.5,
                frameCount * 0.01 * (1 + emotionIntensity),
                w * 0.1
            );
            
            let amplitude = waveHeight * 0.3 * (1 + emotionIntensity);
            
            // Emotion-specific wave behavior
            if (dominantEmotion === 'angry') {
                amplitude *= 1.5;
            } else if (dominantEmotion === 'sad') {
                amplitude *= 0.5;
            } else if (dominantEmotion === 'surprised') {
                amplitude += sin(x * 0.05 + frameCount * 0.1) * 20;
            }
            
            const y = baseY + (noiseVal - 0.5) * amplitude * 2;
            vertex(x, y);
        }
        endShape();
    }
}

// ============================================
// GEOMETRIC MODE
// ============================================

function drawGeometric() {
    const palette = colorPalettes[settings.colorPalette];
    const colors = palette[dominantEmotion] || palette.neutral;
    
    push();
    translate(width / 2, height / 2);
    
    const numShapes = 6 + floor(emotionIntensity * 4);
    const maxRadius = min(width, height) * 0.4;
    
    for (let i = 0; i < numShapes; i++) {
        const progress = i / numShapes;
        const radius = maxRadius * progress * (0.5 + emotionIntensity * 0.5);
        const rotation = frameCount * 0.01 * (i % 2 === 0 ? 1 : -1) * (1 + emotionIntensity);
        
        const color = colors[i % colors.length];
        const alpha = map(i, 0, numShapes, 0.5, 0.1);
        
        push();
        rotate(rotation);
        
        // Choose shape based on emotion
        let sides;
        switch (dominantEmotion) {
            case 'happy': sides = 6; break;
            case 'sad': sides = 4; break;
            case 'angry': sides = 3; break;
            case 'surprised': sides = 8; break;
            case 'fearful': sides = 5; break;
            default: sides = 6;
        }
        
        stroke(color[0], color[1], color[2], alpha);
        strokeWeight(1 + emotionIntensity * 2);
        noFill();
        
        drawPolygon(0, 0, radius, sides);
        
        pop();
    }
    
    pop();
}

function drawPolygon(x, y, radius, npoints) {
    const angle = TWO_PI / npoints;
    beginShape();
    for (let a = 0; a < TWO_PI; a += angle) {
        const sx = x + cos(a) * radius;
        const sy = y + sin(a) * radius;
        vertex(sx, sy);
    }
    endShape(CLOSE);
}

// ============================================
// VISUAL EFFECTS
// ============================================

function triggerEmotionBurst() {
    // Add burst particles
    const burstCount = 30;
    const centerX = width / 2;
    const centerY = height / 2;
    
    for (let i = 0; i < burstCount; i++) {
        const angle = random(TWO_PI);
        const speed = random(5, 15);
        
        const p = {
            x: centerX,
            y: centerY,
            vx: cos(angle) * speed,
            vy: sin(angle) * speed,
            history: [],
            maxHistory: 30,
            size: random(4, 10),
            emotion: dominantEmotion,
            alpha: 1,
            isBurst: true
        };
        
        particles.push(p);
    }
    
    // Trigger sound burst
    soundEngine.playEmotionBurst(dominantEmotion);
}

// ============================================
// MAIN DRAW LOOP
// ============================================

function draw() {
    // Get background color from palette
    const palette = colorPalettes[settings.colorPalette];
    const bg = palette.background;
    
    // Semi-transparent background for trails
    const trailAlpha = map(settings.trailLength, 5, 50, 50, 5);
    background(bg[0], bg[1], bg[2], trailAlpha);
    
    if (!isRunning) {
        // Draw idle state
        drawIdleVisuals();
        return;
    }
    
    // Update flow field
    updateFlowField();
    
    // Draw based on visual mode
    switch (settings.visualMode) {
        case 'particles':
            // Update and draw particles
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                updateParticle(p, i);
                drawParticle(p);
                
                // Remove burst particles that have faded
                if (p.isBurst) {
                    p.alpha -= 0.02;
                    if (p.alpha <= 0) {
                        particles.splice(i, 1);
                    }
                }
            }
            break;
            
        case 'flowfield':
            drawFlowField();
            // Also draw some particles
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                updateParticle(p, i);
                drawParticle(p);
            }
            break;
            
        case 'waves':
            drawWaves();
            break;
            
        case 'geometric':
            drawGeometric();
            break;
    }
    
    // Draw center indicator
    drawEmotionIndicator();
}

function drawIdleVisuals() {
    // Gentle ambient animation when not running
    const palette = colorPalettes[settings.colorPalette];
    const colors = palette.neutral;
    
    for (let i = 0; i < 50; i++) {
        const x = width / 2 + sin(frameCount * 0.01 + i * 0.5) * 200;
        const y = height / 2 + cos(frameCount * 0.01 + i * 0.5) * 200;
        
        const color = colors[i % colors.length];
        const alpha = 0.1 + sin(frameCount * 0.02 + i) * 0.05;
        
        noStroke();
        fill(color[0], color[1], color[2], alpha);
        ellipse(x, y, 5, 5);
    }
    
    // Draw "Press Start" hint
    const pulse = sin(frameCount * 0.05) * 0.2 + 0.8;
    fill(255, 255, 255, 0.3 * pulse);
    textAlign(CENTER, CENTER);
    textSize(14);
    text('Press Start to begin', width / 2, height - 50);
}

function drawEmotionIndicator() {
    if (!emotionDetector.isFaceDetected()) return;
    
    const palette = colorPalettes[settings.colorPalette];
    const colors = palette[dominantEmotion] || palette.neutral;
    const color = colors[0];
    
    // Small indicator in corner
    const x = width - 40;
    const y = 80;
    const size = 20 + emotionIntensity * 10;
    
    // Glow
    for (let r = size * 2; r > 0; r -= 5) {
        const alpha = map(r, 0, size * 2, 0.2, 0);
        fill(color[0], color[1], color[2], alpha);
        noStroke();
        ellipse(x, y, r, r);
    }
    
    // Core
    fill(color[0], color[1], color[2], 0.8);
    ellipse(x, y, size, size);
}

// ============================================
// WINDOW RESIZE
// ============================================

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
    
    // Recalculate flow field dimensions
    flowCols = floor(width / flowScale);
    flowRows = floor(height / flowScale);
    flowField = new Array(flowCols * flowRows);
}

// ============================================
// CLEANUP
// ============================================

window.addEventListener('beforeunload', () => {
    if (emotionDetector) emotionDetector.destroy();
    if (soundEngine) soundEngine.destroy();
});
