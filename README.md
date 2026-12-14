# MENDEZ 1.0.0-rc.2

A lightweight English and Spanish TizenBrew application for the Samsung UN65NU6900, targeting Tizen 4.0 and firmware 1350.7. This is a browser-tested release candidate. No physical TV verification yet.

**YouTube behavior** — Home initially favors TizenTube. A visible app named TizenTube or TizenTube Standalone opens with its discovered native ID. With only the TizenBrew module installed, choose TizenTube, confirm the return to TizenBrew and select TizenTube there. The shortcut is always available in Library unless hidden. Its presence does not indicate installation. The TizenBrew tile offers the same manual handoff for other modules. Regular YouTube is optional in Settings.

## What changes with the optional bridge

The normal ZIP is a TizenBrew app. The separate [bridge experiment](bridge/README.md) requires a custom build of the host. **Keep your current host installed.** The optional adapter was compiled and tested on the development computer only.

| Capability | Stock host | Experimental host |
| --- | --- | --- |
| Native applications | Visible app scan, launch and supported event notifications | Same |
| TizenTube as a module | Return to picker | Direct dispatch when validated and ready, otherwise picker |
| Other installed modules | Picker | Cached catalog in Library, manual selection |
| Module changes | Check in TizenBrew | Sync after the host updates its catalog |
| Icons | Bundled upstream TizenTube and TizenBrew artwork, permitted native images | Additional bounded native PNG retrieval by app ID |

The native standalone TizenTube entry takes priority if discovered. The always-present shortcut stays available as a handoff if the module is removed. A shortcut alone never confirms installation. Other modules use initials when no verified artwork is available. Diagnostics shows the bridge connection and catalog count. The bridge indicator refers to the module route, not standalone launching.

## Preview

See [the desktop screenshot](Preview.png). For an interactive local preview, from this folder run `python3 -m http.server 8765 --bind 127.0.0.1` and open http://127.0.0.1:8765/. The preview uses sample tiles and cannot open TV apps. Add #safe to test recovery. Files can also be opened directly where browser security settings permit. No build, runtime dependency installation, TV connection or account is needed for preview.

## Install only when ready

1. Keep your existing TizenBrew, FrameHome and TizenTube installations. Record your current module list and startup preference. Leave automatic launch unchanged. If upgrading a published MENDEZ, retain the prior git commit and back up your preferred order. The old prototype service is omitted for security.
2. Extract the ZIP. Put its **contents** in the root of a dedicated public GitHub repository. Confirm package.json, index.html, tv.js, tv.css, the artwork directory, wall0.svg and 1.jpg through 3.jpg are at the root. Keep the notices and documentation. Remove any obsolete service.js from that repository. No credentials belong in these files.
3. Verify that https://cdn.jsdelivr.net/gh/OWNER/REPO/package.json returns this version, substituting your owner and repository. Check that the JS, CSS and images are available too. Allow for CDN caching. Use a separate repository for testing if the existing one is in active use.
4. In the full TizenBrew app, go to Module Manager → Add GitHub Module. Enter `OWNER/REPO`. The reviewed manager adds `gh/` itself. Only use `gh/OWNER/REPO` if your version explicitly requests a full module specifier. Select MENDEZ manually. The ZIP is source, not a WGT or USB installer.
5. Run the physical checklist in [TESTS.md](TESTS.md) before relying on it. No HDMI, system Home remapping, firmware change, startup modification or other module configuration is included.

## Controls

- Arrows move focus. Up from the first row reaches the navigation bar. Enter selects. Right or Down continues onto subsequent pages, including additional settings. Return or Escape backs out. From Home it tries browser history in the recognized module context.
- Green or G toggles favorites. Yellow or Y moves earlier. Blue or B moves later. Home and Library have independent ordering. Red or R opens the app menu. Without color keys use Library → Edit and select a tile.
- In Library, select All repeatedly to cycle Watch, Listen, Play and Hidden. Use Edit → Group to change membership or Edit → Show to restore a hidden app. Search matches names after Enter. TV text entry depends on the host keyboard.
- Settings cycles language, clock, theme, photo, rotation, idle time, units, weather, city, five-day forecast, reduced motion, performance, contrast, safe mode and regular YouTube. The final pages include refresh, diagnostics and a confirmed MENDEZ-only reset. Reset recreates default favorites on successful discovery.
- Ambient mode defaults to five idle minutes. The first key wakes it. Rotation advances every five minutes when enabled. Performance mode disables transitions and rotation. Safe mode uses the original vector, suppresses weather, icon loads, motion, rotation and automatic discovery. Manual refresh remains available.
- Preferences use the original mendez storage key. Valid 0.9 fields carry over on the same origin. Demo and native IDs differ. Weather starts off. Enabling it sends Baton Rouge coordinates by default. Location search sends the submitted city to Open-Meteo geocoding and saves the selected place locally. Forecast requests use coordinates every 30 minutes while active. Forecast shows daily lows and highs. No GPS, ads or analytics.

## Troubleshooting and rollback

- Blank or stuck loading screen — return to TizenBrew, check network, CDN paths and version, then reopen. The host fetches module files through jsDelivr. Cold offline startup cannot be guaranteed. Already loaded controls work without weather. The host may also block local images or external weather requests.
- Missing apps — check Diagnostics, exit safe mode, try Refresh library and verify the app is visible in Samsung's own menu. Launch errors and timeouts leave navigation available. Native apps refresh on return when visibility events arrive. A failed scan keeps the last successful list.
- Missing logos — the TV browser may deny file images. A letter or pictogram is expected then. Do not enable broad file permissions or restore the old icon server.
- Module added, updated or removed — verify it directly in TizenBrew. On the optional build use Refresh library once the host cache has updated. Reopen MENDEZ through its picker if the session expired. If Return does not restore the picker, open TizenBrew from Samsung's app menu. Host history and configured auto-launch can affect this.
- Corrupt preferences or interrupted synchronous startup — MENDEZ attempts safe mode. Use Settings → Reset MENDEZ → Erase MENDEZ preferences. Storage denial can prevent saving. Do not clear all TizenBrew data.
- To roll back, return to Module Manager, remove only the MENDEZ entry and reopen FrameHome. Restart TizenBrew normally if the prototype's old service was running. Keep the other modules intact. Removing MENDEZ may leave its preferences on the host. Reset before removal if desired. For an rc.2 rollback, restore the complete contents of MENDEZ-1.0.0-rc.1.zip at your repository root or select your preserved rc.1 repository. Verify the CDN serves 1.0.0-rc.1 before reopening it. The versions share the mendez preference key. Module-only favorites cannot display in rc.1. No host experiment is necessary for this rollback. Avoid redeploying the insecure prototype server.

See [integration and rights notes](NOTICES.md) and the [test report](TESTS.md).
