# Echo เต็มตัว — prompt ฉบับรัดกุม (2026-12-17)

ภาพต้นแบบเต็มตัว (00) ผ่านแล้ว ไม่ต้องทำใหม่ · แนบภาพตามที่เขียนไว้**ทุกครั้ง** · ภาพอยู่ในโฟลเดอร์ `echo-model/`

ทุกภาพหันซ้ายทางเดียว — ภาพหันขวาเกมพลิกให้เอง แล้วย้ายมงกุฎกับเปียกลับข้างเดิมด้วยโค้ด

เช็กก่อนใช้ทุกช่อง: หันซ้าย · มงกุฎไม่ใช่ดาว · มงกุฎกับเปียอยู่ครึ่งขวาของหัว · ตาม่วงเรียบไม่มีจุด · ตัวสูงเท่ากัน

ถ้าผิดบางช่อง สั่งต่อในแชตเดิม: `Keep the sheet exactly as it is. Redraw only cell N. Problem: ... Follow rule N.`

## 01 · ยืน + เดิน
แนบ: A-full-body.png + B-head-closeup.png
```
Create ONE sprite sheet for a 2D board game: a standing loop and a walking loop.

REFERENCES
- Image A = her full body. Copy her body, clothes, proportions and direction from it.
- Image B = close-up of the same head. Copy her crown, braid, hair and eyes from it.
Same character in every cell. This is a pose change, not a redesign.

THE 4 RULES YOU MUST NOT BREAK (check every single cell)
1. ONE DIRECTION ONLY. She faces the LEFT side of the picture in EVERY cell: face, chest and both boots, at the same angle as image A. Never draw her facing right, never from behind, never mirrored. Even when she leans, is pushed back or dodges, she still faces left. I only need left-facing art.
2. CROWN. The hair ornament is a small flat lavender CROWN: three points with a square tip on each point, one diamond in the middle, a narrow band at the bottom. Exactly like image B. It is NOT a star, NOT a flower, NOT a clip, NOT a ribbon. Every cell has the crown.
3. SIDE. Because she always faces left, the crown and the braid are always at the BACK of her head, on the right half of the picture of her head, as in image B. The lavender hair streak is to the left of the crown. This never changes, in any pose.
4. EYES. Each iris is ONE flat shape filled with the single color #BAA3F0. Nothing is drawn inside it: NO pupil, NO dot, NO highlight, NO sparkle, NO reflection, NO darker top, NO gradient. Empty flat eyes, exactly like image B.

SHEET
- Landscape, 2048x1536. Exactly 4 columns x 2 rows = 8 equal cells, 512x768 each, read left to right, top row first.
- Solid flat green background #00FF00. No shadow, no floor, no grid lines, no borders, no numbers, no text, no motion lines, no magic effects, no sparkles.
- FULL BODY in every cell, from the top of her hair to the soles of both boots. Nothing cropped.
- Same body height in every cell. Both rows use one straight invisible floor line; the boots touch it.
- Centered, with empty green space on all sides. Hair, hands and dress never cross into another cell.

ROW 1 - STANDING AND BREATHING. Pose of image A: hands folded in front, both boots flat and never moving. Only tiny changes:
  Cell 1: exactly image A.
  Cell 2: shoulders slightly raised, hair tips lifted a little.
  Cell 3: shoulders at the highest point, hair tips drift to the right.
  Cell 4: eyes closed (one blink), shoulders lowered, everything else like cell 1.

ROW 2 - WALKING to the left. Arms swing gently, hair and dress trail behind her to the right. Her upper body and head stay the same in all 4 cells; only legs, arms and dress hem change:
  Cell 5: her front leg reaches far to the left, heel touching the floor; her back leg stretches to the right, on its toes.
  Cell 6: legs close together, the back boot lifted and passing the other one.
  Cell 7: a wide step again, but the OTHER leg is now in front on the left and the first leg is behind. Change the legs only. She still faces left.
  Cell 8: legs close together, the other boot lifted and passing.

LINE ART (same as image A)
- Thin hand-drawn purple outline #A733DA, the same thickness everywhere. No black lines. Not pixel art, not chibi, not 3D.
- Flat colors only, no shading, no gradients, no glow: hair #F6F3F9, dress and fur #FDFAFE, cape, waistband, cuffs and pleats #BCA5F1, bow #794BAF, skin #FDEBE8.

CLOTHES (identical in every cell)
- Lavender cape with white fluffy trim. White ruffled collar. Dark purple bow with ONE flat lavender five-point star in the center, no gem, no metal, no shine. Two long dark purple ribbons. Lavender buttons.
- White long sleeves with ruffled lavender cuffs. Lavender waistband. Long white dress with two lavender pleats. White lace-up boots with lavender laces.
- Long wavy white hair past her waist. Nothing added, nothing removed.

BEFORE YOU FINISH, look at each cell again: crown not star? crown on the right half of her head? eyes flat and empty? face and boots pointing left? same height? If any answer is no, redraw that cell.
```

