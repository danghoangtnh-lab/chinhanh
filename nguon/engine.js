// Bộ máy màu: mô phỏng thanh trượt Lightroom, so hai ảnh, tìm thông số, xuất preset.
const BANDS=[['Red','Đỏ',29],['Orange','Cam',58],['Yellow','Vàng',104],['Green','Lục',143],['Aqua','Ngọc lam',195],['Blue','Lam',258],['Purple','Tím',302],['Magenta','Hồng tím',343]];
const CX=[0,64,128,192,255],D2R=Math.PI/180;
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const zero=()=>({exp:0,con:0,hi:0,sh:0,wh:0,bl:0,temp:0,tint:0,vib:0,sat:0,cv:[0,0,0,0,0],gs:[0,0],gm:[0,0],gh:[0,0],h:Array(8).fill(0),s:Array(8).fill(0),l:Array(8).fill(0),sharp:0,fg:0,fs:25,fr:50});
const LIN=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/1024;LIN[i]=x<=.04045?x/12.92:((x+.055)/1.055)**2.4}
const toLin=x=>{x=clamp(x,0,1)*1024;const i=x|0;return i>1023?1:LIN[i]+(LIN[i+1]-LIN[i])*(x-i)};
const toGam=x=>x<=0?0:x>=1?1:x<=.0031308?x*12.92:1.055*Math.pow(x,1/2.4)-.055;
function lab(r,g,b,o){ // gamma sRGB -> Oklab
  r=toLin(r);g=toLin(g);b=toLin(b);
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  o[0]=.2104542553*l+.793617785*m-.0040720468*s;o[1]=1.9779984951*l-2.428592205*m+.4505937099*s;o[2]=.0259040371*l+.7827717662*m-.808675766*s;
}
function unlab(L,a,b,o){
  const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
  o[0]=toGam(4.0767416621*l-3.3077115913*m+.2309699292*s);o[1]=toGam(-1.2684380046*l+2.6097574011*m-.3413193965*s);o[2]=toGam(-.0041960863*l-.7034186147*m+1.707614701*s);
}
// Hướng màu trên vòng Color Grading (góc kiểu HSV) đổi sang Oklab, chuẩn hoá độ dài 1
const WHEEL=(()=>{const t=[],o=[0,0,0];for(let h=0;h<=360;h++){const f=n=>{const k=(n+h/60)%6;return 1-Math.max(0,Math.min(k,4-k,1))};lab(f(5),f(3),f(1),o);const c=Math.hypot(o[1],o[2]);t.push([o[1]/c,o[2]/c])}return t})();
const cgVec=([h,s])=>{const v=WHEEL[Math.round(((h%360)+360)%360)];return[v[0]*s*.0011,v[1]*s*.0011]};
function spline(ys){ // đường cong đi qua 5 điểm, không gợn
  const n=5,d=[],m=[];for(let i=0;i<n-1;i++)d.push((ys[i+1]-ys[i])/(CX[i+1]-CX[i]));
  m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  return x=>{let i=0;while(i<n-2&&x>CX[i+1])i++;const w=CX[i+1]-CX[i],t=(x-CX[i])/w,u=1-t;
    return ys[i]*(1+2*t)*u*u+m[i]*w*t*u*u+ys[i+1]*t*t*(3-2*t)-m[i+1]*w*t*t*u}}
const curveY=p=>p.cv.map((v,i)=>clamp(CX[i]+v,0,255));
function toneTable(p){
  const T=new Float32Array(1025),g=2**(p.exp/2.2),sp=spline(curveY(p));let prev=0;
  for(let i=0;i<1025;i++){let x=i/1024;x=g>1?x*g/(1+(g-1)*x*x*.7):x*g;x=Math.min(x,1);
    const u=1-x;
    let y=x+p.con/100*2*x*u*(x-.5)+p.hi/100*.13*6.75*x*x*u+p.sh/100*.15*6.75*x*u*u+p.wh/100*.12*x**4+p.bl/100*.1*u**4;
    y=sp(clamp(y,0,1)*255)/255;prev=Math.max(prev,clamp(y,0,1));T[i]=prev}
  return T}
