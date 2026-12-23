import {evaluate} from './dist/benchmark.js'
import model from './dist/model.json' with {type:'json'}
import fs from 'node:fs'
const result=evaluate(model.weights)
console.log(model.gen,result.totals,result.paired)
fs.writeFileSync('results.json',JSON.stringify(result,null,2))
