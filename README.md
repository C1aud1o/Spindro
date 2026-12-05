# Spindro

Spindro is a free indoor cycling app for smart trainers: ERG, virtual gears, structured workouts and games that are workouts, in the browser or as an Android app. This repository holds the web app (`index.html`, ES modules in `js/`, no bundler), the Android shell (Capacitor, `android/`), the optional browser extension (`extension/`) and the website (`site/`).

- Website: https://spindro.fit
- Web app: https://spindro.fit/app/ (Chrome or Edge)
- Android APK: https://spindro.fit/app/spindro.apk
- Beta: https://spindro.fit/beta/ (see [docs/environments.md](docs/environments.md))
- Supported devices: https://spindro.fit/compatibility/

## Run and test

```sh
npm ci
node tests/serve.mjs                       # the app on http://127.0.0.1:4173
npm test                                   # Playwright tests with a simulated trainer
node tests/trainers/run.mjs                # trainer protocol tests
node tests/controllers/zwift-controllers.test.cjs
node tests/i18n-check.mjs                  # app texts in all five languages
node site/build.mjs                        # build the website into site/dist
```

## Where things are

- [CLAUDE.md](CLAUDE.md): the rules for working in this repository (branches, commits, checks before pushing, product rules).
- [docs/](docs/): engineering notes, among them [connecting devices](docs/connecting-devices.md), [Android and install](docs/android-and-install.md), [the browser extension](docs/extension.md) and [the games](docs/games/).
- [docs/legal/](docs/legal/): the legal pages published on the website.
- [site/README.md](site/README.md): how the website is built and translated.

## Licence

© Spindro. All rights reserved. See [LICENSE](LICENSE). Third-party components keep their own licences: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) has the licence texts and [docs/legal/licenses.en.md](docs/legal/licenses.en.md) lists every component with its author and use.
