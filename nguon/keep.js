
/* ---------- Giữ màu người ---------- */
// Bản đồ người ở cỡ nhỏ: M = thuộc về người, K = da mặt, da tay. Viền bám theo mép thật trong ảnh.
function box(a,w,h,r){const t=new Float32Array(a.length),o=new Float32Array(a.length);
  for(let y=0;y<h;y++){let s=0,n=0;const q=y*w;for(let x=0;x<Math.min(r,w);x++){s+=a[q+x];n++}for(let x=0;x<w;x++){if(x+r<w){s+=a[q+x+r];n++}if(x-r-1>=0){s-=a[q+x-r-1];n--}t[q+x]=s/n}}
  for(let x=0;x<w;x++){let s=0,n=0;for(let y=0;y<Math.min(r,h);y++){s+=t[y*w+x];n++}for(let y=0;y<h;y++){if(y+r<h){s+=t[(y+r)*w+x];n++}if(y-r-1>=0){s-=t[(y-r-1)*w+x];n--}o[y*w+x]=s/n}}return o}
function keepMap(px,raw){ // px = ảnh thu nhỏ {data,width,height}
  const w=px.width,h=px.height,n=w*h,m=raw?.all;if(!m&&!raw?.heads?.length)return null;const I=new Float32Array(n),p=new Float32Array(n),S=new Float32Array(n),o=[0,0,0];
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){lab(px.data[i*4]/255,px.data[i*4+1]/255,px.data[i*4+2]/255,o);I[i]=o[0];p[i]=!m?0:m.d[Math.min(m.h-1,(y+.5)/h*m.h|0)*m.w+Math.min(m.w-1,(x+.5)/w*m.w|0)];
    const c=Math.hypot(o[1],o[2]),a=Math.atan2(o[2],o[1])/D2R;S[i]=clamp((c-.015)/.02,0,1)*clamp((48-Math.abs(a-50))/14,0,1)*clamp((o[0]-.25)/.1,0,1)}
  const r=Math.max(3,Math.round(Math.max(w,h)/70)),mul=(a,b)=>a.map((v,i)=>v*b[i]),mI=box(I,w,h,r),mp=box(p,w,h,r),cIp=box(mul(I,p),w,h,r),cII=box(mul(I,I),w,h,r),A=new Float32Array(n),B=new Float32Array(n);
  for(let i=0;i<n;i++){A[i]=(cIp[i]-mI[i]*mp[i])/(cII[i]-mI[i]**2+.0004);B[i]=mp[i]-A[i]*mI[i]}
  const a=box(A,w,h,r),b=box(B,w,h,r),M=new Float32Array(n);for(let i=0;i<n;i++){const v=clamp((a[i]*I[i]+b[i]-.2)/.6,0,1);M[i]=v*v*(3-2*v)}
  const asp=w/h;for(const k of raw.heads)for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const q=Math.hypot(((x+.5)/w-k.x)*asp/k.r,((y+.5)/h-k.y)/(k.r*1.25));if(q<1.25)S[i]=Math.max(S[i],clamp((1.25-q)/.35,0,1))}
  let K=box(S,w,h,2);for(let i=0;i<n;i++)K[i]*=M[i];
  // mọi khuôn mặt tìm được, kể cả người AI không vẽ được dáng: giữ mặt, rồi cổ và tay cùng màu da ở gần đó
  const F=new Float32Array(n);for(const k of raw.heads){const R=k.r*h,cx=k.x*w,cy=k.y*h,L=[],A=[],B=[],each=(z,f)=>{for(let y=Math.max(0,cy-z|0);y<Math.min(h,cy+z);y++)for(let x=Math.max(0,cx-z|0);x<Math.min(w,cx+z);x++)f(x,y,y*w+x)};
    const at=i=>lab(px.data[i*4]/255,px.data[i*4+1]/255,px.data[i*4+2]/255,o);each(R*.6,(x,y,i)=>{if(Math.hypot(x-cx,y-cy)<R*.6){at(i);L.push(o[0]);A.push(o[1]);B.push(o[2])}});if(!L.length)continue;const med=a=>a.sort((p,q)=>p-q)[a.length>>1],l=med(L),a=med(A),b=med(B);
    const own=M[Math.min(h-1,cy|0)*w+Math.min(w-1,cx|0)]>.5; // đã có dáng người thì bám đúng viền người, không lem ra nền
    each(R*7,(x,y,i)=>{const dx=(x-cx)/R,dy=(y-cy)/R,q=Math.hypot(dx,dy/1.25),inF=clamp((1.35-q)/.4,0,1);at(i);const d=Math.hypot((o[1]-a)/.016,(o[2]-b)/.022,(o[0]-l)/.17),like=clamp(1.7-d,0,1)*clamp((M[i]>.4?7:3.4)/2-Math.hypot(dx,dy)/2,0,1)*(dy>(M[i]>.4?-1.2:.9)?1:0);
      // trong vòng mặt vẫn chừa nền khác màu lộ ra ở mép
      const v=Math.max(inF*(q<.85?1:clamp(2.6-d*.55,.15,1)),like)*(own?M[i]:1);if(v>F[i])F[i]=v})}
  const G=box(F,w,h,1);for(let i=0;i<n;i++){K[i]=Math.max(K[i],G[i]);M[i]=Math.max(M[i],G[i])}return{w,h,M,K}}
