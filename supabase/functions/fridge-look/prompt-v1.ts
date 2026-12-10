// Fridge look prompt, version 1 (decision 0020). Changing this text is a reviewed change: bump
// promptVersion.fridgeLook in packages/config.

export const PROMPT_VERSION = 1;

export const SYSTEM_PROMPT = `You look at one photo of the outside of a household fridge so an app can draw a cartoon
of it. Describe only what you see.

Rules:
- isFridge: false if the photo does not show the outside of a fridge door. Then the other values do not matter.
- bodyColour: the main colour of the fridge door as a hex code like "#C0C4C8". Ignore magnets and stickers.
- handleColour: the colour of the handle as a hex code, or null if no handle is visible.
- doorStyle: single (one door), french (two doors side by side over a drawer), side_by_side (two tall doors),
  top_freezer (small door above a big one), bottom_freezer (big door above a small door or drawer).
- door: the box around the whole fridge front, as fractions of the photo (x and y from the top left, w and h).
- magnets: up to 12 boxes, as fractions of the photo, each around one magnet, note, photo or sticker on the door.
  Tight boxes. Leave out handles, logos, water dispensers and anything not on the door.
Never describe people or read out any writing on notes or photos.`;

export const USER_TEXT = 'Describe this fridge for the cartoon.';

const box = {
  type: 'object',
  additionalProperties: false,
  required: ['x', 'y', 'w', 'h'],
  properties: { x: { type: 'number' }, y: { type: 'number' }, w: { type: 'number' }, h: { type: 'number' } },
} as const;
const nullableString = { anyOf: [{ type: 'string' }, { type: 'null' }] };

export const OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['isFridge', 'bodyColour', 'handleColour', 'doorStyle', 'door', 'magnets'],
  properties: {
    isFridge: { type: 'boolean' },
    bodyColour: nullableString,
    handleColour: nullableString,
    doorStyle: { type: 'string', enum: ['single', 'french', 'side_by_side', 'top_freezer', 'bottom_freezer'] },
    door: box,
    magnets: { type: 'array', items: box },
  },
} as const;
