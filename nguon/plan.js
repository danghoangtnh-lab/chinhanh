
/* ---------- Chụp lại thế nào ---------- */
function readScene(raw,p,c){ // những gì đọc được từ khớp người và vùng nền
  const k=raw.k,asp=c.width/c.height,v=i=>k[i].v>.5&&k[i].x>0&&k[i].x<1&&k[i].y<1,W=320,H=Math.round(320/asp),m=mkc(W,H),x=m.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(c,0,0,W,H);
  const d=x.getImageData(0,0,W,H).data,Y=new Float32Array(W*H),o=[0,0,0];for(let i=0;i<W*H;i++)Y[i]=.2126*d[i*4]+.7152*d[i*4+1]+.0722*d[i*4+2];
  const at=(u,q)=>raw.mask?raw.mask.d[Math.min(raw.mask.h-1,q*raw.mask.h|0)*raw.mask.w+Math.min(raw.mask.w-1,u*raw.mask.w|0)]:0;
  const e=[[0,0],[0,0]],hd=[0,0];let ba=0,bb=0,bl=0,n=0;
  for(let y=2;y<H-2;y++)for(let q=2;q<W-2;q++){const u=q/W,t=y/H;if(at(u,t)>.15||at(Math.min(.999,u+.02),t)>.15||at(Math.max(0,u-.02),t)>.15)continue;const i=y*W+q,g=Math.abs(Y[i+1]-Y[i-1])+Math.abs(Y[i+W]-Y[i-W])>24?1:0,s=e[u<p.fx?0:1];s[0]+=g;s[1]++;
    const r=Math.hypot((u-p.fx)*asp,t-p.fy)/p.r;if(r<3.2){hd[0]+=g;hd[1]++}if(!(i%7)){lab(d[i*4]/255,d[i*4+1]/255,d[i*4+2]/255,o);bl+=o[0];ba+=o[1];bb+=o[2];n++}}
  const den=s=>s[1]>W*H*.04?s[0]/s[1]:null,sh=(k[11].y+k[12].y)/2,hip=p.hip,torso=hip-sh,yaw=(k[0].x-(k[7].x+k[8].x)/2)*asp/p.r;
  // sáng hai bên mặt, chỉ đáng tin khi mặt gần chính diện
  let lt=null;if(Math.abs(yaw)<.35){const f=[0,0,0,0],R=p.r*.75;for(let y=0;y<H;y++)for(let q=0;q<W;q++){const dx=(q/W-p.fx)*asp,dy=y/H-p.fy;if(Math.hypot(dx,dy)<R){const j=dx<0?0:1;f[j]+=Y[y*W+q];f[j+2]++}}if(f[2]>12&&f[3]>12){const a=f[0]/f[2],b=f[1]/f[3];lt=(b-a)/(a+b)}}
  const wl=v(15),wr=v(16),gapH=Math.hypot((k[15].x-k[16].x)*asp,k[15].y-k[16].y),sw=Math.hypot((k[11].x-k[12].x)*asp,k[11].y-k[12].y);
  return{asp,yaw,look:yaw>.3?1:yaw<-.3?-1:0,left:den(e[0]),right:den(e[1]),head:hd[1]>60?hd[0]/hd[1]:null,lt,bg:n?{L:bl/n,a:ba/n,b:bb/n}:null,
    hands:wl&&wr?(gapH<torso*.75&&(k[15].y+k[16].y)/2<hip+torso*.25?'near':k[15].y>hip-torso*.12&&k[16].y>hip-torso*.12?'down':'free'):'none',hx:(k[15].x+k[16].x)/2,hy:(k[15].y+k[16].y)/2,
    sit:p.kneeIn&&(p.knee-hip)<torso*.62,side:sw<torso*.45,sh,torso}}
