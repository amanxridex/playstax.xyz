import { supabase } from './supabase-setup.js';

// --- Anti-Fraud & Integrity ---
const ANTI_FRAUD = {
    sessionID: Math.random().toString(36).substring(7),
    lastDrop: 0,
    minInterval: 400, // ms
    isFlagged: false,
    
    check() {
        const ua = navigator.userAgent.toLowerCase();
        const isBot = ua.includes('headless') || ua.includes('bot') || window.navigator.webdriver;
        if (isBot) this.flag("Automation Detected");
        if (window.innerWidth < 100 || window.innerHeight < 100) this.flag("Invalid Window");
    },
    
    flag(reason) {
        this.isFlagged = true;
        console.warn("Security Check: Session flagged for review.");
        // Log to Supabase silently
        const user = localStorage.getItem('ps_username');
        if (user) {
            supabase.from('players').update({ 
                is_suspicious: true, 
                suspicious_reason: reason 
            }).eq('username', user).then();
        }
    }
};
ANTI_FRAUD.check();

// --- Audio System (Procedural) ---
let audioCtx = null;
function playImpactSound(pitch = 1) {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150 * pitch, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
}

function playPerfectSound() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
}

// --- AI Voice Narrator (Crazy Feature) ---
const NARRATOR = {
    enabled: true,
    hypes: ["UNSTOPPABLE!", "GODLIKE!", "YOU ARE THE STACK KING!", "ABSOLUTELY INSANE!", "LEGENDARY!", "PURE TALENT!"],
    roasts: ["Really? My grandma stacks better.", "Ouch, that's embarrassing.", "Are you even trying?", "Delete the game, bro.", "Maybe try a puzzle next time?", "Pathetic."],
    
    speak(text, pitch = 1) {
        if (!this.enabled || !window.speechSynthesis) return;
        window.speechSynthesis.cancel(); // Stop current speech
        const msg = new SpeechSynthesisUtterance(text);
        msg.pitch = pitch;
        msg.rate = 1.1;
        window.speechSynthesis.speak(msg);
    },
    
    hype() { this.speak(this.hypes[Math.floor(Math.random() * this.hypes.length)], 1.5); },
    roast() { this.speak(this.roasts[Math.floor(Math.random() * this.roasts.length)], 0.5); }
};

// DOM Elements
const videoElement = document.getElementById('webcam');
const canvasElement = document.getElementById('game-canvas');
const userCanvas = document.getElementById('user-canvas');
const userCtx = userCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const statusEl = document.getElementById('status-message');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreEl = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');
const exitBtn = document.getElementById('exit-btn');

const comboBadge = document.getElementById('combo-badge');
const comboCountEl = document.getElementById('combo-count');
const notificationsContainer = document.getElementById('game-notifications');

const gameScorePanel = document.getElementById('game-score-panel');
const timerBar = document.getElementById('timer-bar');
const timerText = document.getElementById('timer-text');
    // Notification Function
    function notify(message, type = 'info') {
        const n = document.createElement('div');
        n.className = `notification ${type}`;
        n.innerText = message;
        notificationsContainer.appendChild(n);
        setTimeout(() => n.classList.add('show'), 10);
        setTimeout(() => {
            n.classList.remove('show');
            setTimeout(() => n.remove(), 500);
        }, 3000);
    }
// Game State
let score = 0;
let combo = 0;
let isGameOver = false;
let isLocked = false; 
let isOverdrive = false;
let scoreMultiplier = 1;
let currentBlock = null;
let currentBlockType = 'standard'; 
let shadowGuide = null; 
let blocks = []; 
const blockHeight = 1;
let blockWidth = 5.0;
let blockDepth = 5.0;
let highestY = -4.5; 
let smoothedHighestY = -4.5; 

// Timer State
let blockTimer = 5.0; 
let eyesWereOpen = true; 
let mouthOpenFeedbackTimer = 0; 
let autoDropTimer = 1.5; // Continuous Rhythm Mode (Seconds)

