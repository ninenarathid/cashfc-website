"use client";

import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from "react";
import { createClient } from "@/lib/supabase/client";

export type Lang = "th" | "en";
export const LANGS: { key: Lang; label: string; short: string }[] = [
  { key: "th", label: "ภาษาไทย", short: "ไทย" },
  { key: "en", label: "English", short: "EN" },
];

const STORAGE_KEY = "fc_lang";

/**
 * What stays in English, always.
 *
 * Job names, tag labels, grades and the vocabulary of the game itself — parse,
 * log, savage, extreme, achievement, mount, Lodestone, FF Logs. These are what
 * the FC actually says out loud, and a Thai rendering of "Legendary Crafter" or
 * "parse" would be a translation nobody asked for and nobody uses. The dictionary
 * below therefore covers the site's own furniture: headings, buttons, empty
 * states, explanations.
 */
type Entry = { en: string; th: string };

const DICT = {
  // ── Navigation and account ──────────────────────────────────────────
  "nav.home": { en: "Home", th: "หน้าแรก" },
  "nav.members": { en: "Members", th: "สมาชิก" },
  "nav.leaderboards": { en: "Leaderboards", th: "อันดับ" },
  "nav.signIn": { en: "Sign in", th: "เข้าสู่ระบบ" },
  "nav.signOut": { en: "Sign out", th: "ออกจากระบบ" },
  "nav.profile": { en: "My profile", th: "โปรไฟล์ของคุณ" },
  "member.kindSavage": { en: "Savage", th: "Savage" },
  "member.kindUltimate": { en: "Ultimate", th: "Ultimate" },
  "board.progAny": { en: "Progressing: any", th: "กำลังเล่น: ทั้งหมด" },
  "board.progressingAny": {
    en: "Anyone progressing ({n})",
    th: "ใครก็ได้ที่กำลังเล่นอยู่ ({n})",
  },
  "nav.feedback": { en: "Feedback", th: "แจ้งเรื่อง" },
  "nav.guides": { en: "Guides", th: "ไกด์" },
  "log.title": { en: "Site updates", th: "อัพเดทเว็ป" },
  "log.intro": {
    en: "What has changed here, newest first.",
    th: "มีอะไรเปลี่ยนไปบ้างในเว็ปนี้ ใหม่สุดอยู่บน",
  },
  "log.latest": { en: "Latest update", th: "อัพเดทล่าสุด" },
  "log.more": { en: "Older updates", th: "อัพเดทก่อนหน้า" },
  "log.less": { en: "Show less", th: "ย่อ" },
  "log.today": { en: "today", th: "วันนี้" },
  "log.yesterday": { en: "yesterday", th: "เมื่อวาน" },
  "log.new": { en: "New", th: "ใหม่" },
  "log.better": { en: "Better", th: "ปรับปรุง" },
  "log.fix": { en: "Fixed", th: "แก้ไข" },
  "log.none": { en: "Nothing here yet.", th: "ยังไม่มีอะไร" },
  "guide.title": { en: "Guides", th: "ไกด์คอนเทนต์" },
  "guide.search": { en: "Search guides, bosses or patches", th: "ค้นหาไกด์ บอส หรือ Patch" },
  "guide.searchHint": { en: "e.g. M11S, EX7, FRU, The Tyrant", th: "เช่น M11S, EX7, FRU, The Tyrant" },
  "guide.clearSearch": { en: "Clear search", th: "ล้างคำค้น" },
  "guide.resetFilters": { en: "Clear all filters", th: "ล้างตัวกรองทั้งหมด" },
  "guide.noResults": { en: "No guides match your search or filters.", th: "ไม่พบไกด์ที่ตรงกับคำค้นหาหรือตัวกรอง" },
  "guide.resultCount": { en: "Matching guides · {n}", th: "พบ {n} ไกด์" },
  "guide.viewTier": { en: "Browse this tier", th: "ดูไกด์ทั้งหมดของ Tier นี้" },
  "guide.featured": { en: "Featured guides", th: "ไกด์แนะนำ" },
  "guide.viewAll": { en: "View all", th: "ดูทั้งหมด" },
  "guide.collapse": { en: "Collapse", th: "ย่อ" },
  "guide.all": { en: "All guides", th: "ไกด์ทั้งหมด" },
  "guide.none": { en: "Nothing yet", th: "ยังไม่มี" },
  "guide.empty": { en: "No guides yet — coming soon.", th: "ยังไม่มีไกด์ เร็วๆ นี้นะ" },
  "guide.draftTag": { en: "draft", th: "ร่าง" },
  "guide.draftTitle": { en: "Draft — only admins can see this guide", th: "ร่าง — ตอนนี้เห็นแค่แอดมิน" },
  "guide.source": { en: "Strategy from {name}", th: "อ้างอิงแผนจาก {name}" },
  "guide.seat": { en: "Your role", th: "ตำแหน่งของคุณ" },
  "guide.roleHint": { en: "Highlights your position and instructions", th: "เลือกเพื่อเน้นจุดยืนและคำแนะนำ" },
  "guide.strategy": { en: "Fight strategy", th: "แผนการเล่น" },
  "guide.find": { en: "Find a mechanic", th: "ค้นหาท่า" },
  "guide.findHint": { en: "Mechanic, number or phase", th: "พิมพ์ชื่อท่า หมายเลข หรือเฟส" },
  "guide.noMatch": { en: "No matching mechanics in this guide", th: "ไม่พบท่าที่ตรงกันในไกด์นี้" },
  "guide.step": { en: "Step {n} of {total}", th: "ขั้น {n} จาก {total}" },
  "guide.prevStep": { en: "Previous step", th: "ขั้นก่อนหน้า" },
  "guide.nextStep": { en: "Next step", th: "ขั้นถัดไป" },
  "guide.allSteps": { en: "All steps", th: "ดูทุกขั้น" },
  "guide.singleStep": { en: "Step by step", th: "ทีละขั้น" },
  "guide.resume": { en: "Continue", th: "อ่านต่อ" },
  "guide.party": { en: "Your party", th: "ปาร์ตี้ของคุณ" },
  "guide.partyWord": { en: "Party", th: "ปาร์ตี้" },
  "guide.showAll": { en: "Whole picture", th: "ดูทั้งภาพ" },
  "guide.showMine": { en: "My spot", th: "จุดของฉัน" },
  "guide.enlarge": { en: "View large", th: "ดูภาพใหญ่" },
  "guide.ringOff": { en: "Hide circle", th: "ปิดวง" },
  "guide.ringOn": { en: "Show circle", th: "เปิดวง" },
  "guide.noSteps": { en: "No pictures in this guide yet.", th: "ไกด์นี้ยังไม่มีภาพ" },
  "guide.notFound": {
    en: "This guide isn't here, or isn't open to read yet.",
    th: "ไม่พบไกด์นี้ หรือยังไม่เปิดให้อ่าน",
  },
  "guide.loadFail": { en: "Couldn't load the guide.", th: "โหลดไกด์ไม่สำเร็จ" },
  "guide.retry": { en: "Try again", th: "ลองใหม่" },
  "guide.edit": { en: "Edit", th: "แก้ไข" },
  "guide.doneEdit": { en: "Done editing", th: "เสร็จแล้ว" },
  "guide.new": { en: "New guide", th: "ไกด์ใหม่" },
  "guide.create": { en: "Create", th: "สร้าง" },
  "guide.cancel": { en: "Cancel", th: "ยกเลิก" },
  "guide.save": { en: "Save", th: "บันทึก" },
  "guide.saving": { en: "Saving…", th: "กำลังบันทึก…" },
  "guide.saved": { en: "Saved", th: "บันทึกแล้ว" },
  "guide.unsaved": { en: "Not saved", th: "ยังไม่บันทึก" },
  "guide.saveFail": { en: "Couldn't save: {msg}", th: "บันทึกไม่สำเร็จ: {msg}" },
  "guide.slugTaken": { en: "That address is already used.", th: "ที่อยู่ลิงก์นี้ถูกใช้แล้ว" },
  "guide.slugBad": {
    en: "The address needs English letters or numbers (a–z, 0–9, -).",
    th: "ที่อยู่ลิงก์ต้องเป็นตัวอังกฤษหรือตัวเลข (a–z, 0–9, -)",
  },
  "guide.info": { en: "Guide details", th: "ข้อมูลไกด์" },
  "guide.editingLang": {
    en: "You're editing the English text (the Thai shows faintly as a hint). Switch the site to ไทย to edit the Thai.",
    th: "กำลังแก้ข้อความภาษาไทย สลับเว็บเป็น EN เพื่อใส่ภาษาอังกฤษ",
  },
  "guide.f.name": { en: "Full name", th: "ชื่อเต็ม" },
  "guide.f.short": { en: "Short name", th: "ชื่อย่อ" },
  "guide.f.slug": { en: "Address", th: "ที่อยู่ลิงก์" },
  "guide.f.category": { en: "Type", th: "ประเภท" },
  "guide.f.expansion": { en: "Expansion", th: "ภาคเสริม" },
  "guide.f.patch": { en: "Patch", th: "แพตช์" },
  "guide.f.sourceName": { en: "Strategy source", th: "แหล่งที่มาของแผน" },
  "guide.f.sourceUrl": { en: "Source link (https://…)", th: "ลิงก์ต้นทาง (https://…)" },
  "guide.f.note": { en: "Note for everyone", th: "หมายเหตุถึงทุกคน" },
  "guide.f.published": { en: "Open for everyone to read", th: "เปิดให้ทุกคนอ่าน" },
  "guide.f.duty": { en: "Fight in the party finder", th: "คอนเทนต์ในหน้าหาปาร์ตี้" },
  "guide.f.noDuty": { en: "— not linked —", th: "— ไม่ผูก —" },
  "guide.makeParty": { en: "Put up a party", th: "สร้างปาร์ตี้" },
  "guide.forParty": { en: "Guide: {name}", th: "ไกด์ {name}" },
  "guide.deleteGuide": { en: "Delete guide", th: "ลบไกด์" },
  "guide.deleteGuideAsk": {
    en: "Delete \"{name}\" and every picture in it? This can't be undone.",
    th: "ลบ \"{name}\" และทุกภาพในไกด์นี้? ย้อนกลับไม่ได้นะ",
  },
  "guide.addStep": { en: "Add a picture", th: "เพิ่มภาพ" },
  "guide.parts": { en: "{n} parts", th: "{n} ขั้น" },
  "guide.partOne": { en: "1 part", th: "1 ขั้น" },
  "guide.rewards": { en: "Rewards", th: "ของรางวัล" },
  "guide.talk": { en: "Talk", th: "พูดคุย" },
  "guide.talkJump": { en: "Talk ↓", th: "แชท ↓" },
  "guide.macro": { en: "Macro", th: "Macro" },
  "guide.copyMacro": { en: "Copy macro", th: "คัดลอก macro" },
  "guide.copied": { en: "Copied", th: "คัดลอกแล้ว" },
  "guide.cheatsheet": { en: "Cheatsheet", th: "Cheatsheet" },
  "guide.saveCheatsheet": { en: "Save the picture", th: "บันทึกภาพ" },
  "guide.wholeCheatsheet": { en: "View as one picture", th: "ดูเป็นภาพเดียว" },
  "guide.xref": { en: "From {name}, with thanks", th: "จาก {name} ขอบคุณครับ" },
  "guide.req": { en: "Before you go in", th: "เงื่อนไขก่อนเข้า" },
  "guide.req.level": { en: "Lv {n}", th: "Lv {n}" },
  "guide.req.ilvl": { en: "IL {n}+", th: "IL {n} ขึ้นไป" },
  "guide.req.party": { en: "{n} players", th: "{n} คน" },
  "guide.req.partyRoles": { en: "{n} players · Tank {t} · Healer {h} · DPS {d}", th: "{n} คน · Tank {t} · Healer {h} · DPS {d}" },
  "guide.req.time": { en: "{n} min", th: "{n} นาที" },
  "guide.req.unlock": { en: "How to unlock", th: "วิธีปลดล็อก" },
  "guide.f.reqLevel": { en: "Level", th: "เลเวล" },
  "guide.f.reqIlvl": { en: "Item level", th: "Item level" },
  "guide.f.reqParty": { en: "Players", th: "จำนวนคน" },
  "guide.f.reqMinutes": { en: "Time limit (min)", th: "เวลา (นาที)" },
  "guide.f.unlock": { en: "How to unlock", th: "วิธีปลดล็อก" },
  "guide.rewardsJump": { en: "Rewards ↓", th: "ของรางวัล ↓" },
  "guide.pickPiece": { en: "Tap an icon to see its name", th: "แตะไอคอนเพื่อดูชื่อ" },
  "guide.kind.token": { en: "Token", th: "Token" },
  "guide.kind.weapon": { en: "Weapon", th: "อาวุธ" },
  "guide.kind.mount": { en: "Mount", th: "Mount" },
  "guide.kind.minion": { en: "Minion", th: "Minion" },
  "guide.kind.orchestrion": { en: "Orchestrion roll", th: "Orchestrion roll" },
  "guide.kind.accessory": { en: "Accessory", th: "เครื่องประดับ" },
  "guide.kind.other": { en: "Other", th: "อื่นๆ" },
  "guide.swipe": { en: "Swipe for the next part →", th: "ปัดเพื่อดูขั้นต่อไป →" },
  "guide.tl.label": { en: "The fight, phase by phase", th: "ไทม์ไลน์ของไฟต์" },
  "guide.tl.fold": { en: "Fold the timeline", th: "พับไทม์ไลน์" },
  "guide.tl.unfold": { en: "Open the timeline", th: "เปิดไทม์ไลน์" },
  "guide.tl.seat": { en: "Reading as {seat}: change", th: "อ่านในฐานะ {seat} กดเพื่อเปลี่ยน" },
  "guide.tl.seatAs": { en: "Read the guide as", th: "อ่านไกด์ในฐานะ" },
  "guide.tl.start": { en: "Before the pull", th: "ก่อนเริ่มไฟต์" },
  "guide.part.overview": { en: "Guide home", th: "หน้าแรก" },
  "guide.part.fight": { en: "The fight", th: "ท่าทั้งหมด" },
  "guide.part.pages": { en: "Pages of this guide", th: "หน้าในไกด์นี้" },
  "guide.part.pick": { en: "{phase}: go to another page", th: "{phase} กดเพื่อไปหน้าอื่น" },
  "guide.part.start": { en: "Start reading", th: "เริ่มอ่าน" },
  "guide.part.prev": { en: "Back", th: "ก่อนหน้า" },
  "guide.part.done": { en: "That's the fight", th: "จบไฟต์แล้ว" },
  "guide.part.rewards": { en: "Rewards and talk", th: "ของรางวัลและแชท" },
  "guide.part.talk": { en: "Talk about this fight", th: "แชทเรื่องไฟต์นี้" },
  "guide.tl.count": { en: "{n} mechanics", th: "{n} Mechanic" },
  "guide.tl.next": { en: "Next", th: "ต่อไป" },
  "guide.tl.copy": { en: "Copy a link to this mechanic", th: "คัดลอกลิงก์ท่านี้" },
  "guide.tl.copied": { en: "Link copied", th: "คัดลอกลิงก์แล้ว" },
  "guide.tl.copyFail": { en: "Could not copy the link", th: "คัดลอกลิงก์ไม่ได้" },
  "guide.watch": { en: "What to watch for", th: "สิ่งที่ต้องสังเกต" },
  "guide.refBy": { en: "Picture: {by}", th: "ภาพ: {by}" },
  "guide.videos": { en: "Pictures from videos by", th: "ภาพประกอบจากคลิปของ" },
  "guide.plans": { en: "Played two ways: pick the one your party plays", th: "ท่านี้เล่นได้ 2 แบบ เลือกแบบที่ปาร์ตี้คุณใช้" },
  "guide.s.mech": { en: "Big mechanic (optional)", th: "ท่าใหญ่ (ถ้ามี)" },
  "guide.s.plan": { en: "Way of playing (optional)", th: "แบบการเล่น (ถ้ามี)" },
  "guide.s.planHint": {
    en: "Steps of one big mechanic with different ways of playing become tabs; leave empty for a step every way shares",
    th: "ขั้นในท่าใหญ่เดียวกันที่ใส่แบบการเล่นต่างกันจะเป็น tab ให้เลือก เว้นว่างถ้าทุกแบบใช้ขั้นนี้เหมือนกัน",
  },
  "guide.s.refs": { en: "Pictures of what to watch for (up to 4)", th: "ภาพสิ่งที่ต้องสังเกต (สูงสุด 4)" },
  "guide.s.addRef": { en: "Add a picture to watch for", th: "เพิ่มภาพสิ่งที่ต้องสังเกต" },
  "guide.s.refSay": { en: "What it shows", th: "คำอธิบายภาพ" },
  "guide.s.removeRef": { en: "Remove", th: "เอาออก" },
  "guide.s.name": { en: "Mechanic", th: "ชื่อท่า" },
  "guide.s.phase": { en: "Phase heading (optional)", th: "หัวข้อเฟส (ถ้ามี)" },
  "guide.s.note": { en: "Note for everyone", th: "คำอธิบายรวม" },
  "guide.s.pick": { en: "Choose picture", th: "เลือกภาพ" },
  "guide.s.change": { en: "Change picture", th: "เปลี่ยนภาพ" },
  "guide.s.noPicture": { en: "No picture yet", th: "ยังไม่มีภาพ" },
  "guide.s.ring": { en: "Circle size", th: "ขนาดวง" },
  "guide.s.say": { en: "Line for {seat}", th: "ข้อความของ {seat}" },
  "guide.s.tap": {
    en: "Tap where {seat} stands (tap again to remove)",
    th: "แตะภาพตรงที่ {seat} ยืน (แตะซ้ำเพื่อลบ)",
  },
  "guide.s.placed": { en: "{n}/8 roles placed", th: "วางแล้ว {n}/8 ตำแหน่ง" },
  "guide.s.up": { en: "Move up", th: "เลื่อนขึ้น" },
  "guide.s.down": { en: "Move down", th: "เลื่อนลง" },
  "guide.s.delete": { en: "Delete", th: "ลบ" },
  "guide.s.deleteAsk": {
    en: "Delete this picture and every role's spot on it?",
    th: "ลบภาพนี้และจุดของทุกตำแหน่งในภาพนี้?",
  },
  "guide.s.uploading": { en: "Uploading…", th: "กำลังอัปโหลด…" },
  "guide.s.uploadFail": { en: "Couldn't upload the picture: {msg}", th: "อัปโหลดภาพไม่สำเร็จ: {msg}" },
  "guide.s.notPicture": { en: "That file isn't a picture.", th: "ไฟล์นี้ไม่ใช่ภาพ" },
  "feedback.title": { en: "Feedback", th: "แจ้งเรื่องถึงผู้ดูแล" },
  "feedback.intro": {
    en: "Anything the FC should know, or anything on this site that is wrong. It goes to the admins and stays between you and them.",
    th: "มีอะไรอยากบอก FC หรือเจออะไรผิดพลาดในเว็บ ส่งมาได้เลย เรื่องนี้จะเห็นแค่คุณกับผู้ดูแลเท่านั้น",
  },
  "feedback.signIn": {
    en: "Sign in to send feedback — a thread needs somebody to reply to.",
    th: "เข้าสู่ระบบก่อนถึงจะส่งเรื่องได้ เพราะต้องมีคนให้ตอบกลับ",
  },
  "feedback.new": { en: "New thread", th: "เปิดเรื่องใหม่" },
  "feedback.subject": { en: "What is this about?", th: "เรื่องอะไร" },
  "feedback.body": { en: "Tell them the rest…", th: "เล่ารายละเอียด…" },
  "feedback.imageOpen": {
    en: "Attached picture",
    th: "รูปที่แนบมา",
  },
  "feedback.attachTitle": {
    en: "Drag & drop a screenshot",
    th: "ลากรูปมาวางเพื่อแนบ",
  },
  "feedback.attachLimit": {
    en: "up to {n} pictures",
    th: "แนบได้สูงสุด {n} รูป",
  },
  "feedback.attachMore": {
    en: "Drop another",
    th: "วางเพิ่มได้อีก",
  },
  "feedback.tooMany": {
    en: "Up to {n} pictures on one message",
    th: "แนบได้สูงสุด {n} รูปต่อหนึ่งข้อความ",
  },
  "feedback.noBucket": {
    en: "Attachment storage is not set up yet — tell an admin",
    th: "ที่เก็บไฟล์แนบยังไม่ถูกตั้งค่า แจ้งแอดมินได้เลย",
  },
  "feedback.reply": { en: "Write a reply…", th: "เขียนตอบกลับ…" },
  "feedback.send": { en: "Send", th: "ส่ง" },
  "feedback.pick": { en: "Pick a thread to read it.", th: "เลือกเรื่องที่ต้องการอ่าน" },
  "feedback.empty": {
    en: "You have not sent anything yet.",
    th: "คุณยังไม่เคยส่งเรื่องเข้ามา",
  },
  "feedback.emptyAdmin": {
    en: "Nobody has sent anything yet.",
    th: "ยังไม่มีใครส่งเรื่องเข้ามา",
  },
  "feedback.close": { en: "Mark as done", th: "ปิดเรื่อง" },
  "feedback.reopen": { en: "Reopen", th: "เปิดเรื่องใหม่" },
  "feedback.closed": { en: "Done", th: "ปิดแล้ว" },
  "feedback.member": { en: "Member", th: "สมาชิก" },
  "feedback.adminSide": { en: "Admin", th: "ผู้ดูแล" },
  "feedback.you": { en: "you", th: "คุณ" },
  "notif.feedback": {
    // Named, now that the face beside it is theirs. "New message in feedback"
    // was the one line in the panel that said nothing about who.
    en: "{who} wrote on the feedback page.",
    th: "{who} เขียนข้อความในหน้า Feedback",
  },
  "nav.myPage": { en: "My page", th: "หน้าของคุณ" },
  "member.achvKept": {
    en: "Private now — last read earlier",
    th: "ตอนนี้ปิดอยู่ — ข้อมูลจากที่อ่านไว้ก่อนหน้า",
  },
  "member.achvKeptOn": {
    en: "Private now — read {on}",
    th: "ตอนนี้ปิดอยู่ — อ่านไว้เมื่อ {on}",
  },
  "member.achvPrivate": {
    en: "Achievements private",
    th: "ตั้ง Achievement เป็นส่วนตัว",
  },
  "member.collectUnknown": {
    en: "Not on FFXIV Collect yet",
    th: "ยังไม่มีข้อมูลใน FFXIV Collect",
  },
  "nav.editProfile": { en: "Edit profile", th: "แก้ไขโปรไฟล์" },
  "nav.town": { en: "Cash Town (beta)", th: "Cash Town (ทดลอง)" },
  "nav.admin": { en: "Admin panel", th: "หน้าผู้ดูแล" },
  "nav.language": { en: "Language", th: "ภาษา" },
  "nav.theme": { en: "Appearance", th: "ธีมเว็บไซต์" },
  "nav.display": { en: "Language and theme", th: "ภาษาและธีม" },
  "nav.themeLight": { en: "Light", th: "สว่าง" },
  "nav.themeDark": { en: "Dark", th: "มืด" },
  "nav.gallery": { en: "Gallery", th: "แกลเลอรี" },
  /* The header tab only. The page is still called the gallery everywhere it is
     linked to from inside the site; this is the one place that has to warn
     somebody before they arrive. */
  "nav.marketWip": { en: "Market (WIP)", th: "ตลาด (WIP)" },
  "nav.market": { en: "Market", th: "ตลาด" },
  "nav.aqua": { en: "Aqua's page", th: "หน้าของ Aqua" },
  "nav.staff": { en: "Crew page", th: "หน้า Crew" },
  "nav.party": { en: "Party finder", th: "หาปาร์ตี้" },
  // The hamburger, and the sheet it opens. Only ever seen on a narrow screen.
  "nav.menu": { en: "Menu", th: "เมนู" },
  "nav.menuOpen": { en: "Open menu", th: "เปิดเมนู" },
  // Short forms, for the bar along the bottom of a phone. "Leaderboards" under
  // a 20px icon in a fifth of a 390px screen is not a label, it is a smudge.
  "nav.ranks": { en: "Ranks", th: "อันดับ" },
  "nav.partyShort": { en: "Party", th: "ปาร์ตี้" },
  "nav.more": { en: "More", th: "เพิ่มเติม" },

  // ── Gallery ─────────────────────────────────────────────────────────
  "gallery.eyebrow": { en: "Gallery", th: "แกลเลอรี" },
  "gallery.title": { en: "Screenshots", th: "รูปจากสมาชิก" },
  "gallery.intro": {
    en: "GPose shots and anything else worth showing. Click a picture to open it, leave a popoto or a comment, or copy a link to send to somebody.",
    th: "รูป GPose หรืออะไรก็ตามที่อยากอวด กดที่รูปเพื่อเปิดดู แล้วให้ popoto คอมเมนต์ หรือก็อปลิงก์ไปส่งให้คนอื่นดูได้",
  },
  "gallery.empty": {
    en: "Nothing here yet — be the first to post something.",
    th: "ยังไม่มีรูปเลย เป็นคนแรกก็ได้นะ",
  },
  "gallery.post": { en: "Post a picture", th: "โพสต์รูป" },
  "gallery.posting": { en: "Posting…", th: "กำลังโพสต์…" },
  "gallery.choose": { en: "Choose a picture", th: "เลือกรูป" },
  "gallery.limits": { en: "PNG or JPG, up to 8MB", th: "PNG หรือ JPG ไม่เกิน 8MB" },
  "gallery.captionPlaceholder": {
    en: "Say something about it (optional)",
    th: "เขียนอะไรสักหน่อยก็ได้ (ไม่ใส่ก็ได้)",
  },
  "gallery.notImage": { en: "That is not an image", th: "ไฟล์นี้ไม่ใช่รูป" },
  "gallery.tooBig": { en: "Too big — the limit is 8MB", th: "ไฟล์ใหญ่เกิน จำกัดที่ 8MB" },
  "gallery.noBucket": {
    en: "Storage is not set up yet — run supabase/migration_v9.sql",
    th: "ยังไม่ได้ตั้งค่าที่เก็บไฟล์ — ต้องรัน supabase/migration_v9.sql ก่อน",
  },
  "gallery.gateAnon": {
    en: "Sign in to post a picture.",
    th: "ต้องเข้าสู่ระบบก่อนถึงจะโพสต์รูปได้",
  },
  "gallery.gateUnverified": {
    en: "Posting needs a character you have verified as yours — it takes a minute.",
    th: "การโพสต์ต้องยืนยันตัวละครของตัวเองก่อน ใช้เวลาแป๊บเดียว",
  },
  "gallery.popoto": { en: "Send popoto", th: "Send popoto" },
  "gallery.popotoSent": { en: "Popoto sent", th: "ส่ง popoto แล้ว" },
  "gallery.share": { en: "Copy link", th: "ก็อปลิงก์" },
  "gallery.copied": { en: "Link copied", th: "ก็อปแล้ว" },
  "gallery.comments": { en: "Comments", th: "คอมเมนต์" },
  "gallery.noComments": { en: "No comments yet", th: "ยังไม่มีคอมเมนต์" },
  "gallery.writeComment": { en: "Write a comment…", th: "เขียนคอมเมนต์…" },
  "gallery.send": { en: "Send", th: "ส่ง" },
  "gallery.signInToReact": {
    en: "Sign in to leave a popoto or a comment",
    th: "เข้าสู่ระบบเพื่อให้ popoto หรือคอมเมนต์",
  },
  "gallery.byMember": { en: "Screenshots", th: "รูปที่โพสต์ไว้" },
  "gallery.hide": { en: "Hide", th: "ซ่อน" },
  "gallery.hideThisOne": { en: "Hide this picture", th: "ซ่อนรูปนี้" },
  "gallery.confirmHidePost": {
    en: "Hide this post? It comes off the gallery and off the member page, and you can put it back whenever you like.",
    th: "ซ่อนโพสต์นี้ไหม? มันจะหายไปจากแกลเลอรีและหน้าสมาชิก แต่เอากลับมาเมื่อไหร่ก็ได้",
  },
  "gallery.confirmHideImage": {
    en: "Hide this picture? The rest of the post stays where it is.",
    th: "ซ่อนรูปนี้ไหม? รูปอื่นในโพสต์ยังอยู่เหมือนเดิม",
  },
  "gallery.confirmDeletePost": {
    en: "Delete this post for good? The pictures, the popoto and the comments all go with it, and none of it comes back.",
    th: "ลบโพสต์นี้ถาวรไหม? รูป popoto และคอมเมนต์จะหายไปทั้งหมด และเอากลับมาไม่ได้",
  },
  "gallery.confirmDeleteImage": {
    en: "Delete this picture for good? Hiding it instead keeps it, and you can put it back later.",
    th: "ลบรูปนี้ถาวรไหม? ถ้าเลือกซ่อนแทน รูปจะยังอยู่และเอากลับมาได้ทีหลัง",
  },
  "gallery.hiddenByAdmin": {
    en: "An admin took this down. Only an admin can put it back.",
    th: "แอดมินเอาโพสต์นี้ลง มีแต่แอดมินที่เอากลับมาได้",
  },
  "gallery.hiddenByYou": {
    en: "Only you can see this. Restore it to put it back on the wall.",
    th: "ตอนนี้มีแค่คุณที่เห็น กด \"เอากลับมา\" เพื่อให้มันกลับไปอยู่บนหน้าแกลเลอรี",
  },
  "gallery.restore": { en: "Restore", th: "เอากลับมา" },
  "gallery.hiddenTag": { en: "Hidden", th: "ซ่อนอยู่" },
  "gallery.editCaption": { en: "Edit caption", th: "แก้คำบรรยาย" },
  "gallery.save": { en: "Save", th: "บันทึก" },
  "gallery.noCaption": { en: "No caption", th: "ยังไม่มีคำบรรยาย" },
  "gallery.search": {
    en: "Search captions or who posted…",
    th: "ค้นจากคำบรรยาย หรือชื่อคนโพสต์…",
  },
  "gallery.sortHot": { en: "Hot right now", th: "Hot right now" },
  "gallery.sortNew": { en: "Newest", th: "Newest" },
  "gallery.sortTop": { en: "Most popoto", th: "Most popoto" },
  "gallery.loadingMore": { en: "Loading more…", th: "กำลังโหลดเพิ่ม…" },
  /* Names who took them rather than how they are doing. "What is popular" is a
     ranking, and a ranking invites people to check where theirs came — which is
     not what a wall of screenshots from your own FC is for. */
  "gallery.hotHeading": {
    en: "Snapshots from the FC",
    th: "ภาพจากเพื่อนๆ ใน FC",
  },
  "gallery.seeAll": { en: "See all", th: "ดูทั้งหมด" },
  "gallery.hotHow": {
    en: "How does Hot right now decide?",
    th: "Hot right now เรียงยังไง?",
  },
  "lb.howScored": {
    en: "How is this scored?",
    th: "คะแนนคิดยังไง?",
  },
  "lb.rowMeasure": {
    en: "{p} points from {n} rare achievements",
    th: "{p} แต้ม จาก achievement หายาก {n} รายการ",
  },
  "lb.ofDedicated": {
    en: "{s}% of holding every rare {k} achievement still worth chasing",
    th: "คิดเป็น {s}% ของการเก็บ achievement {k} หายากครบทุกอันที่ยังพอเก็บได้",
  },
  "lb.pastCeiling": {
    en: "Past the {c} points that would take.",
    th: "เกินเพดาน {c} แต้มไปแล้ว",
  },
  // ── The poll on the gallery page ───────────────────────────────────
  "poll.heading": { en: "The FC is deciding", th: "FC กำลังโหวต" },
  "poll.daysLeft": { en: "{n} days left", th: "เหลืออีก {n} วัน" },
  "poll.hoursLeft": { en: "{n} hours left", th: "เหลืออีก {n} ชั่วโมง" },
  "poll.closed": { en: "closed", th: "ปิดโหวตแล้ว" },
  "poll.oneEach": { en: "One vote each.", th: "โหวตได้คนละ 1 สิทธิ์" },
  "poll.canChange": {
    en: "Your answer is in. You can change it until the poll closes.",
    th: "บันทึกคำตอบแล้ว เปลี่ยนใจได้จนกว่าจะปิดโหวต",
  },
  "poll.votes": { en: "{n} votes", th: "{n} เสียง" },
  "poll.signIn": {
    en: "Sign in to vote.",
    th: "เข้าสู่ระบบเพื่อโหวต",
  },
  "poll.needCharacter": {
    en: "Claim and verify your character to vote — this decides a leaderboard, so one vote has to mean one member.",
    th: "ต้องอ้างสิทธิ์และยืนยันตัวละครก่อนจึงจะโหวตได้ เพราะผลโหวตมีผลกับ leaderboards หนึ่งเสียงจึงต้องเท่ากับหนึ่งคน",
  },
  // ── The domain vote on the front page ──────────────────────────────
  "domain.heading": { en: "The FC is choosing a domain", th: "FC กำลังโหวตโดเมน" },
  "domain.results": { en: "Domain vote results", th: "ผลโหวตชื่อโดเมน" },
  "domain.question": {
    en: "Which domain should this site move to?",
    th: "เว็บนี้ควรย้ายไปใช้โดเมนอะไรดี?",
  },
  "domain.howTo": {
    en: "One vote each, and you can change it until the vote closes.",
    th: "โหวตได้คนละ 1 ชื่อ เปลี่ยนใจได้จนกว่าจะปิดโหวต",
  },
  "domain.top": { en: "most votes", th: "คะแนนสูงสุด" },
  "domain.needCharacter": {
    en: "Link and verify your character to vote — one vote has to mean one member.",
    th: "ต้องผูกและยืนยันตัวละครก่อนถึงจะโหวตได้ เพื่อให้หนึ่งเสียงเท่ากับสมาชิกหนึ่งคน",
  },
  "domain.verify": { en: "Verify on your profile", th: "ไปยืนยันที่โปรไฟล์" },
  // ── Who gave the potatoes ──────────────────────────────────────────
  "popoto.whoGave":{ en: "{n} popoto, from", th: "popoto {n} ครั้ง จาก" },
  "popoto.seeAll": { en: "Click to see all {n}", th: "กดเพื่อดูทั้ง {n} คน" },
  "lb.topTen": { en: "Top 10 in the FC", th: "10 อันดับแรกของ FC" },
  "lb.full": { en: "See all", th: "ดูทั้งหมด" },
  "lb.popoto": { en: "Popoto", th: "Popoto" },
  "lb.popotoHint": {
    en: "from Send popoto on their profile",
    th: "จากปุ่ม Send popoto ในหน้าโปรไฟล์",
  },
  "lb.gallery": { en: "Gallery popoto", th: "Popoto จากรูป" },
  "lb.galleryHint": {
    en: "shared between everybody in each picture",
    th: "แบ่งกันทุกคนที่อยู่ในรูป",
  },
  // The popoto boards' three spans. The profile page keeps its all-time count.
  "lb.period": { en: "Which popoto to count", th: "ช่วงเวลาที่นับ popoto" },
  "lb.thisMonth": { en: "This month", th: "เดือนนี้" },
  "lb.thisYear": { en: "This year", th: "ปีนี้" },
  "lb.allTime": { en: "All time", th: "ทั้งหมด" },
  "lb.noneMonth": {
    en: "Nobody yet this month. Yours could be the first.",
    th: "เดือนนี้ยังไม่มีใครได้เลย เป็นคนแรกที่ส่งให้ก็ได้นะ",
  },
  "lb.noneYear": {
    en: "Nobody yet this year. Yours could be the first.",
    th: "ปีนี้ยังไม่มีใครได้เลย เป็นคนแรกที่ส่งให้ก็ได้นะ",
  },
  "lb.noneAll": {
    en: "Nobody yet. Yours could be the first.",
    th: "ยังไม่มีใครได้เลย เป็นคนแรกที่ส่งให้ก็ได้นะ",
  },
  "lb.failed": { en: "This board didn't load.", th: "โหลดอันดับไม่สำเร็จ" },
  "lb.retry": { en: "Try again", th: "ลองใหม่" },
  "lb.counting": { en: "Counting popoto…", th: "กำลังนับ popoto…" },
  // Under the popoto rows on the front page, which count this month too.
  "lb.monthNote": { en: "(this month)", th: "(เดือนนี้)" },
  "gallery.cover": { en: "Cover", th: "รูปหน้าปก" },
  "gallery.openPoster": { en: "Post a picture", th: "โพสต์รูป" },
  "gallery.closePoster": { en: "Not now", th: "ไว้ก่อน" },
  "gallery.top": { en: "Back to top", th: "กลับขึ้นบน" },
  "gallery.tagTitle": { en: "Who is in this picture", th: "ใครอยู่ในรูปนี้" },
  "gallery.tagHint": {
    en: "A picture you are tagged in appears on your page too — once you agree to it.",
    th: "รูปที่คุณถูกแท็กจะไปขึ้นที่หน้าของคุณด้วย หลังจากคุณกดยืนยันแล้ว",
  },
  "gallery.tagPending": { en: "waiting", th: "รอยืนยัน" },
  "gallery.tagConfirm": { en: "Confirm", th: "ยืนยัน" },
  "gallery.tagConfirmFor": { en: "Agree for them", th: "ยืนยันให้" },
  "gallery.tagRemove": { en: "Remove tag", th: "เอาแท็กออก" },
  "gallery.tagNone": { en: "Nobody tagged yet", th: "ยังไม่ได้แท็กใคร" },
  "gallery.tagWaitingYou": {
    en: "Somebody tagged you in this picture. It shows on your page only if you agree.",
    th: "มีคนแท็กคุณในรูปนี้ รูปจะไปขึ้นที่หน้าของคุณก็ต่อเมื่อคุณกดยืนยัน",
  },
  "gallery.pendingTitle": { en: "Tagged in a picture", th: "ถูกแท็กในรูป" },
  "gallery.pendingHint": {
    en: "Say yes and it joins your gallery. Say no and the tag is gone.",
    th: "ถ้ายืนยัน รูปจะไปอยู่ในแกลเลอรีของคุณ ถ้าไม่ แท็กจะถูกลบทิ้ง",
  },
  "gallery.pendingNone": {
    en: "Nothing waiting for you.",
    th: "ไม่มีรูปที่รอคุณยืนยัน",
  },
  "gallery.tagDecline": { en: "No thanks", th: "ไม่เอา" },
  "gallery.tagOnPhoto": { en: "Tag on the photo", th: "แท็กบนรูป" },
  "gallery.tagClickFace": {
    en: "Click the person in the picture",
    th: "คลิกที่ตัวคนในรูป",
  },
  "gallery.tagWho": { en: "Who is this?", th: "คนนี้คือใคร?" },
  "gallery.tagDone": { en: "Done", th: "เสร็จแล้ว" },
  "gallery.tagGuest": { en: "Guest", th: "ไม่ใช่สมาชิก FC" },
  "gallery.tagGuestAs": {
    en: "Not in the FC — tag as “{name}”",
    th: "ไม่ได้อยู่ใน FC — แท็กเป็น “{name}”",
  },
  "gallery.tagPinned": { en: "Pinned on the picture", th: "ปักหมุดไว้ในรูป" },
  "gallery.tagShowAll": { en: "Show everyone", th: "แสดงแท็กทั้งหมด" },
  "gallery.tagHideAll": { en: "Hide the tags", th: "ซ่อนแท็ก" },
  "notif.title": { en: "Notifications", th: "การแจ้งเตือน" },
  "notif.empty": { en: "Nothing new.", th: "ยังไม่มีอะไรใหม่" },
  "notif.back": { en: "Send one back", th: "ส่งคืนบ้าง" },
  "notif.backSending": { en: "Sending…", th: "กำลังส่ง…" },
  "notif.backDone": {
    en: "Sent back today",
    th: "วันนี้ส่ง popoto ให้แล้ว",
  },
  "notif.backAll": {
    en: "Send one back to all {n}",
    th: "ส่ง popoto คืนทั้งหมด ({n})",
  },
  "notif.clear": { en: "Clear", th: "เคลียร์" },
  "notif.clearTitle": {
    en: "Clear these from the bell. Nothing is deleted — they stay in "
        + "all notifications.",
    th: "เอาออกจากกระดิ่ง ไม่ได้ลบทิ้ง ยังดูได้ในการแจ้งเตือนทั้งหมด",
  },
  // The empty panel says which kind of empty it is. "Nothing new" after
  // pressing Clear reads as though the button threw the lot away, and the
  // whole point of this one is that it did not.
  "notif.emptyCleared": {
    en: "All clear. Everything is still below, in all notifications.",
    th: "เคลียร์หมดแล้ว ทุกอย่างยังอยู่ครบในการแจ้งเตือนทั้งหมด ด้านล่าง",
  },
  "notif.seeAll": {
    en: "Everything before this",
    th: "ดูการแจ้งเตือนทั้งหมด",
  },
  "notif.past": {
    en: "All notifications",
    th: "การแจ้งเตือนทั้งหมด",
  },
  "notif.pastNone": {
    en: "Nothing here yet.",
    th: "ยังไม่มีการแจ้งเตือน",
  },
  // The archive's own filter, before the group chips. See QUIET_GROUPS.
  "notif.pastAll": { en: "All", th: "ทั้งหมด" },
  /*
   * Which news the bell counts (v96). Said once at the top of the list what
   * turning one off does and does not do, because "off" on a notification
   * setting usually means "never tell me", and here it means "don't count it".
   */
  "notif.quietTitle": { en: "Notification settings", th: "ตั้งค่าการแจ้งเตือน" },
  "notif.quietWhy": {
    en: "Untick a kind to take it out of the bell and the red count. It still "
        + "pops up in the corner while you are on the site, and it is still in "
        + "all notifications.",
    th: "ติ๊กออกเพื่อไม่ให้ขึ้นในกระดิ่งและไม่นับในตัวเลขสีแดง ถ้าเข้ามาตอนเปิดเว็บอยู่จะยังเด้งที่มุมจอ "
        + "และยังดูย้อนหลังได้ในการแจ้งเตือนทั้งหมด",
  },
  "notif.qPopoto": { en: "Popoto", th: "Popoto" },
  "notif.qPopotoHint": {
    en: "Somebody sent a popoto to you, or to a picture you are in.",
    th: "มีคนส่ง popoto ให้คุณ หรือให้รูปที่มีคุณอยู่",
  },
  "notif.qWallet": { en: "Gil", th: "เงิน gil" },
  "notif.qWalletHint": {
    en: "Gil into your wallet. The total is always on the wallet itself.",
    th: "ได้เงินเข้ากระเป๋าสะสม (ยอดรวมดูได้ที่กระเป๋าเสมอ)",
  },
  "notif.qParty": { en: "Parties", th: "ปาร์ตี้" },
  "notif.qPartyHint": {
    en: "Chat in your parties, people joining or dropping out, an hour to go, "
        + "being moved, and a party you were looking for going up.",
    th: "แชทในปาร์ตี้, มีคนเข้า/ออก, ใกล้เวลาเริ่ม, ถูกย้ายที่นั่ง, มีปาร์ตี้ที่คุณหาอยู่เปิดแล้ว",
  },
  "notif.qComments": { en: "Replies", th: "ความเห็น" },
  "notif.qCommentsHint": {
    en: "Somebody replied under your picture, your contest look or your announcement.",
    th: "มีคนตอบใต้รูป ผลงานประกวด หรือประกาศของคุณ",
  },
  "notif.quietDone": { en: "Done", th: "เสร็จ" },
  "notif.quietFail": {
    en: "That did not save. Try again in a moment.",
    th: "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง",
  },
  // The event line. Written as a running total rather than as "+1", because
  // the number somebody wants after a month of this is how many they have, and
  // "+1" makes them do the addition themselves every evening.
  "notif.evercold": {
    en: "Today's entry is yours — {n} in the draw so far 🥔",
    th: "ได้รับสิทธิ์ของวันนี้แล้ว — รวมทั้งหมด {n} สิทธิ์ 🥔",
  },
  // A correction to the line above, sent by hand to whoever it undercounted.
  // It gives only what is true now, the total: the apology is the news, and
  // which evening was short is arithmetic nobody asked to do.
  "notif.evercoldFix": {
    en: "Sorry, we sent you the wrong entry count. You have {n} in the draw 🥔",
    th: "ขออภัย ระบบแจ้งจำนวนสิทธิ์ผิด ที่ถูกต้องคือรวมทั้งหมด {n} สิทธิ์ 🥔",
  },
  // The event's own name, under the line rather than in it. A notification's
  // first line is what just happened; which draw it belongs to is the answer
  // to the next question, and putting both on one line makes the sentence
  // longer than the toast is wide.
  "notif.evercoldEvent": {
    en: "Popoto :Road to Evercold Event",
    th: "Popoto :Road to Evercold Event",
  },
  "adm.spanEvent": { en: "The event", th: "ช่วงกิจกรรม" },
  "notif.open": { en: "Open", th: "เปิดดู" },
  "notif.look": { en: "Look first", th: "ดูรูปก่อน" },
  "notif.tagged": {
    en: "{who} tagged you in a picture.",
    th: "{who} แท็กคุณในรูป",
  },
  "notif.commented": {
    en: "{who} commented on your picture.",
    th: "{who} คอมเมนต์รูปของคุณ",
  },
  // Only ever sent to whoever entered the look (v100).
  "notif.contestTalk": {
    en: "{who} commented on your contest look.",
    th: "{who} คอมเมนต์ผลงานประกวดของคุณ",
  },
  "notif.popoto": {
    en: "{who} sent you a popoto.",
    th: "{who} ส่ง popoto ให้คุณ",
  },
  // One in a hundred arrives wrapped, with a line from somebody in the FC.
  "notif.popotoRare": {
    en: "{who} sent you a popoto… but this doesn't look like an ordinary popoto.",
    th: "{who} ส่ง popoto ให้คุณ… แต่เหมือน popoto อันนี้จะไม่ใช่ popoto ธรรมดา",
  },
  /* ── Prizes somebody has to hand over ─────────────────────────────── */
  // Four sentences for one prize: it was won, it was claimed, somebody said
  // something about it, it changed hands.
  "notif.prizeWin": {
    en: "You have won something. It is waiting in your inventory.",
    th: "คุณได้รับของรางวัล! ไปดูได้ที่ inventory ของคุณ",
  },
  "notif.prizeClaim": {
    en: "{who} has claimed a prize and is waiting to be handed it.",
    th: "{who} กดรับของรางวัลแล้ว รอนัดรับอยู่",
  },
  // No name: which admin answered is not part of the conversation. See
  // FACELESS in NotificationBell and v89.
  "notif.prizeTalk": {
    en: "An admin answered about your prize.",
    th: "แอดมินตอบเรื่องของรางวัลของคุณแล้ว",
  },
  "notif.prizeAsk": {
    en: "{who} said something about the prize they claimed.",
    th: "{who} ส่งข้อความเรื่องของรางวัลที่กดรับไว้",
  },
  // Which prize, when the row has been told which: "you have won something"
  // was true and useless, and the name is sitting on the win.
  "notif.prizeWinNamed": {
    en: "You have won {prize}. It is waiting in your inventory.",
    th: "คุณได้รับ {prize}! ไปดูได้ที่ inventory ของคุณ",
  },
  "notif.prizeDoneNamed": {
    en: "{prize} has been handed over. Enjoy it.",
    th: "ส่ง {prize} ให้คุณเรียบร้อยแล้ว ขอให้สนุกนะ",
  },
  "notif.prizeDone": {
    en: "Your prize has been handed over. Enjoy it.",
    th: "ส่งของรางวัลให้คุณเรียบร้อยแล้ว ขอให้สนุกนะ",
  },
  /* ── The wallet filling up ────────────────────────────────────────── */
  // Two sentences, because one is news and the other is something to go and
  // do. See v91.
  "notif.walletDrop": {
    en: "{n} gil into your wallet.",
    th: "ได้เงิน {n} gil เข้ากระเป๋าสะสมแล้ว",
  },
  "notif.walletFull": {
    en: "Your wallet is at {n} gil — enough to cash out whenever you like.",
    th: "กระเป๋าเงินสะสมมี {n} gil แล้ว กดแลกเป็นรางวัลได้เลยเมื่อไหร่ก็ได้",
  },
  /* ── What one popoto can turn into, on one bar ────────────────────── */
  "prize.oddsTitle": { en: "What one popoto can turn into", th: "popoto 1 ลูก ออกอะไรได้บ้าง" },
  "prize.oddsSub": {
    en: "as it is set right now, per popoto sent to somebody else",
    th: "ตามที่ตั้งไว้ตอนนี้ ต่อ popoto 1 ลูกที่ส่งให้คนอื่น",
  },
  "prize.oddsPopoto": { en: "Rare popoto", th: "Popoto แรร์" },
  "prize.oddsOrdinary": { en: "ordinary", th: "ธรรมดา" },
  "prize.oddsSomething": {
    en: "Something happens on {pct}% of them — about one popoto in {n}.",
    th: "มีอะไรเกิดขึ้น {pct}% — ประมาณ 1 ใน {n} ลูก",
  },
  "prize.oddsNothing": {
    en: "Nothing can happen at the moment: every switch above is off.",
    th: "ตอนนี้ยังไม่มีอะไรออกได้เลย เพราะสวิตช์ด้านบนปิดอยู่ทั้งหมด",
  },
  // A percentage cannot say whether a thing is a Tuesday event or a Christmas
  // one. These turn it into the sentence somebody setting a prize is trying
  // to write, using how many popotos the FC actually sends.
  "prize.oddsPace": {
    en: "The FC sends about {n} popotos a day",
    th: "FC ส่ง popoto เฉลี่ยวันละ ~{n} ลูก",
  },
  "prize.oddsPaceSomething": {
    en: "so something lands {when}",
    th: "จึงมีคนได้อะไรสักอย่าง {when}",
  },
  "prize.oddsPerDay": { en: "≈ {n}/day", th: "≈ {n} ครั้ง/วัน" },
  "prize.oddsEveryDays": { en: "≈ every {n} days", th: "≈ ทุก {n} วัน" },
  "prize.oddsEveryMonths": { en: "≈ every {n} months", th: "≈ ทุก {n} เดือน" },
  "prize.oddsRunsOut": { en: "stock lasts ~{n} days", th: "ของหมดใน ~{n} วัน" },
  "prize.oddsIfAllOn": {
    en: "With everything switched on: something happens {pct}% of the time, ordinary {rest}%.",
    th: "ถ้าเปิดทั้งหมด: มีอะไรเกิดขึ้น {pct}% · ธรรมดา {rest}%",
  },
  "prize.oddsOverlap": {
    en: "These are separate rolls, so one popoto can do two things at once — a {pct}% chance of that. It is why the total is not a hundred minus the sum.",
    th: "แต่ละอย่างสุ่มแยกกัน popoto ลูกเดียวจึงออกได้มากกว่าหนึ่งอย่าง (โอกาส {pct}%) ตัวเลขรวมจึงไม่ใช่ 100 ลบผลรวมพอดี",
  },
  "prize.oddsOfThose": {
    en: "Of the ones that do turn into something:",
    th: "ในบรรดาลูกที่ออกอะไรสักอย่าง แบ่งเป็น:",
  },
  "prize.oddsToReceiver": { en: "to whoever received it", th: "คนรับได้" },
  "prize.oddsToSender": { en: "to whoever sent it", th: "คนส่งได้" },
  "prize.oddsToBoth": { en: "to both of them", th: "ได้ทั้งคู่" },
  "prize.oddsPaused": { en: "paused · would be {pct}%", th: "พักอยู่ · ถ้าเปิดคือ {pct}%" },
  // Its own switch is on and the one over all of them is not, which is the
  // state somebody reaches by turning a prize on and scrolling past the top
  // of the tab. Saying only "off" there reads as the site not having noticed.
  "prize.oddsWaitingSwitch": {
    en: "on, but the draw is switched off up top · would be {pct}%",
    th: "เปิดแล้ว แต่สวิตช์ใหญ่ด้านบนยังปิด · ถ้าเปิดคือ {pct}%",
  },
  "prize.oddsSoldOut": { en: "none left", th: "ของหมดแล้ว" },
  // A gil prize is on, and the wallet it pays into is not. Its own state, for
  // the same reason as the one above: a line that cannot say which control to
  // go and press reads as a bug.
  "prize.oddsWaitingWallet": {
    en: "on, but the wallet is switched off · would be {pct}%",
    th: "เปิดแล้ว แต่กระเป๋าเงินยังปิดอยู่ · ถ้าเปิดคือ {pct}%",
  },
  "prize.oddsDaily": {
    en: "Drawn once a day rather than once a popoto, so they are not on the bar: {list}",
    th: "สุ่มวันละครั้ง ไม่ได้สุ่มต่อ popoto จึงไม่อยู่บนแถบ: {list}",
  },
  "prize.oddsNoRare": {
    en: "The rare popoto's own chance is not shown: those numbers belong to whoever keeps the flavours, and this screen does not make an exception of them. The bar above counts the prizes only.",
    th: "ไม่ได้แสดงโอกาสของ popoto แรร์ เพราะตัวเลขชุดนั้นเป็นของผู้ดูแลรสชาติ หน้านี้ไม่ยกเว้นให้ แถบด้านบนจึงนับเฉพาะของรางวัล",
  },
  "prize.openInInventory": { en: "See it in your profile", th: "ไปดูที่หน้าโปรไฟล์" },
  "prize.inventory": { en: "Popoto prizes", th: "ของรางวัลจากการส่ง Popoto" },
  "prize.inventoryNew": {
    en: "{n} waiting to be claimed. Press claim and an admin will arrange to hand it over in game.",
    th: "มี {n} ชิ้นที่ยังไม่ได้กดรับ กดรับแล้วแอดมินจะนัดส่งของให้ในเกม",
  },
  "prize.inventoryHint": {
    en: "Claimed. Talk to the admins below to arrange when to meet — it leaves this list once it has been handed over.",
    th: "กดรับแล้ว คุยกับแอดมินด้านล่างเพื่อนัดเวลารับของได้เลย — พอได้รับของแล้วรายการจะหายไปจากตรงนี้",
  },
  "prize.wonOn": { en: "Won {when}", th: "ได้เมื่อ {when}" },
  "prize.claimedOn": { en: "claimed {when}", th: "กดรับเมื่อ {when}" },
  "prize.claim": { en: "Claim it", th: "กดรับของ" },
  "prize.openChat": { en: "Messages", th: "ข้อความ" },
  "prize.hideChat": { en: "Hide", th: "ซ่อน" },
  "prize.chatHint": {
    en: "Say when you are usually online and which character to whisper. An admin answers here.",
    th: "บอกเวลาที่ออนบ่อยและชื่อตัวละครที่ให้กระซิบหาได้เลย แอดมินจะตอบตรงนี้",
  },
  "prize.chatEmpty": {
    en: "Nothing said yet. Start here.",
    th: "ยังไม่มีใครพิมพ์อะไร เริ่มได้เลย",
  },
  "prize.chatSay": { en: "Write a message", th: "พิมพ์ข้อความ" },
  "prize.chatClosed": {
    en: "Handed over. This conversation is finished.",
    th: "ส่งของเรียบร้อยแล้ว ห้องนี้ปิดแล้ว",
  },
  "prize.sideWinner": { en: "The winner", th: "ผู้ได้รับรางวัล" },
  "prize.sideAdmin": { en: "Admin", th: "แอดมิน" },
  /* ── The wallet on the profile page ───────────────────────────────── */
  "wallet.title": { en: "Gil wallet", th: "กระเป๋าเงินสะสม" },
  "wallet.what": {
    en: "Small gil from popotos you send lands here and adds up. Cash it out whenever it is past the line.",
    th: "เงินก้อนเล็กๆ จากการส่ง popoto จะเข้ามาสะสมตรงนี้ พอเลยเส้นแล้วจะกดแลกเมื่อไหร่ก็ได้",
  },
  // Past the bar the percentage carries on climbing, because leaving it to
  // fill is a thing somebody might choose and the screen should say so.
  "wallet.ready": {
    en: "Ready to cash out · {pct}% of the line",
    th: "พร้อมแลกแล้ว · {pct}% ของเกณฑ์",
  },
  "wallet.toGo": { en: "{n} gil to go", th: "อีก {n} gil ถึงจะแลกได้" },
  "wallet.earned": { en: "{n} gil earned in all", th: "ได้มาทั้งหมด {n} gil" },
  "wallet.take": { en: "Cash it out", th: "แลกเป็นรางวัล" },
  "wallet.takeAsk": {
    en: "Cash out {n} gil? It becomes a prize an admin hands over in game, and the wallet starts again from nought — anything that lands after this goes into the next one.",
    th: "แลก {n} gil เลยไหม? จะกลายเป็นของรางวัลที่แอดมินนัดส่งให้ในเกม แล้วกระเป๋าจะเริ่มนับใหม่จาก 0 — เงินที่ได้หลังจากนี้จะเข้ากระเป๋าใบถัดไป",
  },
  "wallet.tookIt": {
    en: "{n} gil is on its way — it is in your prizes below, and an admin will arrange to hand it over.",
    th: "แลก {n} gil เรียบร้อย ดูได้ที่รายการของรางวัลด้านล่าง แอดมินจะนัดส่งให้",
  },
  "wallet.needVerify": {
    en: "Verify your character first. Nothing is paid into a wallet the site cannot hand gil to — the ✦ beside your name is what says which character that is.",
    th: "ต้องยืนยันตัวละครก่อน ระบบจะไม่จ่ายเงินเข้ากระเป๋าของคนที่ยังไม่รู้ว่าต้องส่งของให้ตัวละครไหน เครื่องหมาย ✦ ข้างชื่อคือตัวบอกว่ายืนยันแล้ว",
  },
  "wallet.openInProfile": { en: "Open the wallet", th: "ไปดูกระเป๋าเงินสะสม" },
  "wallet.lately": { en: "Lately", th: "ล่าสุด" },
  "wallet.nothingYet": {
    en: "Nothing in it yet. Send a popoto to somebody and see what turns up.",
    th: "ยังไม่มีเงินในกระเป๋า ลองส่ง popoto ให้เพื่อนดู เผื่อมีอะไรหล่นมา",
  },
  /* ── Admin: the prize cupboard ────────────────────────────────────── */
  "adm.prizes": { en: "Popoto prizes", th: "ของรางวัลจากการส่ง Popoto" },
  "adm.prizeNoRoster": {
    en: "The database does not know who is in the FC yet, so only prizes open to everybody can be won. Reloading this tab fixes it.",
    th: "ฐานข้อมูลยังไม่รู้ว่าใครอยู่ใน FC ตอนนี้จึงออกได้เฉพาะรางวัลที่เปิดให้ทุกคน โหลดแท็บนี้ใหม่อีกครั้งจะแก้ให้เอง",
  },
  "adm.prizeNew": { en: "A new prize", th: "เพิ่มของรางวัล" },
  "adm.prizeEditing": { en: "Editing a prize", th: "กำลังแก้ของรางวัล" },
  "adm.prizeName": { en: "Name (Thai)", th: "ชื่อ (ไทย)" },
  "adm.prizeNameEn": { en: "Name (English)", th: "ชื่อ (อังกฤษ)" },
  "adm.prizeChance": { en: "Chance", th: "โอกาสออก" },
  "adm.prizeChanceMeans": { en: "1 in {n}", th: "1 ใน {n}" },
  "adm.prizeChanceNever": { en: "0% — never drawn", th: "0% — จะไม่ออกเลย" },
  "adm.prizeDraw": { en: "Drawn on", th: "สุ่มตอนไหน" },
  "adm.prizeDrawReceive": { en: "A popoto received", th: "ตอนได้รับ popoto" },
  "adm.prizeDrawGive": { en: "A popoto sent", th: "ตอนส่ง popoto" },
  "adm.prizeDrawDaily": { en: "Once a day", th: "วันละครั้ง" },
  "adm.prizeDrawReceiveWhy": {
    en: "Rolled on every popoto arriving, and won by whoever it was given to. Popular members get the most chances.",
    th: "สุ่มทุกครั้งที่มี popoto ส่งเข้ามา คนที่ได้รับเป็นคนได้รางวัล คนที่มีคนให้เยอะจะมีสิทธิ์มากกว่า",
  },
  "adm.prizeDrawGiveWhy": {
    en: "Rolled on every popoto sent, and won by the sender. Somebody giving fifty a day gets fifty chances.",
    th: "สุ่มทุกครั้งที่ส่ง popoto คนส่งเป็นคนได้รางวัล ใครส่งวันละ 50 ลูกก็ได้ลุ้น 50 ครั้ง",
  },
  "adm.prizeDrawDailyWhy": {
    en: "One roll a day, on the first popoto somebody gives somebody else. The Evercold rule: turning up counts, clicking does not.",
    th: "สุ่มวันละครั้ง ตอนที่ให้ popoto คนอื่นเป็นลูกแรกของวัน กติกาเดียวกับ Evercold คือนับที่มาเล่น ไม่ใช่นับที่กดรัวๆ",
  },
  "adm.prizeDrawBoth": { en: "Both, on one popoto", th: "ได้ทั้งคู่ จาก popoto ลูกเดียว" },
  "adm.prizeDrawBothWhy": {
    en: "One roll on a popoto sent, and both of them win it — the sender and the person it went to. Stock leaves two at a time, so it has to be an even number.",
    th: "สุ่มครั้งเดียวตอนส่ง popoto แล้วได้ทั้งคนส่งและคนรับ ของจะถูกหักทีละ 2 ชิ้น จำนวนจึงต้องเป็นเลขคู่",
  },
  "adm.prizeStockEven": {
    en: "An even number, or blank — this one is won by two people at once",
    th: "ต้องเป็นเลขคู่ หรือเว้นว่าง เพราะรางวัลนี้ออกทีละ 2 คน",
  },
  "adm.prizeTier": { en: "How it arrives", th: "เอฟเฟกต์ตอนได้" },
  "adm.prizeTierWhy": {
    en: "The rare popoto's three, and the same fanfare: R is a glow, SR shakes the screen, UR takes it over. It is a costume and not a chance — it changes nothing about how often this comes up. What suits each one, as a suggestion only: R about 1–5%, SR about 0.2–1%, UR about 0.05–0.2%. Any number is allowed.",
    th: "ใช้ระดับเดียวกับ popoto แรร์และเอฟเฟกต์ชุดเดียวกัน: R เรืองแสง SR สั่นทั้งจอ UR จัดเต็ม เป็นแค่หน้าตา ไม่ได้เปลี่ยนโอกาสออก ถ้าจะให้เข้ากันแนะนำ R ราว 1–5%, SR ราว 0.2–1%, UR ราว 0.05–0.2% แต่ตั้งนอกนี้ก็ได้",
  },
  // The same three steps, playing somewhere else. A prize plays its fanfare on
  // its card in the inventory; a wallet payment plays it on the wallet.
  "adm.prizeTierGilWhy": {
    en: "The rare popoto's three, playing on the wallet when the money lands: R is a glow, SR shakes it, UR takes over the card. It is a costume and not a chance — it changes nothing about how often this comes up. Small and often suits R; save UR for the one worth looking up from the game for.",
    th: "ใช้ระดับเดียวกับ popoto แรร์ และจะเล่นเอฟเฟกต์ที่กระเป๋าเงินตอนเงินเข้า: R เรืองแสง SR สั่น UR จัดเต็มทั้งการ์ด เป็นแค่หน้าตา ไม่ได้เปลี่ยนโอกาสออก ก้อนเล็กที่ออกบ่อยเหมาะกับ R ส่วน UR เก็บไว้ให้ก้อนที่คุ้มกับการละสายตาจากเกม",
  },
  /* ── Which card a win arrives on ──────────────────────────────────── */
  // A fourth button beside R, SR and UR, and deliberately not a fourth rung of
  // that ladder: the three are how loud, and this is a different card.
  "adm.prizeFxAqua": { en: "Aqua Coin Shower", th: "Aqua โปรยเงิน" },
  "adm.prizeFxPurse": { en: "Aqua Coin Purse", th: "Aqua ยื่นถุงเงิน" },
  "adm.prizeFxCard": { en: "Aqua Black Card", th: "Aqua ยื่นบัตรเครดิต" },
  "adm.prizeTestToast": { en: "Preview", th: "ดูตัวอย่าง" },
  "adm.prizeTierOff": {
    en: "{tier} is usually {low}–{high}% — not a rule, just what it looks like beside the others",
    th: "{tier} ปกติอยู่ราว {low}–{high}% — ไม่ใช่กฎ แค่ให้เทียบกับชิ้นอื่นได้",
  },
  "adm.prizeSwitchOn": { en: "The prize draw is ON", th: "การสุ่มของรางวัล: เปิดใช้งาน" },
  "adm.prizeSwitchOff": { en: "The prize draw is OFF", th: "การสุ่มของรางวัล: ปิดอยู่" },
  "adm.prizeSwitchOnWhy": {
    en: "Every popoto sent to somebody else rolls for the prizes below.",
    th: "popoto ทุกลูกที่ส่งให้คนอื่นจะสุ่มของรางวัลด้านล่างนี้",
  },
  "adm.prizeSwitchOffWhy": {
    en: "Nothing is won while this is off, whatever the prizes below say. Fill the cupboard first.",
    th: "ตราบใดที่ปิดอยู่จะไม่มีใครได้ของ ไม่ว่ารายการด้านล่างจะตั้งไว้ยังไง เติมของให้ครบก่อนได้เลย",
  },
  "adm.prizeTurnOn": { en: "Turn on", th: "เปิดใช้งาน" },
  "adm.prizeTurnOff": { en: "Turn off", th: "ปิดการใช้งาน" },
  "adm.prizeOnAsk": {
    en: "Turn the prize draw on? From the next popoto sent, anybody can win one of these — and each one somebody wins is something you have to hand over in game.",
    th: "เปิดการสุ่มของรางวัลไหม? ตั้งแต่ popoto ลูกถัดไป ทุกคนมีสิทธิ์ได้ และทุกชิ้นที่มีคนได้คือของที่ต้องส่งให้จริงในเกม",
  },
  "adm.prizeOffAsk": {
    en: "Turn the prize draw off? Prizes already won stay in their inventories and still have to be handed over.",
    th: "ปิดการสุ่มของรางวัลไหม? ของที่มีคนได้ไปแล้วยังอยู่ใน inventory ของเขาและยังต้องส่งให้อยู่",
  },
  "adm.prizeSwitchMissing": {
    en: "The prize tables are not on the database yet — run the migration in supabase/.",
    th: "ยังไม่มีตารางของรางวัลในฐานข้อมูล ต้องรัน migration ใน supabase/ ก่อน",
  },
  /* ── Admin: the wallet, and the prizes that pay into it ───────────── */
  "adm.walletMissing": {
    en: "The wallet is not on the database yet — run v91 in supabase/.",
    th: "ยังไม่มีตารางกระเป๋าเงินในฐานข้อมูล ต้องรัน v91 ใน supabase/ ก่อน",
  },
  "adm.walletOn": { en: "The gil wallet is ON", th: "กระเป๋าเงินสะสม: เปิดใช้งาน" },
  "adm.walletOff": { en: "The gil wallet is OFF", th: "กระเป๋าเงินสะสม: ปิดอยู่" },
  "adm.walletOnWhy": {
    en: "Members have a wallet on their profile, and the gil prizes below are in the draw.",
    th: "สมาชิกจะเห็นกระเป๋าเงินในหน้าโปรไฟล์ และรางวัลแบบเงินด้านล่างจะถูกสุ่มด้วย",
  },
  "adm.walletOffWhy": {
    en: "No wallet is shown and no gil prize is drawn, whatever the list below says.",
    th: "จะไม่มีกระเป๋าเงินขึ้นให้ใครเห็น และรางวัลแบบเงินจะไม่ถูกสุ่มเลย ไม่ว่ารายการด้านล่างจะตั้งไว้ยังไง",
  },
  "adm.walletOnAsk": {
    en: "Turn the gil wallet on? Everybody with a verified character gets a wallet, and the gil prizes below start paying into them.",
    th: "เปิดกระเป๋าเงินสะสมไหม? ทุกคนที่ยืนยันตัวละครแล้วจะมีกระเป๋าเงิน และรางวัลแบบเงินด้านล่างจะเริ่มจ่ายเข้ากระเป๋า",
  },
  "adm.walletOffAsk": {
    en: "Turn the gil wallet off? Nothing more is paid in and the wallets disappear from view — what is in them is kept, and comes back when this is turned on again.",
    th: "ปิดกระเป๋าเงินสะสมไหม? จะไม่มีเงินเข้าเพิ่มและกระเป๋าจะหายไปจากหน้าจอ เงินที่สะสมไว้ยังอยู่ครบและจะกลับมาเมื่อเปิดใหม่",
  },
  "adm.walletBar": { en: "Cash out at", th: "แลกได้เมื่อถึง" },
  "adm.walletBarWhy": {
    en: "A minimum, not a price: the button hands over everything in the wallet, so somebody sitting on 380,000 gets 380,000. Changing it moves the line for everybody at once, including wallets already past it.",
    th: "เป็นขั้นต่ำ ไม่ใช่ราคา: กดแลกทีเดียวได้ทั้งก้อนที่มี ใครสะสมไว้ 380,000 ก็ได้ 380,000 ถ้าแก้ตัวเลขนี้ เส้นจะขยับพร้อมกันทุกคน รวมถึงคนที่เลยเส้นไปแล้ว",
  },
  "adm.walletNeedsDraw": {
    en: "The wallet is on but the prize draw above is off, so nothing is paid into it: the gil is drawn by the same roll as the prizes.",
    th: "กระเป๋าเปิดอยู่ แต่สวิตช์สุ่มของรางวัลด้านบนปิด จึงยังไม่มีเงินเข้าเลย เพราะเงินใช้การสุ่มชุดเดียวกับของรางวัล",
  },
  "adm.prizeKind": { en: "What it is", th: "เป็นรางวัลแบบไหน" },
  "adm.prizeKindItem": { en: "Item", th: "Item" },
  "adm.prizeKindGil": { en: "Gil (saved up)", th: "เงิน (สะสมได้)" },
  "adm.prizeKindItemWhy": {
    en: "Won whole, and an admin hands it over in game: a minion, a mount, a glamour set.",
    th: "ได้ทั้งชิ้น แล้วแอดมินนัดส่งให้ในเกม เช่น มินเนี่ยน เมาท์ หรือชุดแกลมัวร์",
  },
  "adm.prizeKindGilWhy": {
    en: "Paid into the winner's wallet and left to add up.",
    th: "จ่ายเข้ากระเป๋าเงินสะสมของคนที่ได้ แล้วปล่อยให้สะสมไปเรื่อยๆ",
  },
  "adm.prizeGilAmount": { en: "How much", th: "ได้เงินเท่าไหร่" },
  "adm.prizeGilNeeded": {
    en: "A whole number of gil, more than nothing",
    th: "ต้องเป็นจำนวนเงินเต็มจำนวนและมากกว่า 0",
  },
  // The sentence somebody setting this is actually trying to write. It is the
  // one that catches a decimal point in the wrong place, the way "1 in 200"
  // does for a prize that is a thing.
  "adm.prizeGilPace": {
    en: "≈ {n} popotos to reach {bar} gil on this one alone",
    th: "≈ ส่ง popoto {n} ลูก ถึงจะครบ {bar} gil ถ้านับเฉพาะชิ้นนี้",
  },
  "adm.prizeGilWaiting": {
    en: "the wallet is off",
    th: "กระเป๋าเงินปิดอยู่",
  },
  "adm.prizeAudience": { en: "Who can win it", th: "ใครได้บ้าง" },
  /* ── Who has to be at the other end of the popoto ─────────────────── */
  // One setting, read as the opposite question depending on which way the
  // prize is drawn. See otherSideApplies.
  "adm.prizeSentTo": { en: "Only when sent to", th: "นับเฉพาะตอนส่งให้" },
  "adm.prizeGotFrom": { en: "Only when it came from", th: "นับเฉพาะตอนได้รับจาก" },
  "adm.prizeSentToShort": { en: "sent to {who}", th: "ส่งให้{who}" },
  "adm.prizeGotFromShort": { en: "from {who}", th: "ได้รับจาก{who}" },
  // When it is drawn and who had to be at the other end, as one phrase. On
  // every prize in the cupboard, so the answer is never left to be inferred
  // from the setting being absent.
  "adm.prizeDrawGiveTo": {
    en: "on a popoto sent to {who}",
    th: "ตอนส่ง popoto ให้{who}",
  },
  "adm.prizeDrawReceiveFrom": {
    en: "on a popoto received from {who}",
    th: "ตอนได้รับ popoto จาก{who}",
  },
  "adm.prizeSideAnyone": { en: "Anybody", th: "ทุกคน" },
  "adm.prizeSideFc": { en: "Somebody in the FC", th: "คนใน FC" },
  "adm.prizeSideFcVerified": {
    en: "Somebody in the FC with a verified character",
    th: "คนใน FC ที่ยืนยันตัวละครแล้ว",
  },
  "adm.prizeOtherSideFcWhy": {
    en: "And only when the other person is in the FC.",
    th: "และนับเฉพาะตอนที่อีกฝ่ายเป็นคนใน FC",
  },
  "adm.prizeOtherSideVerifiedWhy": {
    en: "And only when the other person is in the FC and has proved their character — which is what stops popotos to an alt counting.",
    th: "และนับเฉพาะตอนที่อีกฝ่ายอยู่ใน FC และยืนยันตัวละครแล้ว — กันการส่งหา alt ตัวเองเพื่อฟาร์ม",
  },
  // "and verified" on all three, because that is what all three have always
  // meant: the roll refuses an account that has not proved a character before
  // it looks at the audience at all (v87, v91). A fourth option saying so
  // would be a copy of the first that changed nothing.
  "adm.prizeForFc": { en: "FC members (verified)", th: "คนใน FC ที่ยืนยันแล้ว" },
  "adm.prizeForGuest": { en: "Guests (verified)", th: "คนนอก FC ที่ยืนยันแล้ว" },
  "adm.prizeForAll": { en: "Anybody verified", th: "ทุกคนที่ยืนยันแล้ว" },
  "adm.prizeStock": { en: "How many", th: "มีกี่ชิ้น" },
  "adm.prizeStockAny": { en: "unlimited", th: "ไม่จำกัด" },
  "adm.prizeLeft": { en: "{n} left", th: "เหลือ {n}" },
  "adm.prizeColor": { en: "Colour", th: "สี" },
  "adm.prizeIcon": { en: "Picture", th: "รูป" },
  "adm.prizeAdd": { en: "Add it", th: "เพิ่ม" },
  "adm.prizeTotal": {
    en: "{pct}% of popotos win one of these — one popoto draws one prize",
    th: "รวมทุกชิ้น popoto มีโอกาสออก {pct}% — 1 ลูกได้ไม่เกิน 1 ชิ้น",
  },
  "adm.prizeOverflow": {
    en: "over 100%: the ones at the bottom can never come up",
    th: "เกิน 100% รางวัลท้ายๆ จะไม่มีวันออก",
  },
  "adm.prizeOff": { en: "paused", th: "พักอยู่" },
  "adm.prizePause": { en: "Pause", th: "พัก" },
  "adm.prizeResume": { en: "Resume", th: "เปิดใหม่" },
  "adm.prizeGone": { en: "Deleted", th: "ลบแล้ว" },
  "adm.prizeDropAsk": {
    en: "Delete “{name}”? Prizes already won stay with the people who won them.",
    th: "ลบ “{name}” ไหม? ของที่มีคนได้ไปแล้วยังอยู่กับเขาเหมือนเดิม",
  },
  "adm.prizeQueue": { en: "Who is waiting", th: "คิวรอรับของ" },
  "adm.prizeWaiting": { en: "{n} not handed over yet", th: "ยังไม่ได้ส่ง {n} รายการ" },
  "adm.prizeNothingWaiting": { en: "all handed over", th: "ส่งครบแล้ว" },
  "adm.prizeNoWins": { en: "Nobody has won anything yet.", th: "ยังไม่มีใครได้ของรางวัล" },
  "adm.prizeClaimedAt": { en: "claimed {when}", th: "กดรับ {when}" },
  "adm.prizeDeliveredAt": { en: "handed over {when}", th: "ส่งแล้ว {when}" },
  "adm.prizeDeliver": { en: "Handed over", th: "ส่งของแล้ว" },
  "adm.prizeDelivered": { en: "Closed", th: "ปิดรายการแล้ว" },
  "adm.prizeDeliverAsk": {
    en: "Mark “{name}” as handed over to {who}? The conversation closes and it leaves their inventory.",
    th: "ยืนยันว่าส่ง “{name}” ให้ {who} แล้วใช่ไหม? ห้องแชทจะปิดและของจะหายจาก inventory ของเขา",
  },
  "rare.title": { en: "A rare popoto", th: "Popoto แรร์" },
  "rare.unwrap": { en: "Unwrap it", th: "แกะห่อ" },
  "rare.openInInventory": { en: "Open it in your profile", th: "ไปแกะห่อที่หน้าโปรไฟล์" },
  "rare.again": { en: "Read it again", th: "อ่านอีกครั้ง" },
  "rare.fromSender": { en: "A popoto from {who}", th: "popoto จาก {who}" },
  "rare.fromSomebody": { en: "A popoto from a friend", th: "popoto จากเพื่อน" },
  "rare.shelf": { en: "Rare popoto", th: "Popoto แรร์" },
  "rare.inventory": { en: "Rare popoto inventory", th: "Inventory popoto แรร์" },
  "rare.inventoryHint": {
    en: "Pick up to 10 to show on your profile. Everybody who visits it can read their lines.",
    th: "เลือกโชว์บนหน้าโปรไฟล์ได้สูงสุด 10 ชิ้น ทุกคนที่เข้ามาดูโปรไฟล์จะกดอ่านข้อความได้",
  },
  "rare.inventoryWrapped": {
    en: "{n} still wrapped — press one to open it. Opened ones can go on your profile, up to 10.",
    th: "ยังไม่ได้แกะ {n} ห่อ — กดเพื่อแกะได้เลย ชิ้นที่แกะแล้วเลือกโชว์บนโปรไฟล์ได้สูงสุด 10 ชิ้น",
  },
  "rare.onShow": { en: "{n}/{max} on show", th: "โชว์อยู่ {n}/{max}" },
  "rare.show": { en: "Show", th: "โชว์" },
  "rare.shown": { en: "On show", th: "✓ โชว์อยู่" },
  "rare.tapToOpen": { en: "Tap to open", th: "กดเพื่อแกะ" },
  "rare.cardWrapped": { en: "Still wrapped", th: "ยังไม่ได้แกะ" },
  "rare.cardSecret": { en: "What's inside is a surprise — press to open it.", th: "ข้างในเป็นอะไร ต้องแกะถึงจะรู้ — กดเพื่อแกะ" },
  "rare.cardGot": { en: "Received", th: "ได้รับเมื่อ" },
  "rare.cardOpened": { en: "Opened", th: "แกะเมื่อ" },
  /* ── Admin: the lines inside a rare popoto ─────────────────────────── */
  "adm.blessings": { en: "Rare popoto", th: "Popoto แรร์" },
  "adm.rareOn": { en: "Rare popoto is ON", th: "Popoto แรร์: เปิดใช้งาน" },
  "adm.rareOff": { en: "Rare popoto is OFF", th: "Popoto แรร์: ปิดอยู่" },
  "adm.rareOnWhy": {
    en: "Every popoto sent has a {pct}% chance of arriving rare.",
    th: "popoto ทุกลูกที่ส่งมีโอกาส {pct}% เป็นแรร์",
  },
  "adm.rareOffWhy": {
    en: "Every popoto is ordinary until this is turned on. Fill in the flavours and lines first.",
    th: "popoto ทุกลูกเป็นลูกธรรมดาจนกว่าจะเปิด กรอกรสและข้อความให้ครบก่อนได้เลย",
  },
  "adm.rareNothingReady": {
    en: "No flavour is ready yet (a flavour needs at least one line in use).",
    th: "ยังไม่มีรสที่พร้อม (รสต้องมีข้อความที่เปิดใช้อย่างน้อย 1 ข้อความ)",
  },
  "adm.rareTurnOn": { en: "Turn on", th: "เปิดใช้งาน" },
  "adm.rareChance": { en: "Chance of a popoto being rare", th: "โอกาสที่ popoto จะออกแรร์" },
  "adm.rareChanceMeans": { en: "about one popoto in {n}", th: "ประมาณ 1 ใน {n} ลูก" },
  "adm.rareChanceZero": {
    en: "0% — on, but nothing will ever be rare",
    th: "0% — เปิดอยู่แต่จะไม่มีใครได้แรร์เลย",
  },
  "adm.rareChanceBad": { en: "0 to 100 only", th: "กรอกได้ 0 ถึง 100 เท่านั้น" },
  /* How good it is, once it is rare. Rare takes whatever the other two
     leave, so there are two boxes and three tiers. See v86. */
  "adm.rareTiers": { en: "Which tier a rare comes out", th: "แรร์ที่ออก จะเป็นระดับไหน" },
  "adm.rareTiersRest": { en: "whatever is left", th: "ส่วนที่เหลือ" },
  "adm.rareTiersSum": {
    en: "Super and ultra together cannot pass 100%",
    th: "SR กับ UR รวมกันเกิน 100% ไม่ได้",
  },
  "adm.rareEvery": { en: "1 in {n} popotos", th: "1 ใน {n} ลูก" },
  "adm.rareNever": { en: "never", th: "ไม่ออกเลย" },
  "adm.rareTurnOff": { en: "Turn off", th: "ปิดการใช้งาน" },
  "adm.rareOnAsk": {
    en: "Turn rare popoto on? From the next popoto sent, anybody in the FC can receive one. {n} flavour(s) are ready.",
    th: "เปิดใช้ Popoto แรร์ไหม? ตั้งแต่ popoto ลูกถัดไป ทุกคนมีโอกาสได้รับ ตอนนี้มีรสที่พร้อม {n} รส",
  },
  "adm.rareOffAsk": {
    en: "Turn rare popoto off? Gifts already received stay on everybody's shelf; no new ones will arrive.",
    th: "ปิด Popoto แรร์ไหม? ของที่ทุกคนได้ไปแล้วยังอยู่ครบ แต่จะไม่มีลูกใหม่ออกมาอีก",
  },
  "adm.flavors": { en: "Flavours", th: "รสของ Popoto แรร์" },
  "adm.flavorsWhy": {
    en: "When a popoto comes up rare, the tier is rolled first — at the odds set above — then a flavour from that tier that has its line written, and that line is the one inside. A tier with no such flavour steps down to the next one that has one; with none anywhere, the popoto stays ordinary. A flavour with no picture shows the potato tinted to its colour.",
    th: "เมื่อ popoto ออกแรร์ ระบบสุ่มระดับก่อน ตามสัดส่วนที่ตั้งไว้ด้านบน แล้วสุ่มรสในระดับนั้นที่เขียนคำคมไว้แล้ว คำคมของรสนั้นคือข้อความในห่อ ถ้าระดับไหนยังไม่มีรสที่พร้อม จะลดลงไปใช้ระดับถัดลงมา ถ้าไม่มีเลยสักระดับ popoto จะเป็นลูกธรรมดา รสที่ยังไม่มีรูปจะแสดงเป็น 🥔 ย้อมตามสีของรส",
  },
  "adm.flavorName": { en: "Full name (Thai), e.g. Popoto รสส้ม", th: "ชื่อเต็ม (ไทย) เช่น Popoto รสส้ม" },
  "adm.flavorNameEn": { en: "Full name (English), e.g. Orange Popoto", th: "ชื่อเต็ม (อังกฤษ) เช่น Orange Popoto" },
  "adm.flavorNoEn": { en: "No English name yet", th: "ยังไม่มีชื่ออังกฤษ" },
  "adm.flavorTierMoved": {
    en: "Moving tier only changes what is sent from now on — gifts already sent keep the tier they came with.",
    th: "ย้ายระดับจะมีผลกับที่ส่งหลังจากนี้เท่านั้น ของที่ส่งไปแล้วยังเป็นระดับเดิม",
  },
  "adm.flavorColor": { en: "Colour", th: "สี" },
  "adm.flavorGiven": { en: "given {n}×", th: "ถูกส่งไปแล้ว {n} ครั้ง" },
  "adm.flavorOpened": { en: "opened", th: "แกะแล้ว" },
  "adm.flavorUnopened": { en: "not opened", th: "ยังไม่แกะ" },
  "adm.flavorSelf": { en: "to themselves", th: "ให้ตัวเอง" },
  "adm.flavorActive": { en: "In use", th: "เปิดใช้" },
  "adm.flavorOff": { en: "Retired", th: "ปิดใช้" },
  "adm.flavorSentKept": {
    en: "Gifts already sent keep the name, picture, line and author they were sent with; saving changes what is sent from now on.",
    th: "ของที่ส่งไปแล้วจะเก็บชื่อ รูป คำคม และคนคิดแบบเดิมไว้ การบันทึกมีผลกับที่ส่งหลังจากนี้",
  },
  "adm.quote": { en: "The line inside", th: "คำคมในห่อ" },
  "adm.quoteTh": { en: "Thai", th: "ภาษาไทย" },
  "adm.quoteEn": { en: "English", th: "ภาษาอังกฤษ" },
  "adm.quoteAuthor": { en: "Written by (FC member)", th: "คนคิด (สมาชิก FC)" },
  "adm.quoteAuthorChange": { en: "Change", th: "เปลี่ยนคนคิด" },
  "adm.quoteAuthorTyped": { en: "(not linked to a member)", th: "(ไม่ได้ผูกกับสมาชิก)" },
  "adm.quoteNoTh": { en: "No Thai yet", th: "ยังไม่มีภาษาไทย" },
  "adm.quoteNoEn": { en: "No English yet", th: "ยังไม่มีภาษาอังกฤษ" },
  "adm.quoteNone": { en: "No line yet — this flavour is never picked.", th: "ยังไม่มีคำคม — รสนี้จะไม่ถูกสุ่ม" },
  "adm.quoteNeedAuthor": { en: "Pick who wrote it.", th: "เลือกคนคิดก่อนบันทึก" },
  "adm.flavorAdd": { en: "Add flavour", th: "เพิ่มรส" },
  "adm.flavorTierOdds": { en: "{pct}% of rares", th: "{pct}% ของแรร์ทั้งหมด" },
  "adm.flavorEmpty": {
    en: "Nothing ready (a flavour with its line): rolls for this tier step down to the one below.",
    th: "ยังไม่มีรสที่พร้อม (รสที่มีคำคม): ถ้าสุ่มได้ระดับนี้จะลดไปใช้ระดับถัดลงมา",
  },
  "adm.flavorEmptyRare": {
    en: "Nothing ready (a flavour with its line): a Rare roll leaves the popoto ordinary.",
    th: "ยังไม่มีรสที่พร้อม (รสที่มีคำคม): ถ้าสุ่มได้ Rare popoto จะเป็นลูกธรรมดา",
  },
  "notif.popotoPost": {
    en: "{who} sent a popoto to a picture you are in.",
    th: "{who} ส่ง popoto ให้รูปที่มีคุณอยู่",
  },
  "notif.announced": {
    en: "A new announcement from the admins.",
    th: "มีประกาศใหม่จาก Admin",
  },
  // To the admin who posted it, and to nobody else: the question is addressed
  // to whoever wrote the notice, and the rest of the FC did not ask to hear it.
  "notif.eventTalk": {
    en: "{who} replied to your announcement.",
    th: "{who} ตอบกลับประกาศของคุณ",
  },
  // Only ever shown to another admin: which of them wrote it is their business
  // and nobody else's.
  "notif.announcedBy": {
    en: "A new announcement from the admins ({who}).",
    th: "มีประกาศใหม่จาก Admin ({who})",
  },
  "notif.partyJoin": {
    en: "{who} asked to join your party.",
    th: "{who} ขอเข้าร่วมปาร์ตี้ของคุณ",
  },
  "notif.partyInvite": {
    en: "{who} invited you to a party.",
    th: "{who} ชวนคุณเข้าปาร์ตี้",
  },
  "notif.partyOk": {
    en: "{who} let you into the party.",
    th: "{who} รับคุณเข้าปาร์ตี้แล้ว",
  },
  "notif.partyMatch": {
    en: "A party you were looking for has gone up.",
    th: "มีปาร์ตี้ที่คุณกำลังหาเปิดแล้ว",
  },
  "notif.partySeatGone": {
    en: "The seat you were asked about has been taken.",
    th: "ตำแหน่งที่คุณถูกชวนมาลง มีคนลงแล้ว",
  },
  // The lead moved you (v95). The seat is the news, so it goes in the
  // sentence rather than on a line of its own underneath it.
  "notif.partyMoved": {
    en: "{who} moved you to {seat} in the party.",
    th: "{who} ย้ายคุณไปตำแหน่ง {seat} ในปาร์ตี้",
  },
  "notif.partyMovedFlex": {
    en: "{who} moved you out of your seat to Flex — you are still in the party.",
    th: "{who} ย้ายคุณออกจากที่นั่งไปเป็น Flex (ยังอยู่ในปาร์ตี้)",
  },
  // The lead took you out (v352).
  "notif.partyKicked": {
    en: "{who} removed you from the party.",
    th: "{who} เอาคุณออกจากปาร์ตี้",
  },
  // ── the flea market (v353): one line per step of a deal ───────────────
  "notif.bazaarAsk": { en: "{who} asked to buy your listing.", th: "{who} ขอซื้อของที่คุณลงขาย" },
  "notif.bazaarAccept": { en: "{who} accepted. Pay within 6 hours.", th: "{who} รับดีลแล้ว โอนเงินภายใน 6 ชั่วโมง" },
  "notif.bazaarDecline": { en: "{who} declined your request.", th: "{who} ไม่ได้ขายให้คำขอของคุณ" },
  "notif.bazaarPaid": { en: "{who} sent a slip. Check your bank app.", th: "{who} แนบสลิปแล้ว เช็กเงินเข้าในแอปธนาคาร" },
  "notif.bazaarConfirm": { en: "{who} confirmed your payment.", th: "{who} ยืนยันว่าเงินเข้าแล้ว" },
  "notif.bazaarSent": { en: "{who} has sent your item.", th: "{who} ส่งของให้คุณแล้ว" },
  "notif.bazaarDone": { en: "{who} received it. The deal is done.", th: "{who} ได้รับของแล้ว จบดีล" },
  "notif.bazaarCancel": { en: "{who} cancelled a deal.", th: "{who} ยกเลิกดีล" },
  "notif.bazaarLapse": { en: "A deal ran out of time.", th: "ดีลหนึ่งหมดเวลาแล้ว" },
  "notif.bazaarDispute": { en: "{who} raised a problem with a deal.", th: "{who} แจ้งปัญหาในดีล" },
  "notif.bazaarSettle": { en: "An admin settled your deal.", th: "แอดมินตัดสินดีลของคุณแล้ว" },
  "notif.bazaarTalk": { en: "{who} wrote in a deal.", th: "{who} ส่งข้อความในดีล" },
  "notif.bazaarReport": { en: "A market listing was hidden by reports.", th: "ประกาศในตลาดนัดถูกซ่อนเพราะโดนแจ้ง" },
  "notif.bazaarComment": { en: "{who} wrote under a listing in the market.", th: "{who} ส่งข้อความในประกาศตลาดนัด" },
  "notif.partyIn": {
    en: "{who} joined your party.",
    th: "{who} เข้าร่วมปาร์ตี้ของคุณแล้ว",
  },
  "notif.partyOut": {
    en: "{who} left your party.",
    th: "{who} ออกจากปาร์ตี้ของคุณ",
  },
  "notif.partySoon": {
    en: "A party you are in starts within the hour.",
    th: "ปาร์ตี้ที่คุณอยู่กำลังจะเริ่มในอีกไม่ถึงชั่วโมง",
  },
  "notif.partyMention": {
    en: "{who} mentioned you in a party.",
    th: "{who} พูดถึงคุณในปาร์ตี้",
  },
  "notif.partyTalk": {
    en: "{who} said something in a party you are in.",
    th: "{who} ส่งข้อความในปาร์ตี้ที่คุณอยู่",
  },
  // The lead asked the party something (v136). The question is the line under it.
  "notif.partyPoll": {
    en: "{who} asked a question in a party you are in.",
    th: "{who} ตั้งโพลในปาร์ตี้ที่คุณอยู่",
  },
  /* Said when a notification arrives of a kind this version does not know.
     Vague on purpose: claiming it is an announcement sends people looking
     through the announcements for something that is not in them. */
  "notif.something": {
    en: "Something happened.",
    th: "มีความเคลื่อนไหวใหม่",
  },
  /* ── The admin pages ───────────────────────────────────────────────
     Translated because the FC is Thai and an admin should not have to
     read a second language to run their own site. The audit log keeps
     its raw table names as a fallback: those are the database's words
     and translating them would make a search for one fail. */
  "adm.title": {
    en: "Site admin",
    th: "หน้าผู้ดูแลระบบ",
  },
  "adm.checking": {
    en: "Checking permissions…",
    th: "กำลังตรวจสอบสิทธิ์…",
  },
  "adm.denied": {
    en: "Admins only — if you should be an admin, run the grant statement at the end of supabase/schema.sql in the SQL Editor first.",
    th: "สำหรับผู้ดูแลเท่านั้น — ถ้าคุณควรเป็นผู้ดูแล ให้รันคำสั่ง grant ท้ายไฟล์ supabase/schema.sql ใน SQL Editor ก่อน",
  },
  "adm.poweredOff": {
    en: "Your admin powers are switched off, so you are seeing the site the way the rest of the FC does — and this page is not part of that. Turn them back on to carry on.",
    th: "ตอนนี้คุณปิดสิทธิ์ผู้ดูแลอยู่ จึงเห็นเว็บแบบเดียวกับสมาชิกทั่วไป — ซึ่งไม่มีหน้านี้ เปิดสิทธิ์กลับมาเพื่อใช้งานต่อ",
  },
  "adm.discord": {
    en: "FC Discord",
    th: "Discord ของ FC",
  },
  "adm.discordHint": {
    en: "Server ID (enable Server Widget in Discord first) + invite link — powers the widget on the home page",
    th: "Server ID (เปิด Server Widget ใน Discord ก่อน) และลิงก์เชิญ — ใช้แสดงกล่อง Discord บนหน้าแรก",
  },
  "adm.discordId": {
    en: "Discord Server ID",
    th: "Discord Server ID",
  },
  "adm.save": {
    en: "Save",
    th: "บันทึก",
  },
  "adm.saveFailed": {
    en: "Save failed: {why}",
    th: "บันทึกไม่สำเร็จ: {why}",
  },
  "adm.saved": {
    en: "Saved",
    th: "บันทึกแล้ว",
  },
  "adm.updates": {
    en: "Site updates (the box on the home page)",
    th: "อัพเดทเว็บ (กล่องบนหน้าแรก)",
  },
  "adm.updatesHint": {
    en: "One entry per day. Write each line in both languages — a reader sees the one they are reading the site in, and a line with only one side falls back to it rather than showing blank.",
    th: "หนึ่งรายการต่อหนึ่งวัน เขียนทุกบรรทัดทั้งสองภาษา — ผู้อ่านจะเห็นภาษาที่ตัวเองใช้อยู่ ถ้าเขียนไว้ภาษาเดียวระบบจะใช้ภาษานั้นแทนที่จะปล่อยว่าง",
  },
  "adm.editingDay": {
    en: "Editing an existing day",
    th: "กำลังแก้ไขรายการของวันที่มีอยู่แล้ว",
  },
  "adm.dayTitleTh": {
    en: "หัวข้อของวัน (ไม่ใส่ก็ได้)",
    th: "หัวข้อของวัน (ไม่ใส่ก็ได้)",
  },
  "adm.dayTitleEn": {
    en: "Headline for the day (optional)",
    th: "หัวข้อภาษาอังกฤษ (ไม่ใส่ก็ได้)",
  },
  "adm.lineTh": {
    en: "ข้อความภาษาไทย",
    th: "ข้อความภาษาไทย",
  },
  "adm.lineEn": {
    en: "The same line in English",
    th: "ข้อความเดียวกันเป็นภาษาอังกฤษ",
  },
  "adm.removeLine": {
    en: "Remove line",
    th: "ลบบรรทัด",
  },
  "adm.addLine": {
    en: "+ Add another line",
    th: "+ เพิ่มบรรทัด",
  },
  "adm.postUpdate": {
    en: "Post update",
    th: "โพสต์อัพเดท",
  },
  "adm.saveChanges": {
    en: "Save changes",
    th: "บันทึกการแก้ไข",
  },
  "adm.date": {
    en: "Date",
    th: "วันที่",
  },
  "adm.edit": {
    en: "Edit",
    th: "แก้ไข",
  },
  "adm.delete": {
    en: "Delete",
    th: "ลบ",
  },
  "adm.cancel": {
    en: "Cancel",
    th: "ยกเลิก",
  },
  "adm.needOneLine": {
    en: "Write at least one line first",
    th: "เขียนอย่างน้อยหนึ่งบรรทัดก่อน",
  },
  "adm.updateSaved": {
    en: "Update saved",
    th: "บันทึกอัพเดทแล้ว",
  },
  "adm.updatePosted": {
    en: "Update posted",
    th: "โพสต์อัพเดทแล้ว",
  },
  "adm.updateDeleted": {
    en: "Update deleted",
    th: "ลบอัพเดทแล้ว",
  },
  "adm.noTranslation": {
    en: "· missing a translation",
    th: "· ยังไม่มีคำแปล",
  },
  "adm.lines": {
    en: "{n} lines",
    th: "{n} บรรทัด",
  },
  "adm.noUpdates": {
    en: "Nothing here yet — the home page shows the list that ships with the code until the first one is written.",
    th: "ยังไม่มีอะไร — หน้าแรกจะแสดงรายการที่ติดมากับโค้ดจนกว่าจะมีการเขียนรายการแรก",
  },
  "adm.anns": {
    en: "FC announcements (featured card on the home page)",
    th: "ประกาศของ FC (กล่องเด่นบนหน้าแรก)",
  },
  "adm.editingAnn": {
    en: "Editing an existing announcement",
    th: "กำลังแก้ไขประกาศที่มีอยู่แล้ว",
  },
  "adm.annTitle": {
    en: "Announcement title",
    th: "หัวข้อประกาศ",
  },
  "adm.details": {
    en: "Details (optional)",
    th: "รายละเอียด (ไม่ใส่ก็ได้)",
  },
  "adm.postAnn": {
    en: "Post announcement",
    th: "โพสต์ประกาศ",
  },
  "adm.annPosted": {
    en: "Announcement posted",
    th: "โพสต์ประกาศแล้ว",
  },
  "adm.annUpdated": {
    en: "Announcement updated",
    th: "แก้ไขประกาศแล้ว",
  },
  "adm.annDeleted": {
    en: "Announcement deleted",
    th: "ลบประกาศแล้ว",
  },
  "adm.noAnns": {
    en: "No announcements yet",
    th: "ยังไม่มีประกาศ",
  },
  "adm.posts": {
    en: "Timeline posts (alongside official news)",
    th: "โพสต์ไทม์ไลน์ (แสดงร่วมกับข่าวทางการ)",
  },
  "adm.postTitle": {
    en: "Title",
    th: "หัวข้อ",
  },
  "adm.link": {
    en: "Link (optional)",
    th: "ลิงก์ (ไม่ใส่ก็ได้)",
  },
  "adm.postToTimeline": {
    en: "Post to timeline",
    th: "โพสต์ลงไทม์ไลน์",
  },
  "adm.posted": {
    en: "Posted to the timeline",
    th: "โพสต์ลงไทม์ไลน์แล้ว",
  },
  "adm.postUpdated": {
    en: "Post updated",
    th: "แก้ไขโพสต์แล้ว",
  },
  "adm.postDeleted": {
    en: "Post deleted",
    th: "ลบโพสต์แล้ว",
  },
  "adm.noPosts": {
    en: "No posts yet",
    th: "ยังไม่มีโพสต์",
  },
  "adm.board": {
    en: "Member board controls",
    th: "การจัดการรายชื่อสมาชิก",
  },
  "adm.searchMember": {
    en: "Search member name…",
    th: "ค้นหาชื่อสมาชิก…",
  },
  "adm.note": {
    en: "Internal note (optional)",
    th: "หมายเหตุภายใน (ไม่ใส่ก็ได้)",
  },
  "adm.hideFromBoard": {
    en: "Hide from board",
    th: "ซ่อนจากรายชื่อ",
  },
  "adm.keepVisible": {
    en: "Keep visible + save note",
    th: "แสดงต่อ + บันทึกหมายเหตุ",
  },
  "adm.hidden": {
    en: "Hidden from the board",
    th: "ซ่อนจากรายชื่อแล้ว",
  },
  "adm.savedVisible": {
    en: "Saved (still visible)",
    th: "บันทึกแล้ว (ยังแสดงอยู่)",
  },
  "adm.overrides": {
    en: "Active overrides",
    th: "รายการที่ตั้งค่าไว้",
  },
  "adm.isHidden": {
    en: "hidden",
    th: "ซ่อนอยู่",
  },
  "adm.clear": {
    en: "Clear",
    th: "ล้าง",
  },
  "adm.cleared": {
    en: "Override cleared",
    th: "ล้างการตั้งค่าแล้ว",
  },
  "adm.claims": {
    en: "Claimed characters",
    th: "ตัวละครที่อ้างสิทธิ์แล้ว",
  },
  "adm.claimCount": {
    en: "{n} characters have been claimed.",
    th: "มีตัวละครที่อ้างสิทธิ์แล้ว {n} ตัว",
  },
  "adm.colCharacter": {
    en: "Character",
    th: "ตัวละคร",
  },
  "adm.colProvider": {
    en: "Signed in with",
    th: "เข้าสู่ระบบด้วย",
  },
  "adm.colClaimed": {
    en: "Claimed",
    th: "วันที่อ้างสิทธิ์",
  },
  "adm.release": {
    en: "Release",
    th: "ปล่อยสิทธิ์",
  },
  "adm.released": {
    en: "Claim released",
    th: "ปล่อยสิทธิ์แล้ว",
  },
  "adm.noClaims": {
    en: "Nobody has claimed a character yet",
    th: "ยังไม่มีใครอ้างสิทธิ์ตัวละคร",
  },
  "adm.colLodestone": {
    en: "Lodestone",
    th: "Lodestone",
  },
  "adm.lodeYes": {
    en: "Verified",
    th: "ยืนยันแล้ว",
  },
  "adm.lodeNo": {
    en: "Not verified",
    th: "ยังไม่ยืนยัน",
  },
  "adm.lodeAll": {
    en: "All",
    th: "ทั้งหมด",
  },
  "adm.lodeOpen": {
    en: "Open this character on The Lodestone",
    th: "เปิดหน้าตัวละครนี้ใน Lodestone",
  },
  "adm.claimVerified": {
    en: "{n} verified on The Lodestone, {m} not.",
    th: "ยืนยันบน Lodestone แล้ว {n} · ยังไม่ยืนยัน {m}",
  },
  "member.achvPending": {
    en: "Achievements not read yet",
    th: "ยังไม่ได้อ่าน achievement",
  },
  "member.achvPendingNote": {
    en: "Nothing is hidden here — the board reads achievements through FFXIV Collect, which only re-reads a character when it is asked to, and it is asked once a day. Nothing to do; they will appear.",
    th: "ตัวละครนี้ไม่ได้ปิดอะไรไว้ — เว็ปอ่าน achievement ผ่าน FFXIV Collect ซึ่งจะอ่านใหม่ก็ต่อเมื่อมีคนสั่ง และระบบสั่งให้อ่านวันละครั้งอยู่แล้ว ไม่ต้องทำอะไร เดี๋ยวข้อมูลจะขึ้นเอง",
  },
  "board.loadingGuests": {
    en: "Loading guests…",
    th: "กำลังโหลดรายชื่อแขก…",
  },
  "adm.annEnOptional": {
    en: "optional; falls back to the Thai",
    th: "ไม่ใส่ก็ได้ จะใช้ภาษาไทยแทน",
  },
  "common.close": {
    en: "Close",
    th: "ปิด",
  },
  "palette.placeholder": {
    en: "Search a member, or jump to a page…",
    th: "ค้นหาสมาชิก หรือกระโดดไปหน้าอื่น…",
  },
  "palette.empty": {
    en: "Nobody by that name.",
    th: "ไม่มีใครชื่อนี้",
  },
  "palette.pages": {
    en: "Go to",
    th: "ไปที่",
  },
  "palette.members": {
    en: "Members",
    th: "สมาชิก",
  },
  "palette.hint": {
    en: "Search",
    th: "ค้นหา",
  },
  "pending.character": {
    en: "Character #{id}",
    th: "ตัวละคร #{id}",
  },
  "pending.badge": {
    en: "No data yet",
    th: "ยังไม่มีข้อมูล",
  },
  "pending.badgeUnverified": {
    en: "Claim not verified",
    th: "ยังไม่ได้ยืนยันตัวละคร",
  },
  "pending.body": {
    en: "This character is not on the Free Company roster, so the board has nothing for them yet. The site reads The Lodestone once a night — their world and Free Company will show up here after the next run.",
    th: "ตัวละครนี้ไม่ได้อยู่ในรายชื่อ FC เว็ปจึงยังไม่มีข้อมูล ระบบจะอ่านข้อมูลจาก Lodestone คืนละครั้ง โลกและ FC ของเขาจะขึ้นที่หน้านี้หลังรอบถัดไป",
  },
  "pending.bodyUnverified": {
    en: "Somebody has claimed this character but has not proved it is theirs yet. Until the code is on the Lodestone profile the site will not show anything under this name.",
    th: "มีคนอ้างสิทธิ์ตัวละครนี้ไว้ แต่ยังไม่ได้ยืนยันว่าเป็นของตัวเอง ตราบใดที่ยังไม่ได้วางโค้ดไว้ในหน้า Lodestone เว็ปจะยังไม่แสดงข้อมูลใดๆ ในชื่อนี้",
  },
  "pending.lodestone": {
    en: "View on The Lodestone",
    th: "ดูใน Lodestone",
  },
  "pending.verify": {
    en: "Verify a character",
    th: "ไปยืนยันตัวละคร",
  },
  "pending.back": {
    en: "Back to members",
    th: "กลับไปหน้าสมาชิก",
  },
  "adm.claimShown": {
    en: "Showing {n} of {all} claimed characters.",
    th: "แสดง {n} จาก {all} ตัวละครที่อ้างสิทธิ์แล้ว",
  },
  "adm.claimSearch": {
    en: "Search a character or login…",
    th: "ค้นหาชื่อตัวละครหรือบัญชี…",
  },
  "adm.claimNoMatch": {
    en: "Nobody matches this filter.",
    th: "ไม่มีใครตรงกับตัวกรองนี้",
  },
  "adm.guessed": {
    en: "Guessed from the avatar's host — run migration_v21.sql to record it properly",
    th: "เดาจากที่อยู่ของรูปโปรไฟล์ — รัน migration_v21.sql เพื่อบันทึกค่าจริง",
  },
  "kudos.signIn": {
    en: "Log in with Discord first",
    th: "เข้าสู่ระบบด้วย Discord ก่อน",
  },
  "kudos.needCharacter": {
    en: "Link and verify your character first — go to your profile and claim the one you play.",
    th: "ผูกและยืนยันตัวละครก่อน — ไปที่หน้าโปรไฟล์แล้วเลือกตัวละครที่คุณเล่น",
  },
  "kudos.already": {
    en: "Already sent to this member today — you can send again after 00:00 UTC (07:00 Thai time)",
    th: "วันนี้ส่งให้คนนี้ไปแล้ว — ส่งได้อีกครั้งหลัง 07:00 น.",
  },
  "kudos.failed": {
    en: "Could not send, try again",
    th: "ส่งไม่สำเร็จ ลองใหม่อีกครั้ง",
  },
  "kudos.sent": {
    en: "Popoto sent 🥔",
    th: "ส่ง popoto แล้ว 🥔",
  },
  // The button on each row of the member list.
  "kudos.send": { en: "Send popoto", th: "ส่ง popoto" },
  "kudos.sending": { en: "Sending…", th: "กำลังส่ง…" },
  "kudos.sentToday": { en: "Sent today", th: "วันนี้ส่งไปแล้ว" },
  // ── Custom badges ──────────────────────────────────────────────────
  // ── Polls ──────────────────────────────────────────────────────────
  "adm.badges": { en: "Badges", th: "Badge" },
  "adm.badgesHint": {
    en: "Make a badge once, then give it to as many members as you like. It shows in full on their own page and as a chip at the end of their row on the member list.",
    th: "สร้าง badge หนึ่งครั้ง แล้วมอบให้สมาชิกกี่คนก็ได้ จะแสดงแบบเต็มในหน้าโปรไฟล์ของเขา และแสดงแบบย่อท้ายแถวในหน้ารายชื่อสมาชิก",
  },
  "adm.badgeLabel": { en: "Badge text (TH)", th: "ข้อความบน badge (ไทย)" },
  "adm.badgeLabelEn": { en: "Badge text (EN)", th: "ข้อความบน badge (อังกฤษ)" },
  "adm.badgeDesc": { en: "What it is for, TH (optional)", th: "ให้เพราะอะไร ไทย (ไม่ใส่ก็ได้)" },
  "adm.badgeDescEn": { en: "What it is for, EN (optional)", th: "ให้เพราะอะไร อังกฤษ (ไม่ใส่ก็ได้)" },
  "adm.badgeIcon": { en: "Icon (optional)", th: "ไอคอน (ไม่ใส่ก็ได้)" },
  "adm.badgeIconHint": {
    en: "256×256 PNG, square, transparent background. It sits on a light metal plate, so dark artwork reads best. It is drawn at about 30px, so keep the shape simple — fine detail turns to mush. Under 100 KB: it loads on the member list for everyone holding this badge.",
    th: "PNG 256×256 สี่เหลี่ยมจัตุรัส พื้นหลังโปร่งใส วางอยู่บนแผ่นโลหะสีอ่อน ลายเส้นสีเข้มจะชัดที่สุด แสดงจริงราว 30px ลายควรเรียบๆ ถ้ารายละเอียดเยอะจะเละ ไฟล์ไม่ควรเกิน 100 KB เพราะโหลดในหน้ารายชื่อของทุกคนที่ถือ badge นี้",
  },
  "adm.badgePreview": { en: "Preview", th: "ตัวอย่าง" },
  "adm.badgeNew": { en: "New badge", th: "สร้าง badge ใหม่" },
  "adm.badgeEditing": { en: "Editing “{label}”", th: "กำลังแก้ไข “{label}”" },
  "adm.badgeSaved": { en: "Badge updated", th: "บันทึก badge แล้ว" },
  "adm.badgeNoteEdit": { en: "Edit the reason", th: "แก้เหตุผล" },
  "adm.badgeNoteSaved": { en: "Reason updated", th: "แก้เหตุผลแล้ว" },
  "adm.badgeCreate": { en: "Create badge", th: "สร้าง badge" },
  "adm.badgeCreated": { en: "Badge created", th: "สร้าง badge แล้ว" },
  "adm.badgeNone": { en: "No badges yet.", th: "ยังไม่มี badge" },
  "adm.badgeHolderCount": { en: "{n} member(s) have it", th: "มี {n} คนได้รับ" },
  "adm.badgeGive": { en: "Give to a member", th: "มอบให้สมาชิก" },
  "adm.badgeDone": { en: "Done", th: "เสร็จแล้ว" },
  "adm.badgeNote": { en: "Why this member (optional)", th: "เหตุผลเฉพาะคนนี้ (ไม่ใส่ก็ได้)" },
  "adm.badgeGiven": { en: "Given to {name}", th: "มอบให้ {name} แล้ว" },
  "adm.badgeTake": { en: "Take it back", th: "เรียกคืน" },
  "adm.badgeTaken": { en: "Taken back", th: "เรียกคืนแล้ว" },
  "adm.badgeDelete": { en: "Delete", th: "ลบ" },
  "adm.badgeDeleted": { en: "Badge deleted", th: "ลบ badge แล้ว" },
  "adm.badgeConfirmDelete": {
    en: "Delete the badge “{label}”? {n} member(s) are wearing it and will lose it.",
    th: "ลบ badge “{label}” ใช่ไหม? มี {n} คนที่ถืออยู่และจะหายไปด้วย",
  },
  "adm.badgeConfirmTake": {
    en: "Take “{label}” back from {name}?",
    th: "เรียก “{label}” คืนจาก {name} ใช่ไหม?",
  },
  "member.badges": { en: "Badges", th: "Badge" },
  "member.mostPlayed": { en: "Most played", th: "อาชีพที่เล่นบ่อยที่สุด" },
  "member.killsUnit": { en: "kills", th: "ครั้งที่ฆ่า" },
  "member.otherJobs": { en: "{n} other jobs", th: "อีก {n} อาชีพ" },

  // ── The admins' own post, and the shape of the giving ───────────────
  "adm.inbox": { en: "Waiting for an admin", th: "รอแอดมินจัดการ" },
  "adm.inboxNote": {
    en: "Prize claims, questions about a prize and anything written on the "
        + "feedback page. These used to ring the bell; they live here now, so "
        + "the bell is only ever about you.",
    th: "คนกดรับของรางวัล คำถามเรื่องของรางวัล และข้อความจากหน้า Feedback "
        + "เมื่อก่อนเด้งที่กระดิ่ง ตอนนี้ย้ายมาอยู่ตรงนี้ กระดิ่งจะได้เหลือแต่เรื่องส่วนตัว",
  },
  "adm.inboxUnread": { en: "{n} new", th: "ใหม่ {n}" },
  "adm.inboxMarkRead": { en: "Mark all read", th: "อ่านแล้วทั้งหมด" },
  "adm.inboxEmpty": { en: "Nothing waiting.", th: "ไม่มีอะไรรออยู่" },
  "adm.inboxOlder": { en: "Older", th: "เก่ากว่านี้" },
  "adm.inboxNew": { en: "Not read yet", th: "ยังไม่ได้อ่าน" },
  "adm.inboxGoTo": { en: "opens {where}", th: "ไปที่ {where}" },

  "adm.inboxAllDays": { en: "All days", th: "ทุกวัน" },
  "adm.inboxNoneInRange": {
    en: "Nothing in those days.",
    th: "ไม่มีอะไรในช่วงวันที่เลือก",
  },
  "adm.popotoChart": { en: "Popoto activity", th: "กราฟ Popoto" },
  "adm.pcNote": {
    en: "How much giving is actually happening, and who it is between. "
        + "A potato on a profile and a potato on a picture are counted apart, "
        + "because they are two different buttons.",
    th: "ภาพรวมว่ามีการส่ง popoto มากแค่ไหน และระหว่างใครกับใคร "
        + "แยกนับระหว่าง popoto ที่ส่งบนโปรไฟล์กับที่ส่งบนรูป เพราะเป็นคนละปุ่มกัน",
  },
  "adm.pcDays": { en: "{n} days", th: "{n} วัน" },
  "adm.pcRefresh": { en: "Refresh", th: "โหลดใหม่" },
  "adm.pcLoading": { en: "Counting…", th: "กำลังนับ…" },
  "adm.pcFailed": {
    en: "Could not count them all: {why}",
    th: "นับไม่ครบ: {why}",
  },
  "adm.pcTotal": { en: "Given", th: "ส่งทั้งหมด" },
  "adm.pcOnProfiles": { en: "On profiles", th: "บนโปรไฟล์" },
  "adm.pcOnPictures": { en: "On pictures", th: "บนรูป" },
  "adm.pcAverage": { en: "A day", th: "เฉลี่ยต่อวัน" },
  "adm.pcGivers": { en: "Gave", th: "คนส่ง" },
  "adm.pcReceivers": { en: "Got one", th: "คนรับ" },
  "adm.pcRare": { en: "Rare drawn", th: "Rare ที่ออก" },
  "adm.pcPerDay": { en: "Popoto given, by day", th: "Popoto ที่ส่ง แยกตามวัน" },
  "adm.pcPeoplePerDay": { en: "People, by day", th: "จำนวนคน แยกตามวัน" },
  "adm.pcPeoplePerDayNote": {
    en: "how many different people gave one that day, and how many were given one",
    th: "วันนั้นมีคนส่งกี่คน และมีคนได้รับกี่คน",
  },
  "adm.pcTopGivers": { en: "Gave the most", th: "ส่งมากที่สุด" },
  "adm.pcTopGiversNote": {
    en: "presses, profiles and pictures together",
    th: "นับจำนวนครั้ง รวมทั้งบนโปรไฟล์และบนรูป",
  },
  "adm.pcTopReceivers": { en: "Got the most", th: "ได้รับมากที่สุด" },
  "adm.pcTopReceiversNote": {
    en: "counted the way the leaderboard counts",
    th: "นับแบบเดียวกับกระดานอันดับ",
  },
  "adm.pcLuck": { en: "Luck of the draw", th: "ดวงในการสุ่ม rare" },
  "adm.pcLucky": { en: "Luckiest", th: "ดวงดี" },
  "adm.pcUnlucky": { en: "Unluckiest", th: "ดวงไม่ดี" },
  "adm.pcHitRate": { en: "rare out of the draw", th: "อัตราออก rare" },
  "adm.pcLuckThin": {
    en: "Nobody has {n} popotos in these days yet.",
    th: "ยังไม่มีใครมี popoto ถึง {n} ใบในช่วงวันที่เลือก",
  },
  "adm.pcPopoto": { en: "popoto", th: "popoto" },
  "adm.pcSomebody": { en: "somebody", th: "บางคน" },
  "adm.pcShareNote": {
    en: "A potato on a picture of several people is divided between them, the "
        + "same as on the leaderboard, so the two agree. Days are Bangkok days.",
    th: "popoto ที่ให้รูปที่มีหลายคนจะถูกหารแบ่งกันเหมือนในกระดานอันดับ ตัวเลขสองที่จะได้ตรงกัน "
        + "และนับวันตามเวลาไทย",
  },

  // ── Aqua's page ─────────────────────────────────────────────────────
  // The gil in the wallets is hers, so what it adds up to is said to her
  // directly: how much, how fast, and who is waiting.
  "aqua.link": {
    en: "Aqua's page: what is owed, how fast it grows, and what is waiting to be handed over",
    th: "หน้าของ Aqua: ยอดที่ต้องจ่าย ยอดเพิ่มเร็วแค่ไหน และของที่รอส่งมอบ",
  },
  "aqua.back": { en: "← Admin", th: "← หน้าแอดมิน" },
  // The contest card at the top of her page (ContestDesk).
  "aqua.contestEyebrow": { en: "Glamour contest", th: "งานประกวด Glamour" },
  "aqua.contestManage": { en: "Manage the contest", th: "จัดการงานประกวด" },
  "aqua.contestOpen": { en: "See its page", th: "ดูหน้างาน" },
  "aqua.contestNone": {
    en: "No contest yet. Start the first one: its theme, dates and rules.",
    th: "ยังไม่มีงานประกวด เริ่มงานแรกได้เลย ตั้งธีม วันที่ และกติกา",
  },
  "aqua.contestStart": { en: "Start one", th: "สร้างงานประกวด" },
  "aqua.eyebrow": { en: "Aqua · event gil", th: "Aqua · เงินกิจกรรม" },
  "aqua.owedTitle": { en: "Owed right now", th: "ยอดที่ต้องจ่ายตอนนี้" },
  "aqua.inWallets": {
    en: "{gil} gil sitting in wallets · {n} people",
    th: "อยู่ในกระเป๋าสมาชิก {gil} gil · {n} คน",
  },
  "aqua.waiting": {
    en: "{gil} gil cashed out, not handed over yet · {n}",
    th: "ถอนแล้ว รอส่งมอบ {gil} gil · {n} รายการ",
  },
  "aqua.today": { en: "Today so far +{gil}", th: "วันนี้ +{gil}" },
  "aqua.ready": { en: "{n} can cash out now · {gil} gil", th: "{n} คนถอนได้แล้ว · {gil} gil" },
  "aqua.updated": { en: "Updated {time}", th: "อัปเดต {time}" },
  "aqua.kPaid": { en: "Paid into wallets", th: "จ่ายเข้ากระเป๋า" },
  "aqua.kPaidSub": { en: "{n} payments", th: "{n} ครั้ง" },
  "aqua.kPerDay": { en: "A day", th: "เฉลี่ยต่อวัน" },
  "aqua.kPerDaySub": { en: "days that have ended", th: "ไม่นับวันนี้ที่ยังไม่จบ" },
  "aqua.kTop": { en: "Biggest day", th: "วันที่จ่ายมากที่สุด" },
  "aqua.kPerSend": { en: "Per popoto given", th: "ต่อ popoto 1 ครั้งที่ส่ง" },
  "aqua.kPerSendSub": { en: "gil paid ÷ popoto given", th: "gil ที่จ่าย ÷ popoto ที่ส่ง" },
  "aqua.cPaid": { en: "Gil paid in, by day", th: "gil ที่จ่ายเข้ากระเป๋า แยกตามวัน" },
  "aqua.cPaidNote": {
    en: "Split by the size of each payment, so an expensive day shows whether it was "
        + "many small ones or one big one.",
    th: "แยกตามขนาดของแต่ละครั้ง วันไหนจ่ายเยอะจะได้เห็นว่ามาจากครั้งเล็กๆ จำนวนมาก "
        + "หรือมีคนได้ก้อนใหญ่",
  },
  "aqua.small": { en: "Small · under 10,000", th: "เล็ก · ต่ำกว่า 10,000" },
  "aqua.medium": { en: "Middle · 10,000–29,999", th: "กลาง · 10,000–29,999" },
  "aqua.large": { en: "Large · 30,000 and up", th: "ใหญ่ · 30,000 ขึ้นไป" },
  "aqua.cSends": { en: "Popoto given, by day", th: "popoto ที่ส่ง แยกตามวัน" },
  "aqua.cSendsNote": {
    en: "Gil is paid on giving, so these two move together. When both jump on the same "
        + "day it was more giving, not more luck.",
    th: "รางวัล gil ออกตอนส่ง popoto สองกราฟนี้เลยขึ้นลงด้วยกัน ถ้าพุ่งวันเดียวกัน "
        + "แปลว่าคนส่งเยอะขึ้น ไม่ได้มีใครดวงดีผิดปกติ",
  },
  "aqua.cOwed": { en: "Wallet gil owed at the end of each day", th: "ยอดค้างจ่ายของกระเป๋าเงิน ณ สิ้นวัน" },
  "aqua.cOwedNote": {
    en: "Wallets plus cash-outs not handed over yet, without the prizes filed as items. It "
        + "only comes down when something is handed over.",
    th: "เงินในกระเป๋ารวมกับยอดถอนที่ยังไม่ได้ส่ง (ไม่รวมของรางวัลที่ส่งเป็นชิ้น) "
        + "ยอดนี้จะลดก็ต่อเมื่อส่งมอบให้สมาชิกแล้ว",
  },
  "aqua.todaySoFar": { en: "today, not over yet", th: "วันนี้ (ยังไม่จบวัน)" },
  "aqua.tTotal": { en: "Total", th: "รวม" },
  "aqua.tSends": { en: "{n} popoto given", th: "ส่ง popoto {n} ครั้ง" },
  "aqua.tPerSend": { en: "{gil} gil per popoto", th: "{gil} gil ต่อ popoto" },
  "aqua.tOwed": { en: "Owed at the end of the day", th: "ค้างจ่าย ณ สิ้นวัน" },
  "aqua.lWho": { en: "Paid the most", th: "ได้รับมากที่สุด" },
  "aqua.lWhoNote": { en: "in these days", th: "ในช่วงวันที่เลือก" },
  "aqua.lPrize": { en: "Which prizes paid it", th: "รางวัลไหนจ่ายไปเท่าไร" },
  "aqua.colPrize": { en: "Prize", th: "รางวัล" },
  "aqua.colTimes": { en: "Times", th: "ครั้ง" },
  "aqua.colGil": { en: "Gil", th: "gil" },
  "aqua.colShare": { en: "Share", th: "สัดส่วน" },
  "aqua.noData": { en: "Nothing has been paid in these days.", th: "ช่วงวันที่เลือกยังไม่มีการจ่าย" },
  "aqua.qTitle": { en: "Waiting to be handed over", th: "รอ Aqua ส่งมอบ" },
  "aqua.qNote": {
    en: "Asked for and not handed over yet, one person to a row, the longest wait first. "
        + "Meet once, hand over the lot.",
    th: "สมาชิกกดรับแล้วแต่ยังไม่ได้ส่งให้ รวมเป็นคนละแถว เรียงจากคนที่รอนานที่สุด "
        + "นัดเจอครั้งเดียวส่งให้ครบได้เลย",
  },
  "aqua.qEmpty": {
    en: "Nothing waiting. Everybody has what they asked for.",
    th: "ไม่มีอะไรค้างส่ง ทุกคนได้ของครบแล้ว",
  },
  "aqua.qCash": { en: "Cash-out", th: "ถอนเงิน" },
  "aqua.qItem": { en: "Prize", th: "ของรางวัล" },
  "aqua.qWaited": { en: "waiting {n} days", th: "รอมา {n} วัน" },
  "aqua.qToday": { en: "asked today", th: "เพิ่งกดวันนี้" },
  "aqua.qTalk": { en: "Talk", th: "คุย" },
  "aqua.gItems": { en: "{n} waiting", th: "{n} รายการ" },
  "aqua.deliverAll": { en: "All {n} handed over", th: "ส่งครบ {n} รายการ" },
  "aqua.deliverAllAsk": {
    en: "Confirm all {n} have been handed to {who}? ({gil} gil) Each thread closes and they "
        + "leave the inventory.",
    th: "ยืนยันว่าส่งครบทั้ง {n} รายการให้ {who} แล้วใช่ไหม? (รวม {gil} gil) ห้องแชทของแต่ละรายการ"
        + "จะปิด และของจะหายจาก inventory ของเขา",
  },
  "aqua.items": {
    en: "{n} prizes still to hand over · about {gil} gil, read off their names",
    th: "ของรางวัลรอส่ง {n} ชิ้น · ประมาณ {gil} gil (อ่านจากชื่อรางวัล)",
  },
  "aqua.itemsUnpriced": { en: "{n} with no figure in the name", th: "{n} ชิ้นไม่มีจำนวนเงินในชื่อ" },
  "aqua.soldOut": { en: "none left", th: "หมดแล้ว" },
  "aqua.qUnclaimed": {
    en: "{n} more won and not asked for yet.",
    th: "มีอีก {n} รายการที่ได้รางวัลแล้วแต่ยังไม่กดรับ",
  },
  "aqua.pTitle": { en: "Fullest wallets", th: "กระเป๋าที่มีเงินมากที่สุด" },
  "aqua.pNote": {
    en: "Anybody past the bar can cash out whenever they like, so this is who to have gil ready for.",
    th: "คนที่เกินเส้นกดถอนได้ทุกเมื่อ เตรียม gil ไว้ให้คนกลุ่มนี้ได้เลย",
  },
  "aqua.pEmpty": { en: "Every wallet is empty.", th: "ยังไม่มีใครมีเงินในกระเป๋า" },
  "aqua.pReady": { en: "can cash out", th: "ถอนได้แล้ว" },
  "aqua.cTitle": { en: "Prizes and money", th: "ตั้งค่ารางวัลและเงิน" },
  "aqua.cNote": {
    en: "Changes apply from the next popoto. Type a new chance or amount and what a day "
        + "would cost is worked out before anything is saved.",
    th: "แก้แล้วมีผลตั้งแต่ popoto ครั้งถัดไป ลองพิมพ์โอกาสหรือจำนวนเงินใหม่ ระบบจะคำนวณก่อนว่า"
        + "วันหนึ่งจะต้องจ่ายเท่าไร แล้วค่อยกดบันทึก",
  },
  "aqua.fNow": { en: "As set, a day costs about", th: "ตั้งแบบนี้ จะจ่ายประมาณ" },
  "aqua.fIfSaved": { en: "If you save this, a day costs about", th: "ถ้าบันทึกแบบนี้ จะจ่ายประมาณ" },
  "aqua.fGilDay": { en: "gil a day", th: "gil ต่อวัน" },
  "aqua.fWas": { en: "about {gil} a day as it is now", th: "ตอนนี้ประมาณ {gil} ต่อวัน" },
  "aqua.fActual": {
    en: "the last 7 days actually paid {gil} a day",
    th: "7 วันล่าสุดจ่ายจริงเฉลี่ย {gil} ต่อวัน",
  },
  "aqua.fChance": {
    en: "a popoto that rolls wins something {pct}% of the time",
    th: "popoto ที่ได้สุ่มมีโอกาสได้รางวัลรวม {pct}%",
  },
  "aqua.fOver": {
    en: "Over 100% in total: the prizes at the end of the list can never come up.",
    th: "โอกาสรวมเกิน 100% รางวัลท้ายรายการจะไม่มีวันออก",
  },
  "aqua.fUnknown": {
    en: "{n} prize(s) have no payouts yet to measure by, so they are not in this figure.",
    th: "มี {n} รางวัลที่ยังไม่มีข้อมูลการจ่ายให้ประมาณ จึงยังไม่นับรวมในตัวเลขนี้",
  },
  "aqua.fPerDay": { en: "{n} a day", th: "{n} ครั้ง/วัน" },
  "aqua.fEvery": { en: "every {n} days", th: "ทุก {n} วัน" },
  "aqua.gilPrizes": { en: "Gil into the wallet", th: "รางวัล gil (เข้ากระเป๋า)" },
  "aqua.itemPrizes": { en: "Handed over in game", th: "ของรางวัล (ส่งให้ในเกม)" },
  "aqua.itemPrizesNote": {
    en: "Won as something to hand over yourself, so each one costs whatever the prize is.",
    th: "ผู้ชนะได้เป็นของที่ต้องส่งมอบเอง ต้นทุนเท่ากับของรางวัลชิ้นนั้น",
  },
  "aqua.colOn": { en: "On", th: "เปิด" },
  "aqua.colAmount": { en: "Gil each", th: "gil ต่อครั้ง" },
  "aqua.colChance": { en: "Chance %", th: "โอกาส %" },
  "aqua.colStock": { en: "Left", th: "เหลือ" },
  "aqua.colOften": { en: "How often", th: "ออกบ่อยแค่ไหน" },
  "aqua.colCost": { en: "Gil a day", th: "จ่ายต่อวัน" },
  "aqua.colSide": { en: "Has to be sent to", th: "ต้องส่งให้" },
  "aqua.saveN": { en: "Save {n} changes", th: "บันทึก {n} รายการ" },
  "aqua.undo": { en: "Undo", th: "ยกเลิกที่แก้" },
  "aqua.fullEditor": {
    en: "New prize, or its name, picture and tier →",
    th: "เพิ่มรางวัลใหม่ / แก้ชื่อ รูป tier →",
  },
  "aqua.saveAsk": {
    en: "Save {n} changes? A day goes from about {from} to about {to} gil, from the next popoto.",
    th: "บันทึก {n} รายการไหม? ค่าใช้จ่ายต่อวันจะเปลี่ยนจากประมาณ {from} เป็น {to} gil "
        + "มีผลตั้งแต่ popoto ครั้งถัดไป",
  },
  "aqua.savedPrizes": { en: "Saved {n} changes.", th: "บันทึกแล้ว {n} รายการ" },
  "aqua.badChance": { en: "A chance goes from 0 to 100.", th: "โอกาสต้องอยู่ระหว่าง 0–100" },
  "aqua.badGil": { en: "A whole number of gil, 1 or more.", th: "จำนวน gil ต้องเป็นจำนวนเต็มตั้งแต่ 1" },
  "aqua.badStock": {
    en: "Leave it empty for no limit, or a whole number.",
    th: "เว้นว่าง = ไม่จำกัด หรือใส่เป็นจำนวนเต็ม",
  },
  "aqua.badBar": { en: "The cash-out bar has to be above 0.", th: "ยอดขั้นต่ำการถอนต้องมากกว่า 0" },
  "aqua.eTitle": { en: "Events", th: "กิจกรรม" },
  "aqua.eOn": { en: "on now · {n} days left", th: "กำลังจัด · เหลืออีก {n} วัน" },
  "aqua.eLastDay": { en: "on now · last day", th: "กำลังจัด · วันสุดท้าย" },
  "aqua.eOver": { en: "over · time for the draw", th: "จบแล้ว · ถึงเวลาจับรางวัล" },
  "aqua.eSoon": { en: "starts {date}", th: "เริ่ม {date}" },
  "aqua.eEntries": { en: "Who has entries →", th: "ดูรายชื่อผู้มีสิทธิ์ลุ้น →" },
  "aqua.eAnns": { en: "Post an event on the front page →", th: "ลงประกาศกิจกรรมหน้าแรก →" },
  "aqua.statsTitle": { en: "How the money moves", th: "สถิติเงินรางวัล" },
  "aqua.tableTitle": { en: "Every day as numbers", th: "ตัวเลขรายวันทั้งหมด" },
  "aqua.colDay": { en: "Day", th: "วันที่" },
  "aqua.colSends": { en: "Popoto", th: "popoto" },
  "aqua.colPayments": { en: "Payments", th: "จ่ายกี่ครั้ง" },
  "aqua.colPaid": { en: "Gil paid", th: "gil ที่จ่าย" },
  "aqua.colPerSend": { en: "Per popoto", th: "ต่อ popoto" },
  "aqua.colOwed": { en: "Owed at end", th: "ค้างจ่ายสิ้นวัน" },

  // ── Popoto Market, while it is being built ──────────────────────────
  "market.title": { en: "Popoto Market", th: "Popoto Market" },
  "market.pitch": {
    en: "Turn popoto into HQ Popoto, and trade items, services and rare popoto for gil or HQ.",
    th: "แลก popoto เป็น HQ Popoto แล้วใช้ซื้อขายของ บริการ และ rare popoto กันด้วย gil หรือ HQ",
  },
  "market.wipNote": {
    en: "Being built. Only admins can see this page.",
    th: "กำลังสร้างอยู่ หน้านี้เห็นเฉพาะแอดมิน",
  },
  "market.closed": { en: "The market is not open yet.", th: "ตลาดยังไม่เปิด" },
  "market.boardTitle": { en: "Today's HQ board (a preview)", th: "ป้ายราคา HQ วันนี้ (ตัวอย่าง)" },
  "market.boardNote": {
    en: "Worked out from today's prices on Tonberry. Nothing here is saved: when the "
        + "market opens these are set on the admin page, and the board uses the "
        + "three-day median of HQ sales.",
    th: "คำนวณจากราคาจริงบน Tonberry วันนี้ ยังไม่บันทึกอะไรทั้งนั้น ตอนเปิดจริงจะตั้งค่า"
        + "ในหน้าแอดมิน และใช้ค่ากลาง 3 วันของราคาขาย HQ",
  },
  "market.follow": { en: "Price follows", th: "ผูกราคากับ" },
  "market.avg": { en: "Average of the four", th: "ค่าเฉลี่ย 4 สาย" },
  "market.popotoGil": { en: "One popoto is worth (gil)", th: "ค่าของ popoto 1 ลูก (gil)" },
  "market.spread": { en: "Taken off selling back (%)", th: "ส่วนต่างตอนแลกคืน (%)" },
  "market.sell": { en: "Buy HQ · popoto → HQ", th: "ขายออก · popoto → HQ" },
  "market.buy": { en: "Sell HQ back · HQ → popoto", th: "รับซื้อ · HQ → popoto" },
  "market.perHq": { en: "popoto per HQ", th: "popoto ต่อ 1 HQ" },
  "market.pegPrice": { en: "Reference price", th: "ราคาอ้างอิง" },
  "market.breakEven": {
    en: "Buying HQ and selling it back only pays if the price rises more than {pct}%. "
        + "The difference is burned.",
    th: "แลกเป็น HQ แล้วแลกคืนจะคุ้มก็ต่อเมื่อราคาขึ้นเกิน {pct}% ส่วนต่างถูกเผาทิ้ง",
  },
  "market.pricesFailed": {
    en: "Could not read today's prices from Universalis.",
    th: "ดึงราคาจาก Universalis ไม่ได้",
  },
  "market.loadingPrices": { en: "Reading today's prices…", th: "กำลังดึงราคาวันนี้…" },
  "market.decided": { en: "Decided so far", th: "สิ่งที่ตกลงกันแล้ว" },
  "market.d1": {
    en: "HQ lives in its own ledger. Moving any amount of it is never a popoto sent, so "
        + "prizes, rare draws, Evercold and the boards do not move.",
    th: "HQ อยู่ในบัญชีแยก ย้ายกี่ลูกก็ไม่นับเป็นการส่ง popoto รางวัล การสุ่ม rare "
        + "Evercold และกระดานอันดับจึงไม่ขยับ",
  },
  "market.d2": {
    en: "Popoto ⇄ HQ both ways, like a gold shop: selling HQ back pays less, and the "
        + "difference is burned.",
    th: "แลก popoto ⇄ HQ ได้ทั้งไปและกลับแบบร้านทอง แลกคืนจะได้น้อยกว่า ส่วนต่างถูกเผาทิ้ง",
  },
  "market.d3": {
    en: "The price follows the newest potions on Tonberry: one of them, or the average "
        + "of four. What one popoto is worth and the spread are admin settings.",
    th: "ราคาผูกกับ pot tier ล่าสุดบน Tonberry เลือกได้ทีละตัวหรือค่าเฉลี่ย 4 สาย "
        + "ค่าของ popoto และส่วนต่างปรับได้ในหน้าแอดมิน",
  },
  "market.d4": {
    en: "Popoto you were given become at most 5 HQ a week. Popoto that came back from "
        + "HQ can go again without a limit.",
    th: "popoto ที่ได้รับแลกเป็น HQ ได้ไม่เกิน 5 ลูกต่อสัปดาห์ ส่วน popoto ที่ได้จากการแลกคืน"
        + "แลกกลับได้ไม่จำกัด",
  },
  "market.d5": {
    en: "Gil is paid in game between players. The site holds only HQ and rare popoto, "
        + "and never touches Aqua's wallet.",
    th: "gil จ่ายกันเองในเกม เว็บพักไว้ให้เฉพาะ HQ กับ rare popoto และไม่แตะ wallet ของ Aqua",
  },
  "market.d6": {
    en: "Rare popoto can be traded, at a price for each tier.",
    th: "rare popoto ซื้อขายได้ มีราคาตาม tier",
  },
  "market.d7": {
    en: "Admins can see a deal that has gone quiet, and reach both sides.",
    th: "แอดมินเห็นดีลที่เงียบไป และติดต่อได้ทั้งผู้ซื้อและผู้ขาย",
  },
  "market.d8": {
    en: "Open to everybody with a verified character to start with, and decided again "
        + "once it has run for a while.",
    th: "เปิดให้ทุกคนที่ยืนยันตัวละครแล้วก่อน แล้วค่อยตัดสินใจอีกทีหลังลองใช้",
  },
  "market.phases": { en: "Order of work", th: "ลำดับการสร้าง" },
  "market.p1": {
    en: "Phase 1 · HQ, converting both ways, giving HQ, and the admin settings",
    th: "เฟส 1 · HQ แลกไปกลับ ส่ง HQ และหน้าตั้งค่าแอดมิน",
  },
  "market.p2": {
    en: "Phase 2 · Listings and buy requests, paid in game, with reputation",
    th: "เฟส 2 · ประกาศขาย/รับซื้อ จ่ายกันในเกม พร้อมคะแนนความน่าเชื่อถือ",
  },
  "market.p3": {
    en: "Phase 3 · Rare popoto for sale, priced by tier",
    th: "เฟส 3 · ซื้อขาย rare popoto ราคาตาม tier",
  },
  "market.p4": { en: "Phase 4 · The FC shop", th: "เฟส 4 · ร้าน FC" },
  "market.now": { en: "next", th: "ทำต่อไป" },
  "market.queued": { en: "queued", th: "รอคิว" },

  "adm.reports": {
    en: "Popoto: Road to Evercold",
    th: "Popoto: Road to Evercold",
  },
  "adm.noCharacter": {
    en: "no character",
    th: "ยังไม่ผูกตัวละคร",
  },
  "adm.rpPopoto": {
    en: "Popoto: Road to Evercold Event",
    th: "Popoto: Road to Evercold Event",
  },
  "adm.rpPopotoNote": {
    en: "one day of giving is one entry, however many were given that day — it counts only what somebody gave to other people: not what they were given, and not what they gave themselves",
    th: "ส่งในหนึ่งวัน = 1 สิทธิ์ ไม่ว่าวันนั้นจะส่งกี่ครั้ง — นับเฉพาะที่ส่งให้คนอื่น ไม่นับที่คนอื่นส่งให้ และไม่นับที่ส่งให้ตัวเอง",
  },
  "adm.rpPopotoParts": {
    en: "(on other people's profiles / on other people's pictures)",
    th: "(ให้โปรไฟล์คนอื่น / ให้รูปคนอื่น)",
  },
  "adm.rpSummary": {
    en: "{entries} entries · {people} people · {n} popoto given",
    th: "{entries} สิทธิ์ · {people} คน · ส่ง popoto รวม {n} ครั้ง",
  },
  "adm.scopeFc": {
    en: "In the FC",
    th: "อยู่ใน FC",
  },
  "adm.scopeOut": {
    en: "Outside the FC",
    th: "นอก FC",
  },
  "adm.scopeAll": {
    en: "Everyone",
    th: "ทั้งหมด",
  },
  "adm.rpHidden": {
    en: "· {n} more from outside the FC, not counted",
    th: "· อีก {n} สิทธิ์จากคนนอก FC ไม่ถูกนับ",
  },
  "adm.rpDays": {
    en: "{n} entries",
    th: "{n} สิทธิ์",
  },
  "adm.drawHint": {
    en: "Each day somebody gave is one entry, and nobody can win twice.",
    th: "ทุกวันที่ส่ง popoto = 1 สิทธิ์ และคนหนึ่งจะถูกสุ่มได้ครั้งเดียว",
  },
  "adm.rpEmpty": {
    en: "Nobody gave one in these days.",
    th: "ไม่มีใครส่ง popoto ในช่วงวันที่เลือก",
  },
  // In place of the list when part of the reading failed. A draw from the part
  // that arrived would leave somebody out without a word.
  "adm.rpFailed": {
    en: "Could not read every potato, so there is nothing to draw from yet. Try again. ({why})",
    th: "อ่านข้อมูล popoto ได้ไม่ครบ จึงยังไม่มีรายชื่อให้สุ่ม ลองใหม่อีกครั้ง ({why})",
  },
  "adm.drawTitle": {
    en: "Draw",
    th: "สุ่มผู้โชคดี",
  },
  "adm.drawHowMany": {
    en: "How many",
    th: "จำนวนคน",
  },
  "adm.drawOf": {
    en: "of {n}",
    th: "จาก {n} คน",
  },
  "adm.draw": {
    en: "Draw",
    th: "สุ่ม",
  },
  "adm.drawAgain": {
    en: "Draw again",
    th: "สุ่มใหม่",
  },
  "adm.drawClear": {
    en: "Clear",
    th: "ล้าง",
  },
  "adm.onlyDeleted": {
    en: "Deleted only",
    th: "เฉพาะที่ถูกลบ",
  },
  "adm.restore": { en: "Restore", th: "กู้คืน" },
  "adm.restoring": { en: "Restoring…", th: "กำลังกู้คืน…" },
  "adm.restoreConfirm": {
    en: "Put this {what} back exactly as it was?",
    th: "กู้ {what} นี้กลับมาเหมือนเดิมทุกอย่างไหม?",
  },
  "adm.log": {
    en: "Activity log",
    th: "บันทึกการใช้งาน",
  },
  "adm.logHint": {
    en: "Every insert, change and deletion, recorded by the database itself.",
    th: "ทุกการเพิ่ม แก้ไข และลบ บันทึกโดยฐานข้อมูลเอง",
  },
  "adm.who": {
    en: "Who…",
    th: "ใคร…",
  },
  "adm.anything": {
    en: "Anything",
    th: "ทั้งหมด",
  },
  "adm.from": {
    en: "From",
    th: "ตั้งแต่",
  },
  "adm.to": {
    en: "to",
    th: "ถึง",
  },
  "adm.spanToday": {
    en: "Today",
    th: "วันนี้",
  },
  "adm.span7": {
    en: "7 days",
    th: "7 วัน",
  },
  "adm.span30": {
    en: "30 days",
    th: "30 วัน",
  },
  "adm.anyDate": {
    en: "Any date",
    th: "ทุกวัน",
  },
  "adm.system": {
    en: "the system",
    th: "ระบบ",
  },
  "adm.detail": {
    en: "detail",
    th: "รายละเอียด",
  },
  "adm.less": {
    en: "less",
    th: "ย่อ",
  },
  "adm.nothingLogged": {
    en: "Nothing recorded yet.",
    th: "ยังไม่มีบันทึก",
  },
  "adm.loadMore": {
    en: "Load more",
    th: "โหลดเพิ่ม",
  },
  "adm.loading": {
    en: "Loading…",
    th: "กำลังโหลด…",
  },
  "adm.opInsert": {
    en: "added",
    th: "เพิ่ม",
  },
  "adm.opUpdate": {
    en: "changed",
    th: "แก้ไข",
  },
  "adm.opDelete": {
    en: "removed",
    th: "ลบ",
  },
  "adm.ofWhom": {
    en: "of",
    th: "ของ",
  },
  "adm.toWhom": {
    en: "to",
    th: "ให้",
  },
  "adm.onWhat": {
    en: "on",
    th: "ที่",
  },
  "adm.picture": {
    en: "picture #{n}",
    th: "รูป #{n}",
  },
  "adm.popotoAny": {
    en: "a popoto (either kind)",
    th: "popoto (ทั้งสองแบบ)",
  },
  "adm.thKudos": {
    en: "a popoto on a profile",
    th: "popoto ที่หน้าโปรไฟล์",
  },
  "adm.thLikes": {
    en: "a popoto on a picture",
    th: "popoto ที่รูปภาพ",
  },
  "adm.thPost": {
    en: "a gallery post",
    th: "โพสต์ในแกลเลอรี",
  },
  "adm.thImage": {
    en: "a picture",
    th: "รูปภาพ",
  },
  "adm.thTag": {
    en: "a tag",
    th: "การแท็ก",
  },
  "adm.thComment": {
    en: "a comment",
    th: "คอมเมนต์",
  },
  "adm.thProfile": {
    en: "a profile",
    th: "โปรไฟล์",
  },
  "adm.thAnn": {
    en: "an announcement",
    th: "ประกาศ",
  },
  "adm.thSetting": {
    en: "a site setting",
    th: "การตั้งค่าเว็บ",
  },
  "adm.thOverride": {
    en: "a member override",
    th: "การตั้งค่ารายชื่อสมาชิก",
  },
  "adm.thTimeline": {
    en: "a timeline post",
    th: "โพสต์ไทม์ไลน์",
  },
  "adm.thThread": {
    en: "a feedback thread",
    th: "เรื่องใน Feedback",
  },
  "adm.thMessage": {
    en: "a feedback message",
    th: "ข้อความใน Feedback",
  },
  "adm.thUpdate": {
    en: "a site update",
    th: "อัพเดทเว็บ",
  },
  "admin.modeTitle": { en: "Admin powers", th: "สิทธิ์แอดมิน" },
  "admin.modeOn": { en: "Admin powers on", th: "เปิดสิทธิ์แอดมินอยู่" },
  "admin.modeOff": { en: "Browsing as a member", th: "กำลังดูแบบสมาชิกทั่วไป" },
  "profile.pictures": { en: "Your pictures", th: "รูปของคุณ" },
  "profile.picturesHint": {
    en: "Your portrait is used everywhere the site names you. Your cover only sits at the top of your own page.",
    th: "รูปโปรไฟล์จะถูกใช้ทุกที่ที่เว็บแสดงชื่อคุณ ส่วนรูปปกจะขึ้นแค่ด้านบนหน้าตัวเองเท่านั้น",
  },
  "profile.picAvatar": { en: "Portrait", th: "รูปโปรไฟล์" },
  "profile.picCover": { en: "Cover", th: "รูปปก" },
  "profile.picFromGallery": { en: "From the gallery", th: "เลือกจากแกลเลอรี" },
  "profile.picCoverDrop": {
    en: "Drag & drop your banner here",
    th: "ลากรูปแบนเนอร์มาวางตรงนี้",
  },
  "profile.picUpload": {
    en: "Upload a file",
    th: "อัปโหลดไฟล์",
  },
  "profile.picAvatarDrop": {
    en: "Drag & drop a new portrait",
    th: "ลากรูปโปรไฟล์มาวางตรงนี้",
  },
  "profile.picCoverSwap": {
    en: "Drag & drop to replace the banner",
    th: "ลากรูปมาวางเพื่อเปลี่ยนแบนเนอร์",
  },
  "profile.shareDrop": {
    en: "Drag & drop a picture for the card",
    th: "ลากรูปสำหรับการ์ดมาวางตรงนี้",
  },
  "profile.shareSwap": {
    en: "Drag & drop to replace the card picture",
    th: "ลากรูปมาวางเพื่อเปลี่ยนรูปการ์ด",
  },
  "profile.picSquareHint": {
    en: "Square works best — it is cropped to a circle",
    th: "รูปสี่เหลี่ยมจัตุรัสดีที่สุด เพราะจะถูกตัดเป็นวงกลม",
  },
  "profile.picWideHint": {
    en: "A wide picture works best",
    th: "รูปแนวนอนจะเข้ากรอบได้สวยที่สุด",
  },
  "profile.picDropHint": {
    en: "Drag a picture onto any of them to replace it.",
    th: "ลากรูปมาวางทับรูปไหนก็ได้เพื่อเปลี่ยนรูปนั้น",
  },
  "profile.picRemove": { en: "Take it down", th: "เอาออก" },
  "profile.picYours": { en: "Yours", th: "รูปที่คุณเลือกเอง" },
  "profile.picDefault": {
    en: "The Lodestone's, until you choose one",
    th: "ใช้รูปจาก Lodestone อยู่ จนกว่าคุณจะเลือกเอง",
  },
  "profile.picNone": { en: "None yet", th: "ยังไม่มี" },
  "profile.picZoom": { en: "Zoom", th: "ย่อ/ขยาย" },
  "profile.picSmall": {
    en: "This picture is smaller than the size the site uses, so it will look soft. A larger screenshot will come out sharper.",
    th: "รูปนี้เล็กกว่าขนาดที่เว็บใช้ ภาพจะดูเบลอนิดหน่อย ถ้าใช้ภาพที่ใหญ่กว่านี้จะคมกว่า",
  },
  "profile.picSaving": { en: "Saving…", th: "กำลังบันทึก…" },
  "profile.picNoShots": {
    en: "Nothing in the gallery yet — post a picture first, or upload a file.",
    th: "ยังไม่มีรูปในแกลเลอรี ลองโพสต์รูปก่อน หรืออัพโหลดไฟล์เอง",
  },
  "profile.picFetchFailed": {
    en: "That picture could not be opened. Try uploading it instead.",
    th: "เปิดรูปนั้นไม่ได้ ลองอัพโหลดไฟล์แทน",
  },
  "profile.shareCard": { en: "Sharing your page", th: "การ์ดตอนแชร์ลิงก์" },
  "profile.shareFresh": { en: "Copy a fresh link", th: "ก็อปลิงก์ใหม่" },
  "profile.shareFreshHint": {
    en: "Discord remembers links it has already shown. This one it has not seen, so it will fetch your card again.",
    th: "Discord จำลิงก์ที่เคยแสดงไปแล้ว ลิงก์นี้มันยังไม่เคยเห็น เลยจะไปดึงการ์ดของคุณมาใหม่",
  },
  "profile.shareOwn": {
    en: "Using its own picture",
    th: "ใช้รูปของการ์ดนี้เอง",
  },
  "profile.shareFromCover": {
    en: "Using your cover — set one cut for this shape if the edges get lost",
    th: "ใช้รูปปกอยู่ — ถ้าขอบภาพโดนตัดหาย ตั้งรูปเฉพาะของการ์ดนี้ได้",
  },
  "profile.shareCardHint": {
    en: "This is what Discord shows when somebody pastes a link to your page. It follows your portrait and cover.",
    th: "นี่คือสิ่งที่ Discord จะแสดงเวลามีคนแปะลิงก์หน้าของคุณ จะเปลี่ยนตามรูปโปรไฟล์และรูปปกที่คุณตั้งไว้",
  },
  "gallery.postFor": { en: "Post for a member", th: "โพสต์ให้สมาชิกคนอื่น" },
  "gallery.postForHint": {
    en: "Admins only. The picture lands on that member's page and is credited to them, with you recorded as the account that uploaded it.",
    th: "เฉพาะ admin รูปจะไปขึ้นที่หน้าของสมาชิกคนนั้นและให้เครดิตเขา โดยระบบบันทึกว่าบัญชีคุณเป็นคนอัป",
  },
  "gallery.postForMe": { en: "Post as myself", th: "โพสต์ในนามตัวเอง" },
  "gallery.findMember": { en: "Type a character name…", th: "พิมพ์ชื่อตัวละคร…" },
  "gallery.morePictures": { en: "{n} pictures", th: "{n} รูป" },
  "gallery.dropToAdd": {
    en: "Drop to add it to this post",
    th: "วางเพื่อเพิ่มรูปนี้เข้าโพสต์",
  },
  "gallery.addImages": { en: "Add pictures", th: "เพิ่มรูป" },
  "gallery.removeImage": { en: "Remove this picture", th: "ลบรูปนี้" },
  "gallery.imageOf": { en: "{n} of {total}", th: "รูปที่ {n} จาก {total}" },
  "gallery.prev": { en: "Previous picture", th: "รูปก่อนหน้า" },
  "gallery.next": { en: "Next picture", th: "รูปถัดไป" },
  "gallery.dropZone": {
    en: "Drag & drop to post a screenshot",
    th: "ลากรูปมาวางตรงนี้เพื่อโพสต์",
  },
  "gallery.browse": { en: "Browse files", th: "เลือกไฟล์" },
  "gallery.removeLast": {
    en: "That is the only picture left, so removing it deletes the post.",
    th: "เหลือรูปเดียวแล้ว ถ้าลบรูปนี้โพสต์จะถูกลบไปด้วย",
  },
  "gallery.nothingFound": {
    en: "Nothing matches that",
    th: "ไม่มีรูปที่ตรงกับที่ค้น",
  },

  // ── Home ────────────────────────────────────────────────────────────
  "home.freeCompany": { en: "Free Company", th: "Free Company" },
  "home.browseAll": { en: "Browse all {n} members", th: "ดูสมาชิกทั้งหมด {n} คน" },
  "home.moreTags": { en: "{n} more playstyles", th: "อีก {n} แนวการเล่น" },
  "home.fewerTags": { en: "Show fewer playstyles", th: "ย่อแนวการเล่น" },
  "home.members": { en: "Members", th: "สมาชิก" },
  "home.active": { en: "Active", th: "Active" },
  "bday.today": { en: "Today:", th: "วันนี้:" },
  "bday.soon": { en: "Coming up in the next {n} days", th: "ใน {n} วันข้างหน้า" },
  "bday.tomorrow": { en: "tomorrow", th: "พรุ่งนี้" },
  "bday.inDays": { en: "in {n} days", th: "อีก {n} วัน" },
  "bday.wish": { en: "go wish them well!", th: "ไปอวยพรกันหน่อย!" },
  "home.activity": { en: "FC activity", th: "ความเคลื่อนไหวใน FC" },
  "home.activityEmpty": {
    en: "Events start showing up after the next update run. The pipeline diffs the roster day over day, so new best parses, first boss clears and fresh mounts land here automatically.",
    th: "รายการจะเริ่มขึ้นหลังระบบดึงข้อมูลรอบถัดไป ระบบจะเทียบข้อมูลของแต่ละวัน แล้วเอา parse ใหม่ การเคลียร์บอสครั้งแรก และ mount ที่เพิ่งได้ มาขึ้นตรงนี้ให้เอง",
  },
  "home.timeline": { en: "Update timeline", th: "ไทม์ไลน์อัปเดต" },
  "home.timelineOfficial": { en: "Official", th: "ข่าวทางการ" },
  "home.timelineFc": { en: "FC", th: "ข่าว FC" },
  "home.postedByFc": { en: "Posted by the FC", th: "โพสต์โดย FC" },
  "home.announcements": { en: "FC announcements", th: "ประกาศจาก FC" },
  "home.birthdays": { en: "Birthdays today", th: "วันเกิดวันนี้" },

  // ── Member board ────────────────────────────────────────────────────
  "board.title": { en: "Members", th: "สมาชิก" },
  "board.verifiedHint": {
    en: "✦ = proved they own the character · click a name for the full profile",
    th: "✦ = ยืนยันแล้วว่าเป็นเจ้าของตัวละคร · กดที่ชื่อเพื่อดูโปรไฟล์เต็ม",
  },
  "board.search": { en: "Search name, nickname or race…", th: "ค้นหาชื่อ ชื่อเล่น หรือเผ่า…" },
  "board.sortName": { en: "Sort by name", th: "เรียงตามชื่อ" },
  "board.sortMounts": { en: "Sort by mounts", th: "เรียงตามจำนวน mount" },
  "board.sortRare": { en: "Sort by rare achv", th: "เรียงตาม achievement หายาก" },
  "board.clearAll": { en: "Clear all {n} filters", th: "ล้าง filter ทั้ง {n} อัน" },
  "board.who": { en: "Who", th: "ใคร" },
  "board.hasAllOf": { en: "Has all of", th: "มีครบทุกอันนี้" },
  "board.roleAny": { en: "Role: any", th: "Role: ทั้งหมด" },
  "board.jobAny": { en: "Job: any", th: "อาชีพ: ทั้งหมด" },
  "board.gradeAny": { en: "Grade: any", th: "ระดับ: ทั้งหมด" },
  "board.ultAny": { en: "Ultimate: any", th: "Ultimate: ทั้งหมด" },
  "board.raceAny": { en: "Race: any ({n})", th: "เผ่า: ทั้งหมด ({n})" },
  "board.rankAny": { en: "Rank: any", th: "ยศ: ทั้งหมด" },
  "board.lfgAny": { en: "Looking for: any", th: "กำลังหา: ทั้งหมด" },
  "board.anyHealer": { en: "Any healer", th: "Healer ทุกแบบ" },
  "board.anyDps": { en: "Any DPS", th: "DPS ทุกแบบ" },
  "board.anyTank": { en: "Any tank", th: "Tank ทุกแบบ" },
  "board.showing": { en: "Showing {shown} of {total} members", th: "แสดง {shown} จาก {total} คน" },
  "board.showingNone": {
    en: "Nothing selected — tick one of the three above.",
    th: "ยังไม่ได้เลือก — ติ๊กอย่างน้อยหนึ่งอันด้านบน",
  },
  "board.showEveryone": { en: "show everyone", th: "แสดงทุกคน" },
  "board.nobody": { en: "Nobody matches that", th: "ไม่มีใครตรงกับที่ค้นหา" },
  "board.activeAll": { en: "Everyone", th: "ทุกคน" },
  "board.activeActive": { en: "Active", th: "Active" },
  "board.activeVacation": { en: "On vacation", th: "พักอยู่" },
  "board.tagsMean": { en: "What do the tags mean?", th: "แต่ละ tag หมายความว่าอะไร?" },

  // ── Member page ─────────────────────────────────────────────────────
  "member.back": { en: "Back to members", th: "กลับไปหน้าสมาชิก" },
  "member.currentPatch": { en: "Current patch", th: "Patch ปัจจุบัน" },
  "member.extremeTrials": { en: "Extreme trials", th: "Extreme trials" },
  "member.clearedCount": { en: "({done} of {total} cleared)", th: "(เคลียร์แล้ว {done} จาก {total})" },
  "member.cleared": { en: "Cleared", th: "เคลียร์แล้ว" },
  "new.label": { en: "New player", th: "ผู้เล่นใหม่" },
  "new.why": {
    en: "One of the smallest collections in the company — mounts and minions both.",
    th: "คอลเลกชันน้อยที่สุดใน FC ทั้ง mount และ minion",
  },
  "new.msq": { en: "MSQ Progressing:", th: "MSQ Progressing:" },
  "new.playingMsq": {
    en: "Playing the {patch} story",
    th: "กำลังเล่นเนื้อเรื่อง {patch}",
  },
  "new.doneMsq": {
    en: "Finished the story up to {patch}",
    th: "จบเนื้อเรื่องถึง {patch} แล้ว",
  },
  "member.progressing": { en: "Progressing:", th: "กำลังเล่น:" },
  "member.justCleared": { en: "Just cleared:", th: "เพิ่งผ่าน:" },
  "member.inProgress": { en: "Raiding lately", th: "ช่วงนี้กำลังเล่น" },
  "member.noLogYet": { en: "No log yet", th: "ยังไม่มี log" },
  "member.awaitingData": { en: "Awaiting data", th: "รอข้อมูล" },
  "member.kills": { en: "{n} kills", th: "ฆ่า {n} ครั้ง" },
  "member.collection": { en: "Collection", th: "ของสะสม" },
  "member.mounts": { en: "Mounts", th: "Mounts" },
  "member.minions": { en: "Minions", th: "Minions" },
  "member.rareAchv": { en: "Rare achv", th: "Achievement หายาก" },
  "member.higherThan": { en: "Higher than {n}% of the FC", th: "สูงกว่า {n}% ของ FC" },
  "member.ultimates": { en: "Ultimates", th: "Ultimates" },
  "member.jobs": { en: "Jobs", th: "อาชีพ" },
  "member.notLinked": {
    en: "Not linked to FF Logs yet — raid data appears automatically once the API keys are set and the pipeline runs",
    th: "ยังไม่ได้เชื่อมกับ FF Logs — ข้อมูล raid จะขึ้นเองเมื่อระบบดึงข้อมูลรอบถัดไป",
  },
  "member.rarest": { en: "Rarest achievements", th: "Achievement ที่หายากที่สุด" },
  "member.showAll": { en: "Show all {n}", th: "แสดงทั้งหมด {n} อัน" },
  "member.showFewer": { en: "Show fewer", th: "แสดงน้อยลง" },

  // ── Profile ─────────────────────────────────────────────────────────
  "profile.title": { en: "My profile", th: "โปรไฟล์ของคุณ" },
  "profile.waysToSignIn": { en: "Ways to sign in", th: "ช่องทางเข้าสู่ระบบ" },
  "profile.waysHint": {
    en: "Link a second one and either will get you back to this same profile. Worth doing before you need it.",
    th: "ผูกช่องทางที่สองไว้ แล้วจะเข้าด้วยทางไหนก็ได้ กลับมาที่โปรไฟล์เดียวกัน ควรทำไว้ก่อนที่จะต้องใช้",
  },
  "profile.link": { en: "Link {name}", th: "ผูก {name}" },
  "profile.myCharacter": { en: "My character", th: "ตัวละครของคุณ" },
  "profile.viewMyPage": { en: "View my page", th: "ดูหน้าของคุณ" },
  "profile.unlink": { en: "Unlink", th: "ยกเลิกการผูก" },
  "profile.customise": { en: "Customise profile", th: "ปรับแต่งโปรไฟล์" },
  "profile.nickname": { en: "Nickname", th: "ชื่อเล่น" },
  "profile.birthday": { en: "Birthday (day and month only)", th: "วันเกิด (เอาแค่วันกับเดือน)" },
  "profile.clear": { en: "clear", th: "ล้าง" },
  "profile.bio": { en: "About me", th: "เกี่ยวกับคุณ" },
  "profile.accent": { en: "Accent colour", th: "สีประจำตัว" },
  "profile.banner": { en: "Profile banner", th: "แบนเนอร์โปรไฟล์" },
  "profile.lookingFor": { en: "Looking for", th: "กำลังมองหา" },
  "profile.availability": { en: "When I usually play", th: "ช่วงที่ปกติว่างเล่น" },
  "profile.availabilityHint": {
    en: "Drag down a day to paint the hours you are usually around for — press on the first hour and pull to the last. Dragging back over what you painted clears it. Tap a day name for the whole day, or an hour for that hour all week. Thai time.",
    th: "ลากลงในคอลัมน์ของวันนั้นเพื่อระบายชั่วโมงที่ปกติว่าง กดค้างที่ชั่วโมงแรกแล้วลากถึงชั่วโมงสุดท้าย ลากย้อนกลับทับที่ระบายไว้คือลบ กดที่ชื่อวันเลือกทั้งวัน กดที่ตัวเลขชั่วโมงเลือกชั่วโมงนั้นทั้งสัปดาห์ เป็นเวลาไทย",
  },
  "profile.availabilityClear": { en: "Clear all", th: "ล้างทั้งหมด" },
  "member.availability": { en: "Usually around", th: "ปกติว่างช่วงนี้" },
  "member.availabilityNote": { en: "Thai time", th: "เวลาไทย" },
  "profile.save": { en: "Save", th: "บันทึก" },
  "profile.saving": { en: "Saving…", th: "กำลังบันทึก…" },
  "profile.saved": {
    en: "Saved — your profile and the board update immediately",
    th: "บันทึกแล้ว — โปรไฟล์กับหน้าสมาชิกอัปเดตทันที",
  },
  "profile.language": { en: "Site language", th: "ภาษาของเว็บไซต์" },
  "profile.languageHint": {
    en: "Which language the site opens in for you. You can still switch it any time from the header, and sections with their own toggle keep working as before.",
    th: "ภาษาที่เว็บจะเปิดให้คุณเป็นค่าเริ่มต้น สลับเองได้ตลอดเวลาจากแถบด้านบน และส่วนที่มีปุ่มสลับภาษาของตัวเองก็ยังใช้ได้เหมือนเดิม",
  },
  "profile.guestName": { en: "What should we call you?", th: "อยากให้เรียกคุณว่าอะไร" },
  "profile.guestNameHint": {
    en: "Shown wherever you sign up for something. You can change it whenever.",
    th: "ใช้แสดงตอนคุณลงชื่อร่วมกิจกรรม เปลี่ยนได้ตลอด",
  },
  "profile.signInPrompt": {
    en: "Sign in to verify your character and customise your profile. Coming to an event without being in the FC works too — you do not need a character at all.",
    th: "เข้าสู่ระบบเพื่อยืนยันตัวละครและปรับแต่งโปรไฟล์ ถ้ามาร่วมกิจกรรมโดยไม่ได้อยู่ใน FC ก็เข้าได้ ไม่จำเป็นต้องมีตัวละคร",
  },
  "profile.fcMember": { en: "FC member", th: "สมาชิก FC" },
  "profile.guest": { en: "Guest", th: "ผู้มาเยือน" },
  "profile.guestNoChar": { en: "Guest — no character linked", th: "ผู้มาเยือน — ยังไม่ได้ผูกตัวละคร" },
  "profile.verified": { en: "verified", th: "ยืนยันแล้ว" },
  "profile.notVerified": { en: "not verified yet", th: "ยังไม่ได้ยืนยัน" },

  // ── Leaderboards ────────────────────────────────────────────────────
  "lb.title": { en: "Leaderboards", th: "Leaderboards" },
  "lb.empty": {
    en: "Nothing to rank yet. Scores appear once the pipeline has read achievements from FFXIV Collect for members who keep them public.",
    th: "ยังไม่มีข้อมูลให้จัดอันดับ คะแนนจะขึ้นเมื่อระบบอ่าน achievement จาก FFXIV Collect ของคนที่เปิดเป็นสาธารณะได้แล้ว",
  },
  "lb.onVacation": { en: "on vacation", th: "พักอยู่" },

  // ── Shared ──────────────────────────────────────────────────────────
  "common.loading": { en: "Loading…", th: "กำลังโหลด…" },
  "drop.title": {
    en: "Drag & drop a picture here",
    th: "ลากรูปมาวางตรงนี้",
  },
  "drop.now": { en: "Drop it here", th: "วางตรงนี้เลย" },
  "drop.browse": { en: "Browse files", th: "เลือกไฟล์" },
  "drop.paste": {
    en: "Ctrl+V pastes one",
    th: "กด Ctrl+V วางรูปที่ copy ไว้ก็ได้",
  },
  "common.or": { en: "or", th: "หรือ" },
  "common.cancel": { en: "Cancel", th: "ยกเลิก" },
  "common.delete": { en: "Delete", th: "ลบ" },
  /*
   * ── The party finder ────────────────────────────────────────────────
   *
   * The chrome, and nothing else. What a party is for stays in English
   * because it is what the FC says out loud: M12S, Savage, Extreme, FATE,
   * Bozja, A2C, Farm, L to R, FFA, Tank, Healer, DPS. A Thai rendering of
   * "Fresh start" or "Book run" would be a word nobody uses, on a board
   * whose whole job is that two people reading it understand the same
   * thing.
   *
   * Translated here: every question the page asks and every button it
   * offers. Those are the site talking, not the game.
   */
  "party.title": { en: "Party finder", th: "หาปาร์ตี้" },
  "party.times": {
    en: "All times are Thai time (UTC+7).",
    th: "เวลาทั้งหมดเป็นเวลาไทย (UTC+7)",
  },
  /* No plus: the icon beside it is the Duty Finder's own hexagon, which says
     "a duty is being arranged" rather than "something is being added". */
  "party.new": { en: "New party", th: "ตั้งปาร์ตี้" },
  "party.moreFilters": { en: "More filters", th: "ตัวกรองเพิ่มเติม" },
  "party.search": {
    en: "Search a fight, a note, or somebody already in",
    th: "ค้นหาไฟต์ ข้อความ หรือชื่อคนที่อยู่ในปาร์ตี้",
  },
  "party.sortSoon": { en: "Starting soonest", th: "ใกล้เริ่มที่สุด" },
  "party.sortNew": { en: "Just posted", th: "เพิ่งตั้ง" },
  "party.sortOpen": { en: "Most seats open", th: "ที่ว่างเยอะที่สุด" },
  "party.clearN": { en: "Clear {n}", th: "ล้าง {n}" },
  "party.needs": { en: "Needs", th: "ขาด" },
  "party.anyRole": { en: "Any role", th: "ตำแหน่งไหนก็ได้" },
  "party.wantsRole": { en: "Wants a {role}", th: "ขาด {role}" },
  "party.progress": { en: "Progress", th: "ความคืบหน้า" },
  "party.anyProgress": { en: "Any progress", th: "ทุกความคืบหน้า" },
  "party.loot": { en: "Loot", th: "แผน Loot" },
  "party.anyLoot": { en: "Any loot rule", th: "ทุกแผน Loot" },
  "party.when": { en: "When", th: "เมื่อไหร่" },
  "party.anyTime": { en: "Any time", th: "ทุกเวลา" },
  "party.within1": { en: "Within a day", th: "ภายใน 1 วัน" },
  "party.within3": { en: "Within three days", th: "ภายใน 3 วัน" },
  "party.within7": { en: "Within a week", th: "ภายใน 1 สัปดาห์" },
  "party.hasRoom": { en: "Still has room", th: "ยังมีที่ว่าง" },
  /* The grid on the profile, pointed at the board: which of these start while
     I am usually around. */
  /* Its own area at the top. A party you are in is not one listing among
     forty — it is the thing you came to check. */
  "party.kindLegacy": { en: "Older raids & trials", th: "Raid/Trial เก่า" },
  "party.kindMentor": { en: "Find Mentor", th: "หา Mentor" },
  "party.mineHeading": {
    en: "Parties you are in ({n})", th: "ปาร์ตี้ที่มีคุณอยู่ ({n})",
  },
  // Above the one above it. An invitation is the only row on the board that
  // cannot move without the reader, and it used to sit inside "parties you are
  // in" — telling them they had accepted something they had not.
  "party.invitedHeading": {
    en: "Waiting on your answer ({n})", th: "รอคุณตอบรับ ({n})",
  },
  "party.askedHeading": {
    en: "Waiting on the lead ({n})", th: "รอผู้สร้าง Party ตอบรับ ({n})",
  },
  "party.whenIPlay": { en: "When I play", th: "ตรงกับเวลาที่คุณเล่น" },
  "party.setHours": {
    en: "Set the hours you usually play on your profile first.",
    th: "ตั้งช่วงเวลาที่ปกติว่างเล่นในโปรไฟล์ก่อน",
  },
  "party.setHoursShort": { en: "set them", th: "ตั้งเลย" },
  "party.countOne": { en: "1 party", th: "1 ปาร์ตี้" },
  "party.countMany": { en: "{n} parties", th: "{n} ปาร์ตี้" },
  "party.loading": { en: "Loading…", th: "กำลังโหลด…" },
  "party.none": {
    en: "Nothing matches. Try clearing a filter, or put one up yourself.",
    th: "ไม่มีปาร์ตี้ที่ตรงกับที่เลือก ลองล้างตัวกรอง หรือตั้งปาร์ตี้เองก็ได้",
  },
  "party.onePerJob": { en: "one player per job", th: "หนึ่งคน/อาชีพ" },

  /* ── The five states, which are the five things a reader wants ────── */
  "party.status": { en: "Status", th: "สถานะ" },
  "party.stUpcoming": { en: "Not started", th: "ยังไม่เริ่ม" },
  "party.stSoon": { en: "Starting soon", th: "กำลังจะเริ่ม" },
  "party.stLive": { en: "In progress", th: "เริ่มแล้ว" },
  "party.stJustEnded": { en: "Just ended", th: "เพิ่งจบไป" },
  "party.stDone": { en: "Ended", th: "จบแล้ว" },
  "party.stOpenOnly": { en: "Not ended yet", th: "ที่ยังไม่จบ" },

  /*
   * The countdown.
   *
   * Two lines rather than one with a unit appended, because Thai puts the
   * unit after the number with a space and English does not, and a clock
   * assembled out of fragments by whichever component needed one is a clock
   * that reads wrong in one of the two languages.
   */
  "party.leftDH": { en: "{d}d {h}h", th: "{d} วัน {h} ชม." },
  "party.leftHM": { en: "{h}h {m}m", th: "{h} ชม. {m} นาที" },
  "party.leftMS": { en: "{m}m {s}s", th: "{m}:{s} นาที" },
  /* Under a minute the mm:ss form reads as "0:37 minutes", which is not what
     thirty-seven seconds is called in either language. */
  "party.leftS": { en: "{s}s", th: "{s} วินาที" },
  /* The whole phrase, because "ago" is a word at the end in English and no
     word at all in Thai — a sentence built from a prefix and a clock reads
     wrong in one of the two however the fragments are arranged. */
  "party.startsIn": { en: "starts in {left}", th: "อีก {left}" },
  "party.endsIn": { en: "ends in {left}", th: "จบในอีก {left}" },
  "party.endedAgo": { en: "ended {left} ago", th: "จบไปแล้ว {left}" },

  /* ── Joining, and being let in ────────────────────────────────────── */
  "party.askToJoin": { en: "Ask to join", th: "ขอเข้าร่วม" },
  // The lead is not asking anybody. Nothing is pending after this and there is
  // nobody to approve it, so a button saying "ask" would be describing a wait
  // that does not happen.
  "party.takeOwnSeat": { en: "Take your seat", th: "ลงตำแหน่งของคุณ" },
  // Said differently once you are already sitting somewhere: the same buttons,
  // but the question is where you are going rather than whether you are in.
  "party.moveSeat": { en: "Move to", th: "ย้ายไปที่" },
  "party.asking": { en: "Asking…", th: "กำลังส่ง…" },
  "party.asked": {
    en: "Waiting for the lead to let you in",
    th: "รอผู้สร้าง Party ยืนยัน",
  },
  /* And which seat, because the grid no longer says.
     A request is not drawn in the party until it is answered — that is the
     point of it — so this line is the only place the seat somebody asked for
     is written down, and "waiting" on its own left them unable to check what
     they had actually sent. */
  "party.askedFor": {
    en: "Waiting for the lead to let you into {seat}",
    th: "รอผู้สร้าง Party ยืนยัน — ขอที่นั่ง {seat}",
  },
  "party.withdraw": { en: "Withdraw", th: "ยกเลิกคำขอ" },
  "party.invited": { en: "You have been invited", th: "คุณถูกชวนเข้าปาร์ตี้นี้" },
  /* ── An invitation names a seat and does not hold it ─────────────────
     Three people can be asked about D4 at once, so the answer has to say
     which of them got it and what the others are agreeing to instead. */
  "party.invitedTo": {
    en: "You have been asked about {seat}",
    th: "คุณถูกชวนมาลงตำแหน่ง {seat}",
  },
  "party.seatGone": {
    en: "{seat} has been taken since — you would come in without a seat and pick one later.",
    th: "ตอนนี้ {seat} มีคนลงแล้ว ถ้าตอบตกลงจะเข้ามาแบบยังไม่มีตำแหน่ง แล้วค่อยเลือกทีหลังได้",
  },
  "party.acceptSeat": { en: "Accept {seat}", th: "ตกลง ลง {seat}" },
  "party.acceptAnyway": { en: "Come anyway", th: "ตกลง เข้าร่วมเลย" },
  "party.youAreInAt": {
    en: "You are in, on {seat}", th: "คุณอยู่ในปาร์ตี้นี้แล้ว ตำแหน่ง {seat}",
  },
  "party.takeASeat": { en: "Take a seat", th: "เลือกตำแหน่ง" },
  "party.accept": { en: "Accept", th: "ตอบรับ" },
  "party.youAreIn": { en: "You are in this party", th: "คุณอยู่ในปาร์ตี้นี้แล้ว" },
  "party.leave": { en: "Leave", th: "ออกจากปาร์ตี้" },
  /* Not a refusal so much as a fact: an hour out, the rest of the party has
     counted you in, and a seat given up at ten to eight cannot be filled. */
  "party.tooLateToLeave": {
    en: "Too close to the start to drop out",
    th: "ใกล้เวลาเริ่มแล้ว ออกจากปาร์ตี้ไม่ได้",
  },
  "party.letIn": { en: "Let in", th: "รับเข้า" },
  "party.turnDown": { en: "Turn down", th: "ปฏิเสธ" },
  "party.waitingOnYou": { en: "{n} waiting for you", th: "มี {n} คนรอคุณยืนยัน" },
  "party.pickSeats": {
    en: "Which seats can you play?", th: "เล่นตำแหน่งไหนได้บ้าง",
  },
  "party.pickSeatsFirst": {
    en: "Pick a seat, or say you can play anything.",
    th: "เลือกตำแหน่งที่เล่นได้ หรือกดว่าเล่นได้ทุกตำแหน่ง",
  },
  "party.flexAny": { en: "I can play anything", th: "เล่นได้ทุกตำแหน่ง" },
  "party.pickJob": { en: "Which job", th: "อาชีพที่จะเล่น" },
  "party.pickJobFirst": {
    en: "Say which job you will be on.",
    th: "เลือกอาชีพที่จะเล่นด้วย",
  },
  "party.askingFor": {
    en: "Asking for whichever is left of: {seats}",
    th: "ขอเข้าตำแหน่งที่เหลือจาก: {seats}",
  },
  "party.anySeat": { en: "Anywhere you need me", th: "ตรงไหนก็ได้" },

  /* ── A link to one party ──────────────────────────────────────────── */
  "party.lootOwner": { en: "Map owner takes all", th: "เจ้าของแมพได้ของทั้งหมด" },
  "party.copyLink": { en: "Copy link", th: "คัดลอกลิงก์" },
  "party.copied": { en: "Link copied", th: "คัดลอกแล้ว" },

  /* ── A map night ──────────────────────────────────────────────────── */
  /* ── A roulette night ─────────────────────────────────────────────── */
  "pf.whichRoulettes": { en: "Which roulettes", th: "ลง Roulette ไหนบ้าง" },
  "pf.roulettesReset": {
    en: "Roulettes reset daily at {at} Thai time",
    th: "Roulette รีเซ็ตทุกวัน {at} น. เวลาไทย",
  },

  "party.mapWhich": { en: "Which map", th: "แมพไหน" },
  "party.mapAny": { en: "Any map", th: "แมพไหนก็ได้" },
  "party.mapLatest": { en: "latest", th: "ล่าสุด" },
  "party.mapEach": { en: "Maps each", th: "คนละกี่แมพ" },
  "party.mapEachAny": { en: "However many", th: "กี่แมพก็ได้" },
  "party.mapEachN": { en: "{n} each", th: "คนละ {n} แมพ" },
  "party.estimate": { en: "estimate", th: "โดยประมาณ" },
  "party.estimateWhy": {
    en: "A rough figure — a map night runs until the maps are done, and how long that takes is a dice roll.",
    th: "เป็นเวลาโดยประมาณ เพราะ Treasure hunt จบเมื่อเปิดแมพครบ ซึ่งใช้เวลาไม่แน่นอน",
  },

  /* ── What the mercenary is paying for ─────────────────────────────── */
  "party.payWhen": { en: "Paid when", th: "จ่ายเมื่อ" },
  "party.payClear": { en: "On the clear", th: "เมื่อผ่านไฟต์" },
  "party.payMount": { en: "On a rare mount", th: "เมื่อได้ rare mount" },
  "party.payBoth": { en: "Either", th: "อย่างใดอย่างหนึ่ง" },
  "party.payClearWhy": {
    en: "Paid when the boss dies, whatever dropped.",
    th: "จ่ายเมื่อผ่านบอส ไม่ว่าจะดรอปอะไร",
  },
  "party.payMountWhy": {
    en: "Paid only if the rare mount drops. Some nights that is nobody.",
    th: "จ่ายเฉพาะตอนที่ rare mount ดรอป",
  },
  "party.payBothWhy": {
    en: "Paid for the clear, and again if the mount drops.",
    th: "จ่ายเมื่อผ่านไฟต์ และจ่ายอีกครั้งถ้า mount ดรอป",
  },

  /*
   * ── Putting a party up ──────────────────────────────────────────────
   *
   * The form, which is where the site does most of its talking: what each
   * control is for, what a rule will do, and what happens after you press
   * the button. A Thai member filling this in should not have to read
   * English to find out that placing somebody is an invitation rather than
   * a booking.
   *
   * The game's own vocabulary is still left alone. Tank, Healer, DPS, the
   * job names, the fight names, and the four rungs of the progress track
   * are what the FC says out loud either way.
   */
  "pf.new": { en: "New party", th: "ตั้งปาร์ตี้ใหม่" },
  "pf.edit": { en: "Edit", th: "แก้ไข" },
  /* Said on a content card and on the size control, both of which are refused
     for the same reason: the people already in this party would not fit. */
  "pf.wontFit": {
    en: "Too small for who is already in",
    th: "คนในปาร์ตี้ตอนนี้ไม่พอดีกับขนาดนี้",
  },
  "pf.sizeLocked": {
    en: "The size cannot change with people in the party — put up a new one instead.",
    th: "เปลี่ยนขนาดปาร์ตี้ไม่ได้เมื่อมีคนอยู่แล้ว ถ้าต้องการขนาดอื่นให้ตั้งปาร์ตี้ใหม่",
  },
  "pf.editing": { en: "Edit party", th: "แก้ไขปาร์ตี้" },
  "pf.saveEdit": { en: "Save changes", th: "บันทึกการแก้ไข" },
  "pf.saveAsk": {
    en: "Save these changes? Everybody who is in the party will see them.",
    th: "บันทึกการแก้ไขนี้ไหม ทุกคนในปาร์ตี้จะเห็นตามที่แก้",
  },
  "pf.deleteParty": { en: "Delete party", th: "ลบปาร์ตี้" },
  "pf.deleteAsk": {
    en: "Delete this party? It comes off the board for everybody, along with what was said in it.",
    th: "ลบปาร์ตี้นี้ไหม ปาร์ตี้จะหายไปจากบอร์ดของทุกคน พร้อมกับข้อความที่คุยกันไว้",
  },
  "pf.editedAt": { en: "edited {at}", th: "แก้ไขล่าสุด {at}" },
  "pf.pickContent": { en: "What are we running?", th: "จะเล่นอะไร" },
  "pf.cancel": { en: "Cancel", th: "ยกเลิก" },
  "pf.close": { en: "close", th: "ปิด" },
  "pf.whoIsIn": { en: "Who is in {seat}?", th: "ใครลง {seat}" },
  "pf.done": { en: "Done", th: "เสร็จ" },
  "pf.change": { en: "change", th: "เปลี่ยน" },
  "pf.choose": { en: "choose", th: "เลือก" },
  "pf.remove": { en: "Remove", th: "เอาออก" },
  "pf.changeLower": { en: "change", th: "แก้ไข" },
  "pf.removeLower": { en: "remove", th: "เอาออก" },
  "pf.outsider": { en: "outside the FC", th: "คนนอก FC" },
  "pf.noPositionsYet": { en: "no positions yet", th: "ยังไม่ได้เลือกตำแหน่ง" },
  /* Just what the field is. The examples it used to give — which map, which
     phase, voice or not — are three answers to a question the rest of the form
     already asks properly, and the one thing this field is for is the line
     people read on the board. */
  "pf.note": {
    en: "Headline for this party",
    th: "หัวข้อของปาร์ตี้",
  },
  "pf.starts": { en: "Starts (Thai time)", th: "เริ่ม (เวลาไทย)" },
  /* For a screen reader. The two lists sit either side of a colon and are
     obvious to look at; neither has room for a label of its own. */
  "pf.hour": { en: "Hour", th: "ชั่วโมง" },
  "pf.minute": { en: "Minute", th: "นาที" },
  "pf.timeOfDay": { en: "Time", th: "เวลา" },
  "pf.pickDay": { en: "Pick a day", th: "เลือกวัน" },
  /* "ยาว" is how long a thing is, not how long it lasts — it reads as a
     measurement of the party rather than of the evening. */
  "pf.for": { en: "Length (approx.)", th: "ระยะเวลา (โดยประมาณ)" },
  "pf.runs": { en: "runs", th: "รอบ" },
  "pf.nRuns": { en: "{n} runs", th: "{n} รอบ" },
  /* The FC's own unit, kept as the word they say rather than translated into
     plates of something. */
  "pf.nFood": { en: "{n} Foods", th: "{n} Foods" },
  "pf.untilMapsDone": {
    en: "until everybody's maps are done",
    th: "จนกว่าทุกคนจะเปิดแมพครบ",
  },
  "pf.runsWhy": {
    en: "as many as it takes — no end time",
    th: "จนกว่าจะครบรอบ ไม่กำหนดเวลาจบ",
  },
  "pf.size": { en: "Party size", th: "ขนาดปาร์ตี้" },
  "pf.unit": { en: "Unit", th: "หน่วย" },
  "pf.hours": { en: "hours", th: "ชั่วโมง" },
  "pf.setByContent": { en: "set by the content", th: "กำหนดตามคอนเทนต์" },

  /* The three arrangements, and the three reasons there is no arrangement. */
  /*
   * The number, without the word.
   *
   * "Full party (8)" is the game's name for the arrangement and it collides
   * with the other thing this board says about a party — that it is full, as
   * in there is no room. In Thai the collision is total: ปาร์ตี้เต็ม is what
   * you would write for both, and a row saying ปาร์ตี้เต็ม (8) beside a marker
   * saying เต็มแล้ว is two different facts in one word. The seat count says
   * everything the name was carrying and cannot be misread.
   */
  "pf.shapeLight": { en: "4 players", th: "4 คน" },
  "pf.shapeFull": { en: "8 players", th: "8 คน" },
  // Who is in it, not how big it is. See headSay.
  "pf.headcount": { en: "{n}/{of} players", th: "{n}/{of} คน" },
  "pf.anyJobShort": { en: "any job", th: "อาชีพไหนก็ได้" },
  "pf.shapeFour": { en: "4 players · any job", th: "4 คน · อาชีพไหนก็ได้" },
  "pf.shapeEight": { en: "8 players · any job", th: "8 คน · อาชีพไหนก็ได้" },
  "pf.shapeAlliance": { en: "Alliance · 24", th: "Alliance · 24 คน" },
  "pf.openPvp": { en: "Everyone queues separately", th: "ทุกคน queue แยกกัน" },
  /*
   * One listing, entered several times.
   *
   * Frontline takes a party of four, and a Free Company that turns up with
   * twelve is not three evenings — it is one evening entered three times. So
   * the listing holds everybody and says how it will be split, rather than
   * asking for three rows on the board and three conversations under them.
   */
  /*
   * Two words for two things, and neither of them is "ห้อง".
   *
   * "Party" is the group of four the game lets through its door, which is the
   * word the Free Company uses and the word the rest of this page now uses.
   * What holds all of them has no second noun on purpose — calling it a party
   * as well would give the sentence the same word twice meaning two different
   * things, so it says where instead: everybody signs up here.
   */
  "pf.queueInFours": {
    en: "Queued {n} at a time — everybody signs up here.",
    th: "เข้าเกมเป็น Party ละ {n} คน แต่ลงชื่อรวมกันที่นี่ที่เดียว",
  },
  "pf.groupN": { en: "Party {n}", th: "Party {n}" },
  /* ── Putting up a party the same way as last time ─────────────────── */
  "pf.againTitle": { en: "Set up again", th: "ตั้งแบบเดิม" },
  // The day it was last put up, which is also the day its week restarted.
  "pf.againLast": { en: "Set up {when}", th: "ตั้งไว้ {when}" },
  // A party with no headline. What it was for stands in where there is a
  // progress point; this is for the ones with neither.
  "pf.againNoNote": { en: "No headline", th: "ไม่มีคำโปรย" },
  // Said once, at the top of a form that was filled in from an old party, so
  // a form that opens already answered does not read as one that remembered
  // something it should not have.
  "pf.againSeeded": {
    en: "Filled in from a party you ran before.",
    th: "ดึงค่ามาจาก Party ที่คุณเคยตั้ง",
  },
  /* ── The front page's notices, which can now be answered ──────────── */
  "home.readOn": { en: "Read more", th: "อ่านต่อ" },
  "home.signInToReply": {
    en: "Sign in to reply.", th: "เข้าสู่ระบบเพื่อตอบกลับ",
  },
  "home.replyN": { en: "{n} replies", th: "{n} ตอบกลับ" },
  "home.noReplies": { en: "Be the first to reply", th: "ยังไม่มีใครตอบกลับ" },
  "home.picsN": { en: "{n} pictures", th: "{n} รูป" },
  "common.previous": { en: "Previous", th: "ก่อนหน้า" },
  "common.next": { en: "Next", th: "ถัดไป" },

  "pf.reactedN": { en: "{n} reacted", th: "{n} คนกด" },
  // The short version, for the chip beside the content and the line on a row.
  "pf.inPartiesOf": {
    en: "Parties of {n}", th: "เข้าเกม Party ละ {n}",
  },
  "pf.roomForN": { en: "room for {n}", th: "ว่างอีก {n}" },
  "pf.openCommunity": { en: "Anyone can join", th: "ใครมาก็ได้" },
  "pf.openNone": { en: "No fixed party", th: "ไม่จำกัดปาร์ตี้" },
  /* The same three, said as a sentence rather than a chip: the shape row has
     room for two words and the empty seat panel has room for a line. */
  "pf.openCommunityWhy": {
    en: "No party — whoever turns up is part of it.",
    th: "ไม่มีการจัดปาร์ตี้ ใครมาก็ร่วมได้เลย",
  },
  "pf.openPvpWhy": {
    en: "No party is formed — everybody queues on their own.",
    th: "ไม่มีการจัดปาร์ตี้ ทุกคน queue เอง",
  },
  "pf.openTurnUp": {
    en: "No fixed party — turn up and join in.",
    th: "ไม่มีการจัดปาร์ตี้ มาถึงแล้วเข้าร่วมได้เลย",
  },

  /* Where we are: the rung names stay, what each one asks for does not. */
  "pf.whereWeAre": { en: "Where we are", th: "ถึงไหนแล้ว" },
  "pf.progFreshWhy": {
    en: "Nobody has seen it. Everything gets explained.",
    th: "ยังไม่มีใครเคยเล่น อธิบายกันทุกท่า",
  },
  "pf.progProgWhy": {
    en: "Working through the fight. Say what we are drilling.",
    th: "กำลังไล่ไฟต์อยู่ บอกด้วยว่าฝึกท่าไหน",
  },
  "pf.progA2cWhy": {
    en: "The whole fight is known — going for the clear.",
    th: "รู้ไฟต์หมดแล้ว ลงไปเอาผ่าน",
  },
  "pf.progFarmWhy": {
    en: "It dies. This is for the loot.",
    th: "ผ่านอยู่แล้ว ลงมาฟาร์มของ",
  },
  "pf.mechProg": {
    en: "What are we drilling? e.g. second Wroth Flames, adds into cleaves",
    th: "ฝึกท่าไหนอยู่ เช่น Wroth Flames ครั้งที่สอง, adds ต่อ cleaves",
  },
  "pf.mechA2c": {
    en: "Anything still catching people out? (optional)",
    th: "ยังมีท่าไหนที่คนพลาดบ่อยไหม (ไม่ใส่ก็ได้)",
  },
  /* ── The in-game party finder helper ──────────────────────────────── */
  // On a row, where it saves opening a party to find out. The party is fine;
  // it is the reader's evening that is spoken for.
  /* ── Who is looking, which is the other half of the board ─────────── */
  "want.heading": { en: "Looking for a party ({n})", th: "กำลังหา Party ({n})" },
  // No pronoun. A button speaks to whoever is reading it, and "ผม" picks one
  // half of the Free Company to speak to. Signing your name is also the truer
  // description of what the button does — the same word the suggestion list
  // uses when it marks somebody who has.
  "want.post": { en: "Put your name down", th: "ลงชื่อหา Party" },
  "want.postIt": { en: "Put it up", th: "โพสต์" },
  "want.none": {
    en: "nobody yet", th: "ยังไม่มีใครลงชื่อ",
  },
  "want.what": { en: "Looking for", th: "กำลังหา" },
  "want.narrow": { en: "Or one in particular", th: "หรือเจาะจงว่าอันไหน" },
  "want.asWhat": { en: "As", th: "เล่นตำแหน่ง" },
  "want.anyRole": { en: "whatever you are short of", th: "ตำแหน่งไหนที่ขาด" },
  "want.anyRoleShort": { en: "any role", th: "ตำแหน่งไหนก็ได้" },
  "want.andMore": { en: "+{n} more", th: "+ อีก {n}" },
  "want.anything": { en: "anything", th: "อะไรก็ได้" },
  "want.noteHint": {
    en: "Anything else? (optional)", th: "มีอะไรอยากบอกเพิ่มไหม (ไม่ใส่ก็ได้)",
  },
  "want.whenWhy": {
    en: "The hours come from the availability grid on your profile. An empty "
      + "grid means any time.",
    th: "เวลาเอาจากตารางเวลาว่างในโปรไฟล์ ถ้ายังไม่ได้กรอกจะถือว่าว่างทุกเวลา",
  },
  "want.twoDays": { en: "Lasts two days", th: "อยู่ได้สองวัน" },
  // One each. A want already names as many kinds and as many roles as you
  // like, so a second row is the same person saying the same thing with
  // different boxes ticked — and a list where one person holds three of the
  // ten lines is a list of who typed most.
  "want.capped": { en: "You have one up.", th: "คุณลงชื่อไว้แล้ว" },
  "want.extend": { en: "Two more days", th: "ต่ออีกสองวัน" },
  "want.withdraw": { en: "Withdraw", th: "ถอนออก" },
  "want.askedFor": { en: "asked for this", th: "ลงชื่อไว้" },
  "want.leftDays": { en: "{n}d left", th: "เหลือ {n} วัน" },
  "want.leftHours": { en: "{n}h left", th: "เหลือ {n} ชม." },

  "pf.otherKinds": { en: "Other categories", th: "ประเภทอื่น" },
  "pf.youAreBusy": { en: "you are busy", th: "คุณติดนัด" },
  "pf.helper": { en: "In-game PF helper", th: "ตัวช่วยสร้าง PF ในเกม" },
  "pf.betaTag": { en: "beta", th: "ทดลอง" },
  "pf.beta": {
    en: "Still being tested. Read it before you post, and tell us what the "
      + "board says back — the wording is copied from real listings, not "
      + "translated, so it is right about the party and not yet proven to "
      + "read well.",
    th: "ฟีเจอร์นี้อยู่ในช่วงทดลอง อ่านทวนก่อนโพสต์ทุกครั้ง — ข้อความถอดมาจาก"
      + "Party จริงของคนญี่ปุ่น ไม่ได้แปลด้วยเครื่อง ข้อมูลถูกแน่นอนแต่ยังไม่ได้"
      + "พิสูจน์ว่าอ่านแล้วลื่นไหม เจออะไรแปลกบอกได้เลย",
  },
  "pf.helperTitle": {
    en: "In-game PF helper", th: "ตัวช่วยสร้าง PF ในเกมส์",
  },
  "pf.inGameSettings": {
    en: "Pick these in the game — no typing", th: "เลือกในเกม ไม่ต้องพิมพ์",
  },
  "pf.openSlots": { en: "Open these slots", th: "เปิดช่องเหล่านี้" },
  "pf.pfComment": { en: "Comment", th: "ข้อความ" },
  "pf.copyComment": { en: "Copy", th: "คัดลอก" },
  "pf.tooLong": {
    en: "Too long — the game will cut it off.",
    th: "ยาวเกิน เกมจะตัดทิ้ง",
  },
  "pf.extras": { en: "Add to it", th: "เพิ่มเติม" },
  "pf.xTime": { en: "The hours (JST)", th: "เวลา (เวลาญี่ปุ่น)" },
  "pf.xSeats": { en: "Which seats we want", th: "ตำแหน่งที่ต้องการ" },
  "pf.xNotFluent": {
    en: "Say our Japanese is weak", th: "บอกว่าญี่ปุ่นเราไม่เก่ง",
  },
  "pf.xPlan": { en: "Strat used ({what})", th: "Strat ที่ใช้ ({what})" },
  "pf.xMacroYes": { en: "Macros and markers set", th: "มี macro + marker" },
  "pf.xMacroNo": { en: "No macros", th: "ไม่มี macro" },
  "pf.xRunsRc": {
    en: "Ready check between runs", th: "Ready check ระหว่างรอบ",
  },
  "pf.xReadyCheck": {
    en: "Ready check before the pull", th: "Ready check ก่อนเริ่ม",
  },
  "pf.xFirstTimers": { en: "First-timers welcome", th: "รับมือใหม่" },
  "pf.xNoHomework": {
    en: "No homework needed", th: "ไม่ต้องดู Boss Mechanics มาก่อน",
  },
  "pf.xGiveUp": { en: "Disband on give-up", th: "เลิกเมื่อยอมแพ้" },
  "pf.xCasual": { en: "Casuals welcome", th: "เข้ามาได้สบายๆ" },
  "pf.xWipes": { en: "Disband after N wipes", th: "เลิกเมื่อตาย N ครั้ง" },
  "pf.helperWhy": {
    en: "Built from the listing, never translated — edit it before you post.",
    th: "ประกอบจากข้อมูล Party ไม่ได้แปลอัตโนมัติ แก้ได้ก่อนเอาไปโพสต์",
  },

  // The example is the answer nine listings in ten give, so it is the whole
  // hint. A list of alternatives reads as a menu to choose from and this is a
  // box to type a name into.
  "pf.phaseWhy": {
    en: "Which part of the fight tonight is about. It leads the listing and "
      + "the in-game PF text — P3 Prog is \"we are drilling phase 3\", P3 A2C "
      + "is \"we start at 3 and take it to the end\".",
    th: "บอกว่าคืนนี้อยู่ตรงไหนของไฟต์ จะขึ้นนำหน้าทั้งบนบอร์ดและในข้อความ PF "
      + "ในเกม — P3 Prog คือ \"ซ้อมเฟส 3\" ส่วน P3 A2C คือ \"เริ่มที่เฟส 3 "
      + "แล้วตีให้จบ\"",
  },
  "pf.planHint": { en: "Strat used — game8", th: "Strat ที่ใช้ — game8" },
  "pf.readsAs": { en: "Reads as:", th: "จะขึ้นว่า:" },

  /* Loot: the handles stay, the explanations do not. */
  "pf.lootLtrWhy": {
    en: "Left to right down the party list — whoever gets theirs leaves.",
    th: "ไล่จากซ้ายไปขวาตามลิสต์ปาร์ตี้ ใครได้ของแล้วออก",
  },
  "pf.lootFfaWhy": {
    en: "Free for all. Everybody rolls on everything.",
    th: "Roll กันทุกคน ทุกชิ้น",
  },
  "pf.lootMercWhy": {
    en: "The lead pays everyone for a clear or a rare drop, and keeps the loot.",
    th: "ผู้สร้าง Party จ่ายเงินให้ทุกคนตามเงื่อนไข",
  },
  "pf.lootBookWhy": {
    en: "Here for the weekly books. Nobody is fighting over the gear.",
    th: "มาเก็บ book รายสัปดาห์ ไม่ต้องการของ",
  },
  "pf.lootOwnerWhy": {
    en: "Whoever opened the map keeps what came out of it. The rest are helping.",
    th: "ใครเปิดแมพ คนนั้นได้ของทั้งหมด ที่เหลือมาช่วย",
  },
  "pf.payEach": { en: "Paying each person", th: "จ่ายคนละ" },

  /* Where in the game. */
  "pf.mapClick": {
    en: "Click the map to place it",
    th: "กดบนแผนที่เพื่อปักหมุด",
  },
  "pf.mapFrom": { en: "map from XIVAPI", th: "แผนที่จาก XIVAPI" },
  "pf.ward": { en: "Ward", th: "Ward" },
  "pf.plot": { en: "Plot", th: "Plot" },
  "pf.where": { en: "Meeting point", th: "จุดนัดพบ" },
  "pf.whereHelp": {
    en: "Any zone in the game. Coordinates optional.",
    th: "แมพไหนในเกมก็ได้ พิกัดใส่หรือไม่ใส่ก็ได้",
  },
  "pf.whereSearch": {
    en: "Search a zone — Kozama'uka, Limsa, Crystarium…",
    th: "ค้นหาแมพ — Kozama'uka, Limsa, Crystarium…",
  },
  "pf.whereNone": {
    en: "No zone by that name. {n} places are listed — try a shorter search.",
    th: "ไม่มีแมพชื่อนี้ มีทั้งหมด {n} ที่ ลองพิมพ์สั้นลง",
  },

  /* The write-up. */
  "pf.plan": {
    en: "Party details",
    th: "รายละเอียด Party",
  },
  "pf.paragraph": { en: "+ Paragraph", th: "+ ข้อความ" },
  "pf.dropAnywhere": {
    en: "or drop pictures anywhere in here",
    th: "หรือลากรูปมาวางตรงไหนก็ได้ในกรอบนี้",
  },
  "pf.dropShots": { en: "Drop screenshots here", th: "ลากรูปมาวางตรงนี้" },
  "pf.dropShotsHint": {
    en: "They go in at the end; move them where you want them",
    th: "รูปจะไปต่อท้าย แล้วค่อยเลื่อนไปตรงที่ต้องการ",
  },
  "pf.planText": {
    en: "Details — the plan, what to bring, anything worth saying",
    th: "เขียนรายละเอียด เช่น แผนการเล่น หรือสิ่งที่ต้องเตรียม",
  },
  "pf.caption": { en: "Caption (optional)", th: "คำบรรยาย (ไม่ใส่ก็ได้)" },
  "pf.moveUp": { en: "Move up", th: "เลื่อนขึ้น" },
  "pf.moveDown": { en: "Move down", th: "เลื่อนลง" },
  "pf.uploading": { en: "uploading {n}…", th: "กำลังอัปโหลด {n} รูป…" },
  "pf.tooBig": { en: "That picture is too large.", th: "รูปใหญ่เกินไป" },
  "pf.notPicture": { en: "That is not a picture.", th: "ไฟล์นี้ไม่ใช่รูป" },

  /* A party's own cover picture (v332). */
  "pf.cover": { en: "Cover picture", th: "รูปปก" },
  "pf.coverOptional": {
    en: "Optional. Leave it and the content's own banner is used.",
    th: "ไม่ใส่ก็ได้ จะใช้ภาพของคอนเทนต์ตามปกติ",
  },
  "pf.coverDefault": { en: "Default", th: "ภาพเริ่มต้น" },
  "pf.coverOwn": { en: "Chosen", th: "รูปที่เลือก" },
  "pf.coverUpload": { en: "Upload", th: "อัปโหลดรูป" },
  "pf.coverChange": { en: "Upload another", th: "อัปโหลดรูปใหม่" },
  "pf.coverReset": { en: "Use the default", th: "ใช้ภาพเริ่มต้น" },
  "pf.coverPickUsed": { en: "Used before ({n})", th: "รูปที่เคยใช้ ({n})" },
  "pf.coverGuide": {
    en: "Best at 1692×540 px · ratio 47:15 (about 3.1:1, the game's duty banner) · at least 1128×360 · JPG, PNG or WebP up to 20 MB · you crop it after choosing",
    th: "ขนาดแนะนำ 1692×540 px · สัดส่วน 47:15 (≈ 3.1:1 เท่าแบนเนอร์ดันเจี้ยนในเกม) · ขั้นต่ำ 1128×360 · JPG / PNG / WebP ไม่เกิน 20 MB · เลือกไฟล์แล้วครอปได้",
  },
  "pf.coverCrop": { en: "Crop the cover", th: "ครอปรูปปก" },
  "pf.coverCropHint": {
    en: "Drag to move · scroll, pinch or the slider to zoom",
    th: "ลากเพื่อเลื่อน · ซูมด้วยลูกกลิ้ง ถ่างนิ้ว หรือแถบเลื่อน",
  },
  "pf.coverKeepIn": {
    en: "Keep what matters inside the dashed lines: a phone shows only that part, and the bottom strip sits under the time and status.",
    th: "ให้ส่วนสำคัญอยู่ในเส้นประ เพราะมือถือจะเห็นแค่ช่วงนั้น และแถบล่างจะมีเวลากับสถานะทับ",
  },
  "pf.coverPhone": { en: "phone", th: "มือถือ" },
  "pf.coverZoom": { en: "Zoom", th: "ซูม" },
  "pf.coverCentre": { en: "Reset", th: "รีเซ็ต" },
  "pf.coverSmall": {
    en: "This crop is {w}×{h} px, smaller than 1128×360, so it may look soft.",
    th: "ส่วนที่ครอปได้ {w}×{h} px เล็กกว่า 1128×360 ภาพอาจไม่คม",
  },
  "pf.coverUse": { en: "Use this picture", th: "ใช้รูปนี้" },
  "pf.coverSaving": { en: "Uploading…", th: "กำลังอัปโหลด…" },
  "pf.coverUsed": { en: "used {n}×", th: "ใช้ {n} ครั้ง" },
  "pf.coverPopular": { en: "Most used", th: "นิยมสุด" },
  "pf.coverKin": { en: "Same duty", th: "ดันเจี้ยนเดียวกัน" },
  "pf.coverUsedTitle": { en: "Covers used before", th: "รูปปกที่เคยใช้" },
  "pf.coverUsedHint": {
    en: "Pictures other leads put up for {name}, the most used first.",
    th: "รูปที่หัวปาร์ตี้คนอื่นเคยใช้กับ {name} เรียงจากที่ใช้บ่อยที่สุด",
  },
  "pf.coverBadFile": { en: "That picture could not be opened.", th: "เปิดรูปนี้ไม่ได้" },
  "pf.coverEdit": { en: "Change cover", th: "เปลี่ยนรูปปก" },
  "pf.coverEditNote": {
    en: "Saved as soon as you choose. The Discord board shows it within seconds, five minutes at the most.",
    th: "บันทึกทันทีที่เลือก บอร์ดใน Discord จะเปลี่ยนตามภายในไม่กี่วินาที (ช้าสุดราว 5 นาที)",
  },

  /* Seats. */
  "pf.pickOwnSeat": { en: "Pick your own seat first", th: "เลือกตำแหน่งของตัวเองก่อน" },
  "pf.seatsHint": {
    en: "Seats — click one to fill it, invite somebody, or set their flex",
    th: "ตำแหน่ง — คลิกเพื่อใส่คน ชวนคน หรือตั้ง flex",
  },
  /* An alliance is three parties, and every list of its seats says which. */
  "pf.partyWing": { en: "Party {wing}", th: "ปาร์ตี้ {wing}" },
  "pf.onePerJob": { en: "One player per job", th: "หนึ่งคน/อาชีพ" },
  "pf.onePerJobWhy": {
    en: "— no two people on the same job",
    th: "— ห้ามซ้ำอาชีพกัน",
  },
  "pf.onePerJobOn": { en: "one player per job is on", th: "เปิดหนึ่งคนหนึ่งอาชีพอยู่" },
  "pf.noDouble": {
    en: "Nobody in this party doubles up on a job",
    th: "ปาร์ตี้นี้ไม่มีใครเล่นอาชีพซ้ำกัน",
  },
  "pf.open": { en: "Open", th: "ว่าง" },
  "pf.openToAll": { en: "Open to all", th: "ใครมาก็ได้" },
  /* Plain words and no badge. A mark saying "full" would be the board drawing
     attention to the rows with nothing left in them. */
  "pf.full": { en: "Full", th: "เต็มแล้ว" },
  /* "ขาด 4 Tank", not "4 Tank". The number and the role alone read as a count
     of who is in the party rather than of who is missing from it — which are
     opposite facts wearing the same two words. */
  "pf.needRole": { en: "needs {n} {role}", th: "ขาด {n} {role}" },
  "pf.wantMore": { en: "needs {n} more · any role", th: "ขาดอีก {n} · ตำแหน่งไหนก็ได้" },
  // Without "any role", which is a promise the party cannot keep: six open
  // seats and two members who can move is not room for two tanks when only one
  // tank seat is open. The seat grid beside it says which chairs are going.
  "pf.needMore": { en: "needs {n} more", th: "ขาดอีก {n} คน" },
  "pf.flexingN": { en: "{n} flexing", th: "flex {n}" },
  "pf.flexingWhy": {
    en: "{n} in the party have not settled on a seat yet",
    th: "มี {n} คนในปาร์ตี้ที่ยังไม่ลงตำแหน่งแน่นอน",
  },
  "pf.awaitingReply": { en: "awaiting reply", th: "รอตอบรับ" },
  "pf.askedShort": { en: "being invited", th: "กำลังจะชวนเข้า Party" },
  "pf.outsideFc": { en: "outside the FC", th: "คนนอก FC" },
  "pf.notOnSite": { en: "Not on this site", th: "ไม่ได้อยู่ในเว็บนี้" },
  // Past the seats: in the party on Flex, with no chair left for them (v352).
  "pf.spare": { en: "reserve", th: "สำรอง" },
  "pf.spareN": { en: "{n} in reserve", th: "สำรอง {n}" },
  "pf.spareWhy": {
    en: "In the party on Flex, with more people in it than seats",
    th: "อยู่ในปาร์ตี้แบบ Flex เพราะคนเกินจำนวนที่นั่ง",
  },
  "pf.stillSettling": {
    en: "Seats still being settled between people already in",
    th: "ตำแหน่งยังสลับกันได้ในหมู่คนที่อยู่แล้ว",
  },
  "pf.jobsFor": { en: "Jobs for {seat}", th: "อาชีพสำหรับ {seat}" },
  "party.jobAny": { en: "Any job", th: "อะไรก็ได้" },
  "party.jobAnyWhy": {
    en: "Whatever the party is short of",
    th: "แล้วแต่ปาร์ตี้ขาดอะไร",
  },
  "pf.anyJob": { en: "any job", th: "อาชีพไหนก็ได้" },
  "pf.alreadyOn": {
    en: "Somebody in the party is already on this",
    th: "มีคนในปาร์ตี้เล่นอาชีพนี้อยู่แล้ว",
  },
  "pf.openToAny": { en: "Open to any {role}", th: "เปิดให้ {role} ทุกอาชีพ" },
  "pf.openToN": { en: "Open to {n}:", th: "เปิดให้ {n} อาชีพ:" },
  "pf.seatShut": {
    en: "Nothing can take this seat — loosen it, or nobody can join.",
    th: "ไม่มีอาชีพไหนลงตำแหน่งนี้ได้ ลดเงื่อนไขลง ไม่งั้นไม่มีใครเข้าได้",
  },
  "pf.jobsN": { en: "{n} jobs", th: "{n} อาชีพ" },

  /* Adding people. */
  "pf.canAlsoPlay": { en: "Can also play", th: "เล่นได้อีก" },
  "pf.anything": { en: "Anything", th: "ทุกตำแหน่ง" },
  "pf.whatCanPlay": { en: "What can {name} play?", th: "{name} เล่นอะไรได้บ้าง" },
  "pf.pickOneThing": {
    en: "Pick at least one thing they can play, or put them in a seat instead.",
    th: "เลือกอย่างน้อยหนึ่งอย่างที่เขาเล่นได้ หรือใส่ลงตำแหน่งไปเลย",
  },
  "pf.addNamed": { en: "Add “{name}”", th: "เพิ่ม “{name}”" },
  "pf.outsiderHint": {
    en: "Somebody from outside the FC, or not on this site",
    th: "คนนอก FC หรือคนที่ไม่ได้อยู่ในเว็บนี้",
  },
  "pf.searchRoster": { en: "Search the roster…", th: "ค้นหาสมาชิก…" },

  /* ── Who to ask for a seat ─────────────────────────────────────────
     Every fact behind these is already on the site — the jobs and the
     clears from FF Logs, the hours from the grid people fill in
     themselves. The line under each name says which of them put that
     name there, because a list that has quietly reordered itself is a
     list nobody trusts. */
  "pf.suggested": { en: "Suggested · {want}", th: "แนะนำ · {want}" },
  "pf.freeThen": { en: "Only people free then", th: "เฉพาะคนที่ว่างช่วงนั้น" },
  "pf.nobodyFree": {
    en: "Nobody who fits this seat has said they play then.",
    th: "ไม่มีใครที่เล่นตำแหน่งนี้ได้ระบุว่าว่างช่วงนั้น",
  },
  "pf.hasCleared": { en: "cleared it", th: "ผ่านแล้ว" },
  "pf.clearedOn": { en: "cleared it on {job}", th: "ผ่านแล้วด้วย {job}" },
  "pf.clearedElsewhere": {
    en: "knows it, on another role",
    th: "เคยผ่านแล้ว แต่เล่นคนละ role",
  },
  "pf.isLearning": { en: "learning it", th: "กำลังฝึกอยู่" },
  "pf.nPulls": { en: "{n} pulls", th: "{n} pull" },
  "pf.freeAtTime": { en: "usually free then", th: "ปกติว่างช่วงนี้" },
  "pf.offConvention": { en: "off the usual spot", th: "ไม่ใช่ตำแหน่งที่ปกติเล่น" },
  "pf.moreSuggestions": { en: "{n} more", th: "อีก {n} คน" },
  "pf.addFlexer": { en: "Add somebody to the party…", th: "เพิ่มคนใน Party" },
  "pf.flexibleNoSeat": { en: "Flexible — no seat yet", th: "Flex — ยังไม่มีตำแหน่ง" },
  "pf.flexHint": {
    en: "They show on every seat they could take, and drop into whichever one is left.",
    th: "จะขึ้นบนทุกตำแหน่งที่เขาเล่นได้ แล้วลงตำแหน่งที่เหลือ",
  },
  "pf.iWillFlex": { en: "I will flex", th: "คุณ flex เอง" },
  "pf.iAmComing": { en: "I am coming", th: "คุณไปด้วย" },
  "pf.whoIsComing": { en: "Who is coming", th: "ใครไปบ้าง" },
  "pf.openNoParty": {
    en: "Nobody is in a party — everybody queues on their own.",
    th: "ไม่มีการจัดปาร์ตี้",
  },
  "pf.tooFar": {
    en: "Parties can be put up at most {n} days ahead.",
    th: "ตั้ง Party ล่วงหน้าได้ไม่เกิน {n} วัน",
  },
  "pf.past": {
    en: "That is already past — pick a later time.",
    th: "เวลานี้ผ่านไปแล้ว เลือกเวลาข้างหน้า",
  },
  // Not a complaint. The party started, the lead is editing something else,
  // and the form is only saying it knows.
  "pf.addPeople": { en: "Who is in it", th: "ใครอยู่ในปาร์ตี้" },
  // Drawn but not editable. Whether somebody agreed to come is their answer,
  // and the lead changing it here would be answering on their behalf.
  "pf.alreadyIn": { en: "already in", th: "อยู่แล้ว" },
  // Over when the lead says so. "จบปาร์ตี้" rather than "ยกเลิก": the party is
  // not being taken back, it is being called finished, which is the same word
  // whether it ran long, ran short, or never happened at all.
  // Said by the clock, to the room. See the notice in PartyComments.
  // Named by its time rather than its title: the title is the fight, and two
  // parties on the same fight are told apart by when they start.
  "party.clash": {
    en: "You are already in a party at that time ({when}).",
    th: "คุณมีนัดเล่นปาร์ตี้อื่นในเวลานั้นอยู่แล้ว ({when})",
  },
  "party.timeToInvite": {
    en: "It is time — invite everybody into the party.",
    th: "ถึงเวลาแล้ว ชวนทุกคนเข้าปาร์ตี้ในเกมได้เลย",
  },
  "party.invitesOut": {
    en: "{n} invited, not answered yet",
    th: "ชวนไปแล้ว {n} คน ยังไม่ตอบ",
  },
  "party.withdrawInvite": { en: "withdraw", th: "ถอนคำเชิญ" },
  "party.inviteSomebody": { en: "Invite somebody", th: "ชวนคน" },
  "party.inviteThem": { en: "Invite", th: "ชวน" },
  // Not a failure of theirs, and said as a fact rather than a refusal: the
  // party filled while they were thinking about it.
  "party.tooLateFull": {
    en: "This party filled up before you accepted.",
    th: "ปาร์ตี้เต็มก่อนที่คุณจะกดตอบรับพอดีครับ",
  },
  "party.jobOptional": { en: "Job (optional)", th: "อาชีพ (ไม่บังคับ)" },
  "party.confirmSeat": { en: "Confirm", th: "ยืนยัน" },
  // Pressing the seat you are already in.
  "party.changeJobAt": {
    en: "Change the job you'll play in {seat}?",
    th: "เปลี่ยนอาชีพที่จะเล่นในตำแหน่ง {seat} ไหม?",
  },
  "party.jobPick": { en: "Job", th: "อาชีพ" },
  "party.saveJob": { en: "Save", th: "บันทึก" },
  // "Flex", the word the FC already uses, and the same word the chip under a
  // seated member's name uses — because it is the same thing. Not "bench" and
  // not "no seat yet": a substitute might not play, and "not picked yet" is a
  // blank where these people gave an answer. Somebody who ticked all four DPS
  // seats chose four seats, and somebody who ticked none chose the widest
  // offer there is. Both decided; neither is waiting to.
  "party.bench": { en: "Flex", th: "Flex" },
  "party.benchEmpty": { en: "nobody yet", th: "ยังไม่มีใคร" },
  "party.sitHere": { en: "Take {seat}?", th: "นั่งตำแหน่ง {seat} ไหม?" },
  "party.moveHere": { en: "Move to {seat}?", th: "ย้ายไปนั่ง {seat} ไหม?" },
  "party.theyWouldMove": {
    en: " {who} offered to move, and would give it up.",
    th: " {who} เสนอไว้ว่าย้ายตำแหน่งได้ และจะสละที่นั่งนี้ให้",
  },
  /* ── The lead moving somebody (v95) ────────────────────────────────
     Told, not asked: the seats are the lead's to arrange, so the person
     moved gets a notification with nothing on it to answer — and the card
     says so before the press, not after it. */
  "party.moveWho": { en: "Move {who} to…", th: "ย้าย {who} ไปตำแหน่งไหน?" },
  "party.moveSwap": {
    en: "Swaps with {who}, who goes to {seat}.",
    th: "สลับที่กับ {who} — {who} จะย้ายไป {seat}",
  },
  "party.moveSwapFlex": {
    en: "{who} goes to Flex in their place.",
    th: "{who} จะย้ายไปเป็น Flex แทน",
  },
  "party.moveToFlex": {
    en: "Out of the seat, still in the party.",
    th: "ออกจากที่นั่ง แต่ยังอยู่ในปาร์ตี้",
  },
  // Said before the press. The job is cleared rather than carried into a seat
  // it cannot play, and its owner picks another from their own seat.
  "party.moveNewJob": {
    en: "{who} is on {job}, which cannot play {seat} — they will pick another job.",
    th: "{who} เล่น {job} อยู่ ซึ่งลง {seat} ไม่ได้ — เขาจะเลือกอาชีพใหม่เอง",
  },
  "party.moveTold": {
    en: "Whoever is moved gets a notification — nothing to confirm.",
    th: "คนที่ถูกย้ายจะได้รับแจ้งเตือน โดยไม่ต้องกดยืนยัน",
  },
  "party.moveGo": { en: "Move", th: "ย้าย" },
  // Taking somebody out, beside their name in the question that moves them.
  "party.kick": { en: "Remove", th: "เอาออก" },
  "party.kickAsk": {
    en: "Remove {who} from the party?",
    th: "เอา {who} ออกจากปาร์ตี้ไหม?",
  },
  "party.kickTold": {
    en: "They get a notification, and can ask to join again.",
    th: "เขาจะได้รับแจ้งเตือน และขอเข้าใหม่ได้",
  },
  "party.kickLast": {
    en: "Nobody else is in it, so the party will close.",
    th: "ในปาร์ตี้ไม่มีคนอื่นแล้ว ถ้าเอาออก ปาร์ตี้จะปิดทันที",
  },
  "party.kickGo": { en: "Remove them", th: "เอาออกเลย" },
  "party.kickGone": {
    en: "{who} could not be removed, or had already left. The party below is up to date.",
    th: "เอา {who} ออกไม่ได้ หรือเขาออกไปก่อนแล้ว รายชื่อด้านล่างเป็นข้อมูลล่าสุด",
  },
  "party.leadHint": {
    en: "Press a member to move them or remove them.",
    th: "กดที่สมาชิกเพื่อย้ายที่หรือเอาออก",
  },
  "party.leadHintOpen": {
    en: "Press a member to remove them.",
    th: "กดที่สมาชิกเพื่อเอาออก",
  },
  // In the question a pressed seat asks, where the seat itself is a button and
  // so cannot also be the link to whoever is in it.
  "party.seeProfile": { en: "See their profile →", th: "ดูโปรไฟล์ →" },
  // The board was a minute behind: somebody sat down in that seat, or the
  // person being swapped with had already moved. Nothing happened, and the
  // grid underneath has just been redrawn as it is now.
  "party.moveChanged": {
    en: "That seat changed before the move, so nobody was moved — this is where everybody is now.",
    th: "ตำแหน่งนี้เพิ่งเปลี่ยนไปก่อนกดย้าย เลยยังไม่ได้ย้ายใคร — นี่คือตำแหน่งล่าสุดของทุกคน",
  },
  // A page that arrived before v95 did.
  "party.moveNotYet": {
    en: "Moving people is not switched on yet.",
    th: "ยังย้ายตำแหน่งไม่ได้ในตอนนี้",
  },
  /*
   * Joining, asked by the seat rather than by a row of chips under the grid.
   *
   * The grid already draws which seats are free; a second list of them with a
   * button on the end was the same question twice, and it made joining the one
   * thing on the party page that did not work by pressing the thing you meant.
   */
  "party.askForSeat": {
    en: "Ask to join on {seat}?", th: "ขอเข้าร่วมที่ตำแหน่ง {seat} ไหม?",
  },
  "party.takeOwnSeatAt": {
    en: "Take {seat} in your own party?",
    th: "ลงตำแหน่ง {seat} ในปาร์ตี้ตัวเองไหม?",
  },
  // The party has everybody it needs, so this is asking to be a reserve.
  "party.joinSpare": {
    en: "The party is full. Ask to join as a Flex reserve?",
    th: "คนครบแล้ว ขอเข้าเป็น Flex สำรองไหม?",
  },
  "party.fullLead": {
    en: "The party is full. Letting in one more makes a Flex reserve.",
    th: "คนครบแล้ว ถ้ารับเพิ่มจะมีคนเป็น Flex สำรอง",
  },
  "party.fullYou": {
    en: "The party is full. You can still accept and join on Flex.",
    th: "คนครบแล้ว แต่ยังตอบตกลงแล้วเข้ามาเป็น Flex ได้",
  },
  "party.joinFlex": {
    en: "Ask to join, playing wherever you are needed?",
    th: "ขอเข้าร่วมแบบเล่นตำแหน่งไหนก็ได้ไหม?",
  },
  "party.ownFlex": {
    en: "Join your own party without fixing a seat yet?",
    th: "เข้าปาร์ตี้ตัวเองโดยยังไม่ล็อกตำแหน่งไหม?",
  },
  "party.acceptInto": {
    en: "Accept the invitation and take {seat}?",
    th: "ตอบรับคำเชิญแล้วนั่ง {seat} เลยไหม?",
  },
  "party.standUp": { en: "Go flex", th: "มาเป็น Flex" },
  "party.toBench": {
    en: "Give up your seat and go flex?",
    th: "สละที่นั่ง แล้วมาเป็น Flex ไหม?",
  },
  "party.editFlex": {
    en: "Which seats can you play?", th: "เล่นตำแหน่งไหนได้บ้าง?",
  },
  // Nothing picked is the widest offer and the shortest thing to do, so the
  // common answer stays one press — but it is an answer, not a blank.
  "party.benchAny": {
    en: "Nothing picked — wherever you are needed.",
    th: "ไม่เลือก = เล่นตำแหน่งไหนก็ได้ ตามที่ปาร์ตี้ขาด",
  },
  "party.benchThese": {
    en: "You will play one of these.", th: "จะได้เล่นหนึ่งในนี้",
  },
  "party.invitedPick": {
    en: "Accept first — you choose your own position afterwards.",
    th: "กดตอบรับก่อน แล้วเลือกตำแหน่งเองได้",
  },
  // Said once under the list rather than against every name, because it is
  // the rule the list runs on and not a fact about any one person in it.
  "party.invitesWhy": {
    en: "They are not in the party until they accept, and they choose their own position.",
    th: "ยังไม่นับเป็นสมาชิกจนกว่าจะกดตอบรับ และเลือกตำแหน่งเองได้",
  },
  "party.overNow": {
    en: "This party has ended.",
    th: "ปาร์ตี้นี้จบแล้ว",
  },
  "pf.endParty": { en: "End party", th: "จบปาร์ตี้" },
  /* ── Closing a party, and how it went (v73) ─────────────────────────── */
  "pf.closeParty": { en: "Close party", th: "ปิดห้อง" },
  /* ── Statics (v76) ──────────────────────────────────────────────────── */
  "pf.staticLabel": { en: "Static", th: "Static" },
  "pf.staticWhy": {
    en: "The same group every session until the fight is cleared. Listed in the Static finder, with no limit on how far ahead it starts.",
    th: "เล่นกับกลุ่มเดิมทุกครั้งจนกว่าจะผ่าน จะไปอยู่ใน Static finder และตั้งวันเริ่มล่วงหน้าได้ไม่จำกัด",
  },
  "pf.staticAsk": {
    en: "This will be put up as a static, not a party: it goes in the Static finder at the foot of the board, and stays open until it is closed. Put it up?",
    th: "นี่จะเป็นการสร้าง Static ไม่ใช่ Party ทั่วไป จะไปอยู่ใน Static finder ด้านล่างสุดของหน้า และจะเปิดอยู่จนกว่าจะปิดห้อง ยืนยันสร้างไหม?",
  },
  "pf.staticPutUp": { en: "Put up static", th: "สร้าง Static" },
  "pf.staticTag": { en: "Static", th: "Static" },
  // On a locked seat, for somebody who has already cleared the fight.
  "pf.helperTag": { en: "Helper", th: "Helper" },
  "pf.staticHeading": { en: "Static finder", th: "Static finder" },
  "pf.staticNone": { en: "No statics are looking right now.", th: "ยังไม่มี Static ที่กำลังหาคน" },

  // ── Watching a party live on Twitch (v356) ─────────────────────────
  "live.views": { en: "Views in this party", th: "มุมมองในห้องนี้" },
  "live.onOf": { en: "{n} of {total} live", th: "ไลฟ์อยู่ {n} จาก {total} คน" },
  "live.onCount": { en: "{n} live", th: "ไลฟ์อยู่ {n} มุมมอง" },
  "live.viewers": { en: "{n} watching", th: "{n} คนดู" },
  "live.watching": { en: "Watching", th: "กำลังดู" },
  "live.tapToSwitch": { en: "Tap to switch", th: "แตะเพื่อสลับ" },
  "live.mute": { en: "Mute", th: "ปิดเสียง" },
  "live.unmute": { en: "Unmute", th: "เปิดเสียง" },
  "live.openTwitch": { en: "Twitch ↗", th: "Twitch ↗" },
  "live.tapForTwitch": { en: "Tap to watch on Twitch ↗", th: "แตะเพื่อดูใน Twitch ↗" },
  "live.wall": { en: "Several screens", th: "ดูหลายจอ" },
  "live.wallHead": { en: "Several screens · {n} of {total}", th: "ดูหลายจอ · {n} จาก {total}" },
  "live.wallHint": { en: "Up to 4 at once, sound from one", th: "เลือกได้สูงสุด 4 จอ เสียงเปิดทีละจอ" },
  "live.oneScreen": { en: "Back to one screen + chat", th: "กลับเป็นจอเดียว + แชท" },
  "live.all": { en: "All", th: "ทั้งหมด" },
  "live.role.tank": { en: "Tank {n}", th: "แท็งก์ {n}" },
  "live.role.healer": { en: "Healer {n}", th: "ฮีล {n}" },
  "live.role.dps": { en: "DPS {n}", th: "DPS {n}" },
  "live.flex": { en: "Flex", th: "Flex" },
  "live.badge": { en: "LIVE", th: "LIVE" },
  "live.ask.link": {
    en: "Streaming this party for others to watch? Link Twitch once and it works for every party.",
    th: "จะไลฟ์ห้องนี้ให้คนอื่นดูไหม? เชื่อม Twitch ครั้งเดียว ใช้ได้กับทุกปาร์ตี้",
  },
  "live.link": { en: "Link Twitch", th: "เชื่อม Twitch" },
  "live.ask.notMe": { en: "I don't stream", th: "ไม่ได้ไลฟ์" },
  "live.ask.thisOne": { en: "Is it this party?", th: "ไลฟ์ห้องนี้ใช่ไหม?" },
  "live.ask.which": { en: "Which party is it?", th: "ไลฟ์ห้องไหน?" },
  "live.ask.goLive": { en: "Show LIVE", th: "ขึ้น LIVE" },
  "live.ask.none": { en: "None of these", th: "ไม่ใช่ห้องไหนเลย" },
  "live.ask.done": { en: "You're LIVE in {name}", th: "ขึ้น LIVE ในห้อง {name} แล้ว" },
  "live.filter": { en: "Live now", th: "กำลังไลฟ์" },
  "live.heading": { en: "Live now · {n}", th: "กำลังไลฟ์ · {n} ห้อง" },
  "live.staticsAbove": { en: "The open statics are live right now: they're at the top.", th: "Static ที่เปิดอยู่กำลังไลฟ์ อยู่ด้านบนสุด" },
  "live.planLabel": { en: "This party will be streamed", th: "ตี้นี้จะมีไลฟ์ให้ดู" },
  "live.planWhy": { en: "The board marks it, so people know there'll be a stream to watch here once it starts.", th: "บอร์ดจะขึ้นป้าย \"มีไลฟ์\" ให้คนอื่นรู้ว่าถึงเวลาเล่นจะมีไลฟ์ให้ดูที่ห้องนี้" },
  "live.planned": { en: "Streamed", th: "มีไลฟ์" },
  "live.plannedTip": { en: "This party will be streamed once it starts", th: "ตี้นี้จะมีไลฟ์ให้ดูเมื่อถึงเวลาเล่น" },
  "live.plannedRoom": { en: "This party will be streamed: come back to this page once it starts to watch.", th: "ตี้นี้จะมีไลฟ์ให้ดู ถึงเวลาเล่นแล้วเปิดหน้านี้ดูได้เลย" },
  "live.someone": { en: "A member", th: "สมาชิก" },
  "live.chatOn": { en: "{name} went live here", th: "{name} เริ่มไลฟ์ห้องนี้" },
  "live.chatOff": { en: "{name} ended the stream · ran {len}", th: "{name} จบไลฟ์แล้ว · ไลฟ์ไป {len}" },
  "live.chatOffBare": { en: "{name} ended the stream", th: "{name} จบไลฟ์แล้ว" },
  "live.chatWatch": { en: "Watch", th: "ดูเลย" },
  "live.lenHM": { en: "{h} h {m} min", th: "{h} ชม. {m} นาที" },
  "live.lenM": { en: "{m} min", th: "{m} นาที" },
  "static.next": { en: "Next session", th: "รอบถัดไป" },
  "static.now": { en: "Playing now", th: "กำลังเล่นรอบนี้" },
  "static.last": { en: "Last session", th: "รอบล่าสุด" },
  "static.in": { en: "in {left}", th: "อีก {left}" },
  "static.notSet": { en: "the next one is not set yet", th: "ยังไม่ได้ตั้งรอบถัดไป" },
  "static.set": { en: "Set next session", th: "ตั้งรอบถัดไป" },
  "static.today": { en: "Today · {day}", th: "วันนี้ · {day}" },
  "static.tomorrow": { en: "Tomorrow · {day}", th: "พรุ่งนี้ · {day}" },
  "static.day": { en: "Day", th: "วัน" },
  "static.otherDay": { en: "Another day", th: "วันอื่น" },
  "static.time": { en: "Time", th: "เวลา" },
  "static.thaiTime": { en: "Thai time", th: "เวลาไทย" },
  "static.announceLabel": { en: "Tell everyone in the room", th: "แจ้งทุกคนในห้อง" },
  "static.announce": { en: "Posts “{text}” in the chat", th: "ส่ง “{text}” ในแชทห้อง" },
  "static.announceText": { en: "@everyone next session {when}", th: "@ทุกคน รอบถัดไป {when}" },
  "static.errPast": { en: "Pick a time that has not passed yet", th: "เลือกเวลาที่ยังไม่ผ่านไปนะ" },
  "static.announceFail": { en: "Saved, but the message to the room did not go: say it in the chat yourself.", th: "บันทึกรอบแล้ว แต่ส่งข้อความในแชทไม่สำเร็จ ลองพิมพ์บอกในแชทเองนะ" },
  "static.movedMeanwhile": { en: "Someone else set the next session a moment ago: theirs stands, and nothing was sent.", th: "มีคนเพิ่งตั้งรอบถัดไปไปก่อนแล้ว เวลานั้นยังอยู่ และยังไม่ได้ส่งข้อความ" },
  "static.cancel": { en: "Cancel", th: "ยกเลิก" },
  "static.save": { en: "Save · {when}", th: "บันทึก · {when}" },
  "live.guideHeading": { en: "Live in this fight · {n}", th: "กำลังไลฟ์ไฟต์นี้ · {n}" },
  "live.guideWatch": { en: "Watch in the party", th: "ดูในห้องปาร์ตี้" },
  "live.prev": { en: "Earlier streams", th: "ไลฟ์ก่อนหน้า" },
  "live.next": { en: "More streams", th: "ไลฟ์ถัดไป" },
  "live.shelf": { en: "{n} streaming this fight", th: "มีคนไลฟ์ไฟต์นี้ {n} คน" },
  "live.ask.onAir": { en: "You're live in FFXIV on Twitch", th: "คุณกำลังไลฟ์ FFXIV บน Twitch อยู่" },
  "live.ask.this": { en: "twitch.tv/{login} · Is it this party?", th: "twitch.tv/{login} · ไลฟ์ห้องนี้ใช่ไหม?" },
  "live.ask.no": { en: "No", th: "ไม่ใช่" },
  "live.ask.yes": { en: "Yes, show it LIVE", th: "ใช่ ขึ้น LIVE" },
  "live.ask.fold": { en: "Fold away", th: "ย่อเก็บ" },
  "live.ask.foldedPhone": { en: "Folded into the red dot on Party: tap it to pick the room.", th: "เก็บไว้ที่จุดแดงบนแท็บปาร์ตี้แล้ว แตะเพื่อเลือกห้องได้เลย" },
  "live.ask.tabDot": { en: "You are live: pick the party", th: "คุณกำลังไลฟ์ · เลือกห้อง" },
  "live.mine": { en: "You're streaming this party · {n} watching", th: "คุณไลฟ์ห้องนี้อยู่ · {n} คนดู" },
  "live.stop": { en: "Stop showing it here", th: "หยุดแสดงในห้องนี้" },
  "live.err.offline": { en: "Twitch says you're not live right now.", th: "Twitch บอกว่าตอนนี้คุณยังไม่ได้ไลฟ์" },
  "live.err.game": { en: "Your stream isn't in FFXIV right now.", th: "ไลฟ์ของคุณตอนนี้ไม่ได้อยู่ในหมวด FFXIV" },
  "live.err.seat": { en: "Only someone with a seat in this party can say that.", th: "ต้องมีที่นั่งในห้องนี้ก่อนนะ" },
  "live.err.other": { en: "That didn't go through. Try again in a moment.", th: "ทำไม่สำเร็จ ลองใหม่อีกครั้งนะ" },
  "live.back.linked": { en: "Twitch is linked.", th: "เชื่อม Twitch แล้ว" },
  "live.back.taken": { en: "That Twitch channel is already linked to another account here.", th: "ช่อง Twitch นี้ถูกเชื่อมกับบัญชีอื่นในเว็บนี้แล้ว" },
  "live.back.unverified": { en: "Prove your character first, then link Twitch.", th: "ยืนยันตัวละครก่อน แล้วค่อยเชื่อม Twitch นะ" },
  "live.back.cancelled": { en: "Twitch link cancelled.", th: "ยกเลิกการเชื่อม Twitch แล้ว" },
  "live.back.failed": { en: "Couldn't link Twitch. Try again.", th: "เชื่อม Twitch ไม่สำเร็จ ลองใหม่อีกครั้งนะ" },
  "live.profile.title": { en: "Twitch live", th: "ไลฟ์ Twitch" },
  "live.profile.hint": {
    en: "Link your Twitch channel once. When you stream FFXIV during a party, others can watch you from the party's page.",
    th: "เชื่อมช่อง Twitch ครั้งเดียว เวลาไลฟ์ FFXIV ระหว่างลงปาร์ตี้ คนอื่นจะกดดูไลฟ์คุณจากหน้าห้องได้เลย",
  },
  "live.profile.hintLinked": {
    en: "When you stream FFXIV during a party, that party asks whether it's the one. One tap and it shows LIVE for others.",
    th: "เมื่อคุณไลฟ์ FFXIV ระหว่างลงปาร์ตี้ ห้องนั้นจะถามว่าไลฟ์ห้องนี้ใช่ไหม แตะครั้งเดียวก็ขึ้น LIVE ให้คนอื่นดูได้",
  },
  "live.profile.unlink": { en: "Unlink", th: "ถอดการเชื่อม" },
  "live.profile.privacy": {
    en: "Only your channel's name is kept. No password, and Twitch can't be used to sign in here.",
    th: "เว็บเก็บแค่ชื่อช่อง Twitch ของคุณ ไม่เก็บรหัสผ่าน และใช้ Twitch เข้าสู่ระบบเว็บไม่ได้",
  },
  "live.profile.needChar": { en: "Prove your character first to link Twitch.", th: "ยืนยันตัวละครก่อนจึงจะเชื่อม Twitch ได้" },
  "pf.closeTitle": { en: "Close this party", th: "ปิดห้องนี้" },
  "pf.closeSuccess": { en: "It went well", th: "สำเร็จ" },
  "pf.closeSuccessWhy": {
    en: "The party gets a Success tag. Add group photos if anybody took some.",
    th: "ห้องจะได้ Tag Success ใส่รูปถ่ายรวมด้วยก็ได้ถ้ามี (ใส่ได้หลายรูป)",
  },
  "pf.groupPhoto": { en: "Group photo (optional)", th: "รูปถ่ายรวม (ไม่บังคับ)" },
  "pf.groupPhotoHint": {
    en: "Drop it here, paste it, or press to choose",
    th: "ลากมาวาง วาง (Ctrl+V) หรือกดเพื่อเลือกไฟล์",
  },
  "pf.closeAsSuccess": { en: "Close as success", th: "ปิดห้องแบบสำเร็จ" },
  "pf.closeTest": { en: "Test party", th: "ห้องทดสอบ" },
  "pf.closeTestWhy": {
    en: "Only for a listing made to try the board out. Admins only.",
    th: "สำหรับห้องที่ตั้งไว้ทดสอบระบบเท่านั้น (เฉพาะ Admin)",
  },
  "pf.closeAsTest": { en: "Mark as test", th: "ปิดเป็นห้องทดสอบ" },
  "pf.successTag": { en: "Success", th: "Success" },
  "pf.groupPhotoTitle": { en: "Group photos", th: "รูปถ่ายรวม" },
  "pf.addGroupPhoto": { en: "Add a photo", th: "เพิ่มรูป" },
  "pf.saveGroupPhotos": { en: "Save photos", th: "บันทึกรูป" },
  /*
   * A question the lead asks the party (v136).
   *
   * "Poll" in both languages: it is the word the FC already uses for this in
   * Discord, and "แบบสอบถาม" is a form somebody hands you at a counter.
   */
  "pf.polls": { en: "Polls", th: "โพล" },
  "pf.pollAsk": { en: "Ask the party", th: "ตั้งโพล" },
  "pf.pollFull": {
    en: "A party holds {n} polls at the most.",
    th: "ปาร์ตี้หนึ่งตั้งได้สูงสุด {n} โพล",
  },
  "pf.pollQuestion": { en: "Question", th: "คำถาม" },
  "pf.pollQuestionHint": {
    en: "Which evening works for everyone?",
    th: "เช่น ว่างวันไหนกันบ้าง",
  },
  "pf.pollChoices": { en: "Choices", th: "ตัวเลือก" },
  "pf.pollChoiceN": { en: "Choice {n}", th: "ตัวเลือกที่ {n}" },
  "pf.pollAddChoice": { en: "Add a choice", th: "เพิ่มตัวเลือก" },
  "pf.pollAdd": { en: "Add", th: "เพิ่ม" },
  "pf.pollAddKeeps": {
    en: "Answers already given stay as they are. Anyone can move to the new choice.",
    th: "คำตอบที่มีอยู่ไม่หายไปไหน ใครอยากย้ายมาข้อใหม่ก็กดเลือกได้เลย",
  },
  "pf.pollRemoveChoice": { en: "Remove this choice", th: "เอาตัวเลือกนี้ออก" },
  "pf.pollMultiple": {
    en: "Let people pick more than one",
    th: "ให้เลือกได้หลายข้อ",
  },
  "pf.pollPost": { en: "Post the poll", th: "ตั้งโพล" },
  "pf.pollPosting": { en: "Posting…", th: "กำลังตั้ง…" },
  "pf.pollNeedQuestion": { en: "Write the question first.", th: "ใส่คำถามก่อนนะ" },
  "pf.pollNeedTwo": {
    en: "It needs at least {n} choices.",
    th: "ต้องมีอย่างน้อย {n} ตัวเลือก",
  },
  "pf.pollTooMany": {
    en: "{n} choices at the most.",
    th: "ใส่ได้สูงสุด {n} ตัวเลือก",
  },
  "pf.pollSame": {
    en: "Two of the choices say the same thing.",
    th: "มีตัวเลือกที่ซ้ำกัน",
  },
  "pf.pollTooLong": {
    en: "A choice is {n} characters at the most.",
    th: "ตัวเลือกยาวได้ไม่เกิน {n} ตัวอักษร",
  },
  "pf.pollOne": { en: "One answer each", th: "ตอบได้ข้อเดียว" },
  "pf.pollMany": { en: "Pick as many as fit", th: "เลือกได้หลายข้อ" },
  "pf.pollAnswered": { en: "{n} answered", th: "ตอบแล้ว {n} คน" },
  "pf.pollNobody": { en: "No answers yet", th: "ยังไม่มีใครตอบ" },
  "pf.pollClosed": { en: "Closed", th: "ปิดโพลแล้ว" },
  "pf.pollPressOne": {
    en: "Press a choice to answer.",
    th: "กดตัวเลือกเพื่อตอบได้เลย",
  },
  "pf.pollPressMany": {
    en: "Press every choice that works for you.",
    th: "กดได้ทุกข้อที่ใช่สำหรับคุณ",
  },
  "pf.pollChange": {
    en: "Press another choice to change your answer, or yours again to take it back.",
    th: "กดข้ออื่นเพื่อเปลี่ยนคำตอบ หรือกดข้อเดิมอีกครั้งเพื่อยกเลิก",
  },
  "pf.pollSignIn": { en: "Sign in to answer.", th: "เข้าสู่ระบบก่อนถึงจะตอบได้" },
  // For a screen reader, on each choice: how many, and who.
  "pf.pollPickedBy": { en: "{n} picked this: {who}", th: "เลือกข้อนี้ {n} คน: {who}" },
  "pf.pollWho": { en: "See who answered", th: "ดูว่าใครตอบอะไร" },
  "pf.pollWhoHide": { en: "Hide the names", th: "ซ่อนรายชื่อ" },
  "pf.pollClose": { en: "Close poll", th: "ปิดโพล" },
  "pf.pollReopen": { en: "Reopen poll", th: "เปิดโพลอีกครั้ง" },
  "pf.pollDelete": { en: "Delete poll", th: "ลบโพล" },
  "pf.pollDeleteAsk": {
    en: "Delete this poll? Everybody's answers go with it.",
    th: "ลบโพลนี้ไหม คำตอบของทุกคนจะหายไปด้วย",
  },
  // On a party's row: questions still open, and gold while one waits for you.
  "pf.pollsOpen": { en: "{n} open polls", th: "โพลที่ยังเปิดอยู่ {n} โพล" },
  "pf.pollsWaiting": {
    en: "{n} open polls, and one you have not answered",
    th: "โพลที่ยังเปิดอยู่ {n} โพล มีข้อที่คุณยังไม่ได้ตอบ",
  },
  // An admin answering an invitation for the person it was sent to.
  "party.acceptFor": { en: "Confirm for them", th: "ยืนยันแทน" },
  "pf.reopenParty": { en: "Reopen", th: "เปิดปาร์ตี้อีกครั้ง" },
  "pf.endAsk": {
    en: "End this party now? It stays on the board with everything in it, but nobody can join it any more.",
    th: "จบปาร์ตี้นี้เลยไหม? ปาร์ตี้จะยังอยู่พร้อมข้อความทั้งหมด แต่จะไม่มีใครเข้าร่วมได้อีก",
  },
  "pf.alreadyStarted": {
    en: "This party has already started. Saving will not move it.",
    th: "ปาร์ตี้นี้เริ่มไปแล้ว บันทึกได้โดยไม่ต้องเปลี่ยนเวลา",
  },
  "pf.playing": { en: "Playing", th: "เล่น" },
  "pf.takeOut": { en: "Take them out of this seat", th: "เอาออกจากตำแหน่งนี้" },
  "pf.thatIsMe": { en: "That is me", th: "ตรงนี้คือคุณ" },
  "pf.askedHere": {
    en: "Asked about this seat: {who}",
    th: "ชวนมาที่นี่แล้ว: {who}",
  },
  "pf.lookAgain": { en: "Look for somebody after all", th: "กลับมาหาคนตำแหน่งนี้" },
  "pf.notLooking": {
    en: "Not looking — somebody has this seat already",
    th: "ไม่หาคนตำแหน่งนี้/มีคนอื่นลงตำแหน่งนี้แล้ว",
  },
  "pf.invitedNotBooked": {
    en: "Anybody you place is invited, not booked — the seat says “awaiting reply” until they accept, the same as a photo tag. Somebody from outside is taken at your word.",
    th: "ใครที่คุณใส่ลงไปถือเป็นการชวน ยังไม่ใช่การจอง ตำแหน่งจะขึ้นว่า “รอตอบรับ” จนกว่าเขาจะรับ เหมือนแท็กรูป ส่วนคนนอกเว็บถือตามที่คุณบอก",
  },
  "pf.putUp": { en: "Put it on the board", th: "ลงบอร์ด" },
  "pf.putting": { en: "Putting it up…", th: "กำลังลง…" },
  "pf.pickContentFirst": {
    en: "Pick what you are running.",
    th: "เลือกก่อนว่าจะเล่นอะไร",
  },
  "pf.titleFirst": {
    en: "Give it a title first.",
    th: "ใส่หัวข้อของปาร์ตี้ก่อน",
  },
  "pf.yourSpot": { en: "Your position", th: "ตำแหน่งของคุณ" },
  "pf.yourSpotWhy": {
    en: "Only yours. Everybody else answers for themselves.",
    th: "แก้ได้เฉพาะของคุณ คนอื่นตอบเองจากหน้าปาร์ตี้",
  },
  "pf.flexibleSpot": { en: "Any position", th: "เล่นได้ทุกตำแหน่ง" },
  "pf.imComing": { en: "I'm coming", th: "ฉันไปด้วย" },
  "pf.notInParty": { en: "Not in the party", th: "ไม่อยู่ในปาร์ตี้" },
  // The form's own version of the join-side warning. Same fact, said where
  // the hours are being chosen rather than where a seat is.
  "pf.clashBusy": {
    en: "You are already in another party at that time.",
    th: "คุณมีนัดเล่นปาร์ตี้อื่นในเวลานี้อยู่แล้ว",
  },
  "pf.takeSeatFirst": {
    en: "Take your own seat first.",
    th: "เลือกตำแหน่งของตัวเองก่อน",
  },

  /* The conversation under a party. */
  "pf.comments": { en: "Comments", th: "ความคิดเห็น" },
  "pf.commentsN": { en: "{n} comments", th: "{n} ความคิดเห็น" },
  "pf.commentOne": { en: "1 comment", th: "1 ความคิดเห็น" },
  "pf.comment": { en: "Comment", th: "ส่ง" },
  "party.mentionAll": { en: "everyone here", th: "ทุกคนในปาร์ตี้" },
  "party.mentionGuest": { en: "guest", th: "แขก" },
  "party.reply": { en: "Reply", th: "ตอบกลับ" },
  "party.replyingTo": { en: "Replying to", th: "ตอบกลับ" },
  "party.msgGone": { en: "Message deleted", th: "ข้อความถูกลบ" },
  "party.msgEdited": { en: "edited {at}", th: "แก้ไข {at}" },
  "party.msgDeleteAsk": {
    en: "Delete this message? It leaves a line saying it was deleted.",
    th: "ลบข้อความนี้ไหม จะเหลือบรรทัดที่บอกว่าข้อความถูกลบ",
  },
  "party.msgSave": { en: "Save", th: "บันทึก" },
  /* The conversation in a panel of its own, and the way in and out of it. */
  "party.chat": { en: "Chat", th: "แชท" },
  "party.chatOpen": { en: "Open", th: "เปิด" },
  "party.chatNone": { en: "No messages yet", th: "ยังไม่มีข้อความ" },
  /*
   * How much history is behind the top of the thread.
   *
   * The number is the point: "show earlier" over four hundred messages is a
   * button with no idea how long the road behind it is.
   */
  "party.msgOlder": {
    en: "Show {n} earlier",
    th: "ดูก่อนหน้า {n} ข้อความ",
  },
  "party.msgToFoot": { en: "Jump to present", th: "ไปข้อความล่าสุด" },
  "party.msgNewN": { en: "{n} new", th: "ใหม่ {n} ข้อความ" },
  "pf.react": { en: "React", th: "แสดงความรู้สึก" },
  /*
   * Said wherever a signed-in reader is stopped at a box they cannot write in.
   *
   * The reason and not the rule: "you may not post" invites an argument, and
   * the honest sentence is that the site cannot put a name on it. One string
   * for the whole site, because it is one rule — the message that let somebody
   * comment as "You" is the same message under a picture and under a notice.
   */
  /* The step before that one, for a reader with no account at all. */
  "gate.needSignIn": {
    en: "Sign in to say something here.",
    th: "เข้าสู่ระบบก่อนถึงจะพิมพ์ได้",
  },
  "gate.needCharacter": {
    en: "Link the character you play and verify it before you can write anything — until then the site cannot say who wrote it.",
    th: "ต้องผูกตัวละครที่คุณเล่นและยืนยันก่อนถึงจะเขียนอะไรได้ — ก่อนหน้านั้นระบบยืนยันไม่ได้ว่าใครเป็นคนเขียน",
  },
  "pf.commentBox": {
    en: "Message everybody in this party…",
    th: "ส่งข้อความหาสมาชิก Party นี้…",
  },
  // Paste named first: Shift+PrintScreen puts a screenshot on the clipboard
  // and nowhere else, so pasting is the short way and dragging is the one
  // that needs the file saved out first.
  "pf.orDropShot": {
    en: "paste a screenshot (Ctrl+V) or drop one in here",
    th: "วางรูปได้เลย (Ctrl+V) หรือลากรูปมาวางตรงนี้",
  },

  /* ── The tell button ───────────────────────────────────────────────
     On every list of people, because every list of people is a list of
     people somebody eventually wants to talk to. */
  "tell.copy": { en: "Copy the /tell", th: "คัดลอกคำสั่ง /tell" },
  "tell.copyFor": { en: "Copy a /tell for {name}", th: "คัดลอก /tell หา {name}" },
  "tell.copied": { en: "Copied", th: "คัดลอกแล้ว" },
  /* The game's own words, in both languages, like "Send popoto" beside it. */
  "tell.send": { en: "Send in-game tell", th: "Send in-game tell" },

  /* ── How to reach somebody (v157) ──────────────────────────────────
     A Discord name and a Facebook that an admin types in by hand, and a
     nickname (v338). The FC reads the nickname and the Discord, and only
     admins and staff (v279) the Facebook, and every place an admin meets
     any of them says which. */
  "contact.copy": { en: "Copy this", th: "คัดลอกข้อความนี้" },
  "contact.copyDiscord": { en: "Copy the Discord name {name}", th: "คัดลอกชื่อ Discord {name}" },
  "contact.copyFacebook": { en: "Copy the Facebook {name}", th: "คัดลอก Facebook {name}" },
  "contact.openFacebook": { en: "Open {name}'s Facebook", th: "เปิด Facebook ของ {name}" },
  "contact.fcOnly": { en: "FC members see this", th: "สมาชิก FC เห็น" },
  "contact.adminOnly": { en: "the Crew and admins", th: "Crew และแอดมิน" },
  "contact.adminTag": { en: "admins", th: "แอดมิน" },
  "contact.add": { en: "+ Nickname / Discord / Facebook", th: "+ ชื่อเล่น / Discord / Facebook" },
  "contact.edit": { en: "Edit contact", th: "แก้ช่องทางติดต่อ" },
  "contact.title": { en: "{name}: nickname and contact", th: "ชื่อเล่นและช่องทางติดต่อของ {name}" },
  "contact.nickname": { en: "Nickname", th: "ชื่อเล่น" },
  "contact.nicknamePh": { en: "What the FC calls them", th: "ชื่อที่คนใน FC เรียก" },
  "contact.discordPh": { en: "Discord name", th: "ชื่อ Discord" },
  "contact.facebookPh": { en: "facebook.com/… or a name", th: "facebook.com/… หรือชื่อ" },
  "contact.discordHint": {
    en: "FC members with a verified character see this on the member's page.",
    th: "สมาชิก FC ที่ยืนยันตัวละครแล้วจะเห็นในหน้าของสมาชิกคนนี้",
  },
  "contact.facebookHint": {
    en: "Only admins and the Crew ever see this. A profile link or a name, either is fine.",
    th: "เห็นเฉพาะแอดมินและ Crew เท่านั้น ใส่ลิงก์โปรไฟล์หรือชื่อก็ได้",
  },
  "contact.blankRemoves": { en: "Leave them all blank to remove them.", th: "เว้นว่างทุกช่องเพื่อลบออก" },
  "contact.removed": { en: "Removed", th: "ลบออกแล้ว" },
  /* The list on Aqua's page, where they are typed in. */
  "contact.listTitle": { en: "Members' nicknames, Discord and Facebook", th: "ชื่อเล่น / Discord / Facebook ของสมาชิก" },
  "contact.listCount": { en: "{n} of {all} on file", th: "ใส่แล้ว {n} จาก {all} คน" },
  "contact.listHint": {
    en: "A nickname, a Discord name and a Facebook for each member, typed in by hand. FC members with a verified character see the nickname and the Discord on that member's page. The Facebook is for admins and the Crew only.",
    th: "ชื่อเล่น Discord และ Facebook ของสมาชิกแต่ละคน กรอกเองทีละคนนะ ชื่อเล่นกับ Discord จะขึ้นในหน้าของสมาชิกคนนั้น ให้คนใน FC ที่ยืนยันตัวละครแล้วเห็น ส่วน Facebook เห็นเฉพาะแอดมินและ Crew",
  },
  "contact.search": { en: "Search a name, a nickname, a Discord or a Facebook…", th: "ค้นหาชื่อ, ชื่อเล่น, Discord หรือ Facebook…" },
  "contact.all": { en: "Everyone ({n})", th: "ทุกคน ({n})" },
  "contact.filled": { en: "On file ({n})", th: "ใส่แล้ว ({n})" },
  "contact.empty": { en: "Not yet ({n})", th: "ยังไม่ใส่ ({n})" },
  "contact.none": { en: "Nobody in this list", th: "ไม่มีใครในรายการนี้" },
  "contact.more": { en: "Show {n} more", th: "แสดงอีก {n} คน" },
  "contact.gone": { en: "no longer on the roster", th: "ไม่อยู่ในรายชื่อแล้ว" },
  "contact.notYet": {
    en: "Not ready yet: the database needs v338 first.",
    th: "ยังใช้ไม่ได้ ต้องรัน v338 ในฐานข้อมูลก่อน",
  },
  "contact.savedFor": { en: "Saved for {name}", th: "บันทึกของ {name} แล้ว" },
  "contact.removedFor": { en: "Removed for {name}", th: "ลบของ {name} ออกแล้ว" },
  "contact.signedOut": {
    en: "Not saved: this device is no longer signed in. Copy what you typed, sign in again on your profile page, then save.",
    th: "บันทึกไม่สำเร็จ: เครื่องนี้หลุดจากการเข้าสู่ระบบแล้ว คัดลอกที่พิมพ์ไว้ แล้วเข้าสู่ระบบใหม่ที่หน้าโปรไฟล์ก่อนบันทึก",
  },
  "contact.signInStalled": {
    en: "Not saved: the sign-in could not be renewed just now. What you typed is still here; wait a moment and save again.",
    th: "บันทึกไม่สำเร็จ: ต่ออายุการเข้าสู่ระบบไม่ทัน ที่พิมพ์ไว้ยังอยู่ รอสักครู่แล้วกดบันทึกอีกครั้ง",
  },

  /* ── The staff page (v279, v280) ───────────────────────────────────
     Staff are members everywhere else; this page is the one thing more
     they have: the contacts above, to read and to type in. On the site
     the staff are called the Crew (the owner, 2026-10-17). */
  "staff.eyebrow": { en: "Crew", th: "Crew" },
  "staff.title": { en: "Members' nicknames, Discord and Facebook", th: "ชื่อเล่น / Discord / Facebook ของสมาชิก" },
  "staff.lead": {
    en: "Each member's nickname and how to reach them outside the game. The Crew and admins add and edit them here; each row saves by itself. The nickname and Discord are seen by the FC. Keep the Facebook to yourself: it is for the Crew and admins only.",
    th: "ชื่อเล่นและช่องทางติดต่อสมาชิกนอกเกม Crew และแอดมินเพิ่มหรือแก้ไขได้ที่นี่ กดบันทึกทีละแถว ชื่อเล่นกับ Discord คนใน FC เห็น ส่วน Facebook เป็นข้อมูลส่วนตัว เห็นเฉพาะ Crew กับแอดมิน อย่านำไปเผยแพร่ต่อนะ",
  },
  "staff.denied": { en: "This page is for the Crew.", th: "หน้านี้สำหรับ Crew เท่านั้น" },

  /* ── The glamour contest ───────────────────────────────────────────
     Aqua's, one per festival. "Glamour", "popoto" and "mod" stay in
     English in both languages: they are what the FC says out loud. */
  "nav.contestLive": { en: "A contest is on", th: "มีงานประกวดอยู่" },
  "nav.partyLive": { en: "{n} live now", th: "มีห้องไลฟ์อยู่ {n} ห้อง" },
  "contest.tabs": { en: "Gallery or contest", th: "แกลเลอรีหรืองานประกวด" },
  "contest.tabAll": { en: "All pictures", th: "รูปทั้งหมด" },
  "contest.eyebrow": { en: "Glamour contest", th: "ประกวด Glamour" },
  "contest.none": {
    en: "No contest yet. When one opens, it will be here.",
    th: "ยังไม่มีงานประกวด พอเปิดงานแล้วจะอยู่ตรงนี้",
  },
  "contest.draft": {
    en: "Draft: only admins can see this contest until it is published.",
    th: "ฉบับร่าง เห็นเฉพาะแอดมินจนกว่าจะเผยแพร่",
  },
  "contest.manage": { en: "Manage this contest", th: "จัดการงานนี้" },
  "contest.stage.draft": { en: "Draft", th: "ฉบับร่าง" },
  "contest.stage.soon": { en: "Coming soon", th: "เร็วๆ นี้" },
  "contest.stage.entries": { en: "Taking entries", th: "เปิดรับผลงาน" },
  "contest.stage.both": { en: "Entries and voting open", th: "ส่งผลงานและโหวตได้" },
  "contest.stage.between": { en: "Voting opens soon", th: "รอเปิดโหวต" },
  "contest.stage.voting": { en: "Voting", th: "กำลังโหวต" },
  "contest.stage.counting": { en: "Waiting for the result", th: "รอประกาศผล" },
  "contest.stage.announced": { en: "Result announced", th: "ประกาศผลแล้ว" },
  "contest.next.entries-open": { en: "Entries open in {t}", th: "เปิดรับผลงานใน {t}" },
  "contest.next.voting-open": { en: "Voting opens in {t}", th: "เปิดโหวตใน {t}" },
  "contest.next.entries-close": { en: "Entries close in {t}", th: "ปิดรับผลงานใน {t}" },
  "contest.next.voting-close": { en: "Voting closes in {t}", th: "ปิดโหวตใน {t}" },
  "contest.in.days": { en: "{n} days", th: "{n} วัน" },
  "contest.in.dayHours": { en: "1 day {h} hours", th: "1 วัน {h} ชั่วโมง" },
  "contest.in.hours": { en: "{n} hours", th: "{n} ชั่วโมง" },
  "contest.in.minutes": { en: "{n} minutes", th: "{n} นาที" },
  "contest.window.entries": { en: "Entries", th: "ส่งผลงาน" },
  "contest.window.voting": { en: "Voting", th: "โหวต" },
  "contest.rule.fcOnly": { en: "FC members enter", th: "เฉพาะคนใน FC ส่งผลงาน" },
  "contest.rule.everyone": { en: "Any verified character enters", th: "ทุกคนที่ยืนยันตัวละครส่งได้" },
  "contest.rule.oneEach": { en: "One look each", th: "คนละ 1 ผลงาน" },
  "contest.rule.mods": { en: "Mods allowed", th: "ใช้ mod ได้" },
  "contest.rule.vanilla": { en: "Vanilla (no mods)", th: "Vanilla (ห้าม mod)" },
  "contest.rule.shaders": { en: "GShade / ReShade allowed", th: "ใช้ GShade / ReShade ได้" },
  "contest.rule.noShaders": { en: "No GShade / ReShade", th: "ห้าม GShade / ReShade" },
  "contest.rule.unlimited": {
    en: "Popoto on every look you like",
    th: "ให้ popoto ได้ทุกลุคที่ชอบ ลุคละ 1",
  },
  "contest.rule.limit": { en: "{n} popoto each", th: "คนละ {n} popoto" },
  "contest.rule.liveCount": { en: "Counts shown live", th: "โชว์คะแนนสด" },
  "contest.rule.hiddenCount": { en: "Counts hidden until the result", th: "ซ่อนคะแนนจนประกาศผล" },
  "contest.rule.approval": {
    en: "Looks are checked before they show",
    th: "ผลงานต้องผ่านการอนุมัติก่อนขึ้น",
  },
  "contest.rule.hiddenNames": {
    en: "Names hidden until the result",
    th: "ซ่อนชื่อคนส่งจนประกาศผล",
  },
  "contest.lookNo": { en: "Look #{n}", th: "ผลงานที่ {n}" },
  "contest.pending": { en: "Waiting for approval", th: "รอแอดมินอนุมัติ" },
  "contest.pendingHint": {
    en: "Only you and the admins can see it until an admin lets it in.",
    th: "ตอนนี้เห็นแค่คุณกับแอดมิน จะขึ้นให้ทุกคนเห็นเมื่อแอดมินอนุมัติ",
  },
  "contest.talkClosedOwn": {
    en: "Names are hidden in this contest, so you can't comment on your own look until the result is out — a comment would say whose it is.",
    th: "งานนี้ซ่อนชื่อคนส่งอยู่ เลยยังคอมเมนต์ใต้ผลงานตัวเองไม่ได้จนกว่าจะประกาศผล ไม่งั้นทุกคนจะรู้ว่าเป็นของใคร",
  },
  "contest.enteredPending": {
    en: "Your look is in. It shows once an admin has approved it.",
    th: "ส่งผลงานแล้ว จะขึ้นให้ทุกคนเห็นเมื่อแอดมินอนุมัติ",
  },
  "contest.turnout": {
    en: "{entries} looks · {voters} people have voted",
    th: "{entries} ผลงาน · โหวตแล้ว {voters} คน",
  },
  "contest.left": { en: "{n} of {of} popoto left", th: "เหลือ popoto {n} จาก {of}" },
  "contest.leftNone": {
    en: "Every popoto given. Take one back to give it somewhere else.",
    th: "ให้ popoto ครบแล้ว ถ้าอยากเปลี่ยนใจ กดเอาคืนจากลุคที่ให้ไปก่อน",
  },
  "contest.give": { en: "Give popoto", th: "ให้ popoto" },
  "contest.given": { en: "Popoto given", th: "ให้แล้ว" },
  "contest.takeBackHint": { en: "Press again to take it back", th: "กดอีกครั้งเพื่อเอาคืน" },
  "contest.ownLook": { en: "Your own look", th: "ผลงานของคุณเอง" },
  "contest.signInToVote": {
    en: "Sign in with a verified character to give popoto",
    th: "เข้าสู่ระบบและยืนยันตัวละครก่อนถึงจะให้ popoto ได้",
  },
  "contest.new": { en: "New", th: "ใหม่" },
  "contest.yours": { en: "Yours", th: "ของคุณ" },
  "contest.hiddenByAdmin": { en: "Hidden by an admin", th: "แอดมินซ่อนไว้" },
  "contest.votes": { en: "{n} popoto", th: "{n} popoto" },
  "contest.pictures": { en: "{n} pictures", th: "{n} รูป" },
  "contest.close": { en: "Close", th: "ปิด" },
  "contest.enter": { en: "Enter your look", th: "ส่งผลงาน" },
  "contest.enterHint": {
    en: "One look each: up to four pictures of it, and a caption if you like.",
    th: "คนละ 1 ผลงาน ใส่รูปได้สูงสุด 4 รูป พร้อมคำบรรยาย",
  },
  "contest.dropZone": {
    en: "Drop pictures here, paste one, or press to choose",
    th: "ลากรูปมาวาง วางด้วย Ctrl+V หรือกดเพื่อเลือก",
  },
  "contest.addPictures": { en: "Add", th: "เพิ่มรูป" },
  "contest.captionPlaceholder": {
    en: "Name the look, tell the idea behind it…",
    th: "ตั้งชื่อลุค เล่าคอนเซปต์…",
  },
  "contest.submit": { en: "Enter this look", th: "ส่งผลงานนี้" },
  "contest.submitting": { en: "Uploading {n}/{of}…", th: "กำลังอัปโหลด {n}/{of}…" },
  "contest.cover": { en: "Cover", th: "รูปหน้าปก" },
  "contest.removePicture": { en: "Remove picture", th: "เอารูปออก" },
  "contest.rulesReminder": {
    en: "Check the rules above before you enter.",
    th: "เช็กกติกาด้านบนก่อนส่งนะ",
  },
  "contest.entered": { en: "Your look is in. Good luck!", th: "ส่งผลงานแล้ว ขอให้โชคดี!" },
  "contest.gateAnon": { en: "Sign in to enter a look.", th: "เข้าสู่ระบบก่อนส่งผลงาน" },
  "contest.gateUnverified": {
    en: "Verify your character on your profile to enter.",
    th: "ยืนยันตัวละครในโปรไฟล์ก่อนส่งผลงาน",
  },
  "contest.gateFc": { en: "This contest is for FC members.", th: "งานนี้เฉพาะคนใน FC" },
  "contest.mine": { en: "Your look", th: "ผลงานของคุณ" },
  "contest.editCaption": { en: "Edit caption", th: "แก้คำบรรยาย" },
  "contest.save": { en: "Save", th: "บันทึก" },
  "contest.cancel": { en: "Cancel", th: "ยกเลิก" },
  "contest.withdraw": { en: "Withdraw", th: "ถอนผลงาน" },
  "contest.confirmWithdraw": {
    en: "Withdraw your look? Its pictures and every popoto it has go with it. While entries are open you can enter again.",
    th: "ถอนผลงานนี้ไหม รูปและ popoto ที่ได้จะหายไปทั้งหมด ถ้ายังเปิดรับอยู่ส่งใหม่ได้",
  },
  "contest.changeHint": {
    en: "To change the pictures, withdraw and enter again.",
    th: "ถ้าจะเปลี่ยนรูป ให้ถอนผลงานแล้วส่งใหม่",
  },
  "contest.results": { en: "Results", th: "ผลการประกวด" },
  "contest.place": { en: "#{n}", th: "อันดับ {n}" },
  "contest.awards": { en: "Special awards", th: "รางวัลพิเศษ" },
  "contest.allLooks": { en: "Every look", th: "ผลงานทั้งหมด" },
  "contest.noEntries": { en: "No looks yet.", th: "ยังไม่มีผลงาน" },
  "contest.beFirst": { en: "No looks yet. Be the first!", th: "ยังไม่มีใครส่ง ส่งเป็นคนแรกเลย!" },
  "contest.past": { en: "Other contests", th: "งานประกวดอื่นๆ" },
  "contest.err.generic": {
    en: "Something went wrong. Try again in a moment.",
    th: "มีบางอย่างผิดพลาด ลองใหม่อีกทีนะ",
  },
  "contest.err.alreadyIn": {
    en: "You already have a look in this contest.",
    th: "คุณส่งผลงานในงานนี้แล้ว",
  },
  "contest.err.entriesClosed": { en: "Entries are closed.", th: "ปิดรับผลงานแล้ว" },
  "contest.err.votingClosed": { en: "Voting is closed.", th: "ปิดโหวตแล้ว" },
  "contest.err.noneLeft": {
    en: "No popoto left. Take one back from another look first.",
    th: "popoto หมดแล้ว เอาคืนจากลุคอื่นก่อนนะ",
  },
  "contest.err.ownLook": {
    en: "Popoto can't go on your own look.",
    th: "ให้ popoto ผลงานตัวเองไม่ได้",
  },
  "contest.err.fcOnly": { en: "This contest is for FC members.", th: "งานนี้เฉพาะคนใน FC" },
  "contest.err.verify": { en: "Verify your character first.", th: "ยืนยันตัวละครก่อนนะ" },
  "contest.err.signIn": { en: "Sign in first.", th: "เข้าสู่ระบบก่อนนะ" },
  "contest.err.noPicture": {
    en: "A look needs at least one picture.",
    th: "ต้องมีรูปอย่างน้อย 1 รูป",
  },
  "contest.err.tooMany": { en: "Four pictures at most.", th: "ใส่ได้สูงสุด 4 รูป" },
  "contest.err.gone": {
    en: "That look or contest is not there any more.",
    th: "ผลงานหรืองานนี้ไม่อยู่แล้ว",
  },
  "contest.err.notImage": { en: "That file is not a picture.", th: "ไฟล์นี้ไม่ใช่รูป" },
  "contest.err.tooBig": { en: "Too big — the limit is 8MB.", th: "ไฟล์ใหญ่เกิน จำกัด 8MB" },
  "contest.err.upload": {
    en: "A picture didn't upload. Try again.",
    th: "อัปโหลดรูปไม่สำเร็จ ลองใหม่อีกทีนะ",
  },

  /* The admin side of it, which is mostly Aqua's. */
  "contest.adm.link": {
    en: "Glamour contests: set the theme, dates and rules, and announce the result",
    th: "งานประกวด Glamour ตั้งธีม วันที่ กติกา และประกาศผล",
  },
  "contest.adm.title": { en: "Glamour contests", th: "งานประกวด Glamour" },
  "contest.adm.new": { en: "New contest", th: "สร้างงานใหม่" },
  "contest.adm.empty": {
    en: "No contests yet. Start one with the button above.",
    th: "ยังไม่มีงานประกวด กดสร้างงานใหม่ด้านบนได้เลย",
  },
  "contest.adm.editing": { en: "Editing: {title}", th: "กำลังแก้: {title}" },
  "contest.adm.creating": { en: "New contest", th: "งานใหม่" },
  "contest.adm.titleTh": { en: "Name / theme", th: "ชื่องาน / ธีม" },
  "contest.adm.titleEn": { en: "Name in English (optional)", th: "ชื่องานภาษาอังกฤษ (ไม่บังคับ)" },
  "contest.adm.bodyTh": {
    en: "Theme, rules and prizes, as members should read them",
    th: "รายละเอียดธีม กติกา รางวัล ตามที่อยากให้สมาชิกอ่าน",
  },
  "contest.adm.bodyEn": { en: "The same in English (optional)", th: "ภาษาอังกฤษ (ไม่บังคับ)" },
  "contest.adm.poster": { en: "Poster", th: "โปสเตอร์" },
  "contest.adm.submitOpens": { en: "Entries open", th: "เปิดรับผลงาน" },
  "contest.adm.submitCloses": { en: "Entries close", th: "ปิดรับผลงาน" },
  "contest.adm.voteOpens": { en: "Voting opens", th: "เปิดโหวต" },
  "contest.adm.voteCloses": { en: "Voting closes", th: "ปิดโหวต" },
  "contest.adm.datesHint": {
    en: "Voting can open after entries do, and late looks still get in until entries close.",
    th: "เปิดโหวตหลังเปิดรับผลงานได้ คนที่ส่งช้ายังส่งได้จนกว่าจะปิดรับผลงาน",
  },
  "contest.adm.limit": { en: "Popoto per member", th: "popoto ต่อคน" },
  "contest.adm.limitNone": { en: "No limit (one per look)", th: "ไม่จำกัด (ลุคละ 1)" },
  "contest.adm.limitSome": { en: "Limit to", th: "จำกัดคนละ" },
  "contest.adm.showVotes": { en: "Show the count while voting", th: "โชว์คะแนนระหว่างโหวต" },
  "contest.adm.showVotesHint": {
    en: "Can be changed any time. Admins always see it; everybody sees it once the result is out.",
    th: "เปลี่ยนได้ตลอด แอดมินเห็นคะแนนเสมอ และทุกคนจะเห็นตอนประกาศผล",
  },
  "contest.adm.fcOnly": { en: "Only FC members may enter", th: "เฉพาะคนใน FC ส่งผลงานได้" },
  "contest.adm.fcOnlyHint": {
    en: "Voting stays open to every verified character.",
    th: "โหวตได้ทุกคนที่ยืนยันตัวละครแล้วเหมือนเดิม",
  },
  "contest.adm.needsApproval": {
    en: "Approve each look before it shows",
    th: "ต้องอนุมัติผลงานก่อนขึ้น",
  },
  "contest.adm.needsApprovalHint": {
    en: "A waiting look is seen only by its owner and admins, and can't be voted on. Switching this on keeps the looks already showing.",
    th: "ผลงานที่รออนุมัติจะเห็นแค่เจ้าของกับแอดมิน และยังโหวตไม่ได้ ถ้าเปิดกลางงาน ผลงานที่ขึ้นแล้วยังอยู่เหมือนเดิม",
  },
  "contest.adm.hideNames": {
    en: "Hide who entered until the result",
    th: "ซ่อนชื่อคนส่งจนประกาศผล",
  },
  "contest.adm.hideNamesHint": {
    en: "Looks show as numbers. Names appear when you announce. Admins always see them.",
    th: "ผลงานจะแสดงเป็นหมายเลข ชื่อจะขึ้นตอนประกาศผล แอดมินเห็นชื่อตลอด",
  },
  "contest.adm.approve": { en: "Approve", th: "อนุมัติ" },
  "contest.adm.pendingCount": { en: "{n} waiting for approval", th: "รออนุมัติ {n} ผลงาน" },
  "contest.adm.allowMods": { en: "Mods allowed", th: "ใช้ mod ได้" },
  "contest.adm.allowShaders": { en: "GShade / ReShade allowed", th: "ใช้ GShade / ReShade ได้" },
  "contest.adm.save": { en: "Save", th: "บันทึก" },
  "contest.adm.saved": { en: "Saved", th: "บันทึกแล้ว" },
  "contest.adm.cancel": { en: "Cancel", th: "ยกเลิก" },
  "contest.adm.publish": { en: "Publish", th: "เผยแพร่" },
  "contest.adm.unpublish": { en: "Back to draft", th: "กลับเป็นฉบับร่าง" },
  "contest.adm.published": { en: "Published", th: "เผยแพร่แล้ว" },
  "contest.adm.draftTag": { en: "Draft", th: "ฉบับร่าง" },
  "contest.adm.view": { en: "Open the page", th: "เปิดหน้างาน" },
  "contest.adm.edit": { en: "Edit", th: "แก้ไข" },
  "contest.adm.delete": { en: "Delete contest", th: "ลบงานนี้" },
  "contest.adm.confirmDelete": {
    en: "Delete this contest with every look, picture and popoto in it? This can't be undone.",
    th: "ลบงานนี้ทั้งหมด รวมผลงาน รูป และ popoto ไหม ย้อนกลับไม่ได้",
  },
  "contest.adm.announce": { en: "Announce the result", th: "ประกาศผล" },
  "contest.adm.unannounce": { en: "Take the announcement back", th: "ยกเลิกการประกาศ" },
  "contest.adm.confirmAnnounce": {
    en: "Announce now? Everybody will see the count and the awards, and the contest closes.",
    th: "ประกาศผลตอนนี้ไหม ทุกคนจะเห็นคะแนนและรางวัล และงานจะปิดทันที",
  },
  "contest.adm.announceEarly": {
    en: "Voting is still open. Announcing now closes it.",
    th: "ยังเปิดโหวตอยู่ ถ้าประกาศตอนนี้โหวตจะปิดทันที",
  },
  "contest.adm.entries": { en: "Looks ({n})", th: "ผลงาน ({n})" },
  "contest.adm.noEntries": { en: "Nobody has entered yet.", th: "ยังไม่มีใครส่งผลงาน" },
  "contest.adm.hide": { en: "Hide", th: "ซ่อน" },
  "contest.adm.unhide": { en: "Put back", th: "เอากลับมา" },
  "contest.adm.remove": { en: "Delete", th: "ลบ" },
  "contest.adm.confirmRemove": {
    en: "Delete this look and its popoto? Hiding it keeps it, if that is enough.",
    th: "ลบผลงานนี้และ popoto ของมันไหม ถ้าแค่ซ่อนก็พอ ใช้ปุ่มซ่อนแทนได้",
  },
  "contest.adm.voters": { en: "Who gave popoto", th: "ใครให้ popoto บ้าง" },
  "contest.adm.noVoters": { en: "Nobody yet", th: "ยังไม่มี" },
  "contest.adm.awards": { en: "Special awards", th: "รางวัลพิเศษ" },
  "contest.adm.awardsHint": {
    en: "Only admins see these until you announce.",
    th: "เห็นเฉพาะแอดมินจนกว่าจะประกาศผล",
  },
  "contest.adm.awardLabel": {
    en: "Award name, e.g. Judges' favourite",
    th: "ชื่อรางวัล เช่น ขวัญใจกรรมการ",
  },
  "contest.adm.awardPick": { en: "Choose a look", th: "เลือกผลงาน" },
  "contest.adm.awardAdd": { en: "Give award", th: "ให้รางวัล" },
  "contest.adm.awardRemove": { en: "Remove", th: "เอาออก" },
  "contest.adm.rosterMissing": {
    en: "The FC roster isn't in the database yet, so an FC-only contest can't take looks. Opening the prizes tab or saving here fills it.",
    th: "รายชื่อคนใน FC ยังไม่อยู่ในฐานข้อมูล งานแบบเฉพาะ FC จะยังรับผลงานไม่ได้ กดบันทึกหน้านี้หรือเปิดแท็บรางวัลเพื่อเติมรายชื่อ",
  },
  "contest.adm.errTitle": { en: "Give the contest a name first.", th: "ใส่ชื่องานก่อนนะ" },
  "contest.adm.errSave": { en: "Couldn't save: {why}", th: "บันทึกไม่สำเร็จ: {why}" },
  "contest.adm.errDatesMissing": { en: "Fill in all four dates.", th: "ใส่วันที่ให้ครบทั้ง 4 ช่อง" },
  "contest.adm.errEntriesBackwards": {
    en: "Entries have to close after they open.",
    th: "วันปิดรับผลงานต้องอยู่หลังวันเปิดรับ",
  },
  "contest.adm.errVotingBackwards": {
    en: "Voting has to close after it opens.",
    th: "วันปิดโหวตต้องอยู่หลังวันเปิดโหวต",
  },
  "contest.adm.errVotingBeforeEntries": {
    en: "Voting can't open before entries do.",
    th: "เปิดโหวตก่อนเปิดรับผลงานไม่ได้",
  },
  "contest.adm.errVotingEndsFirst": {
    en: "Voting can't close before entries do.",
    th: "ปิดโหวตก่อนปิดรับผลงานไม่ได้",
  },
  "contest.adm.countsNote": {
    en: "You see the count because you are an admin.",
    th: "คุณเห็นคะแนนเพราะเป็นแอดมิน",
  },

  /* Cash Town, a beta for verified members (v102). */
  "town.adm.link": {
    en: "Cash Town (beta, open to verified members): walk around and talk by microphone",
    th: "Cash Town (ทดลอง เปิดให้สมาชิกที่ยืนยันตัวแล้ว) เดินเล่นและคุยกันด้วยไมค์",
  },

  "common.edit": { en: "Edit", th: "แก้ไข" },
  "common.noData": { en: "No data", th: "ไม่มีข้อมูล" },
} satisfies Record<string, Entry>;

