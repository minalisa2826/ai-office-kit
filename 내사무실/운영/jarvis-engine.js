// 자비스 관제실 그리기 엔진: AI-Office-Studio.html에서 떼어 와 여러 자리 동시 작업을 받도록 고친 것.
// 다시 만들려면 원본에서 같은 부분을 떼어 같은 수정을 한다. 화면 데이터는 받지 않고 그리기만 한다.
function makeStation(C,mk){
let X_={};
const pi=Math.PI, tau=2*pi, {sin,cos,abs,pow,floor,min,max}=Math;
const sea='#53ecff', white='#edf6ff', gray='#a4bad1', mint='#66f2be', peach='#ffba73', violet='#c3a4ff',blue='#77adff';
const colors=[sea,peach,violet,'#ff95b0',blue,mint],who=['서진','도현','유나','지안','이준','하린'],roles=['리서처','기획자','디자이너','법무검토','개발자','보안관제'];
const labels=[...roles,'최종 결재'];
const station=[[246,235],[246,406],[246,577],[782,577],[782,406],[782,235]];
let g=C,t=0,active=-1,back;
function clamp(v,a=0,b=1){return max(a,min(v,b))}
function mix(a,b,u){return a+(b-a)*u}
function ease(u){u=clamp(u);return u*u*(3-2*u)}
function phase(a,b){return ease((t-a)/(b-a))}
function gate(a,b,d=.4){return phase(a,a+d)*(1-phase(b-d,b))}
function rgb(hex,a){return hex+'00'.slice(0,0)+Math.round(255*clamp(a)).toString(16).padStart(2,'0')}
function rr(x,y,w,h,r,f,s,l=1){
g.beginPath();g.roundRect(x,y,w,h,r);fill(f,s,l)}
function fill(f,s,l=1){if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=l;g.stroke()}}
function el(x,y,w,h,f,s,l=1){g.beginPath();g.ellipse(x,y,w,h,0,0,tau);fill(f,s,l)}
function poly(points,f,s,l=1){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(f)g.closePath();fill(f,s,l)}
const line=(x,y,X,Y,s,l=1)=>poly([[x,y],[X,Y]],null,s,l);
function glow(x,y,r,c,a=1,sy=1){g.save();g.translate(x,y);g.scale(1,sy);let grad=g.createRadialGradient(0,0,0,0,0,r);grad.addColorStop(0,rgb(c,a));grad.addColorStop(.52,rgb(c,a*.29));grad.addColorStop(1,rgb(c,0));el(0,0,r,r,grad);g.restore()}
function grad(x,y,X,Y,...cols){let p=g.createLinearGradient(x,y,X,Y);cols.forEach((c,i)=>p.addColorStop(i/(cols.length-1),c));return p}
function text(x,y,str,n=20,c=white,wt=500,align='left',family='Nanum Gothic',limit=2000){
if(str==='✓'){poly([[x-n*.32,y],[x-n*.09,y+n*.25],[x+n*.36,y-n*.3]],null,c,n*.14);return}g.font=(wt>=750?800:wt>=600?700:400)+' '+n+'px "'+family+'","Nanum Gothic","Malgun Gothic",sans-serif';g.textBaseline='middle';g.textAlign=align;g.fillStyle=c;g.fillText(str,x,y,limit)}
const mono=(x,y,str,n=16,c=gray,align='left',bold=600)=>text(x,y,str,n,c,bold,align,'Nanum Gothic');
const center=(x,y,str,n=18,c=white,wt=600)=>text(x,y,str,n,c,wt,'center');
function ring(x,y,r,a,b,col,l=1){g.beginPath();g.arc(x,y,r,a,b);fill(null,col,l)}
function glowLine(x,y,X,Y,c,l=2){line(x,y,X,Y,rgb(c,.09),l+9);line(x,y,X,Y,rgb(c,.22),l+3);line(x,y,X,Y,c,l)}
function box(x,y,w,h,d,top,front,side){
poly([[x,y],[x+d,y-d*.62],[x+w+d,y-d*.62],[x+w,y]],top);
poly([[x+w,y],[x+w+d,y-d*.62],[x+w+d,y+h-d*.62],[x+w,y+h]],side);rr(x,y,w,h,1,front)}
function plant(x,y,s=1){
g.save();g.translate(x,y);g.scale(s,s);
el(0,3,32,8,'#03091699');rr(-16,-25,32,28,7,grad(-16,0,16,0,'#495d75','#869bb0','#3f5368'));el(0,-24,17,6,'#203649','#88afbd',2);
for(let k=0;k<7;k++){g.save();g.translate(0,-23);g.rotate(-1.13+k*.36);let h=33+14*cos(k*2.1);
g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-14,-h*.48,0,-h);g.quadraticCurveTo(16,-h*.42,0,0);fill(grad(0,0,2,-h,'#116364',k%2?'#70d9b2':'#47a992'));g.restore()}
g.restore()}
const ink='#20243c',pur='#7042ec',pap='#ffffff',warm='#c44f19';
const fitted=(x,y,v,w,n=20,c=ink)=>text(x,y,v,n,c,700,'center','Nanum Gothic',w);
function tiny(i,x,y,z,walk=false,carry=false,work=false){
 const stroke='#242135',hair=['#322435','#202338','#663c38','#32212c','#26273a','#35243b','#282339'][i],coat=['#98d3ff','#8bdbcc','#ffb4c9','#bbaafa','#ffca79','#9edfc9','#7875dd'][i];
 g.save();g.translate(x,y);g.scale(z,z);el(0,0,32,6,'#2d21442a');
 let u=sin(t*(walk?15:3)+i);g.translate(0,walk?-abs(u)*7:u*1.6);
 for(let j of [-1,1]){
 const a=j*(walk?u*11:0);
 line(j*7,-21,j*9+a,-4,stroke,5);line(j*10+a,-3,j*14+a,-3,stroke,5)
 }
 if([0,2,5,6].includes(i))rr(-30,-83,60,55,15,hair,stroke,3);
 rr(-16,-48,32,32,9,coat,stroke,3);
 poly([[-10,-43],[0,-32],[10,-43]],pap);line(0,-32,0,-19,stroke,1);
 for(let j of [-1,1]){let a=-21+(work?j*u*5:0)-(walk?j*u*10:0);line(j*13,-39,j*21,a,stroke,5);el(j*21,a,4,4,'#ffdfc9',stroke,2)}
 if(i===3)el(0,-94,12,12,hair,stroke,3);
 if(i===2)for(let j of [-1,1])el(j*26,-70,10,12,hair,stroke,3);
 el(0,-68,29,28,hair,stroke,3);el(0,-63,25,22,'#ffe6d2',stroke,2.5);
 poly([[-25,-65],[-26,-78],[-10,-90],[13,-89],[26,-76],[24,-64],[12,-75],[15,-70],[0,-76],[-9,-71],[-6,-78]],hair);
 if(i===4){rr(-26,-92,52,15,7,'#ffad4e',stroke,2.5);rr(-29,-83,58,6,3,'#fa8d32',stroke,2)}
 for(let j of [-1,1]){
 if([1,3,5].includes(i)){el(j*11,-63,9,8,'#ffffff44',stroke,2.5);line(-2,-63,2,-63,stroke,2)}
 el(j*10,-63,2.4,(t*1.2+i)%4<.13?.5:3.6,stroke);el(j*16,-55,4,2.6,'#ffa896')
 }
 poly([[-4,-55],[0,-52],[4,-55]],null,stroke,1.9);
 if(i===0||i===6){g.beginPath();g.arc(0,-68,33,3.13,6.28);fill(null,stroke,4);for(let j of [-1,1])rr(j*30-5,-75,10,21,5,coat,stroke,3)}
 if(i===2||i===5){el(19,-84,6,5,coat);el(27,-87,6,5,coat)}
 if(carry){g.rotate(.15);rr(1,-48,32,39,3,pap,stroke,2.5);for(let j=0;j<4;j++)line(7,-40+j*7,26,-40+j*7,j?ink:pur,2);el(26,-16,5,5,'#ffd7bd',stroke,2)}
 g.restore()
}
function shrub(x,y,z=1){
 g.save();g.translate(x,y);g.scale(z,z);el(0,0,25,6,'#27395426');
 for(let i=-2;i<=2;i++){g.save();g.translate(0,-15);g.rotate(i*.48);el(0,-21,9,24,['#559a77','#337757','#75b582','#448c6c','#72b588'][i+2]);g.restore()}
 poly([[-17,-23],[17,-23],[13,0],[-13,0]],grad(-17,0,17,0,'#ffffff','#ced5dc'));rr(-19,-26,38,6,2,pap);g.restore()
}
const P=['#65e2da','#a3baff','#d0afea','#f5bf8c','#87cafa','#85dfb5'],ice='#e9edef',slate='#93a4ae',aqua=P[0],black='#06090d';
const en=(x,y,v,n=24,c=ice,w=600,h='left')=>text(x,y,v,n,c,w,h,'Arial');
const tech=(x,y,v,n=18,c=slate,h='left')=>text(x,y,v,n,c,400,h,'Consolas');
function casing(d,paint,edge,w=1){g.beginPath();for(const [m,...v] of d)g[m+'To'](...v);g.closePath();fill(paint,edge,w)}
function surface(d,paint,edge,w=1){casing(d.map((v,j)=>[!j?'move':v.length===2?'line':v.length===4?'quadraticCurve':'bezierCurve',...v]),paint,edge,w)}