// Global Variables (Three.js & Cannon.js)
let world, scene, camera, renderer, physicsMaterial, towerLight;
let rawHandX = 0, rawHandZ = 0;
let targetHandX = 0, targetHandZ = 0;
const handLerpFactor = 0.15; // Balanced for speed and stability
let smoothedNoseX = 0.5, smoothedNoseY = 0.5;
const noseFilter = 0.85; // 85% old, 15% new (Heavy smoothing)

// Player State
let currentUsername = localStorage.getItem('ps_username');

function init() {
    if (!currentUsername) {
        window.location.href = 'index.html';
        return;
    }

    try {
        initPhysics();
        initThree();
        restartBtn.addEventListener('click', restartGame);
        exitBtn.addEventListener('click', () => window.location.href = 'index.html');
        
        statusEl.classList.remove('hidden');
        statusEl.innerText = "INITIALIZING CYBER-TRACKING...";
        initMediaPipe();
        
        setTimeout(() => {
            gameScorePanel.classList.remove('hidden');
            spawnCurrentBlock();
        }, 3000);

        console.log("PlayStax System: V2.5 Stable Loaded");
        animate();
    } catch (e) {
        statusEl.innerText = `Init Error: ${e.message}`;
        statusEl.classList.remove('hidden');
    }
}

function initPhysics() {
    world = new CANNON.World();
    world.gravity.set(0, -20, 0);
    world.broadphase = new CANNON.NaiveBroadphase();
    world.solver.iterations = 10; // Optimized for performance
    world.allowSleep = true; // LAG KILLER: Sleep inactive blocks
    physicsMaterial = new CANNON.Material('blockMaterial');
    const contactMaterial = new CANNON.ContactMaterial(physicsMaterial, physicsMaterial, {
        friction: 1.0, 
        restitution: 0.0,
        contactEquationStiffness: 1e8, // Ultra-rigid
        contactEquationRelaxation: 3
    });
    world.addContactMaterial(contactMaterial);

    const baseBody = new CANNON.Body({ mass: 0, material: physicsMaterial });
    baseBody.addShape(new CANNON.Box(new CANNON.Vec3(8, 0.5, 8))); 
    baseBody.position.set(0, -5, 0);
    world.addBody(baseBody);
}

