import {track,car,step,dt,loadPolicy} from './core.js'
import {landscape,render,gauge,network,chart} from './render.js'
import {evaluate,stress} from './benchmark.js'
const $=id=>document.getElementById(id),ctx=id=>$(id).getContext('2d')
const model=await fetch('./model.json').then(r=>r.json())
let weights=model.weights,t,cars,bg,trails,records,paused=false,tab='race',elapsed=0,previous=0
const tags=['Throttle','Brake','Steering']
$('meters').innerHTML=tags.map((tag,i)=>`<div class="meter"><span>${tag}</span><div class="progress"><i style="--team:${['#ff6939','#fa5368','#d3dae4'][i]}"></i></div><b></b></div>`).join('')
const meters=document.querySelectorAll('.meter')
function setPause(p){
 paused=p
 $('pause').textContent=cars.every(c=>c.done)?'Race again':paused?'▶  Play':'Ⅱ  Pause'
 $('live').textContent=cars.every(c=>c.done)?'FINISHED':paused?'PAUSED':'LIVE'
}
function reset(){
 t=track(+$('circuit').value)
 bg=landscape(t,+$('circuit').value)
 cars=[car(t,+$('grip').value),car(t,+$('grip').value)]
 trails=[[],[]];records=[['driver','seconds','x_m','y_m','speed_kmh','steer','acceleration_command','offset_m','progress','status']]
 elapsed=0;$('length').textContent=(t.length*.003).toFixed(2)+' KM'
 $('outcome').textContent=weights===model.weights?'Trained policy · Generation '+model.gen:'Local policy'
 setPause(false);draw()
}
function advance(){
 cars.forEach((c,i)=>{
  if(c.done)return
  step(t,c,i?null:weights)
  trails[i].push({x:c.x,y:c.y});if(trails[i].length>24)trails[i].shift()
  records.push([i?'pursuit':'neural',...[c.time,c.x,c.y,c.v*3.6,c.steer,c.gas,c.off,c.i/t.length].map(v=>v.toFixed(4)),c.lap?'finished':c.done?'DNF':'running'])
 })
 if(cars.every(c=>c.done)){
  setPause(true)
  const [a,b]=cars.map(c=>c.lap?c.time:Infinity)
  $('outcome').textContent=a===b?a===Infinity?'Neither driver finished':'Tie':(a<b?'Neural net':'Pure Pursuit')+' wins'+(isFinite(a+b)?' by '+Math.abs(a-b).toFixed(2)+' s':'')
 }
}
function draw(){
 render(ctx('map'),bg,cars,trails)
 const c=cars[0],speed=c.v*3.6
 gauge(ctx('meter'),speed);$('speed').textContent=Math.round(speed)
 network(ctx('net'),c,weights)
 cars.forEach((v,i)=>{
  $('p'+i).style.width=Math.min(100,v.i/t.length*100)+'%'
  $('time'+i).textContent=v.done&&!v.lap?'DNF':String(Math.floor(v.time/60)).padStart(2,'0')+':'+(v.time%60).toFixed(2).padStart(5,'0')
 })
 meters.forEach((m,i)=>{
  const v=Math.round([Math.max(0,c.gas),Math.max(0,-c.gas),c.steer][i]*100)
  const bar=m.querySelector('i')
  bar.style.width=Math.abs(v)*(i===2?.5:1)+'%'
  if(i===2)bar.style.marginLeft=50+Math.min(0,v)*.5+'%'
  m.querySelector('b').textContent=v+'%'
 })
}
function loop(now){
 if(!paused&&tab==='race'){
  elapsed+=Math.min(.2,(now-previous)/1000)*Number($('pace').value)
  if(elapsed>=dt){
   while(elapsed>=dt&&!paused){elapsed-=dt;advance()}
   draw()
  }
 }
 previous=now;requestAnimationFrame(loop)
}
$('reset').onclick=$('circuit').onchange=$('grip').onchange=reset
$('pause').onclick=()=>cars.every(c=>c.done)?reset():setPause(!paused)
$('modelInfo').textContent='The original 158-parameter model was selected at generation '+model.gen+' of 360. It finished '+model.laps+' of 12 validation laps.'
const dialog=document.querySelector('dialog')
$('help').onclick=()=>{if(!paused)setPause(true);dialog.showModal()}
$('close').onclick=()=>dialog.close()
function download(name,content,type='text/csv'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
const csv=rows=>rows.map(row=>row.join(',')).join('\n')
$('csv').onclick=()=>download('telemetry.csv',csv(records))
let results
function benchmark(){
 results=evaluate(weights)
 document.querySelector("details").open=false
 $('benchTitle').textContent=weights===model.weights?'Original policy':'Local policy'
 const [a,b]=results.totals
 $('stats').innerHTML=[['Neural net',a.finished+'/90 finished'],['Pure Pursuit',b.finished+'/90 finished'],['Mean time · NN / PP',results.paired?a.mean+'s / '+b.mean+'s':'No paired laps'],['Paired laps',results.paired]].map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')
 document.querySelector('tbody').innerHTML=results.rows.map(row=>'<tr>'+row.map((v,i)=>'<td>'+(v===null?'DNF':i===2||i===3?v.toFixed(2)+' s':v)+'</td>').join('')+'</tr>').join('')
}
$('report').onclick=()=>download('benchmark.csv',csv([['seed','surface','neural_s','pursuit_s','winner'],...results.rows]))
const tabs=document.querySelectorAll('nav button')
function show(id){
 tab=id;tabs.forEach(b=>{b.classList.toggle('active',b.dataset.tab===id);$(b.dataset.tab).hidden=b.dataset.tab!==id})
 if(tab==='bench')benchmark()
 window.scrollTo(0,0)
}
tabs.forEach(b=>b.onclick=()=>show(b.dataset.tab))
let worker,best,values=[]
function finish(){
 worker.terminate();worker=null;$('start').textContent='Start training'
 $('use').disabled=$('save').disabled=!best
}
$('start').onclick=()=>{
 if(worker){finish();$('status').textContent='Stopped. Completed generations are shown below.';return}
 if(!$('seed').reportValidity())return
 best=null;values=[];chart(ctx('history'),values);$('use').disabled=$('save').disabled=true
 $('start').textContent='Stop training';$('status').textContent='Evaluating drivers…'
 worker=new Worker('./worker.js',{type:'module'})
 worker.onerror=()=>{finish();$('status').textContent='Training failed. Check browser support for module workers.'}
 worker.onmessage=({data:p})=>{
  if(!best||p.score>best.score)best=p
  values.push(p.score);chart(ctx('history'),values)
  $('gen').textContent=p.gen+' / 40'
  $('status').textContent='Fitness '+p.score.toFixed(1)+' · '+p.laps+' of 4 training laps completed'
  if(p.gen===40)finish()
 }
 worker.postMessage({seed:+$('seed').value,weights:$('base').value==='trained'?model.weights:null})
}
$('use').onclick=()=>{weights=best.w;show('race');reset()}
$('save').onclick=()=>download('driver.json',JSON.stringify({gen:best.gen,weights:best.w}),'application/json')
$('restore').onclick=()=>{weights=model.weights;show('race');reset()}
chart(ctx('history'),[]);reset();requestAnimationFrame(loop)
$('import').onclick=()=>$('file').click()
$('file').onchange=async()=>{
 const f=$('file').files[0]
 if(!f)return
 try{
  if(f.size>65536)throw new Error('Choose a driver JSON file smaller than 64 KiB.')
  weights=loadPolicy(JSON.parse(await f.text()))
  $('error').textContent='';show('race');reset()
 }catch(e){$('error').textContent=e instanceof SyntaxError?'Invalid JSON file.':e.message}
 $('file').value=''
}
document.querySelector('details').ontoggle=e=>{
 if(!e.target.open)return
 $('stress').innerHTML='<table><tr><th>Grip</th><th>Neural net</th><th>Pure Pursuit</th></tr>'+stress(weights).map(r=>`<tr><td>${r.grip}</td><td>${r.network}/50</td><td>${r.pursuit}/50</td></tr>`).join('')+'</table>'
}
