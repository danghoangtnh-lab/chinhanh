// AI nhỏ chạy ngay trên máy: tìm mặt và dáng người (MediaPipe Pose Landmarker lite, Apache-2.0).
const AI=(()=>{let ready,factory;
  const inline=f=>globalThis.document?.querySelector(`script[data-f="${f}"]`)?.textContent;let where=f=>f;
  const tag=f=>typeof importScripts=='function'?(async()=>{self.window=self;try{const u=where(f);u.text?(0,eval)(u.text):importScripts(u)}catch(e){throw new Error('files '+f)}finally{delete self.window}})():new Promise((ok,no)=>{const t=inline(f);if(t){const s=document.createElement('script');s.text=t;document.head.append(s);return ok()}load1(f,ok,no)}),load1=(f,ok,no)=>{(()=>{const s=document.createElement('script');s.src=f;s.onload=ok;s.onerror=()=>no(new Error('files '+f));document.head.append(s)})()};
  const open64=async t=>{const b=Uint8Array.from(atob(t),c=>c.charCodeAt(0));return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())};
  const start=async say=>{const test=mkc(1,1).getContext('webgl2');if(!test)throw new Error('webgl');test.getExtension('WEBGL_lose_context')?.loseContext();say('Đang mở AI nhìn người, lần đầu hơi lâu…');if(!self.MP_WASM)await Promise.all(['ai/vision.js','ai/wasm-loader.js','ai/wasm.js','ai/model.js','ai/face.js'].map(f=>tag(f).catch(()=>tag(f)))); // bản một tệp đã có sẵn
    const {MP_WASM,MP_MODEL,MP_FACE,MPV}=self;const wasm=await open64(MP_WASM),model=await open64(MP_MODEL);
    const real=self.fetch,key='chep-mau.wasm';self.fetch=(u,o)=>String(u?.url||u).includes(key)?Promise.resolve(new Response(wasm,{headers:{'Content-Type':'application/wasm'}})):real.call(self,u,o); // đưa wasm từ bộ nhớ, không gọi mạng
    factory??=self.ModuleFactory;
    const make=async(K,modelAssetBuffer,more)=>{self.ModuleFactory=factory;const canvas=mkc(1,1),p=await K.createFromOptions({wasmLoaderPath:'',wasmBinaryPath:key},{baseOptions:{modelAssetBuffer,delegate:'CPU'},runningMode:'IMAGE',canvas,...more});p.gl=canvas.getContext('webgl2');return p}; // thư viện xoá ModuleFactory sau mỗi lần mở
    try{const pose=await make(MPV.PoseLandmarker,model,{numPoses:1,minPoseDetectionConfidence:.6,outputSegmentationMasks:true}),face=await make(MPV.FaceDetector,Uint8Array.from(atob(MP_FACE),c=>c.charCodeAt(0)),{minDetectionConfidence:.5});return{pose,face}}finally{self.fetch=real}};
    const lost=p=>[p.pose,p.face].some(q=>q?.gl?.isContextLost()); // máy ngủ hoặc card đồ hoạ khởi động lại thì phần AI chết lặng, phải mở lại
  const rad=(k,a)=>Math.max(Math.hypot((k[7].x-k[8].x)*a,k[7].y-k[8].y)*.62,Math.abs((k[9].y+k[10].y)/2-(k[2].y+k[5].y)/2)*1.5,.008); // bán kính mặt, tính theo chiều cao ảnh
  function faces(D,c){ // quét cả ảnh rồi quét từng ô nhỏ dần, để không sót mặt nhỏ trong ảnh đông người
    const W=c.width,H=c.height,o=mkc(384,384),g=o.getContext('2d'),all=[];g.imageSmoothingQuality='high';
    for(const s of[1,.6,.36,.22]){const S=Math.max(W,H)*s,n=q=>q<=S?1:Math.ceil((q-S)/(S*.6))+1,nx=n(W),ny=n(H);for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=nx>1?(W-S)*i/(nx-1):(W-S)/2,y=ny>1?(H-S)*j/(ny-1):(H-S)/2,f=384/S;
      g.fillStyle='#808080';g.fillRect(0,0,384,384);g.drawImage(c,-x*f,-y*f,W*f,H*f);
      for(const d of D.detect(o).detections){const b=d.boundingBox,k=d.keypoints,m=4;if(s<1&&(b.originX<m&&x>1||b.originY<m&&y>1||b.originX+b.width>384-m&&x+S<W-1||b.originY+b.height>384-m&&y+S<H-1))continue; // mặt bị mép ô cắt, ô khác sẽ thấy đủ
        const e=Math.hypot(k[0].x-k[1].x,k[0].y-k[1].y)||.001,turn=Math.min(1,Math.abs(k[2].x-(k[0].x+k[1].x)/2)/e);all.push({x:(x+(b.originX+b.width/2)/f)/W,y:(y+(b.originY+b.height/2)/f)/H,r:b.width/f/2/H,score:d.categories[0].score,turn})}}}
    const a=W/H,out=[];for(const q of all.sort((p,q)=>q.score-p.score)){const z=out.find(z=>Math.hypot((z.x-q.x)*a,z.y-q.y)<Math.max(z.r,q.r)*1.1);if(z)z.n++;else out.push({...q,n:1})}
    const rank=q=>q.r**.7*q.score*(1-Math.hypot(q.x-.5,q.y-.45))**2*(1-.5*q.turn);return out.filter(q=>q.score>.85||q.n>1&&q.score>.65).sort((p,q)=>rank(q)-rank(p)).slice(0,24)} // nhân vật chính: mặt rõ, gần giữa, nhìn về máy
  function pose(D,c,q){ // dáng người, cả ảnh hoặc trong ô vuông q=[x,y,cạnh] (điểm ảnh); trả toạ độ theo cả ảnh
    // luôn đưa vào ô vuông cỡ cố định: bề ngang lẻ (không chia hết cho 4) làm MediaPipe tự dừng
    const N=q?640:896,S0=Math.max(c.width,c.height),[x,y,S]=q||[(c.width-S0)/2,(c.height-S0)/2,S0],sx=S,sy=S,o=mkc(N,N),g=o.getContext('2d'),f=N/S;g.imageSmoothingQuality='high';g.fillStyle='#808080';g.fillRect(0,0,N,N);g.drawImage(c,-x*f,-y*f,c.width*f,c.height*f);
    const r=D.detect(o),k=r.landmarks?.[0];let out=null;
    if(k){const m=r.segmentationMasks?.[0],p=k.map(q=>({x:(x+q.x*sx)/c.width,y:(y+q.y*sy)/c.height,v:q.visibility??1}));if([0,2,5,7,8].filter(i=>p[i].v>.5).length>=3)out={k:p,r:rad(p,c.width/c.height),m:m&&{x,y,sx,sy,w:m.width,h:m.height,d:m.getAsFloat32Array().slice()}}}
    r.segmentationMasks?.forEach(m=>m.close());return out}
  function faceAt(D,c,z){ // chỉ có dáng mà chưa thấy mặt: soi lại đúng chỗ đầu, vì đồ ăn đồ vật đôi khi bị nhận nhầm thành dáng người
    const o=mkc(384,384),g=o.getContext('2d'),R=z.r*c.height*2.6,f=192/R,k=z.k[0];g.fillStyle='#808080';g.fillRect(0,0,384,384);g.drawImage(c,-(k.x*c.width-R)*f,-(k.y*c.height-R)*f,c.width*f,c.height*f);return D.detect(o).detections.length>0}
  function see(p,c){const W=c.width,H=c.height,a=W/H,F=faces(p.face,c),got=[],fits=(z,f)=>z&&Math.hypot((z.k[0].x-f.x)*a,z.k[0].y-f.y)<Math.max(f.r,z.r)*1.1;
    if(F.length<2){const z=pose(p.pose,c);if(z&&(F.length?fits(z,F[0]):faceAt(p.face,c,z)))got.push(z)}
    if(!got.length)for(const f of F.slice(0,6)){let z=null;for(const half of[7,3.2]){const R=f.r*H*half;z=pose(p.pose,c,[f.x*W-R,f.y*H-R*(half>4?.4:.6),R*2]);if(fits(z,f))break;z=null}if(z)got.push(z)}
    if(!got.length){const sure=F.filter(q=>q.score>.93&&q.n>2);if(!sure.length)return null;F.splice(0,F.length,...sure)} // không thấy dáng thì chỉ tin mặt thật rõ, tránh nhận nhầm đồ ăn, đồ vật
    
    const full=L=>{const d=new Float32Array(W*H);let any=0;for(const{m}of L)if(m){any=1;for(let y=Math.max(0,m.y|0);y<Math.min(H,m.y+m.sy);y++)for(let x=Math.max(0,m.x|0);x<Math.min(W,m.x+m.sx);x++){const u=Math.min(m.w-1,Math.max(0,(x+.5-m.x)/m.sx*m.w|0)),v=m.d[Math.min(m.h-1,Math.max(0,(y+.5-m.y)/m.sy*m.h|0))*m.w+u],i=y*W+x;if(v>d[i])d[i]=v}}return any?{w:W,h:H,d}:null};
    const heads=F.map(({x,y,r})=>({x,y,r}));for(const z of got){const h={x:(z.k[7].x+z.k[8].x+z.k[0].x)/3,y:((z.k[9].y+z.k[10].y)/2+(z.k[2].y+z.k[5].y)/2)/2,r:z.r};if(!heads.some(q=>Math.hypot((q.x-h.x)*a,q.y-h.y)<Math.max(q.r,h.r)))heads.push(h)}
    return{k:got[0]?.k||null,mask:got[0]?full(got.slice(0,1)):null,all:full(got),heads}}
  return{files:['ai/vision.js','ai/wasm-loader.js','ai/wasm.js','ai/model.js','ai/face.js'],inline,at(u){where=f=>u[f]},warm(say){ready??=start(say);return ready.then(()=>1,e=>{ready=null;throw e})},async look(c,say,again=true){if(ready&&lost(await ready.catch(()=>({}))))ready=null;ready??=start(say);const p=await ready.catch(e=>{ready=null;throw e});
    try{const r=see(p,c);if(lost(p))throw new Error('mất kết nối đồ hoạ');return r}catch(e){console.error('AI chi tiết:',String(e?.stack||e).slice(0,700));ready=null;if(again)return this.look(c,say,false);throw e}}}})();
