import {track,run,fitness} from './dist/core.js'
import {evolution} from './dist/evolve.js'
import fs from 'node:fs'
const train=Array.from({length:40},(_,i)=>track(i+1))
const valid=Array.from({length:12},(_,i)=>[track(i+101),[1,.85,.72][i%3]])
const evolve=evolution(6372)
let best=-Infinity
fs.writeFileSync("data/training.csv","generation,batch_size,batch_fitness,validation_fitness,validation_laps,checkpoint\n")
for(let gen=1;gen<=360;gen++){
 let batch=Array.from({length:gen<40?4:8},(_,i)=>[train[(gen*3+i*7)%40],gen<50?1:[1,.85,.72][(i+gen)%3]])
 const p=evolve(batch,96,gen<60?.32:gen<180?.14:.065)
 let score=0,laps=0
 for(const [t,g] of valid){const c=run(t,p.w,g);score+=fitness(c,t);laps+=+c.lap}
 fs.appendFileSync("data/training.csv",[gen,batch.length,p.score.toFixed(5),(score/valid.length).toFixed(5),laps,Number(score>best)].join(",")+"\n")
 if(score>best){
  best=score
  fs.writeFileSync('dist/model.json',JSON.stringify({gen,laps,validation:valid.length,weights:p.w}))
  console.log(gen,laps,Math.round(best/12))
 }
}
