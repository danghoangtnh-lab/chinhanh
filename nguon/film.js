
/* ---------- Chất film: quầng đỏ cam quanh chỗ sáng, nét mềm, màu đậm thì trầm, vùng sáng cuộn êm. Hạt để riêng ở grain.js ---------- */
const DELIN=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}),ENLIN=(()=>{const t=new Float32Array(4097);for(let i=0;i<=4096;i++){const v=i/4096*1.25;t[i]=v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055}return t})();
const FILMS={sach:{hal:.55,soft:.07,dens:1,fade:.6},cu:{hal:1.25,soft:.12,dens:1.2,fade:1.7},nhe:{hal:.45,soft:.05,dens:.7,fade:.3}};
function filmMap(d,w,h){ // bản thu nhỏ trong ánh sáng tuyến tính: ảnh mờ và quầng sáng, tính một lần cho cả ảnh
  const q=Math.min(1,720/Math.max(w,h)),W=Math.max(2,Math.round(w*q)),H=Math.max(2,Math.round(h*q)),n=W*H,c=[0,1,2].map(()=>new Float32Array(n)),k=new Float32Array(n),st=Math.max(1,Math.floor(1/q/3));
  for(let y=0;y<h;y+=st){const r=Math.min(H-1,y*q|0)*W;for(let x=0;x<w;x+=st){const j=r+Math.min(W-1,x*q|0),i=(y*w+x)*4;c[0][j]+=DELIN[d[i]];c[1][j]+=DELIN[d[i+1]];c[2][j]+=DELIN[d[i+2]];k[j]++}}
  const hot=new Float32Array(n);for(let j=0;j<n;j++){const m=k[j]||1;for(const a of c)a[j]/=m;const Y=.2126*c[0][j]+.7152*c[1][j]+.0722*c[2][j];hot[j]=clamp((Y-.45)/.5,0,1)**1.5*Y}
  const u=Math.max(W,H)/640,b2=(a,r)=>box(box(a,W,H,r),W,H,r),A=b2(hot,Math.max(1,Math.round(u))),B=b2(hot,Math.max(3,Math.round(4*u))),g=hot.map((v,j)=>clamp(.65*A[j]+.35*B[j]-.75*v,0,1)),s=c.map(a=>b2(a,Math.max(1,Math.round(2*u))));return{w:W,h:H,g,s}}
function film(d,w,h,f,amt,fm,map){if(!f||!amt)return;const hal=f.hal*amt,soft=f.soft*amt,X=new Int32Array(w),FX=new Float32Array(w),L=(1-Math.exp(-.28/.3))*.3+.72;
  for(let x=0;x<w;x++){const u=clamp((x+.5)/w*fm.w-.5,0,fm.w-1.001);X[x]=u|0;FX[x]=u-X[x]}
  const enc=v=>ENLIN[Math.min(4096,Math.max(0,v)*3276.8)|0],roll=v=>(v>.72?.72+(1-Math.exp((.72-v)/.3))*.3:v)/L,[s0,s1,s2]=fm.s;
  for(let y=0;y<h;y++){const v=clamp((y+.5)/h*fm.h-.5,0,fm.h-1.001),r=(v|0)*fm.w,fy=v-(v|0),mr=map?Math.min(map.h-1,(y+.5)/h*map.h|0)*map.w:0;
    for(let x=0,i=y*w*4;x<w;x++,i+=4){const j=r+X[x],p=FX[x],a=(1-p)*(1-fy),b=p*(1-fy),c=(1-p)*fy,e=p*fy,at=T=>T[j]*a+T[j+1]*b+T[j+fm.w]*c+T[j+fm.w+1]*e,K=map?map.K[mr+((x+.5)/w*map.w|0)]:0,z=hal*at(fm.g)*(1-.75*K);
      const R0=enc(DELIN[d[i]]*(1-soft)+at(s0)*soft+z),G0=enc(DELIN[d[i+1]]*(1-soft)+at(s1)*soft+z*.33),B0=enc(DELIN[d[i+2]]*(1-soft)+at(s2)*soft+z*.08);
      // cuộn vùng sáng theo độ sáng chung nên sắc hoa, sắc da không bị lệch
      const Y=.2126*R0+.7152*G0+.0722*B0,Y1=Y+(roll(Y)*(.965-.03*f.fade)+.03*f.fade-Y)*amt,t=Math.max(Math.abs(R0-Y),Math.abs(G0-Y),Math.abs(B0-Y)),m=Math.min(1,t/.5)*f.dens*amt*(1-.6*K),hi=clamp((Y-.7)/.3,0,1)*f.dens*amt*(1-.6*K),g=(Y>.02?Math.min(1.3,Y1/Y):1)*(1-.3*m)*(1-.3*hi),y2=Y1*(1-.1*m);
      d[i]=(y2+(R0-Y)*g)*255+.5;d[i+1]=(y2+(G0-Y)*g)*255+.5;d[i+2]=(y2+(B0-Y)*g)*255+.5}}}
