'use strict';
// Kamera-Test: findet die Scheibe, vergleicht nach jedem Wurf mit dem Bild davor und liest den neuen Pfeil aus.
const NUM=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],S=1300,PM=2.5,RAD=Math.PI/180;
const $=id=>document.getElementById(id);
// Ringkanten der Scheibe in mm, an echten Bildern gemessen (Winmau Blade 6: Doppel und Triple etwa 10 mm breit)
const BULL=16.9,T0=97.7,T1=107.9,D0=160.9,D1=171.1;
/* ---------- Bildhelfer ---------- */
function blur(a,w,h,sg){
  const r=Math.ceil(sg*3),k=[];let s=0;for(let i=-r;i<=r;i++){const v=Math.exp(-i*i/2/sg/sg);k.push(v);s+=v}
  const t=new Float32Array(a.length),o=new Float32Array(a.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let i=-r;i<=r;i++)v+=k[i+r]*a[y*w+Math.min(w-1,Math.max(0,x+i))];t[y*w+x]=v/s}
  for(let i=-r;i<=r;i++){const f=k[i+r]/s;for(let y=0;y<h;y++){const q=Math.min(h-1,Math.max(0,y+i))*w,p=y*w;for(let x=0;x<w;x++)o[p+x]+=f*t[q+x]}}
  return o}
function ext(a,w,h,r,big){ // groesster oder kleinster Nachbarwert
  const f=big?Math.max:Math.min,t=new Float32Array(a.length),o=new Float32Array(a.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=a[y*w+x];for(let i=-r;i<=r;i++){const q=x+i;if(q>=0&&q<w)v=f(v,a[y*w+q])}t[y*w+x]=v}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=t[y*w+x];for(let i=-r;i<=r;i++){const q=y+i;if(q>=0&&q<h)v=f(v,t[q*w+x])}o[y*w+x]=v}
  return o}
const bil=(a,w,h,x,y)=>{x=Math.min(w-1.001,Math.max(0,x));y=Math.min(h-1.001,Math.max(0,y));const i=x|0,j=y|0,u=x-i,v=y-j,p=j*w+i;return(a[p]*(1-u)+a[p+1]*u)*(1-v)+(a[p+w]*(1-u)+a[p+w+1]*u)*v};
function solve(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];if(Math.abs(A[i][i])<1e-14)return null;
  for(let j=i+1;j<n;j++){const f=A[j][i]/A[i][i];for(let k=i;k<n;k++)A[j][k]-=f*A[i][k];b[j]-=f*b[i]}}
  const x=Array(n);for(let i=n-1;i>=0;i--){let s=b[i];for(let k=i+1;k<n;k++)s-=A[i][k]*x[k];x[i]=s/A[i][i]}return x}
const pr=(h,x,y)=>{const w=h[6]*x+h[7]*y+1;return[(h[0]*x+h[1]*y+h[2])/w,(h[3]*x+h[4]*y+h[5])/w]};
function inv(h){const[a,b,c,d,e,f,g,k]=h,i=1,D=a*(e*i-f*k)-b*(d*i-f*g)+c*(d*k-e*g);
  const m=[e*i-f*k,c*k-b*i,b*f-c*e,f*g-d*i,a*i-c*g,c*d-a*f,d*k-e*g,b*g-a*k,a*e-b*d].map(v=>v/D);return m.map(v=>v/m[8]).slice(0,8)}