function person(raw,c,px){ // từ khớp người ra: vị trí mặt, độ sáng mặt và nền, phần bị cắt. px = ảnh thu nhỏ {data,width,height}
  if(!raw?.k)return null;const k=raw.k,asp=c.width/c.height,dx=(a,b)=>Math.hypot((k[a].x-k[b].x)*asp,k[a].y-k[b].y),head=[0,2,5,7,8].filter(i=>k[i].v>.5);if(head.length<3)return null;
  const mouthY=(k[9].y+k[10].y)/2,eyeY=(k[2].y+k[5].y)/2,r=Math.max(dx(7,8)*.62,Math.abs(mouthY-eyeY)*1.5,.008),fx=(k[7].x+k[8].x+k[0].x)/3,fy=(eyeY+mouthY)/2;
  const W=px.width,H=px.height,o=[0,0,0],skin=new Float32Array(W*H);let fl=0,fn=0,bl=0,bn=0;
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const u=(x+.5)/W,v=(y+.5)/H,q=((u-fx)*asp/r)**2+((v-fy)/(r*1.15))**2;lab(px.data[i*4]/255,px.data[i*4+1]/255,px.data[i*4+2]/255,o);
    const me=raw.mask?raw.mask.d[Math.min(raw.mask.h-1,v*raw.mask.h|0)*raw.mask.w+Math.min(raw.mask.w-1,u*raw.mask.w|0)]:q<9?1:0;
    if(q<.7){const C=Math.hypot(o[1],o[2]),h=Math.atan2(o[2],o[1])/D2R;skin[i]=C>.02&&h>5&&h<100?1:.15;fl+=o[0];fn++}else if(me<.2){bl+=o[0];bn++}}
  const top=fy-r*1.45,foot=Math.max(k[27].y,k[28].y,k[31].y,k[32].y),knee=Math.max(k[25].y,k[26].y),see=(a,b)=>Math.max(k[a].v,k[b].v)>.5;
  const hip=(k[23].y+k[24].y)/2;return{fx,fy,r,hip,skin,faceL:fn?fl/fn:null,bgL:bn>W*H*.05?bl/bn:null,top,foot,knee,kneeIn:knee<.99&&see(25,26),full:foot<.995&&see(27,28)}}
