import './style.css'
import * as THREE from 'three';
import { EffectComposer } from 'postprocessing';
import { RenderPass } from 'postprocessing';
import { EffectPass } from 'postprocessing';
import { BloomEffect } from 'postprocessing';

// --- GAME STATE ---
let speed = 0;
const maxSpeed = 280; // Changed to KM/H
let distance = 0;
let isGameOver = false;

// --- AUDIO SETUP ---
const engineAudio = new Audio('./car%20noise.mp3');
engineAudio.loop = true;
let audioStarted = false;

// --- SCENE SETUP ---
const appDiv = document.querySelector<HTMLDivElement>('#app')!;
const gameOverDiv = document.getElementById('gameOver')!;
const scene = new THREE.Scene();

scene.background = new THREE.Color(0xff7b54); 
scene.fog = new THREE.FogExp2(0xff7b54, 0.0025); 

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 3000);
const cameraOffset = new THREE.Vector3(0, 4, 12);
camera.position.copy(cameraOffset);

const renderer = new THREE.WebGLRenderer({ powerPreference: "high-performance", antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
appDiv.appendChild(renderer.domElement);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomEffect = new BloomEffect({ intensity: 1.5, luminanceThreshold: 0.2, luminanceSmoothing: 0.8 });
composer.addPass(new EffectPass(camera, bloomEffect));

// --- ENVIRONMENT ---
const roadWidth = 50;
const roadLength = 3000;

// 1. Terrain
const groundGeom = new THREE.PlaneGeometry(3000, 3000);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x1e3a15, roughness: 1 }); 
const ground = new THREE.Mesh(groundGeom, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.1;
scene.add(ground);

// 2. Road
const roadGeometry = new THREE.PlaneGeometry(roadWidth, roadLength, 1, 10);
const roadMaterial = new THREE.MeshStandardMaterial({ color: 0x15151e, roughness: 0.2 });
const road = new THREE.Mesh(roadGeometry, roadMaterial);
road.rotation.x = -Math.PI / 2;
scene.add(road);

// Lane Dividers
const laneMarkers: THREE.Mesh[] = [];
const markerMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const markerGeom = new THREE.PlaneGeometry(0.5, 4);
for (let i = 0; i < 60; i++) {
  [-12.5, 0, 12.5].forEach(x => {
    const marker = new THREE.Mesh(markerGeom, markerMat);
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(x, 0.02, -i * 15);
    scene.add(marker);
    laneMarkers.push(marker);
  });
}

// Neon edge lights
const edgeLightGeom = new THREE.CylinderGeometry(0.5, 0.5, roadLength, 8);
const edgeLightMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff });
const edgeRight = new THREE.Mesh(edgeLightGeom, edgeLightMat);
edgeRight.rotation.x = Math.PI / 2;
edgeRight.position.set(roadWidth/2 + 1, 0.2, -roadLength/2);
scene.add(edgeRight);

const edgeLeft = new THREE.Mesh(edgeLightGeom, edgeLightMat);
edgeLeft.rotation.x = Math.PI / 2;
edgeLeft.position.set(-roadWidth/2 - 1, 0.2, -roadLength/2);
edgeLeft.material = new THREE.MeshBasicMaterial({ color: 0xff00ff });
scene.add(edgeLeft);

// 3. Mountains (Fixed positions so they aren't on the road)
const mountains: THREE.Mesh[] = [];
const mountGeom = new THREE.ConeGeometry(300, 500, 4);
const mountMat = new THREE.MeshStandardMaterial({ color: 0x4a3a5f, roughness: 1 });
for(let i=0; i<15; i++) {
    const m = new THREE.Mesh(mountGeom, mountMat);
    // Push mountains far to the left or right
    const mX = (Math.random() > 0.5 ? 1 : -1) * (400 + Math.random() * 800);
    m.position.set(mX, 250, -1000 - Math.random() * 1500);
    m.rotation.y = Math.random() * Math.PI;
    scene.add(m);
    mountains.push(m);
}

// 4. Skyscrapers
const buildings: THREE.Mesh[] = [];
const buildingColors = [0x111122, 0x0a0a1a, 0x151525];
const neonColors = [0x00f3ff, 0xff00ff, 0xffaa00, 0x00ffaa];