/* ---------- Scheibe finden (Einheit der Scheibe: 100 mm, y nach unten) ---------- */
function findBoard(px,W,H){
  const n=W*H,G=new Float32Array(n),R=new Float32Array(n),g0=new Float32Array(n);
  for(let i=0;i<n;i++){const r=px[4*i],g=px[4*i+1],b=px[4*i+2],M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,s=M?255*d/M:0;let q=0;
    if(d)q=M===r?30*((g-b)/d):M===g?60+30*(b-r)/d:120+30*(r-g)/d;if(q<0)q+=180;
    if(q>55&&q<95&&s>90&&M>50)G[i]=1;else if((q<10||q>170)&&s>140&&M>90)R[i]=1;g0[i]=g}
  const lab=new Int32Array(n),C=[],st=new Int32Array(n),min=150*(W/2016)**2;
  for(let i=0;i<n;i++)if(G[i]&&!lab[i]){let sp=0,a=0,sx=0,sy=0,x0=W,x1=0,y0=H,y1=0;const id=C.length+1;st[sp++]=i;lab[i]=id;
    while(sp){const p=st[--sp],x=p%W,y=(p/W)|0;a++;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      for(const q of[x?p-1:-1,x<W-1?p+1:-1,p-W,p+W])if(q>=0&&q<n&&G[q]&&!lab[q]){lab[q]=id;st[sp++]=q}}
    C.push({id,a,x:sx/a,y:sy/a,x0,x1,y0,y1,w:x1-x0+1,h:y1-y0+1})}
  const K=C.filter(c=>c.a>Math.max(25,min*.3));let best=null;
  const Gs=blur(G,W,H,1.5),Rs=blur(R,W,H,1.5),gr=blur(g0,W,H,1.2);
  for(const b of K){const f=b.a/b.w/b.h,q=b.w/b.h;if(q<.45||q>2.2||f<.3||f>.95)continue;
    const m=Math.max(b.w,b.h);let red=0;for(let y=-m>>3;y<=m>>3;y++)for(let x=-m>>3;x<=m>>3;x++)red+=R[Math.round(b.y+y)*W+Math.round(b.x+x)]||0;if(!red)continue;
    const N=K.filter(c=>Math.hypot(c.x-b.x,c.y-b.y)<6.8*m);if(N.length<12)continue;
    const ids=new Set(N.map(c=>c.id)),P=[];
    for(let y=Math.max(0,Math.floor(b.y-8*m));y<Math.min(H,b.y+8*m);y++){let l=-1,r=-1;for(let x=0;x<W;x++)if(lab[y*W+x]&&ids.has(lab[y*W+x])){if(l<0)l=x;r=x}if(l>=0)P.push([l,y],[r,y])}
    P.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    const half=Q=>{const o=[];for(const p of Q){while(o.length>1&&cr(o[o.length-2],o[o.length-1],p)<=0)o.pop();o.push(p)}return o};
    const hull=[...half(P),...half([...P].reverse())],sc=5*m;
    const A=Array.from({length:5},()=>Array(5).fill(0)),B=Array(5).fill(0);
    for(const p of hull){const x=(p[0]-b.x)/sc,y=(p[1]-b.y)/sc,v=[x*x,x*y,y*y,x,y];for(let i=0;i<5;i++){B[i]+=v[i];for(let j=0;j<5;j++)A[i][j]+=v[i]*v[j]}}
    const c=solve(A,B);if(!c)continue;const[a,bb,cc,d,e]=c,D=4*a*cc-bb*bb;if(D<=0||a<=0)continue;
    const cx=(bb*e-2*cc*d)/D,cy=(bb*d-2*a*e)/D,F=1+a*cx*cx+bb*cx*cy+cc*cy*cy;
    // Q^(-1/2) fuer Q=[[a,b/2],[b/2,c]]/F
    const qa=a/F,qb=bb/2/F,qc=cc/F,det=qa*qc-qb*qb,ia=qc/det,ib=-qb/det,ic=qa/det,s=Math.sqrt(ia*ic-ib*ib),t=Math.sqrt(ia+ic+2*s);
    const M=[(ia+s)/t,ib/t,ib/t,(ic+s)/t].map(v=>v*sc/1.7),h0=q=>{const c=Math.cos(q),s=Math.sin(q);return[M[0]*c+M[1]*s,-M[0]*s+M[1]*c,b.x+cx*sc,M[2]*c+M[3]*s,-M[2]*s+M[3]*c,b.y+cy*sc,0,0]};
    const score=h=>{let v=0,k=0;for(const r of[1.03,1.66])for(let q=0;q<360;q+=1.5){const g=Math.round(q/18)%20%2===1,[x,y]=pr(h,r*Math.sin(q*RAD),-r*Math.cos(q*RAD)),z=bil(Gs,W,H,x,y)-bil(Rs,W,H,x,y);v+=g?z:-z;k++}return v/k};
    let h,top=-9;for(let q=-17.5;q<18;q+=.5){const x=h0(q*RAD),v=score(x);if(v>top){top=v;h=x}}
    if(top<.25)continue;
    let CC=new Float32Array(n);for(let i=0;i<n;i++)CC[i]=Math.abs(px[4*i]-px[4*i+1])/100;CC=blur(CC,W,H,1.2);
    const fit=refine(h,CC,gr,W,H,[.09,.06,.04,.03,.03,.03,.03,.03,.03]);if(!fit)continue;h=fit.h;const O=fit.O;let err;
    const I=inv(h);err=O.map(o=>{const p=pr(I,o[2],o[3]);return 100*Math.hypot(p[0]-o[0],p[1]-o[1])}).sort((a,b)=>a-b);
    const r={h,err:err[err.length>>1],n:O.length,score:score(h)};if(!best||r.score>best.score)best=r}
  return best&&best.score>.5&&best.err<2.5?best:null}
// Lage der Scheibe an Ringkanten und Draehten genau einpassen
function refine(h,CC,gr,W,H,ws){
  let O;for(const w of ws){O=[];
    const probe=(I,sg,lim,at,to)=>{let bv=lim,bi=-1,prev=[],P=[];for(let i=0;i<61;i++){const p=at(-w+2*w*i/60);P.push(p);prev.push(bil(I,W,H,p[0],p[1]))}
      for(let i=3;i<58;i++){const g=sg*(prev[i+1]-prev[i-1])/2;if(g>bv){bv=g;bi=i}}if(bi>0)O.push([...to,...P[bi]])};
    for(const[r,sg]of[[T0/100,1],[T1/100,-1],[D0/100,1],[D1/100,-1]])for(let i=0;i<120;i++){const q=18*(i/6|0)-6+12*(i%6)/5,s=Math.sin(q*RAD),c=-Math.cos(q*RAD);probe(CC,sg,.03,d=>pr(h,(r+d)*s,(r+d)*c),[r*s,r*c])}
    for(let i=0;i<20;i++){const q=(18*i+9)*RAD,sg=i%2?-1:1;for(let r=.3;r<1.58;r+=.06)if(r<.94||r>1.12)probe(gr,sg,1.5,d=>pr(h,r*Math.sin(q+d/r),-r*Math.cos(q+d/r)),[r*Math.sin(q),-r*Math.cos(q)])}
    if(O.length<150)return null;
    for(let it=0;it<12;it++){const A=Array.from({length:8},()=>Array(8).fill(0)),B=Array(8).fill(0);
      for(const[X,Y,u,v]of O){const w=h[6]*X+h[7]*Y+1,[x,y]=pr(h,X,Y),ex=u-x,ey=v-y,wt=1/Math.sqrt(1+(ex*ex+ey*ey)/2.25);
        for(const[J,e]of[[[X/w,Y/w,1/w,0,0,0,-x*X/w,-x*Y/w],ex],[[0,0,0,X/w,Y/w,1/w,-y*X/w,-y*Y/w],ey]])for(let i=0;i<8;i++){B[i]+=wt*J[i]*e;for(let j=0;j<8;j++)A[i][j]+=wt*J[i]*J[j]}}
      for(let i=0;i<8;i++)A[i][i]*=1+1e-6;const d=solve(A,B);if(!d)return null;h=h.map((v,i)=>v+d[i])}}
  return{h,O}}
