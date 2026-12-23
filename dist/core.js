// Coordinates are metres, angles radians. Centreline samples are ~3 m apart.
export function rng(seed){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
const {sin,cos,abs,hypot,atan2,tanh,min,max,PI}=Math
export function track(seed){
 const r=rng(seed), phases=Array.from({length:5},()=>r()*2*PI),p=[]
 let xmin=Infinity,ymin=Infinity,xmax=-Infinity,ymax=-Infinity
 for(let i=0;i<2000;i++){
  const a=i*PI/1000,b=1+0.17*sin(3*a+phases[0])+0.112*sin(4*a+phases[1])+0.085*cos(5*a+phases[2])+0.042*sin(7*a+phases[3])
  const x=cos(a)*b+0.16*sin(2*a+phases[4]),y=sin(a)*b
  xmin=min(xmin,x);xmax=max(xmax,x);ymin=min(ymin,y);ymax=max(ymax,y);p.push([x,y])
 }
 const q=p.map(([x,y])=>({x:53+754*(x-xmin)/(xmax-xmin),y:53+414*(y-ymin)/(ymax-ymin)}))
 const pts=[], start=q.reduce((a,b)=>a.y>b.y?a:b)
 let d=0,prev=start
 for(let j=1,k=q.indexOf(start);j<=q.length;j++){
  const next=q[(k+j)%q.length],dx=next.x-prev.x,dy=next.y-prev.y,l=hypot(dx,dy)
  for(;d<l;d+=3)pts.push({x:prev.x+dx*d/l,y:prev.y+dy*d/l})
  d-=l;prev=next
 }
 if(hypot(pts.at(-1).x-start.x,pts.at(-1).y-start.y)<1.5)pts.pop()
 pts.forEach((p,i)=>{let a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length];p.a=atan2(b.y-a.y,b.x-a.x)})
 return pts
}
export const dt=.08,H=12,I=10,size=(I+1)*H+2*(H+1)
export function car(t,grip=1){
 return {...t[0],v:12,grip,i:0,time:0,off:0,loss:0,done:false,lap:false,steer:0,gas:0,inputs:new Float64Array(I),hidden:new Float64Array(H)}
}
function sense(t,c){
 const u=c.inputs,s=sin(c.a),b=cos(c.a)
 u[0]=c.v/40-1;u[1]=c.off/14;u[2]=c.grip-1
 let j=3
 for(const k of [3,6,10,16,24,34,48]){
  const p=t[(c.i+k)%t.length]
  u[j++]=((p.y-c.y)*b-(p.x-c.x)*s)/(k*3)
 }
}
export function policy(c,w){
 let k=0
 for(let j=0;j<H;j++){
  let z=w[k++]
  for(let i=0;i<I;i++)z+=w[k++]*c.inputs[i]
  c.hidden[j]=tanh(z)
 }
 let a=w[k++],b=w[k++]
 for(let i=0;i<H;i++){a+=w[k++]*c.hidden[i];b+=w[k++]*c.hidden[i]}
 c.steer=tanh(a);c.gas=tanh(b)
}
function pursuit(t,c){
 const p=t[(c.i+Math.round(4+c.v*.12))%t.length],dx=p.x-c.x,dy=p.y-c.y
 const lat=2*(dy*cos(c.a)-dx*sin(c.a))/(dx*dx+dy*dy+.01)
 c.steer=max(-1,min(1,lat*c.v*c.v/(16*c.grip)))
 let target=64
 for(let k=0;k<=36;k+=3){
  let a=t[(c.i+k)%t.length].a,b=t[(c.i+k+6)%t.length].a
  const radius=18/max(.01,abs(atan2(sin(b-a),cos(b-a))))
  target=min(target,Math.sqrt(13*c.grip*radius+max(0,k*3-3)*21*c.grip))
 }
 c.gas=tanh((target-c.v)*.6)
}
export function step(t,c,w){
 if(c.done)return
 sense(t,c)
 if(w)policy(c,w);else pursuit(t,c)
 c.v=max(6,min(75,c.v+dt*((c.gas>0?9:17)*c.grip*c.gas-.00155*c.v*c.v)))
 c.a+=c.steer*min(1.55,16*c.grip/c.v)*dt
 c.x+=cos(c.a)*c.v*dt;c.y+=sin(c.a)*c.v*dt;c.time+=dt
 let best=Infinity,index=c.i
 for(let i=max(0,c.i-2);i<=c.i+4;i++){
  const p=t[i%t.length],d=(c.x-p.x)**2+(c.y-p.y)**2
  if(d<best){best=d;index=i}
 }
 c.i=index
 const p=t[index%t.length]
 c.off=(c.y-p.y)*cos(p.a)-(c.x-p.x)*sin(p.a)
 c.loss+=dt*(.005*c.off*c.off+.025*c.steer*c.steer)
 c.lap=c.i>=t.length && best<196
 c.done=c.lap||best>=196||c.time>=145
}
export function run(t,w,g=1){
 let c=car(t,g)
 while(!c.done)step(t,c,w)
 return c
}
export function fitness(c,t){
 return (c.lap?300:240*c.i/t.length)-c.time*.65-c.loss
}

export function loadPolicy(obj){
 const w=obj?.weights
 if(!Array.isArray(w)||w.length!==size||!w.every(x=>Number.isFinite(x)&&Math.abs(x)<=100))
  throw new Error('Expected 158 finite weights in the range −100 to 100.')
 return w
}
