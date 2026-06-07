/**
 * Structured creative-app knowledge packs.
 *
 * Each supported app receives detailed, multi-step workflows for its core
 * actions. Dedicated packs (currently DaVinci Resolve) remain more exhaustive;
 * this catalog supplies broad, consistent depth everywhere else.
 */

import type { KnowledgeEntry } from '../rag'

interface AppProfile {
  app: string
  category: Category
  workspace: string
  assets: string
  properties: string
  exportMenu: string
}

type Category = 'raster' | 'vector' | 'video' | 'audio' | '3d' | 'design'

interface Workflow {
  id: string
  title: string
  section: string
  keywords: string[]
  steps: (p: AppProfile) => string[]
  kind?: KnowledgeEntry['kind']
}

const APPS: AppProfile[] = [
  { app: 'Blender', category: '3d', workspace: '3D Viewport', assets: 'Outliner', properties: 'Properties editor', exportMenu: 'File > Export' },
  { app: 'Cinema 4D', category: '3d', workspace: 'Viewport', assets: 'Object Manager', properties: 'Attribute Manager', exportMenu: 'File > Export' },
  { app: 'ZBrush', category: '3d', workspace: 'Canvas', assets: 'Tool palette', properties: 'Tool palette', exportMenu: 'Tool > Export' },
  { app: 'SketchUp', category: '3d', workspace: 'modeling viewport', assets: 'Outliner', properties: 'Default Tray', exportMenu: 'File > Export' },
  { app: 'Fusion 360', category: '3d', workspace: 'Design workspace', assets: 'Browser', properties: 'Inspector/dialog', exportMenu: 'File > Export' },

  { app: 'Krita', category: 'raster', workspace: 'canvas', assets: 'Layers docker', properties: 'Tool Options docker', exportMenu: 'File > Export' },
  { app: 'Adobe Photoshop', category: 'raster', workspace: 'canvas', assets: 'Layers panel', properties: 'Properties panel', exportMenu: 'File > Export > Export As' },
  { app: 'GIMP', category: 'raster', workspace: 'canvas', assets: 'Layers dock', properties: 'Tool Options dock', exportMenu: 'File > Export As' },
  { app: 'Affinity Photo', category: 'raster', workspace: 'canvas', assets: 'Layers Studio', properties: 'context toolbar', exportMenu: 'File > Export' },
  { app: 'Paint.NET', category: 'raster', workspace: 'canvas', assets: 'Layers window', properties: 'Tool options bar', exportMenu: 'File > Save As' },

  { app: 'Inkscape', category: 'vector', workspace: 'canvas', assets: 'Objects and Layers panel', properties: 'Fill and Stroke panel', exportMenu: 'File > Export' },
  { app: 'Adobe Illustrator', category: 'vector', workspace: 'artboard', assets: 'Layers panel', properties: 'Properties panel', exportMenu: 'File > Export > Export As' },
  { app: 'Affinity Designer', category: 'vector', workspace: 'canvas', assets: 'Layers Studio', properties: 'context toolbar', exportMenu: 'File > Export' },

  { app: 'Adobe Premiere Pro', category: 'video', workspace: 'timeline', assets: 'Project panel', properties: 'Effect Controls panel', exportMenu: 'File > Export > Media' },
  { app: 'Adobe After Effects', category: 'video', workspace: 'composition timeline', assets: 'Project panel', properties: 'Effect Controls panel', exportMenu: 'Composition > Add to Render Queue' },
  { app: 'Final Cut Pro', category: 'video', workspace: 'timeline', assets: 'Browser', properties: 'Inspector', exportMenu: 'File > Share' },
  { app: 'CapCut', category: 'video', workspace: 'timeline', assets: 'Media panel', properties: 'right properties panel', exportMenu: 'Export' },
  { app: 'Camtasia', category: 'video', workspace: 'timeline', assets: 'Media Bin', properties: 'Properties panel', exportMenu: 'Export' },
  { app: 'Clipchamp', category: 'video', workspace: 'timeline', assets: 'Your media panel', properties: 'property panel', exportMenu: 'Export' },

  { app: 'Audacity', category: 'audio', workspace: 'track view', assets: 'track area', properties: 'Effect settings dialog', exportMenu: 'File > Export Audio' },
  { app: 'Ableton Live', category: 'audio', workspace: 'Arrangement View', assets: 'Browser', properties: 'Device View', exportMenu: 'File > Export Audio/Video' },
  { app: 'FL Studio', category: 'audio', workspace: 'Playlist', assets: 'Browser', properties: 'Channel settings', exportMenu: 'File > Export' },
  { app: 'GarageBand', category: 'audio', workspace: 'Tracks area', assets: 'Library', properties: 'Smart Controls', exportMenu: 'Share > Export Song to Disk' },
  { app: 'Reaper', category: 'audio', workspace: 'arrange view', assets: 'Media Explorer', properties: 'FX window', exportMenu: 'File > Render' },
  { app: 'Logic Pro', category: 'audio', workspace: 'Tracks area', assets: 'Library', properties: 'Inspector', exportMenu: 'File > Bounce > Project or Section' },

  { app: 'Figma', category: 'design', workspace: 'canvas', assets: 'Layers panel', properties: 'right sidebar', exportMenu: 'Export section in the right sidebar' },
  { app: 'Canva', category: 'design', workspace: 'design canvas', assets: 'Elements/Uploads panel', properties: 'top toolbar', exportMenu: 'Share > Download' },
]