// Lage im aktuellen Arbeitsbild nachfuehren: das iPad sinkt auf dem Stativ langsam ab
function follow(B,p){
  const CC=new Float32Array(S*S);for(let i=0;i<CC.length;i++)CC[i]=Math.abs(p[0][i]-p[1][i])/100;
  const q=refine(B.h,CC,p[1],S,S,[.05,.03,.03,.03,.03,.03,.03]);if(!q)return null;
  const I=inv(q.h),e=q.O.map(o=>{const p=pr(I,o[2],o[3]);return 100*Math.hypot(p[0]-o[0],p[1]-o[1])}).sort((a,b)=>a-b);
  const c=pr(q.h,0,0),c0=pr(B.h,0,0);return e[e.length>>1]<1.2&&Math.hypot(c[0]-c0[0],c[1]-c0[1])<20?{h:q.h,I}:null}
/* ---------- Arbeitsbild: Ausschnitt um die Scheibe, 2,5 Bildpunkte je mm ---------- */
function setup(h,W,H){
  const c=pr(h,0,0);let s=0;for(let q=0;q<360;q+=30){const p=pr(h,1.7*Math.sin(q*RAD),1.7*Math.cos(q*RAD));s=Math.max(s,Math.hypot(p[0]-c[0],p[1]-c[1]))}
  const k=PM*170/s,ox=S/2-c[0]*k,oy=S/2-c[1]*k,w=[h[0],h[1],h[2],h[3],h[4],h[5]].map((v,i)=>v*k);
  const g=[w[0]+ox*h[6],w[1]+ox*h[7],w[2]+ox,w[3]+oy*h[6],w[4]+oy*h[7],w[5]+oy,h[6],h[7]];
  // Lage im Raum: Brennweite aus der Verzerrung schaetzen, daraus die Richtung, in die ein Pfeil heraussteht
  const a=[h[0]-W/2*h[6],h[3]-H/2*h[6],h[6]],b=[h[1]-W/2*h[7],h[4]-H/2*h[7],h[7]],dot=(p,q)=>p[0]*q[0]+p[1]*q[1];
  const L=[];const n1=-dot(a,b)/(a[2]*b[2]),n2=-(dot(a,a)-dot(b,b))/(a[2]**2-b[2]**2);for(const v of[n1,n2])if(v>0&&isFinite(v))L.push([Math.sqrt(v),1]);
  let f=.85*Math.max(W,H),bv=1e9;for(let t=.6;t<8;t*=1.03){const F=t*Math.max(W,H),A=[a[0]/F,a[1]/F,a[2]],B=[b[0]/F,b[1]/F,b[2]],na=Math.hypot(...A),nb=Math.hypot(...B),e=Math.abs((A[0]*B[0]+A[1]*B[1]+A[2]*B[2])/na/nb)+Math.abs(Math.log(na/nb))+.004*Math.abs(Math.log(t/.85));if(e<bv){bv=e;f=F}}
  const A=[a[0]/f,a[1]/f,a[2]],B=[b[0]/f,b[1]/f,b[2]],T=[(h[2]-W/2)/f,(h[5]-H/2)/f,1],l=(Math.hypot(...A)+Math.hypot(...B))/2;
  let N=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]].map(v=>v/l);if(N[0]*T[0]+N[1]*T[1]+N[2]*T[2]>0)N=N.map(v=>-v);
  const out=(x,y,m)=>{const q=[0,1,2].map(i=>A[i]*x+B[i]*y+T[i]+N[i]*m/100);return[(q[0]/q[2]*f+W/2)*k+ox,(q[1]/q[2]*f+H/2)*k+oy]};
  const p0=out(0,0,0),p1=out(0,0,150);
  return{h:g,I:inv(g),k,ox,oy,out,f:f/Math.max(W,H),len:Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),dir:Math.atan2(p1[0]-p0[0],-(p1[1]-p0[1]))/RAD}}
function field(B,x,y){const p=pr(B.I,x,y),r=100*Math.hypot(...p),a=(Math.atan2(p[0],-p[1])/RAD+369)%360,n=NUM[(a/18)|0];
  const wire=Math.min(...[6.35,BULL,T0,T1,D0,D1].map(v=>Math.abs(v-r)),r>BULL&&r<D1?r*Math.sin(Math.min(a%18,18-a%18)*RAD):99);
  return{f:r<6.35?'Eye':r<BULL?'Bull':r>D1?'daneben':(r>T0&&r<T1?'T':r>D0?'D':'')+n,r,wire}}
