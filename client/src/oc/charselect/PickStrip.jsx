// แถวผู้เล่นในหน้าเลือกตัว: ใครยืนยันแล้วบ้าง · เพื่อนร่วมทีมเห็นตัวที่เลือก · ศัตรูเป็นตราดาว (server ส่ง pick มาเฉพาะทีมเรา)
// ตราหกเหลี่ยม: ภาพตัวที่เลือก (เท่าที่เรามองเห็นได้) · ไม่งั้นดาว Echo
const Face = ({ img }) => (img ? <img src={img} alt="" draggable={false} decoding="async" /> : <i className="csp-star" />);

export default function PickStrip({ players, youId, imgOf }) {
  const me = players.find((p) => p.id === youId);
  const teams = players.some((p) => p.teamId) && new Set(players.map((p) => p.teamId)).size > 1;
  const rank = (p) => (p.id === youId ? 0 : teams && p.teamId === me?.teamId ? 1 : 2);
  const list = [...players].sort((a, b) => rank(a) - rank(b) || (teams ? String(a.teamId).localeCompare(String(b.teamId)) : 0) || a.position - b.position);
  return (
    <ul className="csp oc-enter d2" aria-label="ผู้เล่น">
      {list.map((p, i) => (
        <li
          key={p.id}
          className={`csp-p${p.id === youId ? " me" : ""}${teams && i > 0 && list[i - 1].teamId !== p.teamId ? " split" : ""}`}
          style={{ "--c": p.color }}
          data-locked={p.pickLocked ? "true" : undefined}
          data-off={p.connected === false ? "true" : undefined}
          aria-label={`${p.name} ${p.pickLocked ? "ยืนยันแล้ว" : "กำลังเลือก"}`}
        >
          <span className="csp-hex"><span className="csp-face"><Face img={p.pick ? imgOf(p.pick) : null} /></span></span>
          {p.pickLocked && <svg className="csp-ok" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4l3 3 6-6.6" /></svg>}
          <b>{p.name}</b>
        </li>
      ))}
    </ul>
  );
}