const wardrobe=['#384e5e','#966144','#5b584e','#3b5369','#46665e','#263447','#7a625a','#7c8179','#29394c','#595558','#5d5248','#69777c'];
function professional(i,x,y,z=1,dir=1,walk=false,file=false,work=false,pace=1){
 const s=sin(t*pace*14+i),w=walk?s:0,j=wardrobe[i%12],skin=['#e5b18d','#be8969','#edba93','#a96f50','#deb18b','#ebbc98'][i%6],hair=['#241e1b','#432b22','#241e1a','#201e20','#392e26','#281f1a'][i%6],trouser=['#24282e','#393a3a','#383334','#1c2933'][i%4];
 g.save();g.translate(x,y);g.scale(dir*z,z);g.lineCap='round';g.lineJoin='round';
 el(0,0,16,4,'#241f1d40');el(-6,0,22,3,'#2e242028');
 let h=abs(w)*2.7;
 for(let m of [1,-1]){
 let k=m*w*15,up=walk?max(0,m*cos(t*14*pace+i))*6:0,end=k+m*4;
 line(m*5,-40-h,m*5+3+k*.44,-23-up*.54,trouser,9);
 line(m*5+3+k*.44,-23-up*.54,end,-5-up,trouser,7.3);
 line(end-1,-3-up,end+7,-3-up,'#1b1c1d',5)
 }
 g.translate(0,-h);let lean=work?sin(t*3+i)*.024+.07:walk?.09:0;g.rotate(lean);
 let arm=(m)=>{
 let ex=11*m+2-w*m*5,ey=-51+sin(t*3+i),X=file?18:work?23+sin(t*9+i+m)*3:11*m+3-w*m*13,Y=file?-50:work?-47+sin(t*11+m)*2:-37-abs(w*5);
 line(m*9,-62,ex,ey,j,8);line(ex,ey,X,Y,j,7);el(X,Y,3.7,4,skin)
 };
 arm(1);
 rr(-4,-74,9,17,3,skin);
 surface([[-11,-62],[-6,-66],[5,-66],[11,-62],[9,-49],[11,-36],[-11,-36],[-9,-50]],grad(-14,-55,14,-55,'#1f2429',j,j,'#96938b'));
 poly([[-4,-66],[6,-65],[5,-49]],'#f3ede1');poly([[-8,-64],[-2,-66],[5,-49],[-6,-59],[-4,-60]],'#ffffff35');
 if(i%3===0)poly([[0,-64],[4,-64],[6,-52],[3,-50]],'#8b4b37');
 arm(-1);if(file){g.save();g.translate(16,-51);g.rotate(.17);rr(-7,-10,18,22,1,'#d18a36','#825521');rr(-6,-8,16,18,1,'#ffefd0');rr(-5,-6,14,4,0,'#4a7370');line(-4,2,7,2,'#9a8264');el(-5,5,3,3,skin);g.restore()}
 g.save();g.translate(0,-77+(work?.95*sin(t*4+i):0));g.rotate(work?.19:-.04);
 if(i%3===1)rr(-12,-8,18,25,7,hair);
 el(1,-1,10.7,12.6,skin);el(10,1,2.2,2,skin);
 surface([[-10,5],[-15,-12,-4,-17],[8,-17,12,-9],[13,-4],[6,-7],[0,-3],[-3,4],[-5,6]],hair);
 if(i%4===2)el(-9,-9,6.4,6.4,hair);
 if(i%3===1){el(-9,1,5,11,hair);line(-10,-8,-6,-12,'#8f6551',1.3)}
 el(-3,1,2.3,3,skin);el(7.5,-1,1.15,1.25,'#372218');
 if(i%3===0){rr(4,-4,7,5,1,null,'#383332',1.1);line(-2,-3,4,-2,'#383332',1)}
 g.restore();g.restore()
}
let shellCache;
function headquarters(team,mode,idx,u,hand,film=false,focus=-1){
 const W=852,H=170,D=120,carbon='#2c363b',amber='#ffb457',glass='#bcd3d8';
 const p=(x,d,h)=>[50+x+.55*d,569+.039*x-.39*d-h];
 const shape=(pts,f,s,l)=>poly(pts.map(v=>p(...v)),f,s,l);
 const beam=(x,d,h,X,B,Z,c,w=1)=>line(...p(x,d,h),...p(X,B,Z),c,w);
 function block(x,d,h,w,v,z,top,front,right,edge){
 let A=x+w,B=d+v,C=h+z;
 shape([[A,d,h],[A,B,h],[A,B,C],[A,d,C]],right,edge,.55);
 shape([[x,d,h],[A,d,h],[A,d,C],[x,d,C]],front,edge,.55);
 shape([[x,d,C],[A,d,C],[A,B,C],[x,B,C]],top,edge,.55)
 }
 function front(x,d,h,f){g.save();g.translate(...p(x,d,h));g.transform(1,.039,0,1,0,0);f();g.restore()}
 function green(x,d,z,v){
 let [xx,yy]=p(x,d,z);g.save();g.translate(xx,yy);g.scale(v,v);el(0,0,18,4,'#43322439');
 for(let j=-4;j<=4;j++){
 g.save();g.translate(0,-18);g.rotate(.28*j);let h=18+8*cos(j*2.6);
 el(0,-h,5.8,h,grad(-5,0,5,0,'#294537','#728762','#486547'));line(0,-6,0,-h*1.7,'#82956a',.75);g.restore()
 }
 poly([[-15,-24],[15,-24],[11,0],[-11,0]],grad(-14,0,14,0,'#beb3a1','#f9f3e6','#9a907e'));el(0,-23,15,3,'#71685c');g.restore()
 }
 function workstation(x,d,h,n){
 shape([[x-16,d-8,h+.7],[x+190,d-8,h+.7],[x+210,d+47,h+.7],[x-8,d+47,h+.7]],'#49371b29');
 for(let j of [0,149])block(x+5+j,d,h,9,39,37,'#aaa699','#423e38','#292c2b');
 block(x+10,d+3,h,35,32,34,'#d3c4a8','#e5dfd0','#91836d');for(let j=0;j<3;j++)beam(x+11,d+3,h+j*11,x+44,d+3,h+j*11,'#9c9688',.75);
 block(x,d,h+37,173,43,4,'#f6d2a7','#be8a60','#95613f');
 for(let j=0;j<2;j++){
 let X=x+23+j*56;
 block(X+18,d+20,h+41,12,10,16,'#414c50','#45484a','#1e272d');
 block(X,d+18,h+48,52,6,35,'#616663','#1c2629','#0d181e');
 front(X+3,d+17,h+80,()=>{
 rr(0,0,46,28,1,n===2&&!j?'#f1ebd5':'#2c4449');
 if(n===2&&!j){rr(16,5,13,21,3,'#70946b');rr(16,3,13,4,1,'#2f543d')}
 else if((n+j)%2){for(let k=0;k<7;k++)rr(4+k*6,24-(k*7+n*4)%17,3,2+(k*7+n*4)%17,0,k%2?'#afbda8':'#cea67b')}
 else{rr(3,4,20,2,1,'#e4b88b');for(let k=0;k<4;k++)rr(3,10+k*4,20+(k*5+n*3)%19,1.6,1,'#89b7b7')}
 })
 }
 block(x+59,d+5,h+41,40,9,2,'#585d59','#313636','#423d34');
 for(let k=0;k<3;k++)block(x+140,d+10,h+41+k*3,22,16,2,'#fff6e3','#c9c3ae','#a29880');
 green(x+158,d+30,h+41,.36);
 }
 if(!shellCache){
 let old=g;shellCache=mk(1542,930);g=shellCache.getContext('2d');g.scale(1.5,1.5);g.lineJoin='round';g.lineCap='round';
 rr(0,0,1028,620,0,grad(0,0,820,620,'#e7e3d9','#eae8e1','#d1cabc'));
 for(let i=0;i<18;i++)el(512,548,450+i*2.6,50+i,'#302c2410');
 for(let f=0;f<3;f++){
 let z=f*H;
 block(0,0,z-16,W,D,16,'#c4b9a6','#273236','#4a5050');
 for(let j=0;j<24;j++)beam(5+j*36,1,z+.1,5+j*36,D,z+.1,'#a4988859',.9);
 for(let j=0;j<6;j++)beam(2,1+j*21,z+.1,W,1+j*21,z+.1,'#988b7b60',.8);
 block(0,0,z,9,D,155,'#d8c5a7','#454849','#e7d8c1');
 block(0,D-7,z,W,7,154,'#ccc','#938d7e','#494c4b');
 for(let side=0;side<2;side++){
 let x=side?486:9;
 for(let j=0;j<4;j++){
 let X=x+j*89;
 front(X,D-8,z+153,()=>{
 rr(0,0,87,153,0,grad(0,0,0,153,'#99aeb7','#ebf2eb','#adc3c7'));
 for(let l=0;l<8;l++){let hh=33+((l*17+j*23+f*41)%66);rr(l*11,153-hh,12,hh,0,'#7f9b9f70');for(let r=0;r<4;r++)rr(l*11+2,157-hh+7*r,5,3,0,'#fcfff455')}
 poly([[0,0],[35,0],[86,119],[86,153],[70,153]],'#ffffff30');rr(0,0,4,153,0,'#626e6d');rr(0,105,87,3,0,'#657473')
 })
 }
 let shelf=x+(side?253:0);
 if((f===2&&side)||(f===1&&!side)||(f===0&&side)){
 let B=shelf-(side?44:8);
 block(B,90,z,107,22,147,'#6c5c4c','#ab9879','#887967');
 for(let n=0;n<24;n++)beam(B+4*n,89,z,B+4*n,89,z+145,'#856f503f',1.5);
 front(B+3,86,z+127,()=>{
 rr(0,0,99,76,2,'#473d34');rr(3,3,93,70,1,f===2?'#243134':'#f1ecdf');
 if(f===2){
 for(let n=0;n<8;n++)rr(10+n*10,60-4*n,6,5+4*n,0,n===7?'#f4a656':'#708b89');
 poly([[9,53],[31,43],[45,44],[72,28],[85,23]],null,'#edb465',2);
 tech(9,15,'7 DAY PLAN',10,'#fffaf2')
 } else if(f===1){
 ['#b3b77e','#e09b76','#f1d599','#2c5549','#b5bcb2','#5b8070'].forEach((col,n)=>rr(8+(n%3)*29,9+floor(n/3)*30,24,24,0,col))
 } else { en(50,30,'STUDIO',17,'#25453d',700,'center');tech(50,51,'01  /  LAB',10,'#536f60','center')}
 });
 block(B,74,z,101,29,37,'#ddc3a1','#d7c7b1','#a98e72');beam(B+50,73,z+3,B+50,73,z+36,'#90785e',1.1)
 }else{
 block(shelf,85,z,95,27,145,'#ab8866','#5d4937','#785e46');
 for(let level=0;level<4;level++){
 for(let k=0;k<13;k++){
 let bh=14+floor((sin(k*175+level*97)+1)*6);
 block(shelf+3+k*6.9,79,z+level*34+4,5.6,13,bh,'#cfc4aa',['#a27a54','#ece1c8','#454d45','#88523e','#738989','#d2bd9e'][(k*7+level*3+f)%6],'#75664e')
 }
 block(shelf,76,z+level*34,95,31,4,'#b9976f','#c69c71','#76523b');
 beam(shelf+3,77,z+level*34+31,shelf+91,77,z+level*34+31,'#ffc881',1.5)
 }
 }
 let lx=x+(side?115:187);
 for(let dx of [-47,47])beam(lx+dx,50,z+158,lx+dx,50,z+125,'#4d524f',1.6);
 block(lx-80,45,z+121,160,9,6,'#252a29','#353934','#1e1e1c');beam(lx-78,46,z+121,lx+79,46,z+121,'#fff4cc',3.2);
 let [xx,yy]=p(lx,50,z+115);glow(xx,yy,139,'#ffcb7b',.41,.57);
 green(x+(side?224:110),91,z,1.19);
 }
 for(let dx of [367,473])block(dx,0,z,11,120,H,'#76807e','#20292d','#384143');
 front(378,62,z+H,()=>{rr(0,0,95,H,0,grad(0,0,95,0,'#2c3536','#526465','#192527'));
 for(let k=0;k<6;k++)rr(6+k*16,0,1.4,H,0,'#b8c6be38')});
 block(W-10,0,z,10,D,H,'#b3aea0','#333e40','#777a70');
 shape([[W,2,z],[W,D,z],[W,D,z+151],[W,2,z+151]],'#b4cbceaa');
 for(let y of [4,56,117])beam(W,y,z,W,y,z+156,'#32393a',4);
 for(let k=0;k<2;k++)workstation(k?541:134,42,z,k+2*f);
 green(41,19,z,1.12);green(819,15,z,1.15);
 }
 
 block(0,0,H*3-15,W,120,16,'#eae7db','#3a4241','#6a716e');
 for(let f=0;f<3;f++){
  for(let j of [0,1]){
   const x=j?484:0,z=H*f;
   front(x,0,z+151,()=>{
    rr(0,0,368,7,0,'#0f19215c');
    rr(14,0,72,4,0,['#80bda6','#f7bc84','#8dc5d7'][f]);
   })
   let [sx,sy]=p(x+174,1,z+139)
   glow(sx,sy,172,['#fff5be','#ffd07b','#9de9ff'][f],.16,.54)
  }
 }
 for(let j=0;j<5;j++){
  let x=43+j*43
  block(x,30,H*3,36,62,2,'#949d9c','#444f55','#6d7879')
  for(let k=0;k<4;k++)beam(x+3,37+k*13,H*3+2,x+31,37+k*13,H*3+2,'#cedad9',1.7)
 }
 for(let x of [665,765]){block(x,45,H*3,68,55,8,'#e9e5db','#b5b2a4','#a5a091')
 for(let j=0;j<6;j++)beam(x+8+9*j,52,H*3+8,x+8+9*j,93,H*3+8,'#899897',3)}
 
 for(let k=0;k<3;k++)beam(0,0,3*H-15-k*H,W,0,3*H-15-k*H,'#f3d197',1.6);
 g=old
 }
 g.drawImage(shellCache,0,0,1028,620);

 let hot=mode==='playing'||mode==='paused'?idx:-1,done=mode==='review'||mode==='done',travel=hand&&u>=0&&u<2.7;
 let from=travel?hand.from:0,to=travel?hand.to:0,F=floor(from/2),T=floor(to/2),cross=travel&&T!==F;
 let v=cross?phaseLift(u):0;
 function phaseLift(s){return ease((s-.68)/.92)}
 const X=i=>i%2?561:295;
 let lift=cross?mix(F,T,v):idx>=0?floor(idx/2):1-cos(t*1.1);
 let ly=H*lift;
 const crew=(i,x,d,z,sc,dir,walk,doc,work,pace)=>professional(i,...p(x,d,z),sc,dir,walk,doc,work,pace);
 for(let f=0;f<3;f++){
 let z=f*H;
 for(let k=0;k<2;k++){
 let n=f*2+k,left=k===0,filled=!!team[n],live=n===hot,emphasis=live||focus===f;
 let x=left?0:484;
 let loc=left?211:615;
 front(x,0,z,()=>{
 rr(0,0,368,16,0,emphasis?'#7f4625':'#2c3639');if(filled){rr(12,4,6,7,2,live?'#ffc567':done||idx>n?'#81d0ad':'#96a5a6');fitted(183,7.7,film?depts[n].toUpperCase():team[n].name+'  /  '+team[n].role,305,15,emphasis?'#fff0bb':'#eef2eb')}
 });
 if(!filled)continue;
 if(live){
 let [xx,yy]=p(loc,45,z+65);glow(xx,yy,89,'#ffd183',.27,.7);
 beam(loc-53,60,z+84,loc+57,60,z+84,amber,2.6);
 let a=loc-53+109*((t*1.38)%1);beam(a,60,z+84,a,60,z+51,'#f8c7807a',2)
 }
 let home=X(n);
 if(!travel||from!==n){
 let op=(t*(.76+.06*n)+n*1.61)%5.4,visit=ease(op/.92)*(1-ease((op-1.57)/1.04)),step=live?0:visit;
 let xx=home+(left?-85:85)*step,sign=(left?-1:1)*(op<1.57||live?1:-1);
 if(step===0)sign=left?-1:1;
 crew(n,xx,25,z,1.01,sign,step>0&&step<1,step>.4&&op>1.55,step===0||live,1);
 if(live){
 let [ax,ay]=p(xx,25,z+109+2*sin(t*4));
 el(ax,ay,7,7,'#f1a24b','#fff5d4',2);glow(ax,ay,19,'#ffb657',.6)
 }
 }
 // The studio assistants move materials between shelving and the workbench.
 let q=t*(1.3+.12*k+.07*f)+f*3.2+k*4.25;
 let xp=left?87+32*sin(q):753-25*sin(q);
 crew(n+6,xp,47,z,.89,(left?1:-1)*(cos(q)>0?1:-1),abs(cos(q))>.2,sin(q)>.05,abs(cos(q))<=.2,1.15);
 }
 }
 // Glass lift, counterweights and dispatch panel
 for(let l of [387,464])beam(l,26,0,l,26,H*3-12,'#aebdba',2);
 block(379,11,ly,90,42,6,'#dbdcd7','#8a9b98','#697572');
 front(379,12,ly+128,()=>{
 rr(0,0,90,123,1,'#d6f4fb52','#f3f3ec',1.6);rr(1,0,88,6,1,'#fff0ba');rr(2,7,86,111,1,grad(0,0,90,120,'#ffffff36','#ffffff08','#a5bec344'));line(45,6,45,122,'#dce4e1',1.6)
 });
 for(let f=0;f<3;f++)front(384,0,H*f+157,()=>{
 let current=focus<0?f===floor(hot/2):focus===f;rr(0,0,78,24,2,current?'#bb602b':'#182a30');
 tech(39,12,(f+1)+'F',17,current?'#fff9d7':'#c2d0cd','center')
 });
 if(travel){
 let xx,zz,dir,doc=true,move=true,sc=1;
 if(cross){
 xx=mix(X(from),420,ease(u/.68));zz=H*lift;dir=from%2?-1:1;
 if(u>=.68&&u<1.6){move=false;sc=.94}
 if(u>=1.6){xx=mix(420,X(to)+(to%2?-48:48),ease((u-1.6)/.72));dir=to%2?1:-1;doc=u<2.34}
 if(u>2.32){let p=ease((u-2.32)/.38);dir*=-1;sc=1-p}
 }else{
 let dir1=X(to)>X(from)?1:-1;
 let step=u<1.48?ease(u/1.48):1-ease((u-1.48)/1.22);
 xx=mix(X(from),X(to)-dir1*45,step);zz=H*F;dir=u<1.48?dir1:-dir1;doc=u<1.48
 }
 crew(from,xx,9,zz,sc,dir,move,doc,false,1.2);
 if(doc){let [xx1,yy1]=p(xx,9,zz+109);rr(xx1-39,yy1-10,78,19,4,'#f4b566');fitted(xx1,yy1,film?filesPM[from]:team[from].out,71,12,'#382c20')}
 }else{crew(9,417,15,ly+5,.89,1,false,true,false,1)}
}

