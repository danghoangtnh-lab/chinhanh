
/* ---------- Hạt film ---------- */
const GT=1024;let GTILE=null;
function grainTile(){ // nhiễu Gauss làm mềm, mỗi hạt rộng khoảng 3 ô, độ lệch chuẩn 1
  if(GTILE)return GTILE;let s=20261228;const rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},n=GT*GT,m=GT-1;
  let a=new Float32Array(n),b=new Float32Array(n);for(let i=0;i<n;i++)a[i]=rnd()+rnd()+rnd()+rnd()-2;
  for(let p=0;p<2;p++){for(let y=0;y<GT;y++)for(let x=0;x<GT;x++){const r=y*GT;b[r+x]=a[r+(x-1&m)]+a[r+x]+a[r+(x+1&m)]}
    for(let y=0;y<GT;y++)for(let x=0;x<GT;x++)a[y*GT+x]=b[(y-1&m)*GT+x]+b[y*GT+x]+b[(y+1&m)*GT+x]}
  let v=0;for(const x of a)v+=x*x;v=1/Math.sqrt(v/n);for(let i=0;i<n;i++)a[i]*=v;return GTILE=a}
function addGrain(d,w,h,p,y0=0,y1=h){ // cỡ hạt tính theo cạnh dài, nên bản xem trước và ảnh gốc nhìn như nhau
  if(!p.fg)return;const T=grainTile(),m=GT-1,cell=Math.max(w,h)/1900*(.45+p.fs/45),q=3/cell,q2=q*.41,A=p.fg*.2,ro=p.fr/100*.75,c1=Math.sqrt(1-ro*ro);
  for(let y=y0;y<y1;y++){const ty=(y*q&m)*GT,sx=y*q*1.37&m,uy=(y*q2+311&m)*GT;for(let x=0,i=y*w*4;x<w;x++,i+=4){
    const f=T[ty+(x*q&m)]*.8+T[(x*q*1.37+97&m)*GT+sx]*.6,z=T[uy+(x*q2&m)],Y=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;
    const e=(f*c1+z*ro)*A*(.35+2.6*Y*(1-Y)); // rõ nhất ở vùng trung
    d[i]+=e;d[i+1]+=e;d[i+2]+=e}}}
function noise(px,w,h){ // mức nhiễu ở các mảng phẳng, đơn vị mức sáng 0..255
  const Y=new Float32Array(w*h);for(let i=0;i<w*h;i++)Y[i]=.2126*px[i*4]+.7152*px[i*4+1]+.0722*px[i*4+2];
  const B=16,v=[];for(let y=1;y+B<h;y+=B)for(let x=1;x+B<w;x+=B){let s=0,m=0,c=0;for(let j=y;j<y+B;j++)for(let i=x;i<x+B;i++){const k=j*w+i,r=Y[k]-(Y[k-1]+Y[k+1]+Y[k-w]+Y[k+w])/4;s+=r*r;m+=Y[k];c++}m/=c;if(m>35&&m<225)v.push(Math.sqrt(s/c))}
  if(v.length<12)return 0;v.sort((a,b)=>a-b);return v[v.length*.2|0]}
function guessGrain(r,s){const m=Math.sqrt(Math.max(0,r*r-s*s));return m<1.5?0:clamp(Math.round((m-1)*6.5+6),0,45)} // trừ phần nhiễu ảnh của bạn đã có sẵn
