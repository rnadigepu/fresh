// The household's fridge look for the Home door (decision 0020): load it, make it from a photo, or skip.
// The photo never leaves this phone except once, to the fridge-look server function, and is never stored. Only the
// magnet cut-outs are saved, as small JPEGs in the household's private storage folder. Rules (what a good answer
// is, where magnets sit) come from normaliseFridgeLook in @fresh/domain; this file only moves data.
import { useSyncExternalStore } from 'react';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { randomUUID } from 'expo-crypto';
import {
  normaliseFridgeLook,
  photoMagnetPath,
  readCustomMagnets,
  readWidgets,
  tidyNote,
  tidyWord,
  type CustomMagnet,
  type FoodIcon,
  type MagnetColour,
  type DoorStyle,
  type WidgetKind,
  type WidgetSpot,
} from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { supabase } from '@/lib/supabase';
import type { Json } from '@/lib/database.types';

const BUCKET = appConfig.privacy.fridgeMagnetsBucket;
const MAX_EDGE = 1600;
const MAGNET_EDGE = 160;
const URL_SECONDS = 60 * 60 * 24;
/** Photo magnets are square cut-outs this many pixels across: sharp on a phone, small in storage. */
const PHOTO_MAGNET_EDGE = 240;
const customOpts = (householdId: string) => ({
  householdId,
  max: appConfig.limits.maxCustomFridgeMagnets,
  maxWordLength: appConfig.limits.maxWordMagnetLength,
});

export type DoorMagnet = { path: string; x: number; y: number; w: number; h: number };
/** The sticky note (decision 0024). Text null means nobody has written one; x and y null means it is where it starts. */
export type DoorNote = { text: string | null; x: number | null; y: number | null };
export type DoorLook = {
  bodyColour: string | null;
  handleColour: string | null;
  doorStyle: DoorStyle;
  doorAspect: number;
  magnets: DoorMagnet[];
  note: DoorNote;
  /** Widgets on the door (decision 0025): where each sits and whether it is hidden. */
  widgets: Record<WidgetKind, WidgetSpot>;
  /** Magnets people made (decision 0027): stickers, words and photos. Photo links are in urls, by path. */
  custom: CustomMagnet[];
  /** Signed links to the cut-outs, by path. Missing ones are simply not drawn. */
  urls: Record<string, string>;
};

type State = { loading: boolean; householdId: string | null; look: DoorLook | null };

// One shared copy for the whole app (Home reads it, the photo screen writes it).
let state: State = { loading: true, householdId: null, look: null };
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

