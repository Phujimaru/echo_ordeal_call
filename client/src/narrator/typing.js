// แบ่งประโยคเป็นจังหวะพิมพ์: ตัวอักษร 1 ตัวที่ตาเห็น (พยัญชนะ + สระบน/ล่าง + วรรณยุกต์) = 1 เสียง · เว้นวรรค/เครื่องหมาย = หยุด
const MS = 62; // ~16 ตัวต่อวินาที (ค่าที่ผู้ใช้ฟังแล้วเลือก)
const MS_LONG = 50, LONG = 55; // ประโยคยาว (บทแบบนิยาย) เร็วขึ้นเล็กน้อย ไม่ให้ค้างจอนาน
const seg = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("th", { granularity: "grapheme" }) : null;
export function beats(text) {
  const list = seg ? Array.from(seg.segment(text), (x) => x.segment) : Array.from(text);
  const ms = list.length > LONG ? MS_LONG : MS;
  return list.map((c) => ({ c, voice: /[\p{L}\p{N}]/u.test(c), ms: ms + (/^…/.test(c) ? 420 : /^[.]/.test(c) ? 120 : /^[!?]/.test(c) ? 220 : /^\s/.test(c) ? 90 : 0) }));
}
// ทำเครื่องหมายช่วงที่เป็นชื่อผู้เล่น (names = [{ name, color }]) → beat.who = { color } — ชื่อยาวก่อน กันชื่อสั้นที่เป็นส่วนหนึ่งของชื่อยาว
export function markNames(list, names) {
  const text = list.map((b) => b.c).join(""), hit = new Array(text.length).fill(null);
  for (const n of [...names].filter((x) => x && x.name).sort((a, b) => b.name.length - a.name.length)) {
    for (let i = text.indexOf(n.name); i >= 0; i = text.indexOf(n.name, i + n.name.length)) {
      if (hit.slice(i, i + n.name.length).some(Boolean)) continue;
      const who = { color: n.color || null, at: i };
      hit.fill(who, i, i + n.name.length);
    }
  }
  let at = 0;
  return list.map((b) => { const who = hit[at]; at += b.c.length; return who ? { ...b, who } : b; });
}
// รวม beat ที่ติดกันเป็นก้อน (ข้อความธรรมดา / ชื่อ) ไว้วาด
export function runs(list) {
  const out = [];
  for (const b of list) {
    const last = out[out.length - 1];
    if (last && last.who === (b.who || null)) last.text += b.c; else out.push({ text: b.c, who: b.who || null });
  }
  return out;
}