const planes=px=>{const c=[0,1,2].map(()=>new Float32Array(S*S));for(let i=0;i<S*S;i++){c[0][i]=px[4*i];c[1][i]=px[4*i+1];c[2][i]=px[4*i+2]}return c.map(a=>blur(a,S,S,1.2))};
const mkRef=p=>({p,lo:p.map(a=>ext(a,S,S,2,false)),hi:p.map(a=>ext(a,S,S,2,true))});
function change(ref,p){ // Unterschied zum Bild davor, Licht und kleines Wackeln ausgeglichen
  const g=[0,1,2].map(c=>{const q=[];for(let i=0;i<S*S;i+=97)if(ref.p[c][i]>90&&p[c][i]>20)q.push(p[c][i]/ref.p[c][i]);q.sort((a,b)=>a-b);return q.length>50?q[q.length>>1]:1});
  let bs=1e18,dx=0,dy=0;const test=(x,y)=>{let s=0;for(let j=160;j<S-160;j+=9)for(let i=160;i<S-160;i+=9)s+=Math.min(30,Math.abs(p[1][(j+y)*S+i+x]/g[1]-ref.p[1][j*S+i]));s*=1+.0005*(x*x+y*y);if(s<bs){bs=s;dx=x;dy=y}};
  for(let y=-14;y<=14;y+=2)for(let x=-14;x<=14;x+=2)test(x,y);const X=dx,Y=dy;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)test(X+x,Y+y);
  const d=new Float32Array(S*S),w=new Float32Array(S*S),vis=new Float32Array(S*S);for(let j=16;j<S-16;j++)for(let i=16;i<S-16;i++){const k=j*S+i,q=k+dy*S+dx;let m=0;for(let c=0;c<3;c++){const v=p[c][q]/g[c],u=Math.max(v-ref.hi[c][k],ref.lo[c][k]-v);if(u>m)m=u}d[k]=m;const M=Math.max(ref.p[0][k],ref.p[1][k],ref.p[2][k]);vis[k]=Math.min(1,Math.max(0,(M-40)/50));w[k]=Math.max(0,m-.17*Math.max(0,M-40))}
  return{d,w,vis,dx,dy,g}}
const share=(B,d)=>{let n=0,k=0;for(let j=0;j<S;j+=5)for(let i=0;i<S;i+=5){const p=pr(B.I,i,j);if(p[0]*p[0]+p[1]*p[1]<2.89){k++;if(d[j*S+i]>22)n++}}return n/k};
/* ---------- Pfeil finden ---------- */
function findDarts(B,d,max,w=d,vis=null){ // w: Unterschied ohne weiche Schatten, zum Suchen; d: voller Unterschied, fuer die Spitze; vis: wo ein Pfeil auffallen muesste
  let e=new Float32Array(S*S);for(let i=0;i<e.length;i++)e[i]=Math.min(1,Math.max(0,(w[i]-8)/20));e=blur(e,S,S,1.5);const vi=vis?vis.slice():new Float32Array(S*S);
  const at=(x,y)=>{x=Math.round(x);y=Math.round(y);return x<0||y<0||x>=S||y>=S?0:e[y*S+x]},F=Math.min(1.3,Math.max(.45,B.len/250)),out=[];
  // dafuer: hier hat sich etwas geaendert; dagegen: helles Feld ist unveraendert; schwarzes Feld ohne Unterschied zaehlt nicht
  const ev=(x,y)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=S||y>=S)return 0;const k=y*S+x,c=e[k];return c-(1-c)*vi[k]};
  const dirAt=(x,y)=>{const p=pr(B.I,x,y),a=B.out(p[0],p[1],0),b=B.out(p[0],p[1],150);return Math.atan2(b[0]-a[0],a[1]-b[1])};
  // Schablone eines ganzen Pfeils: schmal bis zum Ende des Schafts (62 % der Laenge), dahinter breiter Fluegel
  const pose=(x,y,u,v,L)=>{let s=0,f=0,q=0,a=0;const R=.62*L;
    for(let i=0;i<14;i++){const l=6+(R-8)*i/13;s+=ev(x+u*l,y+v*l)}
    for(const l of[.7,.8,.9])for(const z of[-20,-8,8,20])f+=ev(x+u*l*L-v*z,y+v*l*L+u*z);
    for(const l of[.1,.22,.34,.46,.56])for(const z of[-17,17])q+=at(x+u*l*L-v*z,y+v*l*L+u*z);
    for(const l of[10,18,28,40])for(const z of[-6,0,6])a+=at(x-u*l-v*z,y-v*l+u*z);
    return .6*s/14+.4*f/12-.35*q/10-.5*a/12};
  while(out.length<max){let bs=-9,X=0,Y=0,T=0,LL=0;
    for(let y=12;y<S-12;y+=5)for(let x=12;x<S-12;x+=5){let near=0;const t0=dirAt(x,y),u0=Math.sin(t0),v0=-Math.cos(t0);for(const l of[20,50,80,110])near+=at(x+u0*l,y+v0*l)+at(x+u0*l-v0*l*.35,y+v0*l+u0*l*.35)+at(x+u0*l+v0*l*.35,y+v0*l-u0*l*.35);if(near<.5)continue;
      for(let a=-33;a<=33;a+=3){const t=t0+a*RAD,u=Math.sin(t),v=-Math.cos(t);for(const m of[1.12,1.24,1.36]){const s=pose(x,y,u,v,m*B.len)-.0015*Math.abs(a)-.006*Math.max(0,Math.abs(a)-15);if(s>bs){bs=s;X=x;Y=y;T=t;LL=m}}}}
    {const x0=X,y0=Y,t0=T,m0=LL;for(let y=-4;y<=4;y+=2)for(let x=-4;x<=4;x+=2)for(let a=-2;a<=2;a++)for(const m of[-.06,0,.06]){const t=t0+a*RAD,s=pose(x0+x,y0+y,Math.sin(t),-Math.cos(t),(m0+m)*B.len);if(s>bs){bs=s;X=x0+x;Y=y0+y;T=t;LL=m0+m}}}
    if(bs<.2)break;
    let b=-1,t2=T,q0=0;for(let a=-8;a<=8;a++)for(let q=-10;q<=10;q++){const t=T+a*RAD,u=Math.sin(t),v=-Math.cos(t);let s=0,n=0;for(let l=5;l<125;l+=2){const x=X-v*q+u*l*F,y=Y+u*q+v*l*F;s+=at(x,y)+.25*(at(x-v*5,y+u*5)+at(x+v*5,y-u*5));n++}s/=n;if(s>b){b=s;t2=t;q0=q}}
    const u=Math.sin(t2),v=-Math.cos(t2),cx=X-v*q0,cy=Y+u*q0,D=(l,z)=>bil(d,S,S,cx+u*l-v*z,cy+v*l+u*z),W=(l,z)=>bil(w,S,S,cx+u*l-v*z,cy+v*l+u*z);let tip=40,gap=0,run=0;
    const core=l=>Math.max(D(l,-4.5),D(l,4.5),D(l,-3),D(l,-1.5),D(l,0),D(l,1.5),D(l,3)),hit=l=>{const sd=[D(l,-16),D(l,-12),D(l,12),D(l,16)].sort((a,b)=>a-b);return core(l)-(sd[1]+sd[2])/2>7&&Math.max(W(l,-4),W(l,-2),W(l,0),W(l,2),W(l,4))>.5};
    for(let l=40;l>-60;l--){if(hit(l)){run++;if(gap<=7||run>=4){tip=l;gap=0}}else{run=0;if(++gap>16)break}}
    // Spur zu frueh abgerissen (Spitze auf Schwarz): nahe der Schablonenspitze weitersuchen
    if(tip>14)for(let l=-12;l<=12;l++)if(hit(l)&&hit(l+1)&&hit(l+2)){tip=l;break}
    // schwache Auslaeufer (Schatten, Rauschen) hinter der Spitze abschneiden
    const mid=l=>Math.max(D(l,-3),D(l,-1.5),D(l,0),D(l,1.5),D(l,3));let top=0;
    // Spur in Schatten oder Rauschen weitergelaufen: zurueck zur letzten kraeftigen Stelle nahe der Schablonenspitze
    for(let l=tip;l<tip+14;l++)top=Math.max(top,mid(l));if(tip<-14&&top<25){top=0;for(let l=-10;l<25;l++)top=Math.max(top,mid(l));for(let l=-12;l<25;l++)if(mid(l)>=.35*top){tip=l;break}for(let l=tip;l<tip+14;l++)top=Math.max(top,mid(l))}
    if(top<60)for(let i=0;i<8&&mid(tip)<.4*top;i++)tip++;
    tip-=top>60?3.3:1.3; // Weichzeichnen schneidet auf hellem Grund etwa 3,3 Bildpunkte der duennen Spitze ab
    const x=cx+u*tip,y=cy+v*tip;out.push({x,y,ux:u,uy:v,s:bs,...field(B,x,y)});
    const l1=(LL+.08)*B.len;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const l=(i-x)*u+(j-y)*v,q=Math.abs((i-x)*v-(j-y)*u);if(l>-14&&l<l1&&q<(l<.62*LL*B.len?15:48))e[j*S+i]=vi[j*S+i]=0}}
  // zwei Funde auf einer Linie sind meist ein Pfeil mit unsichtbarem Mittelteil: der vordere zaehlt
  return out.filter((a,i)=>!out.some((b,j)=>{if(i===j||a.s>.4)return false;const x=a.x-b.x,y=a.y-b.y,l=x*b.ux+y*b.uy;return l>0&&l<B.len&&Math.abs(x*b.uy-y*b.ux)<30&&a.ux*b.ux+a.uy*b.uy>.85}))}