## 02 · โจมตี + โดนตี + หลบ
แนบ: A-full-body.png + B-head-closeup.png
```
Create ONE sprite sheet for a 2D board game: an attack, getting hit, and dodging.

REFERENCES
- Image A = her full body. Copy her body, clothes, proportions and direction from it.
- Image B = close-up of the same head. Copy her crown, braid, hair and eyes from it.
Same character in every cell. This is a pose change, not a redesign.

THE 4 RULES YOU MUST NOT BREAK (check every single cell)
1. ONE DIRECTION ONLY. She faces the LEFT side of the picture in EVERY cell: face, chest and both boots, at the same angle as image A. Never draw her facing right, never from behind, never mirrored. Even when she leans, is pushed back or dodges, she still faces left. I only need left-facing art.
2. CROWN. The hair ornament is a small flat lavender CROWN: three points with a square tip on each point, one diamond in the middle, a narrow band at the bottom. Exactly like image B. It is NOT a star, NOT a flower, NOT a clip, NOT a ribbon. Every cell has the crown.
3. SIDE. Because she always faces left, the crown and the braid are always at the BACK of her head, on the right half of the picture of her head, as in image B. The lavender hair streak is to the left of the crown. This never changes, in any pose.
4. EYES. Each iris is ONE flat shape filled with the single color #BAA3F0. Nothing is drawn inside it: NO pupil, NO dot, NO highlight, NO sparkle, NO reflection, NO darker top, NO gradient. Empty flat eyes, exactly like image B.

SHEET
- Landscape, 2048x1536. Exactly 4 columns x 2 rows = 8 equal cells, 512x768 each, read left to right, top row first.
- Solid flat green background #00FF00. No shadow, no floor, no grid lines, no borders, no numbers, no text, no motion lines, no magic effects, no sparkles.
- FULL BODY in every cell, from the top of her hair to the soles of both boots. Nothing cropped.
- Same body height in every cell. Both rows use one straight invisible floor line; the boots touch it.
- Centered, with empty green space on all sides. Hair, hands and dress never cross into another cell.

ROW 1 - ATTACK: one elegant SWEEP OF HER HAND that sends a slash of magic toward the left. The enemy stands to the left of the picture. Draw ONLY her body. Do NOT draw the slash, aura, light or any trail: the game adds it. Her hands are empty: no weapon, no book, no wand. Her mouth stays closed in all 4 cells. The same arm does the whole sweep.
  Cell 1: WIND-UP. Standing with her weight on the back boot. The sweeping arm is pulled across her body to the right side of the picture at waist height, palm open, fingers together. Calm focused eyes looking left.
  Cell 2: START OF THE SWEEP. One small step to the left. The arm swings forward in front of her chest, elbow bent, sleeve and cape starting to move.
  Cell 3: THE SLASH. The arm is fully stretched to the left at shoulder height, open hand with fingers together like a blade, body leaning a little to the left, other arm back for balance, hair, cape and dress swept back to the right. Sharp, clear silhouette.
  Cell 4: FOLLOW-THROUGH. The arm has finished the sweep, lowered to the left at hip height, body straight again, hair and dress settling.
  The arm never covers her face, her eyes or the crown.

ROW 2 - REACTIONS:
  Cell 5: HIT. Still facing left, pushed backward: her upper body leans back, away from the left side, both eyes shut tight, teeth clenched, arms pulled in.
  Cell 6: HIT, recovering. One hand holding her other arm, one eye open and one closed, slightly bent.
  Cell 7: DODGE. Still facing left, a light hop backward on the toes of one boot, the other boot lifted, arms out for balance, dress and hair swirling.
  Cell 8: DODGE, landed. Both boots on the floor, knees slightly bent, small confident smile.

LINE ART (same as image A)
- Thin hand-drawn purple outline #A733DA, the same thickness everywhere. No black lines. Not pixel art, not chibi, not 3D.
- Flat colors only, no shading, no gradients, no glow: hair #F6F3F9, dress and fur #FDFAFE, cape, waistband, cuffs and pleats #BCA5F1, bow #794BAF, skin #FDEBE8.

CLOTHES (identical in every cell)
- Lavender cape with white fluffy trim. White ruffled collar. Dark purple bow with ONE flat lavender five-point star in the center, no gem, no metal, no shine. Two long dark purple ribbons. Lavender buttons.
- White long sleeves with ruffled lavender cuffs. Lavender waistband. Long white dress with two lavender pleats. White lace-up boots with lavender laces.
- Long wavy white hair past her waist. Nothing added, nothing removed.

BEFORE YOU FINISH, look at each cell again: crown not star? crown on the right half of her head? eyes flat and empty? face and boots pointing left? same height? If any answer is no, redraw that cell.
```

