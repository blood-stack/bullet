# Bullet gameplay checks

Open the game in Google Chrome with acceleration enabled. Check the opening, play a full round, then repeat the touch checks on a physical phone over mobile data.

| Action | Expected |
|---|---|
| Run the preview check described in the README. | The game declares an absolute image URL and the public PNG matches the tracked artwork. |
| Zoom, move and fire before touching the speaker. Press Escape, enable Sound, resume, zoom and fire again. Mute and reload. | Wind starts only after enabling sound. Zoom adds no hiss. A lethal shot has one heavy impact. Muting stops all sounds. Reload starts muted. |
| Press Escape mid-shot or tap pause. Try movement and reload. Confirm the FPS and resolution readout is already visible, then toggle camera coordinates and resume. | The camera freezes and the pointer releases. The shot continues on resume. The FPS, resolution and dark-red debug readout appears without opening Settings first. XYZ appears when enabled. |
| Start with fresh storage, check the 150% default, then set sensitivity to 50% and volume to zero. Enable sound, resume, then reload. | A 100-pixel swipe or mouse movement turns 1.4 degrees unscoped. Wind and shots stay silent. Both slider values survive reload. |
| Open a fresh page without input. | A spinning brass projectile passes through drifting embers. A slow-motion hit fills the frame, followed by the rifle and an ejected casing. The first regular target appears in the reticle with five rounds and five creatures. |
| Click during the opening and repeat on a fresh page with a movement key. | The camera yields immediately to the interaction. A click can fire the first assisted shot. |
| Move the mouse over the game without clicking. Right-click once, aim at the closest head, right-click again and fire. Then aim directly at an exposed torso and fire after cycling. | Aim follows the mouse without firing. The 8× scope stays open until the second click and fills the viewport with a fine crosshair and graduated markings. The head and body replays push in to different contact points with different spray. A headshot removes the whole head on contact, with fragments and jets of blood from the neck. Torso hits leave the head intact. Other creatures freeze during playback. |
| Click during a replay and press Escape. Resume, deny pointer lock and drag. | Playback ends, the pointer releases, and dragging changes aim without firing. |
| Walk to each edge, shoot a masonry wall, then line up with an exposed target. | Movement stops at the roof boundaries. Cover blocks shots and attraction. The survivors approach the building. |
| Fire five misses, waiting for the bolt each time. Reload a partially used magazine with R. | Automatic and manual reload both return to five. |
| Type `wixn`, then `win` during play. Press Enter. | Only the second sequence shows Victory with Mock stats, 7 shots, 71.4% accuracy and 4 headshots. Enter restarts with five targets. |
| Clear all five targets. Skip the final replay, press Escape, then choose Play again by touch or keyboard. | Victory holds at 5 kills. The opening shot is excluded. One miss gives 6 shots, 83.3% accuracy and one warning shot. Settings stays closed. Play again returns to five targets with fresh stats. |
| On a phone, stand in portrait, tap scope, move the stick and swipe across the scope while firing. Repeat in landscape. | All fingers work independently. The page stays fixed. No control overlaps a cutout. Scope toggles off with a second tap. |
| Inspect the initial gameplay view on a wide monitor and a phone. | The eclipse clears the peaks. The ruined abbey, wrecks and scorched ground frame the walkers. The front sight and touch controls leave the reticle clear. |
| Press Q while aiming and then release the pointer with Escape. Choose a preset in Settings, resume and reload. | Each manual mode holds. The last selection returns. Changing settings consumes no shots. Auto responds to sustained slow frames. |
| Choose Epic on a 3840 × 2160 display, then switch to Low. | Epic uses a native 4K buffer with cast shadows. Low reduces resolution and vegetation while keeping the HUD sharp. |
| Open /bullet without its trailing slash and reload on mobile data. | The slash is added. The complete game runs, including audio after tapping the speaker. |
