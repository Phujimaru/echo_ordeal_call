# Echo เต็มตัว — prompt ทั้งหมด

ภาพอ้างอิงอยู่โฟลเดอร์ `echo-model/` · ทำตามลำดับ: ได้ภาพ 0 ที่พอใจก่อน แล้วใช้ภาพนั้นเป็นภาพอ้างอิงของทุกแผ่นถัดไป

## 0. ภาพต้นแบบเต็มตัว
แนบ: 1-echo-profile.png + 2-echo-dress.png
```
Create ONE full-body standing illustration of the character. Image 1 is the main reference for her face, hair and clothes. Image 2 shows the lower part of her dress. This is the same character, not a redesign. Ignore the painted background in image 1.

POSE: standing naturally, front three-quarter view turned slightly to the viewer's left. Both feet flat on the ground. Arms relaxed: one hand resting lightly over the other in front of her waist. Calm gentle smile. Her hands are EMPTY: no book, no diary, no star, no props.

FRAMING: portrait 1024x1536. Her whole body is visible from the top of her hair to the soles of her shoes, with empty space on every side. Nothing is cropped.

SHOES (not visible in the references): simple white lace-up ankle boots with lavender laces, drawn in the same line art.

BACKGROUND: solid flat green background #00FF00. No shadow on the ground, no grid lines, no borders, no text, no effects.

STRICT - MATCH THE ORIGINAL LINE ART EXACTLY:
- Same hand-drawn thin purple outline, color #A733DA, same thickness as the reference. No black outlines. NOT pixel art, NOT chibi.
- Flat colors only. NO shading, NO gradients, NO highlights, NO glow, NO texture, NO 3D look.
- Same palette only: hair #F6F3F9, dress and fur #FDFAFE, cape and accents #BCA5F1, bow and dress lining #794BAF, skin #FDEBE8.
- Same face shape, flat lavender eyes with no pupils or shine, same small nose, same head-to-body proportions as image 1.

STRICT - KEEP THE DESIGN IDENTICAL:
- Long wavy white hair past the waist, one lavender streak in the bangs. The small crown and the braid are both on the VIEWER'S RIGHT side of her head. Never mirror them.
- Lavender shoulder cape with white fluffy trim, white ruffled high collar, lavender buttons, dark purple bow with a lavender star in the center and long ribbons.
- White long sleeves with ruffled lavender cuffs, lavender waistband, long white dress with lavender pleats and dark purple lining.
- Do not add, remove, recolor or simplify any detail.

If anything conflicts, keep the original style and design and make the pose simpler.
```

## แผ่น 1-ยืน-เดิน
แนบ: ภาพเต็มตัวที่ผ่านแล้ว
```
Create ONE sprite sheet of the character for a board game. Image 1 is her approved full-body design: copy it exactly. Same character, new poses. Not a redesign.

SHEET LAYOUT:
- One landscape image, 2048x1536. Exactly 4 columns x 2 rows = 8 equal cells, 512x768 each, read left to right.
- Solid flat green background #00FF00. No shadow on the ground, no grid lines, no borders, no text, no effects.
- One character per cell, FULL BODY from hair to shoes, centered. Same body size in all 8 cells. Her feet stand on the same invisible ground line in every cell. Empty green space around her; hair, hands and dress never touch or cross into another cell.
- Her body faces the SAME direction as image 1 (slightly toward the VIEWER'S LEFT) in every cell. Never flip her: the crown and braid stay on the viewer's right.
- Each ROW is one animation. The 4 cells are 4 moments of the same movement, so change only what moves.

ROW 1 - IDLE, standing and breathing, feet do not move:
  1: relaxed standing. 2: chest and shoulders slightly up, hair ends lift a little. 3: highest point, hair ends sway to the left. 4: lowering back, hair ends sway to the right.

ROW 2 - WALK, a graceful walk toward the VIEWER'S LEFT, the way she is facing:
  1: right foot forward, left foot back. 2: feet passing under the body. 3: left foot forward, right foot back. 4: feet passing under the body. Hair and dress flow behind her.

STRICT - MATCH THE ORIGINAL LINE ART EXACTLY:
- Same hand-drawn thin purple outline, color #A733DA, same thickness as the reference. No black outlines. NOT pixel art, NOT chibi.
- Flat colors only. NO shading, NO gradients, NO highlights, NO glow, NO texture, NO 3D look.
- Same palette only: hair #F6F3F9, dress and fur #FDFAFE, cape and accents #BCA5F1, bow and dress lining #794BAF, skin #FDEBE8.
- Same face shape, flat lavender eyes with no pupils or shine, same small nose, same head-to-body proportions as image 1.

STRICT - KEEP THE DESIGN IDENTICAL:
- Long wavy white hair past the waist, one lavender streak in the bangs. The small crown and the braid are both on the VIEWER'S RIGHT side of her head. Never mirror them.
- Lavender shoulder cape with white fluffy trim, white ruffled high collar, lavender buttons, dark purple bow with a lavender star in the center and long ribbons.
- White long sleeves with ruffled lavender cuffs, lavender waistband, long white dress with lavender pleats and dark purple lining.
- Do not add, remove, recolor or simplify any detail.

If anything conflicts, keep the original style and design and make the pose simpler.
```