function tick(x,y,c,r=15){el(x,y,r,r,c);center(x,y,'✓',r*1.25,black)}

// Midnight control room. Coordinates use a 1028 × 620 stage.
const stations=[[225,212,.78],[184,376,.88],[149,557,1.00],[879,557,1.00],[844,376,.88],[803,212,.78]];
const beamBlue='#62e8ff', cyan='#39ccff',snow='#d5fbff',voidInk='#020811';
const podLight=['#4fe3ff','#85bcff','#bba1ff','#ffb476','#67e7d5','#74bfff'];
const steel=(x,w)=>grad(x,0,x+w,0,'#0a1323','#34516e','#1b314a','#091323','#1b3048');
function place(x,y,s,f,flip=1){g.save();g.translate(x,y);g.scale(s*flip,s);f();g.restore()}
function strip(x,y,X,Y,c,w=1){line(x,y,X,Y,rgb(c,.06),w+13);line(x,y,X,Y,rgb(c,.19),w+4);line(x,y,X,Y,c,w)}
function roomBackdrop(){
 let seed=379;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 rr(0,0,1028,620,0,grad(0,0,0,200,'#020a1c','#102a55','#355580','#18316a'))
 for(let j=0;j<238;j++)el(rand()*1028,rand()*140,.56,.56,rgb('#e4fbff',rand()*.68))
 for(let layer=0;layer<3;layer++){
  for(let x=-40;x<1040;){
   let w=14+rand()*(16+layer*11),y=25+rand()*102+layer*16
   if(x>345&&x<680)y+=40;
   let tint=['#162f56','#091e3c','#06132c'][layer];
   rr(x,y,w,196-y,0,tint);rr(x+4,y-7,w*.5,9,0,tint)
   if(rand()>.62){line(x+w*.45,y,x+w*.45,y-21,tint,1.3);el(x+w*.45,y-21,1,1,'#ff8d72');glow(x+w*.45,y-21,6,'#ff703b',.65)}
   if(rand()>.72){rr(x+2,y+1,1.7,154,0,'#3e89bb');rr(x+3,y+1,w-7,2,0,'#6cdffc')}
   for(let h=y+5;h<183;h+=5)for(let k=x+4;k<x+w-3;k+=5){
    if(rand()>.52)rr(k,h,2+rand()*2,1.9,0,rgb(rand()<.18?'#ffc28e':'#6cb4ed',.12+rand()*.68))}
   x+=w+rand()*11
  }
 }
 rr(0,0,1028,210,0,grad(0,0,0,190,'#0208136b','#122b5712','#040e20df'))
 for(let j=0;j<9;j++){
  let x=64+j*111;poly([[x,0],[x+55,0],[x-17,178],[x-68,178]],'#99e7ff07')
  rr(x,0,9,194,0,steel(x,9));line(x+9,0,x+9,185,'#5a9cc35c')
 }
 for(let y of [15,129,162]){rr(0,y,1028,6,0,'#050e1e');line(0,y+5,1028,y+5,'#4785ae60')}
 for(let d of [0,1])place(d?1028:0,0,1,()=>{
  poly([[0,0],[359,0],[318,23],[0,50]],'#091325');poly([[0,42],[318,16],[359,0],[363,3],[321,26],[0,54]],steel(0,352));
  strip(42,42,297,21,'#88deff',2.7);strip(306,20,318,19,cyan,2)
  for(let x of [0,98,299]){rr(x,0,18,179,0,steel(x,18));rr(x+2,32,2,66,0,'#416988');rr(x+5,30,3,45,1,'#061024')}
  for(let x of [0,43]){
   rr(x,46,42,156,3,'#030c19','#263d55')
   for(let j=0;j<10;j++){let y=51+13*j;rr(x+3,y,36,10,1,steel(x,36));rr(x+5,y+2,31,6,0,'#0b1628')
    for(let k=0;k<4;k++)rr(x+8+k*3,y+3,1,4,0,'#213851')
    for(let k=0;k<3;k++)rr(x+23+k*4,y+4,2,2,0,rand()>.6?rand()>.7?peach:sea:'#274565')}
  }
  strip(89,48,89,172,cyan,1.6)
 },d?-1:1)
 rr(0,175,1028,445,0,grad(0,175,0,620,'#152f4f','#0c1e35','#0c1728','#060d1b'))
 rr(0,155,1028,25,0,grad(0,155,0,181,'#30475d','#0c1622','#020713'))
 strip(0,179,1028,179,'#51adce',1.2)
 for(let i=-8;i<=8;i++){let x=514+i*73;
  line(x,180,514+i*202,620,'#030918b3',2);line(x+1,180,514+i*202+1,620,'#7ba3c62a',.9)}
 for(let y of [201,238,286,348,425,522,618]){
  line(0,y,1028,y,'#020813',2);line(0,y+1,1028,y+1,'#4361826b',.9)
  for(let i=-6;i<=6;i++){let x=514+i*(73+(y-180)*.293);for(let h of [5,-5])el(x+h,y+4,1.2,.75,'#7297b367')}
 }
 for(let j=0;j<80;j++){let x=rand()*1028;glow(x,187,1+rand()*7,cyan,.06,6+rand()*12)}
 for(let d of [-1,1]){
  for(let k of [0,1,2]){
   let x=514+d*(128+8*k)
   poly([[x,304],[x+d*42,351],[x+d*42,429],[x+d*9,473],[x+d*9,563],[x+d*38,606]],null,'#2e506a',.9)
   for(let j=0;j<6;j++)line(x+d*32,371+j*7,x+d*39,373+j*7,'#386180',1.2)
  }
 }
 glow(514,354,245,'#1db1ff',.18,1.68)
 glow(514,342,58,'#56dcff',.22,4.2)
 for(let y=396;y<560;y+=3){let l=rand()*45;line(514-l,y,514+l,y,rgb('#4dabfc',rand()*.13))}
 for(let d of [-1,1])for(let j=0;j<9;j++)line(514+d*(182+j*7),585,514+d*(178+j*7),591,'#5587ab88',2)
}
function screen(i,x,y,w,h,c){
 g.save();g.translate(x,y);g.scale(w/100,h/60);
 rr(-3,-4,106,68,4,grad(0,-4,0,64,'#6d90b0','#10263e','#020612'),'#020711',1.7)
 rr(-1,-1,102,62,2,'#031124','#020710',1.5);rr(2,2,96,56,2,grad(0,2,0,58,rgb(c,.22),'#07172b'))
 rr(6,6,25,2,1,c);for(let k=0;k<3;k++)el(88+k*3,7,.95,.95,c);
 if(i===0||i===4){
 for(let j=0;j<5;j++)line(7,15+j*9,94,15+j*9,'#436c9088',.7)
 for(let j=0;j<14;j++){let v=4+abs(sin(i+j*1.8))*j*1.9;rr(7+j*6.3,52-v,4,v,0,rgb(c,.53))}
 let vals=[0,2,7,5,14,16,12,20,24,22,34];poly(vals.map((v,k)=>[8+8.3*k,46-v]),null,'#d8fcff',1.55);el(91,12,2,2,snow)
 }else if(i===2){
 for(let k=0;k<3;k++){
  rr(6+30*k,13,26,39,2,[c,'#91cffd','#ffccb3'][k]);el(19+30*k,31,11,11,'#ffffff50')
  rr(15+30*k,23,8,19,2,'#245464');rr(15+30*k,21,8,4,1,'#082237')
 }}else if(i===5){
 ring(28,33,15,0,tau,'#1d465e',7);ring(28,33,15,0,4.38,c,7);ring(28,33,15,4.7,5.7,'#ffc189',7)
 for(let j=0;j<5;j++)rr(55,16+j*8,18+j*4,3,1,j===0?snow:c)
 }else for(let j=0;j<7;j++){rr(7,14+6*j,4,2,1,c);rr(16,14+6*j,12+abs(sin(j*31))*31,2,1,j%2?c:'#9dcae8');rr(67,14+6*j,13+8*cos(j*3),2,1,'#7a96bd')}
 rr(0,59,100,1,0,rgb(c,.6));g.restore()
}
function deskPod(i){
 let [x,y,s]=stations[i],c=podLight[i];place(x,y,s,()=>{
 glow(4,0,171,'#00020c',.97,.31);glow(0,6,135,c,.22,.37)
 function slab(y,h,w,d,f){
 const p=[[-w+10,y],[-w,y-12],[-w+20,y-d+6],[-w+30,y-d],[w-30,y-d],[w-20,y-d+6],[w,y-12],[w-10,y]]
 for(let j=0;j<h;j+=1.2)poly(p.map(a=>[a[0],a[1]+h-j]),j<3?'#020612':'#172944')
 poly(p,f,'#54708b',1.2)
 }
 slab(-6,8,127,54,grad(-125,0,125,0,'#102035','#2a4057','#112439'));strip(-105,1,105,1,c,1.3)
 for(let j of [-1,1]){
 let dx=j===-1?-98:53;
 rr(dx,-52,45,41,3,steel(dx,45),'#061220',1);rr(dx+4,-42,37,26,2,'#0a192b')
 for(let k=0;k<3;k++){rr(dx+5,-41+k*9,35,7,1,'#253749');rr(dx+15,-40+k*9,12,1,0,'#627890')}
 }
 rr(-56,-48,112,28,2,'#070e1e');strip(-48,-35,48,-35,rgb(c,.5),1)
 slab(-52,8,117,58,grad(0,-108,0,-51,'#47647e','#1b314d','#476078'));line(-102,-51,102,-51,'#8a9daf',1)
 for(let k of [-1,1]){
 let dx=k<0?-78:2
 rr(dx+24,-95,25,16,2,steel(dx+24,25));rr(dx+11,-81,51,4,2,'#07152a')
 place(dx+38,-114,1,()=>{g.transform(1,k*.05,0,1,0,0);screen(k===-1?i:(i+2)%6,-36,-20,72,46,k<0?c:'#66bfff')})
 }
 glow(0,-85,98,c,.105,.67)
 poly([[-36,-71],[24,-71],[28,-57],[-41,-57]],'#091b2d','#6d8cac',.9)
 for(let j=0;j<4;j++)for(let k=0;k<14;k++)rr(-33+k*4.1,-69+j*2.8,3,1.5,.4,j%2?'#50758e':'#669bb7')
 el(43,-64,5,6,'#0a192b','#6486a1');line(43,-68,43,-65,c)
 for(let j=0;j<3;j++)rr(-95,-67-3*j,25,3,1,j===2?'#d9eaf4':'#8595a6')
 rr(77,-86,13,18,2,grad(77,0,90,0,'#50667e','#ccdfee','#8193ae'));el(83,-86,7,2,'#162336','#bed7e2',1.5)
 for(let j=0;j<4;j++)rr(-10+j*6,-49,4,1.5,0,c)
 },i<3?1:-1)
}
function dais(){
 const x=514,y=319;
 glow(x,y,232,'#128cff',.3,.45)
 for(let j=0;j<84;j++){let a=tau*j/84;line(x+147*cos(a),y+56*sin(a),x+(j%7?151:160)*cos(a),y+(j%7?58:62)*sin(a),j%7?'#527da5':cyan,1.8)}
 for(let [w,Y,h]of [[137,323,13],[123,309,10],[98,300,8]]){
 for(let j=h;j>0;j--)el(x,Y+j,w,w*.345,steel(x-w,w*2))
 el(x,Y,w,w*.345,grad(x-w,0,x+w,0,'#1d324d','#416681','#0c1931','#224962'),'#7797ac',1)
 el(x,Y,w-7,w*.345-3,'#061730',cyan,1.8)
 }
 el(x,298,82,26,'#054983',snow,2);glow(x,301,104,cyan,.76,.46);
}
let roomImage=null;
function holo(power){
 const X=514,Y=162+4*sin(t*1.8),r=84+2*sin(t*2);
 for(let k=0;k<5;k++){let a=t*1.1+k*1.256;g.beginPath();g.ellipse(514,319,132,44,0,a,a+.64);fill(null,cyan,2)}
 for(let k=0;k<4;k++){let u=(t*.8+k*.25)%1;el(514,300-u*48,67-u*26,19-u*8,null,rgb(snow,(1-u)*.76),1.3)}
 g.save();g.globalCompositeOperation='lighter';
 poly([[466,300],[562,300],[600,160],[428,160]],grad(0,173,0,301,'#3d90ff00','#158aff34','#27caff56'))
 for(let j=0;j<44;j++){let u=(t*.62+j*.273)%1,x=514+sin(28*j)*(43+u*30);line(x,298-u*106,x,298-u*106-(3+j%9),rgb(cyan,.12+u*.14),.9)}
 glow(514,296,98,beamBlue,.65,.28);glow(514,255,19,cyan,.43,2.6)
 g.translate(X,Y);glow(0,0,225,'#147dff',.37+power*.12);glow(0,0,111,'#008cfd',.21);
 for(let i=0;i<3;i++){
 g.save();g.rotate([-0.42,.72,1.45][i]+sin(t*.6+i)*.17)
 let w=144-i*8,h=38+i*3;
 el(0,0,w,h,null,'#4b96ff55',1)
 let a=t*(i===1?-.94:.72)+i*2.71;
 g.beginPath();g.ellipse(0,0,w,h,0,a-1.5,a);fill(null,i===1?'#649eff':'#53e1ff',1.4)
 glow(w*cos(a),h*sin(a),11,cyan,.94);el(w*cos(a),h*sin(a),2,2,snow);g.restore()
 }
 for(let i=0;i<108;i++){let a=t*.16+i*tau/108;line(103*cos(a),103*sin(a),(i%9?106:114)*cos(a),(i%9?106:114)*sin(a),i%9?'#6bdeff60':'#64dbff',1.3)}
 g.restore()
 g.save();g.translate(X,Y)
 let f=g.createRadialGradient(-15,-19,0,0,0,r)
 ;['#104497','#041939','#082554','#0b568d','#21bbef'].forEach((c,i)=>f.addColorStop([0,.32,.72,.94,1][i],c))
 el(0,0,r,r,f,'#83fbff',1.6);g.globalCompositeOperation='lighter';
 for(let j=-18;j<=18;j++){
  let a=j*pi/38,rad=r*cos(a),h=r*sin(a),pts=[];
  for(let k=0;k<=80;k++){
   let q=k*tau/80+t*.29,xx=rad*cos(q),z=rad*sin(q),yy=h*.93-z*.367;
   let u=xx*.92-yy*.39,v=xx*.39+yy*.92;
   pts.push([u,v]);if((k+j)%2===0&&j%2===0)el(u,v,.84,.84,'#4ddaffaa')
  }poly(pts,null,j%3?'#36adff47':'#46d6ffa3',.74)
 }
 for(let j=0;j<22;j++){
  let angle=t*.33+j*pi/11;let pts=[]
  for(let k=-24;k<=24;k++){
   let a=k*pi/48,u=r*cos(a)*cos(angle),v=r*(sin(a)*.93-cos(a)*sin(angle)*.367)
   pts.push([u*.92-v*.39,u*.39+v*.92])
  }poly(pts,null,'#3bbdf862',.76)
 }
 for(let j=0;j<4;j++){
 let w=29+j*12;
 for(let k=0;k<3;k++){let a=t*(j%2?-1:1)*.8+k*2.094+j;ring(0,0,w,a,a+1.52,'#60dcff9e',j===1?2:1)}
 }
 glow(0,0,55,cyan,.9);glow(0,0,28,sea,.92);glow(0,0,125,cyan,.58,.036);el(0,0,12+sin(t*4),12,snow)
 for(let j=0;j<60;j++){let q=j*7+t*.26,rad=r+10+22*sin(431*j+t*.8);el(rad*cos(q),rad*sin(q),j%5?.8:1.6,j%5?.8:1.6,beamBlue)}
 g.restore()
}
function operator(i,x,y,s,dir,walk,doc,typing){
 const c=podLight[i],edge='#07172c',shell=gradFor;
 function gradFor(x,w){return grad(x,0,x+w,0,'#3f5c82','#b9d4ed','#eefaff','#acc7df','#6580a0')}
 place(x,y,s,()=>{
 let phase=sin(t*14+i),rise=walk?abs(phase)*3:sin(t*3+i)*1.3;
 el(0,1,40,9,'#01070baa');glow(0,0,48,c,.25,.26)
 function joint(x,y,X,Y,w){line(x,y,X,Y,edge,w+4);line(x,y,X,Y,shell(min(x,X)-w/2,abs(x-X)+w),w);line(x-1,y,X-1,Y,'#fff9',w*.19)}
 for(let j of [-1,1]){
 let stride=walk?phase*15*j:0,up=walk?max(0,cos(t*14+i)*j)*8:0;
 let X=j*10+stride,K=j*9+stride*.56+5;
 joint(j*7,-39-rise,K,-24-up*.4,11);el(K,-24-up*.4,7,7,'#263e5a');joint(K,-23-up*.4,X,-9-up,10)
 rr(X-7,-12-up,19,12,5,edge);rr(X-6,-11-up,17,8,4,shell(X-6,17));rr(X+1,-5-up,9,2,1,c)
 }
 g.translate(0,-rise)
 rr(-13,-52,27,16,7,'#122039');rr(-7,-81,16,17,5,'#435771')
 function arm(j){
 let dx=walk?phase*16*j:0,hx=doc?28+6*j:typing?30+6*j:20*j+dx+6,hy=doc?-55:typing?-55+3*cos(t*14+j*1.6):-35-abs(dx)*.5;
 let ex=18*j+5+dx*.5,ey=-48;
 joint(15*j,-63,ex,ey,9);el(ex,ey,6,6,'#29435c');joint(ex,ey,hx,hy,9);el(hx,hy,6,6,edge);el(hx,hy,4,5,'#adcad8')
 }
 arm(1)
 rr(-17,-71,34,31,11,shell(-17,34),edge,1.6);rr(-6,-66,20,14,5,'#132742')
 rr(-2,-61,11,3,1,c);rr(-11,-46,16,2,1,'#445971')
 arm(-1)
 el(-14,-63,8,9,shell(-21,15),edge,1);el(-14,-63,4.6,5,'#224363');el(-14,-63,2,2,c)
 g.save();g.translate(1,sin(t*2+i)*1.5);g.rotate(typing?.082:.04*sin(t*3+i))
 rr(-25,-112,52,42,18,grad(-20,-111,0,-69,'#ffffff','#cde2fa','#7491ae','#334b68'),edge,1.4)
 rr(-17,-105,45,29,13,grad(0,-105,2,-76,'#305a76','#051729','#040912','#162839'),'#071321',2)
 rr(-12,-103,30,3,2,'#afe5ff52')
 let blink=(t+1.3*i)%4<.11
 for(let k of [0,16]){glow(k,-90,9,c,.74);rr(k-2.6,blink?-89:-95,5,blink?1.6:10,2.5,c)}
 rr(-28,-98,12,19,6,'#304665',edge);rr(-27,-97,8,16,4,shell(-27,8));rr(-25,-94,3,10,2,c)
 if(i===0||i===3||i===5){line(-21,-101,-26,-119,edge,3);el(-26,-119,3,3,c);glow(-26,-119,8,c,.6)}
 if(i===1||i===4){line(-23,-86,-8,-79,'#455b79',3);rr(-12,-82,11,5,2,c)}
 if(i===2){rr(-15,-113,28,5,2,c);line(-17,-103,-26,-115,'#deb8ff',2.2)}
 g.restore()
 if(doc){place(30,-58,1,()=>{
 g.rotate(.14);glow(0,0,40,c,.7);rr(-13,-17,26,34,3,'#0a425c',snow,2)
 rr(-9,-11,12,4,1,c);for(let k=0;k<4;k++)rr(-9,-3+4*k,17,1.5,1,'#d0fcff')
 })}
 },dir)
}
function midnight(a,idx,hand,u,mode){
 if(!roomImage){
  let old=g;roomImage=mk(2056,1240);g=roomImage.getContext('2d');g.scale(2,2);g.lineJoin=g.lineCap='round';roomBackdrop();
  for(let d of [-1,1]){plant(514+d*432,236,1.13);plant(514+d*476,380,1.28)}
  stations.forEach((_,i)=>deskPod(i));dais();g=old
 }
 g.drawImage(roomImage,0,0,1028,620);
 const moving=hand&&u>=0&&u<2.7,live=mode==='playing',hots=live?(X_.hots||[]):[],hot=hots.length?hots[0]:-1;
 const home=i=>{let [x,y,s]=stations[i];return [x+(i<3?1:-1)*s*80,y+4,s*.94]};
 for(const hot of hots){
 let [x,y,s]=stations[hot],c=(X_.warn||[]).includes(hot)?'#ffb476':podLight[hot],d=x<514?1:-1;
 let path=[[514,319],[514-d*114,326],[x+d*s*156,y+4],[x+d*s*92,y+4]]
 if(hot===2||hot===3)path.splice(2,0,[514-d*146,445])
 poly(path,null,rgb(c,.31),2);for(let i=0;i<3;i++){
 let p=((t*.56+i/3)%1)*(path.length-1),q=floor(p),[a,b]=path[q],[A,B]=path[q+1],X=mix(a,A,p-q),Y=mix(b,B,p-q);
 glow(X,Y,15,c,.85);el(X,Y,3,2,snow)}
 glow(x,y-s*104,110,c,.22,.66)
 strip(x-s*73,y-s*134,x+s*73,y-s*134,c,1.4)
 }
 holo(moving||X_.core?1:0)
 place(514,398,1,()=>{g.transform(1,0,0,.93,0,0);center(0,0,'총괄 · JARVIS',17,'#9be7ff');line(-79,0,-55,0,cyan);line(55,0,79,0,cyan)})
 let actors=[]
 for(let i=0;i<6;i++){
  let [x,y,s]=stations[i],c=podLight[i],h=hots.includes(i),dir=i<3?-1:1
  let [X,Y,S]=home(i),walk=false,doc=false
  if(moving&&hand.from===i){
   let [x2,y2,s2]=home(hand.to),p=u<1.42?ease(u/1.42):ease((2.7-u)/1.28)
   let same=(i<3)===(hand.to<3);
   let bias=same?(i<3?1:-1):0;
   let dest=x2+(same?bias*64:(x2>X?-67:67))
   X=mix(X,dest,p)+bias*29*sin(pi*p);Y=mix(Y,y2,p)-sin(pi*p)*16;S=mix(S,s2,p)
   dir=(dest>X?1:-1)*(u<1.42?1:-1);walk=true;doc=u<1.45;
   if(u>1.34&&u<2){let r=(u-1.34)/.66;el(x2,y2,36+r*42,8+14*r,null,rgb(c,1-r),2);glow(x2,y2-45,55,c,1-r)}
  }
  actors.push([i,X,Y,S,dir,walk,doc,!walk&&(h||sin(t*2.85+i*1.4)>.16)])
  place(x,y+22,1,()=>{
   if(h)glow(0,0,121,c,.22,.43)
   rr(-86,-15,172,30,8,h?'#12364a':'#071220f2',h?c:'#3c546e',1.2)
   el(-71,0,3.6,3.6,h?((X_.warn||[]).includes(i)?'#ffb476':c):(X_.done||[]).includes(i)?mint:'#526c85')
   fitted(6,0,a[i].name+' · '+a[i].role,138,15.7,h?snow:'#d2deef')
  })
 }
 for(let v of actors.sort((a,b)=>a[2]-b[2]))operator(...v)
}

