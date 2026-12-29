/* ---------- Phần tính nặng: chạy ngầm trong Worker; không mở được Worker thì chạy ngay trên trang ---------- */
const CORE={im:null,fit:0};
async function core(c,a,note=()=>{}){const nap=()=>new Promise(r=>setTimeout(r));
  if(c=='load'){const map=a.raw?keepMap(a.px,a.raw):null,t=toneMap(a.px,map),r=lightRead(a.px,t,a.raw),auto=autoLight(r);CORE.im={big:a.big,small:a.small,t,map,lift:{}};return{map,auto,l:lightTell(r,auto)}}
  const im=CORE.im;
  const lifted=(k,q)=>{const s=im[k],key=q.up+' '+q.hi,z=im.lift[k];if(z?.key==key)return z.d;const d=new Uint8ClampedArray(s.data);if(q.up||q.hi)rescue(s.data,d,s.width,im.t,q);im.lift[k]={key,d};return d};
  if(c=='lift')return new ImageData(lifted('small',a.q).slice(),im.small.width,im.small.height);
  if(c=='render'){const s=im[a.k],w=s.width,h=s.height,L=lifted(a.k,a.q),d=L.slice(),p=a.p,out={im:new ImageData(d,w,h)};
    if(a.on){applyLut(bake(upTo(p,a.step)),L,d);const b=new Uint8ClampedArray(L.length);applyLut(bake(upTo(p,a.step-1)),L,b);out.before=new ImageData(b,w,h)}
    else if(p){applyLut(bake(p),L,d);protect(L,d,w,im.map,a.s);if(a.f)film(d,w,h,a.f,a.fa,filmMap(d,w,h),im.map);if(p.sharp)sharpen(d,w,h,p.sharp);addGrain(d,w,h,p,im.map)}return out}
  if(c=='thumbs')return a.ps.map(([p,s,f,fa])=>{const d=new Uint8ClampedArray(a.im.data);if(p){applyLut(bake(p),a.im.data,d);protect(a.im.data,d,a.im.width,im.map,s);if(f)film(d,a.im.width,a.im.height,f,fa,filmMap(d,a.im.width,a.im.height),im.map)}return new ImageData(d,a.im.width,a.im.height)});
  if(c=='stop'){CORE.fit++;return}
  if(c=='fit'){const id=++CORE.fit;return fit(a.S,a.R,async q=>{note(q);await nap();if(id!=CORE.fit)throw 0},true,a.hold).catch(e=>{if(e)throw e;return null})}
  if(c=='export'){const from=a.im.data,W=a.im.width,H=a.im.height,d=new Uint8ClampedArray(from.length),{p,s,q}=a,lut=p&&bake(p),{t,map}=im;
    for(let y=0;y<H;y+=160){const h=Math.min(160,H-y),i=y*W*4,j=(y+h)*W*4,e=d.subarray(i,j);if(q.up||q.hi)rescue(from,e,W,t,q,y,H,h);else e.set(from.subarray(i,j));if(p){const old=e.slice();applyLut(lut,e,e);protect(old,e,W,map,s,y,H,h)}note(y/H);await nap()}
    if(p){if(a.f)film(d,W,H,a.f,a.fa,filmMap(d,W,H),map);if(p.sharp)sharpen(d,W,H,p.sharp);addGrain(d,W,H,p,map)}return new ImageData(d,W,H)}}
// chạy trong Worker: nhận lệnh, trả kết quả
function serve(run){self.onmessage=async({data:{id,c,a}})=>{const note=v=>postMessage({id,note:v});try{const r=await run(c,a,note),mv=[];for(const x of[r,r?.im,r?.before,...(Array.isArray(r)?r:[])])if(x instanceof ImageData)mv.push(x.data.buffer);postMessage({id,r},mv)}catch(e){postMessage({id,e:String(e?.message||e)})}}}
function worker(ids,boot){ // gọi như hàm thường, trả Promise
  let n=0;const wait=new Map,w=new Worker(URL.createObjectURL(new Blob([ids.map(i=>document.getElementById(i).textContent).join('\n'),'\n',boot],{type:'text/javascript'})));
  const all=e=>{for(const q of wait.values())q.no(e);wait.clear()};w.onerror=e=>{w.dead=true;all(new Error('worker '+(e.message||'')))};
  w.onmessage=({data:m})=>{const q=wait.get(m.id);if(!q)return;if('note'in m)return q.note?.(m.note);wait.delete(m.id);'e'in m?q.no(new Error(m.e)):q.ok(m.r)};
  return{get dead(){return w.dead},end(){w.dead=true;w.terminate();all(new Error('worker'))},call:(c,a,note,mv=[])=>w.dead?Promise.reject(new Error('worker')):new Promise((ok,no)=>{const id=++n;wait.set(id,{ok,no,note});w.postMessage({id,c,a},mv)})}}
