-- Decision 0024: a sticky note on the Home fridge door that people in the household write on and move, and magnets
-- they can move. Magnet places already live in fridge_looks.magnets; the note gets its own columns. Like the rest
-- of the row, everyone in the household (fridge screens too) can read it and only people can change it (existing
-- policies). 80 characters matches maxFridgeNoteLength in packages/config. Places are fractions of the fridge front.
alter table public.fridge_looks
  add column note_text text check (char_length(note_text) between 1 and 80),
  add column note_x numeric check (note_x between 0 and 1),
  add column note_y numeric check (note_y between 0 and 1);