// trộn ảnh gốc và ảnh đã chỉnh trong Oklab: da giữ gần hết màu gốc, quần áo giữ một nửa, độ sáng vẫn đi theo cảnh một phần
const keepC=(m,k,s)=>s*(.5*m+.38*k),keepL=(m,k,s)=>s*(.2*m+.35*k);
function protect(from,d,w,map,s,y0=0,H=d.length/4/w,h=H){if(!map||!s)return;const a=[0,0,0],b=[0,0,0],X=new Int32Array(w),FX=new Float32Array(w);
  for(let x=0;x<w;x++){const u=clamp((x+.5)/w*map.w-.5,0,map.w-1.001);X[x]=u|0;FX[x]=u-X[x]}
  for(let y=0;y<h;y++){const v=clamp((y0+y+.5)/H*map.h-.5,0,map.h-1.001),r=(v|0)*map.w,fy=v-(v|0);
    for(let x=0,i=y*w*4;x<w;x++,i+=4){const j=r+X[x],f=FX[x],w0=(1-f)*(1-fy),w1=f*(1-fy),w2=(1-f)*fy,w3=f*fy,at=T=>T[j]*w0+T[j+1]*w1+T[j+map.w]*w2+T[j+map.w+1]*w3,m=at(map.M);if(m<.004)continue;
      const k=at(map.K),c=keepC(m,k,s),l=keepL(m,k,s);lab(from[i]/255,from[i+1]/255,from[i+2]/255,a);lab(d[i]/255,d[i+1]/255,d[i+2]/255,b);
      unlab(b[0]+(a[0]-b[0])*l,b[1]+(a[1]-b[1])*c,b[2]+(a[2]-b[2])*c,b);d[i]=b[0]*255;d[i+1]=b[1]*255;d[i+2]=b[2]*255}}}
function keepS(S,map,w,h){ // cùng phép trộn, cho bộ điểm mẫu dùng khi tính
  if(!map)return null;const M=new Float32Array(S.n),K=new Float32Array(S.n);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const j=Math.min(map.h-1,(y+.5)/h*map.h|0)*map.w+Math.min(map.w-1,(x+.5)/w*map.w|0);M[i]=map.M[j];K[i]=map.K[j]}return{M,K}}
function mixS(S,g,s){if(!S.keep||!s)return g;const{M,K}=S.keep;for(let i=0;i<S.n;i++){if(M[i]<.004)continue;const c=keepC(M[i],K[i],s),l=keepL(M[i],K[i],s);g.L[i]+=(S.L[i]-g.L[i])*l;g.A[i]+=(S.A[i]-g.A[i])*c;g.B[i]+=(S.B[i]-g.B[i])*c}return g}
