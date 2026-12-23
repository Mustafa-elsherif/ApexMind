import {evolution} from './evolve.js'
import {track} from './core.js'
self.onmessage=({data:{seed,weights}})=>{
 const evolve=evolution(seed,weights)
 const tracks=[1,8,15,22].map((s,i)=>[track(s),i%2?.85:1])
 for(let gen=1;gen<=40;gen++){
  const p=evolve(tracks,32,weights?.075:gen<18?.32:.16)
  self.postMessage({...p,gen})
 }
}