for(let i=0; i<80; i++) {
    const isLeft = Math.random() > 0.5;
    const distanceSide = (roadWidth/2) + 20 + Math.random() * 150; // Pushed slightly further back
    const x = isLeft ? -distanceSide : distanceSide;
    const z = -Math.random() * roadLength;
    const width = 15 + Math.random() * 25;
    const depth = 15 + Math.random() * 25;
    const height = 80 + Math.random() * 350;
    
    const geom = new THREE.BoxGeometry(width, height, depth);
    // Guarantee a neon glow for every skyscraper
    const bldgNeonColor = neonColors[Math.floor(Math.random() * neonColors.length)];
    const mat = new THREE.MeshStandardMaterial({
        color: buildingColors[Math.floor(Math.random() * buildingColors.length)],
        roughness: 0.8,
        emissive: bldgNeonColor,
        emissiveIntensity: 0.3 + Math.random() * 0.4
    });
    
    const bldg = new THREE.Mesh(geom, mat);
    
    // Add glowing neon wireframe outlines to the buildings
    const edges = new THREE.EdgesGeometry(geom);
    const lineMat = new THREE.LineBasicMaterial({ color: bldgNeonColor, linewidth: 2 });
    const wireframe = new THREE.LineSegments(edges, lineMat);
    bldg.add(wireframe);

    bldg.position.set(x, height/2, z);
    scene.add(bldg);
    buildings.push(bldg);
}

// 5. Trees (New addition)
const trees: THREE.Group[] = [];
const trunkGeom = new THREE.CylinderGeometry(1, 1, 5, 8);
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x2a1a10 }); // Dark brown
const leavesGeom = new THREE.ConeGeometry(4, 15, 8);
const leavesMat = new THREE.MeshStandardMaterial({ color: 0x123512 }); // Dark green

for(let i=0; i<150; i++) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeom, trunkMat);
    trunk.position.y = 2.5;
    const leaves = new THREE.Mesh(leavesGeom, leavesMat);
    leaves.position.y = 12.5;
    tree.add(trunk, leaves);
    
    // Position trees alongside the road
    const tX = (Math.random() > 0.5 ? 1 : -1) * ((roadWidth/2) + 5 + Math.random() * 80);
    tree.position.set(tX, 0, -Math.random() * roadLength);
    scene.add(tree);
    trees.push(tree);
}

// 6. Bridge
const bridgeGroup = new THREE.Group();
const bridgePillar = new THREE.BoxGeometry(10, 100, 10);
const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.5 });
const pLeft = new THREE.Mesh(bridgePillar, bridgeMat);
pLeft.position.set(-40, 50, 0);
const pRight = new THREE.Mesh(bridgePillar, bridgeMat);
pRight.position.set(40, 50, 0);
const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(90, 5, 15), bridgeMat);
bridgeDeck.position.set(0, 90, 0);
bridgeGroup.add(pLeft, pRight, bridgeDeck);
bridgeGroup.position.set(0, 0, -1500);
scene.add(bridgeGroup);

// 7. Clouds
const clouds: THREE.Mesh[] = [];
const cloudGeom = new THREE.SphereGeometry(15, 8, 8);
const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffcccc, transparent: true, opacity: 0.5 });
for(let i=0; i<30; i++) {
    const cloud = new THREE.Mesh(cloudGeom, cloudMat);
    cloud.scale.set(4 + Math.random()*4, 1, 2 + Math.random()*3);
    cloud.position.set((Math.random() - 0.5) * 800, 200 + Math.random() * 100, -Math.random() * roadLength);
    scene.add(cloud);
    clouds.push(cloud);
}


// --- PLAYER CAR (Refined Mustang) ---
const carGroup = new THREE.Group();
const carColor = 0x1a4ae8;

const bodyGeom = new THREE.BoxGeometry(2.6, 0.7, 5.2);
const bodyMat = new THREE.MeshStandardMaterial({ color: carColor, metalness: 0.8, roughness: 0.2 });
const body = new THREE.Mesh(bodyGeom, bodyMat);
body.position.y = 0.75;
carGroup.add(body);

const roofGeom = new THREE.BoxGeometry(2.0, 0.6, 2.5);
const positionAttribute = roofGeom.attributes.position;
for(let i = 0; i < positionAttribute.count; i++) {
    const z = positionAttribute.getZ(i);
    const y = positionAttribute.getY(i);
    if(y > 0 && z > 0) positionAttribute.setZ(i, z - 1.0); 
}
roofGeom.computeVertexNormals();
const roofMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, metalness: 0.9, roughness: 0.1 }); 
const roof = new THREE.Mesh(roofGeom, roofMat);
roof.position.set(0, 1.4, -0.2);
carGroup.add(roof);

const stripeGeom = new THREE.BoxGeometry(0.8, 0.71, 5.21);
const stripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.5 });
const stripe = new THREE.Mesh(stripeGeom, stripeMat);
stripe.position.y = 0.75;
carGroup.add(stripe);

const tailLightGeom = new THREE.BoxGeometry(0.7, 0.2, 0.1);
const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
const tailLeft = new THREE.Mesh(tailLightGeom, tailLightMat);
tailLeft.position.set(-0.8, 0.85, 2.6);
carGroup.add(tailLeft);
const tailRight = new THREE.Mesh(tailLightGeom, tailLightMat);
tailRight.position.set(0.8, 0.85, 2.6);
carGroup.add(tailRight);

