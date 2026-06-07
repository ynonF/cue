/**
 * rag.ts — Local knowledge base + TF-IDF search for Cue
 *
 * Covers 50+ how-to topics across popular apps so Cue can answer
 * common goal queries instantly without a network round-trip.
 * Falls back to web search when nothing matches well enough.
 */

import type { Guide } from './types'

export type ResolvePage =
  | 'Media' | 'Cut' | 'Edit' | 'Fusion' | 'Color' | 'Fairlight' | 'Deliver' | 'Project'

export type EntryKind = 'task' | 'shortcut' | 'troubleshoot' | 'concept'

export interface KnowledgeEntry {
  id: string
  title: string
  app: string
  section?: string
  source?: string
  sourceUrl?: string
  keywords: string[]
  content: string
  /** For app-specific structured packs (e.g. DaVinci Resolve). All optional so
   *  the hundreds of existing generic entries are unaffected. */
  page?: ResolvePage          // which Resolve page the task lives on
  shortcut?: string           // default keyboard shortcut, Windows-first
  kind?: EntryKind            // task (default) | shortcut | troubleshoot | concept
  tier?: 'Free' | 'Studio'    // Studio = paid-only feature
  related?: string[]          // ids of related entries
}

// ---------------------------------------------------------------------------
// Knowledge base
// ---------------------------------------------------------------------------

const KNOWLEDGE_BASE: KnowledgeEntry[] = [

  // ── DaVinci Resolve ────────────────────────────────────────────────────────

  {
    id: 'dr-transition',
    app: 'DaVinci Resolve',
    title: 'Add a transition between clips in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'transition', 'crossfade', 'dissolve', 'wipe', 'cut', 'fade', 'between clips', 'video transition'],
    content: `To add a transition in DaVinci Resolve:
1. Open the Edit page (click "Edit" tab at the bottom).
2. In the Timeline, place your playhead near the cut between two clips.
3. Open the Effects Library panel (top-left, press Shift+9 or click the icon).
4. Click "Video Transitions" to expand the list.
5. Drag a transition (e.g. "Cross Dissolve") and drop it onto the cut point between two clips.
6. To adjust duration: double-click the transition on the timeline, or drag its edges left/right.
7. Right-click the transition > "Change Transition Duration" to type an exact value.
Tip: Select a cut and press Ctrl+T (Cmd+T on Mac) to instantly apply the default transition.`,
  },

  {
    id: 'dr-color-grade',
    app: 'DaVinci Resolve',
    title: 'Color grade a clip in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'color', 'grade', 'color grading', 'curves', 'lift', 'gamma', 'gain', 'wheels', 'lut', 'node'],
    content: `To color grade in DaVinci Resolve:
1. Click the "Color" tab at the bottom of the screen.
2. Select the clip you want to grade in the timeline strip at the bottom.
3. Use the Color Wheels (Lift/Gamma/Gain/Offset) to adjust shadows, midtones, highlights.
4. Use the Curves panel (click the curve icon) for precise control.
5. To add a LUT: right-click in the node graph > "Add LUT" or open LUTs panel on the left.
6. Nodes chain together: click the "+" button in the node editor to add a new node for each adjustment.
7. Press Ctrl+D (Cmd+D) to toggle a node on/off to compare before/after.`,
  },

  {
    id: 'dr-export',
    app: 'DaVinci Resolve',
    title: 'Export / render a video in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'export', 'render', 'deliver', 'output', 'mp4', 'h264', 'h265', 'youtube', 'save video'],
    content: `To export a video in DaVinci Resolve:
1. Click the "Deliver" tab at the bottom (rocket icon).
2. In the Render Settings panel (left side), choose a preset: "YouTube 1080p", "Vimeo", or "Custom Export".
3. For MP4/H.264: set Format to "MP4" and Codec to "H.264".
4. Set the Export Location by clicking "Browse".
5. Click "Add to Render Queue" (bottom of the left panel).
6. Click "Render All" in the Render Queue on the right to start exporting.
7. Monitor progress in the render queue; a checkmark means it's done.`,
  },

  {
    id: 'dr-cut-clip',
    app: 'DaVinci Resolve',
    title: 'Cut or trim a clip in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'cut', 'trim', 'split', 'blade', 'razor', 'shorten', 'clip', 'timeline'],
    content: `To cut or trim clips in DaVinci Resolve:
1. Go to the Edit page (click "Edit" at the bottom).
2. To split a clip: move the playhead to the cut point, then press Ctrl+\ (Cmd+\) or use the Blade tool (B key). Click on the clip at the desired point.
3. To trim from the start/end: hover over the edge of a clip until the trim cursor appears, then drag.
4. To ripple trim (auto-closes gap): hold Ctrl while dragging the edge, or use the Ripple Edit tool.
5. Press A to switch back to the Selection tool after using Blade.
6. To delete a section: select it and press Backspace (leaves gap) or Shift+Backspace (ripple delete, closes gap).`,
  },

  {
    id: 'dr-audio',
    app: 'DaVinci Resolve',
    title: 'Adjust audio levels in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'audio', 'volume', 'sound', 'music', 'levels', 'fade', 'mixer', 'db'],
    content: `To adjust audio in DaVinci Resolve:
1. In the Edit page, select the audio clip on the timeline.
2. Drag the white volume line on the audio clip up/down to adjust the level.
3. For precise control: click the clip, go to the Inspector panel (top right) and adjust the Volume slider.
4. To add an audio fade: right-click the clip edge > "Add Fade In" or "Add Fade Out".
5. For the full Fairlight audio mixer: click the "Fairlight" tab at the bottom.
6. In Fairlight, use the channel faders on the mixer to set levels.
7. Right-click on a track > "Add Effect" to add EQ, compressor, etc.`,
  },

  {
    id: 'dr-speed',
    app: 'DaVinci Resolve',
    title: 'Change clip speed / slow motion in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'speed', 'slow motion', 'fast', 'retime', 'slow mo', 'speed ramp', 'time remapping'],
    content: `To change clip speed in DaVinci Resolve:
1. Right-click the clip in the timeline > "Change Clip Speed".
2. Enter a percentage: 50% = half speed (slow-mo), 200% = double speed.
3. Check "Ripple Timeline" to automatically adjust surrounding clips.
4. For smooth slow motion: right-click > "Retime Controls" to open the speed bar below the clip.
5. In Retime Controls, you can add speed points to create speed ramps (gradually slow down/speed up).
6. For best slow-mo quality on high-fps footage: right-click the clip in the Media Pool > "Clip Attributes" and set the frame rate to your timeline FPS.`,
  },

  {
    id: 'dr-text',
    app: 'DaVinci Resolve',
    title: 'Add text / titles in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'text', 'title', 'subtitle', 'caption', 'lower third', 'fusion title', 'typography'],
    content: `To add text/titles in DaVinci Resolve:
1. Go to the Edit page. Open the Effects Library (Shift+9).
2. Click "Titles" in the left panel to see title templates.
3. Drag a title (e.g. "Text", "Lower Third", "Scroll") to the timeline above your video track.
4. Double-click the title clip on the timeline to edit it in the Inspector (right side).
5. In the Inspector, type your text in the "Title" or "Text" field.
6. Adjust font, size, color, position in the Inspector.
7. For advanced animated titles: right-click the title > "Open in Fusion Page" to customize with nodes.`,
  },

  {
    id: 'dr-timeline-create',
    app: 'DaVinci Resolve',
    title: 'Create a new timeline in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'timeline', 'create', 'new', 'project', 'sequence', 'resolution', 'fps'],
    content: `To create a new timeline in DaVinci Resolve:
1. In the Cut or Edit page, go to File > New Timeline (Ctrl+N / Cmd+N).
2. Or right-click in the Media Pool > "New Timeline".
3. Set Timeline Name, resolution, frame rate to match your footage.
4. Click "Create" to open the empty timeline.
5. Drag clips from the Media Pool into the timeline.
6. To change timeline settings later: File > Project Settings > Master Settings.`,
  },

  {
    id: 'dr-import',
    app: 'DaVinci Resolve',
    title: 'Import media / footage in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'import', 'media', 'footage', 'clip', 'video', 'file', 'media pool', 'add'],
    content: `To import media in DaVinci Resolve:
1. Go to any page and find the Media Pool panel (top-left in Cut/Edit pages).
2. Click the import button (folder icon) or drag files directly into the Media Pool.
3. Or use File > Import > Media (Ctrl+I / Cmd+I).
4. Navigate to your video/audio files, select them, click "Open".
5. For a whole folder: drag the folder into the Media Pool.
6. You can also go to the "Media" page (leftmost tab) to browse your drives and import.`,
  },

  // ── Steam ─────────────────────────────────────────────────────────────────

  {
    id: 'steam-settings',
    app: 'Steam',
    title: 'Open Steam Settings',
    keywords: ['steam', 'settings', 'preferences', 'options', 'configure', 'open settings'],
    content: `To open Steam Settings:
1. Open Steam.
2. Click "Steam" in the top-left menu bar (Windows/Linux) or the Steam menu (Mac).
3. Click "Settings" from the dropdown.
4. The Settings window opens with categories on the left: Account, Interface, Downloads, etc.
Tip: On Windows you can also press Alt to show the menu bar if it's hidden.`,
  },

  {
    id: 'steam-download-location',
    app: 'Steam',
    title: 'Change Steam download/install location',
    keywords: ['steam', 'download', 'install', 'location', 'folder', 'directory', 'drive', 'storage', 'library folder'],
    content: `To change where Steam installs games:
1. Open Steam > Settings (or Steam menu > Settings).
2. Click "Storage" in the left sidebar.
3. Click "Add Drive" or the "+" button to add a new install location on another drive.
4. Click the new location and set it as the default by clicking the three-dot menu > "Make Default".
5. To move existing games: right-click a game in your Library > Properties > Local Files > Move Install Folder.`,
  },

  {
    id: 'steam-controller',
    app: 'Steam',
    title: 'Configure a controller in Steam',
    keywords: ['steam', 'controller', 'gamepad', 'xbox', 'ps4', 'ps5', 'nintendo', 'configure', 'button', 'mapping', 'input'],
    content: `To configure a controller in Steam:
1. Connect your controller via USB or Bluetooth.
2. Open Steam Settings > Controller tab.
3. Click "General Controller Settings" or "Open Big Picture Settings".
4. Enable the checkbox for your controller type (Xbox, PlayStation, Switch Pro, Generic).
5. To customize per-game: right-click a game in Library > Properties > Controller > override settings.
6. Click "Edit Layout" in Big Picture mode to fully remap buttons.`,
  },

  {
    id: 'steam-offline',
    app: 'Steam',
    title: 'Use Steam in offline mode',
    keywords: ['steam', 'offline', 'mode', 'no internet', 'play offline', 'without internet'],
    content: `To use Steam offline:
1. Make sure the game is fully downloaded before going offline.
2. In Steam, go to Steam menu > "Go Offline..." (or Steam > Go Offline).
3. Click "Restart in Offline Mode".
4. Steam will restart without requiring an internet connection.
5. To go back online: Steam menu > "Go Online" and reconnect.
Note: Some games require an online check on first launch.`,
  },

  {
    id: 'steam-family-sharing',
    app: 'Steam',
    title: 'Enable Steam Family Sharing',
    keywords: ['steam', 'family', 'sharing', 'share', 'library', 'games', 'friend', 'account'],
    content: `To set up Steam Family Sharing:
1. On the computer you want to share FROM: open Steam Settings > Family tab.
2. Check "Authorize Library Sharing on this computer".
3. The other account must log in to Steam on the same computer at least once.
4. Once authorized, the other account can access your library from their own account.
5. Only one person can play a shared library at a time.`,
  },

  {
    id: 'steam-refund',
    app: 'Steam',
    title: 'Refund a game on Steam',
    keywords: ['steam', 'refund', 'money back', 'return', 'purchase', 'buy', 'refund game'],
    content: `To request a Steam refund:
1. Go to store.steampowered.com and log in, then click your username > "Store Transactions" (or help.steampowered.com).
2. Or in the Steam app: Steam menu > Help > Steam Support.
3. Click on the game you want to refund.
4. Select "I would like a refund" > "I'd like to request a refund".
5. Eligible if: purchased within 14 days AND played less than 2 hours.
6. Choose refund method (original payment or Steam wallet) and submit.`,
  },

  {
    id: 'steam-screenshot',
    app: 'Steam',
    title: 'Take and view screenshots in Steam',
    keywords: ['steam', 'screenshot', 'capture', 'photo', 'screenshot folder', 'f12', 'screenshot manager'],
    content: `To take and view screenshots in Steam:
1. While in a game, press F12 to take a screenshot (default hotkey).
2. To change the hotkey: Steam Settings > In-Game tab > Screenshot shortcut key.
3. To view screenshots: Steam menu > Screenshots, or in your Library right-click the game > Manage > View Screenshots.
4. Screenshots are saved locally. Click "Show on Disk" to open the folder.
5. You can upload screenshots to your Steam profile from the Screenshot Manager.`,
  },

  {
    id: 'steam-fps-overlay',
    app: 'Steam',
    title: 'Show FPS counter in Steam games',
    keywords: ['steam', 'fps', 'counter', 'overlay', 'performance', 'frame rate', 'frames per second', 'show fps'],
    content: `To show FPS in Steam games:
1. Open Steam Settings > In-Game tab.
2. Find "In-game FPS counter" dropdown.
3. Select position: Top-left, Top-right, Bottom-left, or Bottom-right.
4. Optionally check "High contrast color" for better visibility.
5. Launch any Steam game — the FPS counter will appear in the corner.
6. The Steam Overlay must be enabled for this to work (also in In-Game settings).`,
  },

  // ── Windows 11 ────────────────────────────────────────────────────────────

  {
    id: 'win-taskbar',
    app: 'Windows',
    title: 'Customize the Windows taskbar',
    keywords: ['windows', 'taskbar', 'customize', 'pin', 'unpin', 'move', 'align', 'hide', 'taskbar settings'],
    content: `To customize the Windows taskbar:
1. Right-click on an empty area of the taskbar > "Taskbar settings".
2. In Taskbar settings you can: show/hide Search, Task View, Widgets, Chat icons.
3. Scroll down to "Taskbar behaviors" to: change alignment (center or left), auto-hide, show badges.
4. To pin an app: find it in Start or search, right-click > "Pin to taskbar".
5. To unpin: right-click a pinned icon on the taskbar > "Unpin from taskbar".`,
  },

  {
    id: 'win-display',
    app: 'Windows',
    title: 'Change display resolution or refresh rate in Windows',
    keywords: ['windows', 'display', 'resolution', 'refresh rate', 'screen', 'monitor', 'hz', '4k', '1080p', 'scale'],
    content: `To change display resolution or refresh rate:
1. Right-click the Desktop > "Display settings".
2. Scroll down to "Scale & layout" > "Display resolution" dropdown to change resolution.
3. For refresh rate: scroll down to "Advanced display" > "Choose a refresh rate" dropdown.
4. For multiple monitors: at the top of Display settings, click the monitor you want to configure.
5. Click "Keep changes" to confirm or it reverts after 15 seconds.`,
  },

  {
    id: 'win-audio',
    app: 'Windows',
    title: 'Change audio output device or volume in Windows',
    keywords: ['windows', 'audio', 'sound', 'volume', 'speaker', 'headphones', 'output', 'device', 'default', 'microphone'],
    content: `To change audio output in Windows:
1. Click the speaker icon in the taskbar system tray (bottom-right).
2. Click the arrow (>) next to the volume slider to select a different audio output device.
3. Or right-click the speaker icon > "Sound settings" for full control.
4. In Sound settings: under "Output", choose your device from the dropdown.
5. To set a default device: right-click the speaker icon > "Open Sound settings" > scroll down to "Advanced" > "More sound settings" > right-click a device > "Set as Default Device".`,
  },

  {
    id: 'win-startup',
    app: 'Windows',
    title: 'Manage startup apps in Windows',
    keywords: ['windows', 'startup', 'start', 'apps', 'boot', 'autostart', 'disable startup', 'startup programs', 'task manager'],
    content: `To manage startup apps in Windows:
1. Press Ctrl+Shift+Esc to open Task Manager (or right-click taskbar > Task Manager).
2. Click "Startup apps" tab (or "Startup" in older Windows).
3. You'll see a list of apps that run on startup with their Startup impact.
4. Right-click an app > "Disable" to stop it from starting automatically.
5. Right-click > "Enable" to re-enable it.
6. Alternatively: Settings (Win+I) > Apps > Startup — same controls in a nicer interface.`,
  },

  {
    id: 'win-virtual-desktop',
    app: 'Windows',
    title: 'Use virtual desktops in Windows',
    keywords: ['windows', 'virtual desktop', 'task view', 'multiple desktops', 'workspace', 'new desktop', 'switch desktop'],
    content: `To use virtual desktops in Windows:
1. Press Win+Tab to open Task View.
2. Click "+ New desktop" at the top to create a new virtual desktop.
3. Drag windows between desktops in Task View.
4. Press Win+Ctrl+D to create a new desktop instantly.
5. Press Win+Ctrl+Left/Right arrows to switch between desktops.
6. Press Win+Ctrl+F4 to close the current desktop (windows move to the previous one).`,
  },

  {
    id: 'win-snap',
    app: 'Windows',
    title: 'Snap windows side by side in Windows',
    keywords: ['windows', 'snap', 'side by side', 'split screen', 'tile', 'window', 'snap layout', 'half screen'],
    content: `To snap windows in Windows 11:
1. Drag a window to the left or right edge of the screen to snap it to half.
2. Or: hover over the maximize button (top-right of a window) to see Snap Layouts — choose a layout.
3. Keyboard shortcut: Win+Left arrow snaps to left half, Win+Right to right half.
4. Win+Up maximizes, Win+Down restores/minimizes.
5. After snapping one window, Windows will show other open apps to fill the remaining space — click one.`,
  },

  {
    id: 'win-clipboard',
    app: 'Windows',
    title: 'Use clipboard history in Windows',
    keywords: ['windows', 'clipboard', 'history', 'paste', 'copy', 'clipboard manager', 'win v'],
    content: `To use clipboard history in Windows:
1. First enable it: Settings (Win+I) > System > Clipboard > toggle "Clipboard history" ON.
2. Copy several items as normal (Ctrl+C).
3. Press Win+V to open the clipboard history panel.
4. Click any item in the history to paste it.
5. You can also pin frequently used items so they stay in the history.`,
  },

  {
    id: 'win-dark-mode',
    app: 'Windows',
    title: 'Enable dark mode in Windows',
    keywords: ['windows', 'dark mode', 'dark', 'theme', 'night', 'light mode', 'personalize', 'color scheme'],
    content: `To enable dark mode in Windows:
1. Press Win+I to open Settings, or right-click Desktop > Personalize.
2. Go to Personalization > Colors.
3. Under "Choose your mode", select "Dark".
4. This applies dark mode to Windows, the Start menu, taskbar, and many apps.
5. Some apps have their own dark mode settings (e.g. Chrome, VS Code).`,
  },

  // ── OBS Studio ────────────────────────────────────────────────────────────

  {
    id: 'obs-recording',
    app: 'OBS Studio',
    title: 'Start recording in OBS Studio',
    keywords: ['obs', 'record', 'recording', 'capture', 'start recording', 'screen record', 'obs studio'],
    content: `To record your screen in OBS Studio:
1. Open OBS Studio.
2. In the Sources panel (bottom), click "+" > "Display Capture" to capture your screen, or "Window Capture" for a specific window, or "Game Capture" for games.
3. Give it a name and click OK, then click OK again.
4. Set your output folder: Settings > Output > Recording Path (Browse button).
5. Click "Start Recording" (bottom-right).
6. Click "Stop Recording" when done. The file saves to your chosen folder.`,
  },

  {
    id: 'obs-streaming',
    app: 'OBS Studio',
    title: 'Stream to Twitch or YouTube with OBS',
    keywords: ['obs', 'stream', 'streaming', 'twitch', 'youtube', 'live', 'broadcast', 'rtmp', 'stream key'],
    content: `To stream with OBS Studio:
1. Go to Settings > Stream.
2. Select Service: "Twitch", "YouTube", or other.
3. Click "Connect Account" (OAuth) or paste your Stream Key.
4. For Twitch stream key: go to Twitch Dashboard > Settings > Stream > Primary Stream Key, copy it.
5. For YouTube: go to YouTube Studio > Go Live > copy the Stream Key.
6. In OBS Settings > Output > set Bitrate (3500-6000 for 1080p), Encoder (NVENC if you have NVIDIA GPU).
7. Click "Start Streaming" in the main OBS window.`,
  },

  {
    id: 'obs-scene',
    app: 'OBS Studio',
    title: 'Create scenes and switch between them in OBS',
    keywords: ['obs', 'scene', 'scenes', 'switch', 'create scene', 'scene collection', 'transition'],
    content: `To use scenes in OBS:
1. In the Scenes panel (bottom-left), click "+" to add a new scene, give it a name.
2. With the new scene selected, add Sources to it (Display Capture, webcam, images, etc.).
3. To switch scenes: click the scene name in the Scenes panel, or set up hotkeys.
4. To add hotkeys: Settings > Hotkeys > find your scene > assign a key.
5. Scene transitions: click the "Scene Transitions" dropdown (between Scenes and Sources) to choose transition type (Cut, Fade, Stinger).`,
  },

  {
    id: 'obs-audio-mixer',
    app: 'OBS Studio',
    title: 'Set up audio sources in OBS',
    keywords: ['obs', 'audio', 'microphone', 'mic', 'desktop audio', 'mixer', 'sound', 'volume', 'noise'],
    content: `To configure audio in OBS:
1. OBS automatically adds Desktop Audio and Mic/Aux sources in the Audio Mixer (bottom).
2. Use the volume sliders in the Audio Mixer to balance levels. Green/yellow is good; stay out of red.
3. To add/remove audio devices: Settings > Audio > configure Desktop Audio and Mic/Aux dropdowns.
4. To mute a source: click the speaker icon next to it in the Audio Mixer.
5. For noise suppression: click the gear icon next to Mic > Filters > "+" > "Noise Suppression" (RNNoise recommended).`,
  },

  {
    id: 'obs-output-settings',
    app: 'OBS Studio',
    title: 'Change OBS output quality settings',
    keywords: ['obs', 'quality', 'bitrate', 'output', 'resolution', 'fps', '1080p', 'settings', 'encode', 'codec'],
    content: `To adjust OBS output quality:
1. Settings > Output tab.
2. Switch Output Mode to "Advanced" for more control.
3. Encoder: choose NVENC (NVIDIA), AMF (AMD), or x264 (CPU-based, universal).
4. Set Bitrate: 6000-8000 kbps for 1080p recording; 3500-6000 for streaming.
5. Settings > Video tab: set Base Resolution (your monitor) and Output Resolution (e.g. 1920x1080). Set FPS (30 or 60).
6. Apply and OK. Higher bitrate = better quality but larger file size.`,
  },

  // ── Discord ───────────────────────────────────────────────────────────────

  {
    id: 'discord-voice-settings',
    app: 'Discord',
    title: 'Change voice and audio settings in Discord',
    keywords: ['discord', 'voice', 'audio', 'microphone', 'settings', 'input', 'output', 'push to talk', 'voice activity'],
    content: `To configure voice settings in Discord:
1. Click the gear icon (User Settings) at the bottom-left next to your username.
2. Go to "Voice & Video" in the left sidebar.
3. Under "Input Device": select your microphone from the dropdown.
4. Under "Output Device": select your speakers or headphones.
5. Adjust Input Volume and Output Volume sliders.
6. Change Input Mode: "Voice Activity" (always on) or "Push to Talk" (hold a key).
7. Click "Let's Check" to test your mic.`,
  },

  {
    id: 'discord-screen-share',
    app: 'Discord',
    title: 'Share your screen in Discord',
    keywords: ['discord', 'screen share', 'screen', 'share', 'stream', 'watch', 'video', 'go live'],
    content: `To share your screen in Discord:
1. Join a voice channel.
2. At the bottom of the screen, click the monitor icon ("Screen") in the voice controls bar.
3. Or click the "Screen" button that appears at the bottom when in a voice call.
4. Choose which screen or window to share, then select quality settings.
5. Click "Go Live" to start sharing.
6. To stop: click the monitor icon again or click "Stop Streaming".
7. In DMs/group calls: click the screen icon in the call toolbar to start sharing.`,
  },

  {
    id: 'discord-notifications',
    app: 'Discord',
    title: 'Manage notifications in Discord',
    keywords: ['discord', 'notifications', 'mute', 'notifications settings', 'do not disturb', 'mentions', 'ping', 'suppress'],
    content: `To manage Discord notifications:
1. Right-click a server icon > "Notification Settings" to customize per-server.
2. Options: All Messages, Only @mentions, Nothing, or Custom.
3. To mute a channel: right-click a channel > Mute Channel (choose duration).
4. To set yourself as Do Not Disturb: click your status avatar at the bottom-left > "Do Not Disturb".
5. Global notification settings: User Settings (gear icon) > Notifications tab.`,
  },

  {
    id: 'discord-keybinds',
    app: 'Discord',
    title: 'Set up keyboard shortcuts in Discord',
    keywords: ['discord', 'keybind', 'shortcut', 'hotkey', 'push to talk', 'mute', 'keyboard', 'bind'],
    content: `To set up keybinds in Discord:
1. User Settings (gear icon, bottom-left) > Keybinds tab.
2. Click "Add a Keybind".
3. Choose an action: Push to Talk, Toggle Mute, Toggle Deafen, Open Overlay, etc.
4. Click the shortcut field and press the key combination you want.
5. Click "Finish" to save.
6. Push to Talk keybind also needs to be enabled: Voice & Video settings > Input Mode > Push to Talk.`,
  },

  // ── Google Chrome ─────────────────────────────────────────────────────────

  {
    id: 'chrome-settings',
    app: 'Google Chrome',
    title: 'Open Chrome Settings',
    keywords: ['chrome', 'settings', 'preferences', 'options', 'configure', 'google chrome settings'],
    content: `To open Chrome Settings:
1. Click the three-dot menu (⋮) in the top-right corner of Chrome.
2. Click "Settings" from the dropdown.
3. Or type chrome://settings in the address bar and press Enter.
4. Use the left sidebar to navigate: Autofill, Privacy, Appearance, Search Engine, etc.`,
  },

  {
    id: 'chrome-extensions',
    app: 'Google Chrome',
    title: 'Manage extensions in Chrome',
    keywords: ['chrome', 'extensions', 'add-on', 'plugin', 'extension', 'install extension', 'manage extensions', 'disable extension'],
    content: `To manage Chrome extensions:
1. Click the puzzle piece icon (Extensions) in the toolbar, or go to the three-dot menu > Extensions > Manage Extensions.
2. Or type chrome://extensions in the address bar.
3. Toggle extensions on/off with the switch.
4. Click "Details" to see permissions and options for each extension.
5. Click "Remove" to uninstall an extension.
6. To install new extensions: visit the Chrome Web Store (chromewebstore.google.com) and click "Add to Chrome".`,
  },

  {
    id: 'chrome-clear-cache',
    app: 'Google Chrome',
    title: 'Clear browsing data / cache in Chrome',
    keywords: ['chrome', 'clear cache', 'clear history', 'delete cookies', 'browsing data', 'clear data', 'storage', 'history'],
    content: `To clear cache and browsing data in Chrome:
1. Press Ctrl+Shift+Delete (Cmd+Shift+Delete on Mac) to open Clear Browsing Data.
2. Or: three-dot menu > Settings > Privacy and Security > Clear Browsing Data.
3. Choose time range (Last hour, Last 24 hours, All time, etc.).
4. Check the boxes: Browsing history, Cookies, Cached images and files.
5. Click "Clear data".
Note: Clearing cookies will sign you out of most websites.`,
  },

  {
    id: 'chrome-passwords',
    app: 'Google Chrome',
    title: 'View or manage saved passwords in Chrome',
    keywords: ['chrome', 'passwords', 'saved passwords', 'password manager', 'credentials', 'autofill', 'login'],
    content: `To manage saved passwords in Chrome:
1. Click the three-dot menu > Settings > Autofill & passwords > Password Manager.
2. Or type chrome://password-manager/passwords in the address bar.
3. Use the search bar to find a specific site's password.
4. Click on an entry to view/edit it (may require your computer password to reveal).
5. Click the delete (trash) icon to remove a saved password.
6. To turn off saving passwords: Password Manager > Settings > toggle "Offer to save passwords" off.`,
  },

  // ── VS Code ───────────────────────────────────────────────────────────────

  {
    id: 'vscode-settings',
    app: 'VS Code',
    title: 'Open settings in VS Code',
    keywords: ['vscode', 'vs code', 'settings', 'preferences', 'configure', 'options', 'editor settings'],
    content: `To open VS Code settings:
1. Press Ctrl+, (Cmd+, on Mac) to open Settings UI.
2. Or go to File > Preferences > Settings.
3. Use the search bar at the top to find a specific setting.
4. For JSON settings: click the "Open Settings (JSON)" icon (top-right corner of Settings, looks like a document with an arrow).
5. Workspace settings (project-specific) override User settings — select the "Workspace" tab in Settings.`,
  },

  {
    id: 'vscode-extensions',
    app: 'VS Code',
    title: 'Install extensions in VS Code',
    keywords: ['vscode', 'vs code', 'extension', 'plugin', 'install', 'marketplace', 'add', 'extension marketplace'],
    content: `To install extensions in VS Code:
1. Press Ctrl+Shift+X (Cmd+Shift+X) to open the Extensions panel, or click the blocks icon in the sidebar.
2. Search for the extension by name in the search bar.
3. Click the "Install" button next to the extension.
4. Some extensions require a reload — click "Reload Required" if prompted.
5. To disable/uninstall: in the Extensions panel, click on an installed extension, then click "Disable" or "Uninstall".`,
  },

  {
    id: 'vscode-terminal',
    app: 'VS Code',
    title: 'Open and use the terminal in VS Code',
    keywords: ['vscode', 'vs code', 'terminal', 'console', 'command line', 'bash', 'powershell', 'open terminal'],
    content: `To use the integrated terminal in VS Code:
1. Press Ctrl+\` (backtick) to toggle the terminal, or go to View > Terminal.
2. The terminal opens at the bottom panel, starting in your project folder.
3. To open a new terminal: click the "+" button in the terminal panel, or press Ctrl+Shift+\`.
4. Switch between terminals using the dropdown in the terminal panel.
5. To change the default shell: Ctrl+Shift+P > "Terminal: Select Default Profile" > choose PowerShell, Bash, etc.`,
  },

  // ── Spotify ───────────────────────────────────────────────────────────────

  {
    id: 'spotify-settings',
    app: 'Spotify',
    title: 'Open Spotify settings',
    keywords: ['spotify', 'settings', 'preferences', 'options', 'quality', 'configure'],
    content: `To open Spotify settings:
1. Click your profile picture or username in the top-right corner of Spotify.
2. Click "Settings" from the dropdown menu.
3. Or use the keyboard shortcut Ctrl+, (Windows/Linux).
4. In Settings you can adjust: Audio Quality, Downloads, Autoplay, Display options, Privacy, etc.`,
  },

  {
    id: 'spotify-crossfade',
    app: 'Spotify',
    title: 'Enable crossfade between songs in Spotify',
    keywords: ['spotify', 'crossfade', 'fade', 'transition', 'between songs', 'gapless', 'smooth'],
    content: `To enable crossfade in Spotify:
1. Open Spotify Settings (click your profile > Settings).
2. Scroll down to "Playback" section.
3. Find "Crossfade songs" and toggle it ON.
4. Drag the slider to set crossfade duration (1-12 seconds).
5. The crossfade will smoothly blend the end of one song into the start of the next.`,
  },

  {
    id: 'spotify-download',
    app: 'Spotify',
    title: 'Download songs or playlists in Spotify',
    keywords: ['spotify', 'download', 'offline', 'playlist', 'song', 'music', 'listen offline', 'save'],
    content: `To download music in Spotify (requires Premium):
1. Open the playlist, album, or podcast you want to download.
2. Toggle the "Download" switch at the top of the playlist/album page (shows a downward arrow icon).
3. Wait for the green downward-arrow icon to appear on all tracks — they're downloaded.
4. While offline, Spotify will play downloaded content automatically.
5. To check downloads: go to "Your Library" and filter by "Downloaded".`,
  },

  // ── Photoshop ─────────────────────────────────────────────────────────────

  {
    id: 'photoshop-layers',
    app: 'Adobe Photoshop',
    title: 'Work with layers in Photoshop',
    keywords: ['photoshop', 'layers', 'layer', 'new layer', 'blend', 'opacity', 'merge', 'flatten', 'group'],
    content: `To work with layers in Photoshop:
1. View > Show Layers (or F7) to open the Layers panel.
2. Click the "New Layer" icon (paper with folded corner) at the bottom to add a layer.
3. Drag layers up/down in the panel to change their stacking order.
4. Click the eye icon to hide/show a layer.
5. Adjust opacity using the Opacity slider at the top of the Layers panel.
6. Change blending mode with the dropdown next to Opacity (Normal, Multiply, Screen, etc.).
7. To merge: select layers with Ctrl+click, then Ctrl+E (Cmd+E) to merge selected.
8. Right-click a layer > "Duplicate Layer" to copy it.`,
  },

  {
    id: 'photoshop-export',
    app: 'Adobe Photoshop',
    title: 'Export / save as JPEG or PNG in Photoshop',
    keywords: ['photoshop', 'export', 'save', 'jpeg', 'jpg', 'png', 'webp', 'export as', 'save for web'],
    content: `To export from Photoshop:
1. File > Export > Export As (Alt+Shift+Ctrl+W / Alt+Shift+Cmd+W).
2. In the Export As dialog, choose Format: PNG, JPG, GIF, or WebP.
3. For JPG: adjust Quality slider (0-100). 80 is a good balance of quality and size.
4. For PNG: choose 8-bit (smaller) or 32-bit (larger, supports transparency fully).
5. Set the Width/Height if you want to resize.
6. Click "Export All" and choose a save location.
Alternative: File > Save a Copy (Ctrl+Alt+S) for a quick save without changing your working file.`,
  },

  {
    id: 'photoshop-select',
    app: 'Adobe Photoshop',
    title: 'Select and remove a background in Photoshop',
    keywords: ['photoshop', 'select', 'background', 'remove', 'magic wand', 'quick select', 'lasso', 'cut out', 'transparent'],
    content: `To remove a background in Photoshop:
Method 1 (AI Remove Background):
1. Window > Layers to open Layers panel. Double-click "Background" to unlock it.
2. Properties panel: click "Remove Background" button (uses AI). Done!

Method 2 (Quick Selection):
1. Select the Quick Selection tool (W key).
2. Paint over the subject you want to keep.
3. Click "Select and Mask" in the toolbar at the top.
4. Use the Refine Edge Brush tool to clean up edges (especially hair).
5. Set Output to: "New Layer with Layer Mask", click OK.`,
  },

  // ── Windows Subsystem / File Explorer ────────────────────────────────────

  {
    id: 'win-file-extensions',
    app: 'Windows',
    title: 'Show file extensions in Windows File Explorer',
    keywords: ['windows', 'file extensions', 'show extensions', 'file type', 'explorer', 'hidden files', '.txt', '.exe'],
    content: `To show file extensions in Windows:
1. Open File Explorer (Win+E).
2. Click the "View" menu in the top bar.
3. Click "Show" > check "File name extensions".
4. Extensions like .txt, .jpg, .exe will now appear on all filenames.
Alternatively: Click the three-dot (…) menu > Options > View tab > uncheck "Hide extensions for known file types" > OK.`,
  },

  {
    id: 'win-search',
    app: 'Windows',
    title: 'Search for files or apps in Windows',
    keywords: ['windows', 'search', 'find', 'file', 'app', 'search bar', 'everything', 'cortana', 'windows search'],
    content: `To search in Windows:
1. Press Win key and start typing to search for apps, files, or settings.
2. Or click the Search icon (magnifying glass) on the taskbar.
3. In the search results: click "Files" to filter to file results only.
4. For deeper file search: open File Explorer and use the search box in the top-right corner.
5. To search within a folder: open that folder in Explorer and type in the search box.
6. Press Enter on the best result to open it.`,
  },

  {
    id: 'win-screen-record',
    app: 'Windows',
    title: 'Record your screen in Windows (built-in)',
    keywords: ['windows', 'screen record', 'record screen', 'capture', 'xbox game bar', 'win g', 'clip', 'record'],
    content: `To record your screen in Windows (no extra software):
1. Press Win+G to open Xbox Game Bar (works in most apps and games).
2. In the Capture widget, click the record button (circle) to start recording.
3. Or press Win+Alt+R to start/stop recording directly.
4. A recording timer appears in the top-right corner while recording.
5. Press Win+Alt+R again (or click Stop in Game Bar) to stop.
6. Recordings save to: Videos > Captures folder.
Note: Xbox Game Bar can't capture the desktop or File Explorer — use OBS for that.`,
  },

  // ── VLC ───────────────────────────────────────────────────────────────────

  {
    id: 'vlc-subtitles',
    app: 'VLC',
    title: 'Add subtitles in VLC',
    keywords: ['vlc', 'subtitles', 'subtitle', 'captions', 'srt', 'add subtitles', 'enable subtitles'],
    content: `To add subtitles in VLC:
1. While playing a video, go to Subtitle menu > Add Subtitle File.
2. Browse to and select your .srt or .ass subtitle file.
3. Or if a subtitle is already embedded: Subtitle menu > Sub Track > pick the language.
4. To toggle subtitles on/off: press V or go to Subtitle > Sub Track > Disable.
5. To adjust subtitle delay: press H (slower/delay) or G (faster/advance) while playing.
6. VLC also automatically searches for subtitles: View > VLsub (if installed) or use online search.`,
  },

  {
    id: 'vlc-convert',
    app: 'VLC',
    title: 'Convert a video to a different format with VLC',
    keywords: ['vlc', 'convert', 'transcode', 'mp4', 'avi', 'format', 'video', 'export', 'compress'],
    content: `To convert video format with VLC:
1. Go to Media > Convert/Save (Ctrl+R).
2. Click "Add" and select your input video file.
3. Click "Convert/Save" button (bottom of dialog).
4. In the "Convert" dialog, set Profile: choose a format like "Video - H.264 + MP3 (MP4)".
5. Click the wrench icon to customize codec settings if needed.
6. Set the Destination file (click Browse) — give it a new name with the right extension.
7. Click "Start". VLC will convert the file.`,
  },

  // ── Notion ────────────────────────────────────────────────────────────────

  {
    id: 'notion-template',
    app: 'Notion',
    title: 'Use a template in Notion',
    keywords: ['notion', 'template', 'use template', 'page', 'database', 'add template', 'create from template'],
    content: `To use a template in Notion:
1. Click "+" next to a page in the left sidebar to create a new page.
2. In the new page, look for "New page" at the top — below the title there's a list of options including "Templates".
3. Click "Templates" to browse the template gallery.
4. Select a template that fits your needs (Meeting notes, Project tracker, etc.) and click "Use this template".
5. Or visit notion.so/templates in your browser for the full template library.
6. For existing databases: open the database > "New" dropdown > "New from template".`,
  },

  // ── Figma ─────────────────────────────────────────────────────────────────

  {
    id: 'figma-components',
    app: 'Figma',
    title: 'Create and use components in Figma',
    keywords: ['figma', 'component', 'create component', 'instance', 'reuse', 'master', 'symbol', 'design component'],
    content: `To create and use components in Figma:
1. Select any frame or group you want to turn into a component.
2. Press Ctrl+Alt+K (Cmd+Option+K on Mac) or right-click > "Create Component".
3. The element becomes a main component (shown with a purple diamond icon).
4. To use it: drag it from the Components panel (left sidebar > Assets tab) or copy-paste an existing instance.
5. Instances (copies) update when you edit the main component.
6. To detach an instance: right-click > "Detach Instance" — it becomes an independent copy.`,
  },

  // ── General computer tasks ────────────────────────────────────────────────

  {
    id: 'win-wifi',
    app: 'Windows',
    title: 'Connect to a Wi-Fi network in Windows',
    keywords: ['windows', 'wifi', 'wi-fi', 'wireless', 'internet', 'connect', 'network', 'network settings', 'password'],
    content: `To connect to Wi-Fi in Windows:
1. Click the Wi-Fi icon in the taskbar (bottom-right system tray).
2. If you don't see a Wi-Fi icon, click the network icon (may look like a globe or ethernet cable).
3. A panel shows available networks — click your network name.
4. Click "Connect".
5. Enter the Wi-Fi password and click "Next" or press Enter.
6. Windows connects and you're online.
For hidden networks: click "Show available networks" > "Connect to a hidden network" at the bottom.`,
  },

  {
    id: 'win-bluetooth',
    app: 'Windows',
    title: 'Connect a Bluetooth device in Windows',
    keywords: ['windows', 'bluetooth', 'pair', 'connect', 'headphones', 'speaker', 'mouse', 'keyboard', 'wireless'],
    content: `To connect a Bluetooth device in Windows:
1. Press Win+I > Bluetooth & devices.
2. Make sure Bluetooth is turned ON.
3. Put your device (headphones, mouse, etc.) into pairing mode (usually hold a button until LED flashes).
4. Click "+ Add device" > Bluetooth.
5. Your device should appear in the list — click it to pair.
6. Follow any on-screen instructions (some devices show a PIN to confirm).
7. Once connected, the device appears in the Bluetooth & devices list.`,
  },

  {
    id: 'win-uninstall',
    app: 'Windows',
    title: 'Uninstall an app in Windows',
    keywords: ['windows', 'uninstall', 'remove', 'delete', 'app', 'program', 'software', 'control panel'],
    content: `To uninstall an app in Windows:
1. Press Win+I > Apps > Installed apps.
2. Search for the app by name using the search box.
3. Click the three-dot menu (…) next to the app > "Uninstall".
4. Follow the uninstaller prompts.
Alternative: right-click the app in the Start menu > Uninstall.
For legacy programs: search "Add or remove programs" in Start and use the Control Panel method.`,
  },

  // ── Adobe Premiere Pro ────────────────────────────────────────────────────

  {
    id: 'premiere-import',
    app: 'Adobe Premiere Pro',
    title: 'Import media into Adobe Premiere Pro',
    keywords: ['premiere', 'premiere pro', 'import', 'media', 'footage', 'clip', 'file', 'project panel'],
    content: `To import media in Premiere Pro:
1. Open or create a project (File > New > Project).
2. In the Project panel (bottom-left), double-click empty space, or press Ctrl+I (Cmd+I).
3. Navigate to your files, select them, click Import.
4. Drag files from the Project panel to the Timeline to begin editing.
5. Alternatively drag files directly from Windows Explorer into the Project panel.`,
  },

  {
    id: 'premiere-export',
    app: 'Adobe Premiere Pro',
    title: 'Export / render a video in Adobe Premiere Pro',
    keywords: ['premiere', 'premiere pro', 'export', 'render', 'output', 'media encoder', 'h264', 'mp4', 'save video'],
    content: `To export from Premiere Pro:
1. Go to File > Export > Media (Ctrl+M / Cmd+M).
2. In the Export Settings dialog, choose Format: H.264 (for MP4).
3. Choose a Preset: "Match Source – High Bitrate" for best quality, or "YouTube 1080p HD".
4. Set Output Name (click the blue filename link) to choose save location.
5. Click Export to render immediately, or "Send to Media Encoder" to queue in the background.`,
  },

  {
    id: 'premiere-cut',
    app: 'Adobe Premiere Pro',
    title: 'Cut and trim clips in Adobe Premiere Pro',
    keywords: ['premiere', 'premiere pro', 'cut', 'trim', 'razor', 'split', 'blade', 'shorten', 'timeline'],
    content: `To cut clips in Premiere Pro:
1. Press C to select the Razor tool, then click on a clip in the timeline to cut it.
2. Press V to return to the Selection tool. Delete the unwanted section.
3. To ripple delete (close the gap): select the clip, press Shift+Delete.
4. To trim an edge: hover over the clip's start/end until the trim cursor appears, then drag.
5. Keyboard shortcut to split at playhead: position playhead, press Ctrl+K (Cmd+K).`,
  },

  {
    id: 'premiere-color',
    app: 'Adobe Premiere Pro',
    title: 'Color correct clips in Adobe Premiere Pro',
    keywords: ['premiere', 'premiere pro', 'color', 'correction', 'grade', 'lumetri', 'curves', 'exposure', 'white balance'],
    content: `To color correct in Premiere Pro:
1. Select the clip on the timeline.
2. Open the Lumetri Color panel: Window > Lumetri Color.
3. In Basic Correction: adjust Exposure, Contrast, Highlights, Shadows, Whites, Blacks.
4. Use White Balance sliders (Temperature/Tint) to fix color cast.
5. Click Creative tab for looks/LUTs. Click Curves for precise control.
6. To apply same grade to multiple clips: copy the clip > select others > Paste Attributes (Ctrl+Alt+V).`,
  },

  // ── Adobe After Effects ───────────────────────────────────────────────────

  {
    id: 'ae-composition',
    app: 'Adobe After Effects',
    title: 'Create a new composition in After Effects',
    keywords: ['after effects', 'ae', 'composition', 'comp', 'new', 'create', 'setup', 'resolution', 'fps'],
    content: `To create a new composition in After Effects:
1. Go to Composition > New Composition (Ctrl+N / Cmd+N).
2. Set Width and Height (e.g. 1920x1080), Frame Rate (24, 30, or 60 fps), and Duration.
3. Click OK.
4. Import footage: File > Import > File (Ctrl+I), then drag it into the composition timeline.
5. Press Spacebar to preview. Press 0 on numpad for RAM preview at full quality.`,
  },

  {
    id: 'ae-keyframe',
    app: 'Adobe After Effects',
    title: 'Animate with keyframes in After Effects',
    keywords: ['after effects', 'ae', 'keyframe', 'animate', 'motion', 'position', 'scale', 'rotation', 'opacity'],
    content: `To animate with keyframes in After Effects:
1. Select a layer in the timeline.
2. Press P (Position), S (Scale), R (Rotation), or T (Opacity) to reveal that property.
3. Move the playhead to the starting frame, click the stopwatch icon to create the first keyframe.
4. Move the playhead to another time, then change the property value — a new keyframe is created automatically.
5. Right-click a keyframe > Keyframe Assistant > Easy Ease for smooth animation.
6. Press U to show all keyframes on a selected layer.`,
  },

  {
    id: 'ae-export',
    app: 'Adobe After Effects',
    title: 'Export / render in After Effects',
    keywords: ['after effects', 'ae', 'export', 'render', 'output', 'render queue', 'media encoder', 'mp4'],
    content: `To export from After Effects:
1. Composition > Add to Render Queue (Ctrl+M) for lossless AVI/MOV.
2. In the Render Queue, click Output Module to choose format (AVI, QuickTime, etc.).
3. Click Output To to set the save location.
4. Click Render.
For H.264/MP4: Composition > Add to Adobe Media Encoder Queue (Ctrl+Alt+M), then render in Media Encoder with H.264 preset.`,
  },

  // ── Ableton Live ─────────────────────────────────────────────────────────

  {
    id: 'ableton-new-set',
    app: 'Ableton Live',
    title: 'Create a new project in Ableton Live',
    keywords: ['ableton', 'ableton live', 'new', 'project', 'set', 'session', 'arrangement', 'template'],
    content: `To start a new Ableton Live set:
1. Open Ableton Live and choose File > New Live Set.
2. Use Session View for clips and looping, or press Tab for Arrangement View.
3. Save early with File > Save Live Set As and choose a project folder.
4. Set tempo and time signature in the top-left control bar.
5. Add tracks from Create > Insert Audio Track or Insert MIDI Track.
6. Drag instruments, effects, samples, or clips from the browser on the left.`,
  },

  {
    id: 'ableton-record',
    app: 'Ableton Live',
    title: 'Record audio or MIDI in Ableton Live',
    keywords: ['ableton', 'ableton live', 'record', 'audio', 'midi', 'arm track', 'clip', 'input'],
    content: `To record in Ableton Live:
1. Choose an audio or MIDI track and click its Arm button.
2. For audio, select the correct input in the track's Audio From chooser.
3. For MIDI, load an instrument and select your controller as the input.
4. Turn on the metronome if needed and set the tempo.
5. Press the global Record button, then Play, or click an empty Session clip slot.
6. Press Spacebar to stop. Trim or move the new clip in Session or Arrangement View.`,
  },

  {
    id: 'ableton-export',
    app: 'Ableton Live',
    title: 'Export audio from Ableton Live',
    keywords: ['ableton', 'ableton live', 'export', 'render', 'mixdown', 'wav', 'mp3', 'audio file'],
    content: `To export audio from Ableton Live:
1. In Arrangement View, drag across the timeline to select the range to export.
2. Go to File > Export Audio/Video.
3. Set Rendered Track to Master for the full mix.
4. Choose sample rate and bit depth; WAV is best for quality.
5. Enable MP3 if you also need a small sharing file.
6. Click Export, choose a folder and filename, then wait for rendering to finish.`,
  },

  // ── CapCut ────────────────────────────────────────────────────────────────

  {
    id: 'capcut-trim',
    app: 'CapCut',
    title: 'Trim and cut clips in CapCut',
    keywords: ['capcut', 'trim', 'cut', 'split', 'clip', 'shorten', 'delete', 'video'],
    content: `To trim clips in CapCut (desktop):
1. Import your video by clicking "+ Import" or dragging it to the media panel.
2. Drag the clip to the timeline.
3. To trim: click the clip, drag the left or right edge to shorten it.
4. To split: move the playhead to the cut point, click the "Split" button (scissors icon) in the toolbar.
5. Select the unwanted segment and press Delete.`,
  },

  {
    id: 'capcut-music',
    app: 'CapCut',
    title: 'Add background music in CapCut',
    keywords: ['capcut', 'music', 'audio', 'sound', 'background', 'add music', 'song', 'track'],
    content: `To add music in CapCut:
1. In the timeline, click the "Audio" tab at the top.
2. Click "Music" to browse CapCut's library, or "Sounds" for short clips.
3. Alternatively click "Import" to use your own audio file.
4. Hover over a track and click the "+" button to add it to the timeline.
5. Drag the audio clip's edges to trim it. Drag it along the timeline to reposition.
6. Click the audio clip and adjust volume in the right-side panel.`,
  },

  {
    id: 'capcut-export',
    app: 'CapCut',
    title: 'Export a video from CapCut',
    keywords: ['capcut', 'export', 'save', 'download', 'output', 'resolution', 'quality', '1080p', '4k'],
    content: `To export from CapCut:
1. Click the "Export" button in the top-right corner.
2. Set Resolution (480p, 720p, 1080p, 2K, 4K) and Frame Rate.
3. Choose quality: higher = better quality but larger file.
4. Click "Export" and choose a save folder.
5. Wait for the export progress bar to complete.
6. The file is saved as an MP4 to your chosen location.`,
  },

  // ── Audacity ──────────────────────────────────────────────────────────────

  {
    id: 'audacity-record',
    app: 'Audacity',
    title: 'Record audio in Audacity',
    keywords: ['audacity', 'record', 'microphone', 'recording', 'audio', 'capture', 'voice'],
    content: `To record audio in Audacity:
1. Set your input device: in the toolbar, use the microphone dropdown to select your mic.
2. Set the track format: Tracks > Add New > Stereo Track (or Mono Track for voice).
3. Press the red Record button (R) to start recording.
4. Press Spacebar or the Stop button to stop.
5. Click the Play button to listen back.
6. To record a new take: press Shift+R to record on a new track without overwriting.`,
  },

  {
    id: 'audacity-noise',
    app: 'Audacity',
    title: 'Remove background noise in Audacity',
    keywords: ['audacity', 'noise', 'noise removal', 'background noise', 'hiss', 'hum', 'clean audio', 'noise reduction'],
    content: `To remove background noise in Audacity:
1. Select a short section of pure background noise (where only the noise is audible, no voice).
2. Go to Effect > Noise Reduction (in older versions: Effect > Noise Removal).
3. Click "Get Noise Profile" — Audacity samples the noise.
4. Select All (Ctrl+A) to select the entire track.
5. Go to Effect > Noise Reduction again, adjust Noise Reduction (dB) to ~12–18 dB.
6. Click OK. Preview first with the Preview button to check the result.`,
  },

  {
    id: 'audacity-export',
    app: 'Audacity',
    title: 'Export audio as MP3 or WAV in Audacity',
    keywords: ['audacity', 'export', 'save', 'mp3', 'wav', 'ogg', 'output', 'file', 'render'],
    content: `To export from Audacity:
1. Go to File > Export > Export as MP3 (or Export as WAV, etc.).
2. Choose a save location and filename.
3. For MP3: set Bit Rate Mode (Constant) and Quality (128 kbps standard, 320 kbps high quality).
4. Click Save, then fill in the metadata tags if prompted, click OK.
Note: Audacity may prompt you to install the LAME encoder for MP3 export on first use — follow the on-screen link.`,
  },

  // ── Final Cut Pro ────────────────────────────────────────────────────────

  {
    id: 'final-cut-import',
    app: 'Final Cut Pro',
    title: 'Import media into Final Cut Pro',
    keywords: ['final cut', 'final cut pro', 'fcp', 'import', 'media', 'library', 'event', 'files'],
    content: `To import media in Final Cut Pro:
1. Open or create a library.
2. Select an event in the sidebar, or create one with File > New > Event.
3. Click the Import Media button or press Cmd+I.
4. Choose files, a camera card, or a folder in the import window.
5. Pick whether to copy media into the library or leave files in place.
6. Click Import Selected. The clips appear in the selected event.`,
  },

  {
    id: 'final-cut-trim',
    app: 'Final Cut Pro',
    title: 'Trim clips on the magnetic timeline in Final Cut Pro',
    keywords: ['final cut', 'final cut pro', 'fcp', 'trim', 'cut', 'blade', 'magnetic timeline', 'clip'],
    content: `To trim in Final Cut Pro:
1. Drag clips from the browser to the magnetic timeline.
2. To shorten a clip, drag its left or right edge.
3. The magnetic timeline automatically closes gaps as clips move.
4. To split a clip, move the playhead and press Cmd+B for Blade.
5. Delete unwanted sections with Delete; connected clips stay attached.
6. Use the Precision Editor by double-clicking an edit point for fine trims.`,
  },

  {
    id: 'final-cut-export',
    app: 'Final Cut Pro',
    title: 'Export a video from Final Cut Pro',
    keywords: ['final cut', 'final cut pro', 'fcp', 'export', 'share', 'render', 'mp4', 'master file'],
    content: `To export from Final Cut Pro:
1. Select the project in the browser or timeline.
2. Click the Share button in the top-right, or choose File > Share.
3. Pick Export File, Apple Devices, YouTube, or another destination.
4. In Settings, choose format, codec, resolution, and quality.
5. Click Next, choose a filename and folder.
6. Click Save and wait for the background export to complete.`,
  },

  // ── FL Studio ────────────────────────────────────────────────────────────

  {
    id: 'fl-studio-new-project',
    app: 'FL Studio',
    title: 'Start a new project in FL Studio',
    keywords: ['fl studio', 'fruity loops', 'new', 'project', 'template', 'channel rack', 'playlist'],
    content: `To start a project in FL Studio:
1. Open FL Studio and choose File > New from template or File > New.
2. Set the tempo in the top toolbar.
3. Use the Channel Rack to build drum patterns.
4. Open the Playlist with F5 to arrange patterns and audio clips.
5. Open the Mixer with F9 to route sounds and add effects.
6. Save with File > Save As before recording or arranging much work.`,
  },

  {
    id: 'fl-studio-instrument',
    app: 'FL Studio',
    title: 'Add an instrument in FL Studio',
    keywords: ['fl studio', 'fruity loops', 'instrument', 'plugin', 'fl keys', 'piano roll', 'midi'],
    content: `To add an instrument in FL Studio:
1. In the Channel Rack, click the plus button.
2. Choose a plugin such as FL Keys, FLEX, Sytrus, or any installed VST.
3. Click the instrument channel to open its controls.
4. Right-click the channel and choose Piano Roll, or press F7.
5. Draw notes in the piano roll, or record from a MIDI keyboard.
6. Route the channel to a Mixer insert for volume, EQ, and effects.`,
  },

  {
    id: 'fl-studio-export',
    app: 'FL Studio',
    title: 'Export a mixdown from FL Studio',
    keywords: ['fl studio', 'fruity loops', 'export', 'render', 'mixdown', 'wav', 'mp3', 'audio'],
    content: `To export a mixdown in FL Studio:
1. Choose Song mode if exporting the full Playlist arrangement.
2. Go to File > Export and choose WAV, MP3, or both.
3. Pick a filename and save location.
4. In the render window, select Full song and set quality options.
5. Enable Split mixer tracks only if you need separate stems.
6. Click Start and wait for FL Studio to render the audio file.`,
  },

  // ── GarageBand ───────────────────────────────────────────────────────────

  {
    id: 'garageband-new-project',
    app: 'GarageBand',
    title: 'Create a new project in GarageBand',
    keywords: ['garageband', 'new', 'project', 'template', 'track', 'software instrument', 'audio'],
    content: `To create a GarageBand project:
1. Open GarageBand and click Empty Project, or choose a template.
2. Select a track type: Software Instrument, Audio, Drummer, or Guitar/Bass.
3. Click Create.
4. Set tempo, key, and time signature in the control bar.
5. Add more tracks with Track > New Track.
6. Save the project with File > Save As before adding many recordings or loops.`,
  },

  {
    id: 'garageband-record',
    app: 'GarageBand',
    title: 'Record vocals or guitar in GarageBand',
    keywords: ['garageband', 'record', 'vocals', 'guitar', 'microphone', 'audio track', 'input'],
    content: `To record audio in GarageBand:
1. Create an Audio track for microphone, guitar, or line input.
2. Choose the input source in Smart Controls or GarageBand settings.
3. Turn on monitoring if you need to hear yourself through headphones.
4. Set the playhead where recording should begin.
5. Click the red Record button or press R.
6. Press Spacebar to stop, then trim the region edges or record another take.`,
  },

  {
    id: 'garageband-export',
    app: 'GarageBand',
    title: 'Export a song from GarageBand',
    keywords: ['garageband', 'export', 'share', 'mp3', 'aac', 'song', 'mixdown', 'audio file'],
    content: `To export from GarageBand:
1. Finish the arrangement and set the cycle region if exporting only part of it.
2. Choose Share > Export Song to Disk.
3. Pick AAC, MP3, AIFF, or WAV.
4. Choose quality settings; MP3 is good for sharing, WAV is best for editing.
5. Enter a filename and save folder.
6. Click Export and wait for GarageBand to bounce the final audio file.`,
  },

  // ── HandBrake ─────────────────────────────────────────────────────────────

  {
    id: 'handbrake-convert',
    app: 'HandBrake',
    title: 'Convert a video file with HandBrake',
    keywords: ['handbrake', 'convert', 'compress', 'transcode', 'mp4', 'mkv', 'h264', 'h265', 'video', 'encode'],
    content: `To convert video with HandBrake:
1. Open HandBrake and click "Open Source" to load your video file.
2. Choose a Preset from the right panel (e.g. "Fast 1080p30" for a good balance).
3. For format: at the top, set Container to MP4. Under Video tab, set Codec to H.264 or H.265.
4. For quality: set RF (Constant Quality) — RF 22 is good for most content (lower = higher quality).
5. Click "Browse" next to Save As to set the output file location.
6. Click "Start Encode". Monitor progress in the bar at the bottom.`,
  },

  {
    id: 'handbrake-batch',
    app: 'HandBrake',
    title: 'Batch encode multiple files in HandBrake',
    keywords: ['handbrake', 'batch', 'multiple', 'queue', 'folder', 'bulk', 'encode multiple', 'files'],
    content: `To batch encode with HandBrake:
1. Open HandBrake. Open your first file with "Open Source".
2. Configure your settings (preset, quality, output folder).
3. Click "Add to Queue" (not Start Encode).
4. Open the next file, configure if needed, Add to Queue again.
5. Or use "Open Source > Folder" to batch-add an entire folder.
6. Click "Queue" button in the toolbar to view all queued jobs.
7. Click "Start Queue" to encode all files. HandBrake processes them one by one.`,
  },

  // ── Adobe Illustrator ─────────────────────────────────────────────────────

  {
    id: 'ai-new-doc',
    app: 'Adobe Illustrator',
    title: 'Create a new document in Adobe Illustrator',
    keywords: ['illustrator', 'adobe illustrator', 'new', 'document', 'artboard', 'canvas', 'create', 'setup'],
    content: `To create a new document in Illustrator:
1. Go to File > New (Ctrl+N / Cmd+N).
2. Choose a category (Print, Web, Mobile, etc.) or enter custom dimensions.
3. Set Width, Height, Units, and Color Mode (RGB for screen, CMYK for print).
4. Set number of Artboards if you need multiple pages.
5. Click Create.
6. To add more artboards later: use the Artboard tool (Shift+O), then click in an empty area or use the Properties panel.`,
  },

  {
    id: 'ai-export',
    app: 'Adobe Illustrator',
    title: 'Export as SVG or PNG from Adobe Illustrator',
    keywords: ['illustrator', 'adobe illustrator', 'export', 'svg', 'png', 'jpg', 'save', 'export as', 'artboard'],
    content: `To export from Illustrator:
For SVG: File > Export > Export As > choose SVG > Export.
For PNG/JPG: File > Export > Export for Screens (Alt+Ctrl+E / Alt+Cmd+E).
1. In Export for Screens: select artboards or assets.
2. Set format (PNG, JPG, SVG) and scale (1x, 2x for retina).
3. Choose output folder. Click Export Artboard.
For quick Save as SVG: File > Save As > choose SVG, adjust settings in the SVG Options dialog.`,
  },

  {
    id: 'ai-pen-tool',
    app: 'Adobe Illustrator',
    title: 'Use the Pen tool in Adobe Illustrator',
    keywords: ['illustrator', 'pen tool', 'path', 'anchor', 'bezier', 'draw', 'vector', 'curve'],
    content: `To use the Pen tool in Illustrator:
1. Press P to select the Pen tool.
2. Click to create straight-line anchor points.
3. Click and drag to create curved (Bezier) anchor points.
4. To close a path: click the first anchor point (a small circle appears).
5. To adjust a curve: hold Alt (Option) and click an anchor point to convert it.
6. Press Ctrl (Cmd) to temporarily switch to Direct Selection tool while drawing to adjust anchors.
7. To end an open path without closing: press Escape or Ctrl+click away.`,
  },

  // ── Adobe Lightroom ───────────────────────────────────────────────────────

  {
    id: 'lr-import',
    app: 'Adobe Lightroom',
    title: 'Import photos into Adobe Lightroom',
    keywords: ['lightroom', 'adobe lightroom', 'import', 'photos', 'images', 'catalog', 'add photos'],
    content: `To import photos in Lightroom:
1. Click the Import button (bottom-left of Library module) or press Ctrl+Shift+I.
2. In the left panel, navigate to the folder containing your photos.
3. Select the photos you want to import (or click "Check All").
4. Choose how to handle files: Copy (copies to a new location), Move, Add (links in place).
5. Set the destination folder (right panel).
6. Click Import (bottom-right). Photos appear in the Library grid.`,
  },

  {
    id: 'lr-edit',
    app: 'Adobe Lightroom',
    title: 'Edit / develop a photo in Adobe Lightroom',
    keywords: ['lightroom', 'adobe lightroom', 'edit', 'develop', 'exposure', 'contrast', 'color', 'white balance', 'tone'],
    content: `To edit a photo in Lightroom:
1. Click on a photo in Library, then press D (or click Develop at top) to enter Develop module.
2. In the Basic panel (right side): adjust Exposure, Contrast, Highlights, Shadows, Whites, Blacks.
3. Adjust White Balance: use the dropdown (Daylight, Cloudy, etc.) or drag Temp/Tint sliders.
4. Use the HSL/Color panel to target specific colors.
5. Use Tone Curve for advanced contrast control.
6. Press backslash \ to toggle before/after comparison.`,
  },

  {
    id: 'lr-export',
    app: 'Adobe Lightroom',
    title: 'Export photos from Adobe Lightroom',
    keywords: ['lightroom', 'adobe lightroom', 'export', 'save', 'jpg', 'jpeg', 'tiff', 'resize', 'output'],
    content: `To export photos from Lightroom:
1. Select one or more photos in the Library.
2. File > Export (Ctrl+Shift+E / Cmd+Shift+E) or right-click > Export.
3. Set Export Location (folder to save to).
4. File Settings: choose Format (JPEG, TIFF, PNG), Quality (80–90 for JPEG is typical).
5. Image Sizing: optionally resize (e.g., Long Edge: 2000px for web).
6. Click Export. Files are saved to the chosen folder.
Tip: Save your settings as a Preset by clicking "Add" in the Presets list.`,
  },

  // ── GIMP ──────────────────────────────────────────────────────────────────

  {
    id: 'gimp-crop',
    app: 'GIMP',
    title: 'Crop an image in GIMP',
    keywords: ['gimp', 'crop', 'trim', 'resize canvas', 'cut', 'image', 'selection'],
    content: `To crop in GIMP:
1. Open image: File > Open.
2. Select the Crop tool (Shift+C) from the toolbox.
3. Click and drag on the image to define the crop area.
4. Adjust the selection handles as needed.
5. Press Enter to apply the crop.
Alternatively: use Image > Canvas Size to set exact dimensions, then flatten.
For autocrop (remove borders): Image > Autocrop Image.`,
  },

  {
    id: 'gimp-export',
    app: 'GIMP',
    title: 'Export / save as JPEG or PNG in GIMP',
    keywords: ['gimp', 'export', 'save', 'jpeg', 'jpg', 'png', 'output', 'file', 'overwrite'],
    content: `To export from GIMP:
1. File > Export As (Shift+Ctrl+E / Shift+Cmd+E) — saves in a different format than .xcf.
2. Type the filename with the extension you want: photo.jpg or image.png.
3. Click Export.
4. For JPEG: adjust quality (80–90 is good), click Export again.
5. For PNG: choose compression level, click Export.
Note: "Save" in GIMP saves as .xcf (GIMP's native format). Always use "Export As" for JPEG/PNG.`,
  },

  {
    id: 'gimp-layers',
    app: 'GIMP',
    title: 'Work with layers in GIMP',
    keywords: ['gimp', 'layers', 'layer', 'new layer', 'merge', 'flatten', 'opacity', 'blend mode'],
    content: `To work with layers in GIMP:
1. Open Layers panel: Windows > Dockable Dialogs > Layers (or press Ctrl+L).
2. To add a new layer: Layer > New Layer (Shift+Ctrl+N), or click the new-layer icon in the Layers panel.
3. Click a layer in the panel to select it. Drag to reorder.
4. Click the eye icon to hide/show a layer.
5. Adjust opacity with the Opacity slider at the top of the Layers panel.
6. To merge visible layers: Image > Flatten Image (merges all into one).`,
  },

  // ── Inkscape ─────────────────────────────────────────────────────────────

  {
    id: 'inkscape-new-document',
    app: 'Inkscape',
    title: 'Create a new document in Inkscape',
    keywords: ['inkscape', 'new', 'document', 'canvas', 'page', 'vector', 'svg', 'setup'],
    content: `To create a new Inkscape document:
1. Open Inkscape and choose File > New.
2. Set page size in File > Document Properties.
3. Choose units such as px, mm, or in.
4. Use the page border as your export area.
5. Save early with File > Save As and choose SVG for editable vector work.
6. Use layers from Layer > Layers and Objects to organize artwork.`,
  },

  {
    id: 'inkscape-shapes-text',
    app: 'Inkscape',
    title: 'Draw shapes and text in Inkscape',
    keywords: ['inkscape', 'shape', 'rectangle', 'circle', 'text', 'draw', 'fill', 'stroke'],
    content: `To draw in Inkscape:
1. Pick a shape tool from the left toolbar, such as Rectangle or Ellipse.
2. Click and drag on the canvas to create the shape.
3. Use the Fill and Stroke panel to change color, outline, and width.
4. Select the Text tool, click the canvas, and type your text.
5. Use the Select tool to move, resize, rotate, or align objects.
6. Hold Ctrl while resizing to keep proportions.`,
  },

  {
    id: 'inkscape-export',
    app: 'Inkscape',
    title: 'Export SVG or PNG from Inkscape',
    keywords: ['inkscape', 'export', 'save', 'svg', 'png', 'image', 'vector', 'raster'],
    content: `To export from Inkscape:
1. Save editable work as SVG with File > Save As.
2. For PNG, select File > Export.
3. Choose export area: Page, Drawing, Selection, or Custom.
4. Set image size or DPI in the export panel.
5. Choose a filename and folder.
6. Click Export. Use SVG for vector editing and PNG for sharing or web images.`,
  },

  // ── Paint.NET ────────────────────────────────────────────────────────────

  {
    id: 'paintnet-open-image',
    app: 'Paint.NET',
    title: 'Open and edit an image in Paint.NET',
    keywords: ['paint.net', 'paintnet', 'open', 'image', 'edit', 'photo', 'tools', 'canvas'],
    content: `To open an image in Paint.NET:
1. Start Paint.NET and choose File > Open.
2. Select a PNG, JPG, BMP, or other image file.
3. Use the Tools panel for selection, paint, text, shapes, and move tools.
4. Use Adjustments for brightness, contrast, hue, or black and white.
5. Use Effects for blur, sharpen, distort, or artistic filters.
6. Save a copy before making destructive edits.`,
  },

  {
    id: 'paintnet-crop',
    app: 'Paint.NET',
    title: 'Crop an image in Paint.NET',
    keywords: ['paint.net', 'paintnet', 'crop', 'trim', 'selection', 'resize', 'canvas', 'photo'],
    content: `To crop in Paint.NET:
1. Open the image.
2. Choose the Rectangle Select tool from the Tools panel.
3. Drag a box around the area you want to keep.
4. Adjust the selection handles if needed.
5. Go to Image > Crop to Selection.
6. Use Image > Resize afterward if you need exact pixel dimensions.
7. Save or export the cropped image.`,
  },

  {
    id: 'paintnet-layers-export',
    app: 'Paint.NET',
    title: 'Use layers and export from Paint.NET',
    keywords: ['paint.net', 'paintnet', 'layers', 'layer', 'export', 'save', 'png', 'jpg'],
    content: `To use layers and export in Paint.NET:
1. Open Layers with Window > Layers if the panel is hidden.
2. Click Add New Layer for text, shapes, or edits you want separate.
3. Reorder layers by dragging them in the Layers panel.
4. Toggle visibility with the checkbox next to a layer.
5. Save editable work as .pdn to preserve layers.
6. Use File > Save As for PNG or JPG; Paint.NET will flatten a copy when needed.`,
  },

  // ── Canva ─────────────────────────────────────────────────────────────────

  {
    id: 'canva-new',
    app: 'Canva',
    title: 'Create a new design in Canva',
    keywords: ['canva', 'new', 'create', 'design', 'template', 'poster', 'social media', 'presentation', 'start'],
    content: `To create a new design in Canva:
1. Go to canva.com and sign in.
2. Click "Create a design" (top-right) and search for a format (Instagram Post, YouTube Thumbnail, Presentation, etc.).
3. Or type custom dimensions by clicking "Custom size".
4. Click the format to open the editor.
5. Browse Templates on the left panel, click one to apply it.
6. Or start with a blank canvas.`,
  },

  {
    id: 'canva-text',
    app: 'Canva',
    title: 'Add and edit text in Canva',
    keywords: ['canva', 'text', 'add text', 'font', 'typography', 'heading', 'edit text', 'color', 'size'],
    content: `To add text in Canva:
1. Click "Text" in the left sidebar.
2. Click "Add a heading", "Add a subheading", or "Add a little bit of body text".
3. A text box appears — click it to type your text.
4. Use the toolbar at the top to change Font, Size, Bold/Italic, Color, Alignment.
5. To move: click and drag the text box. To resize: drag the corners.
6. To duplicate a text element: select it, press Ctrl+D.`,
  },

  {
    id: 'canva-export',
    app: 'Canva',
    title: 'Download / export a design from Canva',
    keywords: ['canva', 'download', 'export', 'save', 'png', 'jpg', 'pdf', 'share', 'output'],
    content: `To download from Canva:
1. Click "Share" button in the top-right corner.
2. Click "Download".
3. Choose file type: PNG (best for images/logos), JPG (smaller file), PDF Print (for printing), MP4 (for videos).
4. Select pages if it's a multi-page design.
5. Click "Download".
Tip: For transparent background (PNG), check "Transparent background" if available (requires Canva Pro).`,
  },

  // ── Blender ───────────────────────────────────────────────────────────────

  {
    id: 'blender-navigate',
    app: 'Blender',
    title: 'Navigate the 3D viewport in Blender',
    keywords: ['blender', 'navigate', 'viewport', 'pan', 'zoom', 'rotate', 'view', 'camera', '3d'],
    content: `To navigate Blender's 3D viewport:
- Rotate view: Middle Mouse Button + drag
- Pan view: Shift + Middle Mouse Button + drag
- Zoom: scroll wheel
- Numpad 1/3/7: front/right/top orthographic views
- Numpad 5: toggle orthographic/perspective
- Numpad 0: camera view
- Press ~ (tilde) > "View Selected" to focus on selected object
Without numpad: go to View menu > Viewpoint for all angles.`,
  },

  {
    id: 'blender-render',
    app: 'Blender',
    title: 'Render an image or animation in Blender',
    keywords: ['blender', 'render', 'rendering', 'image', 'animation', 'cycles', 'eevee', 'output', 'save render'],
    content: `To render in Blender:
1. Set render engine: Properties panel (right) > Render Properties > Render Engine (Cycles or EEVEE).
2. Set output resolution in Output Properties (printer icon) > Resolution.
3. Render image: press F12 or Render > Render Image.
4. Render animation: F11 opens last render; Ctrl+F12 starts animation render.
5. To save a render: in the Image Editor that opens, Image > Save As (Alt+S).
6. For animation output: set Output Path and Format (MP4/FFmpeg) in Output Properties before rendering.`,
  },

  {
    id: 'blender-materials',
    app: 'Blender',
    title: 'Add a material / color to an object in Blender',
    keywords: ['blender', 'material', 'color', 'texture', 'shader', 'principled bsdf', 'surface', 'object color'],
    content: `To add a material in Blender:
1. Select your object (right-click in viewport or click).
2. Open the Properties panel (right side) > Material Properties (sphere icon).
3. Click "+ New" to create a new material.
4. In the Base Color field, click the color swatch to pick a color.
5. Adjust Roughness (0 = mirror, 1 = fully matte) and Metallic sliders.
6. For textures: click the dot next to Base Color > Image Texture, then Open an image file.
7. Press Z > Rendered in viewport to see the material in real time.`,
  },

  {
    id: 'blender-new-project',
    app: 'Blender',
    title: 'Start a new scene in Blender',
    keywords: ['blender', 'new scene', 'startup', 'project', 'cube', 'save file', 'workspace'],
    content: `To start a Blender scene:
1. Open Blender and choose General from the splash screen.
2. Keep or delete the default cube with X > Delete.
3. Use File > Save As to save the .blend file early.
4. Pick a workspace at the top: Layout, Modeling, Sculpting, UV Editing, Shading, or Animation.
5. Add objects from Add > Mesh, Curve, Light, or Camera.
6. Save often with Ctrl+S as you build the scene.`,
  },

  {
    id: 'blender-add-mesh',
    app: 'Blender',
    title: 'Add a mesh object in Blender',
    keywords: ['blender', 'add mesh', 'cube', 'sphere', 'cylinder', 'plane', 'object', 'mesh menu'],
    content: `To add a mesh in Blender:
1. Go to the 3D Viewport.
2. Press Shift+A or click Add in the top-left viewport menu.
3. Choose Mesh.
4. Pick Cube, UV Sphere, Cylinder, Plane, Cone, Torus, or another primitive.
5. Use the small operator panel at bottom-left to adjust size, segments, or radius.
6. Move or scale the new object with G, R, and S.`,
  },

  {
    id: 'blender-transform-object',
    app: 'Blender',
    title: 'Move, rotate, and scale objects in Blender',
    keywords: ['blender', 'move', 'rotate', 'scale', 'transform', 'g r s', 'axis', 'object mode'],
    content: `To transform objects in Blender:
1. Select the object in Object Mode.
2. Press G to move, R to rotate, or S to scale.
3. Press X, Y, or Z after the transform key to lock to that axis.
4. Type a number for exact values, then press Enter.
5. Use the transform gizmo in the toolbar for mouse controls.
6. Press N to open the sidebar and edit Location, Rotation, and Scale numerically.`,
  },

  {
    id: 'blender-edit-mode',
    app: 'Blender',
    title: 'Edit vertices, edges, and faces in Blender',
    keywords: ['blender', 'edit mode', 'vertices', 'edges', 'faces', 'mesh edit', 'tab'],
    content: `To edit a mesh in Blender:
1. Select a mesh object.
2. Press Tab to enter Edit Mode.
3. Press 1 for vertex select, 2 for edge select, or 3 for face select.
4. Select parts of the mesh by clicking, box select with B, or circle select with C.
5. Move, rotate, or scale selected components with G, R, and S.
6. Press Tab again to return to Object Mode.`,
  },

  {
    id: 'blender-extrude',
    app: 'Blender',
    title: 'Extrude geometry in Blender',
    keywords: ['blender', 'extrude', 'face', 'edge', 'vertex', 'modeling', 'edit mode'],
    content: `To extrude in Blender:
1. Select a mesh and press Tab for Edit Mode.
2. Select a face, edge, or vertex.
3. Press E to extrude.
4. Move the new geometry with the mouse, or press X, Y, or Z to constrain direction.
5. Type a distance and press Enter for precision.
6. Use Ctrl+Z if the extrusion creates unwanted overlapping geometry.`,
  },

  {
    id: 'blender-bevel',
    app: 'Blender',
    title: 'Bevel edges in Blender',
    keywords: ['blender', 'bevel', 'rounded edge', 'chamfer', 'ctrl b', 'segments', 'modeling'],
    content: `To bevel edges in Blender:
1. Select a mesh and press Tab for Edit Mode.
2. Select one or more edges.
3. Press Ctrl+B to start Bevel.
4. Drag to set bevel width.
5. Scroll the mouse wheel to add segments for a smoother round edge.
6. Use the bottom-left operator panel to fine tune Width, Segments, and Profile.`,
  },

  {
    id: 'blender-loop-cut',
    app: 'Blender',
    title: 'Add a loop cut in Blender',
    keywords: ['blender', 'loop cut', 'ctrl r', 'edge loop', 'modeling', 'mesh'],
    content: `To add a loop cut in Blender:
1. Select the mesh and press Tab for Edit Mode.
2. Press Ctrl+R to activate Loop Cut.
3. Hover over the mesh to preview the loop direction.
4. Scroll to choose the number of cuts.
5. Click once to confirm the loop.
6. Slide the loop to position it, then click again or press Enter.`,
  },

  {
    id: 'blender-subdivision',
    app: 'Blender',
    title: 'Add a subdivision surface modifier in Blender',
    keywords: ['blender', 'subdivision', 'subdivision surface', 'modifier', 'smooth', 'subsurf'],
    content: `To smooth a model with Subdivision Surface:
1. Select the object.
2. Open Modifiers in the Properties panel.
3. Click Add Modifier > Subdivision Surface.
4. Set Viewport Levels to 1 or 2 while working.
5. Set Render Levels higher only if needed.
6. Add support loops or creases if edges become too rounded.
7. Apply the modifier only when you need real geometry.`,
  },

  {
    id: 'blender-boolean',
    app: 'Blender',
    title: 'Cut shapes with a Boolean modifier in Blender',
    keywords: ['blender', 'boolean', 'difference', 'union', 'intersect', 'cut hole', 'modifier'],
    content: `To use a Boolean modifier in Blender:
1. Create the main object and the cutter object.
2. Select the main object.
3. Open Modifiers > Add Modifier > Boolean.
4. Choose Difference, Union, or Intersect.
5. Set Object to the cutter object with the eyedropper or dropdown.
6. Hide the cutter to preview the result.
7. Apply the modifier when the cut looks correct.`,
  },

  {
    id: 'blender-sculpt',
    app: 'Blender',
    title: 'Start sculpting in Blender',
    keywords: ['blender', 'sculpt', 'brush', 'dyntopo', 'clay', 'smooth', 'sculpt mode'],
    content: `To sculpt in Blender:
1. Select a mesh object.
2. Switch to the Sculpting workspace or choose Sculpt Mode.
3. Pick a brush such as Draw, Clay Strips, Grab, Smooth, or Inflate.
4. Adjust Radius and Strength in the top toolbar.
5. Hold Shift to smooth with most brushes.
6. Use a high resolution mesh, multires modifier, or dynamic topology for detail.`,
  },

  {
    id: 'blender-uv-unwrap',
    app: 'Blender',
    title: 'UV unwrap a model in Blender',
    keywords: ['blender', 'uv unwrap', 'uv editing', 'seams', 'unwrap', 'texture coordinates'],
    content: `To UV unwrap in Blender:
1. Select the mesh and go to the UV Editing workspace.
2. Press Tab for Edit Mode.
3. Select edges where the model should open.
4. Press Ctrl+E > Mark Seam.
5. Select the whole mesh with A.
6. Press U > Unwrap.
7. Arrange UV islands in the UV editor before painting or applying image textures.`,
  },

  {
    id: 'blender-image-texture',
    app: 'Blender',
    title: 'Apply an image texture in Blender',
    keywords: ['blender', 'image texture', 'texture', 'material', 'shader', 'uv', 'base color'],
    content: `To apply an image texture in Blender:
1. Select the object and open the Shading workspace.
2. Create or select a material.
3. Add an Image Texture node with Shift+A > Texture > Image Texture.
4. Click Open and choose the image file.
5. Connect Color to the Principled BSDF Base Color input.
6. UV unwrap the model if the texture appears stretched or misaligned.`,
  },

  {
    id: 'blender-camera',
    app: 'Blender',
    title: 'Set up a camera in Blender',
    keywords: ['blender', 'camera', 'view', 'frame', 'render camera', 'numpad 0'],
    content: `To set up a camera in Blender:
1. Add a camera with Shift+A > Camera if none exists.
2. Select the camera and move it with G and rotate with R.
3. Press Numpad 0 to view through the camera.
4. Use Ctrl+Alt+Numpad 0 to align the camera to the current viewport.
5. Adjust focal length and depth of field in Camera properties.
6. Frame the subject inside the camera border before rendering.`,
  },

  {
    id: 'blender-lighting',
    app: 'Blender',
    title: 'Add and adjust lights in Blender',
    keywords: ['blender', 'light', 'lighting', 'area light', 'point light', 'sun', 'render'],
    content: `To light a scene in Blender:
1. Press Shift+A > Light.
2. Choose Point, Sun, Spot, or Area.
3. Move the light into position with G.
4. Open Light properties to adjust Power, Color, Size, and Shadow settings.
5. Use Area lights for soft studio-style lighting.
6. Switch viewport to Rendered mode to preview the lighting result.`,
  },

  {
    id: 'blender-world-background',
    app: 'Blender',
    title: 'Change world background in Blender',
    keywords: ['blender', 'world', 'background', 'hdri', 'environment', 'sky', 'render'],
    content: `To change the world background:
1. Open World properties in the Properties panel.
2. Use the Color swatch to set a simple background color.
3. For an HDRI, go to Shading workspace and switch Shader Editor to World.
4. Add Environment Texture and load the HDRI image.
5. Connect it to the Background node Color input.
6. Adjust Strength to control environment brightness.`,
  },

  {
    id: 'blender-render-settings',
    app: 'Blender',
    title: 'Choose render settings in Blender',
    keywords: ['blender', 'render settings', 'cycles', 'eevee', 'resolution', 'samples', 'output'],
    content: `To set render settings in Blender:
1. Open Render Properties.
2. Choose EEVEE for speed or Cycles for realistic lighting.
3. Set samples for quality; higher samples reduce noise but render slower.
4. Open Output Properties and set resolution.
5. Choose frame range for animation.
6. Set output folder and file format before rendering.`,
  },

  {
    id: 'blender-animation-keyframes',
    app: 'Blender',
    title: 'Animate with keyframes in Blender',
    keywords: ['blender', 'animation', 'keyframe', 'timeline', 'insert keyframe', 'move object'],
    content: `To animate in Blender:
1. Select the object to animate.
2. Move the timeline playhead to frame 1.
3. Set the object's starting location, rotation, or scale.
4. Press I and choose Location, Rotation, Scale, or LocRotScale.
5. Move to a later frame and change the transform.
6. Press I again to insert another keyframe.
7. Press Spacebar to preview the animation.`,
  },

  {
    id: 'blender-graph-editor',
    app: 'Blender',
    title: 'Edit animation curves in Blender',
    keywords: ['blender', 'graph editor', 'f-curve', 'easing', 'keyframe', 'animation curve'],
    content: `To edit animation curves:
1. Create keyframes on an object.
2. Open the Graph Editor from an editor type menu or Animation workspace.
3. Select the object with animated properties.
4. Click keyframes or curve handles in the graph.
5. Press T to change interpolation, such as Linear, Bezier, or Constant.
6. Move handles to adjust easing and timing.`,
  },

  {
    id: 'blender-rig-armature',
    app: 'Blender',
    title: 'Create a simple armature in Blender',
    keywords: ['blender', 'armature', 'rig', 'bones', 'skeleton', 'parent', 'pose mode'],
    content: `To create a basic rig in Blender:
1. Add an armature with Shift+A > Armature > Single Bone.
2. Enter Edit Mode to extrude and position bones.
3. Align bones inside the mesh.
4. Select the mesh, then Shift-select the armature.
5. Press Ctrl+P and choose With Automatic Weights.
6. Switch to Pose Mode and rotate bones to test deformation.`,
  },

  {
    id: 'blender-weight-paint',
    app: 'Blender',
    title: 'Weight paint a rigged mesh in Blender',
    keywords: ['blender', 'weight paint', 'weights', 'armature', 'deformation', 'brush'],
    content: `To weight paint in Blender:
1. Select the rigged mesh.
2. Switch to Weight Paint mode.
3. Select a vertex group or bone influence from the list.
4. Paint red for strong influence and blue for none.
5. Adjust brush Strength and Radius in the toolbar.
6. Pose the rig to test deformation, then repaint problem areas.`,
  },

  {
    id: 'blender-particles',
    app: 'Blender',
    title: 'Add a particle system in Blender',
    keywords: ['blender', 'particles', 'hair', 'emitter', 'particle system', 'simulation'],
    content: `To add particles in Blender:
1. Select the object that will emit particles.
2. Open Particle properties.
3. Click + to add a particle system.
4. Choose Emitter for moving particles or Hair for strands.
5. Adjust Number, Lifetime, Velocity, and Size.
6. Press Play on the timeline to preview emitter particles.
7. Use Children settings for denser hair or grass.`,
  },

  {
    id: 'blender-geometry-nodes',
    app: 'Blender',
    title: 'Start with Geometry Nodes in Blender',
    keywords: ['blender', 'geometry nodes', 'nodes', 'procedural', 'modifier', 'node tree'],
    content: `To use Geometry Nodes:
1. Select an object.
2. Open the Geometry Nodes workspace.
3. Click New to create a node tree.
4. Use Group Input and Group Output as the start and end.
5. Add nodes with Shift+A, such as Transform Geometry, Instance on Points, or Join Geometry.
6. Connect sockets from left to right.
7. Change node values and watch the viewport update.`,
  },

  {
    id: 'blender-compositor',
    app: 'Blender',
    title: 'Use the compositor in Blender',
    keywords: ['blender', 'compositor', 'nodes', 'render layers', 'post processing', 'viewer'],
    content: `To use the compositor:
1. Render an image or set up the scene.
2. Open the Compositing workspace.
3. Enable Use Nodes.
4. Connect Render Layers to Composite for final output.
5. Add nodes such as Color Balance, Blur, Glare, or Viewer.
6. Use Backdrop to preview changes behind the node editor.
7. Render again to output the composited result.`,
  },

  {
    id: 'blender-grease-pencil',
    app: 'Blender',
    title: 'Draw with Grease Pencil in Blender',
    keywords: ['blender', 'grease pencil', 'draw', '2d animation', 'stroke', 'brush'],
    content: `To draw with Grease Pencil:
1. Add a Grease Pencil object from Shift+A > Grease Pencil.
2. Switch to Draw Mode.
3. Choose a brush and material color.
4. Draw strokes in the viewport.
5. Use Edit Mode to select and adjust points.
6. For animation, draw on different timeline frames or use onion skinning.`,
  },

  {
    id: 'blender-import-model',
    app: 'Blender',
    title: 'Import a model into Blender',
    keywords: ['blender', 'import', 'obj', 'fbx', 'gltf', 'stl', 'model file'],
    content: `To import a model:
1. Go to File > Import.
2. Choose the format, such as OBJ, FBX, glTF, STL, or Collada.
3. Browse to the model file.
4. Check import options in the side panel if needed.
5. Click Import.
6. If the model is too large or small, select it and press S to scale.
7. Save the scene after import.`,
  },

  {
    id: 'blender-export-model',
    app: 'Blender',
    title: 'Export a model from Blender',
    keywords: ['blender', 'export', 'obj', 'fbx', 'gltf', 'stl', 'model', 'selected objects'],
    content: `To export a model:
1. Select the object or objects to export.
2. Go to File > Export.
3. Choose OBJ, FBX, glTF, STL, or another format.
4. Enable Selected Objects if you only want selected items.
5. Set scale, axis, and format options if needed.
6. Choose a filename and click Export.
7. Test the exported file in the target app if possible.`,
  },

  {
    id: 'blender-origin-pivot',
    app: 'Blender',
    title: 'Set origin and pivot in Blender',
    keywords: ['blender', 'origin', 'pivot', 'set origin', '3d cursor', 'transform center'],
    content: `To set an object's origin:
1. Select the object in Object Mode.
2. Move the 3D Cursor if needed with Shift+Right Click or the 3D Cursor tool.
3. Right-click the object and choose Set Origin.
4. Pick Origin to Geometry, Origin to 3D Cursor, or Geometry to Origin.
5. Change Pivot Point from the viewport header for transforms.
6. Test rotation or scaling to confirm the pivot behaves correctly.`,
  },

  {
    id: 'blender-collections',
    app: 'Blender',
    title: 'Organize objects with collections in Blender',
    keywords: ['blender', 'collection', 'outliner', 'organize', 'hide objects', 'scene hierarchy'],
    content: `To organize with collections:
1. Open the Outliner.
2. Right-click and choose New Collection.
3. Name the collection clearly.
4. Drag objects into the collection, or select objects and press M.
5. Use the eye icon to hide a collection in the viewport.
6. Use the checkbox or render icon to control whether it appears in final renders.`,
  },

  {
    id: 'blender-snap',
    app: 'Blender',
    title: 'Use snapping in Blender',
    keywords: ['blender', 'snap', 'snapping', 'grid', 'vertex', 'edge', 'face', 'align'],
    content: `To use snapping in Blender:
1. Enable snapping with the magnet icon in the viewport header.
2. Open the snapping dropdown next to the magnet.
3. Choose Increment, Vertex, Edge, Face, or Object.
4. Move an object with G and it will snap to the selected target type.
5. Hold Ctrl during transforms for temporary snapping.
6. Use snapping when aligning objects, vertices, or modular pieces.`,
  },

  {
    id: 'blender-measure',
    app: 'Blender',
    title: 'Measure distance and dimensions in Blender',
    keywords: ['blender', 'measure', 'dimensions', 'ruler', 'units', 'distance', 'scale'],
    content: `To measure in Blender:
1. Press N to open the sidebar.
2. Select an object and check Dimensions under the Item tab.
3. Use Scene properties > Units to set Metric, Imperial, or Blender units.
4. Activate the Measure tool from the left toolbar.
5. Click and drag in the viewport to measure distance.
6. Apply scale with Ctrl+A > Scale if dimensions behave unexpectedly.`,
  },

  {
    id: 'blender-shortcuts',
    app: 'Blender',
    title: 'Use essential Blender shortcuts',
    keywords: ['blender', 'shortcuts', 'hotkeys', 'g r s', 'tab', 'shift a', 'x delete'],
    content: `Essential Blender shortcuts:
1. Shift+A opens the Add menu.
2. G moves, R rotates, and S scales.
3. X deletes selected objects or components.
4. Tab switches between Object Mode and Edit Mode.
5. Ctrl+Z undoes the last action.
6. A selects all, Alt+A deselects all in many contexts.
7. N opens the sidebar and T toggles the toolbar.`,
  },

  // ── Microsoft Word ────────────────────────────────────────────────────────

  {
    id: 'word-format',
    app: 'Microsoft Word',
    title: 'Format text in Microsoft Word',
    keywords: ['word', 'microsoft word', 'format', 'bold', 'italic', 'font', 'size', 'heading', 'style', 'text'],
    content: `To format text in Word:
1. Select the text you want to format (click and drag, or Ctrl+A for all).
2. Use the Home tab ribbon: B (bold), I (italic), U (underline), font dropdown, size dropdown.
3. Keyboard shortcuts: Ctrl+B (bold), Ctrl+I (italic), Ctrl+U (underline).
4. Apply heading styles: select text, click Heading 1 / Heading 2 in the Styles group.
5. To clear formatting: select text, click the eraser icon ("Clear All Formatting") in Home tab.`,
  },

  {
    id: 'word-pdf',
    app: 'Microsoft Word',
    title: 'Save a Word document as PDF',
    keywords: ['word', 'microsoft word', 'pdf', 'save as', 'export', 'convert', 'print to pdf'],
    content: `To save as PDF in Word:
1. Go to File > Save As (or File > Export).
2. Click "Browse" to choose a location.
3. In the "Save as type" dropdown, select PDF (*.pdf).
4. Click Save.
Alternative: File > Export > Create PDF/XPS Document > Publish.
Or: File > Print > choose "Microsoft Print to PDF" as the printer > Print.`,
  },

  {
    id: 'word-track-changes',
    app: 'Microsoft Word',
    title: 'Use Track Changes in Microsoft Word',
    keywords: ['word', 'microsoft word', 'track changes', 'review', 'comment', 'accept', 'reject', 'redline'],
    content: `To use Track Changes in Word:
1. Review tab > click "Track Changes" to turn it on (toggle).
2. Now any edits you make are marked in colored text (insertions) or strikethrough (deletions).
3. To add a comment: select text > Review > New Comment, type your note.
4. To accept a change: right-click it > Accept, or use Review > Accept > Accept All Changes.
5. To reject a change: right-click > Reject, or Review > Reject > Reject All Changes.
6. To see the final clean version: Review > Show Markup > uncheck all.`,
  },

  // ── Microsoft Excel ───────────────────────────────────────────────────────

  {
    id: 'excel-formula',
    app: 'Microsoft Excel',
    title: 'Enter formulas in Microsoft Excel',
    keywords: ['excel', 'microsoft excel', 'formula', 'sum', 'average', 'if', 'vlookup', 'calculate', 'function'],
    content: `To enter formulas in Excel:
1. Click a cell. Type = to start a formula.
2. Common formulas: =SUM(A1:A10), =AVERAGE(B1:B10), =COUNT(C1:C10), =MAX(D1:D10).
3. IF formula: =IF(A1>10,"Yes","No")
4. VLOOKUP: =VLOOKUP(lookup_value, table_range, column_index, FALSE)
5. Press Enter to confirm. Press Escape to cancel.
6. To copy a formula down: select the cell, hover over the bottom-right corner until you see a + cross, then drag down.`,
  },

  {
    id: 'excel-chart',
    app: 'Microsoft Excel',
    title: 'Create a chart in Microsoft Excel',
    keywords: ['excel', 'microsoft excel', 'chart', 'graph', 'bar', 'pie', 'line', 'plot', 'visualize', 'data'],
    content: `To create a chart in Excel:
1. Select the data you want to chart (including headers).
2. Go to Insert tab > Charts section.
3. Click the chart type (Bar, Column, Line, Pie, Scatter, etc.).
4. The chart appears on the sheet. Click it to select.
5. Use the Chart Design tab (appears when chart is selected) to change chart type, colors, layout.
6. To move the chart to its own sheet: right-click the chart > Move Chart > New Sheet.`,
  },

  {
    id: 'excel-freeze',
    app: 'Microsoft Excel',
    title: 'Freeze rows or columns in Microsoft Excel',
    keywords: ['excel', 'microsoft excel', 'freeze', 'freeze panes', 'freeze row', 'header', 'scroll', 'lock row'],
    content: `To freeze rows/columns in Excel:
1. To freeze the top row: View tab > Freeze Panes > Freeze Top Row.
2. To freeze the first column: View > Freeze Panes > Freeze First Column.
3. To freeze multiple rows/columns: click the cell below and to the right of where you want to freeze (e.g. click B2 to freeze row 1 and column A), then View > Freeze Panes > Freeze Panes.
4. To unfreeze: View > Freeze Panes > Unfreeze Panes.`,
  },

  {
    id: 'excel-pivot-table',
    app: 'Microsoft Excel',
    title: 'Create a PivotTable in Microsoft Excel',
    keywords: ['excel', 'microsoft excel', 'pivot table', 'pivottable', 'summarize', 'group data', 'analyze data'],
    content: `To create a PivotTable in Excel:
1. Click anywhere inside the data range and make sure the first row contains headers.
2. Open the Insert tab and click PivotTable.
3. Confirm the selected table or range, choose New Worksheet, and click OK.
4. In the PivotTable Fields panel, drag fields into Rows, Columns, Values, and Filters.
5. Use the dropdown beside a Values field to change Sum to Count, Average, or another calculation.
6. Use PivotTable Design to adjust the layout and formatting.`,
  },

  // ── Microsoft PowerPoint ──────────────────────────────────────────────────

  {
    id: 'ppt-slide',
    app: 'Microsoft PowerPoint',
    title: 'Add and format slides in PowerPoint',
    keywords: ['powerpoint', 'microsoft powerpoint', 'slide', 'add slide', 'new slide', 'layout', 'delete slide', 'duplicate'],
    content: `To work with slides in PowerPoint:
1. To add a new slide: Home tab > New Slide, or press Ctrl+M.
2. Right-click in the slide panel (left) > "New Slide" or "Duplicate Slide".
3. To change layout: Home > Layout > choose a layout (Title, Content, Blank, etc.).
4. To delete: click the slide in the left panel, press Delete.
5. To reorder: drag slides up/down in the left panel.
6. To hide a slide: right-click > "Hide Slide" (it won't show during presentation).`,
  },

  {
    id: 'ppt-present',
    app: 'Microsoft PowerPoint',
    title: 'Present a PowerPoint slideshow',
    keywords: ['powerpoint', 'microsoft powerpoint', 'present', 'slideshow', 'start presentation', 'fullscreen', 'slide show', 'f5'],
    content: `To present in PowerPoint:
1. Press F5 to start the slideshow from the beginning.
2. Press Shift+F5 to start from the current slide.
3. Navigate: arrow keys, spacebar (next), or click.
4. Press B to black out the screen; press any key to return.
5. Press Esc to exit the presentation.
6. Presenter View (with two monitors): Slide Show tab > Use Presenter View. Shows notes and next slide on your screen, clean view on projector.`,
  },

  {
    id: 'ppt-export',
    app: 'Microsoft PowerPoint',
    title: 'Export PowerPoint as PDF or video',
    keywords: ['powerpoint', 'microsoft powerpoint', 'export', 'pdf', 'video', 'mp4', 'save as', 'convert'],
    content: `To export from PowerPoint:
For PDF: File > Save As > change type to PDF > Save.
For Video (MP4): File > Export > Create a Video > choose quality (Full HD 1080p) > Use Recorded Timings or set seconds per slide > Create Video > save.
For Images (each slide as PNG): File > Export > Change File Type > PNG > Save As, then choose "All Slides".`,
  },

  // ── Microsoft Outlook ─────────────────────────────────────────────────────

  {
    id: 'outlook-email',
    app: 'Microsoft Outlook',
    title: 'Compose and send an email in Outlook',
    keywords: ['outlook', 'microsoft outlook', 'email', 'compose', 'send', 'new email', 'reply', 'forward'],
    content: `To compose and send email in Outlook:
1. Click "New Email" (Ctrl+N) to open a new message window.
2. In the To field, type the recipient's email address (or start typing a name to search contacts).
3. Fill in the Subject and body.
4. To attach a file: Insert > Attach File, or drag-and-drop a file into the message.
5. Click Send (Ctrl+Enter).
6. To reply: select an email, press Ctrl+R (reply) or Ctrl+Shift+R (reply all) or Ctrl+F (forward).`,
  },

  {
    id: 'outlook-calendar',
    app: 'Microsoft Outlook',
    title: 'Add a calendar event in Outlook',
    keywords: ['outlook', 'microsoft outlook', 'calendar', 'event', 'meeting', 'appointment', 'schedule', 'reminder'],
    content: `To add a calendar event in Outlook:
1. Click the Calendar icon in the bottom-left navigation bar.
2. Click the date/time slot you want, or press Ctrl+N for a new appointment.
3. Fill in the Subject, Location, Start time, End time.
4. To invite people: click "Invite Attendees" and add email addresses in the To field.
5. Set a Reminder from the dropdown (15 minutes before, 1 hour, etc.).
6. Click Save & Close (or Send if inviting others).`,
  },

  {
    id: 'outlook-signature',
    app: 'Microsoft Outlook',
    title: 'Set an email signature in Outlook',
    keywords: ['outlook', 'microsoft outlook', 'signature', 'email signature', 'auto signature', 'sign off'],
    content: `To set a signature in Outlook:
1. File > Options > Mail > Signatures (or in a new email, Insert > Signature > Signatures).
2. Click "New" to create a new signature, give it a name.
3. Type and format your signature in the editor (name, title, company, phone).
4. Under "Choose default signature", set this signature for new messages and/or replies.
5. Click OK. Your signature will auto-append to new emails.`,
  },

  // ── Microsoft OneNote ────────────────────────────────────────────────────

  {
    id: 'onenote-notebook-page',
    app: 'Microsoft OneNote',
    title: 'Create a notebook and page in OneNote',
    keywords: ['onenote', 'microsoft onenote', 'notebook', 'section', 'page', 'new', 'notes'],
    content: `To create notes in OneNote:
1. Open OneNote and choose File > New Notebook, or click the notebook dropdown.
2. Name the notebook and choose OneDrive or local storage if available.
3. Click Add section to create a topic area.
4. Click Add page in the page list.
5. Click anywhere on the page and start typing.
6. Rename pages and sections so they are easy to find later.`,
  },

  {
    id: 'onenote-insert-content',
    app: 'Microsoft OneNote',
    title: 'Insert images, files, and links in OneNote',
    keywords: ['onenote', 'microsoft onenote', 'insert', 'image', 'picture', 'file', 'link', 'attachment'],
    content: `To insert content in OneNote:
1. Open the page where you want the content.
2. Go to Insert > Pictures to add an image from your device.
3. Use Insert > File Attachment to attach a file.
4. Use Insert > File Printout to place document pages into the note.
5. Paste links directly, or use Insert > Link for custom text.
6. Drag inserted items around the page to arrange them freely.`,
  },

  {
    id: 'onenote-sync',
    app: 'Microsoft OneNote',
    title: 'Sync a OneNote notebook',
    keywords: ['onenote', 'microsoft onenote', 'sync', 'onedrive', 'cloud', 'backup', 'notebook'],
    content: `To sync OneNote:
1. Store the notebook on OneDrive or SharePoint for cloud sync.
2. Click the notebook name, then open notebook sync status.
3. Choose Sync Now for one notebook or Sync All.
4. Check for warning icons beside notebooks or sections.
5. Keep OneNote open until sync finishes if you added large files.
6. On another device, sign in with the same Microsoft account and open the notebook.`,
  },

  // ── Microsoft Teams ───────────────────────────────────────────────────────

  {
    id: 'teams-meeting',
    app: 'Microsoft Teams',
    title: 'Join or start a meeting in Microsoft Teams',
    keywords: ['teams', 'microsoft teams', 'meeting', 'join', 'start', 'video call', 'conference', 'meet now'],
    content: `To join/start a Teams meeting:
1. To start an instant meeting: click the camera icon "Meet now" or Calendar > Meet Now.
2. To join a scheduled meeting: go to Calendar tab, find the meeting, click Join.
3. Or click the meeting link in a chat/email and click "Join now".
4. Before joining: set your camera, microphone, and background (blur/virtual backgrounds).
5. During the meeting: mute/unmute with Ctrl+Shift+M, toggle camera with Ctrl+Shift+O.`,
  },

  {
    id: 'teams-share-screen',
    app: 'Microsoft Teams',
    title: 'Share your screen in Microsoft Teams',
    keywords: ['teams', 'microsoft teams', 'screen share', 'share', 'present', 'window', 'desktop', 'share screen'],
    content: `To share your screen in Teams:
1. During a meeting, click the share icon (↑ box) in the meeting controls.
2. Choose what to share: Desktop (entire screen), Window (specific app), PowerPoint, or Whiteboard.
3. For Window: click the specific app window you want to share.
4. A red border appears around the shared content.
5. To stop sharing: click "Stop presenting" in the top bar, or click the share icon again.
6. System audio: enable "Include computer sound" toggle before sharing.`,
  },

  {
    id: 'teams-background',
    app: 'Microsoft Teams',
    title: 'Change background in Microsoft Teams',
    keywords: ['teams', 'microsoft teams', 'background', 'virtual background', 'blur', 'replace background', 'custom background'],
    content: `To change your background in Teams:
1. Before a meeting: click "Background effects" (the person+star icon) on the pre-join screen.
2. During a meeting: click the three-dot (...) menu > "Background effects" (or "Apply background effects").
3. Choose: Blur (soft blur of background), or one of the preset backgrounds.
4. To upload a custom background: click "Add new" and select an image from your computer.
5. Click Apply and turn on video.`,
  },

  // ── Google Docs ───────────────────────────────────────────────────────────

  {
    id: 'gdocs-share',
    app: 'Google Docs',
    title: 'Share a Google Doc',
    keywords: ['google docs', 'share', 'collaborate', 'link', 'permission', 'edit', 'comment', 'view', 'access'],
    content: `To share a Google Doc:
1. Click the blue "Share" button in the top-right.
2. To share with specific people: type their email address, set permission (Viewer, Commenter, or Editor), click Send.
3. To share via link: click "Change to anyone with the link", choose permission level, copy the link.
4. To restrict access: set "Restricted" to allow only specific people.
5. Click Done when finished.`,
  },

  {
    id: 'gdocs-export',
    app: 'Google Docs',
    title: 'Download / export a Google Doc',
    keywords: ['google docs', 'download', 'export', 'word', 'docx', 'pdf', 'save', 'offline'],
    content: `To download a Google Doc:
1. File > Download.
2. Choose format: Microsoft Word (.docx), PDF (.pdf), Plain Text (.txt), etc.
3. The file saves to your default downloads folder.
For printing: File > Print (Ctrl+P).
For offline access: File > Make Available Offline (requires Google Docs offline extension in Chrome).`,
  },

  {
    id: 'gdocs-comment',
    app: 'Google Docs',
    title: 'Add comments in Google Docs',
    keywords: ['google docs', 'comment', 'suggestion', 'review', 'note', 'feedback', 'annotate'],
    content: `To add comments in Google Docs:
1. Select the text you want to comment on.
2. Insert > Comment (Ctrl+Alt+M), or click the comment icon (speech bubble) in the toolbar.
3. Type your comment and click "Comment".
4. To suggest edits: View > Suggesting mode (or click the pencil icon top-right > Suggesting).
5. To resolve a comment: click "Resolve" next to it.
6. To reply to a comment: click on it and type in the reply box.`,
  },

  // ── Google Drive ──────────────────────────────────────────────────────────

  {
    id: 'gdrive-upload',
    app: 'Google Drive',
    title: 'Upload files to Google Drive',
    keywords: ['google drive', 'drive', 'upload', 'file', 'folder', 'cloud', 'backup'],
    content: `To upload to Google Drive:
1. Go to drive.google.com and sign in.
2. Click New in the top-left.
3. Choose File upload or Folder upload.
4. Select the files or folder from your computer.
5. Watch the upload progress in the bottom-right panel.
6. When finished, the items appear in My Drive and can be opened or shared.`,
  },

  {
    id: 'gdrive-share',
    app: 'Google Drive',
    title: 'Share a file or folder in Google Drive',
    keywords: ['google drive', 'drive', 'share', 'link', 'permission', 'viewer', 'editor', 'access'],
    content: `To share from Google Drive:
1. Right-click a file or folder and choose Share.
2. Add people by email, or open General access for a link.
3. Choose Viewer, Commenter, or Editor permission.
4. Click Copy link if sharing by URL.
5. Click Send or Done.
6. To remove access later, open Share again and change permissions or remove people.`,
  },

  {
    id: 'gdrive-organize-storage',
    app: 'Google Drive',
    title: 'Organize folders and manage storage in Google Drive',
    keywords: ['google drive', 'drive', 'folder', 'organize', 'move', 'storage', 'quota', 'trash'],
    content: `To organize Google Drive:
1. Click New > Folder to create folders for projects or categories.
2. Drag files into folders, or right-click > Move to.
3. Use Search in Drive to find files by name, owner, or type.
4. Star important files from the right-click menu.
5. Check storage at the bottom-left of Drive.
6. Empty Trash to permanently free space after deleting large files.`,
  },

  // ── Google Sheets ─────────────────────────────────────────────────────────

  {
    id: 'gsheets-formula',
    app: 'Google Sheets',
    title: 'Enter formulas in Google Sheets',
    keywords: ['google sheets', 'sheets', 'formula', 'sum', 'average', 'if', 'calculate', 'spreadsheet'],
    content: `To enter formulas in Google Sheets:
1. Click a cell and type = to begin.
2. Use common functions like =SUM(A1:A10), =AVERAGE(B1:B10), or =COUNT(C:C).
3. Press Enter to apply the formula.
4. Drag the fill handle at the cell corner to copy it down.
5. Click a formula cell to edit it in the formula bar.
6. Use Insert > Function to browse categories if you do not know the formula name.`,
  },

  {
    id: 'gsheets-chart',
    app: 'Google Sheets',
    title: 'Create a chart in Google Sheets',
    keywords: ['google sheets', 'sheets', 'chart', 'graph', 'bar', 'line', 'pie', 'visualize'],
    content: `To create a chart in Google Sheets:
1. Select the data range, including column headers.
2. Click Insert > Chart.
3. Sheets creates a suggested chart on the sheet.
4. In Chart editor, choose chart type such as column, line, pie, or scatter.
5. Use Setup to change data range and series.
6. Use Customize to edit titles, colors, legend, and axes.`,
  },

  {
    id: 'gsheets-share-freeze',
    app: 'Google Sheets',
    title: 'Share a sheet and freeze rows in Google Sheets',
    keywords: ['google sheets', 'sheets', 'share', 'freeze', 'row', 'header', 'collaborate', 'permission'],
    content: `To share and freeze rows in Google Sheets:
1. Click Share in the top-right.
2. Add people by email or copy a link.
3. Choose Viewer, Commenter, or Editor permission.
4. To freeze headers, select View > Freeze.
5. Choose 1 row, 2 rows, or Up to current row.
6. Frozen rows stay visible while scrolling through the sheet.`,
  },

  {
    id: 'gsheets-table',
    app: 'Google Sheets',
    title: 'Create and format a table in Google Sheets',
    keywords: ['google sheets', 'sheets', 'create table', 'table', 'format as table', 'structured data', 'spreadsheet'],
    content: `To create a table in Google Sheets:
1. Select the cells containing your data, including the header row.
2. Open Format > Convert to table, or use Insert > Table when that option is available.
3. Confirm the selected range and whether the table has headers.
4. Choose a table style and column types.
5. Use the header menus to sort, filter, or change column settings.
6. If table features are unavailable, use Format > Alternating colors and Data > Create a filter.`,
  },

  {
    id: 'gsheets-font-size',
    app: 'Google Sheets',
    title: 'Increase font size in Google Sheets',
    keywords: ['google sheets', 'sheets', 'font size', 'increase font', 'larger text', 'text size', 'format text'],
    content: `To increase font size in Google Sheets:
1. Select the cell or range whose text you want to resize.
2. Find the font-size box in the toolbar, usually showing a number such as 10.
3. Click the plus button beside it, or open the size box and enter a larger number.
4. Press Enter to apply a typed size.
5. To resize all cells, click the blank square above row 1 and left of column A first.
6. Use Format > Theme if you want to change the spreadsheet's overall text style.`,
  },

  // ── Google Slides ─────────────────────────────────────────────────────────

  {
    id: 'gslides-add-slide',
    app: 'Google Slides',
    title: 'Add and format slides in Google Slides',
    keywords: ['google slides', 'slides', 'add slide', 'new slide', 'layout', 'theme', 'presentation'],
    content: `To add slides in Google Slides:
1. Open a presentation at slides.google.com.
2. Click the plus button in the toolbar, or press Ctrl+M.
3. Use the dropdown next to plus to choose a layout.
4. Click Theme to apply a visual style.
5. Add text boxes, images, shapes, or charts from the Insert menu.
6. Drag slides in the left panel to reorder them.`,
  },

  {
    id: 'gslides-present',
    app: 'Google Slides',
    title: 'Present in Google Slides',
    keywords: ['google slides', 'slides', 'present', 'slideshow', 'speaker notes', 'fullscreen'],
    content: `To present Google Slides:
1. Open the presentation.
2. Click Slideshow in the top-right.
3. Use arrow keys, spacebar, or click to move through slides.
4. Open Presenter view if you need speaker notes and a timer.
5. Use the three-dot menu during playback for captions or autoplay options.
6. Press Esc to leave the slideshow.`,
  },

  {
    id: 'gslides-export-share',
    app: 'Google Slides',
    title: 'Export or share Google Slides',
    keywords: ['google slides', 'slides', 'export', 'download', 'pdf', 'pptx', 'share', 'link'],
    content: `To export or share Google Slides:
1. Click Share to invite people or copy a permissioned link.
2. Choose Viewer, Commenter, or Editor access.
3. To download, choose File > Download.
4. Pick Microsoft PowerPoint (.pptx), PDF, PNG, or JPEG.
5. For PDF handouts, choose File > Print preview first if needed.
6. Confirm the downloaded file in your browser downloads folder.`,
  },

  // ── Gmail ─────────────────────────────────────────────────────────────────

  {
    id: 'gmail-labels',
    app: 'Gmail',
    title: 'Create and use labels in Gmail',
    keywords: ['gmail', 'label', 'folder', 'organize', 'tag', 'filter', 'category', 'inbox', 'sort'],
    content: `To create and use labels in Gmail:
1. In the left sidebar, scroll down and click "+ Create new label".
2. Give it a name (e.g. "Work", "Bills") and click Create.
3. To label an email: open the email, click the label icon (tag) in the toolbar, check the label, apply.
4. Or right-click an email in the inbox > Label as.
5. To filter emails automatically to a label: Settings > Filters and Blocked Addresses > Create new filter, set criteria, then "Apply label".`,
  },

  {
    id: 'gmail-filters',
    app: 'Gmail',
    title: 'Filter and automatically sort emails in Gmail',
    keywords: ['gmail', 'filter', 'auto', 'sort', 'rule', 'organize', 'archive', 'skip inbox', 'from', 'subject'],
    content: `To create email filters in Gmail:
1. Settings (gear icon) > See all settings > Filters and Blocked Addresses > Create a new filter.
2. Set filter criteria: From, To, Subject, Has words, etc.
3. Click "Create filter".
4. Choose actions: Skip Inbox, Mark as read, Apply label, Delete, Star, etc.
5. Check "Apply filter to matching conversations" to apply to existing emails too.
6. Click "Create filter".`,
  },

  {
    id: 'gmail-search',
    app: 'Gmail',
    title: 'Search emails in Gmail',
    keywords: ['gmail', 'search', 'find', 'email', 'inbox', 'from', 'subject', 'date', 'attachment'],
    content: `To search Gmail effectively:
- Basic: type words in the search bar and press Enter.
- From specific person: from:name@example.com
- Subject: subject:meeting
- Has attachment: has:attachment
- Date range: after:2024/01/01 before:2024/12/31
- Label: label:work
- Unread: is:unread
- Click the search options (down arrow in search bar) for a form-based advanced search.`,
  },

  // ── Zoom ──────────────────────────────────────────────────────────────────

  {
    id: 'zoom-join',
    app: 'Zoom',
    title: 'Join a Zoom meeting',
    keywords: ['zoom', 'join', 'meeting', 'meeting id', 'passcode', 'link', 'join meeting'],
    content: `To join a Zoom meeting:
1. Open the Zoom app and click "Join".
2. Enter the Meeting ID (the number in the invite) and your display name.
3. Click Join. Enter the passcode if prompted.
4. Or click the meeting link in the invite email — it opens Zoom automatically.
5. Before entering: choose to join with or without video/audio.
6. In the meeting: mute/unmute with Alt+A (Cmd+Shift+A on Mac), toggle video with Alt+V.`,
  },

  {
    id: 'zoom-share',
    app: 'Zoom',
    title: 'Share your screen in Zoom',
    keywords: ['zoom', 'screen share', 'share screen', 'present', 'window', 'desktop', 'share'],
    content: `To share your screen in Zoom:
1. Click the green "Share Screen" button in the meeting toolbar.
2. Select what to share: Desktop (whole screen), a specific Window, or Whiteboard.
3. Check "Share sound" if you need audio from your computer to be heard.
4. Click Share.
5. A green border appears around the shared content. Controls appear at the top.
6. To stop: click "Stop Share" in the top green bar, or hover to reveal controls.`,
  },

  {
    id: 'zoom-background',
    app: 'Zoom',
    title: 'Change Zoom virtual background',
    keywords: ['zoom', 'background', 'virtual background', 'blur', 'replace background', 'custom background'],
    content: `To change your Zoom background:
1. During a meeting: click the ^ arrow next to the camera icon > "Choose Virtual Background".
2. Or before a meeting: Zoom Settings (gear icon) > Background & Effects tab.
3. Choose a preset background or click + to upload your own image/video.
4. For blur: select the "Blur" option.
5. Note: virtual backgrounds work best with a green screen or good lighting.`,
  },

  // ── Slack ─────────────────────────────────────────────────────────────────

  {
    id: 'slack-channel',
    app: 'Slack',
    title: 'Create a channel in Slack',
    keywords: ['slack', 'channel', 'create', 'new channel', 'add channel', 'private', 'public', 'group'],
    content: `To create a channel in Slack:
1. In the left sidebar, click the "+" next to "Channels" or click "Add channels".
2. Choose "Create a new channel".
3. Set the channel name (lowercase, no spaces — use hyphens).
4. Choose Public (anyone in workspace can join) or Private (invite-only).
5. Add a description.
6. Click Create. Then invite members by typing their names.`,
  },

  {
    id: 'slack-search',
    app: 'Slack',
    title: 'Search messages in Slack',
    keywords: ['slack', 'search', 'find', 'message', 'file', 'channel', 'history'],
    content: `To search in Slack:
1. Click the search bar at the top (or press Ctrl+K / Cmd+K for quick search).
2. Type your search terms.
3. Use modifiers: from:@username, in:#channel, has:link, before:2024-01-01, after:2024-01-01.
4. Press Enter for full results — filter by Messages, Files, or Channels on the left.
5. Ctrl+F inside a channel searches only that channel.`,
  },

  {
    id: 'slack-notifications',
    app: 'Slack',
    title: 'Manage notifications in Slack',
    keywords: ['slack', 'notifications', 'mute', 'dnd', 'do not disturb', 'alerts', 'mention', 'pause'],
    content: `To manage Slack notifications:
1. Your name (top-left) > Pause notifications to snooze alerts for a set time.
2. Right-click a channel in the sidebar > Mute channel to silence it.
3. Preferences > Notifications to control: notify on all messages vs. only @mentions.
4. Set Do Not Disturb hours: Preferences > Notifications > Do Not Disturb schedule.
5. Per-channel: right-click channel > Change notifications > customize.`,
  },

  // ── Firefox ───────────────────────────────────────────────────────────────

  {
    id: 'firefox-settings',
    app: 'Firefox',
    title: 'Open Firefox Settings',
    keywords: ['firefox', 'settings', 'preferences', 'options', 'configure', 'about:preferences'],
    content: `To open Firefox settings:
1. Click the hamburger menu (three lines ≡) in the top-right.
2. Click "Settings".
3. Or type about:preferences in the address bar and press Enter.
4. Navigate sections: General, Home, Search, Privacy & Security, Sync.`,
  },

  {
    id: 'firefox-extensions',
    app: 'Firefox',
    title: 'Install and manage extensions in Firefox',
    keywords: ['firefox', 'extension', 'addon', 'add-on', 'plugin', 'install', 'manage', 'disable'],
    content: `To manage Firefox extensions (add-ons):
1. Click ≡ > Add-ons and Themes (Ctrl+Shift+A).
2. Search for extensions using the search bar.
3. Click an extension > Add to Firefox > Add.
4. To manage installed add-ons: ≡ > Add-ons > Extensions tab.
5. Toggle the switch to enable/disable. Click the three-dot menu > Remove to uninstall.
6. Or visit addons.mozilla.org directly.`,
  },

  {
    id: 'firefox-privacy',
    app: 'Firefox',
    title: 'Manage privacy and clear data in Firefox',
    keywords: ['firefox', 'privacy', 'clear', 'cache', 'cookies', 'history', 'delete', 'browsing data'],
    content: `To clear data in Firefox:
1. Settings > Privacy & Security > scroll to "Cookies and Site Data" > Clear Data.
2. Or press Ctrl+Shift+Delete for the Clear Recent History dialog.
3. Choose time range and what to clear: Cache, Cookies, History, etc. Click OK.
For enhanced tracking protection: Settings > Privacy & Security > choose Standard, Strict, or Custom.
Private browsing: Ctrl+Shift+P opens a private window.`,
  },

  // ── Opera / Opera GX ──────────────────────────────────────────────────────

  {
    id: 'opera-settings',
    app: 'Opera / Opera GX',
    title: 'Open settings in Opera or Opera GX',
    keywords: ['opera', 'opera gx', 'settings', 'preferences', 'browser', 'privacy', 'sidebar'],
    content: `To open Opera settings:
1. Click the Opera menu in the top-left, or the easy setup icon near the top-right.
2. Choose Settings, or type opera://settings in the address bar.
3. Use the left sidebar for Basic, Privacy and security, Features, or Browser sections.
4. Search settings from the search box at the top.
5. In Opera GX, use GX Control for CPU, RAM, and network limiters.
6. Restart the browser if a setting asks for it.`,
  },

  {
    id: 'opera-vpn-workspaces',
    app: 'Opera / Opera GX',
    title: 'Use VPN and workspaces in Opera',
    keywords: ['opera', 'opera gx', 'vpn', 'workspace', 'sidebar', 'tabs', 'privacy'],
    content: `To use Opera VPN and workspaces:
1. Go to Settings > Features and enable VPN if available in your region.
2. Click the VPN badge in the address bar to turn it on for browsing.
3. Open the sidebar and click the Workspaces icon.
4. Create workspaces for tasks like Work, Shopping, or Gaming.
5. Move tabs between workspaces by right-clicking a tab.
6. Use workspaces to keep tab groups separate without opening more windows.`,
  },

  {
    id: 'opera-extensions',
    app: 'Opera / Opera GX',
    title: 'Install extensions in Opera or Opera GX',
    keywords: ['opera', 'opera gx', 'extension', 'addons', 'chrome extension', 'install', 'manage'],
    content: `To install extensions in Opera:
1. Open the Opera Add-ons store, or go to the Chrome Web Store.
2. Search for the extension you need.
3. Click Add to Opera or Add to Chrome.
4. Confirm the permissions prompt.
5. Manage extensions from opera://extensions.
6. Pin useful extensions to the toolbar, disable unused ones, or remove them from the extension card.`,
  },

  // ── 7-Zip ─────────────────────────────────────────────────────────────────

  {
    id: '7zip-extract',
    app: '7-Zip',
    title: 'Extract an archive with 7-Zip',
    keywords: ['7zip', '7-zip', 'extract', 'unzip', 'decompress', 'open archive', 'zip', 'rar', 'tar'],
    content: `To extract files with 7-Zip:
1. Right-click the archive file (.zip, .7z, .rar, etc.) in Windows Explorer.
2. Click "7-Zip" in the context menu.
3. Choose: "Extract Here" (extracts into the current folder) or "Extract to <folder name>" (creates a subfolder).
4. For password-protected archives, enter the password when prompted.
5. Alternatively open 7-Zip File Manager, navigate to the archive, select it, press Extract.`,
  },

  {
    id: '7zip-compress',
    app: '7-Zip',
    title: 'Compress files into an archive with 7-Zip',
    keywords: ['7zip', '7-zip', 'compress', 'zip', 'archive', 'create', 'add', 'pack', 'password'],
    content: `To compress files with 7-Zip:
1. Select the files/folders in Windows Explorer (hold Ctrl to multi-select).
2. Right-click the selection > 7-Zip > "Add to archive".
3. Set the archive name and format (7z for best compression, zip for compatibility).
4. Set compression level (Normal or Ultra for best compression).
5. For password protection: enter a password in the Encryption section.
6. Click OK to create the archive.`,
  },

  // ── Everything (voidtools) ────────────────────────────────────────────────

  {
    id: 'everything-search-name',
    app: 'Everything',
    title: 'Search files by name with Everything',
    keywords: ['everything', 'voidtools', 'search', 'file', 'filename', 'find', 'instant search'],
    content: `To search with Everything:
1. Open Everything from Start.
2. Let it finish indexing if this is the first launch.
3. Type part of a filename in the search box.
4. Results update instantly as you type.
5. Double-click a result to open it.
6. Right-click a result for Open Path, Copy Path, Rename, or Delete.
7. Use Tools > Options to choose indexed drives and folders.`,
  },

  {
    id: 'everything-filter-type',
    app: 'Everything',
    title: 'Filter file types in Everything',
    keywords: ['everything', 'voidtools', 'filter', 'type', 'extension', 'images', 'videos', 'documents'],
    content: `To filter file types in Everything:
1. Type an extension like *.pdf, *.jpg, or *.mp4 in the search box.
2. Combine it with words, such as invoice *.pdf.
3. Use Search > Match Case or Match Whole Word if needed.
4. Use Search > Advanced Search for size, date, or path filters.
5. Sort results by Name, Path, Size, or Date Modified.
6. Save common searches as bookmarks from the Bookmarks menu.`,
  },

  {
    id: 'everything-regex',
    app: 'Everything',
    title: 'Use regex search in Everything',
    keywords: ['everything', 'voidtools', 'regex', 'regular expression', 'pattern', 'advanced search'],
    content: `To use regex in Everything:
1. Open Everything and choose Search > Enable Regex.
2. Type a regular expression in the search box.
3. Example: ^report.*2026.*\\.pdf$ finds PDF names starting with report and containing 2026.
4. Keep patterns narrow so results stay readable.
5. Turn Regex off from the Search menu when finished.
6. If nothing appears, test a simpler pattern first, then add constraints.`,
  },

  // ── WinRAR ───────────────────────────────────────────────────────────────

  {
    id: 'winrar-extract',
    app: 'WinRAR',
    title: 'Extract an archive with WinRAR',
    keywords: ['winrar', 'rar', 'extract', 'unzip', 'archive', 'decompress', 'zip'],
    content: `To extract with WinRAR:
1. Right-click the .rar, .zip, or other archive file.
2. Choose Extract Here to unpack in the current folder.
3. Choose Extract to folder name to create a new folder.
4. Enter the password if the archive is protected.
5. Or open the archive in WinRAR and click Extract To.
6. Pick a destination folder and click OK.`,
  },

  {
    id: 'winrar-create',
    app: 'WinRAR',
    title: 'Create a compressed archive with WinRAR',
    keywords: ['winrar', 'rar', 'compress', 'archive', 'zip', 'create', 'add files', 'password'],
    content: `To create an archive with WinRAR:
1. Select the files or folders in File Explorer.
2. Right-click and choose Add to archive.
3. Choose archive format: RAR for WinRAR features or ZIP for compatibility.
4. Set compression method and archive name.
5. Click Set password if you need encryption.
6. Click OK and wait for WinRAR to create the archive file.`,
  },

  {
    id: 'winrar-repair',
    app: 'WinRAR',
    title: 'Repair a damaged archive with WinRAR',
    keywords: ['winrar', 'rar', 'repair', 'damaged', 'corrupt', 'archive', 'recovery'],
    content: `To repair an archive in WinRAR:
1. Open WinRAR and browse to the damaged archive.
2. Select the archive file.
3. Click Tools > Repair archive, or press Alt+R.
4. Choose whether the archive is RAR or ZIP.
5. Pick an output folder for the rebuilt archive.
6. Open the repaired file and test extraction. Repair works best when recovery records exist.`,
  },

  // ── Windows Defender ─────────────────────────────────────────────────────

  {
    id: 'defender-scan',
    app: 'Windows Defender',
    title: 'Run a scan with Windows Defender',
    keywords: ['windows defender', 'microsoft defender', 'scan', 'virus', 'malware', 'security', 'quick scan'],
    content: `To run a Defender scan:
1. Open Start and search Windows Security.
2. Click Virus & threat protection.
3. Click Quick scan for a fast check.
4. For deeper checks, click Scan options.
5. Choose Full scan, Custom scan, or Microsoft Defender Offline scan.
6. Click Scan now and review any threats or recommended actions when it finishes.`,
  },

  {
    id: 'defender-exclusion',
    app: 'Windows Defender',
    title: 'Add an exclusion in Windows Defender',
    keywords: ['windows defender', 'microsoft defender', 'exclusion', 'exclude', 'folder', 'file', 'security'],
    content: `To add a Defender exclusion:
1. Open Windows Security > Virus & threat protection.
2. Under Virus & threat protection settings, click Manage settings.
3. Scroll to Exclusions and click Add or remove exclusions.
4. Click Add an exclusion.
5. Choose File, Folder, File type, or Process.
6. Select the trusted item. Only exclude files or folders you fully trust.`,
  },

  {
    id: 'defender-firewall',
    app: 'Windows Defender',
    title: 'Allow an app through Windows Defender Firewall',
    keywords: ['windows defender', 'firewall', 'allow app', 'network', 'security', 'inbound', 'blocked'],
    content: `To allow an app through Firewall:
1. Open Windows Security > Firewall & network protection.
2. Click Allow an app through firewall.
3. Click Change settings.
4. Find the app in the list, or click Allow another app.
5. Check Private and/or Public depending on the network you trust.
6. Click OK. Avoid allowing unknown apps on public networks.`,
  },

  // ── Windows Registry Editor ──────────────────────────────────────────────

  {
    id: 'regedit-open-navigate',
    app: 'Windows Registry Editor',
    title: 'Open and navigate Windows Registry Editor',
    keywords: ['registry editor', 'regedit', 'windows registry', 'open', 'navigate', 'key', 'hkey'],
    content: `To open and navigate Registry Editor:
1. Press Win+R, type regedit, and press Enter.
2. Accept the UAC prompt.
3. Use the tree on the left to open hives like HKEY_CURRENT_USER or HKEY_LOCAL_MACHINE.
4. Expand folders to reach the target key.
5. Click a key to view its values on the right.
6. Use Edit > Find to search for a key, value, or data string.`,
  },

  {
    id: 'regedit-backup',
    app: 'Windows Registry Editor',
    title: 'Back up a registry key before editing',
    keywords: ['registry editor', 'regedit', 'backup', 'export', 'restore', 'key', 'registry'],
    content: `To back up a registry key:
1. Open Registry Editor and navigate to the key you plan to change.
2. Right-click the key in the left tree.
3. Choose Export.
4. Save the .reg file somewhere easy to find.
5. To restore later, double-click the .reg file and confirm.
6. For risky changes, create a Windows restore point before editing.`,
  },

  {
    id: 'regedit-edit-key',
    app: 'Windows Registry Editor',
    title: 'Add or edit a key in Windows Registry Editor',
    keywords: ['registry editor', 'regedit', 'edit', 'add key', 'new value', 'dword', 'string'],
    content: `To add or edit registry data:
1. Back up the key first with Export.
2. Right-click a key and choose New > Key to create a subkey.
3. Right-click in the right pane and choose New > String Value or DWORD Value.
4. Name the value exactly as required.
5. Double-click the value to edit its data.
6. Close Registry Editor and restart the app or Windows if the change needs reload.`,
  },

  // ── PowerToys ─────────────────────────────────────────────────────────────

  {
    id: 'powertoys-fancyzones',
    app: 'PowerToys',
    title: 'Set up window layouts with FancyZones (PowerToys)',
    keywords: ['powertoys', 'fancyzones', 'window', 'layout', 'zone', 'snap', 'tile', 'arrange'],
    content: `To use FancyZones in PowerToys:
1. Open PowerToys from the system tray icon.
2. Click FancyZones in the left panel > click "Launch layout editor".
3. Choose a layout (columns, rows, grid) or create a custom one.
4. Click Apply.
5. Now hold Shift while dragging a window to snap it into a zone.
6. You can also enable "Override Windows Snap" in FancyZones settings to use zones with Win+arrow keys.`,
  },

  {
    id: 'powertoys-run',
    app: 'PowerToys',
    title: 'Use PowerToys Run (launcher)',
    keywords: ['powertoys', 'run', 'launcher', 'search', 'quick launch', 'alt space', 'spotlight'],
    content: `To use PowerToys Run (like Spotlight for Windows):
1. Press Alt+Space to open PowerToys Run.
2. Type an app name to launch it, or a file path to open it.
3. Type a math expression to calculate (e.g. 2+2).
4. Type a shell command starting with > to run it in the terminal.
5. Press Esc to close.
6. Customize the hotkey: PowerToys > PowerToys Run > Activation shortcut.`,
  },

  // ── Notepad++ ─────────────────────────────────────────────────────────────

  {
    id: 'npp-find-replace',
    app: 'Notepad++',
    title: 'Find and replace text in Notepad++',
    keywords: ['notepad++', 'find', 'replace', 'search', 'regex', 'ctrl h', 'substitution'],
    content: `To find and replace in Notepad++:
1. Press Ctrl+H to open Find & Replace (or Search > Find & Replace).
2. Type the search term in "Find what" and replacement in "Replace with".
3. Click Replace (one at a time) or Replace All.
4. Options: Match case, Whole word only.
5. For regex: check "Regular expression" in Search Mode.
6. To search in all open files: set "Find in" to "All Open Documents".`,
  },

  {
    id: 'npp-plugins',
    app: 'Notepad++',
    title: 'Install plugins in Notepad++',
    keywords: ['notepad++', 'plugin', 'install', 'add-on', 'plugin manager', 'compare', 'json', 'extension'],
    content: `To install plugins in Notepad++:
1. Plugins menu > Plugins Admin.
2. Search for the plugin by name (e.g. "Compare", "JSON Viewer", "XML Tools").
3. Check the checkbox next to it and click Install.
4. Notepad++ will restart to activate the plugin.
5. For plugins not in the admin: download the .dll file, place it in Notepad++\plugins\<PluginName>\ folder.`,
  },

  // ── Git CLI ───────────────────────────────────────────────────────────────

  {
    id: 'git-clone',
    app: 'Git',
    title: 'Clone a repository with Git',
    keywords: ['git', 'clone', 'repository', 'repo', 'download', 'github', 'source', 'remote'],
    content: `To clone a Git repo:
1. Open a terminal (Command Prompt, PowerShell, or terminal).
2. Navigate to where you want to put the project: cd C:\\Projects
3. Run: git clone <repository_url>
   Example: git clone https://github.com/user/repo.git
4. Git creates a folder with the repo name and downloads all files.
5. cd into the folder: cd repo
6. You can now work on the project.`,
  },

  {
    id: 'git-commit-push',
    app: 'Git',
    title: 'Commit and push changes with Git',
    keywords: ['git', 'commit', 'push', 'stage', 'add', 'save', 'upload', 'changes', 'origin'],
    content: `To commit and push changes in Git:
1. Stage your changes: git add . (stages all changes) or git add filename.
2. Commit: git commit -m "Your descriptive commit message"
3. Push to remote: git push origin main (or master, or your branch name)
4. If it's your first push on a new branch: git push -u origin branch-name
5. To check what's changed before staging: git status and git diff.`,
  },

  {
    id: 'git-branch',
    app: 'Git',
    title: 'Create and switch branches in Git',
    keywords: ['git', 'branch', 'checkout', 'create branch', 'switch', 'merge', 'feature branch', 'new branch'],
    content: `To work with branches in Git:
Create and switch to a new branch: git checkout -b feature-name
(or: git switch -c feature-name in newer Git)
Switch to an existing branch: git checkout main
List all branches: git branch
Merge a branch into current: git merge feature-name
Delete a merged branch: git branch -d feature-name
Push a new branch to remote: git push -u origin feature-name`,
  },

  // ── Docker Desktop ────────────────────────────────────────────────────────

  {
    id: 'docker-run',
    app: 'Docker Desktop',
    title: 'Run a container in Docker Desktop',
    keywords: ['docker', 'docker desktop', 'container', 'run', 'image', 'pull', 'start', 'launch'],
    content: `To run a container in Docker Desktop:
1. Open Docker Desktop and make sure it's running (whale icon in tray).
2. In terminal: docker pull nginx (downloads the image).
3. Run it: docker run -d -p 8080:80 nginx
   (-d = detached/background, -p = port mapping host:container)
4. Visit http://localhost:8080 in a browser.
5. In the Docker Desktop UI: Containers tab shows running containers. Click to view logs, stop, or restart.`,
  },

  {
    id: 'docker-compose',
    app: 'Docker Desktop',
    title: 'Run Docker Compose',
    keywords: ['docker', 'docker desktop', 'compose', 'docker-compose', 'yaml', 'multi-container', 'up', 'down'],
    content: `To use Docker Compose:
1. Create a docker-compose.yml file in your project folder.
2. Open a terminal in that folder.
3. Start all services: docker compose up (or docker-compose up in older versions)
4. Run in background: docker compose up -d
5. Stop services: docker compose down
6. View logs: docker compose logs -f
7. In Docker Desktop UI: the project appears under the Containers tab with all services listed.`,
  },

  // ── Epic Games Launcher ───────────────────────────────────────────────────

  {
    id: 'epic-install',
    app: 'Epic Games Launcher',
    title: 'Install a game in Epic Games Launcher',
    keywords: ['epic games', 'epic', 'install', 'download', 'game', 'library', 'fortnite', 'free game'],
    content: `To install a game in Epic Games Launcher:
1. Open the Epic Games Launcher.
2. Click "Library" in the left sidebar to see your owned games.
3. Or browse the Store to find free or paid games.
4. Click a game > "Install".
5. Choose the install location and click Install.
6. Monitor download progress in the Downloads section (bottom or sidebar).
Tip: Every week Epic offers free games — check the Store to claim them.`,
  },

  {
    id: 'epic-settings',
    app: 'Epic Games Launcher',
    title: 'Change settings in Epic Games Launcher',
    keywords: ['epic games', 'epic', 'settings', 'preferences', 'download', 'language', 'install path', 'update'],
    content: `To access Epic Games Launcher settings:
1. Click your profile picture (top-right) or the gear icon.
2. Click "Settings".
3. Here you can: change default install location, adjust download speed limits, enable/disable automatic updates, change language.
4. Under "Manage Games", you can see install locations per game.
5. To change where a specific game is installed: Library > three-dot menu on the game > Move.`,
  },

  // ── GeForce Experience ────────────────────────────────────────────────────

  {
    id: 'gfe-driver',
    app: 'GeForce Experience',
    title: 'Update NVIDIA graphics driver with GeForce Experience',
    keywords: ['geforce experience', 'nvidia', 'driver', 'update', 'graphics driver', 'gpu driver', 'install driver'],
    content: `To update your NVIDIA driver:
1. Open GeForce Experience (search it in Start or right-click desktop > NVIDIA icon).
2. Click the "Drivers" tab at the top.
3. Click "Check for updates".
4. If a new driver is available, click "Download".
5. Once downloaded, click "Express Installation" for automatic install.
6. Your PC may restart to complete the driver installation.`,
  },

  {
    id: 'gfe-shadowplay',
    app: 'GeForce Experience',
    title: 'Record gameplay with NVIDIA ShadowPlay',
    keywords: ['geforce experience', 'nvidia', 'shadowplay', 'record', 'instant replay', 'clip', 'highlight', 'screenshot'],
    content: `To record with NVIDIA ShadowPlay:
1. Press Alt+Z to open the GeForce Overlay.
2. To enable Instant Replay (captures last X minutes): toggle it on in the overlay.
3. To manually record: click Record > Start in the overlay, or press Alt+F9.
4. To save an Instant Replay clip: press Alt+F10 (saves last 5 minutes by default).
5. Settings: Alt+Z > Settings > Recordings to change save folder, quality, duration.
6. Screenshots: press Alt+F1 to take a screenshot anytime.`,
  },

  // ── MSI Afterburner ───────────────────────────────────────────────────────

  {
    id: 'msi-overclock',
    app: 'MSI Afterburner',
    title: 'Overclock or adjust GPU with MSI Afterburner',
    keywords: ['msi afterburner', 'overclock', 'gpu', 'clock', 'core clock', 'memory clock', 'voltage', 'boost'],
    content: `To overclock with MSI Afterburner:
1. Open MSI Afterburner.
2. Start conservatively: increase Core Clock by +50 MHz using the slider.
3. Click the checkmark (Apply) to apply changes.
4. Test stability: run a game or benchmark (e.g. Unigine Heaven).
5. If stable, increase by another +25-50 MHz and test again. If crashes, reduce.
6. For memory clock: increase Memory Clock offset similarly, test stability.
7. Save your OC profile by clicking a save slot (1–5 at the bottom).`,
  },

  {
    id: 'msi-fan-curve',
    app: 'MSI Afterburner',
    title: 'Set a custom fan curve in MSI Afterburner',
    keywords: ['msi afterburner', 'fan', 'fan curve', 'cooling', 'temperature', 'fan speed', 'rpm', 'auto fan'],
    content: `To set a custom fan curve in MSI Afterburner:
1. Click the fan icon or go to Settings > Fan tab.
2. Check "Enable user defined software automatic fan control".
3. A graph appears showing fan speed (%) vs. GPU temperature (°C).
4. Drag the points on the graph to customize the curve (e.g. 30% at 50°C, 80% at 80°C).
5. Click OK to apply.
6. The fan will now follow your custom curve instead of the default automatic profile.`,
  },

  // ── TeamViewer ────────────────────────────────────────────────────────────

  {
    id: 'teamviewer-connect',
    app: 'TeamViewer',
    title: 'Connect to a remote computer with TeamViewer',
    keywords: ['teamviewer', 'remote', 'connect', 'remote desktop', 'access', 'control', 'help'],
    content: `To connect with TeamViewer:
1. Open TeamViewer on your computer.
2. Ask the other person to open TeamViewer and share their ID and Password (shown in the main window).
3. In your TeamViewer, enter their ID in the "Partner ID" field.
4. Click Connect.
5. Enter their password when prompted.
6. You now see and control their screen. Use the toolbar at the top for file transfer, chat, etc.`,
  },

  {
    id: 'teamviewer-unattended',
    app: 'TeamViewer',
    title: 'Set up unattended access in TeamViewer',
    keywords: ['teamviewer', 'unattended', 'access', 'password', 'permanent', 'no password', 'auto connect'],
    content: `To set up unattended access in TeamViewer:
1. On the remote computer: open TeamViewer > Extras > Options > Security.
2. Set a Personal Password (a fixed password you choose).
3. On your computer: in TeamViewer Computers & Contacts, add the remote PC using its ID and your chosen password.
4. You can now connect anytime without someone at the remote end entering a password.
5. Alternatively use TeamViewer's "Easy Access" feature after linking accounts.`,
  },

  // ── qBittorrent ───────────────────────────────────────────────────────────

  {
    id: 'qbt-add',
    app: 'qBittorrent',
    title: 'Add a torrent in qBittorrent',
    keywords: ['qbittorrent', 'torrent', 'add', 'open', 'magnet', 'download', 'file', 'torrent file'],
    content: `To add a torrent in qBittorrent:
1. Open qBittorrent.
2. To open a .torrent file: File > Add Torrent File (Ctrl+O), or drag the file into qBittorrent.
3. For a magnet link: File > Add Torrent Link (Ctrl+Shift+O), paste the magnet link.
4. In the dialog, set the save location and which files to download.
5. Click OK to start downloading.
6. The download appears in the list at the bottom — double-click for details.`,
  },

  {
    id: 'qbt-settings',
    app: 'qBittorrent',
    title: 'Configure download settings in qBittorrent',
    keywords: ['qbittorrent', 'settings', 'download', 'speed', 'limit', 'port', 'bandwidth', 'save path', 'options'],
    content: `To configure qBittorrent settings:
1. Tools > Options (Alt+O).
2. Downloads tab: set Default Save Path (where files download to).
3. Speed tab: set global download/upload speed limits (KB/s). 0 = unlimited.
4. BitTorrent tab: enable DHT, PeX, Local Peer Discovery for better speeds.
5. Connection tab: if speeds are slow, check the port (should not be blocked by firewall).
6. Click OK to save.`,
  },

  // ── Bitwarden ─────────────────────────────────────────────────────────────

  {
    id: 'bitwarden-add',
    app: 'Bitwarden',
    title: 'Add a login to Bitwarden',
    keywords: ['bitwarden', 'add', 'login', 'password', 'save', 'entry', 'vault', 'store'],
    content: `To add a login in Bitwarden:
1. Open the Bitwarden app or browser extension.
2. Click the "+" button to add a new item.
3. Select "Login" as the type.
4. Fill in: Name (site name), Username, and Password.
5. Add the website URL so the extension can auto-fill.
6. Click Save.
Tip: click the generator icon next to the password field to generate a strong random password.`,
  },

  {
    id: 'bitwarden-generate',
    app: 'Bitwarden',
    title: 'Generate a strong password in Bitwarden',
    keywords: ['bitwarden', 'generate', 'password', 'generator', 'strong', 'random', 'passphrase'],
    content: `To generate a password in Bitwarden:
1. Open the Bitwarden extension (click the shield icon in your browser toolbar).
2. Click the generator icon (refresh/dice icon), or go to the Generator tab.
3. Set options: length (16+ recommended), include uppercase, lowercase, numbers, symbols.
4. The generated password appears at the top. Click the copy icon to copy it.
5. Or: while creating a new login, click the dice icon next to the password field.`,
  },

  // ── Adobe Acrobat ─────────────────────────────────────────────────────────

  {
    id: 'acrobat-compress',
    app: 'Adobe Acrobat',
    title: 'Compress a PDF in Adobe Acrobat',
    keywords: ['acrobat', 'adobe acrobat', 'compress', 'reduce', 'file size', 'optimize', 'pdf', 'smaller'],
    content: `To compress a PDF in Acrobat:
1. Open the PDF in Adobe Acrobat.
2. Go to File > Reduce File Size (or Tools > Optimize PDF > Reduce File Size).
3. Choose compatibility: Acrobat X and later is a good default.
4. Click OK, then save the compressed file (give it a new name to keep the original).
For more control: Tools > Optimize PDF > Advanced Optimization to choose which elements to compress.`,
  },

  {
    id: 'acrobat-merge',
    app: 'Adobe Acrobat',
    title: 'Merge multiple PDFs into one in Adobe Acrobat',
    keywords: ['acrobat', 'adobe acrobat', 'merge', 'combine', 'join', 'pdf', 'multiple', 'files'],
    content: `To merge PDFs in Acrobat:
1. Open Acrobat > Tools > Combine Files.
2. Click "Add Files" and select all the PDFs you want to merge.
3. Drag and drop to reorder the files as desired.
4. Click "Combine" (top-right).
5. The merged PDF opens. Save it: File > Save As.`,
  },

  {
    id: 'acrobat-form',
    app: 'Adobe Acrobat',
    title: 'Fill and sign a PDF form in Adobe Acrobat',
    keywords: ['acrobat', 'adobe acrobat', 'fill', 'form', 'sign', 'signature', 'pdf form', 'e-sign'],
    content: `To fill and sign a PDF in Acrobat:
1. Open the PDF. If it has form fields, click them to type directly.
2. For forms without fields: Tools > Fill & Sign.
3. Click on a field to place text. A text toolbar appears to add text anywhere.
4. To add a signature: click "Sign yourself" (pen icon) > "Add Signature".
5. Draw, type, or upload your signature image. Click Apply.
6. Place the signature on the document by clicking.
7. File > Save to save the filled form.`,
  },

  // ── OneDrive ──────────────────────────────────────────────────────────────

  {
    id: 'onedrive-sync',
    app: 'OneDrive',
    title: 'Sync folders with OneDrive',
    keywords: ['onedrive', 'sync', 'backup', 'folder', 'cloud', 'microsoft', 'upload', 'sync folders'],
    content: `To sync with OneDrive:
1. Sign in to OneDrive: click the cloud icon in the taskbar system tray, or search OneDrive in Start.
2. The OneDrive folder appears in File Explorer — files here sync automatically to the cloud.
3. To choose which folders to sync: right-click the OneDrive tray icon > Settings > Account > Choose folders.
4. Uncheck folders you don't want synced locally to save disk space.
5. A blue cloud icon = online only. A green checkmark = synced/available offline.`,
  },

  {
    id: 'onedrive-free-space',
    app: 'OneDrive',
    title: 'Free up disk space with OneDrive Files On-Demand',
    keywords: ['onedrive', 'free space', 'disk', 'files on demand', 'online only', 'storage', 'offline', 'placeholder'],
    content: `To free up space with OneDrive Files On-Demand:
1. Make sure Files On-Demand is enabled: right-click OneDrive tray icon > Settings > Sync and backup > Advanced settings > enable Files On-Demand.
2. In File Explorer, right-click a synced file or folder.
3. Click "Free up space" — the file becomes cloud-only (blue cloud icon) and is removed from local disk.
4. The file still shows in Explorer; clicking it downloads it again on demand.
5. To make a file always available offline: right-click > "Always keep on this device".`,
  },

  // ── Windows Terminal ──────────────────────────────────────────────────────

  {
    id: 'wt-new-tab',
    app: 'Windows Terminal',
    title: 'Open tabs and panes in Windows Terminal',
    keywords: ['windows terminal', 'tab', 'pane', 'split', 'new tab', 'powershell', 'cmd', 'bash', 'profile'],
    content: `To work with tabs and panes in Windows Terminal:
1. New tab: Ctrl+Shift+T or click "+" next to the tabs.
2. New tab with a specific profile: click the dropdown arrow (v) next to "+" to choose PowerShell, CMD, WSL, etc.
3. Split horizontally: Alt+Shift+- (minus)
4. Split vertically: Alt+Shift+=
5. Navigate between panes: Alt+Arrow keys
6. Close pane/tab: Ctrl+Shift+W or type exit.`,
  },

  {
    id: 'wt-settings',
    app: 'Windows Terminal',
    title: 'Customize Windows Terminal settings',
    keywords: ['windows terminal', 'settings', 'theme', 'font', 'color', 'background', 'customize', 'profile'],
    content: `To customize Windows Terminal:
1. Press Ctrl+, (or click the dropdown "v" > Settings) to open Settings.
2. Default Profile: set which shell opens by default (PowerShell, CMD, WSL).
3. Appearance: click on a profile > Appearance > change font, font size, color scheme.
4. Themes: Settings > Appearance > Application theme (Dark/Light/System).
5. For advanced edits: open settings.json (click the JSON file icon in Settings) to edit directly.`,
  },

  // ── Task Manager ──────────────────────────────────────────────────────────

  {
    id: 'taskmgr-kill',
    app: 'Windows Task Manager',
    title: 'End a frozen or unresponsive process in Task Manager',
    keywords: ['task manager', 'kill', 'end process', 'unresponsive', 'freeze', 'crash', 'not responding', 'force close'],
    content: `To force-close an app with Task Manager:
1. Press Ctrl+Shift+Esc to open Task Manager directly.
2. Or right-click the taskbar > Task Manager, or press Ctrl+Alt+Delete > Task Manager.
3. Find the unresponsive app (may show "Not responding" in the Status column).
4. Click it to select it.
5. Click "End Task" (bottom-right) or right-click > End Task.
6. Confirm if prompted. The process is killed immediately.`,
  },

  {
    id: 'taskmgr-performance',
    app: 'Windows Task Manager',
    title: 'Check system performance in Task Manager',
    keywords: ['task manager', 'performance', 'cpu', 'ram', 'memory', 'gpu', 'disk', 'usage', 'monitor'],
    content: `To monitor system performance in Task Manager:
1. Open Task Manager (Ctrl+Shift+Esc).
2. Click the "Performance" tab.
3. CPU: shows current and historical usage. Click to see per-core usage.
4. Memory: shows RAM usage, available memory, and committed memory.
5. Disk: shows read/write speeds.
6. GPU: shows graphics card usage and VRAM.
7. Click "Open Resource Monitor" at the bottom for more detailed per-process data.`,
  },

  // ── Postman ───────────────────────────────────────────────────────────────

  {
    id: 'postman-request',
    app: 'Postman',
    title: 'Send an API request in Postman',
    keywords: ['postman', 'api', 'request', 'get', 'post', 'put', 'delete', 'send', 'http', 'endpoint'],
    content: `To send an API request in Postman:
1. Open Postman and click "+" to open a new request tab.
2. Choose the HTTP method (GET, POST, PUT, DELETE) from the dropdown.
3. Enter the API URL in the address bar.
4. For POST/PUT: click the "Body" tab > select "raw" > choose JSON, then type your JSON payload.
5. To add headers (like Authorization): click the "Headers" tab and add key-value pairs.
6. Click "Send". The response appears in the lower panel.`,
  },

  {
    id: 'postman-env',
    app: 'Postman',
    title: 'Use environment variables in Postman',
    keywords: ['postman', 'environment', 'variable', 'base url', 'api key', 'token', 'env', 'reuse'],
    content: `To use environment variables in Postman:
1. Click "Environments" in the left sidebar > "+" to create a new environment.
2. Add variables: name (e.g. "base_url") and value (e.g. "https://api.example.com").
3. Select the environment in the top-right dropdown.
4. In your requests, use {{base_url}} to reference it: e.g. {{base_url}}/users.
5. Saves you from having to change the URL in every request when switching environments.`,
  },

  // ── WireGuard ─────────────────────────────────────────────────────────────

  {
    id: 'wireguard-connect',
    app: 'WireGuard',
    title: 'Add and connect a VPN tunnel in WireGuard',
    keywords: ['wireguard', 'vpn', 'tunnel', 'connect', 'add', 'config', 'import', 'activate'],
    content: `To add and connect a WireGuard VPN:
1. Open WireGuard app.
2. Click "Add Tunnel" > "Import tunnel(s) from file" to import a .conf file from your VPN provider.
3. Or click "Add Tunnel" > "Add empty tunnel" to paste a config manually.
4. The tunnel appears in the list. Click it to select.
5. Click "Activate" to connect.
6. A green indicator and "Active" status confirms you're connected.
7. Click "Deactivate" to disconnect.`,
  },

  // ── PuTTY ─────────────────────────────────────────────────────────────────

  {
    id: 'putty-ssh',
    app: 'PuTTY',
    title: 'Connect to a server via SSH with PuTTY',
    keywords: ['putty', 'ssh', 'connect', 'server', 'terminal', 'remote', 'login', 'hostname', 'port'],
    content: `To SSH with PuTTY:
1. Open PuTTY.
2. Enter the server's IP address or hostname in "Host Name (or IP address)".
3. Set Port (default: 22 for SSH).
4. Make sure Connection type is SSH.
5. Optionally save the session: type a name in "Saved Sessions" > click Save.
6. Click Open.
7. Accept the host key if prompted (first connection). Enter your username and password.`,
  },

  // ── FileZilla ─────────────────────────────────────────────────────────────

  {
    id: 'filezilla-connect',
    app: 'FileZilla',
    title: 'Connect to an FTP/SFTP server in FileZilla',
    keywords: ['filezilla', 'ftp', 'sftp', 'connect', 'server', 'upload', 'download', 'transfer', 'host'],
    content: `To connect with FileZilla:
1. Open FileZilla. Enter the server's Host, Username, Password, and Port (21 for FTP, 22 for SFTP) in the Quickconnect bar.
2. Click Quickconnect.
3. For SFTP: prefix host with sftp:// (e.g. sftp://yourserver.com).
4. Your local files appear on the left panel, remote server files on the right.
5. Drag files between panels to upload/download.
6. To save a connection: File > Site Manager, click New Site, fill in details, click Connect.`,
  },

  // ── WinSCP ───────────────────────────────────────────────────────────────

  {
    id: 'winscp-sftp-connect',
    app: 'WinSCP',
    title: 'Connect to SFTP in WinSCP',
    keywords: ['winscp', 'sftp', 'ssh', 'connect', 'server', 'host', 'login', 'file transfer'],
    content: `To connect with WinSCP:
1. Open WinSCP.
2. In Login, set File protocol to SFTP.
3. Enter Host name, Port number, User name, and Password or key file.
4. Click Save if you want to keep the session for later.
5. Click Login.
6. Accept the host key only if it matches the server you expect.`,
  },

  {
    id: 'winscp-transfer',
    app: 'WinSCP',
    title: 'Transfer files with WinSCP',
    keywords: ['winscp', 'transfer', 'upload', 'download', 'copy files', 'remote', 'local', 'sftp'],
    content: `To transfer files in WinSCP:
1. Connect to the server.
2. The left panel shows local files; the right panel shows remote files.
3. Drag files from left to right to upload.
4. Drag files from right to left to download.
5. Confirm the transfer dialog and watch progress.
6. Right-click files for rename, delete, permissions, or edit options.`,
  },

  {
    id: 'winscp-bookmark-settings',
    app: 'WinSCP',
    title: 'Save sessions and adjust settings in WinSCP',
    keywords: ['winscp', 'bookmark', 'session', 'settings', 'preferences', 'save login', 'sftp'],
    content: `To save and configure WinSCP:
1. On the Login screen, enter connection details.
2. Click Save and give the session a clear name.
3. Open Advanced to configure SSH keys, directories, proxy, or timeouts.
4. Set local and remote default directories if you use the same folders often.
5. After connecting, use Commands > Keep Remote Directory up to Date for sync-like uploads.
6. Manage saved sessions from the Login window.`,
  },

  // ── WSL ───────────────────────────────────────────────────────────────────

  {
    id: 'wsl-install',
    app: 'WSL',
    title: 'Install WSL (Windows Subsystem for Linux)',
    keywords: ['wsl', 'windows subsystem linux', 'install', 'ubuntu', 'linux', 'bash', 'windows linux'],
    content: `To install WSL:
1. Open PowerShell as Administrator (right-click Start > Windows PowerShell (Admin)).
2. Run: wsl --install
   This installs WSL 2 and Ubuntu by default.
3. Restart your computer when prompted.
4. After restart, Ubuntu opens and asks you to create a Linux username and password.
5. WSL is ready. Access it: search "Ubuntu" in Start or run wsl in any terminal.
6. To install a different distro: wsl --list --online then wsl --install -d <DistroName>.`,
  },

  {
    id: 'wsl-files',
    app: 'WSL',
    title: 'Access Windows files from WSL',
    keywords: ['wsl', 'windows files', 'access', 'mnt', 'linux', 'path', 'directory', 'file system'],
    content: `To access Windows files in WSL:
- Windows C: drive is at /mnt/c/ in WSL. For example: /mnt/c/Users/YourName/Desktop
- Navigate: cd /mnt/c/Users/YourName/Documents
- To access WSL files from Windows: open File Explorer and in the address bar type \\\\wsl$ — you'll see your Linux distros.
- Or in Windows Terminal run: explorer.exe . to open the current WSL directory in File Explorer.`,
  },

  // ── Razer Synapse ─────────────────────────────────────────────────────────

  {
    id: 'razer-dpi',
    app: 'Razer Synapse',
    title: 'Change mouse DPI in Razer Synapse',
    keywords: ['razer', 'synapse', 'dpi', 'sensitivity', 'mouse', 'polling rate', 'speed'],
    content: `To change DPI in Razer Synapse:
1. Open Razer Synapse.
2. Click your mouse device.
3. Go to the "Performance" tab.
4. You'll see DPI stages. Click a stage to select it, then drag the slider or type a value.
5. Click the + or - buttons to add/remove DPI stages.
6. Polling Rate is also on this tab — higher (1000Hz) = smoother cursor.
7. Click "Save" to apply.`,
  },

  // ── Logitech G HUB ────────────────────────────────────────────────────────

  {
    id: 'ghub-dpi',
    app: 'Logitech G HUB',
    title: 'Change mouse DPI and settings in Logitech G HUB',
    keywords: ['logitech', 'g hub', 'ghub', 'dpi', 'sensitivity', 'mouse', 'polling', 'button', 'profile'],
    content: `To change DPI in Logitech G HUB:
1. Open Logitech G HUB.
2. Click your mouse device.
3. Click the "SENSITIVITY" section or the DPI indicator.
4. Drag the slider to set DPI, or click the value to type a number.
5. Add multiple sensitivity stages by clicking the "+" and use a button to cycle between them.
6. To change what mouse buttons do: click "ASSIGNMENTS" tab > drag actions onto buttons.
7. Changes save automatically.`,
  },

  // ── VirtualBox ────────────────────────────────────────────────────────────

  {
    id: 'vbox-create',
    app: 'VirtualBox',
    title: 'Create a virtual machine in VirtualBox',
    keywords: ['virtualbox', 'virtual machine', 'vm', 'create', 'new', 'os', 'install', 'guest'],
    content: `To create a VM in VirtualBox:
1. Open VirtualBox > click "New".
2. Enter a name, choose the OS type and version (e.g. Windows 11, 64-bit).
3. Set RAM (at least 4GB for Windows, 2GB for Linux).
4. Create a Virtual Hard Disk: choose VDI, Dynamically allocated, set size (50GB+ for Windows).
5. Click Finish. The VM appears in the list.
6. To install an OS: select the VM > Settings > Storage > click the empty CD icon > choose your ISO file. Then click Start to boot from it.`,
  },

  {
    id: 'vbox-snapshot',
    app: 'VirtualBox',
    title: 'Take and restore snapshots in VirtualBox',
    keywords: ['virtualbox', 'snapshot', 'restore', 'save state', 'checkpoint', 'rollback', 'backup vm'],
    content: `To use snapshots in VirtualBox:
1. With the VM running or paused: Machine menu > Take Snapshot, or use the Snapshots panel.
2. Give it a name (e.g. "Clean install") and description. Click OK.
3. To restore: go to VirtualBox main window > click the VM > Machine > Snapshots (or the camera icon).
4. Right-click the snapshot > Restore Snapshot > Restore.
5. The VM rolls back to the exact state at the time of the snapshot.`,
  },

  // ── Dropbox ───────────────────────────────────────────────────────────────

  {
    id: 'dropbox-sync',
    app: 'Dropbox',
    title: 'Sync files with Dropbox',
    keywords: ['dropbox', 'sync', 'upload', 'folder', 'cloud', 'backup', 'automatic', 'share'],
    content: `To sync files with Dropbox:
1. Install Dropbox and sign in.
2. A Dropbox folder appears in File Explorer — anything placed here syncs automatically to the cloud.
3. Dropbox tray icon: click to see sync status, recent files, and access settings.
4. To selective sync (only keep certain folders local): Dropbox tray icon > Preferences > Sync > Selective Sync, uncheck folders you don't want on this device.
5. Files with a green checkmark are fully synced.`,
  },

  // ── Signal Desktop ────────────────────────────────────────────────────────

  {
    id: 'signal-link',
    app: 'Signal Desktop',
    title: 'Link Signal Desktop to your phone',
    keywords: ['signal', 'signal desktop', 'link', 'qr code', 'phone', 'sync', 'connect', 'set up'],
    content: `To link Signal Desktop to your phone:
1. Open Signal Desktop. It will show a QR code.
2. On your phone: open Signal > three-dot menu (or Settings) > Linked Devices > Link New Device.
3. Scan the QR code shown on your computer screen.
4. Type a device name (e.g. "My PC") and tap Finish on your phone.
5. Signal Desktop will sync your conversations and you can now use it on your computer.`,
  },

  // ── Google Meet ───────────────────────────────────────────────────────────

  {
    id: 'gmeet-join',
    app: 'Google Meet',
    title: 'Join a Google Meet call',
    keywords: ['google meet', 'meet', 'join', 'meeting', 'video call', 'code', 'link'],
    content: `To join a Google Meet call:
1. Open the meeting link from your email/calendar invite — it opens Meet in a browser.
2. Or go to meet.google.com and enter the meeting code (e.g. abc-defg-hij).
3. Check your camera and microphone in the preview.
4. Click "Join now".
5. Mute: Ctrl+D. Camera: Ctrl+E.
6. To raise your hand: click the emoji/raise hand icon in the bottom toolbar.`,
  },

  // ── Brave Browser ─────────────────────────────────────────────────────────

  {
    id: 'brave-shields',
    app: 'Brave',
    title: 'Use Brave Shields to block ads and trackers',
    keywords: ['brave', 'shields', 'block', 'ads', 'tracker', 'privacy', 'adblock', 'cookie'],
    content: `To use Brave Shields:
1. When on a website, click the Brave icon (lion head) in the address bar.
2. The Shields panel shows what's being blocked: ads, trackers, fingerprinting.
3. Toggle Shields on/off for specific sites that break with blocking enabled.
4. Adjust blocking level: Standard vs. Aggressive.
5. Global settings: Settings (≡ > Settings > Shields) to set default levels.`,
  },

  {
    id: 'brave-settings',
    app: 'Brave',
    title: 'Open Brave browser settings',
    keywords: ['brave', 'settings', 'preferences', 'configure', 'options', 'brave settings'],
    content: `To access Brave settings:
1. Click the three-line menu (≡) in the top-right corner.
2. Click "Settings".
3. Or type brave://settings in the address bar.
4. Key sections: Appearance, Shields, Privacy and security, Search engine, Autofill, Extensions.
5. For extensions: brave://extensions or ≡ > Extensions > Manage Extensions.`,
  },

  // ── LibreOffice ───────────────────────────────────────────────────────────

  {
    id: 'libreoffice-open',
    app: 'LibreOffice',
    title: 'Open and save Microsoft Office files in LibreOffice',
    keywords: ['libreoffice', 'open', 'word', 'excel', 'powerpoint', 'docx', 'xlsx', 'pptx', 'compat', 'save as'],
    content: `To work with Office files in LibreOffice:
1. Open a .docx, .xlsx, or .pptx file: File > Open (Ctrl+O), navigate to it, click Open.
2. LibreOffice will open it automatically (Writer for .docx, Calc for .xlsx, Impress for .pptx).
3. To save back to Office format: File > Save As, choose format "Microsoft Word 2007-365 (.docx)" or similar.
4. Or click Keep in Current Format if LibreOffice prompts when saving.`,
  },

  {
    id: 'libreoffice-export-pdf',
    app: 'LibreOffice',
    title: 'Export as PDF from LibreOffice',
    keywords: ['libreoffice', 'pdf', 'export', 'save', 'convert', 'print to pdf'],
    content: `To export as PDF from LibreOffice:
1. File > Export as PDF (or File > Export > Export as PDF).
2. Set the PDF options (range, compression, security) and click Export.
3. Choose a filename and location, click Save.
Alternatively: File > Print > choose "Print to File" as printer > PDF format > Print.`,
  },

  // ── Stremio ───────────────────────────────────────────────────────────────

  {
    id: 'stremio-addon',
    app: 'Stremio',
    title: 'Install add-ons in Stremio',
    keywords: ['stremio', 'addon', 'add-on', 'install', 'torrent', 'stream', 'content', 'extension'],
    content: `To install add-ons in Stremio:
1. Open Stremio and sign in.
2. Click the puzzle piece icon (Add-ons) in the top bar.
3. Browse the catalog or search for an add-on.
4. Click Install next to the add-on you want.
5. The add-on is now active and its content sources are added to Stremio.
6. For community add-ons not in the catalog: find the add-on's URL, open it in Stremio, and click Install.`,
  },

  // ── ShareX ────────────────────────────────────────────────────────────────

  {
    id: 'sharex-capture',
    app: 'ShareX',
    title: 'Capture a screenshot with ShareX',
    keywords: ['sharex', 'screenshot', 'capture', 'screen', 'region', 'fullscreen', 'window', 'record'],
    content: `To take screenshots with ShareX:
1. Print Screen = fullscreen capture.
2. Ctrl+Print Screen = region capture (draw a rectangle).
3. Alt+Print Screen = active window.
4. Capture > Screen recording to record video (GIF or MP4).
5. Screenshots are saved to your ShareX captures folder automatically.
6. To change hotkeys: Hotkey settings (main window).
7. To annotate after capture: Task settings > After capture tasks > Annotate image.`,
  },

  // ── HWiNFO ────────────────────────────────────────────────────────────────

  {
    id: 'hwinfo-sensors',
    app: 'HWiNFO',
    title: 'Monitor system sensors with HWiNFO',
    keywords: ['hwinfo', 'sensors', 'temperature', 'cpu temp', 'gpu temp', 'monitor', 'hardware', 'fan speed', 'voltage'],
    content: `To monitor sensors with HWiNFO:
1. Open HWiNFO and click "Sensors-only" for just sensor data (or run full analysis first).
2. The Sensors window shows real-time CPU, GPU, memory, disk temperatures, fan speeds, voltages.
3. To log data: right-click > "Log all values to file (CSV)" — useful for spotting issues over time.
4. To see only key sensors: right-click any sensor row > Add to Gadget or mark as favorite.
5. GPU temperatures: look for "GPU Temperature" under your GPU section.`,
  },

  // ── CPU-Z ─────────────────────────────────────────────────────────────────

  {
    id: 'cpuz-specs',
    app: 'CPU-Z',
    title: 'Check hardware specs with CPU-Z',
    keywords: ['cpu-z', 'cpuz', 'specs', 'cpu', 'ram', 'motherboard', 'clock speed', 'cache', 'hardware info'],
    content: `To check hardware specs with CPU-Z:
1. Open CPU-Z.
2. CPU tab: shows processor name, architecture, core count, clock speed, cache sizes.
3. Caches tab: detailed CPU cache info.
4. Motherboard tab: manufacturer, model, BIOS version.
5. Memory tab: RAM type (DDR4/DDR5), size, and speed.
6. SPD tab: per-slot RAM details.
7. Graphics tab: basic GPU info.
8. Click "Validate" to get a shareable system validation report.`,
  },

  // ── CrystalDiskInfo ───────────────────────────────────────────────────────

  {
    id: 'cdi-health',
    app: 'CrystalDiskInfo',
    title: 'Check drive health with CrystalDiskInfo',
    keywords: ['crystaldiskinfo', 'disk', 'drive', 'health', 'ssd', 'hdd', 'smart', 'temperature', 'bad sector'],
    content: `To check drive health with CrystalDiskInfo:
1. Open CrystalDiskInfo.
2. Each drive is shown with a Health Status: Good (blue), Caution (yellow), Bad (red).
3. Check Temperature — drives should be below 50–55°C under load.
4. Look at SMART attributes for warnings (shown in yellow or red) — especially Reallocated Sectors Count and Uncorrectable Sector Count.
5. If health is Caution or Bad, back up your data immediately.`,
  },

  // ── Rufus ─────────────────────────────────────────────────────────────────

  {
    id: 'rufus-bootable',
    app: 'Rufus',
    title: 'Create a bootable USB drive with Rufus',
    keywords: ['rufus', 'bootable', 'usb', 'iso', 'windows', 'linux', 'flash', 'install', 'drive'],
    content: `To create a bootable USB with Rufus:
1. Open Rufus (no install needed).
2. Plug in your USB drive (8GB+ recommended). Select it in "Device".
3. Click "SELECT" and browse to your .iso file (Windows or Linux).
4. Rufus auto-detects the best settings. For Windows 11: select GPT partition scheme.
5. Click START. Accept any warnings about erasing the drive.
6. Wait for the process to complete (progress bar). Click Close when done.
7. Boot from the USB by restarting and pressing your PC's boot menu key (usually F12, F8, or Del).`,
  },

  // ── GitHub Desktop ────────────────────────────────────────────────────────

  {
    id: 'ghd-clone',
    app: 'GitHub Desktop',
    title: 'Clone a repository in GitHub Desktop',
    keywords: ['github desktop', 'clone', 'repository', 'repo', 'download', 'github', 'open'],
    content: `To clone a repo in GitHub Desktop:
1. Open GitHub Desktop and sign in.
2. File > Clone Repository (Ctrl+Shift+O).
3. Search your repositories or paste a URL.
4. Choose local path where it saves.
5. Click Clone.
6. The repo opens in GitHub Desktop. Click "Open in [VS Code / editor]" to start editing.`,
  },

  {
    id: 'ghd-commit',
    app: 'GitHub Desktop',
    title: 'Commit and push changes in GitHub Desktop',
    keywords: ['github desktop', 'commit', 'push', 'changes', 'summary', 'sync', 'publish'],
    content: `To commit and push in GitHub Desktop:
1. Make changes to your files in your editor.
2. GitHub Desktop shows changed files in the left panel under "Changes".
3. Review the diff in the right panel.
4. Add a commit summary (required) and optional description at the bottom-left.
5. Click "Commit to [branch]".
6. Click "Push origin" (top bar) to upload your commits to GitHub.`,
  },

  // ── PyCharm ───────────────────────────────────────────────────────────────

  {
    id: 'pycharm-venv',
    app: 'PyCharm',
    title: 'Create a virtual environment in PyCharm',
    keywords: ['pycharm', 'venv', 'virtual environment', 'python', 'interpreter', 'packages', 'env'],
    content: `To create a venv in PyCharm:
1. File > Settings > Project > Python Interpreter.
2. Click the gear icon > Add > Virtualenv Environment.
3. Set location (default is .venv in your project folder) and base interpreter (Python version).
4. Click OK.
5. PyCharm creates the venv and sets it as the project interpreter.
6. To install packages: in Settings > Python Interpreter, click "+" to search and install packages.`,
  },

  // ── Battle.net ────────────────────────────────────────────────────────────

  {
    id: 'bnet-install',
    app: 'Battle.net',
    title: 'Install a game in Battle.net',
    keywords: ['battle.net', 'battlenet', 'blizzard', 'install', 'game', 'download', 'warcraft', 'diablo', 'overwatch'],
    content: `To install a game in Battle.net:
1. Open the Battle.net app and sign in.
2. Click on the game icon (left sidebar or main page) — e.g. Diablo, Overwatch, WoW.
3. Click "Install". Choose install location if prompted.
4. Wait for the download and installation to complete (progress bar at the bottom).
5. Click "Play" once installation is done.`,
  },

  // ── Xbox App ──────────────────────────────────────────────────────────────

  {
    id: 'xbox-gamepass',
    app: 'Xbox App',
    title: 'Install a Game Pass game on PC',
    keywords: ['xbox', 'xbox app', 'game pass', 'install', 'pc game', 'download', 'xgp', 'windows games'],
    content: `To install a Game Pass game on PC:
1. Open the Xbox app (search Xbox in Start).
2. Sign in with your Microsoft account.
3. Go to the Game Pass tab to browse included games.
4. Click a game > "Install".
5. Choose install location and click Install.
6. Once installed, launch from the Xbox app or the Start menu.
Note: make sure your account has an active Game Pass subscription.`,
  },

  // ── GOG Galaxy ────────────────────────────────────────────────────────────

  {
    id: 'gog-install',
    app: 'GOG Galaxy',
    title: 'Install a game in GOG Galaxy',
    keywords: ['gog', 'gog galaxy', 'install', 'game', 'download', 'library', 'drm free'],
    content: `To install a game in GOG Galaxy:
1. Open GOG Galaxy and sign in.
2. Click "Library" in the left sidebar to see your owned games.
3. Click a game > "Install" button.
4. Choose install location and click Install.
5. Monitor progress in the game's page or the notifications area.
6. GOG games are DRM-free — you can also download installers directly from gog.com.`,
  },

  // ── AMD Software ──────────────────────────────────────────────────────────

  {
    id: 'amd-driver',
    app: 'AMD Software Adrenalin',
    title: 'Update AMD graphics driver with AMD Software',
    keywords: ['amd', 'adrenalin', 'driver', 'update', 'graphics', 'radeon', 'gpu driver', 'install'],
    content: `To update AMD drivers:
1. Open AMD Software Adrenalin (right-click desktop > AMD Software, or search in Start).
2. Go to the "Home" tab.
3. If an update is available, you'll see a notification. Click "Download" or "Check for Updates".
4. Click "Install" when download completes.
5. Choose Express Upgrade (recommended) and follow the prompts.
6. The system may restart to complete installation.`,
  },

  // ── Plex ──────────────────────────────────────────────────────────────────

  {
    id: 'plex-library',
    app: 'Plex',
    title: 'Add a media library in Plex',
    keywords: ['plex', 'library', 'add', 'movies', 'tv', 'media', 'scan', 'folder', 'media server'],
    content: `To add a library in Plex:
1. Open Plex Web (localhost:32400/web) or the Plex desktop app.
2. Click the "+" next to Libraries in the left sidebar.
3. Choose library type: Movies, TV Shows, Music, or Photos.
4. Click "Browse for Media Folder" and navigate to the folder containing your media.
5. Click Next, then Add Library.
6. Plex scans the folder and matches your files with metadata (posters, descriptions).
7. Allow a few minutes for a large library to finish scanning.`,
  },

  // ── Skype ─────────────────────────────────────────────────────────────────

  {
    id: 'skype-call',
    app: 'Skype',
    title: 'Make a video or audio call in Skype',
    keywords: ['skype', 'call', 'video call', 'audio call', 'phone', 'contact', 'start call'],
    content: `To make a call in Skype:
1. Open Skype and sign in.
2. Search for a contact in the search bar or click a contact in your list.
3. In the chat window, click the video camera icon for a video call or the phone icon for an audio call.
4. Wait for the other person to answer.
5. During the call: mute (Ctrl+M), toggle video (Ctrl+Shift+V), share screen via the "+" or More menu.
6. Click the red end-call button to hang up.`,
  },

  // ── WhatsApp Desktop ──────────────────────────────────────────────────────

  {
    id: 'whatsapp-link',
    app: 'WhatsApp Desktop',
    title: 'Link WhatsApp Desktop to your phone',
    keywords: ['whatsapp', 'whatsapp desktop', 'link', 'qr code', 'phone', 'connect', 'set up', 'pc'],
    content: `To set up WhatsApp Desktop:
1. Open WhatsApp on your phone > three-dot menu (or Settings) > Linked Devices > Link a Device.
2. Open WhatsApp Desktop on your PC — it shows a QR code.
3. Point your phone camera at the QR code on your screen.
4. WhatsApp Desktop logs in automatically and syncs your chats.
5. You can now send and receive messages from your PC.
Note: your phone doesn't need to be on or connected for WhatsApp Desktop to work.`,
  },

  // ── Telegram Desktop ──────────────────────────────────────────────────────

  {
    id: 'telegram-settings',
    app: 'Telegram Desktop',
    title: 'Change settings and notifications in Telegram Desktop',
    keywords: ['telegram', 'telegram desktop', 'settings', 'notifications', 'privacy', 'theme', 'night mode'],
    content: `To change Telegram settings:
1. Click the hamburger menu (≡) in the top-left > Settings.
2. Notifications: toggle notification sounds, preview, and do-not-disturb schedule.
3. Privacy and Security: control who can see your profile, phone number, last seen.
4. Chat Settings: change text size, background, and toggle night mode.
5. For per-chat notifications: open a chat > click the chat name at the top > Notifications.`,
  },

  // ── IrfanView ─────────────────────────────────────────────────────────────

  {
    id: 'irfanview-batch',
    app: 'IrfanView',
    title: 'Batch resize or convert images in IrfanView',
    keywords: ['irfanview', 'batch', 'resize', 'convert', 'multiple', 'images', 'bulk', 'export'],
    content: `To batch convert/resize in IrfanView:
1. File > Batch Conversion/Rename (B).
2. In the left panel, navigate to your images and add them with "Add" or "Add all".
3. Set output format (JPEG, PNG, etc.).
4. Check "Use advanced options" if you want to resize: click "Advanced" > Resize > set width/height.
5. Set output directory.
6. Click "Start batch" to process all images.`,
  },

  // ── Sublime Text ─────────────────────────────────────────────────────────

  {
    id: 'sublime-packages',
    app: 'Sublime Text',
    title: 'Install packages in Sublime Text',
    keywords: ['sublime text', 'sublime', 'package', 'install', 'package control', 'plugin', 'extension'],
    content: `To install packages in Sublime Text:
1. First install Package Control: Tools > Install Package Control (or visit packagecontrol.io).
2. Press Ctrl+Shift+P to open the Command Palette.
3. Type "Install Package" and select "Package Control: Install Package".
4. Search for the package (e.g. "Emmet", "SublimeLinter", "A File Icon").
5. Press Enter to install. The package installs automatically.`,
  },

  {
    id: 'sublime-multicursor',
    app: 'Sublime Text',
    title: 'Use multiple cursors in Sublime Text',
    keywords: ['sublime text', 'sublime', 'multi cursor', 'multiple cursors', 'select', 'column', 'edit', 'simultaneous'],
    content: `To use multiple cursors in Sublime Text:
1. Hold Ctrl and click different locations to add cursors at each click.
2. To select all occurrences of a word: click a word, then Ctrl+D repeatedly (adds next occurrence) or Alt+F3 (selects all at once).
3. For a column selection: click the start, then Shift+right-click the end (or hold Alt+Shift and use arrow keys).
4. Type to edit all cursor positions simultaneously.
5. Press Escape to collapse back to a single cursor.`,
  },

  // ── 1Password ────────────────────────────────────────────────────────────

  {
    id: '1pass-add',
    app: '1Password',
    title: 'Add a login to 1Password',
    keywords: ['1password', 'add', 'login', 'password', 'save', 'entry', 'vault', 'store', 'new item'],
    content: `To add a login in 1Password:
1. Open the 1Password app or browser extension.
2. Click the "+" button > Login.
3. Fill in the Title, Username/email, and Password.
4. Add the website URL for auto-fill.
5. Click Save.
6. To generate a strong password: click the key icon next to the password field, set your preferences, then Save.`,
  },

  // ── Corsair iCUE ─────────────────────────────────────────────────────────

  {
    id: 'icue-lighting',
    app: 'Corsair iCUE',
    title: 'Set up RGB lighting in Corsair iCUE',
    keywords: ['corsair', 'icue', 'rgb', 'lighting', 'color', 'effect', 'keyboard', 'mouse', 'headset'],
    content: `To set up RGB lighting in iCUE:
1. Open Corsair iCUE.
2. Click on your device (keyboard, mouse, etc.).
3. Click "Lighting Effects" in the left panel.
4. Click "+" to add a new effect.
5. Choose a lighting type (Static, Rainbow Wave, Color Pulse, etc.).
6. Customize colors and speed.
7. Click OK. The effect applies to your device immediately.
8. Click Save to keep the profile.`,
  },

  // ── SteamVR ───────────────────────────────────────────────────────────────

  {
    id: 'steamvr-setup',
    app: 'SteamVR',
    title: 'Set up SteamVR for the first time',
    keywords: ['steamvr', 'vr', 'setup', 'headset', 'room setup', 'valve index', 'oculus', 'base station'],
    content: `To set up SteamVR:
1. Connect your VR headset via USB and HDMI/DisplayPort.
2. Open Steam > Library > SteamVR and click Install/Play.
3. SteamVR launches and detects your headset automatically.
4. Run Room Setup: SteamVR menu > Room Setup.
5. Choose Standing Only (desk gaming) or Room-Scale (360°).
6. For room-scale: follow the guide to set your play area boundaries using the controllers.
7. Once complete, you can launch VR games from Steam Library.`,
  },

  // ── AnyDesk ───────────────────────────────────────────────────────────────

  {
    id: 'anydesk-connect',
    app: 'AnyDesk',
    title: 'Connect to a remote PC with AnyDesk',
    keywords: ['anydesk', 'remote', 'connect', 'desktop', 'access', 'control', 'id', 'address'],
    content: `To connect with AnyDesk:
1. Open AnyDesk. Your ID is shown in the main window (a 9-digit number).
2. Have the other person share their AnyDesk address/ID.
3. Type their ID in the "Remote Desk" field and click Connect (green arrow).
4. The other person must accept the incoming request.
5. You now see and control their screen.
6. For unattended access: AnyDesk > Settings > Security > set a password, then connect anytime.`,
  },

  // ── iTunes / Apple Music ──────────────────────────────────────────────────

  {
    id: 'itunes-sync',
    app: 'iTunes',
    title: 'Sync iPhone with iTunes on Windows',
    keywords: ['itunes', 'apple music', 'sync', 'iphone', 'ipad', 'backup', 'music', 'photos', 'windows'],
    content: `To sync iPhone with iTunes on Windows:
1. Open iTunes and connect your iPhone with a USB cable.
2. If prompted, trust the computer on your iPhone.
3. Click the phone icon that appears at the top-left of iTunes.
4. In the Summary tab: click "Back Up Now" to back up.
5. Use sidebar tabs (Music, Photos, Apps) to choose what to sync.
6. Click "Apply" (bottom-right) to start syncing.
7. Wait for the sync to complete before unplugging.`,
  },

  // ── VMware Workstation ────────────────────────────────────────────────────

  {
    id: 'vmware-create',
    app: 'VMware Workstation',
    title: 'Create a virtual machine in VMware Workstation',
    keywords: ['vmware', 'vmware workstation', 'virtual machine', 'vm', 'create', 'new', 'install', 'os'],
    content: `To create a VM in VMware:
1. Open VMware Workstation > File > New Virtual Machine (Ctrl+N).
2. Choose Typical (recommended).
3. Select "Installer disc image file (ISO)" and browse to your OS ISO.
4. VMware may auto-detect the OS — fill in credentials if prompted (Easy Install).
5. Set a name and location for the VM.
6. Set disk size (50–100GB for Windows) and choose to split or keep as a single file.
7. Click Finish. VMware creates and starts the VM, running through the OS install automatically.`,
  },

  {
    id: 'vmware-snapshot',
    app: 'VMware Workstation',
    title: 'Take and restore snapshots in VMware',
    keywords: ['vmware', 'snapshot', 'restore', 'checkpoint', 'rollback', 'backup', 'save state'],
    content: `To use snapshots in VMware:
1. With the VM running: VM menu > Snapshot > Take Snapshot.
2. Give it a name (e.g. "Before experiment") and click Take Snapshot.
3. To restore: VM > Snapshot > Snapshot Manager, right-click the snapshot > Go To, confirm.
4. Or quickly revert to the last snapshot: VM > Snapshot > Revert to Last Snapshot.
5. Snapshots save disk, memory, and CPU state — the VM will return to exactly that point.`,
  },

  // -- Additional Apps Expansion (200 apps) ---------------------------------

  {
    id: 'intellij-idea-ide',
    app: 'IntelliJ IDEA',
    title: 'Create or open a project in IntelliJ IDEA',
    keywords: ["intellij idea","intellij","idea","project","open project","new project","code","editor","workspace"],
    content: `To start work in IntelliJ IDEA:
1. Open IntelliJ IDEA and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'webstorm-ide',
    app: 'WebStorm',
    title: 'Create or open a project in WebStorm',
    keywords: ["webstorm","project","open project","new project","code","editor","workspace"],
    content: `To start work in WebStorm:
1. Open WebStorm and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'phpstorm-ide',
    app: 'PhpStorm',
    title: 'Create or open a project in PhpStorm',
    keywords: ["phpstorm","project","open project","new project","code","editor","workspace"],
    content: `To start work in PhpStorm:
1. Open PhpStorm and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'rider-ide',
    app: 'Rider',
    title: 'Create or open a project in Rider',
    keywords: ["rider","project","open project","new project","code","editor","workspace"],
    content: `To start work in Rider:
1. Open Rider and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'clion-ide',
    app: 'CLion',
    title: 'Create or open a project in CLion',
    keywords: ["clion","project","open project","new project","code","editor","workspace"],
    content: `To start work in CLion:
1. Open CLion and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'goland-ide',
    app: 'GoLand',
    title: 'Create or open a project in GoLand',
    keywords: ["goland","project","open project","new project","code","editor","workspace"],
    content: `To start work in GoLand:
1. Open GoLand and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'datagrip-ide',
    app: 'DataGrip',
    title: 'Create or open a project in DataGrip',
    keywords: ["datagrip","project","open project","new project","code","editor","workspace"],
    content: `To start work in DataGrip:
1. Open DataGrip and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'eclipse-ide-ide',
    app: 'Eclipse IDE',
    title: 'Create or open a project in Eclipse IDE',
    keywords: ["eclipse ide","eclipse","ide","project","open project","new project","code","editor","workspace"],
    content: `To start work in Eclipse IDE:
1. Open Eclipse IDE and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'apache-netbeans-ide',
    app: 'Apache NetBeans',
    title: 'Create or open a project in Apache NetBeans',
    keywords: ["apache netbeans","apache","netbeans","project","open project","new project","code","editor","workspace"],
    content: `To start work in Apache NetBeans:
1. Open Apache NetBeans and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'xcode-ide',
    app: 'Xcode',
    title: 'Create or open a project in Xcode',
    keywords: ["xcode","project","open project","new project","code","editor","workspace"],
    content: `To start work in Xcode:
1. Open Xcode and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'android-studio-ide',
    app: 'Android Studio',
    title: 'Create or open a project in Android Studio',
    keywords: ["android studio","android","studio","project","open project","new project","code","editor","workspace"],
    content: `To start work in Android Studio:
1. Open Android Studio and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'microsoft-visual-studio-ide',
    app: 'Microsoft Visual Studio',
    title: 'Create or open a project in Microsoft Visual Studio',
    keywords: ["microsoft visual studio","microsoft","visual","studio","project","open project","new project","code","editor","workspace"],
    content: `To start work in Microsoft Visual Studio:
1. Open Microsoft Visual Studio and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'jetbrains-toolbox-setup',
    app: 'JetBrains Toolbox',
    title: 'Install or manage tools with JetBrains Toolbox',
    keywords: ["jetbrains toolbox","jetbrains","toolbox","install","update","manage","ide","settings"],
    content: `To manage tools in JetBrains Toolbox:
1. Open JetBrains Toolbox and sign in if required.
2. Browse the available products or installed tools list.
3. Click Install, Update, or Open for the tool you need.
4. Choose version and install location when prompted.
5. Wait for download and setup to finish.
6. Open the tool, then check settings for plugins, themes, and updates.`,
  },

  {
    id: 'cursor-ide',
    app: 'Cursor',
    title: 'Create or open a project in Cursor',
    keywords: ["cursor","project","open project","new project","code","editor","workspace"],
    content: `To start work in Cursor:
1. Open Cursor and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'windsurf-ide',
    app: 'Windsurf',
    title: 'Create or open a project in Windsurf',
    keywords: ["windsurf","project","open project","new project","code","editor","workspace"],
    content: `To start work in Windsurf:
1. Open Windsurf and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'zed-ide',
    app: 'Zed',
    title: 'Create or open a project in Zed',
    keywords: ["zed","project","open project","new project","code","editor","workspace"],
    content: `To start work in Zed:
1. Open Zed and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'atom-ide',
    app: 'Atom',
    title: 'Create or open a project in Atom',
    keywords: ["atom","project","open project","new project","code","editor","workspace"],
    content: `To start work in Atom:
1. Open Atom and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'gnu-emacs-ide',
    app: 'GNU Emacs',
    title: 'Create or open a project in GNU Emacs',
    keywords: ["gnu emacs","gnu","emacs","project","open project","new project","code","editor","workspace"],
    content: `To start work in GNU Emacs:
1. Open GNU Emacs and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'vim-ide',
    app: 'Vim',
    title: 'Create or open a project in Vim',
    keywords: ["vim","project","open project","new project","code","editor","workspace"],
    content: `To start work in Vim:
1. Open Vim and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'neovim-ide',
    app: 'Neovim',
    title: 'Create or open a project in Neovim',
    keywords: ["neovim","project","open project","new project","code","editor","workspace"],
    content: `To start work in Neovim:
1. Open Neovim and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'code-blocks-ide',
    app: 'Code::Blocks',
    title: 'Create or open a project in Code::Blocks',
    keywords: ["code::blocks","code","blocks","project","open project","new project","editor","workspace"],
    content: `To start work in Code::Blocks:
1. Open Code::Blocks and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'qt-creator-ide',
    app: 'Qt Creator',
    title: 'Create or open a project in Qt Creator',
    keywords: ["qt creator","qt","creator","project","open project","new project","code","editor","workspace"],
    content: `To start work in Qt Creator:
1. Open Qt Creator and choose New Project or Open.
2. Select the project folder, repository, or template you want.
3. Confirm the language, SDK, interpreter, or build system if prompted.
4. Wait for indexing or dependency detection to finish.
5. Open the main file from the project tree.
6. Use Run, Build, or the integrated terminal to test the project.`,
  },

  {
    id: 'unity-hub-game',
    app: 'Unity Hub',
    title: 'Create a game project in Unity Hub',
    keywords: ["unity hub","unity","hub","game","project","scene","asset","play","build"],
    content: `To create a game project in Unity Hub:
1. Open Unity Hub and choose New Project.
2. Pick a template such as 2D, 3D, blank, or starter project.
3. Name the project and choose a local folder.
4. Add or import assets from the asset browser.
5. Open the main scene, level, or workspace and press Play to test.
6. Save the project, then use Build or Export when ready to package it.`,
  },

  {
    id: 'unreal-engine-game',
    app: 'Unreal Engine',
    title: 'Create a game project in Unreal Engine',
    keywords: ["unreal engine","unreal","engine","game","project","scene","asset","play","build"],
    content: `To create a game project in Unreal Engine:
1. Open Unreal Engine and choose New Project.
2. Pick a template such as 2D, 3D, blank, or starter project.
3. Name the project and choose a local folder.
4. Add or import assets from the asset browser.
5. Open the main scene, level, or workspace and press Play to test.
6. Save the project, then use Build or Export when ready to package it.`,
  },

  {
    id: 'godot-game',
    app: 'Godot',
    title: 'Create a game project in Godot',
    keywords: ["godot","game","project","scene","asset","play","build"],
    content: `To create a game project in Godot:
1. Open Godot and choose New Project.
2. Pick a template such as 2D, 3D, blank, or starter project.
3. Name the project and choose a local folder.
4. Add or import assets from the asset browser.
5. Open the main scene, level, or workspace and press Play to test.
6. Save the project, then use Build or Export when ready to package it.`,
  },

  {
    id: 'roblox-studio-game',
    app: 'Roblox Studio',
    title: 'Create a game project in Roblox Studio',
    keywords: ["roblox studio","roblox","studio","game","project","scene","asset","play","build"],
    content: `To create a game project in Roblox Studio:
1. Open Roblox Studio and choose New Project.
2. Pick a template such as 2D, 3D, blank, or starter project.
3. Name the project and choose a local folder.
4. Add or import assets from the asset browser.
5. Open the main scene, level, or workspace and press Play to test.
6. Save the project, then use Build or Export when ready to package it.`,
  },

  {
    id: 'gamemaker-game',
    app: 'GameMaker',
    title: 'Create a game project in GameMaker',
    keywords: ["gamemaker","game","project","scene","asset","play","build"],
    content: `To create a game project in GameMaker:
1. Open GameMaker and choose New Project.
2. Pick a template such as 2D, 3D, blank, or starter project.
3. Name the project and choose a local folder.
4. Add or import assets from the asset browser.
5. Open the main scene, level, or workspace and press Play to test.
6. Save the project, then use Build or Export when ready to package it.`,
  },

  {
    id: 'construct-3-game',
    app: 'Construct 3',
    title: 'Create a game project in Construct 3',
    keywords: ["construct 3","construct","3","game","project","scene","asset","play","build"],
    content: `To create a game project in Construct 3:
1. Open Construct 3 and choose New Project.
2. Pick a template such as 2D, 3D, blank, or starter project.
3. Name the project and choose a local folder.
4. Add or import assets from the asset browser.
5. Open the main scene, level, or workspace and press Play to test.
6. Save the project, then use Build or Export when ready to package it.`,
  },

  {
    id: 'arduino-ide-maker',
    app: 'Arduino IDE',
    title: 'Upload a project from Arduino IDE',
    keywords: ["arduino ide","arduino","ide","board","upload","serial","microcontroller","sketch"],
    content: `To upload code with Arduino IDE:
1. Connect the board to your computer with USB.
2. Open or create the project or sketch.
3. Select the correct board type and port from the tools or project menu.
4. Install any required libraries.
5. Click Verify or Build to compile.
6. Click Upload, then open the serial monitor to check output if needed.`,
  },

  {
    id: 'platformio-maker',
    app: 'PlatformIO',
    title: 'Upload a project from PlatformIO',
    keywords: ["platformio","arduino","board","upload","serial","microcontroller","sketch"],
    content: `To upload code with PlatformIO:
1. Connect the board to your computer with USB.
2. Open or create the project or sketch.
3. Select the correct board type and port from the tools or project menu.
4. Install any required libraries.
5. Click Verify or Build to compile.
6. Click Upload, then open the serial monitor to check output if needed.`,
  },

  {
    id: 'jupyterlab-notebook',
    app: 'JupyterLab',
    title: 'Create and run a notebook or script in JupyterLab',
    keywords: ["jupyterlab","notebook","script","run","analysis","data","code"],
    content: `To start analysis in JupyterLab:
1. Open JupyterLab and create a new notebook, script, or project.
2. Choose the language, kernel, or environment if prompted.
3. Add code in the first cell or editor pane.
4. Run the cell or script with the Run control.
5. Review output, plots, or errors below the code.
6. Save the file and keep related data in the same project folder.`,
  },

  {
    id: 'anaconda-navigator-notebook',
    app: 'Anaconda Navigator',
    title: 'Create and run a notebook or script in Anaconda Navigator',
    keywords: ["anaconda navigator","anaconda","navigator","notebook","script","run","analysis","data","code"],
    content: `To start analysis in Anaconda Navigator:
1. Open Anaconda Navigator and create a new notebook, script, or project.
2. Choose the language, kernel, or environment if prompted.
3. Add code in the first cell or editor pane.
4. Run the cell or script with the Run control.
5. Review output, plots, or errors below the code.
6. Save the file and keep related data in the same project folder.`,
  },

  {
    id: 'rstudio-notebook',
    app: 'RStudio',
    title: 'Create and run a notebook or script in RStudio',
    keywords: ["rstudio","notebook","script","run","analysis","data","code"],
    content: `To start analysis in RStudio:
1. Open RStudio and create a new notebook, script, or project.
2. Choose the language, kernel, or environment if prompted.
3. Add code in the first cell or editor pane.
4. Run the cell or script with the Run control.
5. Review output, plots, or errors below the code.
6. Save the file and keep related data in the same project folder.`,
  },

  {
    id: 'matlab-notebook',
    app: 'MATLAB',
    title: 'Create and run a notebook or script in MATLAB',
    keywords: ["matlab","notebook","script","run","analysis","data","code"],
    content: `To start analysis in MATLAB:
1. Open MATLAB and create a new notebook, script, or project.
2. Choose the language, kernel, or environment if prompted.
3. Add code in the first cell or editor pane.
4. Run the cell or script with the Run control.
5. Review output, plots, or errors below the code.
6. Save the file and keep related data in the same project folder.`,
  },

  {
    id: 'wolfram-mathematica-notebook',
    app: 'Wolfram Mathematica',
    title: 'Create and run a notebook or script in Wolfram Mathematica',
    keywords: ["wolfram mathematica","wolfram","mathematica","notebook","script","run","analysis","data","code"],
    content: `To start analysis in Wolfram Mathematica:
1. Open Wolfram Mathematica and create a new notebook, script, or project.
2. Choose the language, kernel, or environment if prompted.
3. Add code in the first cell or editor pane.
4. Run the cell or script with the Run control.
5. Review output, plots, or errors below the code.
6. Save the file and keep related data in the same project folder.`,
  },

  {
    id: 'sql-server-management-studio-database',
    app: 'SQL Server Management Studio',
    title: 'Connect to a database in SQL Server Management Studio',
    keywords: ["sql server management studio","sql","server","management","studio","database","connect","query","table"],
    content: `To connect to a database in SQL Server Management Studio:
1. Open SQL Server Management Studio and choose New Connection.
2. Pick the database type or driver.
3. Enter host, port, database name, username, and password.
4. Test the connection before saving.
5. Open the connection and browse schemas or collections.
6. Create a query tab, run a simple query, and save the connection profile.`,
  },

  {
    id: 'azure-data-studio-database',
    app: 'Azure Data Studio',
    title: 'Connect to a database in Azure Data Studio',
    keywords: ["azure data studio","azure","data","studio","database","connect","server","query","sql","table"],
    content: `To connect to a database in Azure Data Studio:
1. Open Azure Data Studio and choose New Connection.
2. Pick the database type or driver.
3. Enter host, port, database name, username, and password.
4. Test the connection before saving.
5. Open the connection and browse schemas or collections.
6. Create a query tab, run a simple query, and save the connection profile.`,
  },

  {
    id: 'dbeaver-database',
    app: 'DBeaver',
    title: 'Connect to a database in DBeaver',
    keywords: ["dbeaver","database","connect","server","query","sql","table"],
    content: `To connect to a database in DBeaver:
1. Open DBeaver and choose New Connection.
2. Pick the database type or driver.
3. Enter host, port, database name, username, and password.
4. Test the connection before saving.
5. Open the connection and browse schemas or collections.
6. Create a query tab, run a simple query, and save the connection profile.`,
  },

  {
    id: 'pgadmin-database',
    app: 'pgAdmin',
    title: 'Connect to a database in pgAdmin',
    keywords: ["pgadmin","database","connect","server","query","sql","table"],
    content: `To connect to a database in pgAdmin:
1. Open pgAdmin and choose New Connection.
2. Pick the database type or driver.
3. Enter host, port, database name, username, and password.
4. Test the connection before saving.
5. Open the connection and browse schemas or collections.
6. Create a query tab, run a simple query, and save the connection profile.`,
  },

  {
    id: 'mysql-workbench-database',
    app: 'MySQL Workbench',
    title: 'Connect to a database in MySQL Workbench',
    keywords: ["mysql workbench","mysql","workbench","database","connect","server","query","sql","table"],
    content: `To connect to a database in MySQL Workbench:
1. Open MySQL Workbench and choose New Connection.
2. Pick the database type or driver.
3. Enter host, port, database name, username, and password.
4. Test the connection before saving.
5. Open the connection and browse schemas or collections.
6. Create a query tab, run a simple query, and save the connection profile.`,
  },

  {
    id: 'mongodb-compass-database',
    app: 'MongoDB Compass',
    title: 'Connect to a database in MongoDB Compass',
    keywords: ["mongodb compass","mongodb","compass","database","connect","server","query","sql","table"],
    content: `To connect to a database in MongoDB Compass:
1. Open MongoDB Compass and choose New Connection.
2. Pick the database type or driver.
3. Enter host, port, database name, username, and password.
4. Test the connection before saving.
5. Open the connection and browse schemas or collections.
6. Create a query tab, run a simple query, and save the connection profile.`,
  },

  {
    id: 'tableplus-database',
    app: 'TablePlus',
    title: 'Connect to a database in TablePlus',
    keywords: ["tableplus","database","connect","server","query","sql","table"],
    content: `To connect to a database in TablePlus:
1. Open TablePlus and choose New Connection.
2. Pick the database type or driver.
3. Enter host, port, database name, username, and password.
4. Test the connection before saving.
5. Open the connection and browse schemas or collections.
6. Create a query tab, run a simple query, and save the connection profile.`,
  },

  {
    id: 'insomnia-api',
    app: 'Insomnia',
    title: 'Send an API request in Insomnia',
    keywords: ["insomnia","api","request","http","get","post","headers","json"],
    content: `To send a request in Insomnia:
1. Create a new request.
2. Choose the method, such as GET or POST.
3. Enter the API URL.
4. Add headers, query parameters, or JSON body as needed.
5. Click Send.
6. Check status code, response body, headers, and timing, then save the request to a collection.`,
  },

  {
    id: 'hoppscotch-api',
    app: 'Hoppscotch',
    title: 'Send an API request in Hoppscotch',
    keywords: ["hoppscotch","api","request","http","get","post","headers","json"],
    content: `To send a request in Hoppscotch:
1. Create a new request.
2. Choose the method, such as GET or POST.
3. Enter the API URL.
4. Add headers, query parameters, or JSON body as needed.
5. Click Send.
6. Check status code, response body, headers, and timing, then save the request to a collection.`,
  },

  {
    id: 'sourcetree-gitgui',
    app: 'Sourcetree',
    title: 'Clone and commit with Sourcetree',
    keywords: ["sourcetree","git","clone","commit","push","repository","branch"],
    content: `To work with Git in Sourcetree:
1. Open Sourcetree and choose Clone or Add repository.
2. Paste the repository URL or select a local folder.
3. Wait for the history and branches to load.
4. Make changes in your editor, then return to Sourcetree.
5. Stage files, write a clear commit message, and commit.
6. Click Push to upload changes to the remote branch.`,
  },

  {
    id: 'gitkraken-gitgui',
    app: 'GitKraken',
    title: 'Clone and commit with GitKraken',
    keywords: ["gitkraken","git","clone","commit","push","repository","branch"],
    content: `To work with Git in GitKraken:
1. Open GitKraken and choose Clone or Add repository.
2. Paste the repository URL or select a local folder.
3. Wait for the history and branches to load.
4. Make changes in your editor, then return to GitKraken.
5. Stage files, write a clear commit message, and commit.
6. Click Push to upload changes to the remote branch.`,
  },

  {
    id: 'tortoisegit-gitgui',
    app: 'TortoiseGit',
    title: 'Clone and commit with TortoiseGit',
    keywords: ["tortoisegit","git","clone","commit","push","repository","branch"],
    content: `To work with Git in TortoiseGit:
1. Open TortoiseGit and choose Clone or Add repository.
2. Paste the repository URL or select a local folder.
3. Wait for the history and branches to load.
4. Make changes in your editor, then return to TortoiseGit.
5. Stage files, write a clear commit message, and commit.
6. Click Push to upload changes to the remote branch.`,
  },

  {
    id: 'fork-gitgui',
    app: 'Fork',
    title: 'Clone and commit with Fork',
    keywords: ["fork","git","clone","commit","push","repository","branch"],
    content: `To work with Git in Fork:
1. Open Fork and choose Clone or Add repository.
2. Paste the repository URL or select a local folder.
3. Wait for the history and branches to load.
4. Make changes in your editor, then return to Fork.
5. Stage files, write a clear commit message, and commit.
6. Click Push to upload changes to the remote branch.`,
  },

  {
    id: 'beyond-compare-compare',
    app: 'Beyond Compare',
    title: 'Compare files or folders in Beyond Compare',
    keywords: ["beyond compare","beyond","compare","diff","merge","folder","file","changes"],
    content: `To compare items in Beyond Compare:
1. Open Beyond Compare and choose a file or folder comparison.
2. Select the left item and the right item.
3. Start the comparison.
4. Review highlighted differences line by line or file by file.
5. Use copy or merge controls to move selected changes.
6. Save merged files and re-run the comparison to confirm they match.`,
  },

  {
    id: 'meld-compare',
    app: 'Meld',
    title: 'Compare files or folders in Meld',
    keywords: ["meld","compare","diff","merge","folder","file","changes"],
    content: `To compare items in Meld:
1. Open Meld and choose a file or folder comparison.
2. Select the left item and the right item.
3. Start the comparison.
4. Review highlighted differences line by line or file by file.
5. Use copy or merge controls to move selected changes.
6. Save merged files and re-run the comparison to confirm they match.`,
  },

  {
    id: 'winmerge-compare',
    app: 'WinMerge',
    title: 'Compare files or folders in WinMerge',
    keywords: ["winmerge","compare","diff","merge","folder","file","changes"],
    content: `To compare items in WinMerge:
1. Open WinMerge and choose a file or folder comparison.
2. Select the left item and the right item.
3. Start the comparison.
4. Review highlighted differences line by line or file by file.
5. Use copy or merge controls to move selected changes.
6. Save merged files and re-run the comparison to confirm they match.`,
  },

  {
    id: 'fiddler-classic-network',
    app: 'Fiddler Classic',
    title: 'Inspect network traffic with Fiddler Classic',
    keywords: ["fiddler classic","fiddler","classic","network","traffic","capture","request","debug","proxy"],
    content: `To inspect traffic in Fiddler Classic:
1. Open Fiddler Classic with administrator permission if capture requires it.
2. Choose the network adapter, proxy, or capture source.
3. Start capture or recording.
4. Reproduce the app or website behavior you want to inspect.
5. Filter results by host, protocol, status, or port.
6. Stop capture and save the session if you need to share it.`,
  },

  {
    id: 'wireshark-network',
    app: 'Wireshark',
    title: 'Inspect network traffic with Wireshark',
    keywords: ["wireshark","network","traffic","capture","request","debug","proxy"],
    content: `To inspect traffic in Wireshark:
1. Open Wireshark with administrator permission if capture requires it.
2. Choose the network adapter, proxy, or capture source.
3. Start capture or recording.
4. Reproduce the app or website behavior you want to inspect.
5. Filter results by host, protocol, status, or port.
6. Stop capture and save the session if you need to share it.`,
  },

  {
    id: 'charles-proxy-network',
    app: 'Charles Proxy',
    title: 'Inspect network traffic with Charles Proxy',
    keywords: ["charles proxy","charles","proxy","network","traffic","capture","request","debug"],
    content: `To inspect traffic in Charles Proxy:
1. Open Charles Proxy with administrator permission if capture requires it.
2. Choose the network adapter, proxy, or capture source.
3. Start capture or recording.
4. Reproduce the app or website behavior you want to inspect.
5. Filter results by host, protocol, status, or port.
6. Stop capture and save the session if you need to share it.`,
  },

  {
    id: 'ngrok-tunnel',
    app: 'ngrok',
    title: 'Create a local tunnel with ngrok',
    keywords: ["ngrok","tunnel","localhost","public url","webhook","server"],
    content: `To expose a local app with ngrok:
1. Start your local server and note its port.
2. Open a terminal and sign in to ngrok if needed.
3. Run the tunnel command for that port.
4. Copy the generated public URL.
5. Test the URL in a browser or webhook provider.
6. Stop the tunnel from the terminal when finished.`,
  },

  {
    id: 'localwp-localserver',
    app: 'LocalWP',
    title: 'Start a local web server with LocalWP',
    keywords: ["localwp","local server","apache","mysql","php","site","localhost"],
    content: `To run a local site in LocalWP:
1. Open LocalWP and start the web server services.
2. Place your site files in the configured web root or create a new site.
3. Start database services if the site needs them.
4. Open the localhost URL shown by the app.
5. Check logs if the page does not load.
6. Stop services when finished to free ports and system resources.`,
  },

  {
    id: 'xampp-localserver',
    app: 'XAMPP',
    title: 'Start a local web server with XAMPP',
    keywords: ["xampp","local server","apache","mysql","php","site","localhost"],
    content: `To run a local site in XAMPP:
1. Open XAMPP and start the web server services.
2. Place your site files in the configured web root or create a new site.
3. Start database services if the site needs them.
4. Open the localhost URL shown by the app.
5. Check logs if the page does not load.
6. Stop services when finished to free ports and system resources.`,
  },

  {
    id: 'wampserver-localserver',
    app: 'WampServer',
    title: 'Start a local web server with WampServer',
    keywords: ["wampserver","local server","apache","mysql","php","site","localhost"],
    content: `To run a local site in WampServer:
1. Open WampServer and start the web server services.
2. Place your site files in the configured web root or create a new site.
3. Start database services if the site needs them.
4. Open the localhost URL shown by the app.
5. Check logs if the page does not load.
6. Stop services when finished to free ports and system resources.`,
  },

  {
    id: 'mamp-localserver',
    app: 'MAMP',
    title: 'Start a local web server with MAMP',
    keywords: ["mamp","local server","apache","mysql","php","site","localhost"],
    content: `To run a local site in MAMP:
1. Open MAMP and start the web server services.
2. Place your site files in the configured web root or create a new site.
3. Start database services if the site needs them.
4. Open the localhost URL shown by the app.
5. Check logs if the page does not load.
6. Stop services when finished to free ports and system resources.`,
  },

  {
    id: 'nvm-for-windows-runtime',
    app: 'NVM for Windows',
    title: 'Install and switch Node versions with NVM for Windows',
    keywords: ["nvm for windows","nvm","for","windows","node","version","install","switch","runtime","npm"],
    content: `To use NVM for Windows:
1. Open PowerShell or Command Prompt.
2. Run the install command for the Node version you need.
3. Switch to that version with the use command.
4. Confirm with node -v and npm -v.
5. Reopen terminals if PATH changes do not appear.
6. Run your project install or build command with the selected Node version.`,
  },

  {
    id: 'affinity-photo-design',
    app: 'Affinity Photo',
    title: 'Create and export artwork in Affinity Photo',
    keywords: ["affinity photo","affinity","photo","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in Affinity Photo:
1. Open Affinity Photo and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'affinity-designer-design',
    app: 'Affinity Designer',
    title: 'Create and export artwork in Affinity Designer',
    keywords: ["affinity designer","affinity","designer","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in Affinity Designer:
1. Open Affinity Designer and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'affinity-publisher-layout',
    app: 'Affinity Publisher',
    title: 'Lay out a document in Affinity Publisher',
    keywords: ["affinity publisher","affinity","publisher","layout","document","pages","text","export","pdf"],
    content: `To lay out a document in Affinity Publisher:
1. Create a new document and choose page size, margins, and orientation.
2. Add text frames, image frames, or master page elements.
3. Place text and images from the File or Insert menu.
4. Use styles for headings and body text.
5. Check page order and alignment.
6. Export to PDF for print or sharing.`,
  },

  {
    id: 'coreldraw-design',
    app: 'CorelDRAW',
    title: 'Create and export artwork in CorelDRAW',
    keywords: ["coreldraw","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in CorelDRAW:
1. Open CorelDRAW and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'krita-design',
    app: 'Krita',
    title: 'Create and export artwork in Krita',
    keywords: ["krita","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in Krita:
1. Open Krita and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'clip-studio-paint-design',
    app: 'Clip Studio Paint',
    title: 'Create and export artwork in Clip Studio Paint',
    keywords: ["clip studio paint","clip","studio","paint","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in Clip Studio Paint:
1. Open Clip Studio Paint and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'procreate-design',
    app: 'Procreate',
    title: 'Create and export artwork in Procreate',
    keywords: ["procreate","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in Procreate:
1. Open Procreate and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'sketch-design',
    app: 'Sketch',
    title: 'Create and export artwork in Sketch',
    keywords: ["sketch","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in Sketch:
1. Open Sketch and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'adobe-indesign-layout',
    app: 'Adobe InDesign',
    title: 'Lay out a document in Adobe InDesign',
    keywords: ["adobe indesign","adobe","indesign","layout","document","pages","text","export","pdf"],
    content: `To lay out a document in Adobe InDesign:
1. Create a new document and choose page size, margins, and orientation.
2. Add text frames, image frames, or master page elements.
3. Place text and images from the File or Insert menu.
4. Use styles for headings and body text.
5. Check page order and alignment.
6. Export to PDF for print or sharing.`,
  },

  {
    id: 'adobe-xd-design',
    app: 'Adobe XD',
    title: 'Create and export artwork in Adobe XD',
    keywords: ["adobe xd","adobe","xd","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in Adobe XD:
1. Open Adobe XD and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'adobe-bridge-assets',
    app: 'Adobe Bridge',
    title: 'Organize media assets in Adobe Bridge',
    keywords: ["adobe bridge","adobe","bridge","assets","organize","photos","metadata","folders","preview"],
    content: `To organize assets in Adobe Bridge:
1. Open the folder or library containing your media.
2. Use thumbnails or previews to inspect files.
3. Sort by filename, date, rating, or label.
4. Add metadata, tags, or ratings where useful.
5. Move related files into folders or collections.
6. Open selected assets in the editing app when ready.`,
  },

  {
    id: 'adobe-animate-animation',
    app: 'Adobe Animate',
    title: 'Create a simple animation in Adobe Animate',
    keywords: ["adobe animate","adobe","animate","animation","timeline","keyframe","character","export"],
    content: `To animate in Adobe Animate:
1. Create a new project or scene.
2. Import artwork, character parts, or media assets.
3. Open the timeline and place the playhead at the start.
4. Add keyframes or record motion for the main object.
5. Preview the animation and adjust timing.
6. Export a video, GIF, or project file when finished.`,
  },

  {
    id: 'adobe-character-animator-animation',
    app: 'Adobe Character Animator',
    title: 'Create a simple animation in Adobe Character Animator',
    keywords: ["adobe character animator","adobe","character","animator","animation","timeline","keyframe","export"],
    content: `To animate in Adobe Character Animator:
1. Create a new project or scene.
2. Import artwork, character parts, or media assets.
3. Open the timeline and place the playhead at the start.
4. Add keyframes or record motion for the main object.
5. Preview the animation and adjust timing.
6. Export a video, GIF, or project file when finished.`,
  },

  {
    id: 'adobe-audition-audio',
    app: 'Adobe Audition',
    title: 'Record or edit audio in Adobe Audition',
    keywords: ["adobe audition","adobe","audition","audio","record","edit","mix","export","wav","mp3"],
    content: `To work with audio in Adobe Audition:
1. Create or open a session.
2. Choose the correct microphone, interface, or input device.
3. Record audio or import an existing file.
4. Trim mistakes and adjust volume or effects.
5. Save the session for later edits.
6. Export the final audio as WAV or MP3 for sharing.`,
  },

  {
    id: 'aseprite-pixel',
    app: 'Aseprite',
    title: 'Create pixel art in Aseprite',
    keywords: ["aseprite","pixel art","sprite","animation","palette","export","png"],
    content: `To create pixel art in Aseprite:
1. Create a new small canvas such as 32x32 or 64x64 pixels.
2. Choose a limited color palette.
3. Draw with the pencil tool and avoid soft brushes.
4. Add layers for outlines, color, and highlights.
5. Preview at larger zoom to check readability.
6. Export as PNG, or as a sprite sheet if using animation frames.`,
  },

  {
    id: 'pixelmator-pro-design',
    app: 'Pixelmator Pro',
    title: 'Create and export artwork in Pixelmator Pro',
    keywords: ["pixelmator pro","pixelmator","pro","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in Pixelmator Pro:
1. Open Pixelmator Pro and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'photopea-design',
    app: 'Photopea',
    title: 'Create and export artwork in Photopea',
    keywords: ["photopea","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in Photopea:
1. Open Photopea and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'sketchbook-design',
    app: 'SketchBook',
    title: 'Create and export artwork in SketchBook',
    keywords: ["sketchbook","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in SketchBook:
1. Open SketchBook and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'medibang-paint-design',
    app: 'MediBang Paint',
    title: 'Create and export artwork in MediBang Paint',
    keywords: ["medibang paint","medibang","paint","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in MediBang Paint:
1. Open MediBang Paint and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'painttool-sai-design',
    app: 'PaintTool SAI',
    title: 'Create and export artwork in PaintTool SAI',
    keywords: ["painttool sai","painttool","sai","design","image","canvas","layers","export","png","svg"],
    content: `To create artwork in PaintTool SAI:
1. Open PaintTool SAI and create a new document or canvas.
2. Choose size, units, and color mode.
3. Add shapes, text, brush strokes, or imported images.
4. Use layers to keep major parts separate.
5. Save the editable project file first.
6. Export as PNG, JPG, SVG, or PDF depending on where the artwork will be used.`,
  },

  {
    id: 'zbrush-cad',
    app: 'ZBrush',
    title: 'Create a basic model in ZBrush',
    keywords: ["zbrush","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in ZBrush:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'cinema-4d-cad',
    app: 'Cinema 4D',
    title: 'Create a basic model in Cinema 4D',
    keywords: ["cinema 4d","cinema","4d","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in Cinema 4D:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'sketchup-cad',
    app: 'SketchUp',
    title: 'Create a basic model in SketchUp',
    keywords: ["sketchup","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in SketchUp:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'autocad-cad',
    app: 'AutoCAD',
    title: 'Create a basic model in AutoCAD',
    keywords: ["autocad","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in AutoCAD:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'fusion-360-cad',
    app: 'Fusion 360',
    title: 'Create a basic model in Fusion 360',
    keywords: ["fusion 360","fusion","360","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in Fusion 360:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'solidworks-cad',
    app: 'SolidWorks',
    title: 'Create a basic model in SolidWorks',
    keywords: ["solidworks","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in SolidWorks:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'rhino-cad',
    app: 'Rhino',
    title: 'Create a basic model in Rhino',
    keywords: ["rhino","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in Rhino:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'revit-cad',
    app: 'Revit',
    title: 'Create a basic model in Revit',
    keywords: ["revit","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in Revit:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'tinkercad-cad',
    app: 'Tinkercad',
    title: 'Create a basic model in Tinkercad',
    keywords: ["tinkercad","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in Tinkercad:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'freecad-cad',
    app: 'FreeCAD',
    title: 'Create a basic model in FreeCAD',
    keywords: ["freecad","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in FreeCAD:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'openscad-cad',
    app: 'OpenSCAD',
    title: 'Create a basic model in OpenSCAD',
    keywords: ["openscad","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in OpenSCAD:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'ultimaker-cura-slicer',
    app: 'Ultimaker Cura',
    title: 'Prepare a 3D print in Ultimaker Cura',
    keywords: ["ultimaker cura","ultimaker","cura","3d print","slice","stl","gcode","printer","filament"],
    content: `To prepare a print in Ultimaker Cura:
1. Open Ultimaker Cura and select your printer profile.
2. Import an STL, 3MF, or OBJ model.
3. Move, rotate, and scale the model on the build plate.
4. Choose material, layer height, infill, and supports.
5. Click Slice and review time, filament, and preview layers.
6. Save or send the G-code to the printer.`,
  },

  {
    id: 'prusaslicer-slicer',
    app: 'PrusaSlicer',
    title: 'Prepare a 3D print in PrusaSlicer',
    keywords: ["prusaslicer","3d print","slice","stl","gcode","printer","filament"],
    content: `To prepare a print in PrusaSlicer:
1. Open PrusaSlicer and select your printer profile.
2. Import an STL, 3MF, or OBJ model.
3. Move, rotate, and scale the model on the build plate.
4. Choose material, layer height, infill, and supports.
5. Click Slice and review time, filament, and preview layers.
6. Save or send the G-code to the printer.`,
  },

  {
    id: 'meshmixer-cad',
    app: 'Meshmixer',
    title: 'Create a basic model in Meshmixer',
    keywords: ["meshmixer","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in Meshmixer:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'nomad-sculpt-cad',
    app: 'Nomad Sculpt',
    title: 'Create a basic model in Nomad Sculpt',
    keywords: ["nomad sculpt","nomad","sculpt","3d","model","cad","sketch","viewport","export"],
    content: `To create a model in Nomad Sculpt:
1. Start a new project or file.
2. Choose units and set up the workspace.
3. Create a sketch, primitive, or base object.
4. Use transform, extrude, bevel, or edit tools to shape it.
5. Apply materials or dimensions if needed.
6. Save the project and export to a format such as STL, OBJ, STEP, or FBX.`,
  },

  {
    id: 'miro-diagram',
    app: 'Miro',
    title: 'Create a diagram in Miro',
    keywords: ["miro","diagram","flowchart","board","shapes","collaborate","export"],
    content: `To create a diagram in Miro:
1. Create a new board, file, or diagram.
2. Choose a template, or start from a blank canvas.
3. Drag shapes, sticky notes, connectors, or frames onto the canvas.
4. Label each item clearly.
5. Use alignment and grouping to keep the diagram readable.
6. Share with collaborators or export as PNG, PDF, or link.`,
  },

  {
    id: 'figjam-diagram',
    app: 'FigJam',
    title: 'Create a diagram in FigJam',
    keywords: ["figjam","diagram","flowchart","board","shapes","collaborate","export"],
    content: `To create a diagram in FigJam:
1. Create a new board, file, or diagram.
2. Choose a template, or start from a blank canvas.
3. Drag shapes, sticky notes, connectors, or frames onto the canvas.
4. Label each item clearly.
5. Use alignment and grouping to keep the diagram readable.
6. Share with collaborators or export as PNG, PDF, or link.`,
  },

  {
    id: 'lucidchart-diagram',
    app: 'Lucidchart',
    title: 'Create a diagram in Lucidchart',
    keywords: ["lucidchart","diagram","flowchart","board","shapes","collaborate","export"],
    content: `To create a diagram in Lucidchart:
1. Create a new board, file, or diagram.
2. Choose a template, or start from a blank canvas.
3. Drag shapes, sticky notes, connectors, or frames onto the canvas.
4. Label each item clearly.
5. Use alignment and grouping to keep the diagram readable.
6. Share with collaborators or export as PNG, PDF, or link.`,
  },

  {
    id: 'diagrams-net-diagram',
    app: 'diagrams.net',
    title: 'Create a diagram in diagrams.net',
    keywords: ["diagrams.net","diagrams","net","diagram","flowchart","board","shapes","collaborate","export"],
    content: `To create a diagram in diagrams.net:
1. Create a new board, file, or diagram.
2. Choose a template, or start from a blank canvas.
3. Drag shapes, sticky notes, connectors, or frames onto the canvas.
4. Label each item clearly.
5. Use alignment and grouping to keep the diagram readable.
6. Share with collaborators or export as PNG, PDF, or link.`,
  },

  {
    id: 'microsoft-visio-diagram',
    app: 'Microsoft Visio',
    title: 'Create a diagram in Microsoft Visio',
    keywords: ["microsoft visio","microsoft","visio","diagram","flowchart","board","shapes","collaborate","export"],
    content: `To create a diagram in Microsoft Visio:
1. Create a new board, file, or diagram.
2. Choose a template, or start from a blank canvas.
3. Drag shapes, sticky notes, connectors, or frames onto the canvas.
4. Label each item clearly.
5. Use alignment and grouping to keep the diagram readable.
6. Share with collaborators or export as PNG, PDF, or link.`,
  },

  {
    id: 'trello-task',
    app: 'Trello',
    title: 'Create and manage tasks in Trello',
    keywords: ["trello","task","project","board","list","due date","assign"],
    content: `To manage tasks in Trello:
1. Create a workspace, project, board, or list.
2. Add a task with a clear title.
3. Set due date, priority, assignee, and labels if available.
4. Add notes, checklist items, or attachments.
5. Move the task through statuses as work progresses.
6. Use filters or views to focus on what is due next.`,
  },

  {
    id: 'asana-task',
    app: 'Asana',
    title: 'Create and manage tasks in Asana',
    keywords: ["asana","task","project","board","list","due date","assign"],
    content: `To manage tasks in Asana:
1. Create a workspace, project, board, or list.
2. Add a task with a clear title.
3. Set due date, priority, assignee, and labels if available.
4. Add notes, checklist items, or attachments.
5. Move the task through statuses as work progresses.
6. Use filters or views to focus on what is due next.`,
  },

  {
    id: 'monday-com-task',
    app: 'Monday.com',
    title: 'Create and manage tasks in Monday.com',
    keywords: ["monday.com","monday","com","task","project","board","list","due date","assign"],
    content: `To manage tasks in Monday.com:
1. Create a workspace, project, board, or list.
2. Add a task with a clear title.
3. Set due date, priority, assignee, and labels if available.
4. Add notes, checklist items, or attachments.
5. Move the task through statuses as work progresses.
6. Use filters or views to focus on what is due next.`,
  },

  {
    id: 'clickup-task',
    app: 'ClickUp',
    title: 'Create and manage tasks in ClickUp',
    keywords: ["clickup","task","project","board","list","due date","assign"],
    content: `To manage tasks in ClickUp:
1. Create a workspace, project, board, or list.
2. Add a task with a clear title.
3. Set due date, priority, assignee, and labels if available.
4. Add notes, checklist items, or attachments.
5. Move the task through statuses as work progresses.
6. Use filters or views to focus on what is due next.`,
  },

  {
    id: 'todoist-task',
    app: 'Todoist',
    title: 'Create and manage tasks in Todoist',
    keywords: ["todoist","task","project","board","list","due date","assign"],
    content: `To manage tasks in Todoist:
1. Create a workspace, project, board, or list.
2. Add a task with a clear title.
3. Set due date, priority, assignee, and labels if available.
4. Add notes, checklist items, or attachments.
5. Move the task through statuses as work progresses.
6. Use filters or views to focus on what is due next.`,
  },

  {
    id: 'ticktick-task',
    app: 'TickTick',
    title: 'Create and manage tasks in TickTick',
    keywords: ["ticktick","task","project","board","list","due date","assign"],
    content: `To manage tasks in TickTick:
1. Create a workspace, project, board, or list.
2. Add a task with a clear title.
3. Set due date, priority, assignee, and labels if available.
4. Add notes, checklist items, or attachments.
5. Move the task through statuses as work progresses.
6. Use filters or views to focus on what is due next.`,
  },

  {
    id: 'obsidian-notes',
    app: 'Obsidian',
    title: 'Create and organize notes in Obsidian',
    keywords: ["obsidian","notes","notebook","page","tag","link","organize"],
    content: `To organize notes in Obsidian:
1. Create a new note, page, or notebook.
2. Add a clear title and start typing your content.
3. Insert images, files, links, or checklists if needed.
4. Use tags, folders, backlinks, or sections to organize.
5. Search for older notes by title or keyword.
6. Sync or back up your notes if the app supports it.`,
  },

  {
    id: 'evernote-notes',
    app: 'Evernote',
    title: 'Create and organize notes in Evernote',
    keywords: ["evernote","notes","notebook","page","tag","link","organize"],
    content: `To organize notes in Evernote:
1. Create a new note, page, or notebook.
2. Add a clear title and start typing your content.
3. Insert images, files, links, or checklists if needed.
4. Use tags, folders, backlinks, or sections to organize.
5. Search for older notes by title or keyword.
6. Sync or back up your notes if the app supports it.`,
  },

  {
    id: 'apple-notes-notes',
    app: 'Apple Notes',
    title: 'Create and organize notes in Apple Notes',
    keywords: ["apple notes","apple","notes","notebook","page","tag","link","organize"],
    content: `To organize notes in Apple Notes:
1. Create a new note, page, or notebook.
2. Add a clear title and start typing your content.
3. Insert images, files, links, or checklists if needed.
4. Use tags, folders, backlinks, or sections to organize.
5. Search for older notes by title or keyword.
6. Sync or back up your notes if the app supports it.`,
  },

  {
    id: 'bear-notes',
    app: 'Bear',
    title: 'Create and organize notes in Bear',
    keywords: ["bear","notes","notebook","page","tag","link","organize"],
    content: `To organize notes in Bear:
1. Create a new note, page, or notebook.
2. Add a clear title and start typing your content.
3. Insert images, files, links, or checklists if needed.
4. Use tags, folders, backlinks, or sections to organize.
5. Search for older notes by title or keyword.
6. Sync or back up your notes if the app supports it.`,
  },

  {
    id: 'roam-research-notes',
    app: 'Roam Research',
    title: 'Create and organize notes in Roam Research',
    keywords: ["roam research","roam","research","notes","notebook","page","tag","link","organize"],
    content: `To organize notes in Roam Research:
1. Create a new note, page, or notebook.
2. Add a clear title and start typing your content.
3. Insert images, files, links, or checklists if needed.
4. Use tags, folders, backlinks, or sections to organize.
5. Search for older notes by title or keyword.
6. Sync or back up your notes if the app supports it.`,
  },

  {
    id: 'airtable-table',
    app: 'Airtable',
    title: 'Create a table or database in Airtable',
    keywords: ["airtable","table","database","fields","view","share","records"],
    content: `To create a table in Airtable:
1. Create a new workspace, doc, or base.
2. Add a table and name it for the workflow.
3. Define fields such as text, number, date, status, or person.
4. Add records or import a CSV.
5. Create views like grid, board, calendar, or filtered list.
6. Share the table with collaborators and set permissions.`,
  },

  {
    id: 'coda-table',
    app: 'Coda',
    title: 'Create a table or database in Coda',
    keywords: ["coda","table","database","fields","view","share","records"],
    content: `To create a table in Coda:
1. Create a new workspace, doc, or base.
2. Add a table and name it for the workflow.
3. Define fields such as text, number, date, status, or person.
4. Add records or import a CSV.
5. Create views like grid, board, calendar, or filtered list.
6. Share the table with collaborators and set permissions.`,
  },

  {
    id: 'confluence-knowledge',
    app: 'Confluence',
    title: 'Create and share a page in Confluence',
    keywords: ["confluence","page","document","wiki","share","comment","collaborate"],
    content: `To create a page in Confluence:
1. Open the workspace or project.
2. Click New page, New doc, or Create.
3. Add a title and write the main content.
4. Insert links, tables, images, or attachments.
5. Share the page with the right team or space.
6. Use comments, mentions, or version history to collaborate.`,
  },

  {
    id: 'jira-issue',
    app: 'Jira',
    title: 'Create an issue in Jira',
    keywords: ["jira","issue","ticket","bug","task","status","assignee"],
    content: `To create an issue in Jira:
1. Open the project or workspace.
2. Click Create, New issue, or New ticket.
3. Enter a concise title and useful description.
4. Set team, project, priority, status, and assignee.
5. Add labels, due date, screenshots, or links.
6. Save the issue and move it through workflow statuses as work progresses.`,
  },

  {
    id: 'linear-issue',
    app: 'Linear',
    title: 'Create an issue in Linear',
    keywords: ["linear","issue","ticket","bug","task","status","assignee"],
    content: `To create an issue in Linear:
1. Open the project or workspace.
2. Click Create, New issue, or New ticket.
3. Enter a concise title and useful description.
4. Set team, project, priority, status, and assignee.
5. Add labels, due date, screenshots, or links.
6. Save the issue and move it through workflow statuses as work progresses.`,
  },

  {
    id: 'basecamp-task',
    app: 'Basecamp',
    title: 'Create and manage tasks in Basecamp',
    keywords: ["basecamp","task","project","board","list","due date","assign"],
    content: `To manage tasks in Basecamp:
1. Create a workspace, project, board, or list.
2. Add a task with a clear title.
3. Set due date, priority, assignee, and labels if available.
4. Add notes, checklist items, or attachments.
5. Move the task through statuses as work progresses.
6. Use filters or views to focus on what is due next.`,
  },

  {
    id: 'quip-knowledge',
    app: 'Quip',
    title: 'Create and share a page in Quip',
    keywords: ["quip","page","document","wiki","share","comment","collaborate"],
    content: `To create a page in Quip:
1. Open the workspace or project.
2. Click New page, New doc, or Create.
3. Add a title and write the main content.
4. Insert links, tables, images, or attachments.
5. Share the page with the right team or space.
6. Use comments, mentions, or version history to collaborate.`,
  },

  {
    id: 'dropbox-paper-knowledge',
    app: 'Dropbox Paper',
    title: 'Create and share a page in Dropbox Paper',
    keywords: ["dropbox paper","dropbox","paper","page","document","wiki","share","comment","collaborate"],
    content: `To create a page in Dropbox Paper:
1. Open the workspace or project.
2. Click New page, New doc, or Create.
3. Add a title and write the main content.
4. Insert links, tables, images, or attachments.
5. Share the page with the right team or space.
6. Use comments, mentions, or version history to collaborate.`,
  },

  {
    id: 'mendeley-reference',
    app: 'Mendeley',
    title: 'Add and cite sources in Mendeley',
    keywords: ["mendeley","reference","citation","paper","library","bibliography","pdf"],
    content: `To manage references in Mendeley:
1. Create or open your library.
2. Add a source by importing a PDF, DOI, URL, or citation file.
3. Check that title, author, year, and journal details are correct.
4. Organize sources into folders, groups, or collections.
5. Install the word processor plugin if you need citations.
6. Insert citations and generate a bibliography from the plugin.`,
  },

  {
    id: 'zotero-reference',
    app: 'Zotero',
    title: 'Add and cite sources in Zotero',
    keywords: ["zotero","reference","citation","paper","library","bibliography","pdf"],
    content: `To manage references in Zotero:
1. Create or open your library.
2. Add a source by importing a PDF, DOI, URL, or citation file.
3. Check that title, author, year, and journal details are correct.
4. Organize sources into folders, groups, or collections.
5. Install the word processor plugin if you need citations.
6. Insert citations and generate a bibliography from the plugin.`,
  },

  {
    id: 'endnote-reference',
    app: 'EndNote',
    title: 'Add and cite sources in EndNote',
    keywords: ["endnote","reference","citation","paper","library","bibliography","pdf"],
    content: `To manage references in EndNote:
1. Create or open your library.
2. Add a source by importing a PDF, DOI, URL, or citation file.
3. Check that title, author, year, and journal details are correct.
4. Organize sources into folders, groups, or collections.
5. Install the word processor plugin if you need citations.
6. Insert citations and generate a bibliography from the plugin.`,
  },

  {
    id: 'scrivener-writing',
    app: 'Scrivener',
    title: 'Draft and revise writing in Scrivener',
    keywords: ["scrivener","writing","draft","grammar","edit","document","export"],
    content: `To work on writing in Scrivener:
1. Open or create a document.
2. Draft the text without over-formatting early.
3. Use folders, chapters, or sections if the app supports structure.
4. Run spelling, grammar, or style checks.
5. Review suggestions before accepting them.
6. Export or copy the finished text to your final document format.`,
  },

  {
    id: 'grammarly-writing',
    app: 'Grammarly',
    title: 'Draft and revise writing in Grammarly',
    keywords: ["grammarly","writing","draft","grammar","edit","document","export"],
    content: `To work on writing in Grammarly:
1. Open or create a document.
2. Draft the text without over-formatting early.
3. Use folders, chapters, or sections if the app supports structure.
4. Run spelling, grammar, or style checks.
5. Review suggestions before accepting them.
6. Export or copy the finished text to your final document format.`,
  },

  {
    id: 'languagetool-writing',
    app: 'LanguageTool',
    title: 'Draft and revise writing in LanguageTool',
    keywords: ["languagetool","writing","draft","grammar","edit","document","export"],
    content: `To work on writing in LanguageTool:
1. Open or create a document.
2. Draft the text without over-formatting early.
3. Use folders, chapters, or sections if the app supports structure.
4. Run spelling, grammar, or style checks.
5. Review suggestions before accepting them.
6. Export or copy the finished text to your final document format.`,
  },

  {
    id: 'calibre-ebook',
    app: 'Calibre',
    title: 'Manage ebooks in Calibre',
    keywords: ["calibre","ebook","library","convert","epub","pdf","metadata"],
    content: `To manage ebooks in Calibre:
1. Open Calibre and add books from your computer.
2. Select a book to edit metadata, cover, title, or author.
3. Use Convert books to change formats such as EPUB, MOBI, or PDF.
4. Connect an e-reader if you want to transfer files.
5. Use search, tags, or series fields to organize.
6. Save converted files or send them to the device.`,
  },

  {
    id: 'foxit-pdf-editor-pdf',
    app: 'Foxit PDF Editor',
    title: 'Open and export PDF files in Foxit PDF Editor',
    keywords: ["foxit pdf editor","foxit","pdf","editor","open","edit","comment","export","merge"],
    content: `To work with PDFs in Foxit PDF Editor:
1. Open the PDF file from File > Open.
2. Use zoom, page thumbnails, and search to navigate.
3. Add comments, highlights, text, or signatures if supported.
4. Use organize, merge, or crop tools when needed.
5. Save a copy before major edits.
6. Export or print the PDF when the final version is ready.`,
  },

  {
    id: 'pdf-xchange-editor-pdf',
    app: 'PDF-XChange Editor',
    title: 'Open and export PDF files in PDF-XChange Editor',
    keywords: ["pdf-xchange editor","pdf","xchange","editor","open","edit","comment","export","merge"],
    content: `To work with PDFs in PDF-XChange Editor:
1. Open the PDF file from File > Open.
2. Use zoom, page thumbnails, and search to navigate.
3. Add comments, highlights, text, or signatures if supported.
4. Use organize, merge, or crop tools when needed.
5. Save a copy before major edits.
6. Export or print the PDF when the final version is ready.`,
  },

  {
    id: 'nitro-pdf-pdf',
    app: 'Nitro PDF',
    title: 'Open and export PDF files in Nitro PDF',
    keywords: ["nitro pdf","nitro","pdf","open","edit","comment","export","merge"],
    content: `To work with PDFs in Nitro PDF:
1. Open the PDF file from File > Open.
2. Use zoom, page thumbnails, and search to navigate.
3. Add comments, highlights, text, or signatures if supported.
4. Use organize, merge, or crop tools when needed.
5. Save a copy before major edits.
6. Export or print the PDF when the final version is ready.`,
  },

  {
    id: 'sumatrapdf-pdf',
    app: 'SumatraPDF',
    title: 'Open and export PDF files in SumatraPDF',
    keywords: ["sumatrapdf","pdf","open","edit","comment","export","merge"],
    content: `To work with PDFs in SumatraPDF:
1. Open the PDF file from File > Open.
2. Use zoom, page thumbnails, and search to navigate.
3. Add comments, highlights, text, or signatures if supported.
4. Use organize, merge, or crop tools when needed.
5. Save a copy before major edits.
6. Export or print the PDF when the final version is ready.`,
  },

  {
    id: 'cisco-webex-meeting',
    app: 'Cisco Webex',
    title: 'Join or start a meeting in Cisco Webex',
    keywords: ["cisco webex","cisco","webex","meeting","video call","join","screen share","microphone","camera"],
    content: `To join or start a meeting in Cisco Webex:
1. Open Cisco Webex and sign in if required.
2. Click Join, Meet, or New meeting.
3. Enter the meeting link, code, or invite details.
4. Check microphone, camera, and speaker before joining.
5. Use mute, camera, chat, and screen share controls during the call.
6. Leave or end the meeting when finished.`,
  },

  {
    id: 'bluejeans-meeting',
    app: 'BlueJeans',
    title: 'Join or start a meeting in BlueJeans',
    keywords: ["bluejeans","meeting","video call","join","screen share","microphone","camera"],
    content: `To join or start a meeting in BlueJeans:
1. Open BlueJeans and sign in if required.
2. Click Join, Meet, or New meeting.
3. Enter the meeting link, code, or invite details.
4. Check microphone, camera, and speaker before joining.
5. Use mute, camera, chat, and screen share controls during the call.
6. Leave or end the meeting when finished.`,
  },

  {
    id: 'goto-meeting-meeting',
    app: 'GoTo Meeting',
    title: 'Join or start a meeting in GoTo Meeting',
    keywords: ["goto meeting","goto","meeting","video call","join","screen share","microphone","camera"],
    content: `To join or start a meeting in GoTo Meeting:
1. Open GoTo Meeting and sign in if required.
2. Click Join, Meet, or New meeting.
3. Enter the meeting link, code, or invite details.
4. Check microphone, camera, and speaker before joining.
5. Use mute, camera, chat, and screen share controls during the call.
6. Leave or end the meeting when finished.`,
  },

  {
    id: 'jitsi-meet-meeting',
    app: 'Jitsi Meet',
    title: 'Join or start a meeting in Jitsi Meet',
    keywords: ["jitsi meet","jitsi","meet","meeting","video call","join","screen share","microphone","camera"],
    content: `To join or start a meeting in Jitsi Meet:
1. Open Jitsi Meet and sign in if required.
2. Click Join, Meet, or New meeting.
3. Enter the meeting link, code, or invite details.
4. Check microphone, camera, and speaker before joining.
5. Use mute, camera, chat, and screen share controls during the call.
6. Leave or end the meeting when finished.`,
  },

  {
    id: 'viber-desktop-chat',
    app: 'Viber Desktop',
    title: 'Send messages in Viber Desktop',
    keywords: ["viber desktop","viber","desktop","chat","message","conversation","notification","group","contact"],
    content: `To message in Viber Desktop:
1. Open Viber Desktop and sign in or link your account.
2. Select a contact, channel, or group.
3. Type your message in the composer.
4. Attach files, images, or links if needed.
5. Press Enter or click Send.
6. Use notification settings to mute busy conversations or enable important alerts.`,
  },

  {
    id: 'messenger-desktop-chat',
    app: 'Messenger Desktop',
    title: 'Send messages in Messenger Desktop',
    keywords: ["messenger desktop","messenger","desktop","chat","message","conversation","notification","group","contact"],
    content: `To message in Messenger Desktop:
1. Open Messenger Desktop and sign in or link your account.
2. Select a contact, channel, or group.
3. Type your message in the composer.
4. Attach files, images, or links if needed.
5. Press Enter or click Send.
6. Use notification settings to mute busy conversations or enable important alerts.`,
  },

  {
    id: 'wechat-desktop-chat',
    app: 'WeChat Desktop',
    title: 'Send messages in WeChat Desktop',
    keywords: ["wechat desktop","wechat","desktop","chat","message","conversation","notification","group","contact"],
    content: `To message in WeChat Desktop:
1. Open WeChat Desktop and sign in or link your account.
2. Select a contact, channel, or group.
3. Type your message in the composer.
4. Attach files, images, or links if needed.
5. Press Enter or click Send.
6. Use notification settings to mute busy conversations or enable important alerts.`,
  },

  {
    id: 'line-desktop-chat',
    app: 'LINE Desktop',
    title: 'Send messages in LINE Desktop',
    keywords: ["line desktop","line","desktop","chat","message","conversation","notification","group","contact"],
    content: `To message in LINE Desktop:
1. Open LINE Desktop and sign in or link your account.
2. Select a contact, channel, or group.
3. Type your message in the composer.
4. Attach files, images, or links if needed.
5. Press Enter or click Send.
6. Use notification settings to mute busy conversations or enable important alerts.`,
  },

  {
    id: 'element-chat',
    app: 'Element',
    title: 'Send messages in Element',
    keywords: ["element","chat","message","conversation","notification","group","contact"],
    content: `To message in Element:
1. Open Element and sign in or link your account.
2. Select a contact, channel, or group.
3. Type your message in the composer.
4. Attach files, images, or links if needed.
5. Press Enter or click Send.
6. Use notification settings to mute busy conversations or enable important alerts.`,
  },

  {
    id: 'mattermost-chat',
    app: 'Mattermost',
    title: 'Send messages in Mattermost',
    keywords: ["mattermost","chat","message","conversation","notification","group","contact"],
    content: `To message in Mattermost:
1. Open Mattermost and sign in or link your account.
2. Select a contact, channel, or group.
3. Type your message in the composer.
4. Attach files, images, or links if needed.
5. Press Enter or click Send.
6. Use notification settings to mute busy conversations or enable important alerts.`,
  },

  {
    id: 'rocket-chat-chat',
    app: 'Rocket.Chat',
    title: 'Send messages in Rocket.Chat',
    keywords: ["rocket.chat","rocket","chat","message","conversation","notification","group","contact"],
    content: `To message in Rocket.Chat:
1. Open Rocket.Chat and sign in or link your account.
2. Select a contact, channel, or group.
3. Type your message in the composer.
4. Attach files, images, or links if needed.
5. Press Enter or click Send.
6. Use notification settings to mute busy conversations or enable important alerts.`,
  },

  {
    id: 'mumble-voice',
    app: 'Mumble',
    title: 'Join a voice server in Mumble',
    keywords: ["mumble","voice","server","channel","microphone","push to talk","chat"],
    content: `To join voice in Mumble:
1. Open Mumble and connect to the server address or saved server.
2. Enter your nickname and password if required.
3. Choose a voice channel.
4. Check microphone and speaker devices in settings.
5. Enable push-to-talk if the server expects it.
6. Adjust user volume or mute yourself from the channel controls.`,
  },

  {
    id: 'teamspeak-voice',
    app: 'TeamSpeak',
    title: 'Join a voice server in TeamSpeak',
    keywords: ["teamspeak","voice","server","channel","microphone","push to talk","chat"],
    content: `To join voice in TeamSpeak:
1. Open TeamSpeak and connect to the server address or saved server.
2. Enter your nickname and password if required.
3. Choose a voice channel.
4. Check microphone and speaker devices in settings.
5. Enable push-to-talk if the server expects it.
6. Adjust user volume or mute yourself from the channel controls.`,
  },

  {
    id: 'thunderbird-email',
    app: 'Thunderbird',
    title: 'Set up an email account in Thunderbird',
    keywords: ["thunderbird","email","mail","account","inbox","imap","smtp"],
    content: `To set up email in Thunderbird:
1. Open Thunderbird and choose Add account.
2. Enter your email address and password or app password.
3. Let the app auto-detect IMAP, SMTP, or Exchange settings.
4. Confirm server settings if prompted.
5. Wait for folders and messages to sync.
6. Send a test email and adjust signatures or notifications.`,
  },

  {
    id: 'proton-mail-bridge-email',
    app: 'Proton Mail Bridge',
    title: 'Set up an email account in Proton Mail Bridge',
    keywords: ["proton mail bridge","proton","mail","bridge","email","account","inbox","imap","smtp"],
    content: `To set up email in Proton Mail Bridge:
1. Open Proton Mail Bridge and choose Add account.
2. Enter your email address and password or app password.
3. Let the app auto-detect IMAP, SMTP, or Exchange settings.
4. Confirm server settings if prompted.
5. Wait for folders and messages to sync.
6. Send a test email and adjust signatures or notifications.`,
  },

  {
    id: 'mailbird-email',
    app: 'Mailbird',
    title: 'Set up an email account in Mailbird',
    keywords: ["mailbird","email","mail","account","inbox","imap","smtp"],
    content: `To set up email in Mailbird:
1. Open Mailbird and choose Add account.
2. Enter your email address and password or app password.
3. Let the app auto-detect IMAP, SMTP, or Exchange settings.
4. Confirm server settings if prompted.
5. Wait for folders and messages to sync.
6. Send a test email and adjust signatures or notifications.`,
  },

  {
    id: 'em-client-email',
    app: 'eM Client',
    title: 'Set up an email account in eM Client',
    keywords: ["em client","em","client","email","mail","account","inbox","imap","smtp"],
    content: `To set up email in eM Client:
1. Open eM Client and choose Add account.
2. Enter your email address and password or app password.
3. Let the app auto-detect IMAP, SMTP, or Exchange settings.
4. Confirm server settings if prompted.
5. Wait for folders and messages to sync.
6. Send a test email and adjust signatures or notifications.`,
  },

  {
    id: 'spark-mail-email',
    app: 'Spark Mail',
    title: 'Set up an email account in Spark Mail',
    keywords: ["spark mail","spark","mail","email","account","inbox","imap","smtp"],
    content: `To set up email in Spark Mail:
1. Open Spark Mail and choose Add account.
2. Enter your email address and password or app password.
3. Let the app auto-detect IMAP, SMTP, or Exchange settings.
4. Confirm server settings if prompted.
5. Wait for folders and messages to sync.
6. Send a test email and adjust signatures or notifications.`,
  },

  {
    id: 'streamlabs-desktop-stream',
    app: 'Streamlabs Desktop',
    title: 'Set up a stream in Streamlabs Desktop',
    keywords: ["streamlabs desktop","streamlabs","desktop","stream","broadcast","scene","source","twitch","youtube"],
    content: `To set up streaming in Streamlabs Desktop:
1. Open Streamlabs Desktop and connect your streaming account.
2. Create a scene or layout.
3. Add sources such as display capture, camera, microphone, and alerts.
4. Set resolution, bitrate, and encoder in settings.
5. Run a test recording or preview to check audio and layout.
6. Click Go Live or Start Streaming when ready.`,
  },

  {
    id: 'xsplit-broadcaster-stream',
    app: 'XSplit Broadcaster',
    title: 'Set up a stream in XSplit Broadcaster',
    keywords: ["xsplit broadcaster","xsplit","broadcaster","stream","broadcast","scene","source","twitch","youtube"],
    content: `To set up streaming in XSplit Broadcaster:
1. Open XSplit Broadcaster and connect your streaming account.
2. Create a scene or layout.
3. Add sources such as display capture, camera, microphone, and alerts.
4. Set resolution, bitrate, and encoder in settings.
5. Run a test recording or preview to check audio and layout.
6. Click Go Live or Start Streaming when ready.`,
  },

  {
    id: 'twitch-studio-stream',
    app: 'Twitch Studio',
    title: 'Set up a stream in Twitch Studio',
    keywords: ["twitch studio","twitch","studio","stream","broadcast","scene","source","youtube"],
    content: `To set up streaming in Twitch Studio:
1. Open Twitch Studio and connect your streaming account.
2. Create a scene or layout.
3. Add sources such as display capture, camera, microphone, and alerts.
4. Set resolution, bitrate, and encoder in settings.
5. Run a test recording or preview to check audio and layout.
6. Click Go Live or Start Streaming when ready.`,
  },

  {
    id: 'restream-studio-stream',
    app: 'Restream Studio',
    title: 'Set up a stream in Restream Studio',
    keywords: ["restream studio","restream","studio","stream","broadcast","scene","source","twitch","youtube"],
    content: `To set up streaming in Restream Studio:
1. Open Restream Studio and connect your streaming account.
2. Create a scene or layout.
3. Add sources such as display capture, camera, microphone, and alerts.
4. Set resolution, bitrate, and encoder in settings.
5. Run a test recording or preview to check audio and layout.
6. Click Go Live or Start Streaming when ready.`,
  },

  {
    id: 'riverside-record',
    app: 'Riverside',
    title: 'Record and share a video in Riverside',
    keywords: ["riverside","record","screen","video","audio","export","share"],
    content: `To record with Riverside:
1. Open Riverside and choose a new recording or project.
2. Select screen, window, camera, and microphone sources.
3. Set recording quality and save location if available.
4. Click Record and perform the steps you want to capture.
5. Stop recording, then trim or annotate the result.
6. Export the video or copy a share link.`,
  },

  {
    id: 'descript-record',
    app: 'Descript',
    title: 'Record and share a video in Descript',
    keywords: ["descript","record","screen","video","audio","export","share"],
    content: `To record with Descript:
1. Open Descript and choose a new recording or project.
2. Select screen, window, camera, and microphone sources.
3. Set recording quality and save location if available.
4. Click Record and perform the steps you want to capture.
5. Stop recording, then trim or annotate the result.
6. Export the video or copy a share link.`,
  },

  {
    id: 'loom-record',
    app: 'Loom',
    title: 'Record and share a video in Loom',
    keywords: ["loom","record","screen","video","audio","export","share"],
    content: `To record with Loom:
1. Open Loom and choose a new recording or project.
2. Select screen, window, camera, and microphone sources.
3. Set recording quality and save location if available.
4. Click Record and perform the steps you want to capture.
5. Stop recording, then trim or annotate the result.
6. Export the video or copy a share link.`,
  },

  {
    id: 'camtasia-record',
    app: 'Camtasia',
    title: 'Record and share a video in Camtasia',
    keywords: ["camtasia","record","screen","video","audio","export","share"],
    content: `To record with Camtasia:
1. Open Camtasia and choose a new recording or project.
2. Select screen, window, camera, and microphone sources.
3. Set recording quality and save location if available.
4. Click Record and perform the steps you want to capture.
5. Stop recording, then trim or annotate the result.
6. Export the video or copy a share link.`,
  },

  {
    id: 'snagit-record',
    app: 'Snagit',
    title: 'Record and share a video in Snagit',
    keywords: ["snagit","record","screen","video","audio","export","share"],
    content: `To record with Snagit:
1. Open Snagit and choose a new recording or project.
2. Select screen, window, camera, and microphone sources.
3. Set recording quality and save location if available.
4. Click Record and perform the steps you want to capture.
5. Stop recording, then trim or annotate the result.
6. Export the video or copy a share link.`,
  },

  {
    id: 'bandicam-record',
    app: 'Bandicam',
    title: 'Record and share a video in Bandicam',
    keywords: ["bandicam","record","screen","video","audio","export","share"],
    content: `To record with Bandicam:
1. Open Bandicam and choose a new recording or project.
2. Select screen, window, camera, and microphone sources.
3. Set recording quality and save location if available.
4. Click Record and perform the steps you want to capture.
5. Stop recording, then trim or annotate the result.
6. Export the video or copy a share link.`,
  },

  {
    id: 'movavi-video-editor-video',
    app: 'Movavi Video Editor',
    title: 'Edit and export video in Movavi Video Editor',
    keywords: ["movavi video editor","movavi","video","editor","edit","trim","timeline","export","mp4"],
    content: `To edit video in Movavi Video Editor:
1. Create a new project.
2. Import video, audio, and image files.
3. Drag clips to the timeline.
4. Trim clip edges and arrange the order.
5. Add titles, transitions, or simple audio adjustments if needed.
6. Export the final video as MP4 and choose resolution and quality.`,
  },

  {
    id: 'openshot-video',
    app: 'OpenShot',
    title: 'Edit and export video in OpenShot',
    keywords: ["openshot","video","edit","trim","timeline","export","mp4"],
    content: `To edit video in OpenShot:
1. Create a new project.
2. Import video, audio, and image files.
3. Drag clips to the timeline.
4. Trim clip edges and arrange the order.
5. Add titles, transitions, or simple audio adjustments if needed.
6. Export the final video as MP4 and choose resolution and quality.`,
  },

  {
    id: 'google-cloud-sdk-cli',
    app: 'Google Cloud SDK',
    title: 'Sign in and run a command with Google Cloud SDK',
    keywords: ["google cloud sdk","google","cloud","sdk","cli","command","terminal","login","deploy"],
    content: `To use Google Cloud SDK:
1. Open PowerShell or a terminal.
2. Confirm Google Cloud SDK is installed and available on PATH.
3. Run the login or configure command if the tool requires credentials.
4. Check the active account, project, subscription, or region.
5. Run a simple list or status command to verify access.
6. Use help output to find the exact command for your task.`,
  },

  {
    id: 'aws-cli-cli',
    app: 'AWS CLI',
    title: 'Sign in and run a command with AWS CLI',
    keywords: ["aws cli","aws","cli","command","terminal","login","cloud","deploy"],
    content: `To use AWS CLI:
1. Open PowerShell or a terminal.
2. Confirm AWS CLI is installed and available on PATH.
3. Run the login or configure command if the tool requires credentials.
4. Check the active account, project, subscription, or region.
5. Run a simple list or status command to verify access.
6. Use help output to find the exact command for your task.`,
  },

  {
    id: 'azure-cli-cli',
    app: 'Azure CLI',
    title: 'Sign in and run a command with Azure CLI',
    keywords: ["azure cli","azure","cli","command","terminal","login","cloud","deploy"],
    content: `To use Azure CLI:
1. Open PowerShell or a terminal.
2. Confirm Azure CLI is installed and available on PATH.
3. Run the login or configure command if the tool requires credentials.
4. Check the active account, project, subscription, or region.
5. Run a simple list or status command to verify access.
6. Use help output to find the exact command for your task.`,
  },

  {
    id: 'terraform-infra',
    app: 'Terraform',
    title: 'Run an infrastructure plan with Terraform',
    keywords: ["terraform","infrastructure","plan","apply","state","cloud"],
    content: `To run infrastructure with Terraform:
1. Open a terminal in the folder containing configuration files.
2. Run the init command to download providers and modules.
3. Run the plan command to preview changes.
4. Review resources that will be created, changed, or destroyed.
5. Run apply only when the plan is correct.
6. Keep state files secure and avoid editing them manually.`,
  },

  {
    id: 'kubectl-cluster',
    app: 'kubectl',
    title: 'Manage containers or clusters in kubectl',
    keywords: ["kubectl","container","cluster","kubernetes","pod","service","dashboard"],
    content: `To manage workloads in kubectl:
1. Open kubectl and connect to the local or remote environment.
2. Select the cluster, namespace, project, or container context.
3. Review running pods, containers, services, or images.
4. Open logs to debug a workload.
5. Start, stop, restart, or deploy only after checking the target.
6. Save connection profiles for environments you use often.`,
  },

  {
    id: 'lens-cluster',
    app: 'Lens',
    title: 'Manage containers or clusters in Lens',
    keywords: ["lens","container","cluster","kubernetes","pod","service","dashboard"],
    content: `To manage workloads in Lens:
1. Open Lens and connect to the local or remote environment.
2. Select the cluster, namespace, project, or container context.
3. Review running pods, containers, services, or images.
4. Open logs to debug a workload.
5. Start, stop, restart, or deploy only after checking the target.
6. Save connection profiles for environments you use often.`,
  },

  {
    id: 'rancher-desktop-cluster',
    app: 'Rancher Desktop',
    title: 'Manage containers or clusters in Rancher Desktop',
    keywords: ["rancher desktop","rancher","desktop","container","cluster","kubernetes","pod","service","dashboard"],
    content: `To manage workloads in Rancher Desktop:
1. Open Rancher Desktop and connect to the local or remote environment.
2. Select the cluster, namespace, project, or container context.
3. Review running pods, containers, services, or images.
4. Open logs to debug a workload.
5. Start, stop, restart, or deploy only after checking the target.
6. Save connection profiles for environments you use often.`,
  },

  {
    id: 'podman-desktop-cluster',
    app: 'Podman Desktop',
    title: 'Manage containers or clusters in Podman Desktop',
    keywords: ["podman desktop","podman","desktop","container","cluster","kubernetes","pod","service","dashboard"],
    content: `To manage workloads in Podman Desktop:
1. Open Podman Desktop and connect to the local or remote environment.
2. Select the cluster, namespace, project, or container context.
3. Review running pods, containers, services, or images.
4. Open logs to debug a workload.
5. Start, stop, restart, or deploy only after checking the target.
6. Save connection profiles for environments you use often.`,
  },

  {
    id: 'portainer-cluster',
    app: 'Portainer',
    title: 'Manage containers or clusters in Portainer',
    keywords: ["portainer","container","cluster","kubernetes","pod","service","dashboard"],
    content: `To manage workloads in Portainer:
1. Open Portainer and connect to the local or remote environment.
2. Select the cluster, namespace, project, or container context.
3. Review running pods, containers, services, or images.
4. Open logs to debug a workload.
5. Start, stop, restart, or deploy only after checking the target.
6. Save connection profiles for environments you use often.`,
  },

  {
    id: 'jenkins-ci',
    app: 'Jenkins',
    title: 'Set up a build or issue workflow in Jenkins',
    keywords: ["jenkins","ci","pipeline","repository","build","deploy","issue"],
    content: `To set up work in Jenkins:
1. Open the project or repository.
2. Create or review the pipeline, job, issue, or board you need.
3. Add clear names, owners, and required settings.
4. Connect source control or credentials if required.
5. Run a first build, deployment, or workflow check.
6. Review logs and fix failures before marking it ready.`,
  },

  {
    id: 'gitlab-ci',
    app: 'GitLab',
    title: 'Set up a build or issue workflow in GitLab',
    keywords: ["gitlab","ci","pipeline","repository","build","deploy","issue"],
    content: `To set up work in GitLab:
1. Open the project or repository.
2. Create or review the pipeline, job, issue, or board you need.
3. Add clear names, owners, and required settings.
4. Connect source control or credentials if required.
5. Run a first build, deployment, or workflow check.
6. Review logs and fix failures before marking it ready.`,
  },

  {
    id: 'vercel-cli-deploy',
    app: 'Vercel CLI',
    title: 'Deploy a project with Vercel CLI',
    keywords: ["vercel cli","vercel","cli","deploy","hosting","build","preview","production"],
    content: `To deploy with Vercel CLI:
1. Open a terminal in the project folder.
2. Sign in with the CLI if needed.
3. Link the folder to the correct project or site.
4. Set required environment variables.
5. Run the deploy command for preview or production.
6. Open the returned URL and check logs if the deployment fails.`,
  },

  {
    id: 'netlify-cli-deploy',
    app: 'Netlify CLI',
    title: 'Deploy a project with Netlify CLI',
    keywords: ["netlify cli","netlify","cli","deploy","hosting","build","preview","production"],
    content: `To deploy with Netlify CLI:
1. Open a terminal in the project folder.
2. Sign in with the CLI if needed.
3. Link the folder to the correct project or site.
4. Set required environment variables.
5. Run the deploy command for preview or production.
6. Open the returned URL and check logs if the deployment fails.`,
  },

  {
    id: 'cloudflare-wrangler-deploy',
    app: 'Cloudflare Wrangler',
    title: 'Deploy a project with Cloudflare Wrangler',
    keywords: ["cloudflare wrangler","cloudflare","wrangler","deploy","hosting","build","preview","production","cli"],
    content: `To deploy with Cloudflare Wrangler:
1. Open a terminal in the project folder.
2. Sign in with the CLI if needed.
3. Link the folder to the correct project or site.
4. Set required environment variables.
5. Run the deploy command for preview or production.
6. Open the returned URL and check logs if the deployment fails.`,
  },

  {
    id: 'supabase-studio-database',
    app: 'Supabase Studio',
    title: 'Connect to a database in Supabase Studio',
    keywords: ["supabase studio","supabase","studio","database","connect","server","query","sql","table"],
    content: `To connect to a database in Supabase Studio:
1. Open Supabase Studio and choose New Connection.
2. Pick the database type or driver.
3. Enter host, port, database name, username, and password.
4. Test the connection before saving.
5. Open the connection and browse schemas or collections.
6. Create a query tab, run a simple query, and save the connection profile.`,
  },

  {
    id: 'firebase-cli-deploy',
    app: 'Firebase CLI',
    title: 'Deploy a project with Firebase CLI',
    keywords: ["firebase cli","firebase","cli","deploy","hosting","build","preview","production"],
    content: `To deploy with Firebase CLI:
1. Open a terminal in the project folder.
2. Sign in with the CLI if needed.
3. Link the folder to the correct project or site.
4. Set required environment variables.
5. Run the deploy command for preview or production.
6. Open the returned URL and check logs if the deployment fails.`,
  },

  {
    id: 'heroku-cli-deploy',
    app: 'Heroku CLI',
    title: 'Deploy a project with Heroku CLI',
    keywords: ["heroku cli","heroku","cli","deploy","hosting","build","preview","production"],
    content: `To deploy with Heroku CLI:
1. Open a terminal in the project folder.
2. Sign in with the CLI if needed.
3. Link the folder to the correct project or site.
4. Set required environment variables.
5. Run the deploy command for preview or production.
6. Open the returned URL and check logs if the deployment fails.`,
  },

  {
    id: 'sentry-monitor',
    app: 'Sentry',
    title: 'Create a dashboard or monitor in Sentry',
    keywords: ["sentry","monitor","dashboard","logs","metrics","alerts","errors"],
    content: `To monitor in Sentry:
1. Open the project, space, or data source.
2. Connect logs, metrics, traces, or error data if not already connected.
3. Create a dashboard, search, or alert rule.
4. Add filters for service, environment, time range, or severity.
5. Save the view with a clear name.
6. Test alert routing or share the dashboard with the team.`,
  },

  {
    id: 'grafana-monitor',
    app: 'Grafana',
    title: 'Create a dashboard or monitor in Grafana',
    keywords: ["grafana","monitor","dashboard","logs","metrics","alerts","errors"],
    content: `To monitor in Grafana:
1. Open the project, space, or data source.
2. Connect logs, metrics, traces, or error data if not already connected.
3. Create a dashboard, search, or alert rule.
4. Add filters for service, environment, time range, or severity.
5. Save the view with a clear name.
6. Test alert routing or share the dashboard with the team.`,
  },

  {
    id: 'kibana-monitor',
    app: 'Kibana',
    title: 'Create a dashboard or monitor in Kibana',
    keywords: ["kibana","monitor","dashboard","logs","metrics","alerts","errors"],
    content: `To monitor in Kibana:
1. Open the project, space, or data source.
2. Connect logs, metrics, traces, or error data if not already connected.
3. Create a dashboard, search, or alert rule.
4. Add filters for service, environment, time range, or severity.
5. Save the view with a clear name.
6. Test alert routing or share the dashboard with the team.`,
  },

  {
    id: 'redisinsight-database',
    app: 'RedisInsight',
    title: 'Connect to a database in RedisInsight',
    keywords: ["redisinsight","database","connect","server","query","sql","table"],
    content: `To connect to a database in RedisInsight:
1. Open RedisInsight and choose New Connection.
2. Pick the database type or driver.
3. Enter host, port, database name, username, and password.
4. Test the connection before saving.
5. Open the connection and browse schemas or collections.
6. Create a query tab, run a simple query, and save the connection profile.`,
  },

  {
    id: 'cyberduck-transfer',
    app: 'Cyberduck',
    title: 'Transfer files with Cyberduck',
    keywords: ["cyberduck","transfer","ftp","sftp","upload","download","server"],
    content: `To transfer files in Cyberduck:
1. Create a new connection or bookmark.
2. Enter server, protocol, username, password, or key details.
3. Connect and verify the remote folder.
4. Drag files between local and remote panes.
5. Watch the transfer queue for errors.
6. Save the bookmark for future uploads or downloads.`,
  },

  {
    id: 'mountain-duck-transfer',
    app: 'Mountain Duck',
    title: 'Transfer files with Mountain Duck',
    keywords: ["mountain duck","mountain","duck","transfer","ftp","sftp","upload","download","server"],
    content: `To transfer files in Mountain Duck:
1. Create a new connection or bookmark.
2. Enter server, protocol, username, password, or key details.
3. Connect and verify the remote folder.
4. Drag files between local and remote panes.
5. Watch the transfer queue for errors.
6. Save the bookmark for future uploads or downloads.`,
  },

  {
    id: 'rclone-sync',
    app: 'rclone',
    title: 'Sync folders with rclone',
    keywords: ["rclone","sync","folder","backup","peer","cloud","files"],
    content: `To sync folders in rclone:
1. Install and open rclone on each device that needs access.
2. Create or select the folder to sync.
3. Choose the destination device, remote, or cloud target.
4. Set one-way or two-way sync if the app offers it.
5. Let the first sync complete before disconnecting.
6. Check conflicts and exclusions so unwanted files are not copied.`,
  },

  {
    id: 'backblaze-storage',
    app: 'Backblaze',
    title: 'Sync and share files with Backblaze',
    keywords: ["backblaze","storage","cloud","sync","share","folder","files"],
    content: `To use cloud storage in Backblaze:
1. Open Backblaze and sign in.
2. Choose the local folder to sync, or accept the default.
3. Wait for files to download or upload.
4. Right-click a file to copy a share link if supported.
5. Use selective sync or online-only files to save disk space.
6. Check sync status before shutting down or moving files.`,
  },

  {
    id: 'syncthing-sync',
    app: 'Syncthing',
    title: 'Sync folders with Syncthing',
    keywords: ["syncthing","sync","folder","backup","peer","cloud","files"],
    content: `To sync folders in Syncthing:
1. Install and open Syncthing on each device that needs access.
2. Create or select the folder to sync.
3. Choose the destination device, remote, or cloud target.
4. Set one-way or two-way sync if the app offers it.
5. Let the first sync complete before disconnecting.
6. Check conflicts and exclusions so unwanted files are not copied.`,
  },

  {
    id: 'resilio-sync-sync',
    app: 'Resilio Sync',
    title: 'Sync folders with Resilio Sync',
    keywords: ["resilio sync","resilio","sync","folder","backup","peer","cloud","files"],
    content: `To sync folders in Resilio Sync:
1. Install and open Resilio Sync on each device that needs access.
2. Create or select the folder to sync.
3. Choose the destination device, remote, or cloud target.
4. Set one-way or two-way sync if the app offers it.
5. Let the first sync complete before disconnecting.
6. Check conflicts and exclusions so unwanted files are not copied.`,
  },

  {
    id: 'megasync-storage',
    app: 'MEGAsync',
    title: 'Sync and share files with MEGAsync',
    keywords: ["megasync","storage","cloud","sync","share","folder","files"],
    content: `To use cloud storage in MEGAsync:
1. Open MEGAsync and sign in.
2. Choose the local folder to sync, or accept the default.
3. Wait for files to download or upload.
4. Right-click a file to copy a share link if supported.
5. Use selective sync or online-only files to save disk space.
6. Check sync status before shutting down or moving files.`,
  },

  {
    id: 'box-drive-storage',
    app: 'Box Drive',
    title: 'Sync and share files with Box Drive',
    keywords: ["box drive","box","drive","storage","cloud","sync","share","folder","files"],
    content: `To use cloud storage in Box Drive:
1. Open Box Drive and sign in.
2. Choose the local folder to sync, or accept the default.
3. Wait for files to download or upload.
4. Right-click a file to copy a share link if supported.
5. Use selective sync or online-only files to save disk space.
6. Check sync status before shutting down or moving files.`,
  },

  {
    id: 'pcloud-drive-storage',
    app: 'pCloud Drive',
    title: 'Sync and share files with pCloud Drive',
    keywords: ["pcloud drive","pcloud","drive","storage","cloud","sync","share","folder","files"],
    content: `To use cloud storage in pCloud Drive:
1. Open pCloud Drive and sign in.
2. Choose the local folder to sync, or accept the default.
3. Wait for files to download or upload.
4. Right-click a file to copy a share link if supported.
5. Use selective sync or online-only files to save disk space.
6. Check sync status before shutting down or moving files.`,
  },

  {
    id: 'icloud-for-windows-storage',
    app: 'iCloud for Windows',
    title: 'Sync and share files with iCloud for Windows',
    keywords: ["icloud for windows","icloud","for","windows","storage","cloud","sync","share","folder","files"],
    content: `To use cloud storage in iCloud for Windows:
1. Open iCloud for Windows and sign in.
2. Choose the local folder to sync, or accept the default.
3. Wait for files to download or upload.
4. Right-click a file to copy a share link if supported.
5. Use selective sync or online-only files to save disk space.
6. Check sync status before shutting down or moving files.`,
  },

  {
    id: 'nextcloud-desktop-storage',
    app: 'Nextcloud Desktop',
    title: 'Sync and share files with Nextcloud Desktop',
    keywords: ["nextcloud desktop","nextcloud","desktop","storage","cloud","sync","share","folder","files"],
    content: `To use cloud storage in Nextcloud Desktop:
1. Open Nextcloud Desktop and sign in.
2. Choose the local folder to sync, or accept the default.
3. Wait for files to download or upload.
4. Right-click a file to copy a share link if supported.
5. Use selective sync or online-only files to save disk space.
6. Check sync status before shutting down or moving files.`,
  },

  {
    id: 'owncloud-desktop-storage',
    app: 'ownCloud Desktop',
    title: 'Sync and share files with ownCloud Desktop',
    keywords: ["owncloud desktop","owncloud","desktop","storage","cloud","sync","share","folder","files"],
    content: `To use cloud storage in ownCloud Desktop:
1. Open ownCloud Desktop and sign in.
2. Choose the local folder to sync, or accept the default.
3. Wait for files to download or upload.
4. Right-click a file to copy a share link if supported.
5. Use selective sync or online-only files to save disk space.
6. Check sync status before shutting down or moving files.`,
  },

  {
    id: 'cryptomator-security',
    app: 'Cryptomator',
    title: 'Protect files with Cryptomator',
    keywords: ["cryptomator","encrypt","security","vault","password","files","protect"],
    content: `To protect files in Cryptomator:
1. Open Cryptomator and create a new vault or encrypted container.
2. Choose a strong password and store recovery details safely.
3. Select a location with enough free space.
4. Unlock or mount the vault when you need access.
5. Move sensitive files into the protected area.
6. Lock or dismount it when finished.`,
  },

  {
    id: 'veracrypt-security',
    app: 'VeraCrypt',
    title: 'Protect files with VeraCrypt',
    keywords: ["veracrypt","encrypt","security","vault","password","files","protect"],
    content: `To protect files in VeraCrypt:
1. Open VeraCrypt and create a new vault or encrypted container.
2. Choose a strong password and store recovery details safely.
3. Select a location with enough free space.
4. Unlock or mount the vault when you need access.
5. Move sensitive files into the protected area.
6. Lock or dismount it when finished.`,
  },

  {
    id: 'keepassxc-password',
    app: 'KeePassXC',
    title: 'Save a login in KeePassXC',
    keywords: ["keepassxc","password","vault","login","generate","security","autofill"],
    content: `To save a login in KeePassXC:
1. Open KeePassXC and unlock your vault.
2. Click New Item or Add Entry.
3. Enter the site, username, password, and notes.
4. Use the password generator for stronger passwords.
5. Save the item and place it in the right group or folder.
6. Test autofill or copy credentials only from the trusted vault entry.`,
  },

  {
    id: 'nordvpn-vpn',
    app: 'NordVPN',
    title: 'Connect to a VPN with NordVPN',
    keywords: ["nordvpn","vpn","connect","privacy","server","location","network"],
    content: `To connect with NordVPN:
1. Open NordVPN and sign in.
2. Choose a country, city, or recommended server.
3. Click Connect and wait for the status to change.
4. Check that internet access still works.
5. Use settings for kill switch, split tunneling, or protocol if needed.
6. Click Disconnect when you no longer need the VPN.`,
  },

  {
    id: 'expressvpn-vpn',
    app: 'ExpressVPN',
    title: 'Connect to a VPN with ExpressVPN',
    keywords: ["expressvpn","vpn","connect","privacy","server","location","network"],
    content: `To connect with ExpressVPN:
1. Open ExpressVPN and sign in.
2. Choose a country, city, or recommended server.
3. Click Connect and wait for the status to change.
4. Check that internet access still works.
5. Use settings for kill switch, split tunneling, or protocol if needed.
6. Click Disconnect when you no longer need the VPN.`,
  },

  {
    id: 'mullvad-vpn-vpn',
    app: 'Mullvad VPN',
    title: 'Connect to a VPN with Mullvad VPN',
    keywords: ["mullvad vpn","mullvad","vpn","connect","privacy","server","location","network"],
    content: `To connect with Mullvad VPN:
1. Open Mullvad VPN and sign in.
2. Choose a country, city, or recommended server.
3. Click Connect and wait for the status to change.
4. Check that internet access still works.
5. Use settings for kill switch, split tunneling, or protocol if needed.
6. Click Disconnect when you no longer need the VPN.`,
  },

  {
    id: 'proton-vpn-vpn',
    app: 'Proton VPN',
    title: 'Connect to a VPN with Proton VPN',
    keywords: ["proton vpn","proton","vpn","connect","privacy","server","location","network"],
    content: `To connect with Proton VPN:
1. Open Proton VPN and sign in.
2. Choose a country, city, or recommended server.
3. Click Connect and wait for the status to change.
4. Check that internet access still works.
5. Use settings for kill switch, split tunneling, or protocol if needed.
6. Click Disconnect when you no longer need the VPN.`,
  },

  // -- Creative Software Deep RAG Expansion --------------------------------

  {
    id: 'davinci-add-cross-dissolve-visible',
    app: 'DaVinci Resolve',
    section: 'Edit page > Effects Library > Video Transitions > Dissolve',
    source: 'Official Blackmagic Design DaVinci Resolve 20 guides/manuals',
    sourceUrl: 'https://documents.blackmagicdesign.com/UserManuals/DaVinci-Resolve-20-Beginners-Guide.pdf',
    title: 'Add Cross Dissolve from the visible Effects Library in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'cross dissolve', 'dissolve', 'transition', 'effects library', 'video transitions', 'drag transition'],
    content: `Steps:
1. Make sure the Edit page is active.
2. In the Effects Library, open Toolbox > Video Transitions.
3. Look under Dissolve for "Cross Dissolve".
4. Drag Cross Dissolve from the list to the cut between two clips.
5. Release when the transition snaps onto the edit point.
6. Drag the transition edges to change duration.
7. If it will not drop, trim the clip handles so frames exist before and after the cut.`,
  },

  {
    id: 'davinci-dynamic-zoom',
    app: 'DaVinci Resolve',
    section: 'Edit page > Inspector > Dynamic Zoom',
    source: 'Official Blackmagic Design DaVinci Resolve 20 guides/manuals',
    sourceUrl: 'https://documents.blackmagicdesign.com/UserManuals/DaVinci-Resolve-20-Beginners-Guide.pdf',
    title: 'Create a slow zoom with Dynamic Zoom in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'dynamic zoom', 'slow zoom', 'push in', 'zoom out', 'inspector'],
    content: `Steps:
1. Select the clip on the timeline.
2. Open Inspector in the top-right.
3. Expand Dynamic Zoom and switch it on.
4. Open the viewer overlay dropdown and choose Dynamic Zoom.
5. Adjust the green start box and red end box in the viewer.
6. Swap direction from the Inspector if the zoom moves the wrong way.
7. Play the clip to preview the smooth zoom.`,
  },

  {
    id: 'davinci-stabilize',
    app: 'DaVinci Resolve',
    section: 'Edit page > Inspector > Stabilization',
    source: 'Official Blackmagic Design DaVinci Resolve 20 guides/manuals',
    sourceUrl: 'https://documents.blackmagicdesign.com/UserManuals/DaVinci-Resolve-20-Beginners-Guide.pdf',
    title: 'Stabilize shaky footage in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'stabilize', 'stabilization', 'shaky', 'camera shake', 'inspector'],
    content: `Steps:
1. Select the shaky clip in the timeline.
2. Open Inspector.
3. Scroll to Stabilization.
4. Choose Perspective, Similarity, or Translation mode.
5. Click Stabilize and wait for analysis.
6. Lower Cropping Ratio or Smooth if the result feels too zoomed.
7. Play before and after to compare the movement.`,
  },

  {
    id: 'davinci-fairlight-noise',
    app: 'DaVinci Resolve',
    section: 'Fairlight page > Mixer > Track Effects / Restoration',
    source: 'Official Blackmagic Design DaVinci Resolve 20 guides/manuals',
    sourceUrl: 'https://documents.blackmagicdesign.com/UserManuals/DaVinci-Resolve-20-Beginners-Guide.pdf',
    title: 'Reduce voice noise in DaVinci Resolve Fairlight',
    keywords: ['davinci', 'resolve', 'fairlight', 'noise reduction', 'voice', 'dialogue', 'audio cleanup'],
    content: `Steps:
1. Go to the Fairlight page.
2. Select the dialogue clip or track.
3. Open Mixer and click the Effects slot.
4. Add Restoration > Noise Reduction or Voice Isolation if available.
5. Play a noisy section and adjust amount carefully.
6. Avoid over-processing; keep voice natural.
7. Bounce or export after confirming the full clip sounds clean.`,
  },

  {
    id: 'davinci-official-transition-section',
    app: 'DaVinci Resolve',
    section: 'Official manual section: Edit page transitions / Effects Library',
    source: 'Official Blackmagic Design DaVinci Resolve 20 guides/manuals',
    sourceUrl: 'https://documents.blackmagicdesign.com/UserManuals/DaVinci-Resolve-20-Beginners-Guide.pdf',
    title: 'DaVinci Resolve official transition section routing',
    keywords: ['davinci', 'resolve', 'official manual', 'section', 'transition', 'transitions', 'dissolve', 'cross dissolve', 'effects library', 'video transitions', 'wipe'],
    content: `Section route:
1. If the user asks for a transition in DaVinci Resolve, route to Edit page > Effects Library > Toolbox > Video Transitions.
2. If Dissolve is visible, target the Dissolve category or the named transition in that list.
3. For "dissolve", "fade", or "crossfade", target "Cross Dissolve" when visible.
4. For "wipe", target a Wipe transition category or visible Wipe item.
5. The next action is usually dragging the visible transition source item to the timeline edit point.
6. If the transition list is not visible, target Effects Library or Video Transitions first.`,
  },

  {
    id: 'davinci-official-color-section',
    app: 'DaVinci Resolve',
    section: 'Official manual section: Color page grading controls',
    source: 'Official Blackmagic Design DaVinci Resolve 20 guides/manuals',
    sourceUrl: 'https://documents.blackmagicdesign.com/UserManuals/DaVinci-Resolve-20-Beginners-Guide.pdf',
    title: 'DaVinci Resolve official color section routing',
    keywords: ['davinci', 'resolve', 'official manual', 'section', 'color page', 'color grade', 'color wheels', 'curves', 'nodes', 'qualifier', 'power window'],
    content: `Section route:
1. If the user asks to color grade, correct exposure, use LUTs, match shots, isolate color, or track a grade, route to the Color page.
2. For basic color, target Color Wheels or Primaries controls.
3. For precise contrast or tonal changes, target Curves.
4. For isolating a subject or color, target Qualifier or Power Window.
5. For a multi-step grade, target the Nodes area first.
6. Return the first visible Color page control that matches the requested grading task.`,
  },

  {
    id: 'davinci-official-deliver-section',
    app: 'DaVinci Resolve',
    section: 'Official manual section: Deliver page render settings',
    source: 'Official Blackmagic Design DaVinci Resolve 20 guides/manuals',
    sourceUrl: 'https://documents.blackmagicdesign.com/UserManuals/DaVinci-Resolve-20-Beginners-Guide.pdf',
    title: 'DaVinci Resolve official export section routing',
    keywords: ['davinci', 'resolve', 'official manual', 'section', 'export', 'render', 'deliver', 'mp4', 'h264', 'youtube', 'render queue'],
    content: `Section route:
1. If the user asks to export, render, make an MP4, upload to YouTube, or save the final video, route to the Deliver page.
2. Target Render Settings first if the Deliver page is visible.
3. For MP4, target Format and Codec fields such as MP4 and H.264.
4. Then target Browse or Location for save path.
5. Then target Add to Render Queue.
6. Finally target Render All in the render queue.`,
  },

  {
    id: 'blender-official-video-transitions-section',
    app: 'Blender',
    section: 'Official Blender Manual: Video Editing > Transitions',
    source: 'Official Blender Manual',
    sourceUrl: 'https://docs.blender.org/manual/en/latest/video_editing/edit/montage/strips/transitions/index.html',
    title: 'Blender official Video Sequencer transitions section routing',
    keywords: ['blender', 'official manual', 'section', 'transition', 'transitions', 'video sequencer', 'sequencer', 'cross strip', 'gamma cross', 'wipe', 'sound crossfade'],
    content: `Section route:
1. If the user asks for transitions in Blender video editing, route to Video Sequencer > Strips > Transitions.
2. For audio fading between sound strips, target Sound Crossfade.
3. For a normal video dissolve, target Cross Strip.
4. For gamma-correct dissolve, target Gamma Cross Strip.
5. For directional reveal, target Wipe Strip.
6. If the sequencer is not visible, target the Video Editing workspace or the editor type menu first.`,
  },

  {
    id: 'blender-official-geometry-nodes-section',
    app: 'Blender',
    section: 'Official Blender Manual: Modeling > Geometry Nodes',
    source: 'Official Blender Manual',
    sourceUrl: 'https://docs.blender.org/manual/en/4.0/modeling/geometry_nodes/index.html',
    title: 'Blender official Geometry Nodes section routing',
    keywords: ['blender', 'official manual', 'section', 'geometry nodes', 'nodes', 'node tree', 'modifier', 'group input', 'group output', 'instance on points'],
    content: `Section route:
1. If the user asks for procedural modeling, scattering, instances, fields, attributes, or node-based geometry, route to Geometry Nodes.
2. Target the Geometry Nodes workspace if visible.
3. If no node tree exists, target New in the Geometry Nodes editor.
4. For scattering, target Instance on Points or Distribute Points on Faces.
5. For transforms, target Transform Geometry.
6. For reusable setups, target Group Input, Group Output, and the modifier inputs.`,
  },

  {
    id: 'blender-official-modifiers-section',
    app: 'Blender',
    section: 'Official Blender Manual: Modeling > Modifiers',
    source: 'Official Blender Manual',
    sourceUrl: 'https://docs.blender.org/manual/en/latest/modeling/modifiers/index.html',
    title: 'Blender official Modifiers section routing',
    keywords: ['blender', 'official manual', 'section', 'modifier', 'modifiers', 'subdivision', 'bevel', 'boolean', 'mirror', 'solidify', 'array'],
    content: `Section route:
1. If the user asks for non-destructive modeling, smoothing, mirroring, beveling, booleans, thickness, or arrays, route to the Modifiers section.
2. Target Properties Editor > Modifiers tab when visible.
3. For smoothing, target Subdivision Surface.
4. For rounded edges, target Bevel.
5. For cutting or combining shapes, target Boolean.
6. For symmetry, target Mirror.
7. Return Add Modifier first if no modifier list is open.`,
  },

  {
    id: 'blender-official-uv-section',
    app: 'Blender',
    section: 'Official Blender Manual: Modeling / UV Editing > UV Unwrap',
    source: 'Official Blender Manual',
    sourceUrl: 'https://docs.blender.org/manual/en/latest/modeling/geometry_nodes/mesh/uv/uv_unwrap.html',
    title: 'Blender official UV unwrap section routing',
    keywords: ['blender', 'official manual', 'section', 'uv', 'unwrap', 'uv unwrap', 'seams', 'mark seam', 'uv editor', 'pack islands'],
    content: `Section route:
1. If the user asks to unwrap, texture map, fix stretched textures, mark seams, or arrange UV islands, route to UV Editing / UV Unwrap.
2. Target Edit Mode first if the mesh is not being edited.
3. Target edge selection and Mark Seam for seam setup.
4. Target U > Unwrap for manual unwrapping.
5. Target Pack Islands when UV islands need layout.
6. If using nodes, route to UV Unwrap Node and Store Named Attribute on Face Corner domain.`,
  },

  {
    id: 'blender-official-animation-section',
    app: 'Blender',
    section: 'Official Blender Manual: Animation & Rigging',
    source: 'Official Blender Manual',
    sourceUrl: 'https://docs.blender.org/manual/en/latest/animation/index.html',
    title: 'Blender official animation section routing',
    keywords: ['blender', 'official manual', 'section', 'animation', 'keyframe', 'timeline', 'graph editor', 'dope sheet', 'armature', 'rigging'],
    content: `Section route:
1. If the user asks to animate movement, rotation, scale, camera, lights, bones, or timing, route to Animation & Rigging.
2. For object animation, target Timeline and Insert Keyframe.
3. For easing, target Graph Editor.
4. For many keyframes, target Dope Sheet.
5. For character movement, target Armature, Pose Mode, and bone keyframes.
6. Return the first visible animation editor or keyframe control that matches the task.`,
  },

  {
    id: 'premiere-cross-dissolve-visible',
    app: 'Adobe Premiere Pro',
    title: 'Add Cross Dissolve in Adobe Premiere Pro',
    keywords: ['premiere', 'premiere pro', 'cross dissolve', 'transition', 'effects panel', 'video transitions'],
    content: `Steps:
1. Open the Effects panel.
2. Expand Video Transitions > Dissolve.
3. Find Cross Dissolve.
4. Drag Cross Dissolve onto the cut between two clips.
5. Release when it attaches to the edit point.
6. Drag transition edges to adjust duration.
7. Right-click the transition to set it as the default if you use it often.`,
  },

  {
    id: 'premiere-keyframe-motion',
    app: 'Adobe Premiere Pro',
    title: 'Animate position and scale in Premiere Pro',
    keywords: ['premiere', 'premiere pro', 'keyframe', 'motion', 'position', 'scale', 'effect controls'],
    content: `Steps:
1. Select the clip in the timeline.
2. Open Effect Controls.
3. Expand Motion.
4. Move the playhead to the first point and click the stopwatch for Position or Scale.
5. Move later in time and change the value.
6. Premiere creates the second keyframe automatically.
7. Right-click keyframes for Ease In or Ease Out.`,
  },

  {
    id: 'premiere-lumetri-lut',
    app: 'Adobe Premiere Pro',
    title: 'Apply a LUT with Lumetri Color in Premiere Pro',
    keywords: ['premiere', 'premiere pro', 'lut', 'lumetri', 'color grade', 'creative look'],
    content: `Steps:
1. Select the clip or adjustment layer.
2. Open Window > Lumetri Color.
3. In Basic Correction, use Input LUT for camera conversion LUTs.
4. In Creative, use Look for stylistic LUTs.
5. Adjust Intensity to avoid an overdone look.
6. Tweak Exposure, Contrast, and White Balance after applying the LUT.
7. Copy Lumetri to other clips with Paste Attributes.`,
  },

  {
    id: 'premiere-audio-ducking',
    app: 'Adobe Premiere Pro',
    title: 'Auto-duck music under dialogue in Premiere Pro',
    keywords: ['premiere', 'premiere pro', 'audio ducking', 'music', 'dialogue', 'essential sound'],
    content: `Steps:
1. Select dialogue clips and tag them as Dialogue in Essential Sound.
2. Select the music clip and tag it as Music.
3. In Essential Sound, enable Ducking for the music.
4. Choose duck against Dialogue.
5. Adjust Sensitivity, Reduce By, and Fades.
6. Click Generate Keyframes.
7. Play through transitions and fine tune keyframes if needed.`,
  },

  {
    id: 'after-effects-track-matte',
    app: 'Adobe After Effects',
    title: 'Use a track matte in After Effects',
    keywords: ['after effects', 'ae', 'track matte', 'alpha matte', 'luma matte', 'mask reveal'],
    content: `Steps:
1. Put the fill layer below the matte layer.
2. Make sure both layers are in the same composition.
3. Open the Modes column if Track Matte is hidden.
4. On the fill layer, choose Alpha Matte or Luma Matte.
5. Use Alpha for shape transparency, Luma for brightness-based reveal.
6. Animate the matte layer to reveal the fill.
7. Precompose if the matte setup gets complex.`,
  },

  {
    id: 'after-effects-motion-blur',
    app: 'Adobe After Effects',
    title: 'Enable motion blur in After Effects',
    keywords: ['after effects', 'ae', 'motion blur', 'animation', 'shutter', 'smooth movement'],
    content: `Steps:
1. Animate a layer with position, scale, or rotation keyframes.
2. In the timeline, enable the Motion Blur switch for that layer.
3. Enable the master Motion Blur button at the top of the timeline.
4. Preview the animation.
5. For stronger blur, open Composition Settings > Advanced.
6. Adjust Shutter Angle carefully.
7. Render a short test before final export.`,
  },

  {
    id: 'after-effects-green-screen',
    app: 'Adobe After Effects',
    title: 'Remove green screen with Keylight in After Effects',
    keywords: ['after effects', 'ae', 'keylight', 'green screen', 'chroma key', 'remove background'],
    content: `Steps:
1. Select the green screen layer.
2. Apply Effect > Keying > Keylight.
3. Use the Screen Colour eyedropper and click the green background.
4. Switch View to Screen Matte to inspect the key.
5. Adjust Clip Black and Clip White.
6. Return View to Final Result.
7. Add Spill Suppressor if green edges remain.`,
  },

  {
    id: 'final-cut-audio-fade',
    app: 'Final Cut Pro',
    title: 'Fade audio in Final Cut Pro',
    keywords: ['final cut', 'final cut pro', 'audio fade', 'fade in', 'fade out', 'clip audio'],
    content: `Steps:
1. Select the clip in the timeline.
2. Expand audio if needed with Clip > Expand Audio.
3. Hover near the beginning or end of the audio waveform.
4. Drag the small fade handle inward.
5. Adjust the fade curve by right-clicking the fade handle.
6. Play the transition and listen for clicks or harsh cuts.
7. Use crossfades between music clips when blending tracks.`,
  },

  {
    id: 'final-cut-color-wheels',
    app: 'Final Cut Pro',
    title: 'Correct color with Color Wheels in Final Cut Pro',
    keywords: ['final cut', 'final cut pro', 'color wheels', 'color correction', 'exposure', 'saturation'],
    content: `Steps:
1. Select the clip.
2. Open the Inspector and click Color.
3. Add Color Wheels if they are not already visible.
4. Adjust Master, Shadows, Midtones, and Highlights.
5. Use exposure sliders for brightness and color wheels for tint.
6. Toggle the correction on and off to compare.
7. Copy and paste attributes to reuse the grade on similar clips.`,
  },

  {
    id: 'capcut-auto-captions',
    app: 'CapCut',
    title: 'Create auto captions in CapCut',
    keywords: ['capcut', 'auto captions', 'subtitles', 'captions', 'speech to text', 'text'],
    content: `Steps:
1. Import the video and place it on the timeline.
2. Open Text.
3. Choose Auto Captions.
4. Select the language and source audio.
5. Click Generate.
6. Review each caption and fix mistakes.
7. Style the captions with font, size, color, and position before export.`,
  },

  {
    id: 'capcut-speed-ramp',
    app: 'CapCut',
    title: 'Create a speed ramp in CapCut',
    keywords: ['capcut', 'speed ramp', 'speed curve', 'slow motion', 'fast motion', 'velocity'],
    content: `Steps:
1. Select the clip on the timeline.
2. Open Speed.
3. Choose Curve instead of Normal.
4. Pick a preset or choose Custom.
5. Drag curve points up for faster speed and down for slow motion.
6. Add smooth points around action beats.
7. Preview and adjust until the motion feels natural.`,
  },

  {
    id: 'photoshop-generative-fill',
    app: 'Adobe Photoshop',
    title: 'Use Generative Fill in Photoshop',
    keywords: ['photoshop', 'generative fill', 'ai fill', 'remove object', 'extend background', 'selection'],
    content: `Steps:
1. Use a selection tool to select the area to change.
2. Click Generative Fill in the contextual task bar.
3. Type a prompt, or leave it blank to remove or extend content.
4. Click Generate.
5. Review the variations in Properties.
6. Pick the best result.
7. Refine with masks, clone stamp, or another generation if needed.`,
  },

  {
    id: 'photoshop-camera-raw',
    app: 'Adobe Photoshop',
    title: 'Adjust a photo with Camera Raw in Photoshop',
    keywords: ['photoshop', 'camera raw', 'raw filter', 'exposure', 'white balance', 'photo edit'],
    content: `Steps:
1. Open the image in Photoshop.
2. Convert the layer to a Smart Object if you want non-destructive edits.
3. Choose Filter > Camera Raw Filter.
4. Adjust Exposure, Contrast, Highlights, Shadows, Texture, and Clarity.
5. Use Color Mixer for specific colors.
6. Click OK.
7. Reopen the Smart Filter later to revise settings.`,
  },

  {
    id: 'photoshop-layer-mask',
    app: 'Adobe Photoshop',
    title: 'Hide part of a layer with a mask in Photoshop',
    keywords: ['photoshop', 'layer mask', 'mask', 'hide layer', 'reveal', 'brush'],
    content: `Steps:
1. Select the layer.
2. Click the Add Layer Mask button at the bottom of Layers.
3. Select the mask thumbnail.
4. Paint with black to hide parts of the layer.
5. Paint with white to reveal them again.
6. Use a soft brush for blended edges.
7. Alt-click the mask thumbnail to inspect the mask directly.`,
  },

  {
    id: 'illustrator-pathfinder',
    app: 'Adobe Illustrator',
    title: 'Combine shapes with Pathfinder in Illustrator',
    keywords: ['illustrator', 'pathfinder', 'unite', 'minus front', 'shape builder', 'combine shapes'],
    content: `Steps:
1. Select two or more overlapping shapes.
2. Open Window > Pathfinder.
3. Click Unite to merge them into one shape.
4. Click Minus Front to cut the top shape out of the lower shape.
5. Use Intersect to keep only the overlap.
6. Expand the result if Illustrator keeps it live.
7. Use Shape Builder with Shift+M for more manual control.`,
  },

  {
    id: 'illustrator-image-trace',
    app: 'Adobe Illustrator',
    title: 'Convert an image to vector with Image Trace in Illustrator',
    keywords: ['illustrator', 'image trace', 'vectorize', 'trace image', 'logo', 'expand'],
    content: `Steps:
1. Place or open the image.
2. Select the image.
3. Open Window > Image Trace.
4. Choose a preset such as Black and White Logo or High Fidelity Photo.
5. Adjust Threshold, Paths, Corners, and Noise.
6. Click Expand to turn the trace into vector paths.
7. Ungroup and clean up unwanted shapes.`,
  },

  {
    id: 'lightroom-masks',
    app: 'Adobe Lightroom',
    title: 'Use masks in Lightroom',
    keywords: ['lightroom', 'mask', 'select subject', 'sky mask', 'brush', 'linear gradient'],
    content: `Steps:
1. Open a photo in Develop or Edit.
2. Click Masking.
3. Choose Select Subject, Select Sky, Brush, Linear Gradient, or Radial Gradient.
4. Refine the mask with Add or Subtract.
5. Adjust Exposure, Contrast, Color, Clarity, or Texture for that mask.
6. Rename masks if you use several.
7. Toggle masks to compare before and after.`,
  },

  {
    id: 'lightroom-batch-sync',
    app: 'Adobe Lightroom',
    title: 'Sync edits across photos in Lightroom',
    keywords: ['lightroom', 'sync settings', 'batch edit', 'copy settings', 'paste settings', 'photos'],
    content: `Steps:
1. Edit the first photo.
2. Select that edited photo, then select other photos in the filmstrip.
3. Click Sync or Sync Settings.
4. Choose which settings to copy, such as Basic Tone, Color, Crop, or Masks.
5. Click Synchronize.
6. Review each photo because exposure and white balance may need individual tweaks.
7. Export the selected set when finished.`,
  },

  {
    id: 'audacity-compressor',
    app: 'Audacity',
    title: 'Use compressor for voice in Audacity',
    keywords: ['audacity', 'compressor', 'voice', 'podcast', 'level audio', 'loudness'],
    content: `Steps:
1. Select the voice track or press Ctrl+A.
2. Choose Effect > Compressor.
3. Set Threshold so loud speech is reduced.
4. Use Ratio around 2:1 to 4:1 for voice.
5. Enable makeup gain if the result becomes too quiet.
6. Preview before applying.
7. Normalize or loudness-normalize after compression.`,
  },

  {
    id: 'audition-essential-sound',
    app: 'Adobe Audition',
    title: 'Clean dialogue with Essential Sound in Adobe Audition',
    keywords: ['audition', 'adobe audition', 'essential sound', 'dialogue', 'noise', 'podcast'],
    content: `Steps:
1. Open the audio file or multitrack session.
2. Select the dialogue clip.
3. Open Window > Essential Sound.
4. Tag the clip as Dialogue.
5. Enable Repair controls such as Reduce Noise or DeHum.
6. Adjust Clarity and Loudness carefully.
7. Export the cleaned file or send it back to Premiere Pro.`,
  },

  {
    id: 'ableton-warp-audio',
    app: 'Ableton Live',
    title: 'Warp audio to tempo in Ableton Live',
    keywords: ['ableton', 'live', 'warp', 'audio tempo', 'beat match', 'clip view'],
    content: `Steps:
1. Drag an audio clip into Live.
2. Double-click the clip to open Clip View.
3. Enable Warp.
4. Set the first downbeat by right-clicking and choosing Set 1.1.1 Here.
5. Add warp markers on important beats.
6. Drag markers so the audio lines up with the grid.
7. Choose Beats, Complex, or Complex Pro mode depending on the audio.`,
  },

  {
    id: 'ableton-sidechain',
    app: 'Ableton Live',
    title: 'Set up sidechain compression in Ableton Live',
    keywords: ['ableton', 'live', 'sidechain', 'compressor', 'kick', 'ducking', 'bass'],
    content: `Steps:
1. Put Compressor on the track you want to duck.
2. Open the Compressor sidechain section.
3. Enable Sidechain.
4. Choose the trigger track, often the kick drum.
5. Lower Threshold until the sound ducks when the trigger plays.
6. Adjust Attack and Release for groove.
7. Use Makeup or output gain to balance the level.`,
  },

  {
    id: 'fl-studio-piano-roll-chords',
    app: 'FL Studio',
    title: 'Write chords in FL Studio Piano Roll',
    keywords: ['fl studio', 'piano roll', 'chords', 'midi', 'scale', 'notes'],
    content: `Steps:
1. Add an instrument channel.
2. Right-click it and choose Piano Roll.
3. Turn on Helpers > Scale Highlighting if needed.
4. Draw notes with the pencil tool.
5. Stack notes vertically to form chords.
6. Use Ctrl+Q to quantize timing.
7. Adjust note length and velocity at the bottom of the Piano Roll.`,
  },

  {
    id: 'fl-studio-mixer-effects',
    app: 'FL Studio',
    title: 'Route instruments to the Mixer in FL Studio',
    keywords: ['fl studio', 'mixer', 'route', 'insert', 'effects', 'eq', 'reverb'],
    content: `Steps:
1. Select the channel in the Channel Rack.
2. Press Ctrl+L to route it to a free Mixer insert.
3. Open the Mixer with F9.
4. Rename and color the insert if useful.
5. Add effects from the slots, such as EQ, compressor, delay, or reverb.
6. Adjust the insert fader for level.
7. Use sends for shared reverb or delay effects.`,
  },

  {
    id: 'gimp-heal-clone',
    app: 'GIMP',
    title: 'Remove small objects with Heal and Clone in GIMP',
    keywords: ['gimp', 'heal', 'clone', 'remove object', 'retouch', 'photo cleanup'],
    content: `Steps:
1. Open the image.
2. Duplicate the layer for non-destructive editing.
3. Select Heal Tool for texture blending or Clone Tool for exact copying.
4. Ctrl-click a clean source area.
5. Paint over the object to remove.
6. Use a soft brush and small strokes.
7. Zoom out often to check if the repair is believable.`,
  },

  {
    id: 'inkscape-path-boolean',
    app: 'Inkscape',
    title: 'Combine and cut paths in Inkscape',
    keywords: ['inkscape', 'path', 'boolean', 'union', 'difference', 'intersection', 'combine'],
    content: `Steps:
1. Draw two overlapping shapes.
2. Select both shapes.
3. Open the Path menu.
4. Choose Union to merge them.
5. Choose Difference to subtract the top object from the lower one.
6. Choose Intersection to keep only overlap.
7. Convert text or shapes to paths first if a command is unavailable.`,
  },

  {
    id: 'krita-animation',
    app: 'Krita',
    title: 'Create a frame animation in Krita',
    keywords: ['krita', 'animation', 'frames', 'timeline', 'onion skin', 'drawing'],
    content: `Steps:
1. Open a new document.
2. Enable the Animation workspace.
3. Open Timeline and Onion Skins panels.
4. Create a new frame on the timeline.
5. Draw the first pose, then add later frames for motion.
6. Use onion skinning to see nearby drawings.
7. Export from File > Render Animation when finished.`,
  },

  {
    id: 'clip-studio-panels',
    app: 'Clip Studio Paint',
    title: 'Create comic panels in Clip Studio Paint',
    keywords: ['clip studio paint', 'comic panels', 'panel border', 'manga', 'frame border'],
    content: `Steps:
1. Create a comic or illustration canvas.
2. Select the Frame Border tool.
3. Draw a frame around the page or panel area.
4. Use Divide Frame Folder to split panels evenly.
5. Draw inside each frame folder to keep art clipped.
6. Adjust panel gutters with the Object tool.
7. Add speech bubbles and text on separate layers.`,
  },

  {
    id: 'aseprite-sprite-sheet',
    app: 'Aseprite',
    title: 'Export a sprite sheet from Aseprite',
    keywords: ['aseprite', 'sprite sheet', 'animation', 'pixel art', 'export', 'frames'],
    content: `Steps:
1. Create or open an animated sprite.
2. Check frame order and tags in the timeline.
3. Go to File > Export Sprite Sheet.
4. Choose rows, columns, or packed layout.
5. Enable JSON data if your game engine needs frame metadata.
6. Set scale and output path.
7. Click Export and test the sheet in your engine.`,
  },

  {
    id: 'affinity-photo-frequency-separation',
    app: 'Affinity Photo',
    title: 'Use frequency separation in Affinity Photo',
    keywords: ['affinity photo', 'frequency separation', 'retouch', 'skin', 'texture', 'photo edit'],
    content: `Steps:
1. Open the portrait photo.
2. Duplicate the background layer.
3. Choose Filters > Frequency Separation.
4. Adjust radius until texture separates from color.
5. Retouch color on the low frequency layer.
6. Retouch pores and texture on the high frequency layer.
7. Keep edits subtle and toggle layers to compare.`,
  },

  {
    id: 'affinity-designer-symbols',
    app: 'Affinity Designer',
    title: 'Use symbols in Affinity Designer',
    keywords: ['affinity designer', 'symbols', 'components', 'repeat', 'logo', 'ui design'],
    content: `Steps:
1. Create the object or group you want to reuse.
2. Open the Symbols panel.
3. Click Create to make it a symbol.
4. Duplicate the symbol around the document.
5. Edit one instance and all synced instances update.
6. Detach a symbol if one copy needs to differ.
7. Use symbols for UI components, icons, and repeated brand elements.`,
  },

  {
    id: 'indesign-master-pages',
    app: 'Adobe InDesign',
    title: 'Use parent pages in Adobe InDesign',
    keywords: ['indesign', 'parent pages', 'master pages', 'page numbers', 'layout', 'publishing'],
    content: `Steps:
1. Open the Pages panel.
2. Double-click a parent page.
3. Add repeating elements like page numbers, headers, footers, or guides.
4. Drag the parent page onto document pages to apply it.
5. Override a parent item with Ctrl+Shift-click when needed.
6. Use multiple parent pages for different section layouts.
7. Export a PDF to check page elements.`,
  },

  {
    id: 'audition-multitrack-mix',
    app: 'Adobe Audition',
    title: 'Mix a multitrack session in Adobe Audition',
    keywords: ['audition', 'multitrack', 'mix', 'music', 'voice', 'bus', 'export'],
    content: `Steps:
1. Create a new Multitrack Session.
2. Drag voice, music, and sound clips onto separate tracks.
3. Adjust clip gain and track faders.
4. Add EQ, compression, or noise cleanup per track.
5. Use buses for shared reverb or processing.
6. Watch meters to avoid clipping.
7. Export with File > Export > Multitrack Mixdown.`,
  },

  {
    id: 'cinema4d-mo-graph',
    app: 'Cinema 4D',
    title: 'Create a MoGraph cloner setup in Cinema 4D',
    keywords: ['cinema 4d', 'mograph', 'cloner', 'effector', 'motion graphics', 'instances'],
    content: `Steps:
1. Create the object to clone.
2. Add MoGraph > Cloner.
3. Drag the object under the Cloner in the Object Manager.
4. Choose Linear, Grid, Radial, or Object mode.
5. Add an Effector such as Plain, Random, or Step.
6. Adjust count, spacing, and effector strength.
7. Animate effector parameters for motion graphics.`,
  },

  {
    id: 'zbrush-dynamesh',
    app: 'ZBrush',
    title: 'Use DynaMesh in ZBrush',
    keywords: ['zbrush', 'dynamesh', 'sculpt', 'remesh', 'clay', 'modeling'],
    content: `Steps:
1. Load or create a sculptable mesh.
2. Open Tool > Geometry > DynaMesh.
3. Set Resolution based on how much detail you need.
4. Click DynaMesh to remesh.
5. Sculpt freely with Clay, Move, Dam Standard, and Smooth.
6. Ctrl-drag on empty canvas to re-DynaMesh after major shape changes.
7. Increase resolution only when you need finer detail.`,
  },

  {
    id: 'fusion360-parametric-sketch',
    app: 'Fusion 360',
    title: 'Create a parametric sketch in Fusion 360',
    keywords: ['fusion 360', 'parametric sketch', 'constraints', 'dimensions', 'extrude', 'cad'],
    content: `Steps:
1. Create a new design.
2. Click Create Sketch and choose a plane.
3. Draw lines, rectangles, circles, or arcs.
4. Add dimensions with the Dimension tool.
5. Add constraints like horizontal, vertical, tangent, or coincident.
6. Finish Sketch.
7. Use Extrude to turn the sketch into a solid feature.`,
  },

  {
    id: 'canva-brand-kit',
    app: 'Canva',
    title: 'Use Brand Kit in Canva',
    keywords: ['canva', 'brand kit', 'brand colors', 'fonts', 'logo', 'templates'],
    content: `Steps:
1. Open Canva and go to Brand.
2. Add brand logos.
3. Add brand colors with exact hex values.
4. Choose heading, subheading, and body fonts.
5. Apply Brand Kit items while editing designs.
6. Use brand templates to keep layouts consistent.
7. Download or share the finished design.`,
  },

  {
    id: 'camtasia-callouts',
    app: 'Camtasia',
    title: 'Add callouts to a screen recording in Camtasia',
    keywords: ['camtasia', 'callout', 'screen recording', 'annotation', 'arrow', 'highlight'],
    content: `Steps:
1. Import or record your screen video.
2. Drag the clip to the timeline.
3. Open Annotations.
4. Drag an arrow, shape, blur, or highlight callout onto the canvas.
5. Adjust position, color, size, and duration.
6. Animate callouts with behaviors if needed.
7. Export the finished tutorial video.`,
  },

  {
    id: 'descript-overdub-edit',
    app: 'Descript',
    title: 'Edit video or podcast text in Descript',
    keywords: ['descript', 'transcript edit', 'podcast', 'video edit', 'remove filler words'],
    content: `Steps:
1. Import the audio or video file.
2. Wait for transcription to finish.
3. Edit the transcript text to cut words from the media.
4. Use filler word removal for ums and repeated words.
5. Add scenes, captions, or screen recording if needed.
6. Listen through cuts for natural pacing.
7. Export audio, video, or a share link.`,
  },

  {
    id: 'sketchup-push-pull',
    app: 'SketchUp',
    title: 'Model with Push/Pull in SketchUp',
    keywords: ['sketchup', 'push pull', 'extrude', 'face', '3d model', 'architecture'],
    content: `Steps:
1. Draw a rectangle, circle, or custom face.
2. Select the Push/Pull tool.
3. Click the face.
4. Drag upward or inward to create volume or cut into a shape.
5. Type an exact distance and press Enter for precision.
6. Use Orbit to inspect the form.
7. Group finished parts so they do not stick to other geometry.`,
  },

  {
    id: 'revit-place-walls',
    app: 'Revit',
    title: 'Place walls in Revit',
    keywords: ['revit', 'walls', 'architecture', 'floor plan', 'levels', 'properties'],
    content: `Steps:
1. Open a floor plan view.
2. Click Architecture > Wall.
3. Choose wall type in Properties.
4. Set height constraint or level.
5. Draw wall segments in the plan view.
6. Use temporary dimensions to position walls accurately.
7. Switch to 3D view to inspect the result.`,
  },

  {
    id: 'prusaslicer-supports',
    app: 'PrusaSlicer',
    title: 'Add supports in PrusaSlicer',
    keywords: ['prusaslicer', 'supports', '3d print', 'slice', 'overhang', 'gcode'],
    content: `Steps:
1. Import the model.
2. Select the printer and filament profile.
3. In Print Settings, enable supports.
4. Choose support style and overhang threshold.
5. Paint support blockers or enforcers if needed.
6. Slice and inspect the preview layers.
7. Export G-code when supports look correct.`,
  },

  {
    id: 'miro-workshop-board',
    app: 'Miro',
    title: 'Build a workshop board in Miro',
    keywords: ['miro', 'workshop', 'board', 'sticky notes', 'frames', 'facilitation'],
    content: `Steps:
1. Create a new Miro board.
2. Add frames for agenda sections.
3. Place sticky notes, shapes, and connectors.
4. Add instructions inside each frame.
5. Use timer, voting, or reactions during the session.
6. Share the board with edit permissions.
7. Export frames as PDF or images after the workshop.`,
  },

  // ── Codex (AI coding / automation agent) ──────────────────────────────────

  {
    id: 'codex-new-task',
    app: 'Codex',
    title: 'Start a new task or automation in Codex',
    keywords: ['codex', 'new task', 'new automation', 'automation', 'task', 'new', 'create task', 'start', 'agent', 'run'],
    content: `To start a new task or automation in Codex:
1. Look for a "New Task", "+ New", or "New Automation" button — usually in the top-left or top-right of the interface.
2. Click it to open the task creation panel or dialog.
3. Type your task description or goal into the prompt field.
4. Select any relevant context, files, or settings if prompted.
5. Click "Run", "Start", or "Submit" to execute the task.
Tip: If you see a text input at the top of the page, you can type your request there directly.`,
  },

  {
    id: 'codex-settings',
    app: 'Codex',
    title: 'Open settings or configure Codex',
    keywords: ['codex', 'settings', 'preferences', 'configure', 'api key', 'model', 'configuration'],
    content: `To configure Codex:
1. Look for a gear icon (⚙), Settings menu item, or your profile avatar in the top-right corner.
2. Click it to open the Settings panel.
3. Set your API key, preferred model, or other preferences.
4. Save or apply the changes.`,
  },

  // ── Wispr Flow ────────────────────────────────────────────────────────────

  {
    id: 'wispr-dictate',
    app: 'Wispr Flow',
    title: 'Dictate text with Wispr Flow',
    keywords: ['wispr', 'wispr flow', 'dictate', 'voice', 'speech', 'transcribe', 'speak', 'microphone', 'voice type'],
    content: `To dictate text with Wispr Flow:
1. Place your cursor in any text field (email, document, browser, etc.).
2. Press the Wispr Flow hotkey (usually fn+fn or a custom shortcut you set) to start listening.
3. Speak naturally — Wispr Flow transcribes in real time.
4. Press the hotkey again (or pause) to stop dictation.
5. The transcribed text is automatically inserted at the cursor position.
Tip: Go to Wispr Flow settings (tray icon) to change the hotkey, language, or connected app integrations.`,
  },

  {
    id: 'wispr-settings',
    app: 'Wispr Flow',
    title: 'Open Wispr Flow settings or change hotkey',
    keywords: ['wispr', 'wispr flow', 'settings', 'hotkey', 'shortcut', 'language', 'microphone', 'configure'],
    content: `To configure Wispr Flow:
1. Find the Wispr Flow icon in the system tray (bottom-right of taskbar).
2. Right-click or left-click the icon to open the menu.
3. Select "Settings" or "Preferences".
4. Change the activation hotkey, language, microphone source, or other options.
5. Save changes and test with the new hotkey.`,
  },

  {
    id: 'wispr-close',
    app: 'Wispr Flow',
    title: 'Close or quit Wispr Flow',
    keywords: ['wispr', 'wispr flow', 'close', 'quit', 'exit', 'stop', 'disable'],
    content: `To close Wispr Flow:
1. Find the Wispr Flow icon in the Windows system tray (bottom-right corner, near the clock).
2. Right-click the icon to open the context menu.
3. Select "Quit", "Exit", or "Close Wispr Flow".
Tip: Wispr Flow runs in the background by default. To prevent it from auto-starting, open Settings and disable "Launch at startup".`,
  },

  // ── ComfyUI ───────────────────────────────────────────────────────────────

  {
    id: 'comfyui-generate-image',
    app: 'ComfyUI',
    title: 'Generate an image in ComfyUI',
    keywords: ['comfyui', 'comfy', 'generate', 'image', 'workflow', 'prompt', 'run', 'queue', 'diffusion', 'stable diffusion'],
    content: `To generate an image in ComfyUI:
1. Open ComfyUI in your browser (usually at http://127.0.0.1:8188).
2. Load or build a workflow — the default workflow includes a KSampler and CLIP text encoder.
3. Double-click the positive prompt node and type your image description.
4. (Optional) Double-click the negative prompt node to describe what to avoid.
5. Click "Queue Prompt" (bottom-right button) to start generation.
6. The generated image appears in the output node on the canvas.
7. Right-click the output image and choose "Save Image" to save it.`,
  },

  {
    id: 'comfyui-load-workflow',
    app: 'ComfyUI',
    title: 'Load or save a workflow in ComfyUI',
    keywords: ['comfyui', 'comfy', 'workflow', 'load', 'save', 'import', 'json', 'preset'],
    content: `To manage workflows in ComfyUI:
1. To load a workflow: drag a .json workflow file onto the canvas, or click "Load" in the top menu.
2. To save: click "Save" in the top menu — saves as a .json file you can share.
3. To load a workflow embedded in a generated image: drag the PNG onto the canvas.
4. Click "Clear" to reset the canvas and start fresh.
5. Right-click the canvas for node options and to add new nodes.`,
  },

  {
    id: 'comfyui-install-model',
    app: 'ComfyUI',
    title: 'Install or add a model to ComfyUI',
    keywords: ['comfyui', 'comfy', 'model', 'checkpoint', 'install', 'download', 'lora', 'vae', 'safetensors'],
    content: `To add a model to ComfyUI:
1. Download the model file (.safetensors or .ckpt) from Civitai, HuggingFace, or another source.
2. Place checkpoint models in: ComfyUI/models/checkpoints/
3. Place LoRA files in: ComfyUI/models/loras/
4. Place VAE files in: ComfyUI/models/vae/
5. Restart ComfyUI (or click "Refresh" in the top menu) for it to detect the new model.
6. In your workflow, click the checkpoint loader node and select the new model from the dropdown.`,
  },

  // ── Power Automate ────────────────────────────────────────────────────────

  {
    id: 'powerautomate-new-flow',
    app: 'Power Automate',
    title: 'Create a new automation flow in Power Automate',
    keywords: ['power automate', 'automate', 'new flow', 'flow', 'automation', 'workflow', 'trigger', 'action', 'create flow'],
    content: `To create a new automation in Power Automate:
1. Open Power Automate (desktop app or web at make.powerautomate.com).
2. Click "+ New flow" in the left sidebar or the main page.
3. Choose the flow type: Automated (triggered by an event), Instant (run manually), or Scheduled.
4. Name your flow and select or configure the trigger.
5. Click "+ New step" to add actions (e.g. Send email, Create file, Post to Teams).
6. Configure each action by filling in the required fields.
7. Click "Save" (top right) and then "Test" to verify the flow works.`,
  },

  {
    id: 'powerautomate-desktop-flow',
    app: 'Power Automate',
    title: 'Record a desktop automation in Power Automate Desktop',
    keywords: ['power automate', 'desktop flow', 'record', 'recorder', 'automate desktop', 'rpa', 'robot', 'click recorder'],
    content: `To record a desktop automation in Power Automate Desktop:
1. Open Power Automate Desktop from the Start menu.
2. Click "+ New flow" and give it a name.
3. In the flow designer, click "Recorder" in the toolbar.
4. Click "Record" and perform the actions you want to automate (clicks, typing, etc.).
5. Click "Done" when finished — the recorded steps appear in the designer.
6. Edit any steps by double-clicking them.
7. Click the Play button (▶) to test the recording.
8. Save the flow.`,
  },

  // ── OpenToonz ─────────────────────────────────────────────────────────────

  {
    id: 'opentoonz-new-scene',
    app: 'OpenToonz',
    title: 'Create a new scene or animation in OpenToonz',
    keywords: ['opentoonz', 'toonz', 'new scene', 'scene', 'animation', 'create', 'new project', 'frame'],
    content: `To start a new animation in OpenToonz:
1. Go to File > New Scene (Ctrl+N) to create a new scene.
2. Configure scene settings (frame rate, resolution) in Scene Settings.
3. In the Timeline at the bottom, add a new column by right-clicking and choosing "New Toonz Raster Level" (for drawing) or "New Vector Level".
4. Draw frames in the Drawing area using the brush tool.
5. Use the Xsheet to organize frames and layers.
6. Press Play (spacebar) to preview your animation.
7. Go to File > Export Level or Render > Render Scene to export.`,
  },

  {
    id: 'opentoonz-draw',
    app: 'OpenToonz',
    title: 'Draw on a frame in OpenToonz',
    keywords: ['opentoonz', 'toonz', 'draw', 'brush', 'paint', 'ink', 'line', 'color', 'fill'],
    content: `To draw in OpenToonz:
1. Select a frame column in the Xsheet and double-click a cell to enter drawing mode.
2. Choose the Brush tool (B) from the toolbar on the left.
3. Adjust brush size and settings in the Tool Options bar at the top.
4. Draw your lines in the canvas area.
5. To fill areas with color: use the Fill tool (F) and click inside a closed shape.
6. Use the Palette panel to manage colors.
7. Press Enter or click another cell to finish drawing on that frame.`,
  },

  // ── Cascadeur ─────────────────────────────────────────────────────────────

  {
    id: 'cascadeur-new-project',
    app: 'Cascadeur',
    title: 'Create a new project or animation in Cascadeur',
    keywords: ['cascadeur', 'new project', 'animation', 'new scene', 'create', 'character', 'rig', 'keyframe'],
    content: `To start a new animation in Cascadeur:
1. Open Cascadeur and go to File > New Scene (Ctrl+N).
2. Import your character rig: File > Import > FBX or select from the bundled characters.
3. In the Timeline at the bottom, set your frame range.
4. Select the character's control points in the viewport.
5. Move to a frame and press K to set a keyframe.
6. Use AutoPhysics (Physics menu) to add realistic secondary motion.
7. Press Space to play back the animation.
8. Export via File > Export > FBX or other formats.`,
  },

  {
    id: 'cascadeur-auto-physics',
    app: 'Cascadeur',
    title: 'Apply AutoPhysics to an animation in Cascadeur',
    keywords: ['cascadeur', 'auto physics', 'autophysics', 'physics', 'simulation', 'dynamics', 'secondary motion'],
    content: `To apply AutoPhysics in Cascadeur:
1. Make sure your character has keyframes set on the main joints.
2. Select the character or the bones you want physics applied to.
3. Go to the Physics menu > AutoPhysics > Calculate.
4. Adjust the AutoPhysics settings (gravity, mass, damping) in the panel.
5. Click Calculate or Apply to run the simulation.
6. Review the result in the timeline — secondary motion (hair, cloth, etc.) is added automatically.
7. Tweak individual frames manually if needed.`,
  },

  // ── LTX Desktop (LTX Video / AI video generation) ─────────────────────────

  {
    id: 'ltx-generate-video',
    app: 'LTX Desktop',
    title: 'Generate a video in LTX Desktop',
    keywords: ['ltx', 'ltx desktop', 'ltx video', 'generate video', 'video generation', 'ai video', 'prompt', 'text to video', 'image to video'],
    content: `To generate a video in LTX Desktop:
1. Open LTX Desktop.
2. Choose "Text to Video" or "Image to Video" from the main menu.
3. Type a description of your video in the prompt field.
4. (For Image to Video) Upload or drag an image to use as the first frame.
5. Set parameters: duration, resolution, motion strength.
6. Click "Generate" to start the AI video generation.
7. Wait for the generation to complete — progress is shown on screen.
8. Preview the result and click "Save" or "Export" to download it.`,
  },

  {
    id: 'ltx-settings',
    app: 'LTX Desktop',
    title: 'Configure LTX Desktop settings',
    keywords: ['ltx', 'ltx desktop', 'settings', 'model', 'gpu', 'configure', 'api', 'quality'],
    content: `To configure LTX Desktop:
1. Click the Settings (⚙) or gear icon, usually in the top-right or sidebar.
2. Select your GPU/device for inference (CPU or GPU).
3. Adjust quality settings: steps, CFG scale, resolution.
4. Set your output folder for saved videos.
5. Apply changes and restart the generation process.`,
  },

  // ── Logitech G HUB ────────────────────────────────────────────────────────

  {
    id: 'ghub-profile',
    app: 'Logitech G HUB',
    title: 'Create or switch a profile in Logitech G HUB',
    keywords: ['ghub', 'g hub', 'logitech', 'profile', 'create profile', 'switch profile', 'game profile', 'custom profile'],
    content: `To manage profiles in Logitech G HUB:
1. Open G HUB from the system tray or Start menu.
2. Click your device (mouse, keyboard, headset) in the main screen.
3. At the top, click the profile name to see all profiles.
4. Click "+ Create Profile" or the "+" icon to make a new profile.
5. Link it to a game or app by searching in the application list.
6. Customize DPI, lighting, buttons, or macros for this profile.
7. Profiles auto-switch when the linked app is in focus.`,
  },

  {
    id: 'ghub-lighting',
    app: 'Logitech G HUB',
    title: 'Change RGB lighting in Logitech G HUB',
    keywords: ['ghub', 'g hub', 'logitech', 'rgb', 'lighting', 'color', 'led', 'animation', 'effect'],
    content: `To change lighting in Logitech G HUB:
1. Open G HUB and select your device.
2. Click "Lightsync" or the lighting icon on the device page.
3. Choose an effect (Static, Breathing, Color Cycle, Wave, etc.).
4. Click on the effect to customise colours.
5. For per-key lighting (keyboards): click individual keys or drag to select zones.
6. Click "Save" to apply.
7. To sync with games: enable Lightsync in settings and make sure the game supports it.`,
  },

  // ── NVIDIA App ────────────────────────────────────────────────────────────

  {
    id: 'nvidia-driver-update',
    app: 'NVIDIA App',
    title: 'Update GPU drivers in NVIDIA App',
    keywords: ['nvidia', 'nvidia app', 'driver', 'update driver', 'gpu driver', 'graphics driver', 'game ready driver', 'studio driver'],
    content: `To update GPU drivers via NVIDIA App:
1. Open NVIDIA App from the Start menu or system tray.
2. Click "Drivers" in the left sidebar.
3. If an update is available, you'll see "Game Ready Driver" or "Studio Driver" listed.
4. Click "Download" then "Install".
5. Choose "Express Installation" for the fastest option.
6. Wait for the install to complete — your screen may flicker briefly.
7. Restart your PC if prompted.`,
  },

  {
    id: 'nvidia-overlay',
    app: 'NVIDIA App',
    title: 'Enable in-game overlay in NVIDIA App',
    keywords: ['nvidia', 'nvidia app', 'overlay', 'fps', 'performance', 'shadowplay', 'record', 'capture', 'screenshot', 'alt+z'],
    content: `To use NVIDIA in-game overlay:
1. Open NVIDIA App and go to Settings.
2. Enable "In-Game Overlay" if it is not already on.
3. In a game, press Alt+Z to open the overlay panel.
4. Use the overlay to: record gameplay, take screenshots, stream, or view performance stats.
5. Press Alt+F9 to start/stop recording, Alt+F10 to save a highlight.
6. To show FPS counter: go to Performance tab in the overlay.`,
  },

  // ── Rainmeter ─────────────────────────────────────────────────────────────

  {
    id: 'rainmeter-new-skin',
    app: 'Rainmeter',
    title: 'Add or change a skin in Rainmeter',
    keywords: ['rainmeter', 'skin', 'new skin', 'install skin', 'add skin', 'widget', 'desktop widget', 'theme'],
    content: `To manage Rainmeter skins:
1. Right-click the Rainmeter icon in the system tray > "Manage Rainmeter".
2. In the Manage window, browse your installed skins in the left panel.
3. To load a skin: expand a skin folder and click "Load" next to the .ini file.
4. To install a new skin: download a .rmskin file and double-click it to install automatically.
5. To move a skin on your desktop: hold Ctrl and drag it where you want.
6. To edit: right-click a skin > "Edit skin" to open the .ini file.`,
  },

  // ── Medal ──────────────────────────────────────────────────────────────────

  {
    id: 'medal-clip',
    app: 'Medal',
    title: 'Capture or clip gameplay in Medal',
    keywords: ['medal', 'clip', 'capture', 'record', 'highlight', 'save clip', 'gameplay', 'screenshot', 'hotkey'],
    content: `To capture gameplay clips in Medal:
1. Medal runs in the background while you play.
2. Press the Medal hotkey (default: F8 or customisable in Settings) to save the last few seconds as a clip.
3. Alternatively, enable "Automatic Highlights" to let Medal clip important moments automatically.
4. To review clips: press Alt+M to open the Medal overlay while in-game, or open the Medal desktop app.
5. Edit clips in the Medal app: trim, add text, reactions, and share.
6. Upload to medal.tv to share with friends.`,
  },

  // ── DroidCam ──────────────────────────────────────────────────────────────

  {
    id: 'droidcam-connect',
    app: 'DroidCam Client',
    title: 'Connect phone as webcam with DroidCam',
    keywords: ['droidcam', 'webcam', 'phone camera', 'connect', 'ip', 'wifi', 'usb', 'virtual camera'],
    content: `To use your phone as a webcam with DroidCam:
1. Install DroidCam on your phone (Android or iOS).
2. Open DroidCam on your phone — it shows an IP address.
3. Open DroidCam Client on your PC.
4. Enter the IP address shown on your phone (WiFi mode) or select USB mode.
5. Click "Connect".
6. In your video app (Zoom, OBS, etc.), select "DroidCam Source" as the camera.
7. Adjust quality settings in DroidCam Client if needed.`,
  },

]

// ---------------------------------------------------------------------------
// TF-IDF inspired search


// ---------------------------------------------------------------------------
// TF-IDF inspired search
// ---------------------------------------------------------------------------

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length >= 2)
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'of', 'and', 'or', 'is',
  'are', 'it', 'my', 'me', 'i', 'do', 'how', 'can', 'get', 'be', 'this',
  'that', 'with', 'from', 'what', 'where', 'when', 'use', 'way', 'go',
  'please', 'want', 'need', 'would', 'could', 'should', 'help', 'make', 'some',
  'new', 'click', 'press', 'button', 'using', 'into', 'your', 'you', 'app',
])

/**
 * Conservative stemmer: collapses common inflections so "exporting",
 * "exported" and "exports" all reduce to "export". Both the query and the
 * knowledge base are stemmed the same way, so minor imperfections are harmless.
 */
function stem(token: string): string {
  let s = token
  if (s.length >= 4 && s.endsWith('s') && !s.endsWith('ss')) s = s.slice(0, -1)
  if (s.length >= 6 && s.endsWith('ing')) s = s.slice(0, -3)
  else if (s.length >= 6 && s.endsWith('ed')) s = s.slice(0, -2)
  return s
}

function meaningfulTokens(text: string): string[] {
  return tokenize(text).filter(t => !STOP_WORDS.has(t)).map(stem)
}

function bigrams(tokens: string[]): string[] {
  const out: string[] = []
  for (let i = 0; i < tokens.length - 1; i++) out.push(`${tokens[i]} ${tokens[i + 1]}`)
  return out
}

/**
 * Bounded Damerau-Levenshtein (optimal string alignment) distance. Returns the
 * true distance, or `max + 1` as soon as it's certain the distance exceeds `max`
 * (cheap early exit). Counts an adjacent transposition as a single edit, so the
 * common typos — "transnition" → "transition" (insertion), "exprot" → "export"
 * (swap) — all cost 1 and stay reachable.
 */
function editDistanceWithin(a: string, b: string, max: number): number {
  const la = a.length
  const lb = b.length
  if (Math.abs(la - lb) > max) return max + 1
  if (a === b) return 0
  // Three rolling rows: row i-2 is needed to score an adjacent transposition.
  let row2 = new Array<number>(lb + 1)   // distance row i-2
  let prev = new Array<number>(lb + 1)   // distance row i-1
  let curr = new Array<number>(lb + 1)   // distance row i
  for (let j = 0; j <= lb; j++) prev[j] = j
  for (let i = 1; i <= la; i++) {
    curr[0] = i
    let rowMin = curr[0]
    const ca = a.charCodeAt(i - 1)
    const caPrev = i >= 2 ? a.charCodeAt(i - 2) : -1
    for (let j = 1; j <= lb; j++) {
      const cb = b.charCodeAt(j - 1)
      const cost = ca === cb ? 0 : 1
      let v = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
      // Adjacent transposition: a[i-1]a[i-2] matches b[j-2]b[j-1].
      if (i >= 2 && j >= 2 && ca === b.charCodeAt(j - 2) && caPrev === cb) {
        v = Math.min(v, row2[j - 2] + 1)
      }
      curr[j] = v
      if (v < rowMin) rowMin = v
    }
    if (rowMin > max) return max + 1
    const tmp = row2; row2 = prev; prev = curr; curr = tmp
  }
  return prev[lb]
}

/** Typo tolerance budget for a token: longer words may differ by more. */
function fuzzyBudget(len: number): number {
  if (len >= 8) return 2
  if (len >= 4) return 1
  return 0
}

/**
 * Find the best fuzzy match for a query token among a list of corpus tokens.
 * Returns the matched corpus token (so the caller can use its IDF weight) or
 * null. Only words of length ≥ 4 are eligible — short tokens are too easy to
 * collide by accident.
 */
function bestFuzzyMatch(qt: string, candidates: Set<string>): string | null {
  const budget = fuzzyBudget(qt.length)
  if (budget === 0) return null
  let best: string | null = null
  let bestDist = budget + 1
  for (const cand of candidates) {
    if (cand.length < 4) continue
    if (Math.abs(cand.length - qt.length) > budget) continue
    const d = editDistanceWithin(qt, cand, Math.min(budget, bestDist - 1))
    if (d < bestDist) { bestDist = d; best = cand; if (d === 1) break }
  }
  return bestDist <= budget ? best : null
}

// ── Synonym expansion ─────────────────────────────────────────────────────────
// Groups of words that mean the same thing in a UI context. A query token that
// belongs to a group is expanded to the whole group so "save my video" can match
// an "export / render" guide. Stored stemmed for consistent lookup.

const SYNONYM_GROUPS: string[][] = [
  ['export', 'render', 'deliver', 'output', 'save', 'publish', 'produce'],
  ['transition', 'crossfade', 'dissolve', 'fade', 'wipe'],
  ['text', 'title', 'caption', 'subtitle', 'label', 'heading'],
  ['delete', 'remove', 'erase', 'clear', 'discard'],
  ['slow', 'slower', 'slowmo', 'retime', 'slowmotion'],
  ['fast', 'faster', 'speed', 'speedup'],
  ['crop', 'trim', 'cut', 'split', 'blade', 'razor', 'shorten'],
  ['bright', 'brightness', 'exposure', 'luminance', 'lighten'],
  ['color', 'colour', 'grade', 'grading', 'tint', 'hue'],
  ['volume', 'audio', 'sound', 'loudness', 'mute', 'unmute'],
  ['undo', 'revert', 'redo'],
  ['zoom', 'scale', 'resize', 'magnify'],
  ['keyframe', 'animate', 'animation', 'motion'],
  ['background', 'backdrop', 'wallpaper'],
  ['merge', 'combine', 'join', 'flatten', 'group'],
  ['rotate', 'turn', 'flip', 'mirror'],
  ['call', 'meeting', 'videocall', 'connect', 'join'],
  ['record', 'capture', 'screenshot', 'screengrab'],
  ['shortcut', 'hotkey', 'keybind'],
  ['install', 'setup', 'download', 'add'],
  ['share', 'send', 'invite'],
  ['layer', 'node', 'track'],
  ['photo', 'picture', 'image', 'pic'],
  ['message', 'chat', 'text', 'dm'],
]

const SYNONYM_MAP: Map<string, Set<string>> = (() => {
  const map = new Map<string, Set<string>>()
  for (const group of SYNONYM_GROUPS) {
    const stemmed = group.map(stem)
    const set = new Set(stemmed)
    for (const w of stemmed) {
      const existing = map.get(w)
      if (existing) stemmed.forEach(x => existing.add(x))
      else map.set(w, new Set(set))
    }
  }
  return map
})()

/** Expand stemmed query tokens with their synonyms (deduplicated). */
function expandTokens(tokens: string[]): string[] {
  const out = new Set<string>(tokens)
  for (const t of tokens) {
    const syns = SYNONYM_MAP.get(t)
    if (syns) syns.forEach(s => out.add(s))
  }
  return [...out]
}

const APP_ALIAS_STOP_WORDS = new Set([
  'google', 'microsoft', 'adobe', 'apple', 'windows', 'desktop',
  'studio', 'client', 'online', 'office',
])

const QUERY_APP_ALIAS_STOP_WORDS = new Set([
  ...APP_ALIAS_STOP_WORDS,
  'app', 'browser', 'cloud', 'drive', 'editor', 'manager', 'player', 'pro',
  'stream', 'video',
])

function appAliases(app: string): Set<string> {
  const aliases = new Set<string>([
    app.toLowerCase(),
    ...meaningfulTokens(app).filter(t => t.length >= 4 && !APP_ALIAS_STOP_WORDS.has(t)),
  ])

  if (app === 'DaVinci Resolve') {
    aliases.add('resolve')
    aliases.add('davinci')
  }
  if (app === 'Adobe Premiere Pro') aliases.add('premiere')
  if (app === 'Adobe After Effects') aliases.add('after effects')
  if (app === 'Final Cut Pro') aliases.add('final cut')
  if (app === 'Adobe Photoshop') aliases.add('photoshop')
  if (app === 'Adobe Illustrator') aliases.add('illustrator')
  if (app === 'Adobe Lightroom') aliases.add('lightroom')
  if (app === 'Microsoft Excel') aliases.add('xlsx')

  return aliases
}

function queryAppAliases(app: string): Set<string> {
  const aliases = new Set<string>([
    app.toLowerCase(),
    ...meaningfulTokens(app).filter(t => t.length >= 4 && !QUERY_APP_ALIAS_STOP_WORDS.has(t)),
  ])

  if (app === 'DaVinci Resolve') {
    aliases.add('resolve')
    aliases.add('davinci')
  }
  if (app === 'Adobe Premiere Pro') aliases.add('premiere')
  if (app === 'Adobe After Effects') aliases.add('after effects')
  if (app === 'Final Cut Pro') aliases.add('final cut')
  if (app === 'Adobe Photoshop') aliases.add('photoshop')
  if (app === 'Adobe Illustrator') aliases.add('illustrator')
  if (app === 'Adobe Lightroom') aliases.add('lightroom')

  return aliases
}

function textHasAlias(text: string, alias: string): boolean {
  if (alias.length < 4) return false
  const idx = text.indexOf(alias)
  if (idx === -1) return false
  const before = idx === 0 || !/[a-z0-9]/.test(text[idx - 1])
  const after = idx + alias.length >= text.length || !/[a-z0-9]/.test(text[idx + alias.length])
  return before && after
}

function appsMentionedInQuery(query: string): Set<string> {
  const q = query.toLowerCase()
  const apps = new Set<string>()
  for (const entry of KNOWLEDGE_BASE) {
    if ([...queryAppAliases(entry.app)].some(alias => textHasAlias(q, alias))) {
      apps.add(entry.app)
    }
  }
  return apps
}

// ── Indexed corpus with IDF weighting ─────────────────────────────────────────

interface IndexedEntry {
  entry: KnowledgeEntry
  keywordTokens: Set<string>
  titleTokens: Set<string>
  contentTokens: Set<string>
  phrases: Set<string>          // bigrams from keywords + title
  aliasSet: Set<string>         // app aliases (raw + stemmed)
  fuzzyTokens: Set<string>      // keyword + title tokens (≥4 chars) for typo matching
  isUser: boolean
}

let INDEX: IndexedEntry[] = []
let IDF: Map<string, number> = new Map()
let DEFAULT_IDF = 1.2
let built = false
let userEntries: KnowledgeEntry[] = []

function indexEntry(entry: KnowledgeEntry, isUser: boolean): IndexedEntry {
  const keywordTokens = new Set<string>()
  const phrases = new Set<string>()
  for (const kw of entry.keywords) {
    const toks = meaningfulTokens(kw)
    toks.forEach(t => keywordTokens.add(t))
    bigrams(toks).forEach(b => phrases.add(b))
  }
  const titleToks = meaningfulTokens(entry.title)
  bigrams(titleToks).forEach(b => phrases.add(b))
  const aliasSet = new Set<string>()
  for (const a of appAliases(entry.app)) { aliasSet.add(a); aliasSet.add(stem(a)) }
  const titleTokenSet = new Set(titleToks)
  const fuzzyTokens = new Set<string>()
  for (const t of keywordTokens) if (t.length >= 4) fuzzyTokens.add(t)
  for (const t of titleTokenSet) if (t.length >= 4) fuzzyTokens.add(t)
  return {
    entry,
    keywordTokens,
    titleTokens: titleTokenSet,
    contentTokens: new Set(meaningfulTokens(entry.content)),
    phrases,
    aliasSet,
    fuzzyTokens,
    isUser,
  }
}

function buildIndex(): void {
  const indexed: IndexedEntry[] = [
    ...KNOWLEDGE_BASE.map(e => indexEntry(e, false)),
    ...userEntries.map(e => indexEntry(e, true)),
  ]
  const n = Math.max(1, indexed.length)
  const df = new Map<string, number>()
  for (const ie of indexed) {
    const vocab = new Set<string>([...ie.keywordTokens, ...ie.titleTokens, ...ie.contentTokens])
    vocab.forEach(t => df.set(t, (df.get(t) ?? 0) + 1))
  }
  const idfMap = new Map<string, number>()
  df.forEach((d, t) => idfMap.set(t, Math.log(1 + n / d)))
  INDEX = indexed
  IDF = idfMap
  DEFAULT_IDF = Math.log(1 + n / 3)
  built = true
}

function idf(token: string): number {
  return IDF.get(token) ?? DEFAULT_IDF
}

/**
 * Rebuild the index to include the user's own saved walkthroughs, so Cue's
 * retrieval learns from the guides a helper has recorded. Call after guides are
 * loaded or change. Entirely on-device.
 */
export function indexUserGuides(guides: Guide[]): void {
  userEntries = guides
    .filter(g => g && g.steps && g.steps.length > 0)
    .map(g => ({
      id: `user-${g.id}`,
      app: g.appLabel || 'This app',
      title: g.title,
      source: 'Your saved walkthrough',
      keywords: Array.from(new Set([
        ...meaningfulTokens(g.title),
        ...meaningfulTokens(g.goal),
      ])),
      content: g.steps.map((s, i) => `${i + 1}. ${s.instruction}`).join('\n'),
    }))
  buildIndex()
}

interface EntryScore {
  score: number
  taskMatches: number
}

/**
 * Score a query against an indexed entry using IDF-weighted term overlap plus a
 * phrase bonus. Distinctive words (high IDF) dominate; common words barely move
 * the needle. Returns a float 0–1.
 */
function scoreEntry(queryTokens: string[], queryBigrams: string[], ie: IndexedEntry): EntryScore {
  const expanded = expandTokens(queryTokens)

  let score = 0
  let matched = 0
  let taskMatches = 0

  for (const qt of expanded) {
    const w = idf(qt)
    const isTask = !ie.aliasSet.has(qt) && !APP_ALIAS_STOP_WORDS.has(qt)
    if (ie.keywordTokens.has(qt)) {
      score += 3 * w; matched++; if (isTask) taskMatches++
    } else if (ie.titleTokens.has(qt)) {
      score += 2.2 * w; matched++; if (isTask) taskMatches++
    } else if (ie.contentTokens.has(qt)) {
      score += 0.8 * w; matched++; if (isTask) taskMatches++
    } else if (ie.aliasSet.has(qt)) {
      score += 0.5 * w; matched++
    } else {
      // Typo tolerance: no exact match, so try a near match against the
      // high-signal keyword/title tokens. A mistyped word ("transnition")
      // still finds its guide ("transition"), discounted for the uncertainty.
      const fz = bestFuzzyMatch(qt, ie.fuzzyTokens)
      if (fz) {
        const fw = idf(fz)
        const tier = ie.keywordTokens.has(fz) ? 3 : 2.2
        score += tier * fw * 0.7; matched++
        if (!ie.aliasSet.has(fz)) taskMatches++
      }
    }
  }

  // Phrase bonus: matching a two-word phrase is a strong signal of intent.
  for (const qb of queryBigrams) {
    if (ie.phrases.has(qb)) {
      const [a, b] = qb.split(' ')
      score += 2.5 * ((idf(a) + idf(b)) / 2)
    }
  }

  if (queryTokens.length === 0) return { score: 0, taskMatches: 0 }

  // Normalise against the informativeness of the original query terms, then
  // weight by how many of them we actually covered.
  const denom = queryTokens.reduce((sum, t) => sum + idf(t), 0) * 3
  const rawScore = denom > 0 ? score / denom : 0
  const coverage = Math.min(matched / Math.max(queryTokens.length, 1), 1)
  let final = rawScore * (0.45 + 0.55 * coverage)

  // Favour the user's own saved walkthroughs — they're the most relevant of all.
  if (ie.isUser) final = final * 1.18 + 0.04

  return { score: Math.min(1, final), taskMatches }
}

function appHintMatches(ie: IndexedEntry, appHint: string): boolean {
  const hint = appHint.toLowerCase()
  if (!hint) return false
  return [...appAliases(ie.entry.app)].some(alias => textHasAlias(hint, alias))
}

export interface RagResult {
  entry: KnowledgeEntry
  score: number   // 0–1
}

/**
 * Search the knowledge base (plus the user's saved walkthroughs) for the best
 * match. Returns null if nothing scores above the minimum threshold.
 */
export function searchKnowledge(query: string, minScore = 0.15, appHint = ''): RagResult | null {
  if (!built) buildIndex()
  const queryTokens = meaningfulTokens(query)
  if (queryTokens.length === 0) return null
  const queryBigrams = bigrams(queryTokens)

  let best: RagResult | null = null
  const queryApps = appsMentionedInQuery(query)

  for (const ie of INDEX) {
    const entryScore = scoreEntry(queryTokens, queryBigrams, ie)
    let score = entryScore.score

    // App/container names alone are not enough — require a real task match.
    if (entryScore.taskMatches === 0) score = Math.min(score, 0.39)

    // App targeting: if the query itself names a known app, trust that over the
    // active-window hint and penalise entries for any *other* app. Otherwise
    // fall back to the active-window hint. Without this, a query like "render in
    // blender" could match DaVinci's "render/export" entry just as strongly.
    if (queryApps.size > 0) {
      if (queryApps.has(ie.entry.app)) score = Math.min(1, score + 0.18)
      else score *= 0.30   // strongly penalise wrong-app entries
    } else if (appHint) {
      if (appHintMatches(ie, appHint)) score = Math.min(1, score + 0.35)
      else score *= 0.30   // keep generic task matches inside the active app
    }
    if (score >= minScore && (!best || score > best.score)) {
      best = { entry: ie.entry, score }
    }
  }

  return best
}

/** Return the knowledge content formatted for the system prompt. */
export function formatRagContent(result: RagResult): string {
  const e = result.entry
  const meta = [
    `Guide: ${e.title}`,
    `App: ${e.app}`,
    e.page ? `Resolve page: ${e.page}` : '',
    e.shortcut ? `Keyboard shortcut: ${e.shortcut}` : '',
    e.tier === 'Studio' ? `Requires: DaVinci Resolve Studio (paid version)` : '',
    e.section ? `Section: ${e.section}` : '',
    e.source ? `Source: ${e.source}` : '',
    e.sourceUrl ? `Source URL: ${e.sourceUrl}` : '',
  ].filter(Boolean)
  return `${meta.join('\n')}\n\n${e.content}`
}

// ===========================================================================
// Hybrid retrieval: lexical recall + on-device semantic rerank
// ---------------------------------------------------------------------------
// The lexical engine above is fast, deterministic, and now typo-tolerant, but
// it only matches words. To reach "understands what I mean" quality we rerank
// the top lexical candidates with semantic embeddings from the local Ollama
// model (see embeddings.ts). Everything stays on-device; if the embed model is
// missing or the server is down, we transparently fall back to lexical-only.
// ===========================================================================

import {
  embed as embedTexts,
  embeddingsAvailable as embeddingsHealthy,
  cosineSim,
} from './embeddings'
import { DAVINCI_KB } from './kb-davinci'
import { CREATIVE_KB } from './kb-creative'

// ── Knowledge-base expansion ────────────────────────────────────────────────
// Common DaVinci Resolve tasks the original set didn't cover. Pushed onto the
// corpus before the index is ever built.

const EXTRA_ENTRIES: KnowledgeEntry[] = [
  {
    id: 'dr-stabilize',
    app: 'DaVinci Resolve',
    title: 'Stabilize shaky footage in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'stabilize', 'stabilise', 'shaky', 'shake', 'smooth', 'steady', 'wobble', 'handheld'],
    content: `To stabilize shaky video in DaVinci Resolve:
1. Open the "Edit" or "Color" page and select the clip in the timeline.
2. Open the Inspector (top-right). On the Edit page, scroll to the "Stabilization" section; on the Color page, use the "Tracker" palette and switch its mode to "Stabilizer".
3. Choose a mode: "Perspective", "Similarity", or "Translation" (Translation is the gentlest).
4. Click "Stabilize" and wait for the analysis to finish.
5. Adjust the "Smooth" and "Strength" (Cropping Ratio) sliders to taste — lower strength keeps more of the frame.
6. Play back to confirm the shot is steady, then re-run if you changed settings.`,
  },
  {
    id: 'dr-sync-audio',
    app: 'DaVinci Resolve',
    title: 'Sync external audio to video in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'sync', 'synchronize', 'audio', 'sound', 'waveform', 'external', 'mic', 'recorder', 'auto sync'],
    content: `To sync separately-recorded audio to your video in DaVinci Resolve:
1. Import both the video clips and the external audio into the Media Pool.
2. Select the matching video and audio clips together (Ctrl/Cmd-click).
3. Right-click the selection and choose "Auto Sync Audio" > "Based on Waveform" (or "Based on Timecode" if both share timecode).
4. Resolve aligns them and can append the synced audio to the clip.
5. To replace the camera audio, right-click and pick the option to use the external track instead.
6. Drop the synced clip into the timeline and check lip-sync on playback.`,
  },
  {
    id: 'dr-subtitles',
    app: 'DaVinci Resolve',
    title: 'Add subtitles or captions in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'subtitle', 'subtitles', 'caption', 'captions', 'srt', 'transcribe', 'transcription', 'cc', 'closed captions'],
    content: `To add subtitles/captions in DaVinci Resolve:
1. On the Edit page, open the menu Timeline > "Create Subtitles from Audio" (Studio version auto-transcribes speech).
2. Pick the language and click "Create" — Resolve fills in timed subtitle blocks.
3. To add them manually: open the Index/Subtitle track, click "+" and type each caption, dragging its edges to time it.
4. Select a subtitle and use the Inspector to set font, size, colour, and position.
5. To import an existing file: File > Import > Subtitle and choose your .srt.
6. On the Deliver page, either burn captions in (Video > "Burn in subtitles") or export them as a separate .srt under the Subtitle settings.`,
  },
  {
    id: 'dr-keyframe-motion',
    app: 'DaVinci Resolve',
    title: 'Keyframe a zoom or motion (pan/scale) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'keyframe', 'animate', 'zoom', 'pan', 'scale', 'motion', 'ken burns', 'position', 'move'],
    content: `To animate a zoom or movement in DaVinci Resolve:
1. On the Edit page, select the clip and open the Inspector.
2. Move the playhead to the start of the move. In the Inspector's "Transform" section, set Zoom/Position, then click the small diamond keyframe icon next to that property to add a keyframe.
3. Move the playhead to the end point, then change Zoom/Position again — a second keyframe is created automatically.
4. Play back to see the animation; the clip now zooms/pans between the two keyframes.
5. To smooth it, right-click a keyframe in the Inspector or use the Curve editor to ease in/out.
6. Delete a keyframe by selecting it and pressing Delete.`,
  },
  {
    id: 'dr-blur-face',
    app: 'DaVinci Resolve',
    title: 'Blur or censor a face/object in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'blur', 'censor', 'pixelate', 'mosaic', 'hide', 'face', 'license plate', 'mask', 'tracker', 'redact'],
    content: `To blur a moving face or object in DaVinci Resolve:
1. Go to the "Color" page and select the clip.
2. Add a serial node (Alt/Option-S) so the blur is isolated.
3. Draw a window around the area: open the "Window" palette and use the circle or pen mask over the face.
4. Apply the blur: open Effects > "Blur" (or the OpenFX "Mosaic Blur") and drop it onto the node, then raise the blur/mosaic amount.
5. Track the motion: open the "Tracker" palette and click the forward play (track) button so the mask follows the face across the shot.
6. Scrub through to confirm the mask stays locked on, and adjust the window softness if edges show.`,
  },
  {
    id: 'dr-fade-audio',
    app: 'DaVinci Resolve',
    title: 'Fade audio in or out in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'audio', 'fade', 'fade in', 'fade out', 'ramp', 'volume', 'silence', 'taper'],
    content: `To fade audio in or out in DaVinci Resolve:
1. On the Edit page, hover over the top-left (or top-right) corner of an audio clip in the timeline.
2. A small white fade handle appears — drag it inward to create a fade-in (left) or fade-out (right).
3. Drag further for a longer fade; the curve preview shows the ramp length.
4. To shape the curve, drag the small dot on the fade line up or down for a faster or slower taper.
5. For a whole-clip volume change instead, drag the horizontal level line across the middle of the clip up or down.
6. Play back to confirm the fade sounds smooth.`,
  },
  {
    id: 'dr-noise-reduction',
    app: 'DaVinci Resolve',
    title: 'Reduce background noise / hiss in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'noise', 'denoise', 'hiss', 'hum', 'background', 'clean audio', 'fairlight', 'voice isolation'],
    content: `To remove background noise from audio in DaVinci Resolve:
1. Click the "Fairlight" page at the bottom.
2. Select the audio clip or track you want to clean.
3. Open the "Effects" library and find "Noise Reduction" under Fairlight FX, then drag it onto the clip/track.
4. In the Noise Reduction window, click "Learn" and play a second of room tone (no speech) so it profiles the noise, then click Learn again to stop.
5. Raise the "Amount"/"Threshold" until the hiss drops without making the voice sound robotic.
6. (Studio also has "Voice Isolation" — toggle it on a dialogue track for one-click cleanup.) Play back to check.`,
  },
  {
    id: 'dr-proxy-media',
    app: 'DaVinci Resolve',
    title: 'Speed up playback with proxy / optimized media in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'proxy', 'optimized media', 'lag', 'laggy', 'slow playback', 'stutter', 'performance', 'render cache', 'choppy'],
    content: `To fix laggy playback in DaVinci Resolve:
1. In the Media Pool, select the heavy clips (or press Ctrl/Cmd-A for all).
2. Right-click and choose "Generate Proxy Media" (or "Generate Optimized Media") — Resolve makes lighter versions to edit with.
3. Enable them: Playback menu > "Proxy Handling" > "Prefer Proxies", or Timeline menu for Optimized Media.
4. Alternatively turn on Render Cache: Playback > "Render Cache" > "Smart" so the timeline pre-renders effects in the background.
5. Lower the timeline resolution: Timeline > "Proxy Mode" > "Half" while editing.
6. Your final export still uses the full-quality originals automatically.`,
  },
]

// Extend the corpus. Safe because the index is built lazily on first search,
// well after this module finishes loading.
KNOWLEDGE_BASE.push(...EXTRA_ENTRIES)
// Deep, structured DaVinci Resolve pack (tasks, shortcuts, troubleshooting).
KNOWLEDGE_BASE.push(...DAVINCI_KB)
// Structured multi-step coverage for every supported creative app category.
KNOWLEDGE_BASE.push(...CREATIVE_KB)

// ── Hybrid scoring types & helpers ──────────────────────────────────────────

export interface RankedResult {
  entry: KnowledgeEntry
  score: number      // final, fused, 0–1
  lexical: number    // lexical component, 0–1
  semantic: number   // semantic cosine, 0–1 (0 when embeddings unused)
}

/** Injectable dependencies so the fusion logic can be unit-tested offline. */
export interface RetrieveDeps {
  embeddingsAvailable?: () => Promise<boolean>
  embed?: (texts: string[]) => Promise<(number[] | null)[]>
  cosine?: (a: number[] | null, b: number[] | null) => number
}

export interface RetrieveOptions {
  appHint?: string
  topK?: number
  minScore?: number
  useEmbeddings?: boolean
}

// ── Query intent: what KIND of answer the user wants ────────────────────────
// Lets the ranker prefer a keyboard-shortcut entry for "what's the shortcut
// for X", a troubleshooting entry for "why won't X work", and entries on the
// relevant Resolve page for page-specific tasks.

export interface QueryIntent { shortcut: boolean; troubleshoot: boolean; page: string }

const PAGE_RULES: [RegExp, string][] = [
  [/\b(grade|grading|colou?r|lut|nodes?|qualifier|power window|scopes?|wheels?|primaries|secondary|denoise|magic mask|tracker|vignette|gallery|still)\b/, 'Color'],
  [/\b(export|render|deliver|output|mp4|h\.?26[45]|prores|dnxh[rd]|youtube|vimeo|render queue|encode|bitrate|codec)\b/, 'Deliver'],
  [/\b(mix|mixing|fairlight|loudness|lufs|compressor|de-?ess|reverb|automation|ducking|voice isolation|normali[sz]e|fader|\beq\b)\b/, 'Fairlight'],
  [/\b(fusion|merge node|delta keyer|planar|paint node|macro|composit)\b/, 'Fusion'],
  [/\b(import|media pool|relink|proxy|optimi[sz]ed media|smart bin|scene cut|clone tool)\b/, 'Media'],
  [/\b(cut page|source tape|sync bin|smart insert|speed editor)\b/, 'Cut'],
  [/\b(project settings|timeline resolution|frame rate|color science|color management|\brcm\b|aces|cache location|backup|archive)\b/, 'Project'],
]

export function detectIntent(query: string): QueryIntent {
  const q = query.toLowerCase()
  const shortcut = /\b(shortcut|short cut|hotkey|hot key|keyboard|keybind|key bind|which key|what key|key for|key combo|keystroke|press)\b/.test(q)
  const troubleshoot = /\b(why|won'?t|wont|not working|doesn'?t|does not|isn'?t|can'?t|cant|cannot|fail|failed|failing|error|stuck|frozen|freeze|crash|crashing|laggy|lagging|lag|choppy|stutter|stuttering|offline|missing|grey(ed)? ?out|gray(ed)? ?out|out of sync|no (audio|sound)\b|black screen|green frame|pink frame|red frame|distorted|glitch|broken)\b/.test(q)
  let page = ''
  for (const [re, pg] of PAGE_RULES) if (re.test(q)) { page = pg; break }
  return { shortcut, troubleshoot, page }
}

/** Nudge an entry's score based on the query's intent and the entry's structure. */
function applyIntentBoost(score: number, e: KnowledgeEntry, intent: QueryIntent): number {
  let s = score
  if (intent.shortcut) {
    if (e.kind === 'shortcut') s += 0.30
    else if (e.shortcut) s += 0.12
  } else if (e.kind === 'shortcut') {
    s *= 0.65   // don't surface a bare keystroke when no shortcut was asked for
  }
  if (intent.troubleshoot && e.kind === 'troubleshoot') s += 0.26
  else if (!intent.troubleshoot && e.kind === 'troubleshoot') s *= 0.85
  if (intent.page && e.page === intent.page) s += 0.12
  return s
}

/**
 * Lexical score for every entry, applying the same app-targeting adjustments as
 * searchKnowledge, sorted best-first. Pure and synchronous — the always-on
 * baseline that hybrid retrieval reranks and that we fall back to.
 */
interface ScoredEntry { entry: KnowledgeEntry; raw: number; lexical: number }

/** Fraction of the query's informative weight that appears in the entry's
 *  TITLE — a strong specificity signal that breaks ties between a generic guide
 *  ("Export a video") and a precise one ("Export for YouTube"). */
function titleSpecificity(ie: IndexedEntry, queryTokens: string[]): number {
  let num = 0, den = 0
  for (const t of queryTokens) {
    const w = idf(t); den += w
    if (ie.titleTokens.has(t)) num += w
  }
  return den > 0 ? num / den : 0
}

function scoreAllLexical(query: string, appHint: string): ScoredEntry[] {
  if (!built) buildIndex()
  const queryTokens = meaningfulTokens(query)
  if (queryTokens.length === 0) return []
  const queryBigrams = bigrams(queryTokens)
  const queryApps = appsMentionedInQuery(query)
  const intent = detectIntent(query)

  const scored = INDEX.map(ie => {
    const entryScore = scoreEntry(queryTokens, queryBigrams, ie)
    let base = entryScore.score
    if (entryScore.taskMatches === 0) base = Math.min(base, 0.39)
    // Leave headroom (x0.82) so the additive app / intent / specificity signals
    // below stay meaningful instead of everything pinning at 1.0 with ties
    // decided by insertion order.
    let raw = base * 0.82
    // Intent (shortcut / troubleshoot / Resolve page) + title specificity applied
    // FIRST so that the app-targeting penalty below discounts all additive boosts.
    // Previously the penalty ran before titleSpecificity, letting a wrong-app entry
    // with a matching title word (e.g. PDF-XChange "editor" matching "edit this
    // file") claw back above the threshold after the penalty.
    raw = applyIntentBoost(raw, ie.entry, intent)
    raw += 0.18 * titleSpecificity(ie, queryTokens)
    // App targeting. The active window (appHint) is the strongest signal; an
    // entry for the app on screen is boosted and never penalised, even when a
    // generic query word (e.g. "clip") looks like another app's name.
    // Penalty reduced to 0.30 (was 0.45) so that even a max-scoring cross-app
    // entry (raw ≈ 1.0) cannot clear the 0.35 minScore threshold.
    const matchesHint = !!appHint && appHintMatches(ie, appHint)
    const matchesQueryApp = queryApps.size > 0 && queryApps.has(ie.entry.app)
    if (matchesHint) raw += 0.14
    else if (matchesQueryApp) raw += 0.09
    else if (queryApps.size > 0 || appHint) raw *= 0.30
    return { entry: ie.entry, raw, lexical: Math.min(1, raw) }
  })
  scored.sort((a, b) => b.raw - a.raw)
  return scored
}

/** The text we embed for each guide — title + keywords + body, capped. The
 *  "search_document:" prefix follows the nomic-embed-text convention and is a
 *  harmless no-op for other models. */
function entryEmbedText(e: KnowledgeEntry): string {
  const kw = e.keywords.slice(0, 24).join(', ')
  const extra = [
    e.page ? `Page: ${e.page}` : '',
    e.shortcut ? `Shortcut: ${e.shortcut}` : '',
    e.kind ? `Type: ${e.kind}` : '',
  ].filter(Boolean).join(' | ')
  return `search_document: ${e.app} — ${e.title}\n${extra}\nKeywords: ${kw}\n${e.content}`.slice(0, 1600)
}

// In-memory memo of corpus vectors. embeddings.ts also disk-caches per document,
// so even a cold start only embeds each guide once.
let corpusVecMap: WeakMap<KnowledgeEntry, number[]> | null = null
let corpusSig = ''

function corpusSignature(): string {
  // Cheap invalidation key: entry count + a rolling sum of content lengths.
  let s = 0
  for (const ie of INDEX) s += ie.entry.content.length
  return `${INDEX.length}:${s}`
}

async function ensureCorpusVectors(
  embedFn: (texts: string[]) => Promise<(number[] | null)[]>,
): Promise<WeakMap<KnowledgeEntry, number[]>> {
  const sig = corpusSignature()
  if (corpusVecMap && corpusSig === sig) return corpusVecMap
  const entries = INDEX.map(ie => ie.entry)
  const vecs = await embedFn(entries.map(entryEmbedText))
  const wm = new WeakMap<KnowledgeEntry, number[]>()
  vecs.forEach((v, i) => { if (v && v.length) wm.set(entries[i], v) })
  corpusVecMap = wm
  corpusSig = sig
  return wm
}

/** Reset the cached corpus vectors (call after the index is rebuilt). */
export function invalidateCorpusVectors(): void {
  corpusVecMap = null
  corpusSig = ''
}

const HYBRID_POOL = 16          // candidates fed into the reranker
const HYBRID_LEX_WEIGHT = 0.45  // fusion weights (sum to 1)
const HYBRID_SEM_WEIGHT = 0.55
const HYBRID_SEM_MIN = 0.62     // a semantic-only rescue must clear this
const HYBRID_SEM_LEX_FLOOR = 0.08 // semantic rescue still needs a small task-word anchor
const BROWSER_CONTAINER_APPS = new Set(['Google Chrome', 'Firefox', 'Opera / Opera GX', 'Brave'])

/** Does an app name match the active-window hint? (Same test as appHintMatches,
 *  but taking a raw app string so it works on plain results.) */
function appMatchesHint(app: string, appHint: string): boolean {
  if (!appHint) return false
  const hint = appHint.toLowerCase()
  return [...appAliases(app)].some(alias => textHasAlias(hint, alias))
}

/** Build the rerank candidate pool: the best overall, unioned with the best few
 *  from the active app, so an in-context guide always gets a semantic shot even
 *  if generic query words crowded the lexical top spots. */
function buildPool(lex: ScoredEntry[], appHint: string): ScoredEntry[] {
  const pool = lex.slice(0, HYBRID_POOL)
  if (appHint) {
    const seen = new Set(pool.map(p => p.entry))
    const inApp = lex.filter(p => appMatchesHint(p.entry.app, appHint)).slice(0, 12)
    for (const p of inApp) if (!seen.has(p.entry)) { pool.push(p); seen.add(p.entry) }
  }
  pool.sort((a, b) => b.raw - a.raw)
  return pool
}

/**
 * When the query or active window identifies a known app, do not allow semantic
 * similarity to resurrect guides from another app. This still permits generic
 * retrieval when Cue cannot identify the active software.
 */
function contextApps(query: string, appHint: string): Set<string> | null {
  const queryApps = appsMentionedInQuery(query)
  if (queryApps.size > 0) return queryApps
  if (!appHint) return null

  const activeApps = new Set<string>()
  for (const ie of INDEX) {
    if (appMatchesHint(ie.entry.app, appHint)) activeApps.add(ie.entry.app)
  }
  const contentApps = new Set([...activeApps].filter(app => !BROWSER_CONTAINER_APPS.has(app)))
  if (contentApps.size > 0) return contentApps
  return activeApps.size > 0 ? activeApps : null
}

function isVagueContextQuery(query: string): boolean {
  return /^(?:how\s+to\s+|how\s+do\s+i\s+|please\s+)?(?:edit|open|use|change|fix|work\s+with)\s+(?:this|the|my)\s+(?:file|document|app|application|program|window)\??$/i
    .test(query.trim())
}

/** Lexical-only ranking: order by the unclamped raw score so intent/specificity
 *  tie-breaks survive, but report a clamped 0-1 score. */
function lexicalRanking(pool: ScoredEntry[]): RankedResult[] {
  return [...pool]
    .sort((a, b) => b.raw - a.raw)
    .map(p => ({ entry: p.entry, score: p.lexical, lexical: p.lexical, semantic: 0 }))
}

/**
 * Retrieve the best guides for a query. Lexical search supplies the candidate
 * pool (so we never miss an exact keyword hit and stay fast), then on-device
 * embeddings rerank by meaning. Returns up to `topK` results, best first.
 *
 * Degrades gracefully: if embeddings are unavailable the result is exactly the
 * lexical ranking, so callers can always rely on it.
 */
export async function retrieve(
  query: string,
  opts: RetrieveOptions = {},
  deps: RetrieveDeps = {},
): Promise<RankedResult[]> {
  const appHint = opts.appHint ?? ''
  const topK = opts.topK ?? 3
  const minScore = opts.minScore ?? 0.35
  const useEmbeddings = opts.useEmbeddings ?? true

  if (isVagueContextQuery(query)) return []

  const lex = scoreAllLexical(query, appHint)
  if (lex.length === 0) return []
  const pool = buildPool(lex, appHint)

  const availableFn = deps.embeddingsAvailable ?? embeddingsHealthy
  const embedFn = deps.embed ?? ((texts: string[]) => embedTexts(texts))
  const cos = deps.cosine ?? cosineSim

  let ranked: RankedResult[]
  const canEmbed = useEmbeddings && (await availableFn())

  if (canEmbed) {
    const [qvec] = await embedFn([`search_query: ${query}`])
    if (qvec) {
      const corpus = await ensureCorpusVectors(embedFn)
      const semOf = (e: KnowledgeEntry) => Math.max(0, cos(qvec, corpus.get(e) ?? null))
      // Semantic recall across the whole (in-app) corpus — NOT just the lexical
      // pool. This is what lets a meaning-match with zero shared keywords surface
      // (e.g. "make it black and white" -> the colour-grade guide), which a
      // lexical-only candidate list can never do.
      const semantic = lex
        .filter(p => !appHint || appMatchesHint(p.entry.app, appHint))
        .map(p => ({ entry: p.entry, lexical: p.lexical, sem: semOf(p.entry) }))
        .sort((a, b) => b.sem - a.sem)
        .slice(0, 12)
      const cands = new Map<KnowledgeEntry, { lexical: number; sem: number }>()
      for (const p of pool) cands.set(p.entry, { lexical: p.lexical, sem: semOf(p.entry) })
      for (const sObj of semantic) {
        if (!cands.has(sObj.entry)) cands.set(sObj.entry, { lexical: sObj.lexical, sem: sObj.sem })
      }
      ranked = [...cands.entries()].map(([entry, v]) => ({
        entry,
        lexical: v.lexical,
        semantic: v.sem,
        score: Math.min(1, HYBRID_LEX_WEIGHT * v.lexical + HYBRID_SEM_WEIGHT * v.sem),
      }))
      ranked.sort((a, b) => b.score - a.score)
    } else {
      ranked = lexicalRanking(pool)
    }
  } else {
    ranked = lexicalRanking(pool)
  }

  const allowedApps = contextApps(query, appHint)
  const contextRanked = allowedApps
    ? ranked.filter(r => allowedApps.has(r.entry.app))
    : ranked

  // Keep a candidate if EITHER signal is confident: lexical precision filters
  // out nonsense, while a strong semantic match rescues meaning the keywords
  // missed (e.g. "make my clip black and white" → colour-grade guide).
  const kept = contextRanked.filter(r =>
    r.lexical >= minScore ||
    (r.semantic >= HYBRID_SEM_MIN && r.lexical >= HYBRID_SEM_LEX_FLOOR),
  )
  return kept.slice(0, topK)
}

/**
 * Format one-or-more retrieved guides for the grounding system prompt. The top
 * guide is included in full; any runners-up are listed compactly as related
 * pointers so the model has breadth without drowning in text.
 */
export function formatRetrieved(results: RankedResult[]): string {
  if (results.length === 0) return ''
  const primary = formatRagContent({ entry: results[0].entry, score: results[0].score })
  if (results.length === 1) return primary
  const related = results.slice(1)
    .map(r => `- ${r.entry.title} (${r.entry.app})`)
    .join('\n')
  return `${primary}\n\nRelated guides you can also draw on:\n${related}`
}