function makeColor(p){
  const T=toneTable(p),k=1/2.2,wr=2**(.45*p.temp/100+.18*p.tint/100),wg=2**(-.36*p.tint/100),wb=2**(-.9*p.temp/100+.18*p.tint/100);
  const n=1/(.2126*wr+.7152*wg+.0722*wb),gr=(wr*n)**k,gg=(wg*n)**k,gb=(wb*n)**k;
  const tone=x=>{x=x>=1?1024:x*1024;const i=x|0;return i>1023?T[1024]:T[i]+(T[i+1]-T[i])*(x-i)};
  const S=cgVec(p.gs),M=cgVec(p.gm),H=cgVec(p.gh),sat=1+p.sat/100,vib=p.vib/100*.8,o=[0,0,0];
  const col=S.some(Boolean)||M.some(Boolean)||H.some(Boolean),C0=BANDS.map(b=>b[2]);
  return(r,g,b,out)=>{ // vào/ra gamma 0..1; out[3..5] = Oklab
    r=Math.min(1,r*gr);g=Math.min(1,g*gg);b=Math.min(1,b*gb);
    const hi=Math.max(r,g,b),lo=Math.min(r,g,b),th=tone(hi),tl=tone(lo),q=hi>lo?(th-tl)/(hi-lo):0; // giữ sắc độ như RGBTone của DNG
    lab(tl+(r-lo)*q,tl+(g-lo)*q,tl+(b-lo)*q,o);
    let L=o[0],A=o[1],B=o[2],C=Math.hypot(A,B);
    if(C>.002){
      let h=Math.atan2(B,A)/D2R;if(h<C0[0])h+=360;
      let i=7;while(i>0&&h<C0[i])i--;const j=(i+1)&7,w=i==7?C0[0]+360-C0[7]:C0[j]-C0[i],t=(h-C0[i])/w,u=1-t,gate=C<.05?C/.05:1;
      h+=(p.h[i]*u+p.h[j]*t)*.3*gate;
      L+=(p.l[i]*u+p.l[j]*t)*.0016*Math.min(1,C/.13);
      let c=C*sat*(1+(p.s[i]*u+p.s[j]*t)/100*gate);
      const skin=vib>0?1-.45*Math.max(0,1-Math.abs(h-58)/32):1;c*=1+vib*Math.max(0,1-C/.24)*skin;
      c=Math.max(0,c);A=c*Math.cos(h*D2R);B=c*Math.sin(h*D2R)}
    if(col){const s0=clamp(1-L/.62,0,1),h0=clamp((L-.45)/.55,0,1),a=s0*s0*(3-2*s0),z=h0*h0*(3-2*h0),m=Math.max(0,1-a-z),e=Math.min(1,L/.12)*Math.min(1,Math.max(0,1-L)/.06+.25);
      A+=(S[0]*a+M[0]*m+H[0]*z)*e;B+=(S[1]*a+M[1]*m+H[1]*z)*e}
    unlab(L,A,B,out);out[3]=L;out[4]=A;out[5]=B}}
const N=33;
function bake(p){const f=makeColor(p),t=new Float32Array(N*N*N*3),o=new Float64Array(6);let i=0;
  for(let b=0;b<N;b++)for(let g=0;g<N;g++)for(let r=0;r<N;r++){f(r/32,g/32,b/32,o);t[i++]=o[0]*255;t[i++]=o[1]*255;t[i++]=o[2]*255}return t}
const AX=Array.from({length:256},(_,i)=>Math.min(31,i*32/255|0)),FR=AX.map((a,i)=>i*32/255-a);
function applyLut(t,src,dst,from=0,to=src.length){
  for(let i=from;i<to;i+=4){const r=src[i],g=src[i+1],b=src[i+2],x=FR[r],y=FR[g],z=FR[b],k=(AX[r]+N*(AX[g]+N*AX[b]))*3;
    // nội suy tứ diện: xám vẫn giữ xám
    let p,q,w1,w2,w3;const X=3,Y=3*N,Z=3*N*N;
    if(x>=y){if(y>=z){p=X;q=X+Y;w1=x;w2=y;w3=z}else if(x>=z){p=X;q=X+Z;w1=x;w2=z;w3=y}else{p=Z;q=X+Z;w1=z;w2=x;w3=y}}
    else{if(z>=y){p=Z;q=Y+Z;w1=z;w2=y;w3=x}else if(z>=x){p=Y;q=Y+Z;w1=y;w2=z;w3=x}else{p=Y;q=X+Y;w1=y;w2=x;w3=z}}
    const e=k+X+Y+Z,w0=1-w1;w1-=w2;w2-=w3;
    dst[i]=t[k]*w0+t[k+p]*w1+t[k+q]*w2+t[e]*w3;dst[i+1]=t[k+1]*w0+t[k+p+1]*w1+t[k+q+1]*w2+t[e+1]*w3;dst[i+2]=t[k+2]*w0+t[k+p+2]*w1+t[k+q+2]*w2+t[e+2]*w3;dst[i+3]=255}}
function sharpen(d,w,h,amt){ // unsharp trên độ sáng, bán kính ~1px, chừa vùng phẳng để không nổi hạt
  const n=w*h,Y=new Uint8ClampedArray(n);for(let i=0,j=0;i<n;i++,j+=4)Y[i]=.2126*d[j]+.7152*d[j+1]+.0722*d[j+2]+.5;
  const k=amt/100*1.3;
  for(let y=1;y<h-1;y++)for(let x=1,i=y*w+1;x<w-1;x++,i++){const bl=(4*Y[i]+2*(Y[i-1]+Y[i+1]+Y[i-w]+Y[i+w])+Y[i-w-1]+Y[i-w+1]+Y[i+w-1]+Y[i+w+1])/16;
    let v=Y[i]-bl;const a=Math.abs(v);if(a<1)continue;v=clamp(v*k*Math.min(1,a/4),-28,28);const j=i*4;d[j]+=v;d[j+1]+=v;d[j+2]+=v}}

/* ---------- Đo ảnh ---------- */
const QS=[.01,.05,.1,.2,.3,.4,.5,.6,.7,.8,.9,.95,.99],CQ=[.3,.5,.75,.9,.97];
function sample(px){const n=px.length/4,s={n,rgb:new Float32Array(n*3),L:new Float32Array(n),A:new Float32Array(n),B:new Float32Array(n)},o=[0,0,0];
  for(let i=0;i<n;i++){const r=px[i*4]/255,g=px[i*4+1]/255,b=px[i*4+2]/255;s.rgb.set([r,g,b],i*3);lab(r,g,b,o);s.L[i]=o[0];s.A[i]=o[1];s.B[i]=o[2]}
  s.w=neutral(s);return s}