## 03 · เปิดไดอารี่ + ล้ม + ชนะ
แนบ: A-full-body.png + B-head-closeup.png + 3-echo-diary.png (ภาพ C)
```
Create ONE sprite sheet for a 2D board game: opening her magic diary, defeat, and victory.

REFERENCES
- Image A = her full body. Copy her body, clothes, proportions and direction from it.
- Image B = close-up of the same head. Copy her crown, braid, hair and eyes from it.
- Image C = her diary: a thick purple book with gold corners and a crescent moon on the cover. Draw it small, flat and simple, with the same purple outline.
Same character in every cell. This is a pose change, not a redesign.

THE 4 RULES YOU MUST NOT BREAK (check every single cell)
1. ONE DIRECTION ONLY. She faces the LEFT side of the picture in EVERY cell: face, chest and both boots, at the same angle as image A. Never draw her facing right, never from behind, never mirrored. Even when she leans, is pushed back or dodges, she still faces left. I only need left-facing art.
2. CROWN. The hair ornament is a small flat lavender CROWN: three points with a square tip on each point, one diamond in the middle, a narrow band at the bottom. Exactly like image B. It is NOT a star, NOT a flower, NOT a clip, NOT a ribbon. Every cell has the crown.
3. SIDE. Because she always faces left, the crown and the braid are always at the BACK of her head, on the right half of the picture of her head, as in image B. The lavender hair streak is to the left of the crown. This never changes, in any pose.
4. EYES. Each iris is ONE flat shape filled with the single color #BAA3F0. Nothing is drawn inside it: NO pupil, NO dot, NO highlight, NO sparkle, NO reflection, NO darker top, NO gradient. Empty flat eyes, exactly like image B.

SHEET
- Landscape, 2048x1536. Exactly 4 columns x 2 rows = 8 equal cells, 512x768 each, read left to right, top row first.
- Solid flat green background #00FF00. No shadow, no floor, no grid lines, no borders, no numbers, no text, no motion lines, no magic effects, no sparkles.
- FULL BODY in every cell, from the top of her hair to the soles of both boots. Nothing cropped.
- Same body height in every cell. Both rows use one straight invisible floor line; the boots touch it.
- Centered, with empty green space on all sides. Hair, hands and dress never cross into another cell.

ROW 1 - THE DIARY. The book FLOATS in the air on her left side of the picture, at chest height, with a clear green gap between the book and her body. She NEVER hugs it, holds it against herself, or carries it.
  Cell 1: eyes closed, one open palm stretched to the left. The closed book floats above the palm without touching it.
  Cell 2: eyes open, looking at the book. The book has opened by itself in the air.
  Cell 3: one fingertip touches the open page. The other arm hangs down.
  Cell 4: hand lowered, gentle smile, looking forward. The closed book floats beside her.

ROW 2 - ENDINGS. No book in this row:
  Cell 5: DEFEAT. Knees giving way, one hand reaching down toward the floor, eyes closed.
  Cell 6: DEFEAT. Sitting on the floor, dress spread around her, head lowered. The crown is still visible. This cell is naturally shorter; do not enlarge her.
  Cell 7: VICTORY. Both hands together beside her cheek, happy closed eyes, bright smile.
  Cell 8: VICTORY. A graceful curtsy, holding both sides of her dress, small smile.

LINE ART (same as image A)
- Thin hand-drawn purple outline #A733DA, the same thickness everywhere. No black lines. Not pixel art, not chibi, not 3D.
- Flat colors only, no shading, no gradients, no glow: hair #F6F3F9, dress and fur #FDFAFE, cape, waistband, cuffs and pleats #BCA5F1, bow #794BAF, skin #FDEBE8.

CLOTHES (identical in every cell)
- Lavender cape with white fluffy trim. White ruffled collar. Dark purple bow with ONE flat lavender five-point star in the center, no gem, no metal, no shine. Two long dark purple ribbons. Lavender buttons.
- White long sleeves with ruffled lavender cuffs. Lavender waistband. Long white dress with two lavender pleats. White lace-up boots with lavender laces.
- Long wavy white hair past her waist. Nothing added, nothing removed.

BEFORE YOU FINISH, look at each cell again: crown not star? crown on the right half of her head? eyes flat and empty? face and boots pointing left? same height? If any answer is no, redraw that cell.
```

