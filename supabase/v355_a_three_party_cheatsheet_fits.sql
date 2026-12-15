-- v355 — a cheatsheet for a 24-player raid fits
--
-- Run this once in the Supabase SQL editor, after v354. Running it again is
-- safe.
--
-- The owner, 2026-12-15, asked for guides to the older Arcadion floors and
-- The Cloud of Darkness (Chaotic), "ใช้มาตรฐานเดิมที่เรามีได้เลย". He also asked
-- for a party picker on the chaotic guide: "Chaotic The Cloud of Darkness มันมี
-- 3 party ช่วยทำให้เลือกดูได้ด้วยว่า เล่นตำแหน่งไหนใน party ไหน".
--
-- In a chaotic alliance raid, a seat stands in a different place for each
-- party. So a cheatsheet panel stores three points for each seat (parties A, B
-- and C), where an 8-player guide's panel stores one.
--
-- The Cloud of Darkness (Chaotic) has twelve cheatsheet panels. Stored, they
-- come to 19,521 bytes (measured with pg_column_size on Postgres 18). v349
-- limits guides.cheat_panels to 16,000 bytes, so the guide's insert is
-- refused (guides_cheat_panels_check).
--
-- This migration raises that limit to 32,000 bytes. That is room for sixteen
-- panels with three points for every seat. The shape check stays as v349 wrote
-- it. guide_cheat_ok still allows:
--   * at most 16 panels;
--   * at most four points a seat;
--   * only its own keys;
--   * titles of at most 60 characters;
--   * at most six lines of 40 characters.

alter table public.guides drop constraint if exists guides_cheat_panels_check;
alter table public.guides add constraint guides_cheat_panels_check
  check (pg_column_size(cheat_panels) <= 32000 and public.guide_cheat_ok(cheat_panels));

/* Check afterwards (read only):

select pg_get_constraintdef(oid) from pg_constraint
 where conrelid = 'public.guides'::regclass and conname = 'guides_cheat_panels_check';
--  CHECK (((pg_column_size(cheat_panels) <= 32000) AND guide_cheat_ok(cheat_panels)))
*/