export function useFridgeLook(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

type Row = {
  body_colour: string | null;
  handle_colour: string | null;
  door_style: DoorStyle;
  door_aspect: number;
  magnets: DoorMagnet[];
  note_text: string | null;
  note_x: number | null;
  note_y: number | null;
  widgets?: unknown;
  custom_magnets?: unknown;
};

const BASE_COLUMNS = 'body_colour, handle_colour, door_style, door_aspect, magnets, note_text, note_x, note_y';

/** Loads the look for this household. `look` stays null when nobody has made or skipped one yet. */
export async function loadFridgeLook(householdId: string): Promise<void> {
  set({ ...state, loading: true, householdId });
  const read = (cols: string) => supabase.from('fridge_looks').select(cols).eq('household_id', householdId).maybeSingle();
  // A database without the newer columns yet (migrations not applied) must still show the household's fridge.
  let { data, error } = await read(`${BASE_COLUMNS}, widgets, custom_magnets`);
  if (error) ({ data, error } = await read(`${BASE_COLUMNS}, widgets`));
  if (error) ({ data, error } = await read(BASE_COLUMNS));
  if (error || !data) {
    set({ loading: false, householdId, look: null });
    return;
  }
  const row = data as unknown as Row;
  const magnets = Array.isArray(row.magnets) ? row.magnets : [];
  const custom = readCustomMagnets(row.custom_magnets, customOpts(householdId));
  const paths = [...magnets.map((m) => m.path), ...custom.flatMap((c) => (c.kind === 'photo' ? [c.path] : []))];
  const urls: Record<string, string> = {};
  if (paths.length) {
    const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrls(paths, URL_SECONDS);
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls[s.path] = s.signedUrl;
  }
  set({
    loading: false,
    householdId,
    look: {
      bodyColour: row.body_colour,
      handleColour: row.handle_colour,
      doorStyle: row.door_style,
      doorAspect: Number(row.door_aspect),
      magnets,
      note: {
        text: row.note_text ?? null,
        x: row.note_x === null || row.note_x === undefined ? null : Number(row.note_x),
        y: row.note_y === null || row.note_y === undefined ? null : Number(row.note_y),
      },
      widgets: readWidgets(row.widgets),
      custom,
      urls,
    },
  });
}

const errorText: Record<string, string> = {
  not_signed_in: 'Please sign in again.',
  no_household: 'Set up your household first.',
  not_allowed: 'Only people in the household can change the fridge, not a fridge screen.',
  bad_request: 'That photo could not be sent. Try another one.',
  photo_too_large: 'That photo is too large. Try again with a smaller one.',
  monthly_limit: 'Your household has changed the fridge a lot this month. Try again next month.',
  too_fast: 'That was a lot in a few minutes. Please wait about 10 minutes and try again.',
  could_not_read: 'We could not make out the fridge. Try again from a step back, in good light.',
  not_a_fridge: 'That does not look like the front of a fridge. Try again with the whole door in view.',
  busy: 'This is busy right now. Please try again in a minute.',
  not_configured: 'This is not set up yet. You can skip for now.',
  ai_unavailable: 'This is not available right now. Please try again shortly.',
};

function toBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Old cut-outs are removed only after the new look is saved, so a failed retake keeps the old door. */
async function removeFiles(paths: string[]) {
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
}

/**
 * Photo in, door look saved. Throws a friendly message on failure. Returns whether the answer was the recorded
 * sample (no AI key on the server yet).
 */
export async function makeFridgeLook(householdId: string, uri: string): Promise<{ mock: boolean }> {
  // 1. Shrink on the phone; this copy is what the AI reads and what the magnets are cut from.
  const ref = await ImageManipulator.manipulate(uri).resize({ width: MAX_EDGE }).renderAsync();
  const photo = await ref.saveAsync({ base64: true, compress: 0.7, format: SaveFormat.JPEG });
  const width = photo.width;
  const height = photo.height;

  // 2. Ask the server (the only place the photo goes).
  const { data, error } = await supabase.functions.invoke('fridge-look', {
    body: { image: { mediaType: 'image/jpeg', data: photo.base64 ?? '' } },
  });
  if (error) {
    let code = 'ai_unavailable';
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.error) code = String(body.error);
    } catch {
      // keep the generic code
    }
    throw new Error(errorText[code] ?? 'Something went wrong. Please try again.');
  }
  const answer = data as { mock: boolean; result: unknown };

  // 3. Check the answer.
  const checked = normaliseFridgeLook(answer.result, {
    maxMagnets: appConfig.limits.maxFridgeMagnets,
    photoAspect: width / height,
  });
  if (!checked.ok) throw new Error(errorText[checked.reason === 'not_a_fridge' ? 'not_a_fridge' : 'could_not_read']);
  const look = checked.look;

  // 4. Cut each magnet out of the phone's copy and upload it to the household's private folder.
  const magnets: DoorMagnet[] = [];
  for (const m of look.magnets) {
    const crop = {
      originX: Math.round(m.crop.x * width),
      originY: Math.round(m.crop.y * height),
      width: Math.max(1, Math.round(m.crop.w * width)),
      height: Math.max(1, Math.round(m.crop.h * height)),
    };
    const cut = await ImageManipulator.manipulate(photo.uri)
      .crop(crop)
      .resize(crop.width >= crop.height ? { width: MAGNET_EDGE } : { height: MAGNET_EDGE })
      .renderAsync();
    const file = await cut.saveAsync({ base64: true, compress: 0.8, format: SaveFormat.JPEG });
    const path = `${householdId}/${randomUUID()}.jpg`;
    const { error: upErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, toBytes(file.base64 ?? ''), { contentType: 'image/jpeg', upsert: false });
    if (upErr) {
      await removeFiles(magnets.map((x) => x.path));
      throw new Error('Could not save the magnets. Please try again.');
    }
    magnets.push({ path, ...m.place });
  }

  // 5. Save the look, then tidy the previous cut-outs.
  const old = state.householdId === householdId ? (state.look?.magnets ?? []).map((m) => m.path) : [];
  const { error: saveErr } = await supabase.from('fridge_looks').upsert({
    household_id: householdId,
    body_colour: look.bodyColour,
    handle_colour: look.handleColour,
    door_style: look.doorStyle,
    door_aspect: look.doorAspect,
    magnets,
    updated_at: new Date().toISOString(),
  });
  if (saveErr) {
    await removeFiles(magnets.map((x) => x.path));
    throw new Error('Could not save your fridge. Please try again.');
  }
  await removeFiles(old.filter((p) => !magnets.some((m) => m.path === p)));
  await loadFridgeLook(householdId);
  return { mock: answer.mock };
}

