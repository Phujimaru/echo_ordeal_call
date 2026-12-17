// ท่าทางเจ้าหญิง Echo (ภาพจากผู้ใช้ 2026-12-17) — 1 ไฟล์ต่อท่า: ภาพเต็ม 404×500 + แถบล่างสูง 60 = ปากอ้าครึ่ง · ปากอ้า · ตาปิด
//  ปากกับตาเป็นแผ่นแยกแปะทับ → ขยับพร้อมกันได้อิสระ และตัวไม่สั่นระหว่างเฟรม
import talk from "../assets/narrator/talk.webp";
import wave from "../assets/narrator/wave.webp";
import point from "../assets/narrator/point.webp";
import sleepy from "../assets/narrator/sleepy.webp";
import surprise from "../assets/narrator/surprise.webp";
import excited from "../assets/narrator/excited.webp";
import happy from "../assets/narrator/happy.webp";
import proud from "../assets/narrator/proud.webp";
import comfort from "../assets/narrator/comfort.webp";

export const ART_W = 404, ART_H = 500;
const MOUTH = { w: 84, h: 52 }, EYES = { w: 124, h: 60 };
// กลางตา / กลางปากในภาพเต็ม (พิกเซล) ตามแผ่นที่มา
const A = { eyes: [167, 148], mouth: [168, 190] }, B = { eyes: [167, 140], mouth: [168, 180] }, C = { eyes: [177, 133], mouth: [179, 170] };
export const POSES = {
  sleepy: { src: sleepy, ...A }, point: { src: point, ...A }, comfort: { src: comfort, ...A },
  talk: { src: talk, ...B }, happy: { src: happy, ...B }, surprise: { src: surprise, ...B },
  wave: { src: wave, ...C }, excited: { src: excited, ...C }, proud: { src: proud, ...C },
};
const BY_KIND = {
  start: "wave", startEcho: "surprise", startTeam: "excited", startDuel: "excited", startSolo: "comfort", startEos: "excited",
  region: "point", region1: "surprise", region2: "happy", region3: "surprise", region5: "comfort", region6: "comfort", region7: "surprise", region41: "comfort", region44: "surprise", regionSea: "surprise",
  night: "sleepy", day: "happy", shop: "point", weather: "surprise", whale: "surprise", eosBoss: "surprise", longGame: "sleepy",
  hit: "excited", skill: "surprise", parryAsk: "excited", heal: "happy", buy: "proud", order: "point", turn: "point",
  crit: "excited", bigHit: "surprise", dodge: "happy", parry: "excited", zeroHit: "talk", lowHp: "comfort", card21: "happy", bust: "comfort", joker: "surprise",
  firstDeath: "surprise", death: "wave", multiDeath: "surprise", killStreak: "surprise", revive: "surprise", lastTwo: "excited",
  slow: "sleepy", rich: "proud", offline: "comfort", back: "wave", chat: "talk",
  win: "happy", winClose: "surprise", winStreak: "talk", winEcho: "proud", winTeam: "happy", winEos: "happy", loseEos: "comfort", draw: "comfort",
};
export const poseOf = (kind) => BY_KIND[kind] || (/^region/.test(kind) ? "point" : "talk");

const cache = new Map();
export function loadPose(name) {
  const p = POSES[name] || POSES.talk;
  if (!cache.has(p.src)) cache.set(p.src, new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = p.src; }));
  return cache.get(p.src);
}
// mouth 0 ปิด · 1 อ้าครึ่ง · 2 อ้า
export function drawPose(g, im, name, mouth, blink) {
  const p = POSES[name] || POSES.talk;
  g.clearRect(0, 0, ART_W, ART_H);
  g.drawImage(im, 0, 0, ART_W, ART_H, 0, 0, ART_W, ART_H);
  if (mouth) g.drawImage(im, (mouth - 1) * MOUTH.w, ART_H, MOUTH.w, MOUTH.h, p.mouth[0] - MOUTH.w / 2, p.mouth[1] - MOUTH.h / 2, MOUTH.w, MOUTH.h);
  if (blink) g.drawImage(im, MOUTH.w * 2, ART_H, EYES.w, EYES.h, p.eyes[0] - EYES.w / 2, p.eyes[1] - EYES.h / 2, EYES.w, EYES.h);
}
