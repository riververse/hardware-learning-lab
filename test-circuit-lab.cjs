'use strict';
// 在仓库根目录运行 node test-circuit-lab.cjs。直接检验页面加载的模型，无需浏览器和第三方库。
const assert = require('node:assert/strict');
require('./circuit-models.js');
require('./circuit-lessons.js');
const { CircuitModels: models, CircuitLessons: lessons } = globalThis;
const {model:rc} = require('./rc-bench.js');
const solve = (id, edits = {}) => models[id].solve({ ...models[id].defaults, ...edits });
const near = (actual, expected, tol = 1e-8) =>
  assert.ok(Math.abs(actual - expected) <= tol, actual + ' 与预期 ' + expected + ' 不符');
const metric = (result, i) => result.metrics[i][1];
const y = (plot, line, idx) => plot.series[line].pts.at(idx)[1];
const atMarker = plot => plot.series[0].pts.find(p => p[0] === plot.mark)[1];

// 课程顺序、题目和反馈必须同步。正确选项使用内容校验，调整排列时不会误报。
const answers = {
  divider: /1\.10 V/, storage: /都减半/, harmonics: /高次谐波比基波衰减得更多/,
  impedance: /0\.707 V/, passive: /^1 倍$/, opamp: /−0\.35 到 3\.65 V/,
  bode: /^0 分贝、−90°$/, sampling: /^1\.5 kHz$/, noise: /电感压降加倍，峰值电阻压降不变/
};
assert.deepEqual(lessons.map(l => l.id), Object.keys(answers));
assert.deepEqual(Object.keys(models).sort(), Object.keys(answers).sort());
let runs = 0;
for (const lesson of lessons) {
  const { id, quiz } = lesson;
  for (const text of [lesson.title, lesson.intro, lesson.idea, lesson.equation, lesson.practice,
    quiz.q, ...quiz.options, ...quiz.explain]) assert.ok(text.trim(), id);
  assert.equal(quiz.options.length, 3);
  assert.equal(new Set(quiz.options).size, 3);
  assert.equal(new Set(quiz.explain).size, 3);
  assert.equal(quiz.explain.length, 3);
  assert.match(quiz.options[quiz.answer], answers[id]);

  // 组合滑杆两端值及全部开关、选项，兼顾共用同一参数的滑杆与预设按钮。
  const bounds = {};
  for (const c of models[id].controls) {
    const values = c.values ?? c.options?.map((_, i) => i) ?? (c.toggle ? [0, 1] : [c.min, c.max]);
    bounds[c.key] = [...new Set([...(bounds[c.key] || []), ...values])];
  }
  let cases = [{}];
  for (const [key, values] of Object.entries(bounds))
    cases = cases.flatMap(p => values.map(v => ({ ...p, [key]: v })));
  for (const p of [{}, ...cases]) {
    const { plots, metrics, insight } = solve(id, p);
    const msg = id + ' ' + JSON.stringify(p);
    assert.equal(plots.length, 2, msg);
    assert.equal(metrics.length, 3, msg);
    assert.ok(insight && !/NaN|Infinity|undefined/.test(insight + metrics.flat().join()), msg);
    for (const g of plots) {
      if (g.values) {
        assert.equal(g.labels.length, g.values.length, msg);
        assert.ok(g.top > 0 && g.values.every(v => Number.isFinite(v) && v >= 0 && v <= g.top), msg);
      } else {
        assert.ok(g.span > 0 && g.y[0] < g.y[1] && g.series.length, msg);
        for (const { pts } of g.series) {
          assert.ok(pts.length > 1 && pts.every(([x, v], i) => Number.isFinite(v) && x >= 0 &&
            x <= 1 && v >= g.y[0] - 1e-9 && v <= g.y[1] + 1e-9 && (!i || x >= pts[i - 1][0])), msg);
        }
      }
    }
    runs++;
  }
}

// 第四章使用 1 V 峰峰值。检查学习板两档电容、跨边沿连续性、相位和瞬时电流。
for(const c of [10,100]){
  const square=rc({wave:'square',f:500,r:15.8,c});
  near(square.tau,c===10?.000158:.00158);
  near(square.fc,c===10?1007.3098:100.731,.0001);
  for(const t of [.5,1,1.5,2]){
    near(square.sample(t).vc,square.sample(t,true).vc);
    near(Math.abs(square.sample(t).vin-square.sample(t,true).vin),1);
  }
  for(const f of [100,500,1000,10000]){
    const sine=rc({wave:'sine',f,r:15.8,c});
    const x=2*Math.PI*f*square.tau;
    near(sine.sample(.25).vc,.5/(1+x*x));
    near(sine.sample(0).vc,-.5*x/(1+x*x));
    for(const signal of [sine,square])for(let k=0;k<=2000;k++){
      const {vin,vr,vc,current}=signal.sample(k/1000);
      near(vin,vr+vc);near(current,vr*1e6/15800);
    }
  }
}
// 三只 10 kΩ 接成分压器，分支电流之和等于上臂电流。开路后中点恢复到半电源。
const divider = solve('divider');
near(y(divider.plots[0], 1, -1), 1.1);
const [upper, lower, load] = divider.plots[1].values;
near(upper, 220); near(lower, 110); near(upper, lower + load);
near(y(solve('divider', { load: 0 }).plots[0], 1, -1), 1.65);