/* ---------- Ablauf ---------- */
const v=$('v'),low=document.createElement('canvas'),wc=document.createElement('canvas');low.width=low.height=96;wc.width=wc.height=S;
const lx=low.getContext('2d',{willReadFrequently:true}),wx=wc.getContext('2d',{willReadFrequently:true});
let B=null,cal=null,empty=null,last=null,cur=[],pull=false,prev=null,calm=0,dirty=false,busy=false,stream=null,img0='',imgL='',edit=-1,art='',warned=false,Eh=null,Z=1,thr=.0012,seen=0,hist=[],dia={};
const N={ok:0,fix:0,miss:0},LOG=[],PICS=[];
const say=t=>{$('st').textContent=t};
const name=f=>f==='daneben'?'Daneben':f.replace(/^T(?=\d)/,'Triple ').replace(/^D(?=\d)/,'Doppel ');
const pts=f=>f==='Eye'?50:f==='Bull'?25:f==='daneben'?0:/^T/.test(f)?3*f.slice(1):/^D/.test(f)?2*f.slice(1):+f;
function speak(t){if($('ton').getAttribute('aria-pressed')!=='true'||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';speechSynthesis.speak(u)}
// Zoom Z: Ausschnitt aus der Mitte des Kamerabilds (die Kamera selbst zoomt nicht ueberall zuverlaessig)
const vw=()=>Math.round(v.videoWidth/Z),vh=()=>Math.round(v.videoHeight/Z);
const cam=(x,X,Y,W,H)=>x.drawImage(v,(v.videoWidth-vw())/2,(v.videoHeight-vh())/2,vw(),vh(),X,Y,W,H);
const shot=()=>wc.toDataURL('image/jpeg',.8);
const nap=t=>new Promise(r=>setTimeout(r,t));
async function grab(){ // vier Bilder mitteln: weniger Rauschen, leichtes Wackeln faellt weniger auf
  const sum=new Float32Array(S*S*4);for(let i=0;i<4;i++){if(i)await nap(70);wx.fillStyle='#000';wx.fillRect(0,0,S,S);cam(wx,B.ox,B.oy,cal.w*B.k,cal.h*B.k);const q=wx.getImageData(0,0,S,S).data;for(let j=0;j<q.length;j++)sum[j]+=q[j]/4}
  return planes(sum)}
async function start(){
  if(!navigator.mediaDevices){say('Dieser Browser gibt die Kamera nicht frei.');return}
  try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:3840},height:{ideal:2160}}})}
  catch(e){say(e.name==='NotAllowedError'?'Die Kamera ist nicht erlaubt. Bitte in den Einstellungen des Browsers für diese Seite erlauben.':'Die Kamera lässt sich nicht starten: '+e.name);return}
  v.srcObject=stream;await v.play();stream.getVideoTracks()[0].addEventListener('ended',()=>{B=null;stream=null;$('los').hidden=false;say('Die Kamera wurde beendet. Bitte neu starten.')});
  try{await navigator.wakeLock.request('screen')}catch(e){}
  if(window.speechSynthesis)speechSynthesis.speak(new SpeechSynthesisUtterance(''));
  zoom(1);$('zr').hidden=false;
  $('los').hidden=true;$('neu').hidden=$('ton').hidden=false;say('Alle Pfeile raus, die ganze Scheibe ins Bild, dann „Leere Scheibe merken“.')}