## 04 · ฉากเปลี่ยนร่าง
แนบ: A-full-body.png + B-head-closeup.png + 3-echo-diary.png (ภาพ C)
```
Create ONE image with 4 cut-scene drawings of the character opening her magic diary.

REFERENCES
- Image A = her full body (clothes). Image B = close-up of her head (crown, braid, eyes). Image C = her diary: a thick purple book with gold corners and a crescent moon on the cover.
Same character in every panel. This is a pose change, not a redesign.

THE 5 RULES YOU MUST NOT BREAK (check every panel)
1. ONE DIRECTION ONLY. Her head and chest face the LEFT side of the picture in every panel, at the same angle as image B. Never facing right, never mirrored.
2. CROWN. The hair ornament is a small flat lavender CROWN: three points with a square tip on each point, one diamond in the middle, a narrow band at the bottom. NOT a star, NOT a flower, NOT a clip.
3. SIDE. The crown and the braid are always on the right half of the picture of her head, as in image B.
4. EYES. Each open iris is ONE flat shape filled with #BAA3F0. NO pupil, NO dot, NO highlight, NO sparkle, NO gradient.
5. DIARY. The book always FLOATS in the air in front of her with a clear gap between the book and her body. She NEVER hugs it, never holds it, never presses it against herself.

LAYOUT
- Landscape, 2048x1536. Exactly 2 columns x 2 rows = 4 equal panels, 1024x768 each, read left to right, top row first.
- Solid flat green background #00FF00. No borders, no text, no light rays, no sparkles, no particles.
- Same camera in all 4 panels: waist-up, the same head angle as image B, same size, same position. Only her eyes, hands and the book change.

  Panel 1: eyes closed, calm. Both palms open and facing up at chest height. The closed book floats above her palms.
  Panel 2: eyes half open, looking down. The book has opened by itself, pages toward her. Her hands are on both sides of it, not touching.
  Panel 3: eyes open. One fingertip touches the open page. The other hand is lowered.
  Panel 4: head still turned left, eyes looking at the viewer, quiet smile, the hand moving away. The closed book floats beside her.

LINE ART (same as image A)
- Thin hand-drawn purple outline #A733DA, the same thickness everywhere. No black lines. Not pixel art, not chibi, not 3D.
- Flat colors only, no shading, no gradients, no glow: hair #F6F3F9, dress and fur #FDFAFE, cape, waistband, cuffs and pleats #BCA5F1, bow #794BAF, skin #FDEBE8.

CLOTHES (identical in every panel)
- Lavender cape with white fluffy trim. White ruffled collar. Dark purple bow with ONE flat lavender five-point star in the center, no gem, no metal, no shine. Two long dark purple ribbons. Lavender buttons.
- White long sleeves with ruffled lavender cuffs. Lavender waistband. Long white dress with two lavender pleats. White lace-up boots with lavender laces.
- Long wavy white hair past her waist. Nothing added, nothing removed.

BEFORE YOU FINISH, look at each panel again: crown not star? crown on the right half of her head? eyes flat and empty? book floating, not hugged? If any answer is no, redraw that panel.
```
