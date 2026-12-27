const fs=require('fs'),{GIFEncoder}=require('gifenc'),{PNG}=require('pngjs')
const W=600,H=194,L=W*H, pal=[], lookup=new Map()
let img=new Uint8Array(L), seed=128, R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296), ri=(a,b)=>a+Math.floor(R()*(b-a+1)),rnd=Math.round
function color(a){
 if(typeof a==='number')return a
 if(!lookup.has(a)){const i=pal.length;pal.push(a.match(/../g).map(v=>parseInt(v,16)));lookup.set(a,i)}
 return lookup.get(a)
}
function blend(a,b,t){a=pal[color(a)];b=pal[color(b)];return color(a.map((v,i)=>rnd(v*(1-t)+b[i]*t).toString(16).padStart(2,'0')).join(''))}
function pixel(x,y,c){x=rnd(x);y=rnd(y);if(x>=0&&x<W&&y>=0&&y<H)img[y*W+x]=color(c)}
function rect(x,y,w,h,c){x=rnd(x);y=rnd(y);w=rnd(w);h=rnd(h);let col=color(c);if(w<1||x>=W||x+w<=0)return;for(let j=Math.max(0,y);j<Math.min(H,y+h);j++)img.fill(col,j*W+Math.max(0,x),j*W+Math.min(W,x+w))}
function ellipse(x,y,rx,ry,c){x=rnd(x);y=rnd(y);for(let j=-Math.floor(ry);j<=ry;j++){let k=rnd(rx*Math.sqrt(1-j*j/(ry*ry)));rect(x-k,y+j,k*2+1,1,c)}}
function line(x0,y0,x1,y1,c,r=0){let n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));for(let i=0;i<=n;i++){let x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;if(r)ellipse(x,y,r,r,c);else pixel(x,y,c)}}
function poly(pts,c){let y=pts.map(p=>p[1]);for(let j=Math.floor(Math.min(...y));j<=Math.max(...y);j++){let hits=[];for(let i=0;i<pts.length;i++){let [a,b]=pts[i],[d,e]=pts[(i+1)%pts.length];if((b<=j&&e>j)||(e<=j&&b>j))hits.push(a+(d-a)*(j-b)/(e-b))}hits.sort((a,b)=>a-b);for(let i=0;i<hits.length-1;i+=2)rect(rnd(hits[i]),j,rnd(hits[i+1])-rnd(hits[i])+1,1,c)}}
const ink='16162f',white='fff5d9',sun='ffd27a',light='ff9b56'
let stops=[[0,'111630'],[23,'24204e'],[43,'493172'],[62,'a65181'],[84,'f98274'],[105,'ffc483'],[122,'ffe496']]
for(let i=0;i<stops.length-1;i++){
 let [a,p]=stops[i],[b,q]=stops[i+1]
 for(let y=a;y<b;y++){let c=blend(p,q,Math.floor((y-a)/(b-a)*12)/12);rect(0,y,W,1,c)}
}
for(let i=0;i<225;i++){let x=ri(0,599),y=ri(0,69);if(x>23&&x<316&&y>17)continue;pixel(x,y,['605482','8576aa','a694b5','f1c2ba'][ri(0,3)])}
const glints=[[20,19],[143,9],[259,15],[392,28],[564,26],[337,38],[484,11],[575,68]]
for (let n=3;n>=0;n--)ellipse(401,87,26+6*n,26+6*n,['fff7c5','ffcf85','ffa771','ff906f'][n])
for(let y=84;y<111;y+=5)rect(369,y,63,1,'ffbc7a')
function cloud(x,y,w,high,mid,lo,hi){
 let n=ri(5,11)
 for(let i=0;i<n;i++){
 let a=ri(0,w-1),h=rnd(high*(.3+.7*R())*(1-Math.abs(a/w-.5)))
 let ww=Math.min(w-a,ri(8,rnd(w*.65)))
 for(let j=0;j<h;j++){let l=rnd(j*ww/h*.33);rect(x+a+l,y-j,ww-l*2+ri(0,4),1,j===0?hi:j<h*.6?mid:lo)}
 }
 for(let i=0;i<12;i++)rect(x+ri(-8,w),y+ri(-2,4),ri(1,rnd(w/4)),1,i%3?mid:hi)
}
for(let a of [[-40,75,98,8],[48,84,84,5],[207,75,82,5],[300,83,66,7],[360,71,62,6],[432,59,42,5],[474,48,105,10],[556,69,70,9],[308,52,57,3]])cloud(...a,'ba5b83','9f4a7a','ff9272')
cloud(115,91,86,4,'fb9576','ff987b','ffd28e')
cloud(410,90,61,4,'ffb368','ffb368','fff4a9')
cloud(26,98,80,6,'ed7974','dd6776','ffb278')
function ridge(points,fill,snow,shade,bright){
 let ys=[]
 for(let k=1;k<points.length;k++){
  let [a,b]=points[k-1],[d,e]=points[k],z=0
  for(let x=a;x<d;x++){
   z=z*.64+(R()-.5)*2.8
   let y=rnd(b+(e-b)*(x-a)/(d-a)+z)
   ys[x]=y;rect(x,y,1,150-y,fill)
  }
 }
 if(!snow)return
 for(let x=0;x<W;x++){
  let y=ys[x],r=Math.max(0,112-y),lit=ys[x+4]>y
  if(r<=0)continue
  if(lit||R()<.37) {
    let size=rnd(r*(lit?.4:.18)*R())+1
    line(x,y,x-size*.78,y+size,lit?snow:shade)
    if(size>3&&R()<.6)line(x-1,y+2,x-size,y+size+4,shade)
    if(lit&&R()<.7)rect(x,y,1,ri(1,2),bright)
  }
 }
 for(let i=0;i<225;i++){let x=ri(1,598),y=ys[x]+ri(3,12);if(y>117)continue;let a=ri(1,7);line(x,y,x-a,y+a*1.35,shade)}
}
ridge([[0,97],[41,84],[62,95],[97,88],[116,93],[142,77],[159,90],[196,80],[211,97],[241,82],[249,89],[268,78],[285,90],[331,65],[355,87],[380,76],[400,97],[436,87],[448,92],[485,72],[514,91],[568,82],[600,103]],'94517c')
ridge([[0,80],[17,87],[43,107],[74,98],[91,110],[124,84],[142,98],[170,82],[177,88],[194,69],[213,86],[224,83],[234,96],[262,112],[300,87],[319,92],[336,88],[373,105],[409,97],[426,107],[444,99],[461,106],[490,89],[517,97],[564,80],[580,87],[600,70]],'514279','f39988','9a6b9d','ffd2a0')
ridge([[0,100],[18,94],[55,115],[92,108],[128,122],[146,107],[176,113],[214,99],[241,117],[282,104],[325,120],[375,114],[414,123],[448,115],[494,119],[534,108],[571,113],[600,96]],'403967')
ridge([[0,115],[68,132],[110,119],[139,136],[186,123],[230,130],[270,123],[309,127],[351,108],[391,118],[411,137],[469,119],[518,128],[558,112],[600,126]],'322c59')
// Kok Tobe TV tower
let xx=355
for(let [a,b,w] of [[23,80,0],[39,58,1],[69,116,2],[100,117,3],[58,61,3],[63,65,4],[66,70,3],[70,72,5],[72,75,4],[77,79,3],[50,53,2]]){
 rect(xx-w,a,w*2+1,b-a,'211f43');rect(xx+w,a,1,b-a,'df6e72')
 if(a>55&&a<80) rect(xx-w,a,w*2+1,1,'fb9676')
}
for(let y=23;y<47;y+=5)rect(xx,y,1,2,'ff8074')
for(let i=0;i<3;i++){
 let base=[138,150,165][i],co=['54406a','2b2952','1b1c3b'][i]
 rect(0,base,W,33,co)
 for(let x=-8;x<W;){
  let w=ri(4,14)+i*3, h=ri(5,18)+i*5
  if(R()<.07)h+=ri(5,14)
  let y=base-h
  rect(x,y,w,h,co);if(R()<.5)rect(x+3,y-ri(1,3),3,4,co)
  if(R()<.22)line(x+3,y-6,x+3,y,co)
  if(R()<.6)rect(x+w-2,y,2,h,['c26679','674170','40315b'][i])
  for(let xx=x+2;xx<x+w-2;xx+=3)for(let yy=y+2;yy<base;yy+=4) if(R()<.48)rect(xx,yy,ri(1,2),i===2?2:1,['ee9067','ffc482','d56976','85628a','564273'][ri(0,4)])
  x+=w+ri(0,3)
 }
}
// hotel Kazakhstan
rect(123,108,17,42,'27244d')
for(let j=0;j<6;j++){rect(124+3*j,105+(j%2),1,45,'9d5d79');rect(124+3*j,104+(j%2),1,3,sun)}
for(let y=111;y<145;y+=3)for(let x=125;x<140;x+=3)if(R()<.6)pixel(x,y,sun)
for(let k=0;k<58;k++){let x=ri(0,599),y=ri(149,161);ellipse(x,y,ri(4,10),ri(3,9),'171936')}
for(let i=0;i<330;i++){let x=ri(0,599),y=ri(138,163);if(R()<.6)rect(x,y,ri(1,3),1,['fc9c56','f55c52','ffc77b','ab4f7a'][ri(0,3)])}
function treetop(x,y,h,c){
 rect(x-1,y-h,2,h,c)
 for(let i=3;i<h;i++){let w=i*.19*(1-.4*((i/5)%1));line(x-w,y-h+i+ri(0,2),x,y-h+i,c,1);line(x+w,y-h+i+ri(0,2),x,y-h+i,c,1)}
}
for(let x of [1,12,19,25,32,37,46,56,70,265,284,291,312,319,327,335,566,574,581,590,598])treetop(x,169,ri(15,40)+(x<30||x>574?24:0),ink)
for(let j=0;j<2;j++)for(let x=0;x<168;x++)pixel(x,102+j*3+Math.sin(x/166*3.14)*15+x*.245,ink)
for(let [x,y] of [[39,122],[84,136],[91,138]]){line(x,y-1,x-3,y-4,ink);line(x,y-1,x+2,y-4,ink);rect(x-2,y-2,4,2,ink)}
const glyph={
 A:'01110/11011/11011/11111/11011/11011/11011',b:'11000/11000/11110/11011/11011/11011/11110',d:'00011/00011/01111/11011/11011/11011/01111',u:'00000/00000/11011/11011/11011/11011/01111',m:'00000000/00000000/11101110/11011011/11011011/11011011/11011011',t:'0110/0110/1111/0110/0110/0110/0011',a:'00000/00000/01110/00011/01111/11011/01111',l:'110/110/110/110/110/110/011',i:'11/00/11/11/11/11/11',p:'00000/00000/11110/11011/11011/11011/11110/11000/11000',
}
const mono={M:'10001/11011/10101/10001/10001/10001/10001',L:'1000/1000/1000/1000/1000/1000/1111',E:'1111/1000/1000/1110/1000/1000/1111',N:'10001/11001/11001/10101/10011/10011/10001',G:'01111/10000/10000/10111/10001/10001/01110',I:'111/010/010/010/010/010/111',R:'11110/10001/10001/11110/10100/10010/10001',A:'01110/10001/10001/11111/10001/10001/10001',T:'11111/00100/00100/00100/00100/00100/00100',Y:'10001/10001/01010/00100/00100/00100/00100',K:'10001/10010/10100/11000/10100/10010/10001',Z:'11111/00001/00010/00100/01000/10000/11111',' ':'000','/':'0001/0001/0010/0010/0100/1000/1000',',':'00/00/00/00/00/01/01/10'}
function type(str,x,y,s,col,font,spacing){
 for(let ch of str){
 const a=font[ch].split('/');for(let j=0;j<a.length;j++)for(let k=0;k<a[j].length;k++)if(a[j][k]==='1')rect(x+k*s,y+j*s,s,s,col)
 x+=a[0].length*s+spacing
 }return x
}
for(let [x,y,col] of [[30,25,'20193d'],[28,23,'20193d'],[28,21,'e28385'],[28,19,white]])type('Abdumutalip',x,y,5,col,glyph,4)
for(let [x,y] of [[30,66],[31,65],[31,66],[30,64],[29,65],[29,66],[30,67]])type('ML ENGINEER   /   ALMATY, KZ',x,y,1,'542955',mono,2)
type('ML ENGINEER   /   ALMATY, KZ',30,65,1,'fff1ce',mono,2)
fs.writeFileSync('bg.bin',img)
const bg=img.slice()
function save(tag,im){const p=new PNG({width:W*2,height:H*2});for(let y=0;y<H*2;y++)for(let x=0;x<W*2;x++){let rgb=pal[im[(y>>1)*W+(x>>1)]],o=(y*W*2+x)*4;p.data[o]=rgb[0];p.data[o+1]=rgb[1];p.data[o+2]=rgb[2];p.data[o+3]=255}
fs.writeFileSync(tag+'.png',PNG.sync.write(p,{colorType:2}))}
function scene(frame){
 img=bg.slice()
 seed=23
 const tick=frame%12,t=frame/(6*12)*Math.PI*2, offset=rnd(28*tick/12)
 for (let [x,y] of glints){let k=Math.cos(t*2+x)
  if(k>-.55){line(x-1,y,x+1,y,'db969e');line(x,y-2,x,y+2,'db969e')}
  if(k>.4) {line(x-2,y,x+2,y,'ffe8bc');line(x,y-3,x,y+3,'ffebb3')}
  pixel(x,y,white)
 }
 if(Math.sin(2*t)>.35)rect(354,22,3,2,'ff675d')
 // parapet, copper light on the edge, tile joints
 rect(0,158,W,36,'27203f');rect(0,158,W,1,'ff9666');rect(0,159,W,1,'7b3d68')
 rect(0,160,W,6,'59305c');rect(0,164,W,5,'4b2c53');rect(0,169,W,10,'3d2b50')
 rect(0,179,W,3,'8d4961');rect(0,179,W,1,'ff9062');rect(0,182,W,12,'18182f')
 rect(0,183,W,2,'2f2141')
 for(let i=-2;i<23;i++){let x=i*28-offset
  rect(x+12,161,7,1,'9b4964');rect(x+2,166,16,1,'72385d');rect(x+7,176,6,1,'563157')
  if(i%3===Math.floor(frame/12)%3){
    line(x+7,159,x-9,179,'28203e');line(x+9,159,x-7,179,'633460');rect(x-9,179,2,4,ink)
    rect(x+12,181,18,1,'bf615e');rect(x+40,174,3,1,'77415d');rect(x+22,178,18,1,'9e4d5b')
  }
  rect(x+7,187,12,1,'35213c');rect(x,191,4,1,'33213e')
 }
 for(let i=0;i<40;i++){let x=ri(381,455),y=ri(161,178);rect(x+Math.sin(t*3+i)*2,y,ri(1,7),1,['f08767','a45569','bd5c65'][i%3])}
 // The puppy: a corgi robot. One step cycle is 12 frames, and a paw on the ground moves back as fast as the tiles
 const X=470,Y=167,TAU=Math.PI*2,q=tick/12
 const O='1d1b36',D='c9602f',M='f58f3c',G='ffb457',P='ffd489',C='fff3da',K='f3cfae',B='3c5889',BL='7a9bc9',RO='ff8f86'
 const hop=rnd(1.4*Math.cos(TAU*2*q)),nod=rnd(1.4*Math.cos(TAU*2*(q-.12))),flap=rnd(1.6*Math.sin(TAU*2*(q-.2)))
 function paw(p){p=((p+q)%1+1)%1;return p<.5?[7-28*p,0]:[-7+28*(p-.5),-rnd(6*Math.sin(TAU*(p-.5)))]}
 function round(x,y,rx,ry,c,r=2){ellipse(x,y,rx+r,ry+r,O);ellipse(x,y,rx,ry,c)}
 ellipse(X-2,Y+2,56,6,'211932');ellipse(X,Y,44,4,'191933')
 function leg(x,p,near){let [dx,dy]=paw(p),fx=x+dx,fy=Y-3+dy,top=Y-24+hop
  line(x,top,fx,fy-2,O,8);ellipse(fx+2,fy-1,10,6,O)
  line(x,top,fx,fy-2,near?M:'a5492f',6);if(near)line(x-2,top,fx-2,fy-7,G,3)
  line(x+(fx-x)*.62,top+(fy-top)*.62,fx,fy-2,near?C:'a8808c',6)
  ellipse(fx+2,fy-1,8,4,near?C:'a8808c');rect(fx-4,fy+2,13,1,near?K:'7f5c70')
  if(near){rect(fx+3,fy,1,3,K);rect(fx+6,fy,1,3,K);round(x,top+3,4,4,B,1);ellipse(x-1,top+2,2,2,BL);pixel(x,top+3,O)}
 }
 const bx=X-14,by=Y-37+hop
 leg(bx-22,.5,false);leg(bx+30,0,false)
 // tail, wagging
 let w=Math.sin(TAU*2*q),tx=bx-42,ty=by-12
 for(let [c,r] of [[O,7],[M,5]])line(tx,ty,tx-9,ty-9+rnd(5*w),c,r)
 line(tx-6,ty-8+rnd(3*w),tx-10,ty-11+rnd(5*w),P,2);ellipse(tx-11,ty-11+rnd(6*w),3,3,C)
 // loaf, its chest first: only the front edge of that shows
 ellipse(bx+36,by+1,22,20,O)
 poly([[bx-47,by-6],[bx-44,by-15],[bx-36,by-21],[bx-20,by-23],[bx+26,by-23],[bx+44,by-14],[bx+47,by+6],[bx+40,by+17],[bx+20,by+21],[bx-26,by+21],[bx-40,by+17],[bx-47,by+8]],O)
 poly([[bx-45,by-6],[bx-42,by-14],[bx-35,by-19],[bx-20,by-21],[bx+26,by-21],[bx+42,by-13],[bx+45,by+6],[bx+38,by+15],[bx+20,by+19],[bx-26,by+19],[bx-38,by+15],[bx-45,by+7]],D)
 poly([[bx-45,by-6],[bx-42,by-14],[bx-35,by-19],[bx-20,by-21],[bx+26,by-21],[bx+42,by-13],[bx+44,by+4],[bx+30,by+10],[bx-30,by+11],[bx-44,by+5]],M)
 poly([[bx-41,by-13],[bx-35,by-18],[bx-20,by-20],[bx+24,by-20],[bx+24,by-15],[bx-28,by-14],[bx-40,by-8]],G)
 line(bx-34,by-18,bx+18,by-19,P)
 poly([[bx-34,by+14],[bx-20,by+12],[bx+28,by+12],[bx+38,by+14],[bx+20,by+19],[bx-26,by+19]],C)          // white tummy
 ellipse(bx+36,by+1,20,18,M);poly([[bx+42,by-14],[bx+51,by-8],[bx+54,by+2],[bx+49,by+12],[bx+40,by+16],[bx+30,by+15],[bx+38,by+4]],C);for(let [x,y] of [[46,3],[43,9],[49,-3]])rect(bx+x,by+y,4,1,K)
 // the little battery window
 rect(bx-14,by-9,23,13,O);rect(bx-13,by-8,21,11,P);rect(bx-12,by-7,19,9,'382747');for(let i of [0,1,2])rect(bx-10+i*6,by-5,4,5,i<2||frame%24<18?'8be28f':'4d5a5c');rect(bx+9,by-5,2,5,O)
 leg(bx-26,0,true);leg(bx+26,.5,true)
 // head
 const hx=X+35,hy=Y-66+nod
 // ears behind the face, the tips a little late
 for(let s of [-1,1]){let e=(c,r,dy)=>poly([[hx+s*(27+r),hy-9],[hx+s*(29+r)+(s<0?flap:-flap)*.6,hy-37-r+dy],[hx+s*(24)+(s<0?flap:-flap)*.6,hy-41-r+dy],[hx+s*(18-r)+(s<0?flap:-flap)*.4,hy-38-r+dy],[hx+s*(5-r),hy-20]],c)
  e(O,2,0);e(M,0,0);poly([[hx+s*24,hy-14],[hx+s*26,hy-32],[hx+s*23,hy-35],[hx+s*19,hy-32],[hx+s*12,hy-18]],RO);line(hx+s*25,hy-16,hx+s*26,hy-31,'ffb3a4')}
 // face
 ellipse(hx,hy,33,25,O);ellipse(hx,hy+5,35,20,O)
 ellipse(hx,hy,31,23,M);ellipse(hx,hy+5,33,18,M)
 ellipse(hx-3,hy-10,24,11,G);for(let i=0;i<4;i++)rect(hx-14+i*2,hy-21+i,6,1,P)
 ellipse(hx-16,hy+10,15,10,C);ellipse(hx+16,hy+10,15,10,C);ellipse(hx,hy+12,18,10,C)                 // cheeks
 poly([[hx-3,hy-22],[hx+3,hy-22],[hx+6,hy-4],[hx+10,hy+8],[hx-10,hy+8],[hx-6,hy-4]],C)                  // blaze
 rect(hx-13,hy+20,11,1,K);rect(hx+3,hy+21,9,1,K)
 // eyes
 for(let x of [-15,15]){
  if(frame===8||frame===9){rect(hx+x-4,hy+2,9,2,O)}
  else if(frame>=30&&frame<46){for(let i=0;i<6;i++){rect(hx+x-6+i,hy+3-i+(i===5?1:0),2,3,O);rect(hx+x+5-i,hy+3-i+(i===5?1:0),2,3,O)}}
  else{ellipse(hx+x,hy+1,5,6,O);ellipse(hx+x,hy+4,3,2,'5a3f6b');rect(hx+x-3,hy-3,3,3,white);rect(hx+x+2,hy+3,2,2,white)}
  rect(hx+x-3,hy-9,6,2,P)
 }
 ellipse(hx-23,hy+10,4,2,RO);ellipse(hx+23,hy+10,4,2,RO)
 // nose, smile, tongue
 rect(hx-3,hy+6,7,1,O);rect(hx-4,hy+7,9,3,O);rect(hx-2,hy+10,5,1,O);rect(hx-2,hy+7,3,1,'8a86a8')
 rect(hx,hy+11,1,3,O);line(hx-7,hy+13,hx-5,hy+15,O);line(hx-5,hy+15,hx-1,hy+14,O);line(hx+1,hy+14,hx+5,hy+15,O);line(hx+5,hy+15,hx+7,hy+13,O)
 let lick=rnd(1+Math.cos(TAU*2*(q-.1)));rect(hx-3,hy+15,7,4+lick,O);rect(hx-2,hy+15,5,3+lick,'ff7f87');rect(hx,hy+15,1,2+lick,'e0566c')
 // sky blue scarf with a golden sun
 let sx=hx-3,sy=hy+26
 poly([[sx-24,sy-5],[sx-12,sy-1],[sx+13,sy-1],[sx+25,sy-5],[sx+25,sy+3],[sx+13,sy+9],[sx-12,sy+9],[sx-25,sy+3]],O)
 poly([[sx-22,sy-2],[sx-12,sy+1],[sx+13,sy+1],[sx+23,sy-2],[sx+23,sy+2],[sx+13,sy+7],[sx-12,sy+7],[sx-23,sy+2]],'2ea9d6')
 poly([[sx-22,sy-2],[sx-12,sy+1],[sx+13,sy+1],[sx+23,sy-2],[sx+23,sy],[sx+13,sy+3],[sx-12,sy+3],[sx-22,sy]],'7fdcf2')
 poly([[sx-20,sy+5],[sx-4,sy+7],[sx-9+flap,sy+22],[sx-24+flap,sy+19]],O);poly([[sx-18,sy+6],[sx-6,sy+8],[sx-10+flap,sy+20],[sx-22+flap,sy+17]],'2ea9d6')
 ellipse(sx-13+rnd(flap*.6),sy+13,2,2,'ffd84f');for(let [x,y] of [[-4,0],[4,0],[0,-4],[0,4]])pixel(sx-13+rnd(flap*.6)+x,sy+13+y,'ffd84f')
 // a heart now and then
 if(frame>=24&&frame<52){let n=frame-24,x=hx+38+rnd(2*Math.sin(n/4)),y=hy-22-rnd(n*.8),c=n>22?'c9607c':'ff6f86'
  for(let [r,dc] of [[1,O],[0,c]]){if(r&&n>22)continue;rect(x-4-r,y-2,3+2*r,4,dc);rect(x+1-r,y-2,3+2*r,4,dc);rect(x-4-r,y-3+(r?0:1),3+2*r,1,dc);for(let i=0;i<5+r;i++)rect(x-4-r+i,y+1+i-r+ (r?1:0),8+2*r-2*i,1,dc)}
  if(n<=22)rect(x-3,y-1,2,1,'ffd0d4')}
 return img.slice()
}
let frames=Array.from({length:72},(_,i)=>scene(i))
console.log('colors',pal.length)
const out=process.argv[2]||'../readme-assets'
save(out+'/almaty',frames[34]);if(process.argv.includes('--still')){for(const i of [0,3,6,9,20,44])save(out+'/f'+i,frames[i]);process.exit()}
if(pal.length>254)throw Error("palette overflow")
let ix=pal.length;pal.push([0,0,0])
let gif=GIFEncoder()
for(let j=0;j<frames.length;j++){
 let fr=frames[j],last=frames[j-1],r=new Uint8Array(L*4)
 for(let i=0;i<L;i++){
   let x=(i%W)*2,y=Math.floor(i/W)*2,p=y*W*2+x
   r[p]=r[p+1]=r[p+W*2]=r[p+W*2+1]=last&&last[i]===fr[i]?ix:fr[i]
 }
 gif.writeFrame(r,W*2,H*2,{...(j===0?{palette:pal}:{}),transparent:!!j,transparentIndex:ix,delay:(Math.round((j+1)*4.6)-Math.round(j*4.6))*10,repeat:0,dispose:1})
}
gif.finish()
fs.writeFileSync(out+'/almaty.gif',gif.bytes())