function zoom(w){ // Stufe einstellen; danach muss die Scheibe neu gemerkt werden
  w=Math.round(Math.min(4,Math.max(1,w))*20)/20;$('zoom').value=w;$('zt').textContent=w.toFixed(1).replace('.',',')+'-fach';if(w===Z)return;
  Z=w;v.style.transform=Z>1?`scale(${Z})`:'';
  if(B){if(cur.length)close();B=null;draw();$('neu').classList.add('gold');say('Zoom geändert. Pfeile raus und „Scheibe neu merken“.')}}
async function learn(){
  if(busy)return;busy=true;say('Ich suche die Scheibe …');await new Promise(r=>setTimeout(r,60));
  try{const f=Math.min(1,1800/Math.max(vw(),vh())),c=document.createElement('canvas');c.width=Math.round(vw()*f);c.height=Math.round(vh()*f);
    const x=c.getContext('2d',{willReadFrequently:true});cam(x,0,0,c.width,c.height);const r=findBoard(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);
    if(!r){B=null;draw();say('Scheibe nicht gefunden. Ganze Scheibe ins Bild, mehr Licht, dann noch einmal.');return}
    B=setup(r.h,c.width,c.height);cal={w:c.width,h:c.height,vw:v.videoWidth,vh:v.videoHeight};{const p=await grab();adjust(p);Eh=B.h;empty=last=mkRef(p)}img0=imgL=shot();thr=Math.min(.004,Math.max(.0012,.0005+2.5*share(B,change(empty,await grab()).d)));seen=performance.now();hist=[];cur=[];pull=false;prev=null;calm=0;dirty=false;
    $('neu').textContent='Scheibe neu merken';$('neu').classList.remove('gold');$('w').hidden=$('next').hidden=$('jetzt').hidden=$('teil').hidden=false;draw();slots();
    const q=vw()/(cal.w*B.k);say(B.len<95?'Scheibe gefunden. Stell das iPad noch etwas schräger, sonst verdecken die Pfeile ihre Spitzen.':q<.6?'Scheibe gefunden, aber klein im Bild. Näher ran oder mit mehr Zoom wird es genauer.':'Scheibe gefunden. Liegen die Linien richtig? Dann wirf.')}
  catch(e){B=null;say('Fehler beim Merken: '+e.message)}finally{busy=false}}
function draw(){const o=$('o'),W=v.videoWidth||16,H=v.videoHeight||9;o.width=W;o.height=H;o.style.objectFit='contain';if(!B)return;const x=o.getContext('2d'),f=W/cal.w,L=(P,c,w)=>{x.beginPath();P.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0]*f,p[1]*f));x.strokeStyle=c;x.lineWidth=w*W/1300;x.stroke()},roh=p=>[(p[0]-B.ox)/B.k,(p[1]-B.oy)/B.k];
  for(const r of[6.35,BULL,T0,T1,D0,D1].map(v=>v/100)){const P=[];for(let q=0;q<=360;q+=4)P.push(roh(pr(B.h,r*Math.sin(q*RAD),r*Math.cos(q*RAD))));L(P,'#ffe14acc',1.5)}
  for(let i=0;i<20;i++){const q=(18*i+9)*RAD;L([BULL/100,D1/100].map(r=>roh(pr(B.h,r*Math.sin(q),r*Math.cos(q)))),'#ffe14a88',1)}
  cur.forEach((d,i)=>{if(d.x===undefined)return;const P=[[d.x,d.y],[d.x+d.ux*B.len*.6,d.y+d.uy*B.len*.6]].map(roh);L(P,'#ff4fd8',3);x.beginPath();x.arc(P[0][0]*f,P[0][1]*f,W/110,0,7);x.strokeStyle='#ff4fd8';x.lineWidth=W/450;x.stroke();x.fillStyle='#fff';x.strokeStyle='#000';x.lineWidth=W/200;x.font=`700 ${W/34}px system-ui`;const t=[i+1+': '+name(d.ist||d.f),P[0][0]*f+W/70,P[0][1]*f+W/60];x.strokeText(...t);x.fillText(...t)})}
