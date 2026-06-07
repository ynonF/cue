/**
 * kb-davinci.ts — Comprehensive, structured DaVinci Resolve knowledge pack.
 *
 * A deep, hand-authored corpus covering the tasks real editors actually search
 * for, organised by Resolve page (Media / Cut / Edit / Fusion / Color /
 * Fairlight / Deliver / Project) and tagged by kind (task / shortcut /
 * troubleshoot). The hybrid retriever in rag.ts embeds and reranks these like
 * any other entry, and the intent detector uses the `page`, `shortcut`, and
 * `kind` fields to surface the right answer for "what's the shortcut for…",
 * "why won't … work", and page-specific questions.
 *
 * Steps target DaVinci Resolve 18–20 on Windows. Shortcuts are the defaults
 * (Ctrl/Alt = Windows). Where a feature is Studio-only it is marked tier:'Studio'.
 */

import type { KnowledgeEntry } from './rag'

export const DAVINCI_KB: KnowledgeEntry[] = [

  // ════════════════════════ MEDIA PAGE ════════════════════════
  {
    id: 'drx-import-media',
    app: 'DaVinci Resolve',
    page: 'Media',
    title: 'Import video, photos and audio into DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'import', 'add footage', 'media pool', 'bring in', 'load clips', 'add video', 'add files', 'media storage'],
    content: `To bring footage into DaVinci Resolve:
1. Click the "Media" tab at the bottom (or use the Edit page Media Pool).
2. In the top-left "Media Storage" browser, find the folder with your files.
3. Select the clips (Ctrl-click for several), then drag them into the Media Pool, or right-click and choose "Add Into Media Pool".
4. You can also drag files straight from a Windows Explorer window into the Media Pool.
5. If asked about a frame-rate mismatch, choose "Change" to match the project or "Don't Change" to keep it.
6. Tip: keep all media in one folder before importing so Resolve does not lose track of it later.`,
  },
  {
    id: 'drx-relink-media',
    app: 'DaVinci Resolve',
    page: 'Media',
    kind: 'troubleshoot',
    title: 'Fix offline / missing media (red frames) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'offline', 'missing media', 'media offline', 'red frame', 'relink', 'reconnect', 'media not found', 'file moved', 'lost media'],
    content: `If clips show "Media Offline" or red frames (the files moved or a drive changed letter):
1. Go to the "Media" page.
2. In the Media Pool, select the offline clips (offline ones have a red marker), or right-click in an empty area and "Select All Offline Clips".
3. Right-click the selection and choose "Relink Selected Clips".
4. Point Resolve at the folder where the files now live; it reconnects everything it finds there.
5. If a clip was renamed, relink it individually to the new file.
6. To avoid this: keep media on the same drive/path, and don't rename files after importing.`,
  },
  {
    id: 'drx-smart-bins',
    app: 'DaVinci Resolve',
    page: 'Media',
    title: 'Organize footage with bins and smart bins in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'bin', 'bins', 'smart bin', 'organize', 'folders', 'sort clips', 'keywords', 'metadata'],
    content: `To organise the Media Pool:
1. Right-click an empty area of the Media Pool and choose "Add Bin" to make a folder; drag clips into it.
2. For automatic sorting, right-click and choose "Add Smart Bin".
3. Give the smart bin rules (for example Keyword = "interview", or Clip Type = Video, or Date) and clips that match appear in it automatically.
4. Add keywords to clips in the Metadata panel so smart bins can find them.
5. Use the "Master" bin at the top to see everything; bins are just views, they don't duplicate files.`,
  },
  {
    id: 'drx-scene-cut-detection',
    app: 'DaVinci Resolve',
    page: 'Media',
    title: 'Split an already-edited video into clips (Scene Cut Detection)',
    keywords: ['davinci', 'resolve', 'scene cut detection', 'detect cuts', 'split exported video', 'break into clips', 'find edits', 'shot detection'],
    content: `To automatically break a flattened video back into separate shots:
1. On the "Media" page, right-click the clip in the Media Pool and choose "Scene Cut Detection".
2. Click "Auto Scene Detect" and let it analyse the whole clip.
3. Review the detected cut points in the lower graph; add or remove cuts manually if needed.
4. Click "Add Cuts to Media Pool" to create individual subclips for every shot.
5. Drag those subclips into a timeline to edit them separately.`,
  },
  {
    id: 'drx-interpret-fps',
    app: 'DaVinci Resolve',
    page: 'Media',
    title: 'Make smooth slow motion from high-frame-rate footage',
    keywords: ['davinci', 'resolve', 'slow motion', 'slowmo', 'high frame rate', '60fps', '120fps', '240fps', 'interpret frame rate', 'conform', 'retime to slow'],
    content: `To turn footage shot at a high frame rate (e.g. 60/120fps) into smooth slow motion:
1. The cleanest way: in the "Media" page, right-click the clip > "Clip Attributes" > "Video" tab and set the frame rate to your timeline's rate (e.g. 24). The clip now plays back slowed with every frame, no stutter.
2. Or on the Edit page, right-click the clip in the timeline > "Change Clip Speed" and lower the percentage (e.g. 50%).
3. For extra-smooth results, right-click > "Retime Process" > "Optical Flow" so Resolve interpolates frames (Studio handles this best).
4. Play back to confirm the motion is smooth, not juddery.`,
  },

  // ════════════════════════ CUT PAGE ════════════════════════
  {
    id: 'drx-cut-page-overview',
    app: 'DaVinci Resolve',
    page: 'Cut',
    title: 'Edit quickly with the Cut page in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'cut page', 'fast edit', 'quick edit', 'cut page workflow', 'speed', 'rough cut'],
    content: `The Cut page is built for fast, rough editing:
1. Click the "Cut" tab at the bottom.
2. Import media; it appears in the top-left bin and as one continuous "Source Tape" you can scrub.
3. Set In/Out points on a source clip with I and O, then use the big toolbar buttons "Smart Insert", "Append", "Ripple Overwrite" or "Place on Top" to add it to the timeline.
4. The upper timeline shows the whole edit; the lower one is zoomed for detail — no need to scroll or zoom manually.
5. Trim by dragging edit points directly; the Cut page auto-selects the nearest one.`,
  },
  {
    id: 'drx-source-tape',
    app: 'DaVinci Resolve',
    page: 'Cut',
    title: 'Review all footage fast with Source Tape (Cut page)',
    keywords: ['davinci', 'resolve', 'source tape', 'review footage', 'scrub all clips', 'cut page', 'preview clips'],
    content: `Source Tape lets you watch all your clips as one strip:
1. On the "Cut" page, click the "Source Tape" button above the viewer (the icon next to "Source Clip").
2. Every clip in the current bin is joined end to end so you can scrub through everything at once.
3. Set In (I) and Out (O) on the good parts as you go.
4. Switch back to "Source Clip" to view a single clip again.
5. This is the fastest way to find selects without opening clips one by one.`,
  },
  {
    id: 'drx-sync-bin-multicam',
    app: 'DaVinci Resolve',
    page: 'Cut',
    title: 'Cut between multiple camera angles (Sync Bin)',
    keywords: ['davinci', 'resolve', 'sync bin', 'multicam', 'multi camera', 'angles', 'cut page', 'two cameras', 'switch angle'],
    content: `To cut between synced camera angles on the Cut page:
1. On the "Cut" page, click "Sync Bin" (bottom-left). Resolve syncs clips that share timecode or audio.
2. Move the playhead on your timeline; the Sync Bin shows every angle at that exact moment.
3. Set In/Out on the angle you want and press the "Place on Top" button to drop it onto the timeline above the base track.
4. Repeat to switch angles; cuts line up automatically because everything is synced.
5. For full multicam control, the Edit page "Multicam" mode is an alternative.`,
  },

  // ════════════════════════ EDIT PAGE ════════════════════════
  {
    id: 'drx-ripple-delete',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Delete a clip and close the gap (ripple delete) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'ripple delete', 'remove clip', 'close gap', 'delete and shift', 'remove gap', 'pull up', 'cut out section'],
    content: `To remove a clip and pull everything after it left so there's no gap:
1. On the "Edit" page, click the clip in the timeline to select it.
2. Right-click it and choose "Ripple Delete" (or select it and press Shift+Delete).
3. The clip is removed and the following clips slide over to fill the gap.
4. To remove just part of a clip, mark In (I) and Out (O) across the section first, then ripple delete.
5. Plain Delete/Backspace instead leaves an empty gap (a "lift") — use that when you want to keep timing.`,
  },
  {
    id: 'drx-jl-cut',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Make a J-cut or L-cut (split audio and video edit)',
    keywords: ['davinci', 'resolve', 'j cut', 'l cut', 'split edit', 'audio leads', 'overlap audio', 'separate audio video', 'roll audio under'],
    content: `A J-cut lets the next clip's audio start before its picture (L-cut is the reverse):
1. On the "Edit" page, unlink so you can move audio and video separately: click the "Linked Selection" button in the toolbar to turn it off (or hold Alt while dragging).
2. Drag the audio edit point of the clip independently from the video edit point.
3. For a J-cut, extend the incoming clip's audio to the left so you hear it before you see it.
4. For an L-cut, extend the outgoing clip's audio to the right so it continues under the next shot.
5. Turn Linked Selection back on when you're done so clips move together again.`,
  },
  {
    id: 'drx-freeze-frame',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Create a freeze frame (hold a still) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'freeze frame', 'hold frame', 'still', 'pause motion', 'stop on a frame'],
    content: `To freeze on a single frame:
1. On the "Edit" page, move the playhead to the exact frame you want to hold.
2. Right-click the clip and choose "Change Clip Speed", then tick "Freeze Frame" (or press Shift+R with the playhead parked).
3. The whole clip becomes a still of that frame.
4. To freeze only part of a clip, blade it (B) before and after the section first, then freeze the middle piece.
5. Drag the frozen clip's edge to set how long the hold lasts.`,
  },
  {
    id: 'drx-reverse-clip',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Play a clip in reverse in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'reverse', 'backwards', 'play backward', 'rewind effect', 'reverse speed'],
    content: `To reverse a clip:
1. On the "Edit" page, right-click the clip in the timeline.
2. Choose "Change Clip Speed".
3. Tick "Reverse Speed" and click "Change".
4. The clip now plays backwards; adjust the speed percentage in the same dialog if you also want it faster or slower.
5. Alternatively open Retime Controls (Ctrl+R), click the speed arrow at the bottom of the clip, and pick "Reverse Segment".`,
  },
  {
    id: 'drx-speed-ramp',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Create a speed ramp (gradual slow/fast motion) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'speed ramp', 'retime', 'ramp speed', 'gradual slow motion', 'time ramp', 'ease speed', 'speed up gradually'],
    content: `To smoothly ramp from normal to slow (or fast) motion:
1. On the "Edit" page, select the clip and press Ctrl+R to show Retime Controls.
2. A speed bar appears under the clip. Click the small arrow at the bottom and choose "Add Speed Point" where you want the speed to change.
3. Drag the white handle between speed points up to speed up or down to slow down that segment.
4. Open the "Retime Curve" (same arrow menu) and switch the points to "Smooth" so the change eases in/out instead of jumping.
5. Set "Retime Process" to "Optical Flow" for the smoothest slowed frames.`,
  },
  {
    id: 'drx-insert-overwrite',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Insert, overwrite, append and place-on-top edits in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'insert', 'overwrite', 'append', 'place on top', 'three point edit', 'add clip to timeline', 'edit functions'],
    shortcut: 'F9 insert / F10 overwrite / F11 replace / F12 place on top / Shift+F12 append',
    content: `The core ways to add a source clip to the timeline:
1. Set In/Out on the source (I and O) and park the playhead where you want it on the timeline.
2. Insert (F9): drops the clip in and pushes existing clips to the right.
3. Overwrite (F10): drops the clip on top, replacing whatever is under it.
4. Replace (F11): swaps the clip under the playhead with the source, matching its length.
5. Place on Top (F12): adds the clip on the track above (great for B-roll and PiP).
6. Append (Shift+F12): adds the clip to the very end of the timeline.`,
  },
  {
    id: 'drx-markers',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Add markers and notes in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'marker', 'markers', 'note', 'comment', 'bookmark', 'flag', 'tag timeline'],
    shortcut: 'M',
    content: `Markers leave coloured notes on the timeline or a clip:
1. Park the playhead where you want the marker.
2. Press M to drop a marker on the timeline (or on a selected clip).
3. Press M a second time (or double-click the marker) to open it and type a note, change its colour, or set a duration.
4. See and jump between all markers in the "Index" panel (top-left) on the Edit page.
5. Markers also appear on the Color page and export as chapters or to the timeline, which is handy for review notes.`,
  },
  {
    id: 'drx-adjustment-clip',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Apply one effect or grade across many clips (Adjustment Clip)',
    keywords: ['davinci', 'resolve', 'adjustment clip', 'adjustment layer', 'effect on multiple clips', 'global effect', 'overlay effect', 'grade everything'],
    content: `An Adjustment Clip applies effects to every clip beneath it:
1. On the "Edit" page open the "Effects" panel, go to Toolbox > Effects and find "Adjustment Clip".
2. Drag it onto an empty upper track (e.g. V2) above the clips you want to affect.
3. Stretch it to cover the range you want.
4. Select it and add effects, ResolveFX, or a grade in the Inspector/Color page — they affect all clips below it.
5. Use it for a consistent look, a vignette, or film grain across a whole sequence without grading each clip.`,
  },
  {
    id: 'drx-compound-clip',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Group clips into a Compound Clip in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'compound clip', 'group clips', 'nest', 'combine clips', 'merge into one', 'pre-compose'],
    content: `A Compound Clip bundles several clips into one for tidy editing or grading:
1. On the "Edit" page, select the clips (and their audio) in the timeline.
2. Right-click the selection and choose "New Compound Clip".
3. Name it; it now behaves as a single clip you can move, grade, or add effects to as a whole.
4. Double-click the compound clip to open it and edit the contents; close the tab to return.
5. Right-click > "Decompose in Place" to break it back into individual clips.`,
  },
  {
    id: 'drx-transform-pip',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Resize, reposition or make picture-in-picture in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'resize clip', 'reposition', 'picture in picture', 'pip', 'transform', 'scale', 'shrink video', 'move video', 'zoom in'],
    content: `To scale or move the picture (including picture-in-picture):
1. On the "Edit" page, select the clip and open the Inspector (top-right).
2. In the "Transform" section, change "Zoom" to resize and "Position" to move it in the frame.
3. For picture-in-picture, put the smaller clip on the track above (V2), shrink its Zoom, and move it into a corner.
4. You can also drag the on-screen handles: click the transform icon under the viewer to get draggable corners.
5. Add keyframes (the diamond icons) if you want the size or position to animate.`,
  },
  {
    id: 'drx-crop',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Crop a clip in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'crop', 'trim edges', 'cut sides', 'remove black bars', 'mask edges'],
    content: `To crop the edges of a clip:
1. On the "Edit" page, select the clip and open the Inspector.
2. Open the "Cropping" section.
3. Drag the Left, Right, Top and Bottom sliders to cut in from each edge.
4. Add "Softness" if you want the cropped edge to fade rather than be hard.
5. To then enlarge what's left so it fills the frame, use the Transform > Zoom control.`,
  },
  {
    id: 'drx-dynamic-zoom',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Add a Ken Burns slow zoom (Dynamic Zoom) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'dynamic zoom', 'ken burns', 'slow zoom', 'push in', 'pan photo', 'zoom on still', 'subtle zoom'],
    content: `Dynamic Zoom is the quickest way to add a slow push-in or pan:
1. On the "Edit" page, select the clip and open the Inspector.
2. Turn on "Dynamic Zoom".
3. Under the viewer, switch the on-screen control to "Dynamic Zoom" — a green box (start) and red box (end) appear.
4. Size and position the green and red boxes to set where the move begins and ends.
5. Set "Ease" (in/out) in the Inspector for a smooth start and stop, then play back.`,
  },
  {
    id: 'drx-add-track',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Add or remove video and audio tracks in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'add track', 'new track', 'video track', 'audio track', 'delete track', 'more layers', 'v2 a2'],
    content: `To add tracks for B-roll, titles or extra audio:
1. On the "Edit" page, right-click the grey track-header area on the left of the timeline.
2. Choose "Add Track" (video or audio), or "Add Tracks…" to add several at once.
3. To remove an empty track, right-click its header and choose "Delete Track".
4. Drag the line between track headers to make a track taller or shorter.
5. The Timeline menu > "Add Track" does the same thing from the menu bar.`,
  },
  {
    id: 'drx-paste-attributes',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Copy effects/size/speed from one clip to others (Paste Attributes)',
    keywords: ['davinci', 'resolve', 'paste attributes', 'copy effects', 'copy settings', 'apply to all', 'copy transform', 'duplicate look'],
    content: `To reuse one clip's settings on others:
1. On the "Edit" page, click the clip that already looks right and press Ctrl+C.
2. Select the clip or clips you want to copy the settings to.
3. Right-click the selection and choose "Paste Attributes".
4. Tick which things to copy — Transform, Cropping, Dynamic Zoom, Composite, retime/speed, plugins, etc.
5. Click "Apply". Only the chosen attributes are pasted, not the footage.`,
  },

  // ════════════════════════ COLOR PAGE ════════════════════════
  {
    id: 'drx-white-balance',
    app: 'DaVinci Resolve',
    page: 'Color',
    title: 'Fix white balance / a colour cast in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'white balance', 'color cast', 'too blue', 'too orange', 'temperature', 'tint', 'correct color', 'auto balance'],
    content: `To remove a colour cast (e.g. footage too warm or too blue):
1. Go to the "Color" page and select the clip.
2. Quick way: in the "Primaries" palette there's a white-balance eyedropper — click it, then click something that should be neutral white or grey in the image.
3. Manual way: drag the "Temp" slider (warm/cool) and "Tint" slider (green/magenta) under the colour wheels until whites look neutral.
4. Check the Parade scope: balanced footage has the red, green and blue traces roughly level in the whites.
5. Use the Offset wheel for an overall push if one channel is still off.`,
  },
  {
    id: 'drx-curves',
    app: 'DaVinci Resolve',
    page: 'Color',
    title: 'Use Curves for contrast and colour in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'curves', 'custom curve', 'contrast', 'hue vs hue', 'hue vs sat', 'luminance curve', 's curve'],
    content: `Curves give precise control over tone and colour:
1. On the "Color" page open the "Curves" palette (the curve icon).
2. The default Custom curve: drag the line up to brighten, down to darken. Pull a gentle S-shape for more contrast (lift highlights, drop shadows).
3. Click a channel (R/G/B) to colour-grade just that channel.
4. Use "Hue vs Hue" to shift one colour (e.g. make a sky more cyan), "Hue vs Sat" to mute or boost a colour, and "Lum vs Sat" to desaturate shadows.
5. Hold and drag points; right-click a point to delete it.`,
  },
  {
    id: 'drx-hsl-qualifier',
    app: 'DaVinci Resolve',
    page: 'Color',
    title: 'Change one specific colour (HSL Qualifier secondary) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'qualifier', 'hsl', 'isolate color', 'secondary', 'select a color', 'change one color', 'key a color'],
    content: `To adjust only one colour (a "secondary" correction):
1. On the "Color" page, add a serial node (Alt+S) so the change is isolated.
2. Open the "Qualifier" palette and click the eyedropper, then click the colour in the image you want to target.
3. Widen/narrow the Hue, Sat and Luma ranges to clean up the selection; turn on the highlight (the grey/colour overlay) to see what's selected.
4. Raise "Blur" softness so edges aren't jagged.
5. Now grade with the wheels — only the qualified colour changes. Add a Power Window to limit it to one area if needed.`,
  },
  {
    id: 'drx-power-window',
    app: 'DaVinci Resolve',
    page: 'Color',
    title: 'Grade part of the frame with a Power Window + tracking',
    keywords: ['davinci', 'resolve', 'power window', 'mask', 'vignette', 'selective', 'darken background', 'brighten face', 'tracker', 'follow subject'],
    content: `A Power Window grades only a region, and the tracker makes it follow motion:
1. On the "Color" page add a serial node (Alt+S).
2. Open the "Window" palette and click a shape (circle, square, or pen for custom). It appears on the image; size and position it.
3. Grade with the wheels — only inside the window changes (click "invert" to affect outside instead).
4. To make it follow a moving subject, open the "Tracker" palette and press the forward-track (play) button.
5. Soften the window edge so the adjustment blends in.`,
  },
  {
    id: 'drx-nodes',
    app: 'DaVinci Resolve',
    page: 'Color',
    title: 'Work with nodes (serial, parallel, layer) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'nodes', 'node editor', 'serial node', 'parallel node', 'layer node', 'add node', 'grading structure'],
    shortcut: 'Alt+S serial node',
    content: `Nodes are stacked adjustments in the Color page node editor (top-right):
1. Each node is one correction. Add a serial node (in line, after the current one) with Alt+S.
2. Add a parallel node with Alt+P to blend two corrections evenly; a layer node (Alt+L) stacks them with the top one on top.
3. Click a node to select it; its grade is what the wheels/curves affect.
4. Press Ctrl+D to toggle a node on/off to compare before and after.
5. Drag from a node's output to another to rewire; name nodes (right-click > Node Label) to stay organised.`,
  },
  {
    id: 'drx-lut',
    app: 'DaVinci Resolve',
    page: 'Color',
    title: 'Apply a LUT in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'lut', 'look up table', 'apply lut', 'film look', 'convert log', 'cube file', 'install lut'],
    content: `To apply a LUT (a one-click look or a log-to-Rec709 conversion):
1. On the "Color" page, select the clip and add a node (Alt+S) for the LUT.
2. Right-click the node and choose "LUTs" > pick one, or open the "LUTs" panel on the left and drag a LUT onto the node.
3. To add your own .cube LUTs: put them in Resolve's LUT folder, then in Project Settings > Color Management click "Open LUT Folder"/"Update Lists" so they appear.
4. Place a creative LUT on its own node after your corrections so you can dial it back with the node's key output (gain).
5. For log footage, apply the matching conversion LUT first, then grade.`,
  },
  {
    id: 'drx-scopes',
    app: 'DaVinci Resolve',
    page: 'Color',
    title: 'Read the video scopes (waveform, parade, vectorscope)',
    keywords: ['davinci', 'resolve', 'scopes', 'waveform', 'parade', 'vectorscope', 'histogram', 'exposure', 'broadcast safe', 'read levels'],
    content: `Scopes show your image objectively, which is more reliable than your eye:
1. On the "Color" page, click the scopes icon (bottom-right) to open them.
2. Waveform = brightness from 0 (black) to 1023 (white) — keep detail off the floor and ceiling.
3. RGB Parade = the red, green, blue channels side by side; line up the bottoms (blacks) and tops (whites) to neutralise casts.
4. Vectorscope = hue and saturation; the centre is no colour, the little boxes are the primary colours. The line toward the upper-left is the skin-tone indicator.
5. Histogram = how many pixels are at each brightness. Grade until the scopes look balanced, not just the picture.`,
  },
  {
    id: 'drx-shot-match',
    app: 'DaVinci Resolve',
    page: 'Color',
    title: 'Match the colour of two shots in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'shot match', 'color match', 'match clips', 'consistent look', 'make shots look the same', 'balance shots'],
    content: `To make different shots match:
1. On the "Color" page, grade your best "hero" clip first.
2. Quick auto-match: right-click the clip you want to fix and choose "Shot Match to this Clip", picking the hero clip — Resolve analyses both and matches them.
3. Then fine-tune by eye using the wheels while watching the Parade scope against the hero.
4. To copy a finished grade exactly, select the source clip, then middle-mouse-click the target clip (or use the Gallery stills).
5. Group similar clips (right-click > Add into a new group) to grade them together.`,
  },
  {
    id: 'drx-denoise',
    app: 'DaVinci Resolve',
    page: 'Color',
    tier: 'Studio',
    title: 'Reduce video noise / grain in DaVinci Resolve (Studio)',
    keywords: ['davinci', 'resolve', 'noise reduction', 'denoise', 'grain', 'grainy', 'low light noise', 'temporal', 'spatial', 'clean image'],
    content: `Video noise reduction lives on the Color page and needs Resolve Studio:
1. On the "Color" page, select the clip and add a node (Alt+S).
2. Open the "Motion Effects" palette.
3. Use "Temporal NR" first (it averages across frames) — raise frames to 2–3 and increase Luma/Chroma threshold gently.
4. Add a little "Spatial NR" for remaining fine grain; don't overdo it or the image goes plasticky.
5. Watch a zoomed area while adjusting. The free version doesn't include NR — use a lower ISO when shooting instead.`,
  },
  {
    id: 'drx-magic-mask',
    app: 'DaVinci Resolve',
    page: 'Color',
    tier: 'Studio',
    title: 'Isolate a person or object automatically (Magic Mask, Studio)',
    keywords: ['davinci', 'resolve', 'magic mask', 'isolate person', 'select object', 'auto mask', 'cut out', 'rotoscope', 'ai mask'],
    content: `Magic Mask uses AI to track and isolate a subject (Resolve Studio):
1. On the "Color" page add a node (Alt+S).
2. Open the "Magic Mask" palette and choose "Person" (or Object).
3. Draw a stroke down the subject; Resolve detects them.
4. Click the forward-track button so the mask follows them through the shot.
5. Now grade — only the masked subject changes (or invert to grade the background). Refine with the brush if the edge slips.`,
  },
  {
    id: 'drx-copy-grade',
    app: 'DaVinci Resolve',
    page: 'Color',
    title: 'Copy a grade to other clips and grab stills in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'copy grade', 'apply grade', 'grab still', 'gallery', 'paste grade', 'same look', 'reuse grade'],
    content: `To reuse a grade across clips:
1. On the "Color" page, grade one clip.
2. Save a reference: right-click the viewer and choose "Grab Still" (it goes to the Gallery, top-left).
3. To apply that look to another clip, select the clip, then right-click the still and choose "Apply Grade".
4. Fast method: click the graded clip in the lower thumbnail strip, then middle-mouse-click another clip to copy the grade onto it.
5. For many clips at once, select them all and use Apply Grade — then tweak white balance per clip.`,
  },
  {
    id: 'drx-skin-tone',
    app: 'DaVinci Resolve',
    page: 'Color',
    title: 'Fix skin tones in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'skin tone', 'face color', 'skin too red', 'natural skin', 'complexion', 'skin tone line'],
    content: `To make skin look natural:
1. On the "Color" page open the Vectorscope; there's a diagonal "skin tone" line in the upper-left.
2. Add a node (Alt+S) and use the HSL Qualifier to select just the skin (eyedropper on the face, refine the range).
3. Watch the vectorscope: nudge the hue (with the node's wheels or Hue vs Hue curve) so the skin trace sits along that skin-tone line.
4. Avoid over-saturating; reduce saturation slightly if cheeks look too red.
5. Use a Power Window tracked to the face if the qualifier also grabs similar background colours.`,
  },
  {
    id: 'drx-color-warper',
    app: 'DaVinci Resolve',
    page: 'Color',
    title: 'Push specific colours with the Color Warper in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'color warper', 'warper', 'hue saturation grid', 'shift colors', 'creative color', 'teal orange'],
    content: `The Color Warper is a fast, visual way to bend colours:
1. On the "Color" page add a node (Alt+S) and open the "Color Warper" palette.
2. The Hue-Saturation grid maps the colour wheel. Drag a grid point to push that colour toward another hue or change its saturation.
3. For example, drag the orange area toward warmer skin, or pull the sky toward teal.
4. The Chroma-Luminance tab lets you change brightness per colour.
5. Hold to grab a whole region of the mesh for broad shifts; small drags keep it subtle.`,
  },

  // ════════════════════════ FAIRLIGHT (AUDIO) ════════════════════════
  {
    id: 'drx-normalize',
    app: 'DaVinci Resolve',
    page: 'Fairlight',
    title: 'Even out / normalize audio levels in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'normalize', 'audio levels', 'too quiet', 'too loud', 'match volume', 'consistent volume', 'loudness', 'gain'],
    content: `To get clips to a consistent volume:
1. Go to the "Fairlight" page (or select audio clips on the Edit page).
2. Select the audio clips you want to match.
3. Right-click and choose "Normalize Audio Levels".
4. Pick a standard: "Loudness" with a target around -14 LUFS for YouTube, or a Sample Peak target like -3 dB.
5. Set "Relative" to keep the balance between selected clips, or "Independent" to bring each to the same level.
6. Click Normalize; then ride the track fader for fine adjustments.`,
  },
  {
    id: 'drx-eq-voice',
    app: 'DaVinci Resolve',
    page: 'Fairlight',
    title: 'Make a voice clearer with EQ in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'eq', 'equalizer', 'voice clarity', 'muddy audio', 'boomy', 'tinny', 'clear voice', 'sweeten dialogue'],
    content: `To clean up dialogue with EQ:
1. On the "Fairlight" page, select the clip or the track.
2. Open the Inspector (clip EQ) or the channel strip EQ in the Mixer (the four-band curve).
3. Roll off the very low rumble: pull the low band down below ~80 Hz.
4. Cut "mud" with a gentle dip around 200–400 Hz if the voice sounds boomy.
5. Add a little "air"/clarity with a small boost around 5–8 kHz.
6. Make small moves (a few dB); A/B with the bypass button.`,
  },
  {
    id: 'drx-compressor',
    app: 'DaVinci Resolve',
    page: 'Fairlight',
    title: 'Smooth out loud and quiet parts (compressor) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'compressor', 'dynamics', 'even volume', 'loud quiet', 'control peaks', 'consistent level', 'tame audio'],
    content: `A compressor narrows the gap between loud and quiet:
1. On the "Fairlight" page open the Mixer (top-right toggle).
2. On the voice channel, click the "Dynamics" area at the top of the strip.
3. Turn on "Compressor". Set Threshold so it only acts on the louder parts (a few dB of gain reduction on peaks).
4. Use a Ratio around 2:1–4:1, medium Attack, fast-ish Release.
5. Raise "Make Up" gain to bring the overall level back up.
6. The clip should sound steadier without pumping.`,
  },
  {
    id: 'drx-voice-isolation',
    app: 'DaVinci Resolve',
    page: 'Fairlight',
    tier: 'Studio',
    title: 'Remove background noise with Voice Isolation (Studio)',
    keywords: ['davinci', 'resolve', 'voice isolation', 'remove background', 'clean dialogue', 'ai noise removal', 'noisy audio', 'street noise', 'isolate voice'],
    content: `Voice Isolation uses AI to pull a voice out of noise (Resolve Studio):
1. On the "Fairlight" page select the dialogue clip or track.
2. Open the Inspector; turn on "Voice Isolation" (or add the "Voice Isolation" Fairlight FX from the Effects library).
3. Raise the "Amount" until the background drops away, but back off if the voice starts sounding underwater.
4. Play back the noisiest section to judge it.
5. The free version doesn't have this — use the manual "Noise Reduction" Fairlight FX with a learned noise profile instead.`,
  },
  {
    id: 'drx-music-ducking',
    app: 'DaVinci Resolve',
    page: 'Fairlight',
    title: 'Lower music automatically under a voice (ducking) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'ducking', 'duck music', 'music under voice', 'lower background music', 'sidechain', 'auto lower music'],
    content: `To dip the music whenever someone talks:
1. Simple manual way: on the music track, use the volume line (rubber band) and drag points down under the dialogue, with smooth ramps in and out.
2. Automatic way: put a "Compressor" on the music channel in the Mixer and enable its Sidechain.
3. Route the dialogue bus into the compressor's sidechain input so the voice triggers the music to duck.
4. Set Threshold/Ratio so the music drops a few dB when the voice is present and returns when it stops.
5. Listen through and adjust the Release so the music comes back naturally.`,
  },

  // ════════════════════════ FUSION (VFX/COMPOSITING) ════════════════════════
  {
    id: 'drx-fusion-basics',
    app: 'DaVinci Resolve',
    page: 'Fusion',
    title: 'Get started with Fusion nodes in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'fusion', 'nodes', 'compositing', 'vfx', 'merge node', 'mediain', 'mediaout', 'visual effects'],
    content: `Fusion is Resolve's node-based effects and compositing page:
1. Select a clip on the Edit/Cut page, then click the "Fusion" tab. You start with two nodes: MediaIn1 (your clip) and MediaOut1 (what goes back to the timeline).
2. The flow runs left to right. To insert an effect, select MediaIn1 then add a tool (Shift+Spacebar opens the tool search) — it drops between the nodes.
3. To combine two images, add a "Merge" node and connect a background to its gold input and a foreground to the green input.
4. Drag from a node's output square to another node's input to wire them.
5. Click a node and press "1" or "2" to view it in the left/right viewer.`,
  },
  {
    id: 'drx-green-screen',
    app: 'DaVinci Resolve',
    page: 'Fusion',
    title: 'Key out a green screen in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'green screen', 'chroma key', 'keying', 'remove background', 'delta keyer', 'composite', 'replace background'],
    content: `To remove a green/blue screen and put a new background behind:
1. Select the green-screen clip and open the "Fusion" page.
2. Add a "Delta Keyer" node between MediaIn1 and MediaOut1.
3. In the Inspector, click the eyedropper and drag across the green area to pull the key.
4. Refine the matte: adjust Gain/Threshold and view the alpha (matte) to get clean edges; use the "Matte" controls to fill holes and tighten edges.
5. Add a "Merge" node: connect your new background to the background input and the keyed person to the foreground to composite them.
6. (On the Edit/Color page you can instead use the 3D Keyer in the Color page for a quick key.)`,
  },
  {
    id: 'drx-animated-title',
    app: 'DaVinci Resolve',
    page: 'Edit',
    title: 'Create an animated title or lower third in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'animated title', 'lower third', 'text animation', 'text plus', 'text+', 'intro title', 'titles', 'moving text'],
    content: `For titles, "Text+" is the powerful option (it can animate and is gradable):
1. On the "Edit" page open Effects > Titles. Drag "Text+" onto a track above your video.
2. Select it and type your words in the Inspector; set font, size, colour, and position there.
3. To animate (e.g. fade or slide in), use the keyframe diamonds in the Inspector on Position or the "Settings" opacity, or open the clip in Fusion for full control.
4. For ready-made motion, browse Effects > Titles for built-in animated templates and Fusion title presets.
5. Lower thirds: use a "Lower Third" template, or build one with Text+ plus a shape, placed in the lower-left.`,
  },

  // ════════════════════════ DELIVER (EXPORT) ════════════════════════
  {
    id: 'drx-export-youtube',
    app: 'DaVinci Resolve',
    page: 'Deliver',
    title: 'Export a video for YouTube / social media in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'export youtube', 'upload', 'social media', 'instagram', 'mp4 export', 'h264', 'render for web', 'share video'],
    content: `To export a finished video for YouTube or social:
1. Click the "Deliver" tab (rocket icon) at the bottom.
2. In the top-left preset bar pick "YouTube" (or "Vimeo"); it sets MP4 / H.264 automatically.
3. Set the Filename and the Location (click Browse).
4. Check Resolution and Frame Rate match your timeline (e.g. 1920x1080, 24/30fps).
5. Click "Add to Render Queue", then "Render All" on the right.
6. For vertical/social, set a matching resolution (e.g. 1080x1920) in Custom export.`,
  },
  {
    id: 'drx-export-prores',
    app: 'DaVinci Resolve',
    page: 'Deliver',
    title: 'Export a high-quality master (ProRes / DNxHR) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'prores', 'dnxhr', 'master', 'high quality export', 'mezzanine', 'archive', 'best quality render'],
    content: `For an edit master or to hand off to someone else:
1. On the "Deliver" page choose "Custom Export".
2. Set Format to "QuickTime" and Codec to "Apple ProRes" (e.g. ProRes 422 HQ), or use "MXF OP1A" with "DNxHR HQ".
3. Keep the resolution and frame rate the same as your timeline.
4. In the Audio tab use Linear PCM.
5. Add to Render Queue and Render All. These files are large but near-lossless — great as a master you can re-encode later.`,
  },
  {
    id: 'drx-render-range',
    app: 'DaVinci Resolve',
    page: 'Deliver',
    title: 'Render only part of the timeline or each clip separately',
    keywords: ['davinci', 'resolve', 'render range', 'export part', 'in out export', 'individual clips', 'single clip', 'render selection', 'batch export'],
    content: `To control what gets rendered:
1. On the "Deliver" page, at the top of Render Settings choose "Single clip" (one file for the whole timeline) or "Individual clips" (a separate file per clip).
2. To export just a section, set the render range: in the timeline at the bottom of Deliver, mark In (I) and Out (O), then set the dropdown to "In/Out Range" instead of "Entire Timeline".
3. Name the file and choose the location.
4. Add to Render Queue; each job shows its range.
5. Click Render All to process the queue.`,
  },
  {
    id: 'drx-export-audio-only',
    app: 'DaVinci Resolve',
    page: 'Deliver',
    title: 'Export audio only (no video) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'export audio', 'audio only', 'wav', 'mp3', 'extract audio', 'no video', 'sound export', 'podcast'],
    content: `To export just the sound:
1. On the "Deliver" page choose "Custom Export".
2. In the "Video" tab, untick "Export Video".
3. In the "Audio" tab, tick "Export Audio", set Codec to "Linear PCM" for WAV (or choose MP3/AAC) and the sample rate (48 kHz is standard).
4. Set filename and location.
5. Add to Render Queue and Render All — you'll get an audio file with no picture.`,
  },
  {
    id: 'drx-export-still',
    app: 'DaVinci Resolve',
    page: 'Deliver',
    title: 'Export a single still frame from a video in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'export still', 'screenshot', 'single frame', 'grab frame', 'jpeg', 'png', 'thumbnail', 'save frame'],
    content: `To save one frame as an image:
1. Quickest: on the Edit or Color page, park the playhead on the frame, right-click the viewer and choose "Grab Still" (it lands in the Color page Gallery). Right-click the still in the Gallery > "Export" and pick PNG/JPEG/TIFF.
2. Or on the "Deliver" page, set the render range to a single frame (mark In and Out on the same frame), set Format to TIFF/JPEG/PNG, and Render.
3. Choose the location and render — you get one image file at full resolution.`,
  },

  // ════════════════════════ PROJECT / SETTINGS ════════════════════════
  {
    id: 'drx-project-settings',
    app: 'DaVinci Resolve',
    page: 'Project',
    title: 'Set timeline resolution and frame rate in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'project settings', 'timeline resolution', 'frame rate', '1080p', '4k', 'fps', 'aspect ratio', 'sequence settings'],
    content: `To set your project's resolution and frame rate:
1. Click the gear icon (Project Settings) at the bottom-right.
2. Under "Master Settings" set "Timeline Resolution" (e.g. 1920x1080 HD or 3840x2160 UHD).
3. Set "Timeline Frame Rate" (e.g. 24, 25, 30) — IMPORTANT: set this BEFORE importing media; it locks once clips are added to the project.
4. "Playback Frame Rate" should match.
5. Click Save. For a vertical video, set a portrait resolution like 1080x1920.`,
  },
  {
    id: 'drx-color-management',
    app: 'DaVinci Resolve',
    page: 'Project',
    title: 'Set up colour management (RCM) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'color management', 'rcm', 'color science', 'aces', 'davinci wide gamut', 'log footage', 'rec709', 'washed out'],
    content: `Colour management makes log/raw footage look right automatically:
1. Open Project Settings (gear) > "Color Management".
2. Set "Color Science" to "DaVinci YRGB Color Managed".
3. Set the "Output Color Space" to "Rec.709 Gamma 2.4" for normal delivery.
4. For input, leave it on Automatic, or set each clip's Input Color Space by right-clicking it on the Color page.
5. Save — your footage is now mapped into a consistent space, so log clips no longer look flat/washed out before grading.`,
  },
  {
    id: 'drx-cache-clear',
    app: 'DaVinci Resolve',
    page: 'Project',
    title: 'Set the cache location and clear cache in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'cache', 'clear cache', 'cache location', 'disk full', 'render cache files', 'proxy location', 'free up space'],
    content: `To manage Resolve's cache and proxy files:
1. Project Settings (gear) > "Master Settings" > scroll to "Working Folders".
2. Set the "CacheClip" and proxy folders to a fast drive with free space.
3. To clear old cache: menu "Playback" > "Delete Render Cache" > "All".
4. Optimized/proxy media: Media Pool right-click > "Delete Optimized Media".
5. This is the main fix for a filling-up disk and for stale cache causing glitches.`,
  },
  {
    id: 'drx-project-archive',
    app: 'DaVinci Resolve',
    page: 'Project',
    title: 'Back up or move a project with all its media (Project Archive)',
    keywords: ['davinci', 'resolve', 'backup project', 'archive', 'move project', 'transfer', 'collect media', 'dra', 'export project', 'consolidate'],
    content: `To bundle a project together with its footage for backup or moving to another computer:
1. Go to the Project Manager (the home icon, top-right of the editing pages).
2. Right-click the project and choose "Export Project Archive (.dra)".
3. Resolve copies the project plus all media into one .dra folder.
4. On the other machine, right-click in the Project Manager and "Restore Project Archive".
5. For just the project (no media), use "Export Project" (.drp) instead — smaller, but it relies on the media already being present.`,
  },
  {
    id: 'drx-customize-shortcuts',
    app: 'DaVinci Resolve',
    page: 'Project',
    title: 'Customize keyboard shortcuts in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'customize shortcuts', 'keyboard customization', 'remap keys', 'premiere keyboard', 'change hotkeys', 'keyboard preset'],
    content: `To change or remap keyboard shortcuts:
1. Open the "DaVinci Resolve" menu (top-left) > "Keyboard Customization".
2. At the top-right you can load a preset — e.g. "Premiere Pro" or "Final Cut Pro 7" if you're switching from those.
3. Search for a command, click its key field, and press the new key combo to assign it.
4. Save as your own preset so it survives updates.
5. Close to apply. This is the fastest way to feel at home if you came from another editor.`,
  },

  // ════════════════════════ TROUBLESHOOTING ════════════════════════
  {
    id: 'drx-ts-laggy',
    app: 'DaVinci Resolve',
    page: 'Edit',
    kind: 'troubleshoot',
    title: 'Fix laggy, choppy or stuttering playback in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'laggy', 'lag', 'choppy', 'stutter', 'stuttering', 'slow playback', 'dropped frames', 'jittery', 'not smooth', 'playback slow'],
    content: `If playback stutters or drops frames:
1. Lower the timeline playback resolution: Playback menu > "Timeline Proxy Mode" > "Half" or "Quarter".
2. Generate proxies/optimized media: select clips in the Media Pool, right-click > "Generate Optimized Media", then Playback > "Use Optimized Media if Available".
3. Turn on Render Cache: Playback > "Render Cache" > "Smart" so effects pre-render in the background (wait for the red bar above the timeline to turn blue).
4. Heavy 4K/H.265 footage is hard to decode — proxies are the real fix.
5. Close other apps, and make sure Resolve is using your dedicated GPU (Project Settings if needed).`,
  },
  {
    id: 'drx-ts-no-audio-export',
    app: 'DaVinci Resolve',
    page: 'Deliver',
    kind: 'troubleshoot',
    title: 'Exported video has no sound — fix in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'no audio export', 'no sound', 'export silent', 'missing audio', 'render no sound', 'video has no audio'],
    content: `If your rendered file plays with no audio:
1. On the "Deliver" page open the "Audio" tab in Render Settings and make sure "Export Audio" is ticked.
2. Set "Audio Codec" (e.g. AAC for MP4, or Linear PCM) and "Output Track" to the main mix (Bus 1).
3. Back in the timeline, check no audio track is muted (M on the track header) and another track isn't soloed.
4. Make sure your audio is actually on an audio track and reaching the main bus (check the Fairlight mixer meters move).
5. Re-render. If a player still shows no sound, try VLC to rule out the player.`,
  },
  {
    id: 'drx-ts-out-of-sync',
    app: 'DaVinci Resolve',
    page: 'Edit',
    kind: 'troubleshoot',
    title: 'Audio drifts out of sync in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'out of sync', 'audio sync', 'lip sync', 'drift', 'audio ahead', 'audio behind', 'desync', 'phone footage sync'],
    content: `If audio slowly drifts out of sync (common with phone/screen-recording footage):
1. The usual cause is "variable frame rate" (VFR) footage from phones or game/screen recorders.
2. Fix it by transcoding the clip to a constant frame rate before editing (e.g. with the free Shutter Encoder or HandBrake), then re-import.
3. Also check the clip's frame rate matches the timeline: Media page > right-click clip > "Clip Attributes" > Video.
4. If only a single edit point drifts, it may be a slipped clip — re-sync that clip.
5. Setting the project frame rate correctly BEFORE importing prevents most of this.`,
  },
  {
    id: 'drx-ts-export-fails',
    app: 'DaVinci Resolve',
    page: 'Deliver',
    kind: 'troubleshoot',
    title: 'Render keeps stopping or failing in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'render failed', 'export fails', 'render stops', 'render error', 'export crashes', 'cannot render', 'render incomplete'],
    content: `If a render errors out or stops partway:
1. Update your GPU driver — outdated drivers are the most common cause.
2. Try a different codec/format (e.g. switch H.265 to H.264, or to ProRes/DNxHR) and render again.
3. Turn off "Use hardware acceleration" / set a different decode option, or lower the output resolution.
4. Clear the render cache (Playback > Delete Render Cache > All) and free up disk space at the output location.
5. To find a corrupt clip, render in sections using In/Out ranges until you isolate the spot that fails, then replace or re-transcode that clip.`,
  },
  {
    id: 'drx-ts-cant-change-fps',
    app: 'DaVinci Resolve',
    page: 'Project',
    kind: 'troubleshoot',
    title: "Can't change the frame rate (it's greyed out) in DaVinci Resolve",
    keywords: ['davinci', 'resolve', 'cant change frame rate', 'frame rate greyed out', 'fps locked', 'timeline frame rate disabled', 'change fps'],
    content: `The Timeline Frame Rate locks once any media is added to the project — that's why it's greyed out:
1. To change it, you generally need a project with no media imported yet.
2. Easiest fix: create a NEW project, set the Timeline Frame Rate first in Project Settings, then import your media.
3. Or remove all clips from the Media Pool, change the rate, then re-import (fiddly).
4. Note: changing project frame rate does not re-time existing footage; plan the rate up front.
5. Individual clip playback rate can still be changed via Clip Attributes for slow-mo.`,
  },
  {
    id: 'drx-ts-fonts-missing',
    app: 'DaVinci Resolve',
    page: 'Edit',
    kind: 'troubleshoot',
    title: 'Title font is missing or wrong (Text+) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'font missing', 'text plus font', 'title font wrong', 'font not showing', 'missing font', 'text+ font'],
    content: `If a Text+ title shows the wrong font or a "font missing" warning:
1. The font used in the title isn't installed on this computer. Install the font in Windows (right-click the .ttf/.otf > Install) and restart Resolve.
2. Or select the Text+ clip and pick an installed font from the Inspector's Font menu.
3. Newly installed fonts only appear after a Resolve restart.
4. If you got the project from someone else, ask them which fonts they used and install those.
5. Avoid very obscure fonts when sharing projects across machines.`,
  },
  {
    id: 'drx-ts-crash-startup',
    app: 'DaVinci Resolve',
    page: 'Project',
    kind: 'troubleshoot',
    title: 'DaVinci Resolve crashes on launch / won\'t open',
    keywords: ['davinci', 'resolve', 'crash on startup', 'wont open', 'crashes on launch', 'black screen on open', 'freezes opening', 'will not start'],
    content: `If Resolve crashes or hangs while starting up:
1. Update your GPU driver (or roll back if a crash started right after a driver update).
2. Reset preferences: hold and use the "Reset UI Layout" and, if needed, rename the Resolve config folder so it rebuilds defaults (back it up first).
3. Disconnect extra monitors/USB devices, then relaunch.
4. Make sure your GPU meets the minimum VRAM, and that Resolve is set to the dedicated GPU, not integrated graphics.
5. Check the Blackmagic forum for your exact GPU/driver combo if it persists.`,
  },
  {
    id: 'drx-ts-gpu-memory',
    app: 'DaVinci Resolve',
    page: 'Color',
    kind: 'troubleshoot',
    title: '"GPU memory full" error in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'gpu memory full', 'out of gpu memory', 'vram', 'cuda error', 'gpu error', 'not enough memory'],
    content: `The "GPU memory is full" error means your graphics card ran out of VRAM:
1. Lower the timeline resolution while working: Playback > "Timeline Proxy Mode" > Half/Quarter.
2. Reduce heavy effects — Noise Reduction, lots of nodes, and high-res footage all eat VRAM. Use optimized media.
3. In Preferences > Memory and GPU, lower the GPU memory limit a little so the OS keeps headroom, and confirm the right GPU is selected.
4. Close other GPU-hungry apps (browsers with many tabs, games).
5. A card with more VRAM (8GB+) helps a lot for 4K and NR.`,
  },
  {
    id: 'drx-ts-cant-import',
    app: 'DaVinci Resolve',
    page: 'Media',
    kind: 'troubleshoot',
    title: "Can't import a file / unsupported format in DaVinci Resolve",
    keywords: ['davinci', 'resolve', 'cant import', 'unsupported format', 'wont import', 'file not supported', 'mp4 not importing', 'hevc', 'h265 free version', 'media not loading'],
    content: `If a clip won't import or shows no video:
1. The free version of Resolve on Windows can't decode some formats — notably H.265/HEVC and certain AAC audio.
2. Fix: transcode the file to a friendly codec (e.g. H.264 MP4, or DNxHR/ProRes) using the free Shutter Encoder or HandBrake, then import that.
3. Many phone clips are variable-frame-rate; transcoding to constant frame rate also fixes sync and import quirks.
4. Resolve Studio (paid) adds H.265 and other decoders, removing most of these limits.
5. Check the file actually plays in VLC — if VLC struggles too, the file may be corrupt.`,
  },
  {
    id: 'drx-ts-no-sound-playback',
    app: 'DaVinci Resolve',
    page: 'Fairlight',
    kind: 'troubleshoot',
    title: 'No sound during playback in DaVinci Resolve (file is fine)',
    keywords: ['davinci', 'resolve', 'no sound playback', 'cant hear audio', 'no audio monitoring', 'speakers not working', 'audio not playing', 'mute'],
    content: `If you can't hear audio while editing (but the clips have sound):
1. Check the audio output device: "DaVinci Resolve" menu > Preferences > "Video and Audio I/O" / "Audio" and pick your speakers/headphones, then restart Resolve.
2. Make sure the timeline audio track isn't muted (M on the track header) and nothing else is soloed (S).
3. On the Fairlight page, confirm the Main bus meter is moving and the monitor level isn't at zero.
4. Check Windows volume and that the right output device is default.
5. Headphones plugged in after launch sometimes need a Resolve restart to be detected.`,
  },

  // ════════════════════════ KEYBOARD SHORTCUTS ════════════════════════
  {
    id: 'drx-sc-tools',
    app: 'DaVinci Resolve',
    page: 'Edit',
    kind: 'shortcut',
    shortcut: 'A select · B blade · T trim · N snapping',
    title: 'Editing tool keyboard shortcuts in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'shortcut', 'hotkey', 'keyboard', 'blade', 'razor', 'selection tool', 'trim tool', 'snapping', 'tools'],
    content: `Core Edit-page tool shortcuts (Windows):
- A = Selection (arrow) tool
- B = Blade / razor (click a clip to cut it)
- T = Trim Edit mode
- W = Dynamic Trim mode
- N = toggle Snapping on/off
- Tip: cut at the playhead across the clip with Ctrl+\\ (Split Clip); remove with Backspace (leaves a gap) or Shift+Delete (ripple delete, closes the gap).`,
  },
  {
    id: 'drx-sc-marks',
    app: 'DaVinci Resolve',
    page: 'Edit',
    kind: 'shortcut',
    shortcut: 'I in · O out · X mark clip · M marker',
    title: 'In/Out point and marker keyboard shortcuts in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'shortcut', 'hotkey', 'mark in', 'mark out', 'in point', 'out point', 'marker', 'mark clip'],
    content: `Marking shortcuts:
- I = set In point
- O = set Out point
- X = mark the whole clip under the playhead (sets In and Out around it)
- M = add a marker at the playhead (press M again to add a note)
- Alt+X = clear In and Out points`,
  },
  {
    id: 'drx-sc-edit-functions',
    app: 'DaVinci Resolve',
    page: 'Edit',
    kind: 'shortcut',
    shortcut: 'F9 insert · F10 overwrite · F11 replace · F12 place on top · Shift+F12 append',
    title: 'Edit function keyboard shortcuts (insert/overwrite/append) in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'shortcut', 'hotkey', 'insert', 'overwrite', 'append', 'replace', 'place on top', 'edit keys'],
    content: `Adding clips to the timeline by keyboard:
- F9 = Insert edit (pushes clips right)
- F10 = Overwrite edit (replaces what's under the playhead)
- F11 = Replace edit (swaps the clip under the playhead)
- F12 = Place on Top (onto the track above)
- Shift+F12 = Append (to the end of the timeline)`,
  },
  {
    id: 'drx-sc-timeline',
    app: 'DaVinci Resolve',
    page: 'Edit',
    kind: 'shortcut',
    shortcut: 'Shift+Z fit · Ctrl+Z undo · Ctrl+Shift+Z redo · Ctrl+R retime · Ctrl+T cross dissolve',
    title: 'Timeline, undo and transition keyboard shortcuts in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'shortcut', 'hotkey', 'undo', 'redo', 'zoom to fit', 'retime', 'cross dissolve', 'add transition', 'zoom timeline'],
    content: `Timeline and common-action shortcuts:
- Shift+Z = zoom the timeline to fit the whole edit
- Ctrl+= / Ctrl+- = zoom in / out on the timeline
- Ctrl+Z = undo, Ctrl+Shift+Z = redo
- Ctrl+R = show Retime Controls (speed changes)
- Ctrl+T = apply the default cross dissolve to the selected edit`,
  },
  {
    id: 'drx-sc-playback',
    app: 'DaVinci Resolve',
    page: 'Edit',
    kind: 'shortcut',
    shortcut: 'J back · K stop · L forward · Spacebar play',
    title: 'Playback / transport keyboard shortcuts in DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'shortcut', 'hotkey', 'play', 'pause', 'jkl', 'transport', 'scrub', 'playback keys', 'fast forward'],
    content: `Transport (playback) shortcuts — the editor's left-hand keys:
- Spacebar = play / pause
- L = play forward (press again to go faster: 2x, 4x...)
- J = play backward (press again to speed up)
- K = stop; hold K and tap J or L to nudge frame by frame
- Left/Right arrows = step one frame back/forward
- Up/Down arrows = jump to the previous/next edit point`,
  },
]
