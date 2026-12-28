import {execFileSync} from 'node:child_process'
import {mkdirSync, renameSync, rmSync} from 'node:fs'

mkdirSync('.blood', {recursive:true})
const temp = '.blood/bullet-' + process.pid + '.wasm'
try {
  execFileSync('blood', ['--frozen','build','bulletnative','--release','--target','wasm32-unknown-unknown','--emit','cdylib','-o',temp], {
    stdio:'inherit', env:{...process.env, BLOOD_WASM_LD:process.env.BLOOD_WASM_LD || 'wasm-ld-19'}
  })
  renameSync(temp,'web/bullet.wasm')
} finally {
  rmSync(temp,{force:true})
}
