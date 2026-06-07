# Cue

Cue is a free, open-source desktop overlay that uses vision models to locate
visible controls and guide users through complex software.

![Cue icon](resources/icon.png)

## Features

- Local-first vision with Ollama
- Optional Anthropic, OpenAI, Gemini, OpenAI-compatible, and custom CLI providers
- Verified visual highlights that fail closed when a target is unclear
- Reusable walkthrough recording and playback
- Windows, Linux, and macOS installers

## Install

Download the latest installer from
[GitHub Releases](https://github.com/ynonF/cue/releases):

| Platform | Installer |
|---|---|
| Windows | NSIS `.exe` |
| Linux | `.AppImage` or `.deb` |
| macOS | `.dmg` or `.zip` |

Cue currently provides the richest integration on Windows. Screen guidance works
cross-platform, while active-window detection and automatic clicking are
Windows-only.

Ollama is required for on-device AI. Cue can also use a configured cloud or CLI
provider.

## Development

Requirements: Node.js 20+ and npm 10+.

```bash
npm ci
npm run dev
```

Press `Ctrl+Shift+Space` to open Cue.

Build the app:

```bash
npm run build
```

Build a native installer on the matching operating system:

```bash
npm run dist:win
npm run dist:linux
npm run dist:mac
```

GitHub Actions builds every platform and attaches installers to tagged releases.
Create a release by pushing a version tag such as `v0.1.0`.

## Custom CLI Contract

Cue launches the CLI without a shell, writes JSON to stdin, and reads JSON from
stdout.

Input:

```json
{"prompt":"...","appName":"...","imageBase64":"...","imageMime":"image/jpeg","mode":"locate"}
```

Output:

```json
{"target_box":{"x1":120,"y1":100,"x2":260,"y2":180},"target_point":{"x":190,"y":140},"instruction":"Click Save","confidence":0.9,"verified":true}
```

Coordinates are normalized from 0 to 1000. Return a zero box with
`verified:false` when the target is unclear. `mode` can be `locate`, `verify`, or
`test`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues should be reported as
described in [SECURITY.md](SECURITY.md).

## Support

Use GitHub's **Sponsor** button or [support Cue on Ko-fi](https://ko-fi.com/mrbon31342).
Donations are optional and do not unlock features.

## License

Cue is licensed under the [MIT License](LICENSE).