function initThree() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d0b0a);
    scene.fog = new THREE.Fog(0x0d0b0a, 20, 100);

    const container = document.getElementById('canvas-view');
    const width = container.clientWidth || window.innerWidth / 2;
    const height = container.clientHeight || window.innerHeight;

    camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    camera.position.set(22, 22, 22); 
    
    renderer = new THREE.WebGLRenderer({ canvas: canvasElement, alpha: true, antialias: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const hemiLight = new THREE.HemisphereLight(0xff6b00, 0x1a0d05, 0.5);
    scene.add(hemiLight);

    // Dynamic Fog Reference
    scene.fog = new THREE.Fog(0x0d0b0a, 20, 150); 


    towerLight = new THREE.PointLight(0xffffff, 1, 80);
    towerLight.position.set(10, 20, 10);
    towerLight.castShadow = true;
    towerLight.shadow.mapSize.width = 1024;
    towerLight.shadow.mapSize.height = 1024;
    scene.add(towerLight);

    const grid = new THREE.GridHelper(100, 40, 0xff3300, 0x0d0b0a);
    grid.position.y = -5.01;
    scene.add(grid);

    // --- Fiery Volcano Base ---
    initFirePit();

    const baseMesh = new THREE.Mesh(
        new THREE.BoxGeometry(16, 1, 16),
        new THREE.MeshStandardMaterial({ 
            color: 0x111111, 
            roughness: 0.2, 
            metalness: 0.9,
            emissive: 0xff3300,
            emissiveIntensity: 0.05
        })
    );
    baseMesh.position.set(0, -5, 0);
    baseMesh.receiveShadow = true;
    scene.add(baseMesh);

    shadowGuide = new THREE.Mesh(
        new THREE.RingGeometry(blockWidth / 2 - 0.2, blockWidth / 2, 32),
        new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    shadowGuide.rotation.x = -Math.PI / 2;
    scene.add(shadowGuide);

    window.addEventListener('resize', onWindowResize);
    onWindowResize();
}

let fireParticles = [];
function initFirePit() {
    const fireGroup = new THREE.Group();
    for(let i=0; i<40; i++) {
        const p = new THREE.Mesh(
            new THREE.SphereGeometry(Math.random() * 0.4 + 0.1, 8, 8),
            new THREE.MeshBasicMaterial({ 
                color: 0xff4400, 
                transparent: true, 
                opacity: 0.6,
                blending: THREE.AdditiveBlending
            })
        );
        resetFireParticle(p);
        fireGroup.add(p);
        fireParticles.push(p);
    }
    scene.add(fireGroup);
}

function resetFireParticle(p) {
    p.position.set((Math.random()-0.5)*25, -15 - Math.random()*10, (Math.random()-0.5)*25);
    p.userData.speed = Math.random() * 0.1 + 0.05;
}

function spawnCurrentBlock() {
    if (isGameOver) return;
    isLocked = false;
    
    blockTimer = 999; // Effectively disabled for Hyper-Drive
    eyesWereOpen = false; 

    // Hide timer elements for cleaner Fast-Forward UI
    timerBar.style.display = 'none';
    timerText.style.display = 'none';

    const rand = Math.random();
    if (score > 3 && rand < 0.2) {
        currentBlockType = 'sticky';
        notify("🔥 POWERUP: STICKY BLOCK!", "powerup");
    } else if (score > 5 && rand < 0.25) {
        currentBlockType = 'gold';
        notify("💰 POWERUP: GOLD (+10 PTS)", "powerup");
    } else {
        currentBlockType = 'standard';
        
        // Milestone Messages
        if (score > 0 && score % 10 === 0) {
            notify(`LEVEL ${Math.floor(score/10)} REACHED!`, "milestone");
        }
        statusEl.innerText = "AUTO-DROPPING... OPEN MOUTH TO FAST-DROP";
        autoDropTimer = 1.5; // Reset rhythm timer
    }



    const geo = new THREE.BoxGeometry(blockWidth, blockHeight, blockDepth);
    let hue = (score * 15 + 20) % 360; 
    let color = new THREE.Color(`hsl(${hue}, 80%, 50%)`);
    let emissiveIntensity = 0.15;

    if (currentBlockType === 'sticky') color = new THREE.Color(0xff4500); 
    if (currentBlockType === 'gold') {
        color = new THREE.Color(0xffd700);
        emissiveIntensity = 1.0; // Godly glow
    }

    const mat = new THREE.MeshStandardMaterial({ 
        color: color, 
        roughness: 0.05, 
        metalness: 0.95, // Higher metalness for realism
        emissive: color,
        emissiveIntensity: emissiveIntensity,
        transparent: true, 
        opacity: 0.95,
        flatShading: false // Smooth curves
    });
    
    currentBlock = new THREE.Mesh(geo, mat);
    
    // Edge Highlight for Realism
    const edges = new THREE.EdgesGeometry(geo);
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 }));
    currentBlock.add(line);
    
    currentBlock.castShadow = true;
    currentBlock.receiveShadow = true;
    
    const dropHeight = Math.max(12, smoothedHighestY + 12);
    currentBlock.position.set(targetHandX, dropHeight, targetHandZ);
    scene.add(currentBlock);
}

function lockAndDrop() {
    if (!currentBlock || isLocked || isGameOver) return;
    isLocked = true;
    statusEl.innerText = "LOCKED!";
    currentBlock.material.emissive.setHex(0xffffff); 
    currentBlock.material.emissiveIntensity = 1.0;
    
    timerBar.style.transform = `scaleX(0)`;
    timerText.innerText = "0.00s";
    mouthOpenFeedbackTimer = 30; 

    setTimeout(() => { if (currentBlock && !isGameOver) dropBlock(); }, 800);
}

