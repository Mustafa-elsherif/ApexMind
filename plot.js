// Regenerate the README figure from the stress sweep.
import fs from 'node:fs'
import sweep from './stress.json' with {type:'json'}
const rows = sweep.slice().reverse()
const x = i => 92 + i*116
const y = v => 341 - 4.4*v
const text = (a,b,label,color='#b5c1cd',size=16,anchor='middle') =>
  `<text x="${a}" y="${b}" fill="${color}" font-size="${size}" text-anchor="${anchor}">${label}</text>`
const orange='#ff793f', cyan='#41d5f9'
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 896 430" font-family="Arial,sans-serif">
<title>Completed laps by grip level, 50 simulated circuits per condition</title>
<rect width="896" height="430" rx="16" fill="#101419"/>
${text(43,46,'Completed laps out of 50','#ffffff',25,'start')}
${text(590,46,'● Neural policy',orange,17)}
${text(759,46,'● Pure Pursuit',cyan,17)}
<rect x="70" y="101" width="428" height="240" fill="#201c1d"/>
${text(277,88,'Below training range','#dcb597')}
${text(668,88,'Training grip levels')}
`
for(let v=0;v<=50;v+=10){
 svg+=text(42,y(v)+5,v)+`<path d="M70 ${y(v)}H832" stroke="#39404b"/>`
}
for(const [key,color] of [['pursuit',cyan],['network',orange]]){
 svg+=`<polyline fill="none" stroke="${color}" stroke-width="4" points="${rows.map((r,i)=>x(i)+','+y(r[key])).join(' ')}"/>`
 rows.forEach((r,i)=>{svg+=`<circle cx="${x(i)}" cy="${y(r[key])}" r="${key==='pursuit'?10:6}" fill="${color}"/>`})
}
rows.forEach((r,i)=>{svg+=text(x(i),371,r.grip)+text(x(i),y(r.network)+29,r.network,orange,17)})
svg+=text(440,409,'Grip coefficient (ordered levels)')+'</svg>'
fs.writeFileSync('docs/grip.svg',svg)
