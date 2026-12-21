import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const slotNames = ['FrontWing','Brakes','Suspension','RearWing','Gearbox','Engine','Battery'];
const context = vm.createContext({slots:Object.fromEntries(slotNames.map(n => [n,n])), Ps:Array(9).fill('')});
for (const name of ['catalog','rotation','actualizacion','registro','garaje-registro','engine','balance']) {
  vm.runInContext(readFileSync(new URL('../public/'+name+'.js',import.meta.url),'utf8'),context);
}
const api = vm.runInContext(`
  const stock = DB.parts.concat(ACTUALIZACION.cards.filter(c=>c.cat!=='Driver').map(registeredCard));
  const pick = id => stock.find(x=>x.id===id);
  const lv = x => capturedCarParts.get(x.id)?.level ?? REGISTRO.inventory.levels[x.id] ?? x.l ?? 0;
  const s12BaseCar = referenceBaseTotals();
  ({stock, lv, ref:s12CarReference, base:s12BaseCar, carBalanceProfile, pickBalancedCar, carTotals, matchesCapturedCar, pitEngine, s12Hierarchy, s12Tiers, S12_ROTATION})
`,context);
const baseStats = part => part.v[api.lv(part)]?.a;
const owned = api.stock.filter(p=>baseStats(p));
const numbers = list => Array.from(list);

test('the captured lineup is reconstructed from neutral levels before comparing observed totals', () => {
  assert.deepEqual(numbers(api.base.slice(0,6)),[224,219,139,132,2.79,53]);
  assert.deepEqual(numbers(api.ref.measured),[226,221,142,134,2.74,60]);
  const profile=api.carBalanceProfile(api.base,[],true);
  const chosen=api.pickBalancedCar(owned,baseStats,profile);
  assert.deepEqual(numbers(chosen).map(p=>p.id),numbers(api.ref.parts).map(p=>p.id));
  assert.ok(api.matchesCapturedCar(chosen,api.carTotals(chosen,baseStats)));
  const withoutBrakes=owned.filter(p=>p.n!=='Stabilix');
  const alternate=api.pickBalancedCar(withoutBrakes,baseStats,profile);
  assert.equal(alternate.length,7);
  assert.ok(!api.matchesCapturedCar(alternate,api.carTotals(alternate,baseStats)));
  assert.ok(!alternate.some(p=>p.n==='Stabilix'));
});

function score(totals, profile) {
  const metrics = totals.map((n,i)=>i===4?-n:n);
  let loss=0, margin=0;
  for(let i=0;i<6;i++){
    const ratio=(metrics[i]-profile.targets[i])/Math.abs(profile.targets[i]);
    loss+=profile.weights[i]*Math.max(0,-ratio)**2;
    margin+=profile.weights[i]*ratio;
  }
  return [loss,margin];
}
function permutations(values) {
  return values.length?values.flatMap(v=>permutations(values.filter(x=>x!==v)).map(rest=>[v,...rest])):[[]];
}
test('all 24 manual orders match an independent exhaustive seven-slot search', () => {
  // Compare every possible lineup in a diverse, fixed garage, with no pruning.
  const groups=slotNames.map(slot=>{
    const candidates=owned.filter(p=>p.cat===slot);
    const strongest=key=>candidates.reduce((a,b)=>baseStats(a)[key]>=baseStats(b)[key]?a:b);
    return [...new Set([strongest(0),strongest(1),strongest(2)])];
  });
  const cars=[];
  function enumerate(slot,totals){
    if(slot===groups.length){cars.push(totals);return;}
    for(const part of groups[slot]){
      const values=baseStats(part);
      enumerate(slot+1,totals.map((n,i)=>n+(i===5&&part.cat!=='Battery'?0:values[i])));
    }
  }
  enumerate(0,[0,0,0,0,0,0]);
  const distinct=new Set();
  for(const order of permutations([0,1,2,3])){
    const profile=api.carBalanceProfile(api.base,order.map(n=>[n]),false);
    const actual=api.pickBalancedCar(groups.flat(),baseStats,profile);
    const got=score(numbers(api.carTotals(actual,baseStats)).slice(0,6),profile);
    const expected=cars.map(a=>score(a,profile)).sort((a,b)=>Math.abs(a[0]-b[0])<1e-10?b[1]-a[1]:a[0]-b[0])[0];
    assert.ok(Math.abs(got[0]-expected[0])<1e-8 && Math.abs(got[1]-expected[1])<1e-8,order.join(','));
    distinct.add(numbers(actual).map(c=>c.id).join(','));
  }
  assert.ok(distinct.size>3);
});