## แผ่น 2-โจมตี-โดนตี-หลบ
แนบ: ภาพเต็มตัวที่ผ่านแล้ว
```
Create ONE sprite sheet of the character for a board game. Image 1 is her approved full-body design: copy it exactly. Same character, new poses. Not a redesign.

SHEET LAYOUT:
- One landscape image, 2048x1536. Exactly 4 columns x 2 rows = 8 equal cells, 512x768 each, read left to right.
- Solid flat green background #00FF00. No shadow on the ground, no grid lines, no borders, no text, no effects.
- One character per cell, FULL BODY from hair to shoes, centered. Same body size in all 8 cells. Her feet stand on the same invisible ground line in every cell. Empty green space around her; hair, hands and dress never touch or cross into another cell.
- Her body faces the SAME direction as image 1 (slightly toward the VIEWER'S LEFT) in every cell. Never flip her: the crown and braid stay on the viewer's right.
- Each ROW is one animation. The 4 cells are 4 moments of the same movement, so change only what moves.

ROW 1 - ATTACK with her voice (the sound waves are added later by the game, do NOT draw them):
  1: leaning back, eyes closed, taking a deep breath, one hand on her chest. 2: stepping forward, one hand rising beside her mouth. 3: the peak, leaning forward, mouth wide open calling out, one hand cupped beside her mouth, hair and cape blown backward, calling toward the VIEWER'S LEFT. 4: straightening up, mouth closed, hand lowering.

ROW 2 - REACTIONS, four separate poses:
  1: hit, flinching backward, eyes shut tight, arms pulled in. 2: hit, recovering, one hand on her shoulder, one eye open. 3: dodge, spinning lightly aside on one foot, dress and hair swirling. 4: dodge, landing softly, small confident smile.

STRICT - MATCH THE ORIGINAL LINE ART EXACTLY:
- Same hand-drawn thin purple outline, color #A733DA, same thickness as the reference. No black outlines. NOT pixel art, NOT chibi.
- Flat colors only. NO shading, NO gradients, NO highlights, NO glow, NO texture, NO 3D look.
- Same palette only: hair #F6F3F9, dress and fur #FDFAFE, cape and accents #BCA5F1, bow and dress lining #794BAF, skin #FDEBE8.
- Same face shape, flat lavender eyes with no pupils or shine, same small nose, same head-to-body proportions as image 1.

STRICT - KEEP THE DESIGN IDENTICAL:
- Long wavy white hair past the waist, one lavender streak in the bangs. The small crown and the braid are both on the VIEWER'S RIGHT side of her head. Never mirror them.
- Lavender shoulder cape with white fluffy trim, white ruffled high collar, lavender buttons, dark purple bow with a lavender star in the center and long ribbons.
- White long sleeves with ruffled lavender cuffs, lavender waistband, long white dress with lavender pleats and dark purple lining.
- Do not add, remove, recolor or simplify any detail.

If anything conflicts, keep the original style and design and make the pose simpler.
```