function look(p){ // lời nhận xét dễ hiểu, quan trọng trước, tối đa 3
  const bad=[];if(!p)return null;
  if(p.faceL!=null&&p.bgL!=null&&p.bgL-p.faceL>.18&&p.faceL<.56)bad.push('Mặt tối hơn nền. Cho người quay về phía sáng, rồi chạm vào mặt trên màn hình trước khi bấm.');
  if(!p.full&&p.knee>.93&&p.knee<1.06)bad.push('Ảnh cắt ngang đầu gối. Lùi lại lấy cả bàn chân, hoặc tiến lên cắt ở giữa đùi.');
  else if(!p.full&&p.kneeIn&&p.knee>.6)bad.push('Ảnh cắt mất bàn chân. Lùi lại một hai bước để lấy đủ chân.');
  if(p.top<-.02)bad.push('Đỉnh đầu bị cắt hoặc sát mép trên. Chừa thêm một chút khoảng trống phía trên.');
  if(p.full&&p.foot-p.top<.4)bad.push('Người hơi nhỏ trong khung. Tiến lại gần hoặc bấm 2x, nếu bạn không cố ý lấy cảnh.');
  else if(p.full&&p.foot<.8)bad.push('Dưới chân còn thừa nhiều nền. Hạ máy xuống và để bàn chân gần mép dưới, chân sẽ trông dài hơn.');
  return bad.length?bad.slice(0,3):['Mặt đủ sáng và khung không cắt vào chỗ xấu. Giờ đổi dáng, chụp thêm vài tấm để chọn.']}

