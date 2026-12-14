# Integration, permissions and rights review

Reviewed the supplied README.md, package.json, index.html, service.js and wall0.svg. The launcher retains MENDEZ, its original landscape and preference namespace. The original service allowed caller-selected absolute file paths, followed symlinks and used wildcard CORS. It has been removed along with its manifest entry. The stock app has no service. The separate development adapter uses the host listener and bounded OS icon lookup as documented in bridge/README.md.

## Sources inspected

- [FrameHome f6ff409](https://github.com/Igliko/FrameHome/tree/f6ff409) — README, package and index.html discovery, icon and launch logic. No top-level license grant found. No source, screenshots or photos taken from FrameHome.
- [TizenBrew 14760a3](https://github.com/reisxd/TizenBrew/tree/14760a3) — GPL v3 license file. Reviewed README and docs including MODULES.md, config.xml, service-nextgen/service/index.js, utils/moduleLoader.js, tizenbrew-ui/src/main.jsx, pages/ModuleManager.jsx, components/Modules.jsx and WebSocketClient.js. The loader accepts packageType app, appName, appPath and keys. Service execution is conditional on serviceFile. The host config declares internet, network.public, tv.inputdevice, recorder, mediacapture, unlimitedstorage and application.launch. MENDEZ adds no privileges, calls no recording or media capture APIs and uses only app discovery, current app identity, native launch, optional input registration and ordinary browser capabilities. An installed host may differ.
- [TizenTube f99945a](https://github.com/reisxd/TizenTube/tree/f99945a) — README, package.json and service/service.js. GPL-3.0-only. The module is a mods package, not an installed native application. Its service uses an external application control for DIAL. The TizenBrew client handles such launch data at startup. No supported in-page enumeration or direct module-to-module launch was established. The host picker sends its own internal events before navigation. MENDEZ uses history back only for the loopback module path with history available. It neither simulates these events nor assumes re-launching the current host processes new startup data. These stock restrictions remain. The experimental host adds a separate catalog and constrained TizenTube dispatch path.

The release includes two unmodified upstream product icons, with the project license included in artwork/GPL-3.0.txt. The optional preparer reuses activation code from a separately checked out GPL host in its generated source tree. The names identify interoperable products. The project owner retains rights to original material. No new open-source license for MENDEZ is assumed.

## Visual assets and data

Photos sourced independently from [elementary wallpapers e5d614c](https://github.com/elementary/wallpapers/tree/e5d614c/backgrounds). Its [individual rights record](https://github.com/elementary/wallpapers/blob/deb-packaging/debian/copyright) identifies all three as pre-June 8, 2017 [CC0](https://creativecommons.org/publicdomain/zero/1.0/) photos. Cropped, resized and recompressed to 1600 × 900.

| File | Original |
| --- | --- |
| 1.jpg | [Canazei Granite Ridges](https://unsplash.com/photos/yrwpJwDNSHE) |
| 2.jpg | [Sunset by the Pier](https://unsplash.com/photos/ces8_Bo7bhQ) |
| 3.jpg | [Ashim D'Silva](https://unsplash.com/photos/WeYamle9fDM) |

The supplied wall0.svg is unchanged. TizenTube and TizenBrew use upstream artwork. Other preview marks are simple pictograms and initials. Native logos remain on the TV. Only OS-reported raster paths under selected app and icon directories are considered. The browser enforces access. No remote icon fetch or file contents are exposed to callers. Browser caching is used without a persistent image database. No custom logo scraping.

[Weather by Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with rounded temperatures and optional Fahrenheit conversion. Location results use [GeoNames](https://www.geonames.org/) via [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api). Intended for personal noncommercial use. Check [API terms](https://open-meteo.com/en/terms) before wider deployment. Network providers can see ordinary request metadata. TizenBrew's shared loopback origin is not an isolation boundary between modules. Install only trusted modules.


## Icon provenance

The two PNG files were compared byte for byte to the assets named by the projects’ config.xml files. The upstream READMEs credit [Zyborg777](https://github.com/Zyborg777) for both logos. Retain upstream licensing and author credits. No endorsement or trademark rights are implied.

- [TizenTube standalone/icon.png](https://github.com/reisxd/TizenTube/blob/f99945a84ff767bf14ad8c1146e8e3fd49a3d628/standalone/icon.png) → artwork/tube.png, GPL-3.0-only repository.
- [TizenBrew icon.png](https://github.com/reisxd/TizenBrew/blob/14760a371fa5132e6f93200f3045c5bbc5a9d1ca/tizenbrew-app/TizenBrew/icon.png) → artwork/brew.png, GPL v3 repository.
- These are product icons. The reviewed loader does not export per-module icon metadata. No guessed URLs, alternate logo collections or FrameHome service code are included.

## Platform references

Samsung's [web engine table](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html) shows 2018, Tizen 4.0 and M56. Its [TV model groups](https://developer.samsung.com/smarttv/develop/specifications/tv-model-groups.html) do not explicitly confirm the supplied UN65NU6900 identifier. No firmware 1350.7 compatibility guarantee was found. The [Application API](https://developer.samsung.com/smarttv/develop/api-references/tizen-web-device-api-references/application-api.html) documents getAppsInfo, getAppInfo, iconPath, launch and launchAppControl. Its addAppInfoEventListener is deprecated since 2.4. MENDEZ tries it only when available, removes its listener on page exit and retains startup, foreground and manual scans. It avoids replacing a shared package listener. FrameHome uses visible native apps, fallback application control and a path-based HTTP icon helper. The optional adapter deliberately accepts only IDs.
