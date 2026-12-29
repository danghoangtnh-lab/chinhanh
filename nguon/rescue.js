
/* ---------- Cứu sáng ---------- */
// Độ sáng nền êm nhưng bám mép, để kéo sáng từng vùng mà không bết chi tiết và không sinh quầng
function toneMap(px,map){const w=px.width,h=px.height,n=w*h,I=new Float32Array(n),o=[0,0,0];for(let i=0;i<n;i++){lab(px.data[i*4]/255,px.data[i*4+1]/255,px.data[i*4+2]/255,o);I[i]=o[0]}
  const r=Math.max(4,Math.round(Math.max(w,h)/40)),m=box(I,w,h,r),q=box(I.map(v=>v*v),w,h,r),A=new Float32Array(n),B=new Float32Array(n);for(let i=0;i<n;i++){const v=Math.max(0,q[i]-m[i]**2);A[i]=v/(v+.006);B[i]=m[i]*(1-A[i])}
  const a=box(A,w,h,r),b=box(B,w,h,r),z=new Float32Array(n);return{w,h,T:I.map((v,i)=>clamp(a[i]*v+b[i],0,1)),M:map?.M||z,K:map?.K||z,man:!!map}}
const smooth=(x,a,b)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function lightRead(px,t,raw){ // đo mặt, nền và vùng cháy trên ảnh thu nhỏ
  const n=t.w*t.h,d=px.data,o=[0,0,0];let bl=0,bn=0,dead=0,near=0,fdead=0,L=[],sa=0,sb=0,dark=0;const asp=t.w/t.h,main=raw?.heads?.slice(0,6)||[];
  for(let y=0,i=0;y<t.h;y++)for(let x=0;x<t.w;x++,i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b);lab(r/255,g/255,b/255,o);if(lo>=251)dead++;else if(hi>=249)near++;if(t.T[i]<.32)dark++;
    if(t.M[i]<.15){bl+=o[0];bn++}
    if(t.K[i]>.5)for(let j=0;j<main.length;j++){const k=main[j];if(k.r<main[0].r*.45)continue;if(Math.hypot(((x+.5)/t.w-k.x)*asp,((y+.5)/t.h-k.y)/1.1)<k.r*.8){L.push(o[0]);if(lo>=250)fdead++;sa+=o[1];sb+=o[2];break}}}
  const m=L.length,s=L.sort((a,b)=>a-b);return{face:m>12?s[m*.55|0]:null,fdead:m?fdead/m:0,skin:m?[sa/m,sb/m]:[.035,.045],bg:bn>n*.05?bl/bn:null,dead:dead/n,near:near/n,dark:dark/n}}
const lift=(x,e)=>{const g=2**e;return g/(1+(g-1)*Math.pow(x,.8))}; // sáng sẵn thì gần như không kéo thêm, nên viền tóc không cháy
function autoLight(r){const q={up:0,hi:0,skin:r.skin};
  if(r.face!=null){if(r.face<.6){const goal=Math.min(.7,r.face+.34);let e=0;while(e<3.4){const x=r.face**3;if(Math.cbrt(x*lift(x,e))>=goal)break;e+=.05}q.up=e/3.4}}
  else if(r.dark>.35)q.up=Math.min(.55,r.dark*.6);
  const b=r.near+r.dead;if(b>.015)q.hi=clamp(.4+b,0,.7);if(r.fdead>.02)q.hi=Math.max(q.hi,.8);return q}