const neutral=s=>s.L.map((_,i)=>1/(1+(s.A[i]**2+s.B[i]**2)/.0036)); // điểm càng gần xám càng nói đúng ám màu
const sorted=a=>Float32Array.from(a).sort(),qt=(a,q)=>{const x=q*(a.length-1),i=x|0;return a[i]+((a[i+1]??a[i])-a[i])*(x-i)};
function stats(s,w=s.w){const{L,A,B,n}=s,ls=sorted(L),C=new Float32Array(n);for(let i=0;i<n;i++)C[i]=Math.hypot(A[i],B[i]);const cs=sorted(C);
  const q1=qt(ls,.33),q2=qt(ls,.67),z=[0,1,2].map(()=>[0,0,0,0,0,0]),hb=BANDS.map(()=>[0,0,0,0,0]);
  for(let i=0;i<n;i++){const lo=clamp((q1-L[i])/.06+.5,0,1),hi=clamp((L[i]-q2)/.06+.5,0,1),W=[lo,Math.max(0,1-lo-hi),hi];
    for(let k=0;k<3;k++){const u=W[k],v=u*w[i],t=z[k];t[0]+=v;t[1]+=v*A[i];t[2]+=v*B[i];t[3]+=u;t[4]+=u*A[i];t[5]+=u*B[i]}
    const c=C[i];if(c>.03){let h=Math.atan2(B[i],A[i])/D2R;if(h<29)h+=360;let j=7;while(j>0&&h<BANDS[j][2])j--;const e=(j+1)&7,W2=(j==7?389:BANDS[e][2])-BANDS[j][2],t=(h-BANDS[j][2])/W2,m=Math.min(1,(c-.03)/.03);
      for(const[b,v]of[[j,m*(1-t)],[e,m*t]]){const T=hb[b];T[0]+=v;T[1]+=v*A[i];T[2]+=v*B[i];T[3]+=v*L[i];T[4]+=v*c}}}
  return{q:QS.map(x=>qt(ls,x)),c:CQ.map(x=>qt(cs,x)),
    z:z.map(t=>({a:t[1]/(t[0]||1),b:t[2]/(t[0]||1),conf:t[0]/(t[3]||1),A:t[4]/(t[3]||1),B:t[5]/(t[3]||1)})),
    hb:hb.map(t=>({m:t[0]/n,a:t[1]/(t[0]||1),b:t[2]/(t[0]||1),L:t[3]/(t[0]||1),c:t[4]/(t[0]||1)}))}}
function residual(c,r,out){let k=0;
  for(let i=0;i<QS.length;i++)out[k++]=(c.q[i]-r.q[i])*7;
  for(let i=0;i<CQ.length;i++)out[k++]=(c.c[i]-r.c[i])*18;
  for(let i=0;i<3;i++){const x=c.z[i],y=r.z[i],w=34*Math.sqrt(y.conf);out[k++]=(x.a-y.a)*w;out[k++]=(x.b-y.b)*w;out[k++]=(x.A-y.A)*7;out[k++]=(x.B-y.B)*7}
  for(let i=0;i<8;i++){const x=c.hb[i],y=r.hb[i],w=Math.sqrt(clamp(Math.min(x.m,y.m)-.012,0,.25))*2;
    out[k++]=(x.a-y.a)*w*14;out[k++]=(x.b-y.b)*w*14;out[k++]=(x.L-y.L)*w*3}
  return k}
const dist=(c,r)=>{const o=[],k=residual(c,r,o);let s=0;for(let i=0;i<k;i++)s+=o[i]**2;return Math.sqrt(s)};
// Điểm giống mẫu 0..100, tự đặt: so độ sáng, độ rực, ám màu và từng dải màu, không so bố cục
const likePct=(c,r)=>Math.round(100*Math.exp(-((dist(c,r)/4)**1.3)));
function regrade(src,p){const f=makeColor(p),o=new Float64Array(6),n=src.n,s={n,L:new Float32Array(n),A:new Float32Array(n),B:new Float32Array(n)};
  for(let i=0;i<n;i++){f(src.rgb[i*3],src.rgb[i*3+1],src.rgb[i*3+2],o);lab(o[0],o[1],o[2],o);s.L[i]=o[0];s.A[i]=o[1];s.B[i]=o[2]}return s}

/* ---------- Tìm thông số (Levenberg–Marquardt) ---------- */
// [khoá, chỉ số, bước chia, giới hạn, độ phạt khi rời 0]
const SPEC=[['exp',,1,1.9,.22],['con',,50,58,.22],['hi',,60,100,.19],['sh',,60,90,.19],['wh',,60,60,.55],['bl',,60,60,.44],['temp',,40,58,.19],['tint',,40,28,.25],['vib',,50,52,.19],['sat',,50,[-100,39],.19],
  ...[0,1,2,3,4].map(i=>['cv',i,25,[45,26,26,26,39][i],i%4?.5:.28]),
  ...['gs','gm','gh'].flatMap(k=>[[k,0,30,36,.22],[k,1,30,36,.22]]),
  ...[0,1,2,3,4,5,6,7].flatMap(i=>[['h',i,40,i==1?12:55,.25],['s',i,40,i==1?32:58,.22],['l',i,40,i==1?23:45,.28]])];
