'use strict';
const assert=require('node:assert/strict');
const {solve}=require('./ripple-lab.js');
const approx=(value,target,tolerance=.005)=>assert.ok(Math.abs(value-target)<tolerance,value+' ≠ '+target);
for(const [rate,freq] of [[1980,20],[1940,60],[8000,2000]]){
  for(const c of [0,10,33,100]){
    const m=solve(c,40,rate);
    assert.equal(m.alias,freq);
    const phi=-Math.atan(2*Math.PI*2000*15800*c*1e-9);
    // 同一个采样序列也能由折叠频率生成。单次采样不能区分两个候选输入。
    m.points.forEach((point,n)=>approx(point,m.peak*Math.sin(2*Math.PI*freq*n/rate+phi),1e-8));
    approx(solve(c,40,rate,true).peak,160);
    assert.equal(solve(c,0,rate).peak,0);
    assert.equal(solve(c,0,rate).main,m.main);
  }
}
const small=solve(33,40,1980),large=solve(100,40,1980);
approx(small.peak,24.14);approx(large.peak,8.05);
approx(small.phase,-18.14);approx(large.phase,-44.79);
approx(small.main/4,95.03);approx(large.main/4,70.97);
console.log('通过三种采样率、四组滤波配置、两处耦合位置及无干扰边界。');