function rescue(src,d,w,t,q,y0=0,H=src.length/4/w,h=H){ // src: cả ảnh gốc; d: hàng y0 .. y0+h
  const o=[0,0,0],X=new Int32Array(w),FX=new Float32Array(w),e0=q.up*3.4,hi=q.hi,S=q.skin,st=Math.max(1,Math.round(Math.max(w,H)/1600));
  for(let x=0;x<w;x++){const u=clamp((x+.5)/w*t.w-.5,0,t.w-1.001);X[x]=u|0;FX[x]=u-X[x]}
  for(let y=0;y<h;y++){const Y=y0+y,v=clamp((Y+.5)/H*t.h-.5,0,t.h-1.001),r0=(v|0)*t.w,fy=v-(v|0);
    for(let x=0,i=y*w*4;x<w;x++,i+=4){const j=r0+X[x],f=FX[x],w0=(1-f)*(1-fy),w1=f*(1-fy),w2=(1-f)*fy,w3=f*fy,at=A=>A[j]*w0+A[j+1]*w1+A[j+t.w]*w2+A[j+t.w+1]*w3,s=(Y*w+x)*4;let R=src[s],G=src[s+1],B=src[s+2];
      const T=at(t.T),m=t.man?at(t.M):1-smooth(T,.2,.62);let e=e0*m;
      if(t.man)e+=e0*.22*(1-m)*(1-smooth(T,.15,.5)); // nền tối nhích nhẹ theo để người không như dán vào
      if(e>.5){ // vùng kéo mạnh thì lọc nhiễu trước: lấy trung bình hàng xóm có độ sáng gần giống
        const c=.2126*R+.7152*G+.0722*B,z=Math.min(1,(e-.5)/1);let a=1,rr=R,gg=G,bb=B;for(let p=-1;p<2;p++)for(let k=-1;k<2;k++)if(p||k){const yy=Y+p*st,xx=x+k*st;if(yy<0||yy>=H||xx<0||xx>=w)continue;const n=(yy*w+xx)*4,D=.2126*src[n]+.7152*src[n+1]+.0722*src[n+2]-c,u=1/(1+D*D/50);a+=u;rr+=src[n]*u;gg+=src[n+1]*u;bb+=src[n+2]*u}
        rr/=a;gg/=a;bb/=a;const c2=.2126*rr+.7152*gg+.0722*bb,k=(c-c2)*(1-.55*z);R+=(rr+k-R)*z;G+=(gg+k-G)*z;B+=(bb+k-B)*z}
      lab(R/255,G/255,B/255,o);let L=o[0],A=o[1],C=o[2];
      if(e>.01){const y3=L**3,g=Math.cbrt(y3*lift(Math.max(y3,(T**3)*.5),e))/(L||1),c=g*(1+.04*Math.min(2,e));L*=g;A*=c;C*=c}
      if(hi>0){const k=at(t.K),u=clamp((T-.6)/.4,0,1),b=.135*6.75*u*u*(1-u)+.03*u;L-=hi*b*(1-.45*m*(t.man?1:0));const c=1+.25*hi*u*(1-k);A*=c;C*=c;
        const z=k*hi*smooth(o[0],.9,.985);if(z>0){L-=.075*z;A+=(S[0]*.75-A)*z*.8;C+=(S[1]*.75-C)*z*.8}} // đốm cháy trên da: phủ lại màu da, không dựng lại được lỗ chân lông
      unlab(L,A,C,o);d[i]=o[0]*255+.5;d[i+1]=o[1]*255+.5;d[i+2]=o[2]*255+.5;d[i+3]=255}}}
