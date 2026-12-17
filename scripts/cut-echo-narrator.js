// ตัด sprite เจ้าหญิง Echo ผู้บรรยาย จากแผ่นพื้นเขียว (.claude/plans/echo-narrator-src/2..4.jpg · 2000×1500 · 3 ท่า × 4 เฟรม)
//  → client/src/assets/narrator/<ท่า>.webp (ผังไฟล์ดู client/src/narrator/poses.js) · ต้องมี ffmpeg · รัน: node scripts/cut-echo-narrator.js
const fs=require('fs'),{execFileSync:X}=require('child_process'),path=require('path'),SRC=path.join(__dirname,'../.claude/plans/echo-narrator-src'),D=fs.mkdtempSync(path.join(require('os').tmpdir(),'echo-')),W=2000,C=500;
const OUT=path.join(__dirname,'../client/src/assets/narrator');fs.mkdirSync(OUT,{recursive:true});
const names={2:['sleepy','point','comfort'],3:['talk','happy','surprise'],4:['wave','excited','proud']};
const geo={2:{e:[237,148],m:[238,190]},3:{e:[237,140],m:[238,180]},4:{e:[247,133],m:[249,170]}}; // กลางตา / กลางปาก ในช่อง 500
const X0=70,BW=404,EW=124,EH=60,MW=84,MH=52,H=C+EH;
for(const n of[2,3,4]){X('ffmpeg',['-v','error','-y','-i',`${SRC}/${n}.jpg`,'-f','rawvideo','-pix_fmt','rgb24',`${D}/${n}.rgb`]);const a=fs.readFileSync(`${D}/${n}.rgb`);
 for(let r=0;r<3;r++){const cells=[0,1,2,3].map(c=>{
   const N=C*C,R=new Uint8Array(N*4),ex=new Int16Array(N),near=new Uint8Array(N).fill(9);
   for(let y=0;y<C;y++)for(let x=0;x<C;x++){const i=((r*C+y)*W+c*C+x)*3,k=y*C+x;ex[k]=y<6?255:a[i+1]-Math.max(a[i],a[i+2]);if(ex[k]>150)near[k]=0}
   for(let d=1;d<=3;d++)for(let y=1;y<C-1;y++)for(let x=1;x<C-1;x++){const k=y*C+x;if(near[k]===9&&[k-1,k+1,k-C,k+C].some(q=>near[q]===d-1))near[k]=d}
   for(let y=0;y<C;y++)for(let x=0;x<C;x++){const i=((r*C+y)*W+c*C+x)*3,k=y*C+x;let p;
    const[R0,G0,B0]=[a[i],a[i+1],a[i+2]];
    if(near[k]===0){const al=Math.max(0,(215-ex[k])/215);p=[167,51,218,y<6||al<.12?0:Math.round(al*255)]}
    else if(near[k]<=3){const e=Math.max(0,ex[k]),al=Math.min(1,1-(e-6)/240);const light=Math.min(R0,B0)>205;p=light?[R0,Math.min(G0,Math.max(R0,B0)-3),B0,255]:near[k]<=2&&Math.min(R0,B0)<190?[167,51,218,Math.round(al*255)]:[R0,Math.min(G0,(R0+B0)/2),B0,255]}
    else p=[R0,Math.min(G0,Math.max(R0,B0)),B0,255];
    if(p[3]&&Math.min(p[0],p[2])<150&&p[1]>p[0]-15&&p[2]<p[1]+50){const q=Math.max(0,1-Math.max(0,ex[k])/200);p=[167,51,218,Math.round(q*255)]}
    R.set(p,k*4)}
   // เศษลอยเล็กๆ ออก
   const seen=new Uint8Array(N);for(let k0=0;k0<N;k0++){if(seen[k0]||!R[k0*4+3])continue;const st=[k0],co=[];seen[k0]=1;while(st.length){const k=st.pop();co.push(k);for(const q of[k-1,k+1,k-C,k+C,k-C-1,k-C+1,k+C-1,k+C+1])if(q>=0&&q<N&&!seen[q]&&R[q*4+3]){seen[q]=1;st.push(q)}}if(co.length<400)for(const k of co)R[k*4+3]=0}
   return R});
  const at=(c,x,y)=>{const k=(y*C+x)*4;return[...cells[c].subarray(k,k+4)]};
  const o=Buffer.alloc(BW*H*4);const put=(x,y,p)=>o.set(p,(y*BW+x)*4);
  for(let y=0;y<C;y++)for(let x=0;x<BW;x++)put(x,y,at(0,x+X0,y));
  // กันขอบล่างของช่องที่ติดแถวถัดไป
  const patch=(c,[cx,cy],w,h,dx)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=at(c,cx-w/2+x,cy-h/2+y);const f=Math.min(1,(Math.min(x,y,w-1-x,h-1-y)+.5)/6);p[3]=Math.round(p[3]*f);put(dx+x,C+y,p)}};
  patch(1,geo[n].m,MW,MH,0);patch(2,geo[n].m,MW,MH,MW);patch(3,geo[n].e,EW,EH,MW*2);
  fs.writeFileSync(D+'/o.rgba',o);
  X('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${BW}x${H}`,'-i',D+'/o.rgba','-c:v','libwebp','-quality','88','-compression_level','6',`${OUT}/${names[n][r]}.webp`]);
 }}