test('automatic priority counts reflect the four captured tracks', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(api.s12Tiers.car)), [[0],[1,2]]);
  assert.deepEqual(Array.from(api.s12Tiers.driver[0]),[4]);
  assert.deepEqual(Array.from(api.s12Hierarchy.rows,r=>r.tracks.length),[4,2,1,1]);
  const profile=api.carBalanceProfile(api.base,[],true);
  assert.deepEqual(Array.from(profile.weights),[3,2,2,1,1,1]);
});

test('manual ranking changes the actual seven-piece lineup and preserves PIT time comparison', () => {
  const one=api.pickBalancedCar(owned,baseStats,api.carBalanceProfile(api.base,[[0],[1],[2],[3]],false));
  const two=api.pickBalancedCar(owned,baseStats,api.carBalanceProfile(api.base,[[0],[2],[1],[3]],false));
  assert.deepEqual(Array.from(api.carTotals(one,baseStats)).slice(0,6), [224,219,139,132,2.79,53]);
  assert.deepEqual(Array.from(api.carTotals(two,baseStats)).slice(0,6), [230,159,208,127,2.58,53]);
});

test('incompatible or failing engine leaves the JavaScript result unchanged', () => {
  const profile=api.carBalanceProfile(api.base,[],true);
  const expected=Array.from(api.pickBalancedCar(owned,baseStats,profile),p=>p.id);
  assert.throws(()=>api.pitEngine.attach({pit_engine_version:()=>2}));
  api.pitEngine.attach({pit_engine_version:()=>3,memory:{},pit_prepare:()=>{throw new Error('test fault')},pit_solve:()=>0,pit_result:()=>0});
  assert.deepEqual(Array.from(api.pickBalancedCar(owned,baseStats,profile),p=>p.id),expected);
  assert.equal(api.pitEngine.state,'fallback');
  assert.equal(api.pitEngine.last,'javascript');
});

test('all 69 supplied portraits match the 23 drivers in each ordinary rarity', () => {
  vm.runInContext(readFileSync(new URL('../public/portraits.js',import.meta.url),'utf8'),context);
  const results=vm.runInContext(`[...DB.drivers,...ACTUALIZACION.cards].filter(x=>x.cat==='Driver').map(x=>({rarity:x.r,photo:driverCardPortrait(x),name:x.n}))`,context);
  for(const rarity of ['Common','Rare','Epic']){
    const cards=results.filter(x=>x.rarity===rarity);
    assert.equal(cards.length,23);
    for(const x of cards){
      const slug=x.name==='Rafael Câmara'?'rafael-camara':x.name.toLowerCase();
      assert.equal(x.photo,'driver-'+rarity.toLowerCase()+'/'+slug+'.webp',x.name+' '+rarity);
    }
  }
  assert.equal(new Set(results.map(x=>x.photo).filter(Boolean)).size,69);
  assert.ok(results.filter(x=>!['Common','Rare','Epic'].includes(x.rarity)).every(x=>x.photo===null));
});
test('all driver thumbnails are centered, with no overlaid abbreviations or inherited evidence-photo padding',()=>{
 const source=readFileSync(new URL('../public/pit.js',import.meta.url),'utf8');
 const branch=source.split('function helmet(x,sz=43)')[1].split('const boostHue')[0];
 assert.match(branch,/portrait-photo/);
 assert.doesNotMatch(branch,/<b>/);
 const css=readFileSync(new URL('../public/extra.css',import.meta.url),'utf8');
 assert.match(css,/object-position:50% 50%/);
 assert.match(css,/margin:0;padding:0/);
});
