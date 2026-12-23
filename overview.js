import fs from 'node:fs'
import {track,car,step} from './dist/core.js'
import model from './dist/model.json' with {type:'json'}
const t=track(201)
function drive(w){
 const c=car(t),points=[],speeds=[]
 while(!c.done){step(t,c,w);points.push(c.x.toFixed(1)+','+c.y.toFixed(1));speeds.push(c.v)}
 return {points:points.join(' '),speeds,time:c.time.toFixed(2)}
}
const a=drive(model.weights),b=drive(null)
const trace=run=>run.speeds.map((v,i)=>(577+i*.62).toFixed(1)+','+(278-v*1.37).toFixed(1)).join(' ')
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 338" font-family="Arial,sans-serif">
<title>Simulated racing lines and speeds, dry circuit 201</title>
<rect width="1100" height="338" rx="22" fill="#101419"/>
<g transform="translate(5 8) scale(.6)" fill="none" stroke-linejoin="round">
<polygon points="${t.map(p=>p.x.toFixed(1)+','+p.y.toFixed(1)).join(' ')}" stroke="#35404b" stroke-width="34"/>
<polyline points="${b.points}" stroke="#41d5f9" stroke-width="4"/>
<polyline points="${a.points}" stroke="#ff6939" stroke-width="4"/></g>
<g fill="white"><text x="577" y="65" font-size="18" letter-spacing="3">DRY CIRCUIT 201</text>
<text x="577" y="115" font-size="32" font-weight="bold">Two drivers, one lap</text>
<text x="577" y="159" font-size="20" fill="#ff6939">Neural net · ${a.time} s</text>
<text x="812" y="159" font-size="20" fill="#41d5f9">Pure Pursuit · ${b.time} s</text>
<polyline points="${trace(b)}" fill="none" stroke="#41d5f9" stroke-width="3"/>
<polyline points="${trace(a)}" fill="none" stroke="#ff6939" stroke-width="3"/>
<text x="577" y="302" font-size="17" fill="#c2cbd6">Speed over simulated time</text></g></svg>`
fs.writeFileSync('docs/lap.svg',svg)
