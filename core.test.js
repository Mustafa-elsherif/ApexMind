import test from 'node:test'
import assert from 'node:assert/strict'
import {track,car,step,run,size,loadPolicy} from './dist/core.js'
import {evolution} from './dist/evolve.js'
import {evaluate} from './dist/benchmark.js'
import model from './dist/model.json' with {type:'json'}
import results from './results.json' with {type:'json'}
test('repeatable tracks with different geometry across seeds',()=>{
 assert.deepEqual(track(2),track(2))
 assert.notDeepEqual(track(2),track(3))
})
test('model shape and malformed uploads',()=>{
 assert.equal(loadPolicy(model).length,size)
 for(const weights of [[],null,[NaN,...model.weights.slice(1)],Array(size).fill(101),Array(size).fill('1')])
  assert.throws(()=>loadPolicy({weights}))
})
test('steering and acceleration stay bounded',()=>{
 const t=track(111),c=car(t)
 while(!c.done){
  step(t,c,model.weights)
  assert.ok(Math.abs(c.steer)<=1&&Math.abs(c.gas)<=1&&c.v>=6&&c.v<=75)
 }
 assert.ok(c.lap)
})
test('zero policy goes off course and stops',()=>{
 const t=track(1),c=run(t,Array(size).fill(0)),time=c.time
 assert.ok(!c.lap&&c.done)
 step(t,c,null);assert.equal(c.time,time)
})
test('seeded evolution retains the best on a fixed batch',()=>{
 const a=evolution(24),b=evolution(24),batch=[[track(3),1]]
 const first=a(batch,16)
 assert.deepEqual(first,b(batch,16))
 assert.ok(a(batch,16).score>=first.score)
})
test('reproduce all 90 paired evaluations',()=>{
 assert.deepEqual(evaluate(model.weights),results)
 assert.equal(new Set(results.rows.map(row=>row[0])).size,30)
})
import {stress} from './dist/benchmark.js'
import sweep from './stress.json' with {type:'json'}
test('reproduce low-grip failures',()=>assert.deepEqual(stress(model.weights),sweep))
import fs from 'node:fs'
test('selected generation has highest validation fitness',()=>{
 const rows=fs.readFileSync('data/training.csv','utf8').trim().split('\n').slice(1).map(r=>r.split(',').map(Number))
 assert.equal(rows.length,360)
 const best=rows.reduce((a,b)=>a[3]>b[3]?a:b)
 assert.equal(best[0],model.gen)
 assert.equal(best[5],1)
})
test('CSV export matches benchmark results',()=>{
 const csv=fs.readFileSync('data/laps.csv','utf8').trim().split('\n').slice(1)
 assert.deepEqual(csv,results.rows.map(r=>r.join(',')))
})
