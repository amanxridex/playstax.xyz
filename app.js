import { supabase } from './supabase-setup.js';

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

const gameScorePanel = document.getElementById('game-score-panel');
const timerBar = document.getElementById('timer-bar');
const timerText = document.getElementById('timer-text');

// Game State
let score = 0;
let combo = 0;
let isGameOver = false;
let isLocked = false; 
let currentBlock = null;
let currentBlockType = 'standard'; 
let shadowGuide = null; 
let blocks = []; 
const blockHeight = 1;
let blockWidth = 3.0;
let blockDepth = 3.0;
let highestY = -4.5; 
let smoothedHighestY = -4.5; 

// Timer State
let blockTimer = 5.0; 
let eyesWereOpen = true; 
let blinkFeedbackTimer = 0; 

// Three.js & Physics
let scene, camera, renderer, world, physicsMaterial;
let towerLight; 
let rawHandX = 0, targetHandX = 0, handLerpFactor = 0.15; 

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
    world.solver.iterations = 5; 
    physicsMaterial = new CANNON.Material('blockMaterial');
    const contactMaterial = new CANNON.ContactMaterial(physicsMaterial, physicsMaterial, {
        friction: 0.5, restitution: 0.1
    });
    world.addContactMaterial(contactMaterial);

    const baseBody = new CANNON.Body({ mass: 0, material: physicsMaterial });
    baseBody.addShape(new CANNON.Box(new CANNON.Vec3(6, 0.5, 6)));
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
    const hemiLight = new THREE.HemisphereLight(0xff6b00, 0x1a0d05, 0.4);
    scene.add(hemiLight);

    towerLight = new THREE.PointLight(0xffffff, 1, 80);
    towerLight.position.set(10, 20, 10);
    towerLight.castShadow = true;
    towerLight.shadow.mapSize.width = 1024;
    towerLight.shadow.mapSize.height = 1024;
    scene.add(towerLight);

    const grid = new THREE.GridHelper(100, 40, 0xff6b00, 0x1a0d05);
    grid.position.y = -5.01;
    scene.add(grid);

    const baseMesh = new THREE.Mesh(
        new THREE.BoxGeometry(10, 1, 10),
        new THREE.MeshStandardMaterial({ 
            color: 0xffffff, 
            roughness: 0.1, 
            metalness: 0.5,
            emissive: 0xffffff,
            emissiveIntensity: 0.1
        })
    );
    baseMesh.position.set(0, -5, 0);
    baseMesh.receiveShadow = true;
    scene.add(baseMesh);

    shadowGuide = new THREE.Mesh(
        new THREE.RingGeometry(0, blockWidth / 2, 32),
        new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.3, side: THREE.DoubleSide })
    );
    shadowGuide.rotation.x = -Math.PI / 2;
    scene.add(shadowGuide);

    window.addEventListener('resize', onWindowResize);
    onWindowResize();
}

function spawnCurrentBlock() {
    if (isGameOver) return;
    isLocked = false;
    blockTimer = 5.0; 
    eyesWereOpen = false; 

    timerBar.style.transform = `scaleX(1)`;
    timerText.innerText = "5.00s";
    timerText.style.color = "var(--primary)";
    timerBar.style.background = "var(--primary)";

    const rand = Math.random();
    if (score > 5 && rand < 0.15) {
        currentBlockType = 'sticky';
        statusEl.innerText = "POWERUP: STICKY BLOCK!";
    } else if (score > 10 && rand < 0.25) {
        currentBlockType = 'gold';
        statusEl.innerText = "POWERUP: GOLD BLOCK (+5 PTS)";
    } else {
        currentBlockType = 'standard';
        statusEl.innerText = "TARGET ACQUIRED • BLINK TO DROP";
    }

    const geo = new THREE.BoxGeometry(blockWidth, blockHeight, blockDepth);
    let hue = (score * 20 + 20) % 60; // Keep it in the orange/yellow/red range (20 to 60)
    let color = new THREE.Color(`hsl(${hue}, 80%, 50%)`);
    if (currentBlockType === 'sticky') color = new THREE.Color(0xff4500); // Orange-Red for sticky
    if (currentBlockType === 'gold') color = new THREE.Color(0xffd700);

    const mat = new THREE.MeshStandardMaterial({ 
        color: color, 
        roughness: 0.1, 
        metalness: 0.5,
        emissive: color,
        emissiveIntensity: 0.15,
        transparent: true, 
        opacity: 0.9 
    });
    
    currentBlock = new THREE.Mesh(geo, mat);
    currentBlock.castShadow = true;
    currentBlock.receiveShadow = true;
    
    const dropHeight = Math.max(12, smoothedHighestY + 12);
    currentBlock.position.set(targetHandX, dropHeight, 0);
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
    blinkFeedbackTimer = 30; 

    setTimeout(() => { if (currentBlock && !isGameOver) dropBlock(); }, 800);
}