const exhaustGeom = new THREE.CylinderGeometry(0.15, 0.15, 0.6);
const exhaustMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff });
const exLeft = new THREE.Mesh(exhaustGeom, exhaustMat);
exLeft.rotation.x = Math.PI / 2;
exLeft.position.set(-0.6, 0.5, 2.8);
carGroup.add(exLeft);
const exRight = new THREE.Mesh(exhaustGeom, exhaustMat);
exRight.rotation.x = Math.PI / 2;
exRight.position.set(0.6, 0.5, 2.8);
carGroup.add(exRight);

const wheelGeom = new THREE.CylinderGeometry(0.45, 0.45, 0.5, 16);
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
const wheelPositions = [
    [-1.4, 0.45, 1.7], [1.4, 0.45, 1.7],  
    [-1.4, 0.45, -1.7], [1.4, 0.45, -1.7] 
];
const wheels: THREE.Mesh[] = [];
wheelPositions.forEach(pos => {
    const wheel = new THREE.Mesh(wheelGeom, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(pos[0], pos[1], pos[2]);
    carGroup.add(wheel);
    wheels.push(wheel);
});

scene.add(carGroup);


// --- TRAFFIC SYSTEM (Higher Density) ---
const trafficCars: { mesh: THREE.Group, speed: number, lane: number }[] = [];
const lanes = [-18.75, -6.25, 6.25, 18.75]; 

function createTrafficCar(startZ: number) {
    const tCar = new THREE.Group();
    const hue = Math.random();
    const cMat = new THREE.MeshStandardMaterial({ 
        color: new THREE.Color().setHSL(hue, 1.0, 0.6), // Brighter base color
        emissive: new THREE.Color().setHSL(hue, 1.0, 0.2), // Slight neon glow
        metalness: 0.8, roughness: 0.2 
    });
    // Made the car larger (Width: 3.0, Height: 1.6, Length: 6.0)
    const tBody = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.6, 6.0), cMat);
    tBody.position.y = 0.8;
    tCar.add(tBody);

    // Larger taillights moved back to match new length
    const tTail = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 0.1), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
    tTail.position.set(0, 1.0, 3.0);
    tCar.add(tTail);

    const lane = Math.floor(Math.random() * 4);
    tCar.position.set(lanes[lane], 0, startZ);
    scene.add(tCar);
    
    trafficCars.push({ mesh: tCar, speed: 40 + Math.random() * 40, lane: lane });
}

// Spawn 45 cars to create highly traffic areas
for(let i=0; i<45; i++) {
    // Spawn in clusters
    const baseZ = -300 - Math.random() * 2500;
    createTrafficCar(baseZ);
}


// --- LIGHTING ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xff9955, 3.0); 
dirLight.position.set(-100, 150, -300);
scene.add(dirLight);


// --- INPUT HANDLING ---
const keys = {
  ArrowLeft: false, ArrowRight: false, ArrowUp: false, ArrowDown: false, Space: false, KeyR: false
};

window.addEventListener('keydown', (e) => {
  if (keys.hasOwnProperty(e.code) || e.code === 'Space' || e.code === 'KeyR') {
    keys[e.code === 'Space' ? 'Space' : e.code as keyof typeof keys] = true;
  }
  
  if (!audioStarted) {
      engineAudio.play().catch(err => console.log("Audio requires interaction first", err));
      audioStarted = true;
  }
});
window.addEventListener('keyup', (e) => {
  if (keys.hasOwnProperty(e.code) || e.code === 'Space' || e.code === 'KeyR') {
    keys[e.code === 'Space' ? 'Space' : e.code as keyof typeof keys] = false;
  }
});

function resetGame() {
    isGameOver = false;
    speed = 0;
    distance = 0;
    carGroup.position.set(0, 0, 0);
    gameOverDiv.style.display = 'none';
    
    trafficCars.forEach(tc => {
        tc.lane = Math.floor(Math.random() * 4);
        tc.mesh.position.set(lanes[tc.lane], 0, -300 - Math.random() * 2500);
    });
}


