# Still Air

[Play Still Air](https://slavgl.github.io/still-air/) on your phone in landscape. Tap the location name to cycle through five scenic starts. Hold the arrows to fly. Drag the scenery to orbit and pinch to zoom. Tap ◎ to reset the view. Tap Camera and select the scenery or the plane. Drag to pan or orbit. Pinch or tap 1× to zoom up to 10×. Flip between views with the circular arrows. The shutter saves the 3:2 frame at 1800 × 1200. Film roll saves photos in your browser.

For local testing run "python -m http.server 8173 --bind 127.0.0.1" from PowerShell or open http://127.0.0.1:8173/ while the server is running. Desktop Chrome with WebGL2 recommended. No network needed for play.

A/D steer, W/S climb or descend, P pauses, R restarts the route. C or B arms the camera. Tap a subject to hold the aircraft. F flips between views. Drag or use arrows, scroll to zoom, G hides the grid, click the light preset to change color, Space shoots, C returns. Film roll stores JPEGs locally in the current browser profile using IndexedDB. Download favorites before clearing site data.

The floatplane in aircraft.js uses custom airfoil and fuselage sections with a blue livery and the C-IPSG marking from Island Passage. The Douglas fir atlas in passage.js is adapted from the local Island Passage dist/game.js. Sky, sunlight and cloud shaders in sky.js come from Island Passage game.js and encounters.js. Three.js and license come from the same project.

Terrain uses Mapzen Terrain Tiles via AWS Open Data, Terrarium zoom 12, x 643–648 and y 1391–1396. See https://registry.opendata.aws/terrain-tiles/ and https://github.com/tilezen/joerd/blob/master/docs/attribution.md for data sources and credits including Canadian elevation data. Distant ridges use zoom 10, x 159–163 and y 346–350, sampled at roughly 198 m. Regenerate using fetch.py, alpine.py, granite.py and horizon.py in sequence with Python, NumPy, SciPy, Pillow and curl. The game only needs index.html, three.js, passage.js, aircraft.js, game.js, sky.js, habitat.png, forest.jpg, snowfield.jpg, granite.jpg, horizon.bin and range.bin.

The mesh samples at about 49 m outside the Tantalus area and 25 m inside. High summits in this area have additional procedural detail at 6 m spacing. The extra detail is artistic. The base elevation scale is 1.03. Ridge relief is enhanced, the water level is adjusted for the estuary and the snow, forest cover, light and boats are artistic approximations. Lake outlines are approximated from near-level patches in the elevation grid. Area names are broad location cues. There are no modeled towns. Flight turns back near the map edge. For exploration only.