function slots(){$('w').innerHTML=[0,1,2].map(i=>{const d=cur[i];return `<button data-i="${i}" class="${d&&i===cur.length-1?'neu':''}"><small>Pfeil ${i+1}</small><b>${d?name(d.ist||d.f):'–'}</b><small>${!d?'antippen zum Eintragen':d.ist?'berichtigt':d.wire<2?'knapp am Draht, stimmt das?':'antippen zum Korrigieren'}</small></button>`}).join('');
  const n=N.ok+N.fix+N.miss+cur.length,k=N.ok+cur.filter(d=>!d.ist).length;$('z').textContent=n?`Ohne Korrektur: ${k} von ${n} Würfen`:'';}
function close(){if(cur.length){for(const d of cur)N[d.von?'miss':d.ist?'fix':'ok']++;LOG.push(cur.map(d=>d.von?`nicht gesehen, war ${name(d.ist)}`:d.ist?`${name(d.f)}, war ${name(d.ist)}`:name(d.f)).join(' | '))}cur=[];pull=false;draw();slots()}
const adjust=p=>{const q=follow(B,p);if(q){B.h=q.h;B.I=q.I}return !!q};
// Vergleich mit der leeren Scheibe: reines Verrutschen wird ausgeglichen, Drehen oder Kippen nicht
function verdreht(p,c,sE){const q=follow(B,p);if(!q)return sE>.06;let m=0;for(let a=0;a<360;a+=45){const x=1.35*Math.sin(a*RAD),y=1.35*Math.cos(a*RAD),n=pr(q.h,x,y),o=pr(Eh,x,y);m=Math.max(m,Math.hypot(n[0]-o[0]-c.dx,n[1]-o[1]-c.dy))}dia.dreh=+m.toFixed(1);return m>8}
async function look(hand){ // Bild auswerten; hand = Taste „Jetzt auslesen“
  const p=await grab(),cE=change(empty,p),cL=change(last,p),sE=share(B,cE.d),sL=share(B,cL.d);
  dia={sE,sL,dx:cE.dx,dy:cE.dy,mitte:pr(B.h,0,0).map(Math.round)};
  const warn=t=>{warned=true;say(t)};
  if(Math.max(Math.abs(cE.dx),Math.abs(cE.dy))>13){warn('Das iPad hat sich bewegt. Pfeile raus und „Scheibe neu merken“.');return}
  if(sE>.3){warn('Da steht etwas vor der Scheibe. Oder ist sie verdreht? Dann Pfeile raus und „Scheibe neu merken“.');return}
  const was0=warned;warned=false;
  if(sE>=thr&&verdreht(p,cE,sE)){$('neu').classList.add('gold');warn('Scheibe oder iPad hat sich verdreht. Pfeile raus und „Scheibe neu merken“.');return}
  const free=sE<thr,take=()=>{last=mkRef(p);imgL=shot()};
  if(free&&(cur.length||pull)){const t=cur.length?'Aufnahme fertig, '+cur.reduce((a,d)=>a+pts(d.ist||d.f),0)+' Punkte. ':'';adjust(p);Eh=B.h;close();empty=last=mkRef(p);img0=imgL=shot();say(t+'Die Scheibe ist frei, du kannst werfen.');return}
  if(pull||sL<thr){if(hand&&!pull)say('Ich sehe keinen neuen Pfeil. Bei Bedarf unten ins Kästchen tippen.');else if(was0)say(pull?'Pfeile werden gezogen …':'Alles wieder frei, weiter geht es.');return}
  let n=0,b=0;for(let i=0;i<S*S;i+=5)if(cL.d[i]>22){n++;if(cE.d[i]<12)b++}
  if(cur.length&&b>.6*n){pull=true;say('Pfeile werden gezogen …');return}
  if(cur.length>=3){say('Drei Pfeile stecken. Zieh sie raus, dann geht es weiter.');return}
  let F=findDarts(B,cL.d,3-cur.length,cL.w,cL.vis);const was=imgL;
  // mehrere auf einmal: mit einem zweiten Bild bestaetigen, sonst zaehlt eine Hand oder ein wackelnder Fluegel mit
  if(F.length>1){await nap(250);const p2=await grab(),c2=change(last,p2),G=findDarts(B,c2.d,3-cur.length,c2.w,c2.vis);F=F.filter(a=>G.some(b=>Math.hypot(a.x+cL.dx-b.x-c2.dx,a.y+cL.dy-b.y-c2.dy)<15))}
  if(!F.length){if(sL<.05)take();say('Etwas hat sich geändert, aber ich erkenne keinen Pfeil. Bei Bedarf unten eintragen.');return}
  take();dia.lage=adjust(p);for(const d of F){d.x+=cL.dx;d.y+=cL.dy;Object.assign(d,field(B,d.x,d.y));d.vor=was;d.nach=imgL;cur.push(d)}draw();slots();const t=F.map(d=>name(d.f)).join(', ');speak(t);
  say(t+(cur.length===3?'. Stimmt alles? Dann Pfeile ziehen.':'. Falsch? Unten antippen.'))}
function tick(){
  if(!B||busy||!stream||$('k').open)return;if(v.videoWidth!==cal.vw||v.videoHeight!==cal.vh){B=null;draw();$('neu').classList.add('gold');say('Das Bild hat sich gedreht. Bitte die Scheibe neu merken.');return}
  const f=96/S;cam(lx,B.ox*f,B.oy*f,cal.w*B.k*f,cal.h*B.k*f);const q=lx.getImageData(0,0,96,96).data;let n=0;
  if(prev)for(let i=0;i<q.length;i+=4)if(Math.abs(q[i]-prev[i])+Math.abs(q[i+1]-prev[i+1])+Math.abs(q[i+2]-prev[i+2])>48)n++;prev=q;
  hist.push(n);if(hist.length>40)hist.shift();const base=[...hist].sort((a,b)=>a-b)[hist.length>>2];
  if(n>2){calm=0;dirty=true}else calm++;
  // ruhiges Bild nach einer Bewegung, sonst spaetestens alle 1,5 Sekunden, solange niemand davor laeuft
  if((dirty&&calm>=4)||(performance.now()-seen>1500&&n<=base*2+60))run()}