function dropBlock() {
    if (!currentBlock) return;
    
    currentBlock.material.opacity = 1;
    currentBlock.material.transparent = false;
    currentBlock.material.emissiveIntensity = 0.15;

    const lastBlock = blocks.length > 0 ? blocks[blocks.length - 1] : { body: { position: { x: 0 } } };
    const distFromCenter = Math.abs(currentBlock.position.x - lastBlock.body.position.x);
    let isPerfect = distFromCenter < 0.3;

    if (isPerfect) {
        combo++;
        playPerfectSound();
        statusEl.innerText = `PERFECT! COMBO x${combo}`;
        currentBlock.scale.set(1.1, 1, 1.1); 
    } else {
        combo = 0;
        playImpactSound(1 + score * 0.05);
    }

    const mass = currentBlockType === 'sticky' ? 5 : 1.5;
    const body = new CANNON.Body({ mass, material: physicsMaterial });
    body.addShape(new CANNON.Box(new CANNON.Vec3(blockWidth/2, blockHeight/2, blockDepth/2)));
    body.position.copy(currentBlock.position);
    
    world.addBody(body);
    blocks.push({ mesh: currentBlock, body: body });
    
    score = blocks.length;
    scoreEl.innerText = score;

    let hue = (score * 20 + 20) % 60;
    if (currentBlockType === 'sticky') currentBlock.material.color.setHex(0xff4500);
    else if (currentBlockType === 'gold') currentBlock.material.color.setHex(0xffd700);
    else {
        currentBlock.material.color.setHSL(hue / 360, 0.8, 0.5);
        currentBlock.material.emissive.setHSL(hue / 360, 0.8, 0.5);
    }

    currentBlock = null;
    setTimeout(() => { if(!isGameOver) spawnCurrentBlock(); }, 600);
}

function initMediaPipe() {
    const faceMesh = new FaceMesh({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
    });
    faceMesh.setOptions({ maxNumFaces: 1, refineLandmarks: false, minDetectionConfidence: 0.4, minTrackingConfidence: 0.4 });
    faceMesh.onResults(onFaceResults);
    new Camera(videoElement, {
        onFrame: async () => { await faceMesh.send({image: videoElement}); },
        width: 320, height: 240
    }).start();
}

function onFaceResults(results) {
    userCtx.clearRect(0, 0, userCanvas.width, userCanvas.height);
    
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

    const leftTop = landmarks[159], leftBot = landmarks[145];
    const rightTop = landmarks[386], rightBot = landmarks[374];
    const leftDist = Math.abs(leftTop.y - leftBot.y);
    const rightDist = Math.abs(rightTop.y - rightBot.y);
    const eyesOpen = leftDist > 0.012 || rightDist > 0.012;

    const indicatorColor = (eyesOpen && blinkFeedbackTimer === 0) ? "#ff6b00" : "#ffffff";
    userCtx.strokeStyle = indicatorColor;
    userCtx.lineWidth = 3;
    userCtx.shadowBlur = 15;
    userCtx.shadowColor = indicatorColor;
    
    const lx = landmarks[159].x * userCanvas.width;
    const ly = landmarks[159].y * userCanvas.height;
    const rx = landmarks[386].x * userCanvas.width;
    const ry = landmarks[386].y * userCanvas.height;
    
    userCtx.beginPath(); userCtx.arc(lx, ly, 30, 0, Math.PI * 2); userCtx.stroke();
    userCtx.beginPath(); userCtx.arc(rx, ry, 30, 0, Math.PI * 2); userCtx.stroke();
    
    const nx = landmarks[1].x * userCanvas.width;
    const ny = landmarks[1].y * userCanvas.height;
    userCtx.beginPath();
    userCtx.moveTo(nx - 20, ny); userCtx.lineTo(nx + 20, ny);
    userCtx.moveTo(nx, ny - 20); userCtx.lineTo(nx, ny + 20);
    userCtx.stroke();
    
    userCtx.shadowBlur = 0; 

    if (blinkFeedbackTimer > 0) {
        userCtx.save();
        userCtx.scale(-1, 1);
        userCtx.fillStyle = "#ff0000";
        userCtx.font = "bold 28px Outfit";
        userCtx.textAlign = "center";
        userCtx.fillText("EYE BLINK DETECTED", -userCanvas.width / 2, userCanvas.height - 60);
        userCtx.restore();
        blinkFeedbackTimer--;
    }

    if (isLocked) return;

    const nose = landmarks[1];
    rawHandX = (0.5 - nose.x) * 22; 

    if (!eyesOpen && eyesWereOpen) {
        lockAndDrop();
    }
    eyesWereOpen = eyesOpen;
}