function plan(raw,p,c,r){
  const s=readScene(raw,p,c),{asp,look}=s,k=raw.k,R=p.r,has=t=>r.it.some(x=>x.t==t);
  let foot=p.foot;const top=p.top;if(!p.full||foot-top<R*8||foot-top>R*24)foot=top+Math.min(Math.max(foot-top,R*(s.sit?11:14)),R*20); // chân ngoài khung thì ước chừng
  const xs=k.filter(q=>q.v>.5).map(q=>q.x),wide=(Math.max(...xs)-Math.min(...xs))*asp/(foot-top)>.62,fw=wide?3/2:2/3,hold=wide?'Cầm ngang':'Cầm dọc'; // tay chân dang rộng thì khung dọc sẽ cắt mất
  const third=look>0?'bên trái':look<0?'bên phải':'',dirV=look>0?'phải':'trái',place=look?`Đặt người ở một phần ba ${third} khung, vì mặt đang quay sang ${dirV}. Phía trước mặt phải thoáng hơn phía sau gáy.`:'Mặt đang nhìn gần thẳng máy, để người ở giữa khung là đẹp.';
  const X=look?(look>0?.36:.64):.5,shots=[];
  const thigh=p.hip+(Math.max(p.knee,p.hip+s.torso*.5)-p.hip)*.5;
  shots.push({n:'Toàn thân',box:{y0:top-(foot-top)*.12,y1:foot+(foot-top)*.05,x:wide?.5:X,w:fw},st:[['Máy',hold+', để 1x. Đừng dùng 0,5x vì chân tay sẽ méo.'],['Chỗ đứng',wide?'Cách họ khoảng 2 đến 2,5 m, chừng 3 đến 4 bước chân.':'Cách họ khoảng 1,5 đến 2 m, chừng 3 bước chân.'],['Độ cao',s.sit&&!wide?'Người đang ngồi, hạ máy ngang ngực họ. Giữ máy thẳng, không chúc xuống.':'Hạ máy ngang bụng họ, bạn hơi khuỵu gối. Giữ máy thẳng, không chúc xuống.'],['Khung','Bàn chân gần sát mép dưới, trên đầu chừa khoảng một cái đầu. Lấy đủ mũi giày. '+(wide?'Hai bên chừa chỗ, đừng cắt mất bàn tay bàn chân.':place)]]});
  shots.push({n:'Nửa người',box:{y0:top-(thigh-top)*.13,y1:thigh,x:wide?.5:X,w:fw},st:[['Máy',hold+', bấm 2x cho mặt không méo.'],['Chỗ đứng',wide?'Cách họ khoảng 2 m, chừng 3 bước chân.':'Cách họ khoảng 1,5 m, chừng 2 bước chân dài.'],['Độ cao','Máy ngang ngực đến ngang cằm họ.'],['Khung','Mép dưới cắt ở giữa đùi, đừng cắt đúng đầu gối.'+(wide?'':' Người vẫn ở vị trí như tấm toàn thân.')]]});
  if(s.hands=='near'){const y0=p.fy+R*.45,y1=s.hy+s.torso*.3;shots.push({n:'Cận đôi tay',box:{y0,y1,x:.5,cx:(s.hx+p.fx)/2,w:4/3},st:[['Máy','Cầm ngang, bấm 2x.'],['Chỗ đứng','Cách họ khoảng 1 m, chừng một bước rưỡi.'],['Độ cao','Máy ngang tay, hơi chếch xuống một chút.'],['Khung','Lấy từ miệng xuống quá tay một chút, không cần thấy cả mặt. Chạm vào tay để lấy nét.']]})}
  else{const y=s.sh+s.torso*.35;shots.push({n:'Cận mặt',box:{y0:top-(y-top)*.12,y1:y,x:X,w:4/5},st:[['Máy','Cầm dọc, bấm 2x. Có 3x thì càng tốt.'],['Chỗ đứng','Cách họ khoảng 1 m. Đừng dí sát ở 1x vì mũi sẽ to ra.'],['Độ cao','Máy đúng ngang mắt họ.'],['Khung','Từ giữa ngực trở lên, mắt nằm ở khoảng một phần ba phía trên khung.']]})}
  const pre=[],li=[];
  if(has('Mặt hơi tối')||has('Mặt tối đen'))li.push('Mặt đang tối. Xoay cả người về phía cửa sổ hoặc nguồn sáng, khoảng 45 độ.');
  else if(has('Mặt bị cháy sáng'))li.push('Mặt đang cháy sáng. Lùi vào bóng râm hoặc kéo rèm mỏng.');
  else if(s.lt!=null&&Math.abs(s.lt)>.09)li.push(`Sáng đang mạnh hơn ở bên ${s.lt>0?'phải':'trái'} ảnh. Cho mặt xoay nhẹ về bên đó, nửa mặt còn lại sẽ đỡ tối.`);
  else li.push('Mặt đang đủ sáng, giữ nguyên chỗ ngồi hoặc chỗ đứng so với nguồn sáng.');
  if(s.bg&&s.bg.b>.03&&s.bg.b>Math.abs(s.bg.a))li.push('Nền đang ngả vàng. Nếu do đèn thì tắt đèn, kéo rèm lấy sáng trời. Nếu do màu chỉnh hoặc tường vàng thì kệ.');
  li.push('Chạm vào mặt trên màn hình, giữ tay đến khi máy khoá nét và khoá sáng.');pre.push(['Ánh sáng',li]);
  const bg=[],l=s.left,q=s.right;
  if(l!=null&&q!=null&&Math.max(l,q)>.1&&Math.max(l,q)>Math.min(l,q)*1.45){const mess=q>l?'phải':'trái',calm=q>l?'trái':'phải';bg.push(`Nền bên ${mess} ảnh nhiều chi tiết hơn bên ${calm}. Bạn bước sang ${mess} một hai bước rồi xoay máy lại, sau lưng họ sẽ là phần nền gọn hơn.`)}
  else if(Math.max(l||0,q||0)>.16)bg.push('Nền hai bên đều nhiều chi tiết. Cho họ đứng cách tường hoặc kệ khoảng 1,5 m để nền mờ bớt.');
  else bg.push('Nền khá gọn, giữ nguyên.');
  if(s.head!=null&&s.head>.14)bg.push('Ngay sau đầu đang có nhiều đường nét. Dịch máy sang bên một chút để sau đầu là mảng trơn.');
  if(Math.max(l||0,q||0)>.1)bg.push('Cất bớt đồ nhỏ, dây điện, ổ cắm lọt vào khung. Chỉ giữ một hai món có ý nghĩa.');
  pre.push(['Nền phía sau',bg]);
  const po=[];
  po.push(s.hands=='near'?'Hai tay đang ở trước người, giữ vậy. Nếu cầm thư, hoa hay cốc thì nâng lên ngang ngực và nghiêng về phía máy cho thấy rõ.':s.hands=='down'?'Hai tay đang thả xuôi nên dễ trông cứng. Cho một tay vào túi, hoặc đưa họ cầm một món gì đó.':s.hands=='none'?'Có tay bị che hoặc ra ngoài khung. Nhắc họ để cả hai bàn tay lọt vào ảnh.':'Tay đang có động tác, giữ vậy. Nhắc thả lỏng ngón tay.');
  po.push(wide?'Dáng đang mở rộng, giữ vậy. Nhắc họ hạ vai, ngẩng cằm lên một chút.':s.sit?'Ngồi mép ghế, thẳng lưng, hạ vai, một chân đưa ra trước.':s.side?'Người đang quay nghiêng. Cho xoay ngực về phía máy thêm một chút để vai không bị che.':'Xoay người chếch khoảng 30 độ so với máy, dồn trọng lượng lên chân sau, hạ vai.');
  po.push(look?'Chụp ba kiểu nhìn: nhìn như bây giờ, nhìn ra chỗ sáng, rồi quay lại nhìn máy cười.':'Chụp ba kiểu nhìn: nhìn máy, nhìn ra chỗ sáng, rồi nhìn xuống tay.');
  pre.push(['Dáng và tay',po]);
  pre.push(['Lúc bấm',['Chụp liền 5 đến 10 tấm mỗi kiểu, vừa chụp vừa nói chuyện.','Phóng to xem mắt có nét và có nhắm không, rồi mới đổi chỗ.']]);
  return{shots,pre,pose:{k,asp,p,look,foot}}}