function basic(a,idx,hand,u,mode){
 const accent='#6a43dd',pine='#307c67',paper='#fffefb'
 const live=mode==='playing',moving=hand&&u>=0&&u<2.7;
 const spots=[[202,316],[514,316],[826,316],[826,540],[514,540],[202,540]]
 const tag=(x,y,txt,w,bg,col,edge)=>{
  rr(x-w/2,y-15,w,35,15,'#291d4816');rr(x-w/2,y-17,w,34,15,bg,edge,1.4);fitted(x,y,txt,w-19,16.5,col)
 }
 rr(0,0,1028,620,0,'#f7f5fc')
 for(let j=0;j<1028;j+=36)line(j,0,j,620,'#eae6f1')
 for(let j=0;j<620;j+=36)line(0,j,1028,j,'#eae6f1')
 rr(306,-27,416,185,31,'#eae3ff')
 function cabinet(x,y){
  place(x,y,1,()=>{
   rr(-67,-75,134,82,9,'#40345221');rr(-67,-83,134,83,7,'#d6a16a','#ad805f',1.5)
   rr(-60,-76,120,68,3,'#956b52')
   for(let row of [0,1])for(let j=0;j<12;j++){
    let h=17+(j*17+row*3)%11,x=-56+j*9.4,y=-46+row*36;
    rr(x,y-h,8,h,1,['#e7cff4','#ffd389','#b0d8c8','#fff1d8','#fead93'][(j+row*3)%5]);rr(x+1,y-6,6,2,0,'#5844455e')
   }
   rr(-62,-46,124,5,1,'#ffdb9e');rr(-68,-85,136,9,3,'#ffe4bd')
  })
 }
 cabinet(161,130);shrub(266,110,1.14)
 rr(774,40,175,96,8,'#d8d1df');rr(774,34,175,96,8,paper,'#c6bfd6',3)
 for(let i=0;i<4;i++)rr(791,52+i*14,47-6*i,5,2,i===0?accent:'#c6b7fb')
 for(let i=0;i<3;i++)rr(848+i*30,47,23,26,1,['#ffbc99','#f8de86','#95dac7'][i])
 poly([[845,112],[865,89],[889,99],[927,82]],null,pine,3);el(927,82,4,4,pine)
 shrub(749,126,1.01)
 for(let x of [45,982])for(let y of [244,466])shrub(x,y,.88)
 tiny(6,514,121,1.03,false,mode==='review',true)
 rr(356,97,316,54,11,'#ba9dee');rr(356,91,316,55,11,paper,accent,1.7)
 center(514,106,'대표 책상',16,accent,800);center(514,129,'총괄디렉터가 업무를 배정합니다',16,ink)
 for(let i=0;i<6;i++){
  let [x,y]=spots[i],hot=idx===i&&live,done=i<idx||mode==='done'||mode==='review'
  let c=hot?accent:done?pine:'#4b4b62'
  place(x,y,1,()=>{
   if(hot)rr(-138,-140,276,206,26,'#eae3ff','#a08af1',1.8)
   el(0,-33,119,25,'#4a326717')
   for(let j of [-1,1])rr(95*j-10,-79,21,57,5,'#b7917e','#906f67',1.4)
   rr(-119,-107,238,70,12,'#d6a789','#9d7b72',1.6);rr(-119,-116,238,68,12,'#ffe4c8','#bd927b',1.6)
   rr(-32,-84,64,12,4,'#83849a');rr(-6,-96,12,19,2,'#9394a4')
   rr(-72,-134,144,56,9,'#33314a');rr(-68,-130,136,46,6,c)
   fitted(0,-116,hot||done?a[i].out:'0'+(i+1)+'   '+a[i].role,125,16.2,paper)
   rr(-47,-94,94,3,1,'#ffffff39');if(hot||done)rr(-47,-94,done?94:22+70*((t*.38)%1),3,1,'#9af6dd')
   rr(-44,-69,88,15,4,paper,'#a58b89');for(let m=0;m<13;m++)rr(-40+m*6.3,-65,4.2,7,1,'#b2afc6')
   el(59,-62,6,7,paper,'#a58b89')
   if(i%2===0)shrub(-92,-78,.44);else{
    for(let j=0;j<3;j++)rr(-109,-75-5*j,29,6,2,['#e89884','#7cc9bc','#fff9ed'][j],'#735652',.72)
   }
   ring(100,-77,6,-pi/2,pi/2,'#855a58',2);rr(83,-93,18,23,4,i%2?'#a5dbd2':'#fff7ea','#875f5a')
   el(92,-92,9,3,'#8d6157',paper,1.3)
   tag(0,31,a[i].name+' · '+a[i].role,177,hot?accent:paper,hot?paper:ink,hot?accent:'#dcd6e9')
  })
 }
 for(let i=0;i<6;i++)if(!moving||hand.from!==i)tiny(i,spots[i][0],spots[i][1]+8,.94,false,false,live&&i===idx)
 if(moving){
  let i=hand.from,[x,y]=spots[i],[X,Y]=spots[hand.to],p=u<1.5?ease(u/1.5):ease((2.7-u)/1.2);
  X+=X>x?-74:74;let xx=mix(x,X,p),yy=mix(y,Y,p)-18*sin(p*pi);
  el(xx,yy,36,8,'#bca2ff88',accent,1.4);tiny(i,xx,yy,1.04,true,u<1.5)
  tag(xx,yy-123,u<1.5?a[i].out+' 전달':a[hand.to].name+' 인수',152,accent,paper,accent)
 }
}


return function draw(k,time,team,idx,hand,u,mode,extra){X_=extra||{};
 t=time;g.save();g.scale(g.canvas.width/1028,g.canvas.height/620);g.lineCap=g.lineJoin='round';
 if(k===0)midnight(team,idx,hand,u,mode);
 if(k===1)basic(team,idx,hand,u,mode);
 if(k===2)headquarters(team,mode,idx,u,hand);
 g.restore()
}
}