const LIM=SPEC.map(([,,s,m])=>Array.isArray(m)?[m[0]/s,m[1]/s]:[-m/s,m/s]);
function unpack(v){const p=zero(),xy={gs:[0,0],gm:[0,0],gh:[0,0]};
  SPEC.forEach(([k,i,sc],j)=>{const x=v[j]*sc;if(xy[k])xy[k][i]=x;else if(i==null)p[k]=x;else p[k][i]=x});
  for(const k in xy){const[x,y]=xy[k];p[k]=[(Math.atan2(y,x)/D2R+360)%360,Math.hypot(x,y)]}return p}
function tidy(p){const r=Math.round,o={...p};for(const k of['con','hi','sh','wh','bl','temp','tint','vib','sat','sharp'])o[k]=r(p[k])||0;
  o.exp=r(p.exp*20)/20||0;for(const k of['cv','h','s','l'])o[k]=p[k].map(x=>r(x)||0);for(const k of['gs','gm','gh'])o[k]=r(p[k][1])?[r(p[k][0])%360,r(p[k][1])]:[0,0];return o}
function solve(M,y){const n=y.length;for(let i=0;i<n;i++){const d=M[i][i];for(let j=i+1;j<n;j++){const f=M[j][i]/d;if(f){for(let k=i;k<n;k++)M[j][k]-=f*M[i][k];y[j]-=f*y[i]}}}
  for(let i=n-1;i>=0;i--){for(let k=i+1;k<n;k++)y[i]-=M[i][k]*y[k];y[i]/=M[i][i]}return y}
// Điểm ảnh có màu giống da người. Chỉ đoán theo màu, nên gỗ hay cát cũng có thể dính.
const skinW=s=>s.L.map((L,i)=>{const c=Math.hypot(s.A[i],s.B[i]),h=Math.atan2(s.B[i],s.A[i])/D2R;return Math.max(0,1-Math.abs(h-55)/28)*clamp((c-.025)/.02,0,1)*clamp((.17-c)/.03,0,1)*clamp((L-.35)/.1,0,1)});
function skinMean(s,w){let m=0,L=0,a=0,b=0;for(let i=0;i<s.n;i++){m+=w[i];L+=w[i]*s.L[i];a+=w[i]*s.A[i];b+=w[i]*s.B[i]}return m?[L/m,a/m,b/m,m/s.n]:[0,0,0,0]}
async function fit(src,ref,tick=async()=>{},keep=false,hold=0){ // hold: mức giữ màu người khi đã có bản đồ người
  const P=SPEC.length,v=new Float64Array(P),R=stats(ref),w=src.w,sk=src.skin||skinW(src),bins=keep&&skinMean(src,sk)[3]>(src.skin?.001:.05)?[[0,.6],[.6,.74],[.74,.84],[.84,2]].map(([x,y])=>{const sw=sk.map((v,i)=>src.L[i]>=x&&src.L[i]<y?v:0),k0=skinMean(src,sw);return{sw,k0,kw:Math.min(1,Math.sqrt(k0[3]/.03))*(x?1:.6)}}).filter(b=>b.k0[3]>.0008):[];
  const evalAt=v=>{const o=[],g=regrade(src,unpack(v)),bw=hold&&src.keep?.3:1;const ks=bins.map(b=>skinMean(g,b.sw)),s=stats(mixS(src,g,hold),w);residual(s,R,o);let z=0;for(const{sw,k0,kw}of bins){const k=ks[z++],q=kw*bw;o.push((k[1]-k0[1])*q*45,(k[2]-k0[2])*q*45,(k[0]-k0[0])*q*8)}for(let j=0;j<P;j++)o.push(v[j]*SPEC[j][4]);return o};
  const cost=r=>r.reduce((a,x)=>a+x*x,0);let r=evalAt(v),c=cost(r),mu=.05;const free0=SPEC.map((_,j)=>j<10);
  for(let it=0;it<14;it++){
    const act=SPEC.map((_,j)=>j).filter(j=>it>3||free0[j]),J=[];
    for(const j of act){const e=v[j]>0?-.12:.12,u=v.slice();u[j]+=e;const q=evalAt(u);J.push(q.map((x,i)=>(x-r[i])/e))}
    const M0=J.map(a=>J.map(b=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s})),g=J.map(a=>{let s=0;for(let i=0;i<a.length;i++)s-=a[i]*r[i];return s});
    let ok=false,gain=0;for(let t=0;t<5&&!ok;t++){const d=solve(M0.map((row,i)=>row.map((x,k)=>i==k?x+mu*(1+x):x)),g.slice()),u=v.slice();
      act.forEach((j,i)=>{u[j]=clamp(u[j]+clamp(d[i],-.8,.8),LIM[j][0],LIM[j][1])});const q=evalAt(u),cc=cost(q);
      if(cc<c){gain=(c-cc)/c;v.set(u);r=q;c=cc;mu=Math.max(1e-3,mu/3);ok=true}else mu*=5}
    await tick((it+1)/14);if(it>4&&(!ok||gain<.004))break;if(!ok)mu=.05}
  return tidy(unpack(v))}

