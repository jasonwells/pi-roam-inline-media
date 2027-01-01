# Inline Media

View local images and videos inside a Pi Roam conversation without opening a separate file pane. An answer with several files becomes a responsive gallery; expand one item to compare it with the rest.

![Six original landscape illustrations displayed in an inline gallery](docs/tiles.png)

## Install

Download the [v0.4.1 source archive](https://github.com/jasonwells/pi-roam-inline-media/releases/tag/v0.4.1) and extract it to a persistent folder on your Pi Roam host. In Docker, use a path inside the container. Review the plugin code before installing. With Pi Roam running, run `pi-roam plugin install "$PWD"` from the extracted folder. Keep that folder in place. To uninstall, remove the source from Plugins.

Alternatively, install from a Git checkout:

```sh
git clone --branch v0.4.1 https://github.com/jasonwells/pi-roam-inline-media.git
cd pi-roam-inline-media
pi-roam plugin install "$PWD"
```

Enable **Inline Media** in Plugins if necessary. The plugin uses Pi Roam's built-in Files, Sessions and Transcript plugins. No separate media server, npm install or API key is needed at runtime. Developed against Pi Roam 1.12.0.

## Use

Ask the agent to include paths in single backticks in its reply. For example:

```text
Before: `previews/before.jpg`
After: `previews/after.jpg`
Watch: `previews/restored.mp4`
```

- Click an image or the expand icon to open it. Videos also play directly in their tiles.
- In expanded view, select a thumbnail, use the side arrows or arrow keys, or swipe horizontally above the playback controls. Focused video controls retain their keyboard shortcuts.
- Press Escape or Close to return. On devices where native fullscreen is unavailable, a full-window dialog opens instead.

![Expanded image with previous and next buttons and a thumbnail carousel](docs/expanded.png)

## Scope and privacy

Up to six unique files per completed answer are shown in mention order. Supported extensions: JPG/JPEG, PNG, GIF, WebP, AVIF, MP4, M4V, MOV, WebM and OGV. Playback depends on browser codec support; the plugin does not transcode.

Previews load as the answer approaches the viewport. The plugin asks Pi Files for signed, day-long download URLs using the viewer's permissions. Relative paths use the session's current working folder. External URLs, parent traversal and fenced examples are skipped. The plugin does not copy media into the repository or run a public file server.

This plugin replaces the `AnswerFoot` component and retains its built-in actions. Avoid enabling multiple plugins that replace the same component. Session detection relies on the Coding and Transcript session container attributes.

## Development

Use Node.js 22.18+ and npm. Dependencies are for development only.

```sh
npm ci --ignore-scripts
npm run check
npx playwright install chromium
npm run test:browser
```

The browser tests use generated images and exercise desktop and touch navigation. Set `CHROMIUM_PATH` to use an existing Chromium executable. To test changes in Pi Roam, apply the edited plugin and try an answer with readable local media paths.

## License

[MIT](LICENSE)