const COMMON: Workflow[] = [
  {
    id: 'new-document',
    title: 'Create and configure a new project',
    section: 'Project setup',
    keywords: ['new project', 'new document', 'create', 'setup', 'canvas', 'resolution', 'size'],
    steps: p => [
      `Open ${p.app} and choose File > New (or the visible New Project button).`,
      'Choose the intended preset, dimensions, resolution, frame rate, or sample rate before creating it.',
      `Create the project and confirm the main ${p.workspace} is visible.`,
      'Save immediately with a descriptive name in a dedicated project folder.',
      'Keep imported assets beside the project so links remain valid.',
    ],
  },
  {
    id: 'import-assets',
    title: 'Import and organize source assets',
    section: 'Assets',
    keywords: ['import', 'assets', 'media', 'files', 'organize', 'folder', 'add'],
    steps: p => [
      `Use File > Import, or drag files into the ${p.assets}.`,
      `Create folders, bins, groups, or collections in the ${p.assets} before the project grows.`,
      'Rename important assets clearly and remove accidental duplicates.',
      `Drag the asset from ${p.assets} into the ${p.workspace}.`,
      'Save and verify that linked files still load after reopening the project.',
    ],
  },
  {
    id: 'select-transform',
    title: 'Select, move, resize, and rotate an item precisely',
    section: 'Editing',
    keywords: ['select', 'move', 'resize', 'scale', 'rotate', 'transform', 'position', 'align'],
    steps: p => [
      `Select the item in the ${p.workspace} or ${p.assets}.`,
      'Activate the Move/Transform tool and use visible handles for direct manipulation.',
      `Use numeric position, size, scale, or rotation fields in the ${p.properties} when precision matters.`,
      'Use snapping, guides, or alignment controls to line it up with nearby items.',
      'Undo and retry if the transformation changed the wrong item or component.',
    ],
  },
  {
    id: 'duplicate-organize',
    title: 'Duplicate, group, rename, and reorder items',
    section: 'Organization',
    keywords: ['duplicate', 'copy', 'group', 'rename', 'reorder', 'layers', 'organize'],
    steps: p => [
      `Select the item in the ${p.assets} or ${p.workspace}.`,
      'Duplicate it with Ctrl+D or copy/paste, then move the copy into position.',
      `Rename the item in the ${p.assets} so its purpose is obvious.`,
      'Group or parent related items, and reorder them to control stacking or evaluation order.',
      'Lock finished items to prevent accidental edits.',
    ],
  },
  {
    id: 'effects',
    title: 'Apply and adjust a non-destructive effect',
    section: 'Effects',
    keywords: ['effect', 'filter', 'adjust', 'non destructive', 'settings', 'modifier'],
    steps: p => [
      `Select the target item, then open effects, filters, modifiers, or adjustments from the ${p.properties}.`,
      'Add the effect non-destructively when the app provides that option.',
      'Change one parameter at a time while watching the preview.',
      'Toggle bypass/visibility to compare before and after.',
      'Reduce the effect strength if detail or clarity is being lost.',
    ],
  },
  {
    id: 'save-export',
    title: 'Save an editable project and export a finished file',
    section: 'Export',
    keywords: ['save', 'export', 'render', 'output', 'finished', 'deliver', 'publish'],
    steps: p => [
      'Save the editable project first so layers, tracks, objects, and settings remain available.',
      `Open ${p.exportMenu}.`,
      'Choose the destination, file name, format, dimensions, quality, and range.',
      'Use a common delivery format unless the recipient requested something specific.',
      'Export, then open the finished file outside the app to verify it.',
    ],
  },
  {
    id: 'recover-troubleshoot',
    title: 'Troubleshoot missing assets, slow performance, or failed export',
    section: 'Troubleshooting',
    kind: 'troubleshoot',
    keywords: ['not working', 'missing', 'offline', 'slow', 'lag', 'crash', 'failed export', 'troubleshoot'],
    steps: p => [
      'Save a copy of the project before troubleshooting.',
      `Check the ${p.assets} for missing/offline items and relink them to their original files.`,
      'Disable the most recent effect, modifier, plugin, or asset to isolate the cause.',
      'Lower preview quality, enable proxies/cache, or simplify the scene while editing.',
      'Export a short test range to a local folder; then restart the app and retry the full export.',
    ],
  },
]

