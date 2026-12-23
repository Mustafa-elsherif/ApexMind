import {rng} from './core.js'
const orange='#ff6939',blue='#41d5f9',tau=2*Math.PI
function dot(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()}
function line(ctx,x,y,u,v,color,w=1){
 ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
}
export function landscape(t,seed){
 const bg=document.createElement('canvas');bg.width=1720;bg.height=1040
 const ctx=bg.getContext('2d'),r=rng(seed)
 ctx.scale(2,2)
 ctx.fillStyle='#0d1116';ctx.fillRect(0,0,860,520)
 // Procedural contour lines and survey grid
 for(let i=-180;i<760;i+=9){
  ctx.beginPath()
  for(let x=0;x<=860;x+=4){
   const y=i+42*Math.sin(x*.012+i*.009)+27*Math.cos(x*.008-i*.013)+15*Math.sin(x*.026+i*.003)
   ctx.lineTo(x,y)
  }
  ctx.strokeStyle='#182129';ctx.lineWidth=.8;ctx.stroke()
 }
 for(let i=0;i<860;i+=40)for(let j=0;j<520;j+=40){
  line(ctx,i-2,j,i+2,j,'#35404a');line(ctx,i,j-2,i,j+2,'#35404a')
 }
 const path=new Path2D()
 t.forEach(p=>path.lineTo(p.x,p.y));path.closePath()
 ctx.lineJoin='round'
 function road(w,color){ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke(path)}
 road(60,'#080c10');road(56,'#313a43');road(53,'#161d24');road(42,'#252d35')
 road(36,'#d6dfe6');ctx.setLineDash([7,7]);road(36,'#e35036');ctx.setLineDash([])
 road(30,'#afb6bc');road(28,'#353c46');road(21,'#303741')
 ctx.setLineDash([6,8]);road(.9,'#697583');ctx.setLineDash([])
 for(let i=0;i<t.length;i+=4){
  let p=t[i];ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a)
  ctx.fillStyle=r()>.6?'#4a5561':'#3b444f';ctx.fillRect(-4,-26,8,2);ctx.fillRect(-4,24,8,2);ctx.restore()
 }
 ctx.save();ctx.translate(t[0].x,t[0].y);ctx.rotate(t[0].a)
 for(let j=0;j<2;j++)for(let k=0;k<8;k++){
  ctx.fillStyle=(k+j)%2?'#fff':'#111';ctx.fillRect(j*3.5,-14+k*3.5,3.5,3.5)
 }
 ctx.restore()
 return bg
}
function vehicle(ctx,c,color,index,trail){
 ctx.save()
 ctx.strokeStyle=color;ctx.lineCap='round';ctx.lineWidth=4
 for(let i=1;i<trail.length;i++){
  const a=trail[i-1],b=trail[i];ctx.globalAlpha=.84*i/trail.length
  line(ctx,a.x,a.y,b.x,b.y,color,3)
 }
 ctx.globalAlpha=1;ctx.translate(c.x,c.y);ctx.rotate(c.a)
 ctx.translate(0,index?4:-4)
 ctx.shadowColor=color;ctx.shadowBlur=22
 ctx.fillStyle=color;ctx.fillRect(-10,-4,16,8);ctx.fillRect(5,-2,6,4)
 ctx.shadowBlur=0
 for(const x of [-9,5])for(const y of [-6,3]){ctx.fillStyle='#050608';ctx.fillRect(x,y,5,3)}
 ctx.fillStyle=color;ctx.fillRect(-11,-6,2,12);ctx.fillRect(10,-5,2,10)
 ctx.fillStyle='#101219';ctx.fillRect(-4,-2,7,4);ctx.fillStyle='#fff';ctx.fillRect(2,-2,2,4)
 ctx.restore()
}
export function render(ctx,bg,cars,trails){
 ctx.drawImage(bg,0,0);ctx.save();ctx.scale(2,2)
 cars.forEach((c,i)=>vehicle(ctx,c,i?blue:orange,i,trails[i]))
 cars.forEach((c,i)=>{
  const color=i?blue:orange,x=Math.min(814,Math.max(42,c.x+29)),y=c.y+(i?36:-36)
  line(ctx,c.x,c.y+(i?9:-9),x,y,color,1.3)
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x-21,y-11,42,22,5);ctx.fill()
  ctx.fillStyle='#090c10';ctx.font='bold 14px monospace';ctx.textAlign='center';ctx.fillText(i?'PP':'NN',x,y+5)
 })
 ctx.restore()
}
export function gauge(ctx,v){
 ctx.clearRect(0,0,620,312)
 for(let i=0;i<=60;i++){
  let a=Math.PI*(1+i/60),x=Math.cos(a),y=Math.sin(a)
  line(ctx,310+232*x,288+232*y,310+260*x,288+260*y,i<=v/4.5?orange:'#343a44',8)
  if(i%10===0){
   ctx.fillStyle='#bac2cf';ctx.font='24px monospace';ctx.textAlign='center'
   ctx.fillText(i*4.5,310+199*x,295+199*y)
  }
 }
}
export function network(ctx,c,w){
 ctx.clearRect(0,0,680,265)
 const layers=[c.inputs,c.hidden,[c.steer,c.gas]]
 const point=(l,i)=>[44+l*296,132+(i-(layers[l].length-1)/2)*[25,22,80][l]]
 layers.forEach((layer,l)=>layer.forEach((v,i)=>{
  if(l===2)return
  layers[l+1].forEach((_,j)=>{
   const weight=l?w[134+2*i+j]:w[j*11+1+i]
   ctx.globalAlpha=Math.min(.82,.08+Math.abs(v*weight)*.42)
   line(ctx,...point(l,i),...point(l+1,j),v*weight>0?orange:blue,1.8)
  })
 }))
 ctx.globalAlpha=1
 layers.forEach((layer,l)=>layer.forEach((v,i)=>{
  dot(ctx,...point(l,i),9,'#222831')
  dot(ctx,...point(l,i),4+Math.min(1,Math.abs(v))*5,v>=0?orange:blue)
 }))
}
export function chart(ctx,values){
 ctx.clearRect(0,0,1200,510)
 ctx.font='23px monospace';ctx.fillStyle='#b7c1cb'
 for(let i=0;i<=4;i++){
  const y=45+i*99;line(ctx,90,y,1160,y,'#323942',2);ctx.fillText(300-i*100,15,y+8)
  ctx.fillText(i*10,90+i*260,490)
 }
 values.forEach((v,i)=>{
  const x=90+(i+1)*26,y=45+(300-v)*.99
  if(i)line(ctx,x-26,45+(300-values[i-1])*.99,x,y,orange,5)
  dot(ctx,x,y,6,orange)
 })
}