// --- HUD & LOOP ---
const speedEl = document.getElementById('speedValue')!;
const distanceEl = document.getElementById('distanceValue')!;
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();

  if (isGameOver) {
      if (keys.Space || keys.KeyR) {
          resetGame();
      }
      return; 
  }

  if (keys.ArrowUp) {
    speed += 50 * delta; 
  } else if (keys.ArrowDown || keys.Space) {
    speed -= 100 * delta; // Hard brake
  } else {
    speed -= 15 * delta; // Coasting
  }

  if (speed > maxSpeed) speed = maxSpeed;
  if (speed < 0) speed = 0;

  if (audioStarted) {
      // Modulate engine pitch based on speed
      // Adjust these numbers based on how the MP3 sounds natively
      engineAudio.playbackRate = 0.8 + (speed / maxSpeed) * 1.5;
  }

  const exhaustScale = 1 + (speed / maxSpeed) * 3;
  exLeft.scale.y = exhaustScale;
  exRight.scale.y = exhaustScale;
  exLeft.material.opacity = 0.5 + Math.random() * 0.5;
  exLeft.material.transparent = true;

  const turnSpeed = 15 * delta * (speed / maxSpeed + 0.1);
  if (keys.ArrowLeft) {
    carGroup.position.x -= turnSpeed;
    carGroup.rotation.z = Math.min(carGroup.rotation.z + 3 * delta, 0.15); 
  } else if (keys.ArrowRight) {
    carGroup.position.x += turnSpeed;
    carGroup.rotation.z = Math.max(carGroup.rotation.z - 3 * delta, -0.15);
  } else {
    carGroup.rotation.z = THREE.MathUtils.lerp(carGroup.rotation.z, 0, 10 * delta);
  }

  wheels.forEach(w => w.rotation.x -= speed * delta * 0.1);

  if (carGroup.position.x > 22) carGroup.position.x = 22;
  if (carGroup.position.x < -22) carGroup.position.x = -22;

  // Movement Simulation
  const moveDist = speed * delta * 1.5; // Adjusted visual speed multiplier
  // Calculate distance in KM. speed is KM/H. delta is seconds.
  distance += (speed * delta) / 3600; 

  laneMarkers.forEach(m => {
      m.position.z += moveDist;
      if (m.position.z > 10) m.position.z -= 15 * 60;
  });

  buildings.forEach(b => {
      b.position.z += moveDist;
      if (b.position.z > 100) {
          b.position.z -= roadLength;
          // Fixed bug: Removed the line that randomized Y position so buildings don't float
      }
  });

  trees.forEach(t => {
      t.position.z += moveDist;
      if (t.position.z > 100) t.position.z -= roadLength;
  });

  mountains.forEach(m => {
      m.position.z += moveDist * 0.1; 
      if (m.position.z > 500) m.position.z -= 3000;
  });

  bridgeGroup.position.z += moveDist;
  if (bridgeGroup.position.z > 200) bridgeGroup.position.z -= 3000;

  clouds.forEach(c => {
      c.position.z += (moveDist * 0.05); 
      if (c.position.z > 200) c.position.z -= roadLength;
  });

  trafficCars.forEach(tc => {
      const relativeSpeedDist = (speed - tc.speed) * delta * 2;
      tc.mesh.position.z += relativeSpeedDist;

      const dx = Math.abs(carGroup.position.x - tc.mesh.position.x);
      const dz = Math.abs(carGroup.position.z - tc.mesh.position.z);
      
      // Updated collision bounds for larger traffic cars (3.0 wide, 6.0 long)
      if (dx < 2.8 && dz < 5.6) {
          isGameOver = true;
          gameOverDiv.style.display = 'flex';
      }

      // If a car falls far behind the camera, recycle it far ahead
      if (tc.mesh.position.z > 250) {
          tc.mesh.position.z = -2000 - Math.random() * 1000;
          tc.lane = Math.floor(Math.random() * 4);
          tc.mesh.position.x = lanes[tc.lane];
          tc.speed = 40 + Math.random() * 30;
      }
      
      // If a car gets too far ahead, recycle it behind the camera (so it can pass us if we are slow)
      if (tc.mesh.position.z < -3000) {
           tc.mesh.position.z = 240;
           tc.lane = Math.floor(Math.random() * 4);
           tc.mesh.position.x = lanes[tc.lane];
           tc.speed = 40 + Math.random() * 30;
      }
  });

  // Camera
  const targetFov = 75 + (speed / maxSpeed) * 20;
  camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, delta * 3);
  
  let shakeX = 0, shakeY = 0;
  if (speed > 180) { // Shake only at high KM/H speeds
      shakeX = (Math.random() - 0.5) * 0.1;
      shakeY = (Math.random() - 0.5) * 0.1;
  }
  camera.updateProjectionMatrix();

  camera.position.x = THREE.MathUtils.lerp(camera.position.x, carGroup.position.x * 0.4 + shakeX, delta * 4);
  camera.position.y = cameraOffset.y + shakeY;
  camera.position.z = carGroup.position.z + cameraOffset.z;

  speedEl.textContent = Math.floor(speed).toString();
  // Display two decimal places so it constantly ticks up and feels alive
  distanceEl.textContent = distance.toFixed(2);

  composer.render(delta);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

animate();
