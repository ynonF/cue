# Cue

![Cue icon](resources/icon.png)

Cue is a free, open-source desktop assistant that shows you where to click when
you get stuck in software.

Instead of giving you a long written answer and expecting you to find the right
menu, Cue looks at the application currently on your screen, identifies the
next relevant control, and draws a clear highlight directly over it. You can ask
for a single control, such as "Where is the export button?", or describe a
larger goal, such as "Help me add subtitles to this video." Cue then guides you
through the task one visible step at a time.

Cue is designed for people learning unfamiliar or complicated software, people
who regularly help friends or family with computer tasks, and anyone who would
rather see the next action than read a generic tutorial.

## How It Works

1. Press `Ctrl+Shift+Space` while using another application.
2. Describe what you want to find or accomplish.
3. Cue captures the relevant screen and asks the configured vision provider to
   locate the next visible control.
4. Cue verifies the result before drawing a highlight and readable instruction
   over the application.
5. Complete the action, then ask Cue for the next step or continue a saved
   walkthrough.

Cue deliberately avoids drawing a guessed highlight when it cannot confidently
locate a target. On Windows, you can also ask Cue to click a verified target for
you. Automatic clicking is optional, consent-based, and disabled by default.

## Saved Walkthroughs

As Cue guides you through a task, the completed instructions can be saved as a
reusable walkthrough. The next time you run it, Cue relocates each control on
the current screen instead of relying on fixed coordinates, so the guide can
still work when windows move or layouts change.

Walkthroughs are stored locally and can be exported as `.cueguide` files to
share with another Cue user. This is useful for documenting recurring workflows
or preparing simple guides for someone you regularly help.

## Privacy And Providers

Cue is local-first. By default, it uses [Ollama](https://ollama.com/) to analyze
screenshots on your own computer. In this mode, screenshots are not sent to a
cloud AI provider.

You can optionally configure Anthropic, OpenAI, Gemini, an OpenAI-compatible
endpoint, or a custom command-line provider. When a cloud provider is selected,
the screenshot and request are sent to that provider for analysis. Provider
selection and API credentials are controlled by the user and stored in Cue's
local application settings.

## Main Features

- Direct on-screen highlights instead of generic text-only instructions
- One-step guidance for larger goals and multi-step software tasks
- Local-first vision through Ollama
- Optional Anthropic, OpenAI, Gemini, OpenAI-compatible, and custom CLI providers
- Result verification that avoids displaying uncertain targets
- Optional verified auto-clicking on Windows
- Reusable, shareable walkthrough recording and playback
- Simple mode with large, readable instructions
- Windows, Linux, and macOS installers

## Current Limitations

- Cue can only locate controls that are currently visible on the captured
  screen. It cannot reliably identify controls hidden inside unopened menus.
- Vision models can still make mistakes. Review every suggestion before acting,
  especially in sensitive or destructive workflows.
- Active-window detection and automatic clicking are currently Windows-only.
- macOS and Linux builds provide screen guidance, but their desktop integration
  is less complete than the Windows version.
- Cloud-provider privacy and data retention depend on the provider you choose.

## Install

Download the latest installer from
[GitHub Releases](https://github.com/ynonF/cue/releases):

| Platform | Installer |
|---|---|
| Windows | NSIS `.exe` |
| Linux | `.AppImage` or `.deb` |
| macOS | `.dmg` or `.zip` |

Ollama is required only for on-device AI. Cue can instead use a configured cloud
or CLI provider.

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