const scaleP=(p,k)=>tidy({...p,exp:p.exp*k,...Object.fromEntries(['con','hi','sh','wh','bl','temp','tint','vib','sat'].map(x=>[x,p[x]*k])),cv:p.cv.map(x=>x*k),h:p.h.map(x=>x*k),s:p.s.map(x=>x*k),l:p.l.map(x=>x*k),gs:[p.gs[0],p.gs[1]*k],gm:[p.gm[0],p.gm[1]*k],gh:[p.gh[0],p.gh[1]*k]});

/* ---------- Preset .xmp ---------- */
const sg=v=>(v>0?'+':'')+v;
function xmp(p,name){
  const at={PresetType:'Normal',Cluster:'',UUID:[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase(),
    SupportsAmount2:'True',SupportsAmount:'True',SupportsColor:'True',SupportsMonochrome:'True',SupportsHighDynamicRange:'True',SupportsNormalDynamicRange:'True',SupportsSceneReferred:'True',SupportsOutputReferred:'True',
    CameraModelRestriction:'',Copyright:'',ContactInfo:'',Version:'15.4',ProcessVersion:'11.0',
    IncrementalTemperature:sg(p.temp),IncrementalTint:sg(p.tint),
    Exposure2012:sg(p.exp.toFixed(2)*1?p.exp.toFixed(2):'0.00'),Contrast2012:sg(p.con),Highlights2012:sg(p.hi),Shadows2012:sg(p.sh),Whites2012:sg(p.wh),Blacks2012:sg(p.bl),Vibrance:sg(p.vib),Saturation:sg(p.sat)};
  if(p.temp||p.tint)at.WhiteBalance='Custom';else{delete at.IncrementalTemperature;delete at.IncrementalTint}
  if(p.exp>0)at.Exposure2012='+'+p.exp.toFixed(2);
  BANDS.forEach(([n],i)=>{at['HueAdjustment'+n]=sg(p.h[i]);at['SaturationAdjustment'+n]=sg(p.s[i]);at['LuminanceAdjustment'+n]=sg(p.l[i])});
  Object.assign(at,{SplitToningShadowHue:p.gs[0],SplitToningShadowSaturation:p.gs[1],SplitToningHighlightHue:p.gh[0],SplitToningHighlightSaturation:p.gh[1],SplitToningBalance:0,
    ColorGradeMidtoneHue:p.gm[0],ColorGradeMidtoneSat:p.gm[1],ColorGradeShadowLum:0,ColorGradeMidtoneLum:0,ColorGradeHighlightLum:0,ColorGradeBlending:50,ColorGradeGlobalHue:0,ColorGradeGlobalSat:0,ColorGradeGlobalLum:0,
    ToneCurveName2012:'Custom'});
  if(p.sharp)Object.assign(at,{Sharpness:p.sharp,SharpenRadius:'+1.0',SharpenDetail:25,SharpenEdgeMasking:20});
  if(p.fg)Object.assign(at,{GrainAmount:p.fg,GrainSize:p.fs,GrainFrequency:p.fr});
  at.HasSettings='True';
  const alt=(t,s)=>`   <crs:${t}>\n    <rdf:Alt>\n     <rdf:li xml:lang="x-default">${s}</rdf:li>\n    </rdf:Alt>\n   </crs:${t}>\n`;
  const nm=name.replace(/[&<>"]/g,'');
  return`<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Adobe XMP Core 7.0-c000 1.000000, 0000/00/00-00:00:00">\n <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">\n  <rdf:Description rdf:about=""\n    xmlns:crs="http://ns.adobe.com/camera-raw-settings/1.0/"\n${Object.entries(at).map(([k,v])=>`   crs:${k}="${v}"`).join('\n')}>\n${alt('Name',nm)}${alt('ShortName','')}${alt('SortName','')}${alt('Group','Chép màu')}${alt('Description','')}   <crs:ToneCurvePV2012>\n    <rdf:Seq>\n${curveY(p).map((y,i)=>`     <rdf:li>${CX[i]}, ${y}</rdf:li>`).join('\n')}\n    </rdf:Seq>\n   </crs:ToneCurvePV2012>\n  </rdf:Description>\n </rdf:RDF>\n</x:xmpmeta>\n`}
function zip(name,text){ // zip một tệp, không nén
  const e=new TextEncoder,d=e.encode(text),n=e.encode(name);let c=~0;for(const b of d){c^=b;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xEDB88320:0)}c=~c>>>0;
  const u=(v,k)=>Array.from({length:k},(_,i)=>v>>>8*i&255),h=[...u(20,2),...u(0x800,2),0,0,0,0,...u(0x5C21,2),...u(c,4),...u(d.length,4),...u(d.length,4),...u(n.length,2),0,0];
  const a=[80,75,3,4,...h,...n,...d],b=[80,75,1,2,20,0,...h,0,0,0,0,0,0,0,0,0,0,0,0,0,0,...n].slice(0,46+n.length);
  return new Uint8Array([...a,...b,80,75,5,6,0,0,0,0,1,0,1,0,...u(b.length,4),...u(a.length,4),0,0])}

/* ---------- Góp ý từ số đo ---------- */
function castName(a,b){if(Math.hypot(a,b)<.012)return null;let h=(Math.atan2(b,a)/D2R+360)%360;
  return h<20?'hồng':h<45?'đỏ cam':h<80?'cam':h<112?'vàng':h<130?'vàng lục':h<165?'xanh lá':h<225?'xanh teal':h<275?'xanh lam':h<320?'tím':'hồng tím'}
function advice(src,ref,out,mp){const s=stats(src),r=stats(ref),o=stats(out,src.w),look=[],warn=[],tip=[],q=i=>r.q[i];
  const mid=q(6),con=q(11)-q(1);
  look.push(`${mid<.38?'Tông tối':mid<.55?'Tông hơi trầm':mid<.74?'Độ sáng vừa':'Tông sáng, thoáng'}, tương phản ${con<.45?'thấp':con<.68?'vừa':'cao'}${q(0)>.2?', vùng đen được nâng lên nên nhìn bạc như phim':q(0)<.06?', vùng đen sâu':''}.`);
  const cs=[0,1,2].map(i=>castName(r.z[i].a,r.z[i].b)),nm=['vùng tối','vùng trung','vùng sáng'],g=cs.map((c,i)=>c&&`${nm[i]} ngả ${c}`).filter(Boolean);
  const bw=r.c[4]<.02;
  look.push(bw?'Đây là ảnh gần như đen trắng.':g.length?`Ám màu: ${g.join(', ')}.`:'Gần như không ám màu, trắng ra trắng.');
  const top=r.hb.map((x,i)=>[x.m,i]).filter(x=>x[0]>.05).sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>BANDS[x[1]][1].toLowerCase());
  if(top.length&&!bw)look.push(`Màu chiếm nhiều nhất: ${top.join(', ')}. Độ rực ${r.c[3]<.07?'nhạt':r.c[3]<.15?'vừa':'mạnh'}.`);
  const miss=r.hb.map((x,i)=>x.m>.08&&s.hb[i].m<.015&&![7,1].some(d=>s.hb[(i+d)&7].m>.03)?BANDS[i][1].toLowerCase():0).filter(Boolean);
  if(miss.length&&!bw)warn.push(`Ảnh mẫu có nhiều màu ${miss.join(', ')} còn ảnh của bạn gần như không có. Thanh trượt chỉ đổi được màu đang có, nên phần này sẽ không giống.`);
  const dL=s.q[6]-r.q[6];
  if(dL<-.2)warn.push('Ảnh của bạn tối hơn mẫu nhiều. Kéo sáng lên sẽ lộ hạt nhiễu, nhất là ảnh chụp bằng điện thoại.');
  if(dL>.2)warn.push('Ảnh của bạn sáng hơn mẫu nhiều. Kéo tối xuống thì ra tông tối, nhưng không ra được ánh sáng chiều hay đêm như ảnh mẫu.');
  if(s.q[10]>.985)warn.push('Vùng sáng nhất trong ảnh của bạn đã cháy trắng. Chi tiết ở đó mất rồi, chỉnh màu không lấy lại được.');
  if(s.q[2]<.08&&r.q[2]>.18)warn.push('Vùng tối của bạn bị bết đen, nâng lên sẽ ra mảng xám chứ không ra chi tiết.');
  if(s.c[4]<.02&&!bw)warn.push('Ảnh của bạn là ảnh đen trắng nên không thể kéo ra màu như mẫu.');
  if(mp&&mp<1.5)warn.push(`Ảnh của bạn chỉ ${mp.toFixed(1).replace('.',',')} MP, có thể là ảnh đã bị nén qua mạng. Dùng file gốc sẽ nét hơn hẳn.`);
  const cc=s.q[11]-s.q[1];
  if(con-cc>.2)tip.push('Mẫu có tương phản ánh sáng mạnh hơn. Lần sau chụp nắng xiên hoặc ngược sáng nhẹ, đừng chụp trời âm u.');
  if(cc-con>.2)tip.push('Mẫu có ánh sáng dịu hơn. Lần sau chụp trong bóng râm hoặc lúc trời nhiều mây.');
  if(dL>.2)tip.push('Muốn giống hơn nữa thì chụp lúc trời tối dần và giảm sáng khoảng 1 stop ngay khi chụp.');
  if(miss.length&&!bw)tip.push(`Chọn cảnh, quần áo hoặc đạo cụ có màu ${miss[0]}. Màu có sẵn trong cảnh ăn đứt màu kéo bằng phần mềm.`);
  if(s.hb[1].m>.08)tip.push('Nếu ảnh có người, nhìn kỹ da mặt. Da bị cam hoặc xanh quá thì giảm Độ mạnh, hoặc chỉnh riêng dòng Orange.');
  const d0=dist(s,r),d1=dist(o,r);
  return{look,warn,tip,d0,d1,gain:clamp(Math.round((1-d1/d0)*100),0,99)}}

/* ---------- Dạy chỉnh từng bước ---------- */
const STEPS=[
 {n:'Sáng tối',k:['exp','con','hi','sh','wh','bl'],tip:'Nheo mắt nhìn hai ảnh. Khi mờ chi tiết, bạn chỉ còn thấy mảng sáng và mảng tối. So hai mảng đó trước rồi mới lo tới màu.'},
 {n:'Cân bằng trắng',k:['temp','tint'],tip:'Tìm một thứ đáng lẽ trắng hoặc xám: áo trắng, tường, mây. Nó ngả màu gì thì cả ảnh đang ám màu đó.'},
 {n:'Đường cong',k:['cv'],tip:'Nhìn chỗ đen nhất của ảnh mẫu. Nếu nó xám chứ không đen hẳn, người chỉnh đã nâng điểm đầu của đường cong.'},
 {n:'Độ rực',k:['vib','sat'],tip:'Kéo Vibrance trước, Saturation sau. Dừng lại khi da người hoặc màu đỏ bắt đầu chói.'},
 {n:'Từng màu',k:['h','s','l'],tip:'Chỉ kéo những màu đang có trong ảnh. Da người chủ yếu nằm ở dòng Orange, nên dòng này phải nhẹ tay.'},
 {n:'Phủ màu',k:['gs','gm','gh'],tip:'Làm bước này sau cùng. Nếu vừa nhìn đã thấy lớp màu phủ thì bạn kéo quá tay rồi.'}];
function upTo(p,i){const o=zero();for(let j=0;j<=i;j++)for(const k of STEPS[j].k)o[k]=structuredClone(p[k]);return o}
const SAY={exp:['sáng cả ảnh lên','tối cả ảnh xuống'],con:['tách sáng và tối ra xa nhau','kéo sáng và tối lại gần, ảnh dịu hơn'],hi:['đẩy vùng sáng lên','dìu vùng sáng như trời và mây'],sh:['mở vùng tối cho thấy chi tiết','cho vùng tối chìm xuống'],wh:['đẩy điểm sáng nhất gần trắng hơn','hạ điểm sáng nhất cho đỡ gắt'],bl:['nâng vùng đen, nhìn bạc hơn','cho vùng đen sâu hơn'],
 temp:['ấm lên, ngả vàng','lạnh đi, ngả xanh'],tint:['ngả hồng','ngả xanh lá'],vib:['tăng những màu còn nhạt trước','giảm những màu còn nhạt trước'],sat:['tăng đều mọi màu','giảm đều mọi màu']};
const LRN={exp:'Exposure',con:'Contrast',hi:'Highlights',sh:'Shadows',wh:'Whites',bl:'Blacks',temp:'Temp',tint:'Tint',vib:'Vibrance',sat:'Saturation'};
function moves(p,i){ // [tên trong Lightroom, giá trị, tác dụng]
  if(i==2)return p.cv.map((v,j)=>[Math.abs(v),`Điểm ${CX[j]}`,clamp(CX[j]+v,0,255),(v>0?'nâng ':'hạ ')+['chỗ đen nhất','vùng tối','vùng trung','vùng sáng','chỗ trắng nhất'][j]]).filter(x=>x[0]>2).map(x=>x.slice(1));
  if(i==4)return['h','s','l'].flatMap(k=>p[k].map((v,j)=>{const c=BANDS[j][1].toLowerCase();return[Math.abs(v),`${BANDS[j][0]}, ${{h:'Hue',s:'Saturation',l:'Luminance'}[k]}`,sg(v),k=='h'?`${c} ngả về ${BANDS[(j+(v>0?1:7))&7][1].toLowerCase()}`:k=='s'?`${c} ${v>0?'rực hơn':'nhạt đi'}`:`${c} ${v>0?'sáng hơn':'tối hơn'}`]})).filter(x=>x[0]>4).sort((a,b)=>b[0]-a[0]).slice(0,5).map(x=>x.slice(1));
  if(i==5)return[['gs','Shadows','vùng tối'],['gm','Midtones','vùng trung'],['gh','Highlights','vùng sáng']].filter(x=>p[x[0]][1]>2).map(([k,n,z])=>{const v=cgVec([p[k][0],100]);return[n,`Hue ${p[k][0]}, Sat ${p[k][1]}`,`phủ ${castName(v[0],v[1])} vào ${z}`]});
  return STEPS[i].k.filter(k=>Math.abs(p[k])>(k=='exp'?.04:2)).map(k=>[LRN[k],k=='exp'?sg(p.exp.toFixed(2)*1).replace('.',','):sg(p[k]),SAY[k][p[k]>0?0:1]])}
function lesson(src,ref,p,i){ // số đo trước bước, sau bước và ở mẫu
  const R=stats(ref);
  const at=j=>stats(j<0?src:regrade(src,upTo(p,j)),src.w),a=at(i-1),b=at(i),L=x=>clamp(x*100,0,100),mt=[];
  const add=(n,f,lo,hi)=>mt.push({n,lo,hi,v:[a,b,R].map(f)});
  if(i==0||i==2){add('Vùng tối',s=>L(s.q[2]),'tối','sáng');add('Vùng trung',s=>L(s.q[6]),'tối','sáng');add('Vùng sáng',s=>L(s.q[10]),'tối','sáng')}
  else if(i==1){const m=k=>s=>clamp(50+(s.z[0][k]+s.z[1][k]+s.z[2][k])/3*500,0,100);add('Nhiệt màu',m('b'),'lạnh','ấm');add('Sắc',m('a'),'lục','hồng')}
  else if(i==3||i==4){add('Phần ít màu',s=>L(s.c[1]*4),'nhạt','rực');add('Phần nhiều màu',s=>L(s.c[3]*4),'nhạt','rực')}
  else for(const[j,n]of[[0,'vùng tối'],[2,'vùng sáng']]){add('Nhiệt màu '+n,s=>clamp(50+s.z[j].b*500,0,100),'lạnh','ấm');add('Sắc '+n,s=>clamp(50+s.z[j].a*500,0,100),'lục','hồng')}
  const far=k=>mt.reduce((s,m)=>s+Math.abs(m.v[k]-m.v[2]),0),d0=far(0),d1=far(1);
  // lý do: chỉ nói điều đo được
  const big=mt.map(m=>({m,d:m.v[0]-m.v[2]})).sort((x,y)=>Math.abs(y.d)-Math.abs(x.d))[0];
  let why=Math.abs(big.d)<4?'Ở điểm này ảnh của bạn đã khá gần mẫu, chỉ cần chỉnh nhẹ.':`${big.m.n} trong ảnh của bạn đang ${big.d>0?big.m.hi:big.m.lo} hơn mẫu${Math.abs(big.d)>20?' khá nhiều':''}.`;
  if(d1>d0+3)why+=' Bước này đi hơi lố so với mẫu để bù cho các bước còn lại.';
  return{why,mt,moves:moves(p,i),tip:STEPS[i].tip}}

/* ---------- Gợi ý chụp từ số đo ---------- */
function shoot(src,ref){const s=stats(src),r=stats(ref),now=[],site=[],next=[],m=s.q[6],c=s.q[11]-s.q[1],rc=r.q[11]-r.q[1],bw=r.c[4]<.02;
  const burn=s.q[10]>.985,cast=castName((s.z[1].a+s.z[2].a)/2,(s.z[1].b+s.z[2].b)/2);
  now.push(m<.38?'Ảnh tối, phần lớn khung hình nằm ở vùng thiếu sáng.':m<.78?'Độ sáng chung ở mức vừa.':'Ảnh rất sáng.');
  if(burn)now.push('Ít nhất 10% khung hình đã cháy trắng.');
  now.push(c>.72?'Chênh lệch sáng tối lớn, kiểu nắng gắt hoặc ngược sáng.':c<.42?'Chênh lệch sáng tối nhỏ, ánh sáng phẳng.':'Chênh lệch sáng tối vừa phải, dễ chỉnh.');
  now.push(cast?`Ánh sáng ngả ${cast}.`:'Ánh sáng gần như trung tính.');
  if(burn)site.push('Giảm bù sáng khoảng −0,7 đến −1 rồi chụp lại. Vùng tối còn kéo lên được, vùng cháy thì mất hẳn.');
  else if(m<.38)site.push('Nếu không cố ý chụp tối, tăng bù sáng +0,7 đến +1. Trên điện thoại, chạm vào chủ thể rồi kéo biểu tượng mặt trời lên.');
  if(c>.72)site.push('Đưa chủ thể vào bóng râm, hoặc đổi góc để nắng không rọi thẳng vào mặt.');
  if(c<.42)site.push('Muốn có khối thì đứng gần cửa sổ hoặc mép mái hiên, để ánh sáng tới từ một bên.');
  if(cast)site.push('Khoá cân bằng trắng thay vì để tự động, để cả loạt ảnh ra cùng một màu.');
  if(!site.length)site.push('Ánh sáng này dùng tốt. Giữ nguyên thông số, đổi góc và khoảng cách để có thêm lựa chọn.');
  const warm=(r.z[1].b+r.z[2].b)/2>.02,cool=(r.z[0].b+r.z[1].b)/2<-.015,d=m-r.q[6];
  if(bw)next.push('Mẫu gần như đen trắng. Tìm cảnh có hình khối và bóng đổ rõ, màu không còn quan trọng.');
  else if(warm)next.push('Mẫu có tông ấm. Chụp trong khoảng một giờ trước khi mặt trời lặn, hoặc dưới đèn vàng.');
  else if(cool)next.push(r.q[6]<.5?'Mẫu lạnh và tối. Chụp khoảng 20 đến 30 phút sau khi mặt trời lặn, lúc trời còn xanh.':'Mẫu có tông lạnh. Chụp trong bóng râm hoặc ngày nhiều mây.');
  if(d>.15)next.push('Mẫu tối hơn ảnh của bạn. Bù sáng khoảng −1 và chọn nền tối, để chủ thể là chỗ sáng nhất.');
  if(d<-.15)next.push('Mẫu sáng hơn ảnh của bạn. Bù sáng khoảng +0,7 và chọn nền sáng, ít chi tiết.');
  if(rc-c>.18)next.push('Mẫu có sáng tối tách bạch hơn. Tìm nắng xiên, tránh trời âm u.');
  if(c-rc>.18)next.push('Mẫu có ánh sáng dịu hơn. Chụp trong bóng râm hoặc lúc nhiều mây.');
  const miss=r.hb.map((x,i)=>x.m>.08&&s.hb[i].m<.015&&![7,1].some(q=>s.hb[(i+q)&7].m>.03)?BANDS[i][1].toLowerCase():0).filter(Boolean);
  if(miss.length&&!bw)next.push(`Mẫu có nhiều màu ${miss[0]}. Tìm quần áo, tường hoặc đạo cụ màu đó, vì chỉnh màu không tạo ra nó được.`);
  if(next.length<2)next.push('Chụp RAW nếu máy có, để khi chỉnh giống mẫu ảnh ít bị vỡ màu.');
  return{now,site,next}}
