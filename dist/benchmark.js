import {track,run} from './core.js'
export function evaluate(w){
 const rows=[]
 for(let seed=201;seed<=230;seed++){
  const t=track(seed)
  for(const [name,g] of [['Dry',1],['Damp',.85],['Wet',.72]]){
   const times=[w,null].map(model=>{const c=run(t,model,g);return c.lap?+c.time.toFixed(2):null})
   const [a,b]=times
   rows.push([seed,name,a,b,a===b?a?'Tie':'Neither':a&&(a<b||!b)?'Neural net':'Pure Pursuit'])
  }
 }
 const paired=rows.filter(r=>r[2]&&r[3])
 const totals=[2,3].map(k=>({finished:rows.filter(r=>r[k]).length,mean:paired.length?+(paired.reduce((s,r)=>s+r[k],0)/paired.length).toFixed(2):null}))
 return {totals,paired:paired.length,rows}
}

export function stress(weights){
 const tracks=Array.from({length:50},(_,i)=>track(301+i))
 return [1,.85,.72,.62,.52,.42,.32].map(grip=>{
  const [network,pursuit]=[weights,null].map(w=>tracks.filter(t=>run(t,w,grip).lap).length)
  return {grip,network,pursuit}
 })
}