function animate() {
    requestAnimationFrame(animate);
    if (isGameOver) return;
    const dt = 1/60;
    world.step(dt);

    if (currentBlock && !isLocked) {
        blockTimer -= dt;
        if (blockTimer <= 0) { blockTimer = 0; lockAndDrop(); }
        timerBar.style.transform = `scaleX(${blockTimer / 5})`; 
        timerText.innerText = blockTimer.toFixed(2) + "s";
        if (blockTimer < 1.5) { 
            timerText.style.color = "#ff0000";
            timerBar.style.background = "#ff0000";
        }
    }

    if (!isLocked) targetHandX += (rawHandX - targetHandX) * handLerpFactor;

    if (currentBlock) {
        if (!isLocked) currentBlock.position.x = targetHandX;
        else currentBlock.position.x += (Math.random() - 0.5) * 0.03;
        shadowGuide.position.x = currentBlock.position.x;
        shadowGuide.position.y = highestY + 0.51; 
    }

    let maxY = -5;
    blocks.forEach(b => {
        b.mesh.position.copy(b.body.position);
        b.mesh.quaternion.copy(b.body.quaternion);
        if (b.body.position.y > maxY && Math.abs(b.body.velocity.y) < 0.1) maxY = b.body.position.y;
        if (b.body.position.y < -15 && !isGameOver) triggerGameOver();
    });

    highestY = maxY + (blockHeight / 2);
    smoothedHighestY += (highestY - smoothedHighestY) * 0.05;
    towerLight.position.y = smoothedHighestY + 20;
    
    const cameraDist = 22 + (score * 0.5);
    camera.position.x += (cameraDist - camera.position.x) * 0.05;
    camera.position.z += (cameraDist - camera.position.z) * 0.05;
    camera.position.y += ((smoothedHighestY + 20) - camera.position.y) * 0.05;
    
    camera.lookAt(0, smoothedHighestY - 2, 0);
    renderer.render(scene, camera);
}

async function triggerGameOver() {
    if (isGameOver) return;
    isGameOver = true;
    gameOverScreen.classList.remove('hidden');
    gameScorePanel.classList.add('hidden');
    finalScoreEl.innerText = score;
    
    if (currentUsername) {
        statusEl.innerText = "SYNCING PLAYER PROFILE...";
        
        // 1. Create a new session record
        await supabase
            .from('sessions')
            .insert([{ 
                username: currentUsername, 
                score: score, 
                created_at: new Date().toISOString() 
            }]);

        // 2. Update aggregate player stats
        const { data: p } = await supabase.from('players').select('*').eq('username', currentUsername).single();
        if (p) {
            const newHigh = Math.max(p.high_score || 0, score);
            const { error } = await supabase
                .from('players')
                .update({
                    total_points: (p.total_points || 0) + score,
                    high_score: newHigh,
                    games_played: (p.games_played || 0) + 1
                })
                .eq('username', currentUsername);
            
            if (!error) statusEl.innerText = "SESSION SAVED & STATS UPDATED!";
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
