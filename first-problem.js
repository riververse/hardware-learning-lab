/* 第一题 · RC 阶跃。输入是理想电压源，输出端开路，忽略电容的寄生参数。 */
(() => {
  'use strict';
  const R = 10000, V = 3.3;
  const questions = [
    {
      ask: '输入刚跳到 3.3 V 的那一瞬间，输出电压是多少？',
      choices: ['3.3 V', '0 V', '1.65 V'], answer: 1,
      why: [
        '输入已经跳变，输出取在电容上。想一想，电阻允许无限大的充电电流吗？',
        '电阻限制了电流。电容两端的电压不能瞬间改变，所以输出保持跳变前的 0 V。',
        '等值电阻分压才会得到一半。这里下方接了一个刚开始充电的电容。'
      ]
    },
    {
      ask: '刚跳变后，流过电阻的电流有多大？',
      choices: ['0 A', '3.3 mA', '330 µA'], answer: 2,
      why: [
        '电容已经充满后，电流才趋近于零。此刻电阻两端仍有电压差。',
        '先把 10 kΩ 写成 10 000 Ω，再算 3.3 V 除以这个阻值。',
        '电阻两端相差 3.3 V。电流为 3.3 V ÷ 10 000 Ω，即 0.33 mA，等于 330 µA。'
      ]
    },
    {
      ask: '输入保持在 3.3 V。经过足够长的时间，输出趋近于多少？',
      choices: ['3.3 V', '0 V', '1.65 V'], answer: 0,
      why: [
        '输出没有接负载。充电电流趋近于零，电阻压降也就趋近于零，输出跟输入一样高。',
        '稳态时趋近于零的是电流。电容两端仍可保持电压。',
        '若要保留一半压降，必须有持续的电流流过电阻。这条电路有这样的直流通路吗？'
      ]
    },
    {
      ask: '只把电容换成 1 µF，再从零开始充电，会出现什么变化？',
      choices: ['初始电流变为 10 倍', '升到相同电压所需时间变为 10 倍', '最终电压降为原来的 1/10'], answer: 1,
      why: [
        '刚跳变时，两次实验的电阻和电阻上的电压都相同。再看电容对充电速度的影响。',
        '初始电流和最终电压不变。电容增大 10 倍，充到任意相同的中间电压所需的时间也增大 10 倍。',
        '最终电压由输入和直流负载决定。电容变大只会改变到达中间电压所需的时间。'
      ]
    }
  ];

  /** 根据阶跃后的时刻（ms）与电容（nF），返回时间常数（ms）、电压（V）和电流（µA）。
   *  图线和光标共用同一解析解。expm1 避免刚跳变时两个相近的数相减造成精度损失。
   */
  function sample(ms, nF) {
    const tau = R * nF / 1e6;
    const v = -V * Math.expm1(-ms / tau);
    return { tau, v, i: V * Math.exp(-ms / tau) * 1e6 / R };
  }

  /** 从允许的正弦幅度损失反推 RC 的边界。ratio 是输出与输入的幅度比。 */
  function limitC(hz, ratio) {
    return Math.sqrt(1 / (ratio * ratio) - 1) / (2 * Math.PI * hz * R) * 1e9;
  }

  /** 计算候选电容对有用信号和干扰的幅度比，先用未舍入数值判定是否达标。 */
  function design(nF) {
    const fc = 1e9 / (2 * Math.PI * R * nF);
    const wanted = 1 / Math.hypot(1, 100 / fc);
    const noise = 1 / Math.hypot(1, 1000 / fc);
    return {fc, wanted, noise, pass: wanted >= .9 && noise <= .25};
  }

  // 示波器的两个测点共用地。直流电源符号旁标注理想阶跃，电流取从输入流向电容为正。
  const circuit = `<svg class="fp-schematic" viewBox="0 0 396 202" role="img"
    aria-label="输入电压源负端接地，正端经十千欧电阻接到输出节点，节点经一百纳法电容接地。电流向右为正。">
    <g stroke="currentColor" stroke-width="2.2" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <path d="M47 95V62H151M229 62H356M47 141V173H277V119M277 62V108M172 173V184M159 184H185M164 190H180M169 196H175"/>
      <circle cx="47" cy="118" r="23"/>
      <path d="M41 109H53M47 103V115M41 128H53"/>
      <rect x="151" y="52" width="78" height="20"/>
      <path d="M252 108H302M252 119H302" stroke-width="3.4"/>
      <circle cx="277" cy="62" r="3.5" fill="currentColor"/>
      <circle cx="172" cy="173" r="3" fill="currentColor"/>
      <circle cx="356" cy="62" r="4.3" fill="#fff"/>
      <path d="M72 85H127M118 79L127 85 118 91" stroke="#d64c26"/>
      <path d="M13 31H26V12H43" stroke="#d64c26"/>
    </g>
    <g fill="currentColor" font-size="16" font-weight="600">
      <text x="51" y="28">0 → 3.3 V</text>
      <text x="190" y="37" text-anchor="middle">10 kΩ</text>
      <text x="310" y="118">100 nF</text>
      <text x="90" y="105" fill="#b03c1a">i</text>
      <text x="356" y="37" text-anchor="middle">输出</text>
    </g>
    <g fill="#526067" font-size="14">
      <text x="190" y="94" text-anchor="middle">R</text>
      <text x="236" y="119">C</text>
      <text x="73" y="125">输入</text>
      <text x="51" y="166">0 V 参考地</text>
    </g>
  </svg>`;

  const steps = [
    ['先写出同一股电流', 'i = (vᵢₙ − vₒ) / R = C · dvₒ/dt',
      '把输出电压记为 vₒ，输入记为 vᵢₙ。输出不带负载，流过电阻的电流全部流入电容。dvₒ/dt 表示输出波形此刻的斜率。',
      '刚跳变时，330 µA ÷ 100 nF = 3.3 V/ms。这只是起点的斜率。随着输出变高，电阻上剩下的压差变小，曲线也会越来越平。'],
    ['从微分方程读出时间常数', 'RC · dvₒ/dt + vₒ = vᵢₙ',
      '把上一式乘以 R 并移项。输入固定为 3.3 V 时，离终值的差每过一个时间常数 τ = RC 就缩小到之前的 1/e，约 36.8%。',
      '从 0 V 出发，vₒ(t) = 3.3 V × (1 − e<sup>−t/τ</sup>)。因此一个 τ 后上升了 63.2%，五个 τ 后达到约 99.3%。此时仍有少量电流。'],
    ['用拉普拉斯变换得到传递函数', 'H(s) = Vₒ(s) / Vᵢₙ(s) = 1 / (1 + sRC)',
      '对零初始电压的这次实验，拉普拉斯变换把求导变成乘以复频率 s。于是 (1 + sRC)Vₒ(s) = Vᵢₙ(s)，两边除以输入就得到电路的传递函数。',
      '3.3 V 的阶跃对应 3.3/s。输入乘上传递函数，得到 Vₒ(s) = 3.3/[s(1 + sRC)]。变回时间表达式，就是上一步的充电曲线。'],
    ['换成正弦波，读出衰减和相位', 'f<sub>c</sub> = 1 / (2πRC)　|H| = 1 / √(1 + (f/f<sub>c</sub>)²)',
      '令 s = j2πf，j 是虚数单位。正弦稳态下，幅度比由 |H| 给出，相位为 −arctan(f/f<sub>c</sub>)。在截止频率处，幅度保留约 70.7%，相位滞后 45°。',
      '10 kΩ 配 100 nF 的截止频率约 159.2 Hz。改成 1 µF 后降到 15.9 Hz。高频分量受到更强的衰减，时域里的边沿就更慢。'],
    ['按指标选一只电容', 'C = √(1/A² − 1) / (2πfR)',
      '保持 10 kΩ 不变。要让 100 Hz 正弦信号至少保留 90% 的幅度，同时把 1 kHz 干扰压到原幅度的 25% 或更低。把目标幅度比 A 代入下式，就能算出每项指标对应的边界。',
      `电容越大，两个频率的输出都会变小。为了抑制干扰，电容至少约 ${limitC(1000,.25).toFixed(2)} nF。为了保留信号，电容至多约 ${limitC(100,.9).toFixed(2)} nF。试着选择一个标称值，再检查两项指标。`]
  ];

  /** 建立验证台。横轴按所选电容的 5τ 设置，切换电容时先保留同一个物理时刻。
   *  只有时刻超出新量程才回到最右端。曲线保留两组，方便在同一时间轴读数。
   */
  function mountScope(container) {
    const presets = [0, 1, 5];
    let cap = 100, ms = 1;
    const tau = () => sample(0, cap).tau;
    container.innerHTML = `
      <div class="fp-section-title"><h2>把预测放回波形里</h2><span>理想阶跃响应</span></div>
      <p>两次输入都从 0 V 跳到 3.3 V。在同一时刻比较两条曲线，再切换电容，按各自的时间常数比较。</p>
      <div class="fp-toolbar">
        <div role="group" aria-label="选择电容和时间量程">
          <span>量程跟随</span>
          <button type="button" data-fp-cap="100">100 nF</button>
          <button type="button" data-fp-cap="1000">1 µF</button>
        </div>
        <div role="group" aria-label="观察时刻">
          ${presets.map((n,k) => `<button type="button" data-fp-at="${n}">${['初始 0⁺','1τ','5τ'][k]}</button>`).join('')}
        </div>
      </div>
      <div class="fp-scope">
        <div class="fp-hud"><span>输出电压 / V</span><span data-fp-time></span></div>
        <div class="fp-grid" aria-hidden="true">
          ${[0,1,2,3,3.3].map(v => `<span class="fp-y" style="bottom:${v / 3.6 * 100}%">${v}</span>`).join('')}
          <svg class="fp-traces" viewBox="0 0 1000 360" preserveAspectRatio="none">
            <path class="fp-gridline" d="M0 60H1000M0 160H1000M0 260H1000 M200 0V360M400 0V360M600 0V360M800 0V360"/>
            <path class="fp-reference" d="M0 30H1000"/>
            <path class="fp-fast"/><path class="fp-slow"/>
          </svg>
          <div class="fp-cursor"><i class="fp-fast"></i><i class="fp-slow"></i></div>
          <div class="fp-x"></div>
        </div>
        <div class="fp-time-slider">
          <input type="range" aria-label="移动时间光标，单位毫秒" min="0" step="0.01">
        </div>
        <div class="fp-measures">
          <div><span>电容</span><span>输出电压</span><span>充电电流</span></div>
          <div class="fp-fast"><strong>100 nF</strong><span></span><span></span></div>
          <div class="fp-slow"><strong>1 µF</strong><span></span><span></span></div>
        </div>
      </div>
      <p class="fp-tip" data-fp-observe></p>
      <div class="fp-section-title"><h2>从一条曲线推到滤波器设计</h2></div>
      <p>前两步解释示波器上的充电过程。后面三步把同一电路换到频域，试着根据幅度指标选电容。</p>
      <div class="fp-steps">${steps.map(([name,formula,a,b],i) => `
        <details ${i===0?'open':''}><summary><span>0${i+1}</span>${name}</summary>
          <p>${a}</p><div class="fp-math">${formula}</div><p>${b}</p>
          ${i===4?`<div class="fp-toolbar"><div role="group" aria-label="选择电容标称值">
            ${[47,68,100].map(c=>`<button type="button" data-fp-design="${c}" aria-pressed="false">${c} nF</button>`).join('')}
          </div></div><p class="fp-tip" data-fp-design-note role="status"></p>`:''}
        </details>`).join('')}</div>
      <div class="fp-links"><a href="#rc">回到 RC 实验 →</a><a href="#bode">看二阶波特图 →</a></div>`;

    const get = s => container.querySelector(s);
    const all = s => [...container.querySelectorAll(s)];
    const grid = get('.fp-grid'), slider = get('.fp-time-slider input');
    const curves = [[100, 'fast'], [1000, 'slow']];
    function show() {
      const x = ms / (5 * tau());
      const selections = sample(ms, cap);
      slider.value = ms;
      slider.setAttribute('aria-valuetext', ms.toFixed(2) + ' 毫秒');
      get('[data-fp-time]').textContent = `t = ${ms.toFixed(2)} ms`;
      get('.fp-cursor').style.left = x * 100 + '%';
      for (const [c,trace] of curves) {
        const { v, i } = sample(ms, c);
        get('.fp-cursor .fp-'+trace).style.bottom = v / 3.6 * 100 + '%';
        const row = all('.fp-measures .fp-'+trace+' span');
        row[0].textContent = v.toFixed(3) + ' V';
        row[1].textContent = (i < .01 ? '<0.01' : i.toFixed(2)) + ' µA';
      }
      for (const b of all('[data-fp-at]')) b.setAttribute('aria-pressed', +b.dataset.fpAt * tau() === ms);
      const ratio = 100 * selections.v / V;
      const note = ms === 0 ? '起点重合，初始电流相等。看看下一瞬间的上升斜率。'
        : ms === 1 ? '同样经过 1 ms，小电容已经充到 63.2%，大电容只充到 9.5%。'
        : '切换量程后再点 1τ，对比达到相同比例各用了多少毫秒。';
      get('[data-fp-observe]').textContent =
        `${cap===100?'100 nF':'1 µF'} 的 τ = ${tau()} ms，此刻达到终值的 ${ratio.toFixed(1)}%。${note}`;
    }
    function draw() {
      const limit = 5 * tau();
      ms = Math.min(ms, limit);
      slider.max = limit;
      for (const b of all('[data-fp-cap]')) b.setAttribute('aria-pressed', +b.dataset.fpCap === cap);
      for (const [c,trace] of curves) {
        const path = get('.fp-traces .fp-'+trace);
        path.setAttribute('d', Array.from({length:501}, (_,k) => {
          const y = 360 - 100 * sample(k * limit / 500, c).v;
          return (k ? 'L' : 'M') + k*2 + ' ' + y.toFixed(3);
        }).join(''));
      }
      get('.fp-x').innerHTML = Array.from({length:6}, (_,k)=>`<span style="left:${k*20}%">${k*tau()}${k===5?' ms':''}</span>`).join('');
      show();
    }
    for (const b of all('[data-fp-cap]')) b.onclick = () => { cap = +b.dataset.fpCap; draw(); };
    for (const b of all('[data-fp-at]')) b.onclick = () => { ms = +b.dataset.fpAt * tau(); show(); };
    const chips = all('[data-fp-design]');
    for (const b of chips) b.onclick = () => {
      chips.forEach(item => item.setAttribute('aria-pressed', item===b));
      const {fc,wanted,noise,pass} = design(+b.dataset.fpDesign);
      get('[data-fp-design-note]').textContent =
        `截止频率约 ${Math.round(fc)} Hz。100 Hz 保留 ${(wanted*100).toFixed(1)}%，1 kHz 保留 ${(noise*100).toFixed(1)}%。` +
        (pass ? '两项均达标。实际设计还要按元件容差和负载复核。'
          : wanted < .9 ? '有用信号损失过多，试试更小的电容。' : '干扰仍太大，试试更大的电容。');
    };
    slider.oninput = () => { ms = Number(slider.value); show(); };
    // 图内也可直接拖动。触屏保留纵向滚动，键盘用户通过原生范围控件操作同一时标。
    function point(event) {
      const box = grid.getBoundingClientRect();
      const x = Math.max(0,Math.min(1,(event.clientX - box.left) / box.width));
      ms = Math.round(x * 5 * tau() * 100) / 100;
      show();
    }
    grid.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      grid.setPointerCapture(e.pointerId);
      point(e);
    };
    grid.onpointermove = e => { if (grid.hasPointerCapture(e.pointerId)) point(e); };
    draw();
  }

  /** 在指定容器内挂载第一道综合练习。每轮仅在四问全部答对时发出一次 problem-solved。
   *  只给容器内的控件绑定事件，更换章节时移除其内容即可释放。重新挂载会从第一问重做。
   */
  function mountProblem(root) {
    root.innerHTML = `<div class="fp-lab">
      <p class="fp-lead">把输入从 0 V 一步升到 3.3 V，然后保持不变。电容起初没有电荷，输出端不接负载。先预测四个结果，再用波形核对。</p>
      <div class="fp-task">
        <div class="fp-drawing">
          <div class="fp-kicker">题设电路 <span>理想元件</span></div>
          ${circuit}
          <p>输出取电容上端相对于地的电压。箭头表示电流的正方向。</p>
        </div>
        <div class="fp-work">
          <div class="fp-kicker"><span data-fp-index></span><button type="button" class="fp-reset">重新作答</button></div>
          <div class="fp-progress" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <div class="fp-test"></div>
        </div>
      </div>
      <div class="fp-check" hidden></div>
    </div>`;
    const get = s => root.querySelector(s);
    const test = get('.fp-test');
    const check = get('.fp-check');
    const reset = get('.fp-reset');
    let index = 0;
    function progress(n) {
      [...root.querySelectorAll('.fp-progress i')].forEach((bar,i) => bar.classList.toggle('fp-filled', i<n));
      get('[data-fp-index]').textContent = n===4?'四问全部答对':`预测 ${index+1} / 4`;
    }
    function render(focus = false) {
      progress(index);
      const q = questions[index];
      test.innerHTML = `<h3 tabindex="-1">${q.ask}</h3>
        <div class="fp-options">${q.choices.map((choice,k) =>
          `<button type="button" data-fp-choice="${k}"><span>${'ABC'[k]}</span>${choice}</button>`).join('')}</div>
        <p class="fp-reason" role="status"></p>
        <button type="button" class="fp-next" hidden>${index===3?'核对波形 ↓':'下一问 →'}</button>`;
      if (focus) get('.fp-test h3').focus({preventScroll:true});
      const reason = get('.fp-reason');
      const next = get('.fp-next');
      const buttons = [...test.querySelectorAll('button[data-fp-choice]')];
      for (const [i,b] of buttons.entries()) b.onclick = () => {
        const correct = i===q.answer;
        buttons.forEach(item => item.classList.remove('fp-wrong'));
        b.classList.add(correct?'fp-correct':'fp-wrong');
        reason.classList.toggle('fp-good',correct);
        reason.textContent = (correct?'答对了。':'再试一次。') + q.why[i];
        if (!correct) return;
        progress(index+1);
        next.hidden = false;
        const keyboard = b.matches(':focus-visible');
        buttons.forEach(item => { item.disabled = true; });
        if (keyboard) next.focus({preventScroll:true});
        if (index===3) {
          check.hidden = false;
          mountScope(check);
          root.dispatchEvent(new CustomEvent('problem-solved', { bubbles: true }));
        }
      };
      next.onclick = () => {
        if (index<3) { index++; render(true); }
        else {
          const title = get('.fp-check h2');
          title.tabIndex = -1;
          title.focus({preventScroll:true});
          title.scrollIntoView({block:'start'});
        }
      };
    }
    reset.onclick = () => {
      index = 0;
      check.hidden = true;
      check.replaceChildren();
      render(true);
    };
    render();
  }
  globalThis.mountProblem = mountProblem;
  if (typeof module !== 'undefined' && module.exports) module.exports = {sample, limitC, design, questions};
})();