function dropBlock() {
    if (!currentBlock) return;
    
    currentBlock.material.opacity = 1;
    currentBlock.material.transparent = false;
    currentBlock.material.emissiveIntensity = 0.15;

    const lastBlock = blocks.length > 0 ? blocks[blocks.length - 1] : { body: { position: { x: 0, z: 0 } } };
    const dx = currentBlock.position.x - lastBlock.body.position.x;
    const dz = currentBlock.position.z - lastBlock.body.position.z;
    const distFromCenter = Math.sqrt(dx*dx + dz*dz);
    
    // Forgiving Perfect Threshold in 2D
    let isPerfect = distFromCenter < 0.6;

    if (isPerfect) {
        combo++;
        playPerfectSound();
        comboBadge.classList.remove('hidden');
        comboCountEl.innerText = combo;
        currentBlock.scale.set(1.05, 1, 1.05); 
        // Snap to center for perfects in 2D
        currentBlock.position.x = lastBlock.body.position.x;
        currentBlock.position.z = lastBlock.body.position.z;

        // Combo Score Bonus
        if (combo % 3 === 0) NARRATOR.hype();
        
        // Trigger Overdrive at 5 Perfects
        if (combo === 5) {
            enterOverdrive();
        }

        if (combo % 5 === 0) {
            score += 5;
            notify("✨ PERFECT STREAK: +5 BONUS!", "success");
            blockWidth = Math.min(6.0, blockWidth + 0.2);
            blockDepth = Math.min(6.0, blockDepth + 0.2);
        }
    } else {
        if (combo > 5) exitOverdrive();
        combo = 0;
        comboBadge.classList.add('hidden');
        playImpactSound(1 + score * 0.05);
    }

    const mass = currentBlockType === 'sticky' ? 15 : 4.0; 
    const body = new CANNON.Body({ mass, material: physicsMaterial });
    body.addShape(new CANNON.Box(new CANNON.Vec3(blockWidth/2, blockHeight/2, blockDepth/2)));
    body.position.copy(currentBlock.position);
    body.allowSleep = true;
    body.sleepSpeedLimit = 0.1;
    body.sleepTimeLimit = 1;
    
    world.addBody(body);
    blocks.push({ mesh: currentBlock, body: body });
    
    // Score Logic with Multiplier
    let pointsToAdd = 1;
    if (currentBlockType === 'gold') pointsToAdd = 10;
    
    score += (pointsToAdd * scoreMultiplier);
    scoreEl.innerText = score;

    function enterOverdrive() {
        isOverdrive = true;
        scoreMultiplier = 10;
        document.body.classList.add('overdrive-active');
        NARRATOR.speak("OVERDRIVE ACTIVATED! 10X POINTS START NOW!", 2);
        notify("⚡ OVERDRIVE: 10X POINTS!", "powerup");
        
        setTimeout(() => {
            if (isOverdrive) exitOverdrive();
        }, 10000); // 10 second duration
    }

    function exitOverdrive() {
        isOverdrive = false;
        scoreMultiplier = 1;
        document.body.classList.remove('overdrive-active');
        notify("Overdrive Ended", "info");
    }

    currentBlock = null;
    setTimeout(() => { if(!isGameOver) spawnCurrentBlock(); }, 150); // Hyper-Fast spawning
}

function initMediaPipe() {
    const faceMesh = new FaceMesh({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
    });
    faceMesh.setOptions({ 
        maxNumFaces: 1, 
        refineLandmarks: true, // Ultra-precision enabled
        minDetectionConfidence: 0.5, 
        minTrackingConfidence: 0.5 
    });
    faceMesh.onResults(onFaceResults);
    new Camera(videoElement, {
        onFrame: async () => { await faceMesh.send({image: videoElement}); },
        width: 320, height: 240
    }).start();
}