const whyAI=e=>/^webgl/.test(e?.message)?'Trình duyệt này đang tắt tăng tốc đồ hoạ nên AI không chạy được. Bật "tăng tốc phần cứng" trong cài đặt, hoặc mở bằng Chrome hay Edge.':/^files/.test(e?.message)?'Chưa tải được phần AI. Kiểm tra mạng rồi chọn lại ảnh. Nếu mở từ tệp zip thì phải giải nén trước.':'AI nhìn người gặp lỗi trên máy này: '+String(e?.message||e).slice(0,120);

/* ---------- Chấm ảnh ---------- */
function sharpness(c,p){ // ảnh mờ thì chi tiết nhỏ mất trước: so chi tiết ở cỡ 128 với cỡ 64. Trả về blur, soft hoặc sharp
  const w=p.r*c.height*1.7;if(w<70)return null;const lap=n=>{const k=mkc(n,n),x=k.getContext('2d',{willReadFrequently:true});let z=c,sx=p.fx*c.width-w/2,sy=p.fy*c.height-w/2,sw=w;
    while(sw>n*2){const h=mkc(Math.ceil(sw/2),Math.ceil(sw/2));h.getContext('2d').drawImage(z,sx,sy,sw,sw,0,0,h.width,h.width);z=h;sx=sy=0;sw=h.width}
    x.drawImage(z,sx,sy,sw,sw,0,0,n,n);const d=x.getImageData(0,0,n,n).data,Y=new Float32Array(n*n),e=[];for(let i=0;i<n*n;i++)Y[i]=.2126*d[i*4]+.7152*d[i*4+1]+.0722*d[i*4+2];
    for(let y=1;y<n-1;y++)for(let q=1;q<n-1;q++){const i=y*n+q;e.push(Math.abs(4*Y[i]-Y[i-1]-Y[i+1]-Y[i-n]-Y[i+n]))}e.sort((a,b)=>a-b);let m=0,v=0;for(const t of Y)m+=t/Y.length;for(const t of Y)v+=(t-m)**2/Y.length;return[e[e.length*.95|0],Math.sqrt(v)+4]};
  const[a,v]=lap(128),[b]=lap(64),k=a/v,q=a/(b+.5);return k<.17||k<.2&&q<.36?'blur':k<.3?'soft':'sharp'}