## แผ่น 3-ไดอารี่-ล้ม-ชนะ
แนบ: ภาพเต็มตัวที่ผ่านแล้ว + 3-echo-diary.png
```
Create ONE sprite sheet of the character for a board game. Image 1 is her approved full-body design: copy it exactly. Same character, new poses. Not a redesign.

SHEET LAYOUT:
- One landscape image, 2048x1536. Exactly 4 columns x 2 rows = 8 equal cells, 512x768 each, read left to right.
- Solid flat green background #00FF00. No shadow on the ground, no grid lines, no borders, no text, no effects.
- One character per cell, FULL BODY from hair to shoes, centered. Same body size in all 8 cells. Her feet stand on the same invisible ground line in every cell. Empty green space around her; hair, hands and dress never touch or cross into another cell.
- Her body faces the SAME direction as image 1 (slightly toward the VIEWER'S LEFT) in every cell. Never flip her: the crown and braid stay on the viewer's right.
- Each ROW is one animation. The 4 cells are 4 moments of the same movement, so change only what moves.
- THE DIARY: image 2 is her diary. It is a thick purple book with gold corners and a crescent moon on the cover. Draw it simply in flat colors with the same purple outline. It always FLOATS in the air in front of her at chest height. She NEVER hugs it, never holds it against her body, never carries it.

ROW 1 - OPENING THE DIARY:
  1: eyes closed, one palm held out in front of her, the closed diary floating above the palm. 2: eyes opening, the diary opens by itself in the air. 3: the open diary floats facing her, her other hand touches the page with one fingertip. 4: looking up with a soft smile, hand lowered, the diary closing by itself in the air beside her.

ROW 2 - ENDINGS, four separate poses, NO diary in this row:
  1: defeated, knees giving way, one hand reaching to the ground. 2: defeated, sitting on the ground with her dress spread around her, head down. 3: victory, both hands clasped happily near her cheek, eyes closed smiling. 4: victory, a small graceful curtsy holding the sides of her dress.

STRICT - MATCH THE ORIGINAL LINE ART EXACTLY:
- Same hand-drawn thin purple outline, color #A733DA, same thickness as the reference. No black outlines. NOT pixel art, NOT chibi.
- Flat colors only. NO shading, NO gradients, NO highlights, NO glow, NO texture, NO 3D look.
- Same palette only: hair #F6F3F9, dress and fur #FDFAFE, cape and accents #BCA5F1, bow and dress lining #794BAF, skin #FDEBE8.
- Same face shape, flat lavender eyes with no pupils or shine, same small nose, same head-to-body proportions as image 1.

STRICT - KEEP THE DESIGN IDENTICAL:
- Long wavy white hair past the waist, one lavender streak in the bangs. The small crown and the braid are both on the VIEWER'S RIGHT side of her head. Never mirror them.
- Lavender shoulder cape with white fluffy trim, white ruffled high collar, lavender buttons, dark purple bow with a lavender star in the center and long ribbons.
- White long sleeves with ruffled lavender cuffs, lavender waistband, long white dress with lavender pleats and dark purple lining.
- Do not add, remove, recolor or simplify any detail.

If anything conflicts, keep the original style and design and make the pose simpler.
```

## 4. ฉากเปลี่ยนร่าง (ไดอารี่)
แนบ: ภาพเต็มตัวที่ผ่านแล้ว + 3-echo-diary.png
```
Create ONE image containing 4 cut-scene illustrations of the character for an anime-style skill scene. Image 1 is her approved design: copy it exactly. Image 2 is her diary. Not a redesign.

LAYOUT:
- One landscape image, 2048x1536. Exactly 2 columns x 2 rows = 4 equal panels, 1024x768 each, read left to right, top to bottom.
- Solid flat green background #00FF00. No shadow on the ground, no grid lines, no borders, no text, no effects. Leave empty green space between the panels.
- Same character scale, same position and same camera in all 4 panels: waist-up, front view, centered.

THE DIARY: a thick purple book with gold corners and a crescent moon on the cover, flat colors, same purple outline. It always FLOATS in the air in front of her. She NEVER hugs it, never holds it against her body, never carries it.

PANEL 1: eyes closed, calm. Both palms open and facing up at chest height. The closed diary floats above her palms.
PANEL 2: eyes half open, looking down. The diary has opened by itself, floating, the open pages facing her. Her hands are apart on both sides of it without touching it.
PANEL 3: eyes open, focused. One fingertip gently touches the open page. The other hand is lowered.
PANEL 4: looking straight at the viewer with a quiet smile, hand lifting away. The diary is closing by itself in the air beside her.

STRICT - MATCH THE ORIGINAL LINE ART EXACTLY:
- Same hand-drawn thin purple outline, color #A733DA, same thickness as the reference. No black outlines. NOT pixel art, NOT chibi.
- Flat colors only. NO shading, NO gradients, NO highlights, NO glow, NO texture, NO 3D look.
- Same palette only: hair #F6F3F9, dress and fur #FDFAFE, cape and accents #BCA5F1, bow and dress lining #794BAF, skin #FDEBE8.
- Same face shape, flat lavender eyes with no pupils or shine, same small nose, same head-to-body proportions as image 1.

STRICT - KEEP THE DESIGN IDENTICAL:
- Long wavy white hair past the waist, one lavender streak in the bangs. The small crown and the braid are both on the VIEWER'S RIGHT side of her head. Never mirror them.
- Lavender shoulder cape with white fluffy trim, white ruffled high collar, lavender buttons, dark purple bow with a lavender star in the center and long ribbons.
- White long sleeves with ruffled lavender cuffs, lavender waistband, long white dress with lavender pleats and dark purple lining.
- Do not add, remove, recolor or simplify any detail.

If anything conflicts, keep the original style and design and make the pose simpler.
```
