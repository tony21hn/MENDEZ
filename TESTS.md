# MENDEZ 1.0.0-rc.2 verification

**Release status** — candidate for supervised TV checks. No physical Samsung television, Tizen emulator, live TizenBrew installation or firmware was accessed.

## Reproduce

From the extracted root use Node, Acorn 8, Python 3 with Playwright and Chromium on PATH. Run `node --check tv.js`, `npx --yes acorn@8 --ecma5 --silent tv.js` and `python3 test.py`. Development tools are not part of the TV runtime. The browser test serves the working directory temporarily on a random loopback port. Use an isolated project directory.

## Results

Node 24.22.3 syntax and Acorn ES5 parsing passed. Final automated run passed in headless Chromium 156.0.8078.79 with Python Playwright. No uncaught page exceptions recorded.

| Area | Simulated check and result |
| --- | --- |
| Display | Home, Library and Settings control bounds passed at 1280×720, 1920×1080 and 3840×2160. Reviewed a 720p preview screenshot. |
| Discovery | 1,000 synthetic apps plus duplicate, hidden and YouTube entries. Checked page count, missing icon fallback and visible tile cap. Installation, rename and removal simulated by replacing the inventory on visibility events. |
| Launch | 15 repeated native calls and simulated returns, error callback feedback and standalone TizenTube selection passed. Calls and visibility events were synthetic. |
| Navigation | 800 synthetic Right events in 356.9 ms in one cloud desktop run. Final focus and ten mounted library tiles verified. This measures synchronous dispatch and DOM work, excluding full frame presentation, TV latency and real remote behavior. |
| Organization | Favorite, reorder, reload, search, grouping, hide and restore passed. Optional YouTube search returned both choices. |
| Recovery | Spanish persisted. Malformed JSON and an interrupted-start marker entered safe mode. Confirmed reset preserved unrelated storage. Denied discovery showed feedback. |
| Weather | Mocked 20°C / 68°F conversion, five daily ranges, city search and selection passed. Simulated disconnected HTTPS requests left launch controls usable. Local assets remained available. |
| Ambient | Virtual clock triggered ambient mode and a photo change. First Enter woke the launcher without firing a launch. |
| TizenBrew | Intercepted loopback module route and synthetic host page verified browser-history handoff with missing TV APIs. The stock test does not invoke any host service. See separate adapter tests below. |
| Manifest | Compared app fields and absence of a service with upstream docs and loader. Checked referenced files and ZIP integrity separately. |

The first compatibility check exposed formatter-added trailing commas. Formatting now uses trailing-comma none. Generated shortcut edits were changed to match by ID across redraws. A rapid-navigation assertion originally assumed a different starting position after returns. The test now selects a fixed starting tile. An early city test missed its network stub and encountered a TLS error. The final run used explicit HTTPS interception without disabling certificate verification.

## rc.2 integration checks

The original regression suite passed after the changes. The following additional tests ran on the development computer.

| Command | Result |
| --- | --- |
| `node bridge/check.js` | Passed with fake OS metadata and filesystem. Checks session and origin rejection, icon path denial, hidden applications, unexpected destination, stale version, host not ready, one-time activation and replay rejection. |
| `python3 bridge_test.py` | Passed. Chromium exchanged messages with bridge/host.js via an offline Node fixture. Checked no bridge traffic in stock or safe mode, PNG rendering, native launch fallback, one watcher with burst coalescing, preservation of in-progress search, module add/update/removal by timed sync and return, duplicate suppression, stale selection fallback and successful dispatch to an intercepted destination. No live YouTube connection. |
| `node bridge/host_test.js ../tb-experiment gh/example/mendez` after [source preparation](bridge/README.md) | Passed. Evaluated the modified upstream picker handler, event definitions and service entry in Node with stubbed transport, platform, loader and service dependencies. Confirmed cold rejection, session rotation, catalog response, preserved entry readiness, host selection state, dispatch to the mocked service starter and replay denial. |
| Optional source builds | Separate UI and service builds succeeded from the generated tree at 14760a3. UI produced legacy chunks. Babel/ncc produced a service JS bundle. No TV widget signing, installation or system integration tests. |

### Findings resolved

- The first mock supplied a ready host. The actual host clears both readiness flags when opening an app. The final adapter records them before entering MENDEZ. The generated-code test exercises both states.
- Background discovery could interrupt a search. The final build preserves focused text entry and retains app focus by ID where possible.
- The upstream UI initially failed npm peer resolution, missed a renderer dependency and referenced two absent locale paths. Reproducible build steps and copied-tree fixes are in the bridge guide. The successful build retained warnings about Samsung's external WebAPI script, outdated browser data and upstream CSS variables. These are unverified on hardware.
- Stock TizenBrew exposes no verified supported in-module API for listing or directly launching its mods. The bridge builds are separate experiments. No real host networking, native icon permissions, debugger session, TizenTube injection, playback or physical firmware behavior was validated.

## Remaining physical checklist

1. Record actual TizenBrew version. Load manually with FrameHome and TizenTube still installed. Check CDN delivery, host permissions and back behavior with your existing startup settings.
2. Verify the visible app list, native icons or fallbacks, five launch/return cycles, color keys, rapid arrows, on-screen keyboard, English and Spanish text, focus and overscan on the 65-inch display.
3. Confirm selecting TizenTube returns to the module picker when there is no standalone app. Open it manually. Check the ordinary YouTube toggle. Check changes to modules in TizenBrew itself.
4. Check live weather TLS/CORS and local time, then disconnect the network after loading. Verify idle behavior, safe mode, persistence after relaunch and responsiveness with performance mode on.
5. Verify removal of only MENDEZ leaves other modules usable. No TV reset is needed.

ES5 parsing does not verify the old browser's DOM, CSP, fonts, codecs or CSS. Actual icon access, memory pressure, thermal behavior, launch permissions, remote event delivery, weather connectivity, cold offline startup and host history are unverified. No TV frame rate, heap or battery claims are made.
