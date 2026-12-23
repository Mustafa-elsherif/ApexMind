import {rng,size,run,fitness} from './core.js'
export function evolution(seed,initial){
 const rand=rng(seed),noise=()=>rand()+rand()+rand()+rand()-2
 let elite=[initial||Array.from({length:size},()=>noise()*.55)]
 return (tracks,n=64,sigma=.16)=>{
  const pool=[]
  for(let i=0;i<n;i++){
   const parent=elite[i%elite.length], scale=sigma*(.2+rand()*1.6)
   const w=i<elite.length?parent:parent.map(x=>x+(rand()<.6?noise()*scale:0))
   let score=0,laps=0
   for(const [t,g] of tracks){
    const c=run(t,w,g)
    score+=fitness(c,t);laps+=Number(c.lap)
   }
   pool.push({w,score:score/tracks.length,laps})
  }
  pool.sort((a,b)=>b.score-a.score)
  elite=pool.slice(0,Math.max(2,n>>3)).map(p=>p.w)
  return pool[0]
 }
}
