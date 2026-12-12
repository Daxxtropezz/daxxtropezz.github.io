const assert=require('node:assert/strict');
global.window={};require('../assets/js/credentials.js');require('../assets/js/lab.js');
const lab=window.CTFLab,all=lab.missions.map(m=>m.id),full=Object.fromEntries(all.map(id=>[id,3]));
assert.equal(lab.missions.length,11);assert.equal(lab.missions.reduce((a,m)=>a+m.points,0),1400);
assert(lab.missions.every(m=>m.hints.length===3&&m.hintCost===m.points*.2));
assert.deepEqual(lab.score(all,{}),{total:1400,earned:1400,deductions:0,net:1400,percent:100,hints:0});
assert.deepEqual(lab.score(all,full),{total:1400,earned:1400,deductions:840,net:560,percent:40,hints:33});
assert.equal(lab.score([],full).net,0);assert.equal(lab.score(all,{1:99,2:-1,3:1.1}).deductions,30);
assert.equal(lab.score(all,{5:1}).net,1370);assert.equal(lab.hintCount(lab.missions[0],null),0);
for(const [n,t] of [[100,'Excellent performance'],[80,'Excellent performance'],[79.9,'Developing proficiency'],[50,'Developing proficiency'],[49.9,'Further practice recommended'],[0,'Further practice recommended']])assert.equal(lab.feedback(n).tier,t);
for(const m of lab.missions.filter(m=>m.key)){const flag=window.CTFCredentials.flags[m.key];assert.equal(lab.validate(m.key,flag),m.id);assert.deepEqual(lab.detect(flag),[m.key]);assert(m.guidance.includes('submit '+m.key));}
assert.deepEqual(lab.detect('wrong'),[]);assert.equal(lab.validate('constructor','wrong'),0);
console.log('PASS: score bounds, 33 hints, deduction caps, assessment thresholds, flag detection, guidance.');
