import {stress} from "./dist/benchmark.js"
import model from './dist/model.json' with {type:'json'}
import fs from 'node:fs'
const sweep=stress(model.weights)
console.table(sweep)
fs.writeFileSync('stress.json',JSON.stringify(sweep,null,2))