function lightTell(r,q){const it=[],add=(k,t,w)=>it.push({k,t,w}),pc=v=>v<.01?'Dưới 1%':Math.round(v*100)+'%';let title='Ánh sáng ổn rồi',sub='Không cần cứu. Vẫn kéo tay được, hoặc chọn một filter.';
  if(r.face!=null){const gap=(r.bg??r.face)-r.face;
    if(r.face<.6){const back=gap>.12;title=back?'Ảnh bị ngược sáng':'Mặt đang bị tối';sub='Web đã kéo sáng riêng người.'+(q.hi?' Chỗ gần cháy ở nền được kéo xuống một chút.':' Nền gần như giữ nguyên.');
      if(r.face<.25)add('redo','Mặt tối đen','Kéo lên được nhưng sẽ nhiễu và bệt. Chụp lại vẫn hơn: bật flash hoặc nhờ người rọi đèn từ phía trước.');else add('fix',back?'Mặt tối hơn nền':'Mặt thiếu sáng','Lần sau chạm vào mặt trên màn hình trước khi bấm, hoặc bật flash.')}
    else add('ok','Mặt đủ sáng','');
    if(r.fdead>.02){title=r.face<.6?title:'Mặt có chỗ cháy sáng';sub='Web phủ lại màu da lên chỗ cháy cho đỡ gắt.';add('note',`${pc(r.fdead)} mặt đã cháy trắng`,'Chi tiết da ở đó mất hẳn, không app nào lấy lại được. Web chỉ phủ màu cho dịu.')}}
  else if(q.up){title='Ảnh hơi tối';sub='Web kéo sáng vùng tối lên.';add('fix','Không thấy rõ mặt','Nên web kéo sáng theo vùng tối của cả ảnh.')}
  if(r.near>.015){if(title=='Ánh sáng ổn rồi'){title='Ảnh có chỗ gần cháy';sub='Web kéo vùng sáng xuống cho rõ màu và chi tiết.'}add('fix',`${pc(r.near)} ảnh gần cháy`,'Chỗ này còn màu nên kéo lại được một phần.')}
  if(r.dead>.004)add(r.dead>.12?'redo':'note',`${pc(r.dead)} ảnh cháy trắng hẳn`,'Không còn gì để lấy lại, chỉ làm dịu được. Có ảnh RAW thì mở bằng Lightroom, may ra còn cứu thêm.');
  return{it,title,sub}}

/* ---------- Filter tự pha ---------- */
const mixP=o=>{const p={...zero(),...o};for(const k of["h","s","l"])p[k]=Array.from({length:8},(_,i)=>o[k]?.[i]||0);return p};
const FILTERS=[['Không',null,1], // [tên, thông số, mức giữ màu da, chất film]
  ['Film sạch',mixP({con:10,bl:12,hi:-20,sh:8,temp:7,sat:-5,gs:[190,12],gh:[44,14],h:{3:-12},s:{3:-15},fg:4}),.35,FILMS.sach],
  ['Film cũ',mixP({con:6,bl:30,hi:-28,sh:14,temp:14,sat:-16,gs:[185,24],gh:[42,26],h:{3:-25},s:{3:-25},fg:12}),.4,FILMS.cu],
  ['Trong trẻo',mixP({exp:.25,con:-10,hi:-30,sh:32,temp:-18,tint:5,sat:-10,vib:22,gh:[210,16],gs:[215,8],l:{1:18,2:14,3:12,5:14}}),.55],
  ['Kem sữa',mixP({exp:.15,con:-32,hi:-15,sh:26,bl:48,temp:18,sat:-28,gh:[45,32],gs:[30,20],l:{1:12,2:10}}),.45],
  ['Film ấm',mixP({con:24,bl:38,hi:-42,sh:10,temp:22,sat:-12,gs:[185,34],gh:[42,36],h:{3:-45,5:-20},s:{3:-35,5:-25},fg:9}),.45,FILMS.nhe],
  ['Rêu phim',mixP({con:24,bl:26,hi:-32,sat:-26,temp:-4,tint:-12,gs:[160,42],gh:[52,26],h:{2:25,3:40},s:{0:-15,2:-35,3:-50,5:-40},l:{3:-28},fg:8}),.55,FILMS.nhe],
  ['Hồng đào',mixP({exp:.18,con:-18,sh:14,bl:28,tint:22,temp:6,sat:-10,gh:[345,34],gs:[315,20],s:{3:-35},l:{0:12,1:12}}),.45],
  ['Đêm phố',mixP({con:38,hi:-45,sh:12,temp:-14,vib:26,gs:[222,48],gh:[32,42],s:{3:-35},h:{5:-18}}),.6],
  ['Đen trắng',mixP({sat:-100,con:32,bl:8,hi:-14,fg:13}),0]];
