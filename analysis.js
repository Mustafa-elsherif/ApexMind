// Cluster bootstrap preserves correlation between surface conditions on a circuit.
import {rng} from './dist/core.js'
import fs from 'node:fs'
import results from './results.json' with {type:'json'}
const groups = new Map()
for (const [seed,surface,a,b] of results.rows){
 if(a===null||b===null) continue
 if(!groups.has(seed)) groups.set(seed,[0,0])
 const sums=groups.get(seed)
 sums[0]+=a;sums[1]+=b
}
const pairs=Array.from(groups.values())
if(!pairs.length) throw Error('No paired laps')
const rand=rng(134)
const draws=Array.from({length:10000},()=>{
 let nn=0,pp=0
 for(let i=0;i<pairs.length;i++){
  const [a,b]=pairs[Math.floor(rand()*pairs.length)]
  nn+=a;pp+=b
 }
 return 100*(1-nn/pp)
}).sort((a,b)=>a-b)
const interval={metric:'lap time reduction (%)',circuits:pairs.length,resamples:draws.length,
 seed:134,lower:draws[249],upper:draws[9749]}
fs.writeFileSync('data/bootstrap.json',JSON.stringify(interval,null,2))
fs.writeFileSync('data/laps.csv','seed,surface,nn_seconds,pursuit_seconds,winner\n'+results.rows.map(r=>r.join(',')).join('\n')+'\n')
console.log(interval)
