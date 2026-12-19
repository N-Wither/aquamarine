# Aquamarine

Aquamarine is a set of Web designing patterns, including CSS and Web Components.

## Install & Usage

```shell
npm install aquamarine-ui
```

In a browser application with a bundler that handles CSS imports:

```js
import 'aquamarine-ui/styles/main.css';
import 'aquamarine-ui/components/markdown.js';
```

```html
<aq-markdown># Hello, Aquamarine</aq-markdown>
```

Import `aquamarine-ui` to register all components, or import individual
component modules as shown above. Both forms include TypeScript declarations.
The library targets Chrome 140 and later.

### Themes

Aquamarine includes some built-in themes; you can easily alter the visual appearance of your page by loading a theme’s CSS file after the default CSS.

## Preview

Start a local dev server:
```shell
npm run dev
```

Open `http://127.0.0.1:3000`, for first launch, the whole project is fully built, then only changed files will be recompiled/copied, the output folder is `dev`.

## Build

```shell
npm run build
```

Output folder: `dist`.

## Credits

[Lit](https://lit.dev), the web component lib.

[Shiki](https://shiki.style), code formatting lib.

[Metropolis](https://github.com/dw5/Metropolis) by Chris Simpson, distributed under the [Unlicense](https://unlicense.org/).

[Codex](https://www.chatgpt.com), wrote preview/build scripts.
