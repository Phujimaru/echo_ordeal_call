// แบ่งประโยคเป็นจังหวะพิมพ์: ตัวอักษร 1 ตัวที่ตาเห็น (พยัญชนะ + สระบน/ล่าง + วรรณยุกต์) = 1 เสียง · เว้นวรรค/เครื่องหมาย = หยุด
const MS = 62; // ~16 ตัวต่อวินาที (ค่าที่ผู้ใช้ฟังแล้วเลือก)
const seg = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("th", { granularity: "grapheme" }) : null;
export function beats(text) {
  const list = seg ? Array.from(seg.segment(text), (x) => x.segment) : Array.from(text);
  return list.map((c) => ({ c, voice: /[\p{L}\p{N}]/u.test(c), ms: MS + (/^…/.test(c) ? 420 : /^[.!?]/.test(c) ? 220 : /^\s/.test(c) ? 90 : 0) }));
}
