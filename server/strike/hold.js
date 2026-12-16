// พักเสียง/เอฟเฟกต์ที่เกิดระหว่างคิดผลตีปกติ ไว้ปล่อยตอนฉากตีเริ่มเล่น (หลังคลิปก่อนฉากตี)
//  กฎผู้ใช้ 2026-11-03: เสียง/เอฟเฟกต์ห้ามตัดหน้าหรือซ้อนวีดีโอ · ตีแบบไม่มีกระดาน (doAttack) = เล่นทันที
//   match.voiceHold = เสียงพากย์ · match.fxHold = engine.sfx / engine.boardFx · match.hitFxHold = เอฟเฟกต์ที่รอจังหวะปะทะ (ไปกับการ์ดฉาก)
Object.assign(module.exports, { begin, voiceAt, flush });

const match = require("../match");
const { engine } = require("../engine");
const Voice = require("../voice");

function begin() {
  match.voiceHold = [];
  match.fxHold = [];
  match.hitFxHold = [];
}
function voiceAt(p, event) {
  if (match.voiceHold) match.voiceHold.push([p, event]);
  else Voice.play(p, event);
}
function flush() {
  const voices = match.voiceHold || [], fx = match.fxHold || [];
  match.voiceHold = null;
  match.fxHold = null;
  for (const [p, event] of voices) Voice.play(p, event);
  for (const [kind, a, b, c] of fx) {
    if (kind === "sfx") engine.sfx(a, b, c);
    else engine.boardFx(a, b);
  }
}
