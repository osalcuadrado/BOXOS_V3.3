import {spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const target=join(root,'engine','target');
function run(command,args){
  const result=spawnSync(command,args,{cwd:root,stdio:'inherit'});
  if (result.error || result.status!==0) throw new Error(command+' failed. Install Rust and run: rustup target add wasm32-unknown-unknown');
}
try{
  // Prevent a failed build from publishing an older binary.
  rmSync(join(root,'public','pit-engine.wasm'),{force:true});
  run('cargo',['test','--locked','--manifest-path','engine/Cargo.toml','--target-dir',target]);
  run('cargo',['build','--locked','--release','--manifest-path','engine/Cargo.toml','--target','wasm32-unknown-unknown','--target-dir',target]);
  mkdirSync(join(root,'public'),{recursive:true});
  copyFileSync(join(target,'wasm32-unknown-unknown','release','pit_engine.wasm'),join(root,'public','pit-engine.wasm'));
  // Build is not accepted until the actual binary agrees with JS.
  run(process.execPath,['--test','tests/wasm.test.mjs']);
}catch(error){console.error(error.message);rmSync(join(root,'public','pit-engine.wasm'),{force:true});process.exit(1);}