const mkc=(w,h)=>{if(!globalThis.document)return new OffscreenCanvas(w,h);const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// kind: ok | fix (web sửa được) | redo (phải chụp lại) | note (để ý, không trừ)
function judge(c,p,S,px){const it=[],P=zero(),crop=[0,0,1,1];let changed=false,burn=0;const d=px.data,N=px.width*px.height;for(let i=0;i<N;i++)if(d[i*4]>249&&d[i*4+1]>249&&d[i*4+2]>249)burn++;burn/=N;
  const add=(kind,t,why)=>it.push({kind,t,why});
  if(p){
    let m=0,L=0,a=0,b=0;const px2=[];for(let i=0;i<S.n;i++)if(p.skin[i]===1){m++;L+=S.L[i];a+=S.A[i];b+=S.B[i];px2.push(i)}
    const face=q=>{const f=makeColor(q),o=new Float64Array(6);let l=0,x=0,y=0;for(const i of px2){f(S.rgb[i*3],S.rgb[i*3+1],S.rgb[i*3+2],o);l+=o[3];x+=o[4];y+=o[5]}return[l/m,x/m,y/m]};
    const fl=p.faceL??.6,gap=(p.bgL??fl)-fl;
    if(fl<.24)add('redo','Mặt tối đen','Kéo sáng lên chỉ ra nhiễu. Cho người quay mặt về phía sáng, chạm vào mặt trên màn hình rồi chụp lại.');
    else if(gap>.18&&fl<.56||gap>.08&&fl<.5||fl<.42){add('fix','Mặt hơi tối','Web kéo sáng mặt lên được. Lần sau chạm vào mặt trên màn hình trước khi bấm.');changed=true;if(m){P.sh=35;P.hi=gap>.18?-35:0;const goal=Math.min(.62,fl+.3);for(P.exp=.1;P.exp<2.3&&face(P)[0]<goal;P.exp+=.05);}else{P.sh=40;P.exp=.45}}
    else if(fl>.93)add('redo','Mặt bị cháy sáng','Chi tiết trên mặt mất rồi. Tránh nắng rọi thẳng, giảm sáng một chút rồi chụp lại.');
    else add('ok','Mặt đủ sáng','');
    if(p.top<-.03)add('redo','Đầu bị cắt','Lùi lại nửa bước, chừa khoảng trống phía trên đầu.');
    else if(!p.full&&(p.kneeIn&&p.knee>.6||p.knee>.93&&p.knee<1.06)){const y=p.hip+(p.knee-p.hip)*.5;if(p.hip>.3&&p.hip<.9&&y>.45){add('fix','Cắt ngang chân','Web cắt lại ở giữa đùi cho gọn. Muốn lấy cả chân thì lùi lại rồi chụp tấm nữa.');crop[3]=Math.min(1,y);changed=true}else add('redo','Cắt ngang chân','Lùi lại một hai bước để lấy đủ bàn chân.')}
    else if(p.full&&p.foot-p.top<.4){const h=(p.foot-p.top)*1.45,y1=Math.min(1,p.foot+(p.foot-p.top)*.08),y0=Math.max(0,y1-h),w=Math.min(1,y1-y0),x0=clamp(p.fx-w/2,0,1-w);
      if(h*c.height>900){add('fix','Người hơi nhỏ','Web cắt gần lại cho rõ người. Nếu bạn cố ý lấy cảnh rộng thì để nguyên.');crop.splice(0,4,x0,y0,x0+w,y1);changed=true}else add('note','Người hơi nhỏ','Lần sau tiến lại gần hoặc bấm 2x. Ảnh này cắt thêm sẽ bị vỡ.')}
    else if(p.full&&p.foot<.8){add('fix','Thừa đất dưới chân','Web cắt bớt phía dưới, chân sẽ trông dài hơn.');crop[3]=Math.min(1,p.foot+.05);changed=true}
    else add('ok','Khung cắt gọn','');
    const s=sharpness(c,p);if(s==null)add('note','Chưa rõ mặt có nét không','Mặt nhỏ quá nên không đo được. Phóng to ảnh lên nhìn thử mắt có rõ không.');
    else if(s=='blur')add('redo','Mặt bị mờ','Mờ thì không sửa được. Giữ chắc máy, chạm vào mặt để lấy nét rồi chụp lại.');else if(s=='soft')add("note","Mặt hơi mềm","Phóng to lên xem mắt có rõ không. Nếu mờ thì chụp thêm một tấm.");else add('ok','Mặt nét','');
    if(m>4){const h=(Math.atan2(b,a)/D2R+360)%360,C=Math.hypot(a/m,b/m),bad=C>.02&&(h>82&&h<330||h<8);
      if(bad){const n=h>82&&h<200?'xanh':h>=200&&h<330?'tím lạnh':'hồng';add('fix','Da ngả '+n,'Web kéo màu da về gần tự nhiên.');changed=true;let best=1e9,bt=[0,0];for(let t=-45;t<=45;t+=9)for(let g=-22;g<=22;g+=5.5){const q={...P,temp:t,tint:g},[,x,y]=face(q),e=(x-.035)**2+(y-.05)**2+(t*t+4*g*g)*2e-8;if(e<best){best=e;bt=[t,g]}}P.temp=Math.round(bt[0]);P.tint=Math.round(bt[1])}
      else add('ok','Màu da ổn','');if(window.DBG)console.log('AI: da',h|0,C.toFixed(3),fl.toFixed(2),face(P)[0].toFixed(2))}
  }else{const mid=stats(S).q[6];if(mid<.36){add('fix','Ảnh hơi tối','Web kéo sáng lên được một chút.');P.exp=.5;P.sh=30;changed=true}else add('ok','Độ sáng ổn','')}
  if(burn>.12)add('note','Nền có chỗ cháy trắng','Không sao nếu mặt vẫn rõ. Lần sau tránh lấy nhiều trời trắng.');
  const redo=it.some(x=>x.kind=='redo'),fix=it.some(x=>x.kind=='fix');
  return{it,P:tidy(P),crop,changed,level:!p?'none':redo?'redo':fix?'fix':'ok'}}

/* ---------- AI chạy ngầm; máy nào không chạy ngầm được thì quay về chạy trên trang ---------- */
const EYE=(()=>{let w,bad=typeof Worker!='function'||typeof OffscreenCanvas!='function';
  const get=()=>{if(w&&!w.dead)return w;w=worker(['core','aijs'],'serve((c,a,note)=>{if(c=="at")return AI.at(a);if(c=="warm")return AI.warm(note);const k=new OffscreenCanvas(a.width,a.height);k.getContext("2d").putImageData(a,0,0);return AI.look(k,note)})');
    w.call('at',Object.fromEntries(AI.files.map(f=>{const t=AI.inline(f);return[f,t?{text:t}:new URL(f,document.baseURI).href]}))).catch(()=>{});return w};
  const late=p=>{let t;return Promise.race([p,new Promise((_,no)=>t=setTimeout(()=>no(new Error('worker chậm')),6e4))]).finally(()=>clearTimeout(t))};
  return{get bg(){return!bad},warm(){if(!bad)try{get().call('warm').catch(()=>{})}catch{bad=true}},
    async look(c,say){if(!bad)try{return await late(get().call('look',c.getContext('2d').getImageData(0,0,c.width,c.height),say))}catch(e){console.warn('AI chạy ngầm không được, chuyển về trang:',e?.message||e);bad=true;w?.end()}return AI.look(c,say)}}})();