/**
 * The fridge type and colour picked in sign-up or Settings (decision 0022). Only those two change: the household's
 * photo magnets stay where they are.
 */
export async function saveFridgeStyle(householdId: string, doorStyle: DoorStyle, bodyColour: string): Promise<void> {
  const { error } = await supabase
    .from('fridge_looks')
    .upsert(
      { household_id: householdId, door_style: doorStyle, body_colour: bodyColour, updated_at: new Date().toISOString() },
      { onConflict: 'household_id' },
    );
  if (error) throw new Error('Could not save your fridge. Please try again.');
  await loadFridgeLook(householdId);
}

/** A door with nothing on it yet, for a household that has no saved look: the note can still be written. */
const BLANK: DoorLook = {
  bodyColour: null,
  handleColour: null,
  doorStyle: 'single',
  doorAspect: 0.6,
  magnets: [],
  note: { text: null, x: null, y: null },
  widgets: readWidgets(null),
  custom: [],
  urls: {},
};

/**
 * Changes the door on screen at once, then saves. If saving fails the door goes back to how it was and the error is
 * thrown, so a moved magnet never looks saved when it is not.
 */
async function change(householdId: string, next: (look: DoorLook) => DoorLook, save: () => PromiseLike<{ error: unknown }>) {
  const before = state;
  set({ ...state, householdId, look: next(state.look ?? BLANK) });
  const { error } = await save();
  if (error) {
    if (state.householdId === householdId) set(before);
    throw new Error('Could not save that. Please try again.');
  }
}

/** A magnet dragged to a new spot (already checked by dropOnDoor). Only people can, not fridge screens. */
export async function moveMagnet(householdId: string, path: string, x: number, y: number): Promise<void> {
  const look = state.look;
  if (!look) return;
  const magnets = look.magnets.map((m) => (m.path === path ? { ...m, x, y } : m));
  await change(
    householdId,
    (l) => ({ ...l, magnets }),
    () => supabase.from('fridge_looks').update({ magnets, updated_at: new Date().toISOString() }).eq('household_id', householdId),
  );
}

/**
 * A magnet dragged onto the bin (owner request 2026-12-18): off the door, then its cut-out is deleted. It comes back
 * only with a new fridge photo. The file goes only after the door is saved, so a failed save loses nothing.
 */
export async function removeMagnet(householdId: string, path: string): Promise<void> {
  const look = state.look;
  if (!look) return;
  const magnets = look.magnets.filter((m) => m.path !== path);
  await change(
    householdId,
    (l) => ({ ...l, magnets }),
    () => supabase.from('fridge_looks').update({ magnets, updated_at: new Date().toISOString() }).eq('household_id', householdId),
  );
  await removeFiles([path]).catch(() => undefined);
}

