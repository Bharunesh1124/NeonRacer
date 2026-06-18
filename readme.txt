Neon Highway Racer - Development Documentation

Overview
Neon Highway Racer is a high-speed, endless arcade driving simulator built entirely in the browser using Three.js. Set against a striking vaporwave-inspired aesthetic, the game challenges players to pilot a custom sports car down an endlessly generating cyber-highway while weaving through dense, randomized traffic clusters at breakneck speeds. It uses advanced WebGL rendering to deliver high-performance 3D graphics directly on the client side.

Key Features & Functional Details
- 3D Rendering Engine: Utilizes Three.js for a performant WebGL-based environment.
- Post-Processing Pipeline: Integrates `postprocessing` library for advanced visual effects, notably a dynamic Bloom Pass that creates the signature glowing neon lights on skyscraper wireframes and car exhausts.
- Procedural Generation: The environment (mountains, trees, skyscrapers, clouds) and traffic vehicles are procedurally generated and intelligently recycled using object pooling once they pass the camera frame to ensure an infinite track without performance degradation or memory leaks.


Technical Stack
- Core Logic: TypeScript (Strict typing for robust game state management)
- 3D Library: Three.js
- Visual Effects: postprocessing (Bloom, Render Passes)
- Build Tool: Vite (Hot Module Replacement, optimized production bundling)
- Styling: Vanilla CSS

Setup & Installation
1. Clone the repository.
2. Run `npm install` to grab dependencies (Three.js, postprocessing, etc.).
3. Execute `npm run dev` to start the local Vite development server.
4. Open the provided localhost port in a WebGL2 compatible browser.

Controls
- Up Arrow: Accelerate
- Down Arrow / Spacebar: Brake / Reverse
- Left Arrow: Steer Left
- Right Arrow: Steer Right
- Space / R: Restart (upon Game Over)