function onFaceResults(results) {
    userCtx.clearRect(0, 0, userCanvas.width, userCanvas.height);
    
    // Grid Effect
    userCtx.strokeStyle = "rgba(255, 107, 0, 0.05)";
    userCtx.lineWidth = 1;
    for(let i=0; i<userCanvas.width; i+=40) {
        userCtx.beginPath(); userCtx.moveTo(i,0); userCtx.lineTo(i, userCanvas.height); userCtx.stroke();
    }
    for(let j=0; j<userCanvas.height; j+=40) {
        userCtx.beginPath(); userCtx.moveTo(0,j); userCtx.lineTo(userCanvas.width, j); userCtx.stroke();
    }

    if (isGameOver || !results.multiFaceLandmarks) return;
    const landmarks = results.multiFaceLandmarks[0];
    if (!landmarks) return;

    // --- CYBER-OVERLORD HOLOGRAPHIC MESH ---
    userCtx.lineWidth = 1.0;
    userCtx.strokeStyle = "rgba(255, 130, 0, 0.6)";
    userCtx.shadowBlur = 8;
    userCtx.shadowColor = "#ff8200";
    
    // High-Density Tesselation
    const meshIndices = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10, 151, 337, 299, 333, 298, 301, 368, 387, 388, 466, 260, 259, 257, 258, 286, 414, 463, 341, 256, 252, 253, 254, 339, 31, 228, 229, 230, 231, 232, 233, 245, 465, 464, 413, 441, 442, 443, 444, 445, 342, 446];
    userCtx.beginPath();
    meshIndices.forEach((idx, i) => {
        const p = landmarks[idx];
        if (!p) return;
        if (i % 5 === 0) userCtx.moveTo(p.x * userCanvas.width, p.y * userCanvas.height);
        else userCtx.lineTo(p.x * userCanvas.width, p.y * userCanvas.height);
    });
    userCtx.stroke();
    userCtx.shadowBlur = 0; 

    // Pulse Frame
    const faceTop = landmarks[10], faceBot = landmarks[152];
    const faceLeft = landmarks[234], faceRight = landmarks[454];
    const faceWidth = Math.abs(faceRight.x - faceLeft.x) * userCanvas.width;
    const faceHeight = Math.abs(faceBot.y - faceTop.y) * userCanvas.height;
    const midX = landmarks[1].x * userCanvas.width;
    const midY = landmarks[1].y * userCanvas.height;

    const pulse = Math.abs(Math.sin(Date.now() * 0.01));
    const fw = faceWidth * (0.8 + pulse * 0.05);
    const fh = faceHeight * (0.8 + pulse * 0.05);
    userCtx.lineWidth = 2;
    userCtx.strokeStyle = `rgba(255, 107, 0, ${0.4 + pulse * 0.4})`;
    userCtx.strokeRect(midX - fw/2, midY - fh/2, fw, fh);

    // Scanline Effect
    const scanY = (Date.now() * 0.2) % userCanvas.height;
    userCtx.strokeStyle = "rgba(255, 107, 0, 0.2)";
    userCtx.beginPath();
    userCtx.moveTo(0, scanY); userCtx.lineTo(userCanvas.width, scanY);
    userCtx.stroke();

    if (mouthOpenFeedbackTimer > 0) {
        userCtx.save();
        userCtx.scale(-1, 1);
        const gPulse = Math.abs(Math.sin(Date.now() * 0.02));
        userCtx.fillStyle = `rgba(0, 255, 100, ${0.5 + gPulse * 0.5})`;
        userCtx.shadowBlur = 20 * gPulse;
        userCtx.shadowColor = "#00ff64";
        userCtx.font = "bold 32px Outfit";
        userCtx.textAlign = "center";
        userCtx.fillText("NEURAL DROP COMMAND", -userCanvas.width / 2, userCanvas.height - 60);
        userCtx.restore();
        mouthOpenFeedbackTimer--;
    }

    if (isLocked) return;

    // Mouth Open Detection (Sensitivity Tuned)
    const upperLip = landmarks[13];
    const lowerLip = landmarks[14];
    const mouthDist = Math.abs(upperLip.y - lowerLip.y);
    const mouthOpen = mouthDist > 0.06; 

    // Head Tilt Detection (Rotation)
    const leftEye = landmarks[33];
    const rightEye = landmarks[263];
    const angle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);
    
    const nose = landmarks[1];
    smoothedNoseX = (smoothedNoseX * noseFilter) + (nose.x * (1 - noseFilter));
    smoothedNoseY = (smoothedNoseY * noseFilter) + (nose.y * (1 - noseFilter));

    rawHandX = (0.5 - smoothedNoseX) * 25; 
    rawHandZ = (smoothedNoseY - 0.5) * 25; 

    if (currentBlock && !isLocked && !isNaN(angle)) {
        currentBlock.rotation.y = angle * 2.5; 
        shadowGuide.rotation.z = angle * 2.5;
        
        // Tilt Indicator HUD
        userCtx.strokeStyle = "rgba(255, 255, 255, 0.2)";
        userCtx.beginPath();
        userCtx.arc(midX, midY - fh/2 - 20, 40, Math.PI, 0);
        userCtx.stroke();
        
        userCtx.strokeStyle = "#ff8200";
        userCtx.lineWidth = 3;
        userCtx.beginPath();
        userCtx.arc(midX, midY - fh/2 - 20, 40, -Math.PI/2, -Math.PI/2 + angle * 2);
        userCtx.stroke();
    }

    if (mouthOpen) {
        lockAndDrop();
    }
}