/** Writes, changes or (with empty text) wipes the sticky note's words. Where it sits stays the same. */
export async function saveNote(householdId: string, text: string): Promise<void> {
  const tidy = tidyNote(text, appConfig.limits.maxFridgeNoteLength);
  await change(
    householdId,
    (l) => ({ ...l, note: { ...l.note, text: tidy } }),
    () =>
      supabase
        .from('fridge_looks')
        .upsert(
          { household_id: householdId, note_text: tidy, updated_at: new Date().toISOString() },
          { onConflict: 'household_id' },
        ),
  );
}

/** The sticky note dragged to a new spot (already checked by dropOnDoor). */
export async function moveNote(householdId: string, x: number, y: number): Promise<void> {
  await change(
    householdId,
    (l) => ({ ...l, note: { ...l.note, x, y } }),
    () =>
      supabase
        .from('fridge_looks')
        .upsert(
          { household_id: householdId, note_x: x, note_y: y, updated_at: new Date().toISOString() },
          { onConflict: 'household_id' },
        ),
  );
}

/** Saves every widget's state at once, as the door shows it after `next`. */
async function saveWidgets(householdId: string, next: (w: DoorLook['widgets']) => DoorLook['widgets']) {
  const widgets = next((state.look ?? BLANK).widgets);
  await change(
    householdId,
    (l) => ({ ...l, widgets }),
    () =>
      supabase
        .from('fridge_looks')
        .upsert({ household_id: householdId, widgets: widgets as unknown as Json, updated_at: new Date().toISOString() }, { onConflict: 'household_id' }),
  );
}

/** A widget dragged to a new spot (already checked by dropOnDoor). */
export async function moveWidget(householdId: string, kind: WidgetKind, x: number, y: number): Promise<void> {
  await saveWidgets(householdId, (w) => ({ ...w, [kind]: { ...w[kind], x, y } }));
}

/** Shows or hides a widget on the door (Settings). Where it sits is kept for when it comes back. */
export async function setWidgetHidden(householdId: string, kind: WidgetKind, hidden: boolean): Promise<void> {
  await saveWidgets(householdId, (w) => ({ ...w, [kind]: { ...w[kind], hidden } }));
}

/** Saves the whole list of made magnets, as the door shows it after `next`. */
async function saveCustom(householdId: string, next: (c: CustomMagnet[]) => CustomMagnet[], urls?: Record<string, string>) {
  const custom = next((state.look ?? BLANK).custom);
  await change(
    householdId,
    (l) => ({ ...l, custom, urls: urls ? { ...l.urls, ...urls } : l.urls }),
    () =>
      supabase
        .from('fridge_looks')
        .upsert(
          { household_id: householdId, custom_magnets: custom as unknown as Json, updated_at: new Date().toISOString() },
          { onConflict: 'household_id' },
        ),
  );
}

export type NewMagnet = { kind: 'sticker'; sticker: FoodIcon } | { kind: 'word'; text: string; colour: MagnetColour };

const TOO_MANY = `The door has room for ${appConfig.limits.maxCustomFridgeMagnets} of your own magnets. Remove one first.`;

/** A new sticker or word magnet, already placed by the door. */
export async function addCustomMagnet(
  householdId: string,
  magnet: NewMagnet,
  at: { x: number; y: number },
): Promise<void> {
  if ((state.look?.custom.length ?? 0) >= appConfig.limits.maxCustomFridgeMagnets) throw new Error(TOO_MANY);
  let made: CustomMagnet;
  if (magnet.kind === 'word') {
    const text = tidyWord(magnet.text, appConfig.limits.maxWordMagnetLength);
    if (!text) throw new Error('Type a word or two first.');
    made = { id: randomUUID(), kind: 'word', text, colour: magnet.colour, ...at };
  } else {
    made = { id: randomUUID(), kind: 'sticker', sticker: magnet.sticker, ...at };
  }
  await saveCustom(householdId, (c) => [...c, made]);
}