export type Key = keyof typeof DICT;

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Interpolates {name} placeholders from `vars`. */
  t: (key: Key, vars?: Record<string, string | number>) => string;
}

const LangCtx = createContext<Ctx | null>(null);

/**
 * Thai is the default because the FC is Thai. The English text stays the source
 * of truth in the dictionary — the data behind this site is in English, and a
 * missing translation should read as English rather than as a blank.
 */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("th");

  // localStorage first so the choice survives a reload without waiting on the
  // network, then whatever the signed-in member saved — that is the one that
  // should win across devices.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "th" || saved === "en") setLangState(saved);
    } catch { /* private mode */ }

    const supabase = createClient();
    if (!supabase) return;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      const { data: row } = await supabase
        .from("profiles").select("language").eq("id", data.user.id).maybeSingle();
      const pref = (row as { language?: string } | null)?.language;
      if (pref === "th" || pref === "en") {
        setLangState(pref);
        try { localStorage.setItem(STORAGE_KEY, pref); } catch { /* private mode */ }
      }
    })();
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(STORAGE_KEY, l); } catch { /* private mode */ }
    // Saved to the profile too, so the choice follows the member to any device.
    // Failure is silent on purpose: the language is already applied locally, and
    // an error toast about it would be louder than the setting deserves.
    const supabase = createClient();
    if (!supabase) return;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        await supabase.from("profiles")
          .update({ language: l }).eq("id", data.user.id);
      }
    })();
  }, []);

  const t = useCallback((key: Key, vars?: Record<string, string | number>) => {
    const entry = DICT[key] as Entry | undefined;
    let out = entry ? entry[lang] || entry.en : key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
    }
    return out;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useLang(): Ctx {
  const ctx = useContext(LangCtx);
  // Server-rendered pieces and tests can call this outside the provider; falling
  // back to English keeps them rendering rather than throwing.
  if (!ctx) {
    return {
      lang: "en",
      setLang: () => {},
      t: (key, vars) => {
        const entry = DICT[key] as Entry | undefined;
        let out = entry ? entry.en : key;
        if (vars) {
          for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
        }
        return out;
      },
    };
  }
  return ctx;
}

/**
 * For a block that carries its own language toggle — the front-page how-to, the
 * tag glossary, the collection help. It starts in whatever the site is set to and
 * can be flipped on its own without changing the rest of the page, which is how
 * those blocks already behaved.
 */
export function useSectionLang(): [Lang, () => void] {
  const { lang } = useLang();
  const [override, setOverride] = useState<Lang | null>(null);
  const effective = override ?? lang;
  return [effective, () => setOverride(effective === "th" ? "en" : "th")];
}