function animate() {
    requestAnimationFrame(animate);
    if (isGameOver) return;
    const dt = 1/60;
    world.step(dt);

    // Animate Fire Particles
    fireParticles.forEach(p => {
        p.position.y += p.userData.speed;
        p.position.x += Math.sin(Date.now() * 0.001 + p.position.y) * 0.02;
        p.opacity = 1 - (p.position.y + 5) / 10;
        if (p.position.y > 0) resetFireParticle(p);
    });

    if (currentBlock && !isLocked) {
        autoDropTimer -= dt;
        if (autoDropTimer <= 0) { autoDropTimer = 0; lockAndDrop(); }
    }

    if (!isLocked) {
        targetHandX += (rawHandX - targetHandX) * handLerpFactor;
        targetHandZ += (rawHandZ - targetHandZ) * handLerpFactor;
    }

    if (currentBlock) {
        if (!isLocked) {
            currentBlock.position.x = targetHandX;
            currentBlock.position.z = targetHandZ;
        } else {
            currentBlock.position.x += (Math.random() - 0.5) * 0.03;
            currentBlock.position.z += (Math.random() - 0.5) * 0.03;
        }
        shadowGuide.position.x = currentBlock.position.x;
        shadowGuide.position.z = currentBlock.position.z;
        shadowGuide.position.y = smoothedHighestY + 0.55; 
    }

    let maxY = -5;
    blocks.forEach(b => {
        b.mesh.position.copy(b.body.position);
        b.mesh.quaternion.copy(b.body.quaternion);
        // STABLE PILLAR: Ignore blocks with high vertical velocity to find a stable top
        if (b.body.position.y > maxY && b.body.position.y < (smoothedHighestY + 10)) {
            maxY = b.body.position.y;
        }
        
        // GAME OVER: Catch blocks as soon as they fall below the base level (-5)
        if (b.body.position.y < -5.5 && !isGameOver) triggerGameOver();
    });

    highestY = maxY + (blockHeight / 2);
    // STABLE PILLAR: Ultra-heavy smoothing (0.01) to kill all flickering
    if (!isNaN(highestY)) {
        smoothedHighestY += (highestY - smoothedHighestY) * 0.01;
    }
    towerLight.position.y = smoothedHighestY + 20;
    
    const cameraDist = Math.min(60, 22 + (score * 0.2)); 
    camera.position.x += (cameraDist - camera.position.x) * 0.03; // Smoother (0.03 instead of 0.05)
    camera.position.z += (cameraDist - camera.position.z) * 0.03;
    camera.position.y += ((smoothedHighestY + 15) - camera.position.y) * 0.03;
    
    const lookTargetY = isNaN(smoothedHighestY) ? 0 : (smoothedHighestY + 1);
    camera.lookAt(0, lookTargetY, 0);

    // --- Dynamic Environment Scaling (Anti-Blackout) ---
    // Increase fog distance and light intensity as the player climbs
    if (scene.fog) {
        scene.fog.far = 150 + (score * 2);
        scene.fog.near = 30 + (score * 0.5);
    }
    
    // Boost lights for high-altitude visibility
    const lightBoost = Math.min(1.5, 0.4 + (score * 0.005));
    scene.children.forEach(child => {
        if (child.isAmbientLight) child.intensity = lightBoost;
        if (child.isPointLight) child.intensity = 1 + (score * 0.01);
    });

    renderer.render(scene, camera);
}