const CATEGORY: Record<Category, Workflow[]> = {
  raster: [
    {
      id: 'paint-layers',
      title: 'Paint with brushes on separate layers',
      section: 'Painting',
      keywords: ['paint', 'brush', 'draw', 'layer', 'opacity', 'eraser'],
      steps: p => [
        `Create a new paint layer in the ${p.assets}.`,
        'Choose a brush preset, size, opacity, and colour.',
        `Paint on the ${p.workspace}; use a separate layer for each major part.`,
        'Use the eraser or a layer mask for corrections instead of destroying the original.',
        'Adjust layer opacity and blending mode to integrate the paint.',
      ],
    },
    {
      id: 'selection-mask',
      title: 'Select part of an image and edit it with a mask',
      section: 'Selections and masks',
      keywords: ['selection', 'mask', 'remove background', 'cut out', 'isolate', 'feather'],
      steps: p => [
        'Choose a rectangle, freehand, colour, object, or smart selection tool.',
        `Draw the selection on the ${p.workspace} and refine/feather its edge.`,
        `Add a mask from the ${p.assets} instead of deleting pixels.`,
        'Paint black on the mask to hide and white to reveal.',
        'Inspect the edge over a contrasting background and correct missed areas.',
      ],
    },
  ],
  vector: [
    {
      id: 'draw-paths',
      title: 'Draw and edit vector shapes and paths',
      section: 'Vector drawing',
      keywords: ['vector', 'path', 'pen', 'bezier', 'node', 'anchor', 'shape'],
      steps: p => [
        `Choose the Pen/Bezier or Shape tool and draw on the ${p.workspace}.`,
        'Close the path when creating a filled shape.',
        'Switch to the Node/Direct Selection tool to move anchors and handles.',
        `Set fill, stroke, width, and joins in the ${p.properties}.`,
        'Group related shapes and name them before continuing.',
      ],
    },
    {
      id: 'boolean-paths',
      title: 'Combine or subtract vector shapes',
      section: 'Vector drawing',
      keywords: ['boolean', 'union', 'subtract', 'difference', 'intersect', 'combine shapes'],
      steps: p => [
        'Place two or more shapes so they overlap.',
        'Select all shapes involved in the operation.',
        'Choose Union/Add, Difference/Subtract, Intersect, or Divide from the path/boolean controls.',
        'Keep a duplicate of the originals if the operation is destructive.',
        'Edit the resulting nodes to clean up unwanted points.',
      ],
    },
  ],
  video: [
    {
      id: 'timeline-edit',
      title: 'Build a timeline and make clean cuts',
      section: 'Timeline editing',
      keywords: ['timeline', 'cut', 'trim', 'split', 'edit', 'clips', 'ripple'],
      steps: p => [
        `Import clips into the ${p.assets}, then drag them into the ${p.workspace}.`,
        'Move the playhead to an edit point and use Split/Razor/Blade.',
        'Delete unwanted sections and use ripple delete to close gaps.',
        'Trim clip edges for timing and review each cut during playback.',
        'Keep dialogue, music, and graphics on separate tracks.',
      ],
    },
    {
      id: 'titles-transitions',
      title: 'Add titles and transitions without overusing them',
      section: 'Timeline editing',
      keywords: ['title', 'text', 'transition', 'dissolve', 'fade', 'caption'],
      steps: p => [
        'Open the Titles/Text panel and add a title above the video.',
        `Edit its wording, font, size, and position in the ${p.properties}.`,
        'Open transitions and add a short dissolve/fade only where it supports the story.',
        'Adjust duration by dragging transition edges or changing its duration field.',
        'Play through the edit and remove distracting effects.',
      ],
    },
  ],
  audio: [
    {
      id: 'record-edit',
      title: 'Record, trim, and arrange audio',
      section: 'Recording and editing',
      keywords: ['record', 'microphone', 'trim', 'split', 'arrange', 'audio'],
      steps: p => [
        'Choose the correct microphone/input and confirm its meter moves without clipping.',
        'Arm the track, enable monitoring if needed, then record.',
        `Trim silence and mistakes in the ${p.workspace}; split clips where edits are needed.`,
        'Add short fades at edit boundaries to prevent clicks.',
        'Name the track and save the project before processing.',
      ],
    },
    {
      id: 'mix-effects',
      title: 'Balance a mix and apply audio effects',
      section: 'Mixing',
      keywords: ['mix', 'volume', 'eq', 'compressor', 'effects', 'master', 'loudness'],
      steps: p => [
        'Set track volumes so the master output never clips.',
        'Pan tracks only where stereo placement helps.',
        `Add EQ, compression, noise reduction, or reverb in the ${p.properties}.`,
        'Bypass each effect to confirm it improves the sound.',
        'Listen on headphones and speakers before exporting.',
      ],
    },
  ],
  '3d': [
    {
      id: 'model-transform',
      title: 'Create and edit a basic 3D model',
      section: 'Modeling',
      keywords: ['model', 'mesh', 'primitive', 'extrude', 'bevel', 'edit mode', '3d'],
      steps: p => [
        `Add a primitive or sketch in the ${p.workspace}.`,
        'Use move, rotate, and scale to establish the overall form.',
        'Enter component/edit mode and extrude, inset, bevel, or cut geometry.',
        'Keep topology simple and use non-destructive modifiers/features when possible.',
        `Name the object in the ${p.assets} and save before detailed work.`,
      ],
    },
    {
      id: 'materials-render',
      title: 'Apply materials, light the scene, and render',
      section: 'Materials and rendering',
      keywords: ['material', 'texture', 'light', 'camera', 'render', 'image'],
      steps: p => [
        'Create a material and assign it to the selected object.',
        `Set colour, roughness, metallic/specular, and textures in the ${p.properties}.`,
        'Add a key light, fill light, and optional rim/environment light.',
        'Position the camera and choose render dimensions and quality.',
        `Render a test, correct lighting/noise, then use ${p.exportMenu} for delivery formats.`,
      ],
    },
  ],
  design: [
    {
      id: 'layout-components',
      title: 'Build a reusable layout with components and styles',
      section: 'Layout',
      keywords: ['layout', 'component', 'style', 'template', 'frame', 'design'],
      steps: p => [
        `Create a frame/page at the required size in the ${p.workspace}.`,
        'Add text, shapes, images, and reusable components/elements.',
        `Use alignment, spacing, colour, and typography controls in the ${p.properties}.`,
        'Create reusable styles/components for repeated elements.',
        'Preview at the final size and check contrast and readability.',
      ],
    },
    {
      id: 'prototype-share',
      title: 'Prototype, present, export, and share a design',
      section: 'Delivery',
      keywords: ['prototype', 'present', 'share', 'export', 'download', 'collaborate'],
      steps: p => [
        'Connect screens/pages or arrange presentation order.',
        'Preview/present the design and test every interaction.',
        'Invite collaborators with the minimum required permission.',
        `Use ${p.exportMenu} and choose the correct file type and scale.`,
        'Open the exported file or shared link to verify it before delivery.',
      ],
    },
  ],
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function entry(profile: AppProfile, workflow: Workflow): KnowledgeEntry {
  const appTerms = profile.app.toLowerCase().split(/\s+/)
  return {
    id: `creative-${slug(profile.app)}-${workflow.id}`,
    app: profile.app,
    section: workflow.section,
    kind: workflow.kind,
    title: `${workflow.title} in ${profile.app}`,
    keywords: [...appTerms, ...workflow.keywords],
    source: 'Cue structured creative-app knowledge pack',
    content: workflow.steps(profile).map((step, i) => `${i + 1}. ${step}`).join('\n'),
  }
}

export const CREATIVE_KB: KnowledgeEntry[] = APPS.flatMap(profile =>
  [...COMMON, ...CATEGORY[profile.category]].map(workflow => entry(profile, workflow)),
)

