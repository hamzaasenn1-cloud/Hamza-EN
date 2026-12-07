# HUSH — spatial twin

Static GitHub Pages site. No build, backend or server installation. Upload `index.html`, `main.js`, and `model.js` to the root of a public GitHub repository. In Settings → Pages choose Deploy from a branch → main → /(root) → Save. Open the published HTTPS URL shown by GitHub on both desktop Chrome/Edge and Meta Quest Browser. Internet access is needed for pinned Three.js and MediaPipe CDN assets.

## Desktop
Allow camera access after clicking Enable webcam hands. Hold right thumb/index pinch to walk; move the pinched hand sideways to turn. Left pinch toggles a simulated loud zone at the nearest table. WASD/arrow keys and mouse drag are fallbacks. Select study, dining, event, or sensor failure. The model button displays a literal 1:70 miniature (228.57 × 142.86 × 51.43 mm); return to walkthrough for human-scale navigation. No camera frames are intentionally sent by the app; inference is local.

## Quest 3
Enable hand tracking in headset settings, open the same HTTPS link in Quest Browser, select Enter VR with the browser's input, and grant permissions. Put controllers aside to expose native hands. Right pinch walks in horizontal gaze direction; release stops. Left pinch toggles the nearest simulated loud zone. Physical head motion controls view. The immersive session explicitly requires WebXR hand tracking and local-floor. Exit with system controls. Use a clear physical area; virtual movement is smooth and may cause discomfort. Room boundaries constrain virtual rig movement, but furniture collisions are not implemented.

## Scale and fidelity
The walkthrough uses real meters (one Three.js unit = one meter), so headset eye height is natural. The separate desktop model uses a literal 1:70 transform. A literal miniature and human-scale immersive first-person movement are not the same experience. Original dimensions, table layout, 160 cells, acoustic equations, memory, hysteresis and constraints are retained from the supplied HUSH HTML. Glazing position, furniture details and finishes are interpretive, not imported CAD. Voice levels are simulated; webcam is for gestures only. No calibrated acoustic or lighting analysis is implied.

## Verification
JavaScript syntax and original model simulation checked locally. Browser rendering, CDN loading, permission prompts and Quest hardware tracking must be verified on the published site. No live URL has been deployed by this package.