async function triggerGameOver() {
    if (isGameOver) return;
    isGameOver = true;
    NARRATOR.roast();
    gameOverScreen.classList.remove('hidden');
    gameScorePanel.classList.add('hidden');
    finalScoreEl.innerText = score;
    
    if (currentUsername) {
        statusEl.innerText = "SYNCING PLAYER PROFILE...";
        console.log(`Syncing score ${score} for ${currentUsername}`);

        // 1. Create a new session record (Game History)
        const { error: sessionError } = await supabase
            .from('sessions')
            .insert([{ 
                username: currentUsername, 
                score: score, 
                created_at: new Date().toISOString() 
            }]);

        if (sessionError) {
            console.error("Session Sync Error:", sessionError.message);
        }

        // 2. Update aggregate player stats (Points & High Score)
        const { data: p, error: fetchError } = await supabase
            .from('players')
            .select('id, total_points, high_score, games_played')
            .ilike('username', currentUsername)
            .single();

        if (fetchError || !p) {
            console.error("Player Sync Error:", fetchError?.message || "Player record not found");
            statusEl.innerText = "ERROR: PLAYER NOT FOUND";
            return;
        }

        console.log(`[DB SYNC] Target ID: ${p.id} | Adding Points: ${score}`);
        
        const newHigh = Math.max(Number(p.high_score) || 0, Number(score));
        const { data: updateData, error: updateError } = await supabase
            .from('players')
            .update({
                total_points: Number(p.total_points || 0) + Number(score),
                high_score: Number(newHigh),
                games_played: Number(p.games_played || 0) + 1,
                last_active: new Date().toISOString()
            })
            .eq('id', p.id)
            .select();
        
        if (updateError) {
            console.error("Stats Update Error:", updateError.message);
            statusEl.innerText = `SYNC ERROR: ${updateError.message}`;
        } else if (!updateData || updateData.length === 0) {
            console.warn("RLS BLOCK DETECTED: Update successful but 0 rows changed.");
            statusEl.innerText = "SYNC FAILED: CHECK RLS POLICIES!";
        } else {
            statusEl.innerText = "SESSION SAVED & STATS UPDATED!";
            console.log("[DB SYNC] Success. New Total:", updateData[0].total_points);
        }
    }
}

function restartGame() {
    blocks.forEach(b => { world.remove(b.body); scene.remove(b.mesh); });
    blocks = [];
    if (currentBlock) scene.remove(currentBlock);
    score = 0; combo = 0; scoreEl.innerText = "0";
    highestY = -4.5; smoothedHighestY = -4.5;
    isGameOver = false; isLocked = false;
    gameOverScreen.classList.add('hidden');
    gameScorePanel.classList.remove('hidden');
    spawnCurrentBlock();
}

function onWindowResize() {
    const container = document.getElementById('canvas-view');
    const userContainer = document.getElementById('user-view');
    if (!container || !userContainer) return;

    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);

    userCanvas.width = userContainer.clientWidth;
    userCanvas.height = userContainer.clientHeight;
}

window.onload = init;