async function run(hand){if(busy||!B||$('k').open)return;busy=true;dirty=false;try{await look(hand)}catch(e){say('Fehler beim Auslesen: '+e.message)}finally{busy=false;prev=null;calm=0;seen=performance.now()}}
function ask(i){edit=Math.min(i,cur.length);art='';$('kt').textContent=`Pfeil ${edit+1}: Was war es wirklich?`;kind();$('k').showModal()}
function kind(){$('art').innerHTML=[['','Einfach'],['D','Doppel'],['T','Triple']].map(a=>`<button data-a="${a[0]}" aria-pressed="${a[0]===art}">${a[1]}</button>`).join('')+(cur[edit]?'<button data-weg="1">War kein Pfeil</button>':'');$('zahl').innerHTML=Array.from({length:20},(_,i)=>`<button data-f="${i+1}">${art}${i+1}</button>`).join('')}
function fix(f){const d=cur[edit];if(d){if(!d.von&&d.f===f)delete d.ist;else{if(!d.ist)PICS.push({t:`Gelesen ${d.f}, war ${f}`,a:d.vor,b:d.nach});d.ist=f}}
  else{cur.push({f,ist:f,von:1,wire:99});const a=imgL;busy=true;grab().then(p=>{last=mkRef(p);imgL=shot();PICS.push({t:`Nicht gesehen, war ${f}`,a,b:imgL})}).finally(()=>{busy=false})}
  if(PICS.length>8)PICS.shift();draw();slots();say(`Pfeil ${edit+1} ist jetzt ${name(f)}.`)}
$('k').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.a!==undefined){art=t.dataset.a;kind();return}
  if(t.dataset.weg){cur.splice(edit,1);draw();slots();say('Entfernt.')}else if(t.dataset.f)fix(/^\d/.test(t.dataset.f)?art+t.dataset.f:t.dataset.f);$('k').close()});
$('w').addEventListener('click',e=>{const t=e.target.closest('button');if(t)ask(+t.dataset.i)});
$('los').addEventListener('click',start);$('zoom').addEventListener('input',e=>zoom(+e.target.value));$('zm').addEventListener('click',()=>zoom(Z-.2));$('zp').addEventListener('click',()=>zoom(Z+.2));
const fing=new Map();let z0=0,d0=1;const abst=()=>{const[a,b]=[...fing.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])||1};
$('bild').addEventListener('pointerdown',e=>{if(!stream)return;fing.set(e.pointerId,[e.clientX,e.clientY]);if(fing.size===2){z0=Z;d0=abst()}});
addEventListener('pointermove',e=>{if(!fing.has(e.pointerId))return;fing.set(e.pointerId,[e.clientX,e.clientY]);if(fing.size===2)zoom(z0*abst()/d0)});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>fing.delete(e.pointerId));
$('neu').addEventListener('click',()=>{if(cur.length)close();learn()});
$('next').addEventListener('click',()=>{close();pull=true;dirty=true;say('Zieh die Pfeile raus. Sobald die Scheibe leer ist, geht es weiter.')});
$('ton').addEventListener('click',e=>e.target.setAttribute('aria-pressed',e.target.getAttribute('aria-pressed')!=='true'));
$('jetzt').addEventListener('click',()=>{say('Ich lese aus …');run(true)});
$('teil').addEventListener('click',async()=>{const n=N.ok+N.fix+N.miss+cur.length,k=N.ok+cur.filter(d=>!d.ist).length,text=`Kamera-Test: ${k} von ${n} richtig\n`+LOG.map((l,i)=>`${i+1}. ${l}`).join('\n')+(cur.length?'\nläuft noch: '+cur.map(d=>name(d.f)+(d.ist?', war '+name(d.ist):'')).join(' | '):'')+(PICS.length?'\nBilder: '+PICS.map((p,i)=>`${i+1} ${p.t}`).join('; '):'')+`\nTechnik: Bild ${v.videoWidth}x${v.videoHeight}, Zoom ${Z}, Schwelle ${thr.toFixed(4)}, Unruhe ${[...hist].sort((a,b)=>a-b)[hist.length>>1]}, `+JSON.stringify(dia)+`, Anzeige „${$('st').textContent}“`;
  const toFile=(u,name)=>{const b=atob(u.split(',')[1]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new File([a],name,{type:'image/jpeg'})};
  const files=PICS.flatMap((p,i)=>[toFile(p.a,`fehler${i+1}-vorher.jpg`),toFile(p.b,`fehler${i+1}-nachher.jpg`)]);
  if(B){wx.fillStyle='#000';wx.fillRect(0,0,S,S);cam(wx,B.ox,B.oy,cal.w*B.k,cal.h*B.k);files.push(toFile(img0,'scheibe-leer.jpg'),toFile(shot(),'scheibe-jetzt.jpg'))}
  try{if(navigator.canShare&&files.length&&navigator.canShare({files,text}))await navigator.share({files,text});else if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);say('Ergebnis kopiert.')}}catch(e){if(e.name!=='AbortError')say('Teilen hat nicht geklappt.')}});
setInterval(tick,130);