// 指数充放电互补。RC 为 1 ms，10 mH 的电感串 100 Ω 时为 100 μs。
for (const [mode, rl, span, steady] of [[0, 100, 5, 3.3], [1, 100, 500, 33], [1, 200, 250, 16.5]]) {
  const [up, down] = solve('storage', { mode, rl }).plots;
  near(up.span, span); near(up.ref, steady * (1 - 1 / Math.E));
  near(down.ref, steady / Math.E); near(y(up, 0, -1) + y(down, 0, -1), steady);
}

// 峰值为 1 V 的对称方波。只留基波，截止频率处幅度为原来的 1/√2，初相为 −45°。
const harmonics = solve('harmonics').plots[1];
assert.deepEqual(harmonics.labels.slice(0, 5), ['1', '3', '5', '7', '9']);
harmonics.values.forEach((v, i) => near(v, i < 5 ? 4 / (Math.PI * (2 * i + 1)) : 0));
const [wave, spectrum] = solve('harmonics', { count: 1, filter: 1, fc: 1000 }).plots;
near(spectrum.values[0], Math.SQRT2 * 2 / Math.PI); near(y(wave, 1, 0), -2 / Math.PI);
assert.ok(spectrum.values.slice(1).every(v => v === 0));
const lowPass = solve('harmonics', { filter: 1, fc: 1000 }).plots[1].values;
near(lowPass[4] / harmonics.values[4], 1 / Math.sqrt(82));
// 单独开关某一项时，时域、频域和“最高频率”必须使用同一批分量。
for (const mute of [0, 1, 2, 3, 9, 15, 16, 20, 31, 341, 682, 1023]) {
  const {plots:[scope,spec]} = solve('harmonics',{mute,count:10});
  spec.values.forEach((v,i)=>near(v, mute & (1<<i) ? 0 : 4/(Math.PI*(2*i+1))));
  for(const [u,v] of scope.series[1].pts){
    near(v,spec.values.reduce((a,b,i)=>a+b*Math.sin(4*Math.PI*u*(2*i+1)),0));
    assert.ok(v>=scope.y[0]&&v<=scope.y[1]);
  }
}

// 直接代入理论截止频率，检查两种串联电路的电抗和电阻测点是否互补。
for (const mode of [0, 1]) for (const probe of [0, 1]) {
  const f = mode ? 1000 / (2 * Math.PI * .1) : 1 / (2 * Math.PI * 1000 * 160e-9);
  const [time, gain] = solve('impedance', { mode, probe, f }).plots;
  near(y(time, 1, 0), mode === probe ? -.5 : .5); near(atMarker(gain), -3.01029995664);
}
const f = 1 / (2 * Math.PI * Math.sqrt(.001 * 100e-9));
for (const [mode, fc] of [[0, 1 / (2 * Math.PI * 50 * 100e-9)], [1, 50 / (2 * Math.PI * .001)]])
  near(atMarker(solve('passive', { mode, f: fc }).plots[1]), -3.01029995664);
for (const [mode, r, q] of [[3, 50, 2], [3, 100, 1], [2, 50, 10]]) {
  const [time, gain] = solve('passive', { mode, r, f }).plots;
  near(y(time, 1, 0), -q); near(atMarker(gain), 20 * Math.log10(q));
}

// 先限幅后分压。跟随器的增益为一，接入 1 MΩ 源阻抗时输入幅度减半。
const amp = solve('opamp');
near(Math.max(...amp.plots[0].series[1].pts.map(p => p[1])), 3.3 * 10000 / 10010);
assert.equal(metric(amp, 2), '出现');
const buffer = solve('opamp', { buffer: 1, rs: 1000, load: 100 });
assert.equal(metric(buffer, 0), '0.5 V'); assert.equal(metric(buffer, 1), '0.455 V');
assert.equal(metric(buffer, 2), '未出现');
for (const q of [.5, Math.SQRT1_2, 1, 2]) {
  const [gain, phase] = solve('bode', { q }).plots;
  near(atMarker(gain), 20 * Math.log10(q)); near(atMarker(phase), -90);
}
assert.equal(metric(solve('bode', { q: 1 }), 0), '1.272 kHz');

// 7 kHz 以 8 kS/s 采样，与反相 1 kHz 等效。零相位在半采样率、整采样率处退化。
const [input, held] = solve('sampling').plots;
assert.equal(metric(solve('sampling'), 1), '1 kHz');
near(y(held, 0, 90), .15);
near(y(input, 1, 2), 12 * 3.3 / 255); near(y(held, 1, 5), y(input, 1, 2));
assert.equal(metric(solve('sampling', { f: 6500 }), 1), '1.5 kHz');
for (const f of [4000, 8000])
  assert.ok(solve('sampling', { f }).plots[0].series[1].pts.every(p => p[1] === 128 * 3.3 / 255));

// t = 40 ns 时电流为零，压降来自电感。100 ns 时无去耦回路只剩电阻压降。
for (const rise of [10, 5]) {
  const [supply, ground] = solve('noise', { rise }).plots;
  near(y(supply, 1, 80), 16 * 80 / rise); near(y(supply, 1, 200), 12.8); near(y(ground, 0, 200), 6.4);
}
const decoupled = solve('noise', { cap: 100 }).plots[0];
near(y(decoupled, 1, 80), 0); assert.ok(y(decoupled, 1, 100) < y(decoupled, 0, 100));
console.log('通过 9 课题目、关键物理量和 ' + runs + ' 组参数检查。');
