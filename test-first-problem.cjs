'use strict';
// 在硬件学习站根目录执行 node test-first-problem.cjs。使用实际教学页的解析解。
const assert = require('node:assert/strict');
const {sample, questions, limitC, design} = require('./first-problem.js');
const near = (value, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(value - expected) < tolerance, value + ' 与预期 ' + expected + ' 不符');

assert.equal(typeof globalThis.mountProblem, 'function');
assert.deepEqual(questions.map(q => q.choices[q.answer]), [
  '0 V', '330 µA', '3.3 V', '升到相同电压所需时间变为 10 倍'
]);
for (const q of questions) {
  assert.equal(q.why.length, q.choices.length);
  assert.ok(q.why.every(Boolean));
}

for (const nF of [100, 1000]) {
  const start = sample(0, nF);
  near(start.tau, nF === 100 ? 1 : 10);
  near(start.i, 330);
  near(start.v, 0);
  near(sample(start.tau, nF).v / 3.3, .63212055883);
  near(sample(5 * start.tau, nF).v / 3.3, .993262053);
  near(sample(1000, nF).v, 3.3);
  near(sample(1000, nF).i, 0);
  let prev = start;
  for (let k = 1; k <= 500; k++) {
    const ms = k * start.tau / 100;
    const point = sample(ms, nF);
    near(point.v + 10000 * point.i / 1e6, 3.3);
    near(sample(ms * 10, nF * 10).v, point.v);
    near(sample(ms * 10, nF * 10).i, point.i);
    assert.ok(point.i < prev.i && point.v > prev.v);
    prev = point;
  }
}
// 100 Hz 至少保留九成，1 kHz 至多保留四分之一。一个约束限定下界，另一个限定上界。
const lo = limitC(1000, .25), hi = limitC(100, .9);
near(lo, 61.6404444, 1e-6);
near(hi, 77.0822570, 1e-6);
near(design(lo).noise, .25);
near(design(hi).wanted, .9);
assert.deepEqual([47, 68, 100].map(n => design(n).pass), [false, true, false]);
near(design(68).fc, 234.0513869, 1e-6);
console.log('通过四问、两种电容的 1000 个时刻、RC 选型边界和三个候选值。');
