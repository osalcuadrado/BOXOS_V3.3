// This suite requires the real compiled Rust artifact. No mock may pass it.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const slotNames=['FrontWing','Brakes','Suspension','RearWing','Gearbox','Engine','Battery'];
const context=vm.createContext({slots:Object.fromEntries(slotNames.map(n=>[n,n])),Ps:Array(9).fill('')});
for(const name of ['catalog','rotation','actualizacion','registro','garaje-registro','engine','balance']){
  vm.runInContext(readFileSync(new URL('../public/'+name+'.js',import.meta.url),'utf8'),context);
}
const api=vm.runInContext(`
 const stock=DB.parts.concat(ACTUALIZACION.cards.filter(c=>c.cat!=='Driver').map(registeredCard));
 const pick=id=>stock.find(x=>x.id===id);
 const lv=x=>capturedCarParts.get(x.id)?.level??REGISTRO.inventory.levels[x.id]??x.l??0;
 const base=referenceBaseTotals();
 ({stock,lv,base,pitEngine,carBalanceProfile,pickBalancedCar})
`,context);
const artifact=readFileSync(new URL('../public/pit-engine.wasm',import.meta.url));
const {instance}=await WebAssembly.instantiate(artifact);
const attr=x=>x.v[api.lv(x)]?.a;
const owned=api.stock.filter(x=>attr(x));
const ids=parts=>Array.from(parts,p=>p.id);
function permutations(v){return v.length?v.flatMap(x=>permutations(v.filter(y=>x!==y)).map(p=>[x,...p])):[[]]}
test('real Rust WASM matches JS on the captured garage, all 24 manual orders and missing slots',()=>{
  const profiles=[api.carBalanceProfile(api.base,[],true),...permutations([0,1,2,3]).map(order=>api.carBalanceProfile(api.base,order.map(i=>[i]),false))];
  for(const garage of [owned,owned.filter(p=>p.cat!=='Brakes'),owned.filter(p=>p.n!=='Stabilix')]){
    for(const profile of profiles){
      api.pitEngine.instance=null;
      const expected=ids(api.pickBalancedCar(garage,attr,profile));
      api.pitEngine.attach(instance.exports);
      assert.deepEqual(ids(api.pickBalancedCar(garage,attr,profile)),expected);
      assert.equal(api.pitEngine.last,'rust');
    }
  }
});