/**
 * A photo magnet: the picture is cropped square on the phone, shrunk, and saved to the household's private folder.
 * Only that small cut-out is kept, never the photo itself. If the door cannot be saved, the file is removed again.
 */
export async function addPhotoMagnet(
  householdId: string,
  photo: { uri: string; width: number; height: number },
  at: { x: number; y: number },
): Promise<void> {
  if ((state.look?.custom.length ?? 0) >= appConfig.limits.maxCustomFridgeMagnets) throw new Error(TOO_MANY);
  const side = Math.min(photo.width, photo.height);
  const cut = await ImageManipulator.manipulate(photo.uri)
    .crop({
      originX: Math.round((photo.width - side) / 2),
      originY: Math.round((photo.height - side) / 2),
      width: side,
      height: side,
    })
    .resize({ width: PHOTO_MAGNET_EDGE })
    .renderAsync();
  const file = await cut.saveAsync({ base64: true, compress: 0.8, format: SaveFormat.JPEG });
  const id = randomUUID();
  const path = photoMagnetPath(householdId, id);
  const { error: upErr } = await supabase.storage
    .from(BUCKET)
    .upload(path, toBytes(file.base64 ?? ''), { contentType: 'image/jpeg', upsert: false });
  if (upErr) throw new Error('Could not save the photo. Please try again.');
  const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(path, URL_SECONDS);
  try {
    await saveCustom(householdId, (c) => [...c, { id, kind: 'photo', path, ...at }], {
      [path]: signed?.signedUrl ?? file.uri,
    });
  } catch (e) {
    await removeFiles([path]).catch(() => undefined);
    throw e;
  }
}

/** A made magnet dragged to a new spot (already checked by dropOnDoor). */
export async function moveCustomMagnet(householdId: string, id: string, x: number, y: number): Promise<void> {
  await saveCustom(householdId, (c) => c.map((m) => (m.id === id ? { ...m, x, y } : m)));
}

/** A made magnet dropped on the X. A photo's cut-out is deleted once the door is saved. */
export async function removeCustomMagnet(householdId: string, id: string): Promise<void> {
  const gone = state.look?.custom.find((m) => m.id === id);
  await saveCustom(householdId, (c) => c.filter((m) => m.id !== id));
  if (gone?.kind === 'photo') await removeFiles([gone.path]).catch(() => undefined);
}

/** "Skip for now": the plain app door, and nobody in the household is asked again (Settings can retake). */
export async function skipFridgeLook(householdId: string): Promise<void> {
  const { error } = await supabase
    .from('fridge_looks')
    .upsert({ household_id: householdId }, { onConflict: 'household_id', ignoreDuplicates: true });
  if (error) throw new Error('Could not save that. Please try again.');
  await loadFridgeLook(householdId);
}

/**
 * Account deletion: when this person is the last one in the household, its magnet cut-outs go too (the database
 * row goes with the household). Best effort; never blocks deleting the account.
 */
export async function removeFridgeLookFilesIfLast(userId: string): Promise<void> {
  try {
    const { data: me } = await supabase
      .from('household_members')
      .select('household_id')
      .eq('user_id', userId)
      .maybeSingle();
    const hid = me?.household_id as string | undefined;
    if (!hid) return;
    const { count } = await supabase
      .from('household_members')
      .select('user_id', { count: 'exact', head: true })
      .eq('household_id', hid)
      .neq('role', 'device');
    if ((count ?? 0) > 1) return;
    const { data: files } = await supabase.storage.from(BUCKET).list(hid, { limit: 100 });
    await removeFiles((files ?? []).map((f) => `${hid}/${f.name}`));
  } catch {
    // Leftover cut-outs are unreadable once the household is gone (policies check membership).
  }
}