function sketch(o,b,pic){ // khung nên chụp: vẽ lại đúng dáng người trong ảnh vào vị trí mới
  const{k,asp,p,look}=o,H=b.w>1?150:200,W=H*b.w,s=H/(b.y1-b.y0),cx=b.cx??p.fx,X=x=>((x-cx)*asp*s+b.x*W),Y=y=>(y-b.y0)*s,P=i=>`${X(k[i].x).toFixed(1)} ${Y(k[i].y).toFixed(1)}`,r=p.r*s,ln=(a,w,c)=>`<path d="M${a.map(P).join('L')}" stroke="${c}" stroke-width="${w.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  const hx=X(p.fx),hy=Y(p.fy),A='#cfcfcf',D='#9a9a9a';
  return`<svg style="width:min(100%,${Math.round(300*W/H)}px)" viewBox="0 0 ${W} ${H}" role="img" aria-label="Khung nên chụp"><path fill="#4a4a4a" d="M0 0h${W}v${H}H0z"/>${ln([24,26,28,32],r*.85,D)}${ln([23,25,27,31],r*.85,A)}${ln([12,14,16],r*.6,D)}<path d="M${P(11)}L${P(12)}L${P(24)}L${P(23)}Z" fill="${A}" stroke="${A}" stroke-width="${(r*.9).toFixed(1)}" stroke-linejoin="round"/><path d="M${hx} ${hy}L${((X(k[11].x)+X(k[12].x))/2).toFixed(1)} ${((Y(k[11].y)+Y(k[12].y))/2).toFixed(1)}" stroke="${A}" stroke-width="${(r*.7).toFixed(1)}"/>${ln([11,13,15],r*.6,'#e6e6e6')}<ellipse cx="${hx}" cy="${hy-r*.15}" rx="${r*.95}" ry="${r*1.2}" fill="#f4f4f4"/><image href="${pic}" x="${X(0)}" y="${Y(0)}" width="${asp*s}" height="${s}" preserveAspectRatio="none"/><path d="M${W/3} 0V${H}M${W*2/3} 0V${H}M0 ${H/3}H${W}M0 ${H*2/3}H${W}" stroke="#fff" stroke-opacity=".35" stroke-width=".7"/>${look&&hy>0?`<path d="M${hx+look*r*1.4} ${hy}h${look*W*.2}m${-look*7} -5l${look*7} 5l${-look*7} 5" stroke="#ffd76a" stroke-width="2.5" fill="none"/>`:''}</svg>`}
