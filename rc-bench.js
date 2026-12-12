/**
 * 第四章 · 串联 RC 双通道实验。无负载、理想电压源、已进入周期稳态。
 * 页面传入容器，得到本章记录的读取与恢复接口。所有状态只属于当前容器。
 */
globalThis.mountRC = (() => {
  'use strict';
  const A = 0.5, turn = Math.PI * 2;
  const initial = { wave: 'square', f: 500, r: 15.8, c: 10, cursor: 1000, compare: false };
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const fmt = (x, n = 3) => String(Number(x.toFixed(n))).replace('-', '−');
  const duration = seconds => seconds < .001 ? fmt(seconds * 1e6, 2) + ' µs' : fmt(seconds * 1000, 4) + ' ms';
  const freq = hz => hz < 1000 ? fmt(hz, 1) + ' Hz' : fmt(hz / 1000, 3) + ' kHz';
  const volts = v => Math.abs(v) < .01 && Math.abs(v) > .0000005 ?
    fmt(v * 1000, 3) + ' mV' : fmt(v, 4) + ' V';
  const percent = ratio => fmt(100 * ratio, 2) + '%';
  const angles = rad => fmt(360 * rad / turn, 2) + '°';

  /**
   * 电阻单位 kΩ，电容单位 nF，先换成秒。u 是经过的周期数，0 ≤ u ≤ 2。
   * 方波边沿处取跳变后的右极限。绘制垂直边时另算左极限，避免线性插值
   * 把电阻上的脉冲错误画成缓坡。电容电压在两侧连续。
   */
  function model({ wave, f, r, c }) {
    const tau = r * c * 1e-6, fc = 1 / (turn * tau), x = f / fc;
    const gain = 1 / Math.hypot(1, x), phase = Math.atan(x);
    // 每半周期末的电压为 ±peak，来自对称稳态条件 Vc(T/2) = −Vc(0)。
    const peak = A * Math.tanh(.25 / (f * tau));
    function sample(u, left = false) {
      let vin, vc, vr;
      if (wave === 'square') {
        const half = left ? Math.ceil(2 * u) - 1 : Math.floor(2 * u);
        const elapsed = (u - half / 2) / f;
        const sign = half % 2 ? -1 : 1;
        vin = sign * A;
        vr = sign * (A + peak) * Math.exp(-elapsed / tau);
        vc = vin - vr;
      } else {
        vin = A * Math.sin(turn * u);
        vc = A * gain * Math.sin(turn * u - phase);
        vr = vin - vc;
      }
      return { vin, vc, vr, current: vr * 1000 / r };
    }
    return { tau, fc, gain, phase, peak, sample };
  }

  const schematic = '<svg class="rc-diagram" viewBox="0 0 340 176" role="img" ' +
    'aria-label="信号源经电阻连接到电容上端。通道一测电阻左端，通道二测右端。两个通道都以电容下端为地。">' +
    '<g stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M48 75V52H140M140 45H204V59H140ZM204 52H292M244 52V90M224 90H264M224 98H264M244 98V132H48V115M244 132V141M233 141H255M237 146H251M241 151H247"/>' +
    '<circle cx="48" cy="95" r="20"/><path class="rc-source"/>' +
    '<path d="M121 25H223M217 21L223 25L217 29" stroke="#aa5618"/>' +
    '<circle cx="48" cy="52" r="3" fill="currentColor"/><circle cx="244" cy="52" r="3" fill="#087563" stroke="#087563"/>' +
    '<circle cx="296" cy="52" r="4" stroke="#087563"/></g>' +
    '<g fill="currentColor" text-anchor="middle" font-size="14">' +
    '<text x="49" y="29">通道 1</text><text fill="#087563" x="286" y="29">通道 2</text>' +
    '<text fill="#aa5618" x="172" y="17">电流正方向</text>' +
    '<text x="125" y="57">+</text><text x="217" y="57">−</text>' +
    '<text x="172" y="81" class="rc-r-label"/><text x="294" y="99" class="rc-c-label"/>' +
    '<text x="48" y="155">输入</text><text x="244" y="170">共地</text></g></svg>';

  const range = (key, name, min, max, step) =>
    '<label class="rc-range"><span>' + name + '</span><strong data-rc-value="' + key +
    '"></strong><input type="range" data-rc-range="' + key + '" min="' + min + '" max="' + max +
    '" step="' + step + '" aria-label="' + name + '"></label>';
  const set = (action, items) => items.map(([key, text]) =>
    '<button type="button" data-rc-' + action + '="' + key + '">' + text + '</button>').join('');
  const measurement = (key, name) =>
    '<div class="rc-reading rc-' + key + '"><span>' + name + '</span><strong data-rc-read="' + key + '"></strong></div>';

  const markup = '<div class="rc-presets" role="group" aria-label="按步骤设置实验">' +
    set('step', [[1, '<b>01</b> 方波充放电'], [2, '<b>02</b> 电容增大十倍'], [3, '<b>03</b> 正弦扫频']]) +
    '</div><p class="rc-prompt"></p>' +
    '<div class="rc-instrument">' +
    '<div class="rc-scope">' +
      '<div class="rc-top"><span>时间游标</span><strong class="rc-time"></strong><span class="rc-period"></span></div>' +
      '<div class="rc-screen" tabindex="0" role="slider" aria-label="时间游标，用左右方向键移动" aria-valuemin="0" aria-valuemax="2000">' +
        '<svg xmlns="http://www.w3.org/2000/svg" width="100%" aria-hidden="true"></svg>' +
      '</div>' +
      '<div class="rc-legend">' + measurement('vin', '输入') + measurement('vc', '电容电压') +
        measurement('vr', '电阻电压') + measurement('current', '回路电流') + '</div>' +
      '<div class="rc-cursor-tools"><span>拖动波形或用 ← → 读数</span><div class="rc-jumps"></div></div>' +
    '</div>' +
    '<div class="rc-settings">' +
      '<div class="rc-switch" role="group" aria-label="输入波形">' + set('wave', [['square','方波'],['sine','正弦波']]) + '</div>' +
      range('f', '频率', 100, 10000, 10) +
      '<div class="rc-freq" role="group" aria-label="快速切换频率">' +
        set('freq', [[100,'100 Hz'],[500,'500 Hz'],[1000,'1 kHz'],[10000,'10 kHz']]) + '</div>' +
      range('r', '电阻 R', 1, 47, .1) + range('c', '电容 C', 1, 220, 1) +
      '<label class="rc-compare"><input type="checkbox"><span></span></label>' +
      '<div class="rc-constants"><div>时间常数 τ<strong class="rc-tau"></strong></div><div>截止频率<strong class="rc-fc"></strong></div></div>' +
    '</div></div>' +
    '<p class="rc-note">理想模型计算值，未接入实物。输入为 1 V 峰峰值，以 0 V 为中心。图中显示稳态的两个周期。</p>' +
    '<div class="rc-detail"><div><h3>从测点读懂波形</h3>' + schematic +
      '<p class="rc-caption">两路地夹都接电路地。通道 2 测电容电压，通道 1 减通道 2 得到电阻电压。要相减同一时刻的读数，不能直接相减峰峰值。</p></div>' +
      '<div><h3 class="rc-concept"></h3><p class="rc-explain"></p><p class="rc-math"></p>' +
      '<p class="rc-compare-text"></p></div></div>';

  // 坐标与参数分开更新。拖动游标时只更新三个标记、游标线及读数，保留轨迹。
  const path = (d, color, width, dash = '') =>
    '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + width +
    '" stroke-linejoin="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
  const text = (x,y,label,anchor='middle') => '<text x="' + x + '" y="' + y +
    '" fill="#b4c6cc" font-size="12" text-anchor="' + anchor + '">' + label + '</text>';
  const traces = [['vin','#e8edf2'],['vc','#55e2c4'],['vr','#ffc06e']];

  // 命令行回归直接复用页面模型，避免另写一份公式后测试成了自我对照。
  if (typeof module !== 'undefined' && module.exports) module.exports = {model};
  /** 容器可位于隐藏章节内。由 ResizeObserver 在真正可测量时建立绝对像素坐标系。 */
  return function mountRC(root) {
    root.classList.add('rc-bench');
    root.innerHTML = markup;
    const $ = selector => root.querySelector(selector);
    const all = selector => [...root.querySelectorAll(selector)];
    const screen = $('.rc-screen'), svg = $('.rc-screen svg');
    let p = { ...initial }, circuit, graph, activePointer;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let sweepFrame = 0, target = null, jumpWave;
    const u = () => p.cursor / 1000;
    const otherC = () => p.c === 10 ? 100 : 10;
    const readout = () => {
      const { vin, vc, vr, current } = circuit.sample(u());
      return { vin: volts(vin), vc: volts(vc), vr: volts(vr), current: fmt(current, 3) + ' µA' };
    };
    function updateCursor() {
      const now = duration(u() / p.f);
      const values = readout();
      $('.rc-time').textContent = 't = ' + now;
      for (const key in values) $('[data-rc-read="' + key + '"]').textContent = values[key];
      screen.setAttribute('aria-valuenow', String(p.cursor));
      screen.setAttribute('aria-valuetext', now + '，输入 ' + values.vin + '，电容 ' + values.vc +
        '，电阻 ' + values.vr + '，电流 ' + values.current);
      if (!graph) return;
      const point = circuit.sample(u());
      graph.marker.setAttribute('transform', 'translate(' + graph.x(u()) + ',0)');
      graph.points.forEach((node, i) => node.setAttribute('cy', graph.y(point[traces[i][0]])));
    }

    function plot() {
      const w = screen.clientWidth, h = screen.clientHeight;
      if (!w || !h) { graph = null; return; }
      const left = 41, top = 23, right = w - 12, bottom = h - 30;
      const square = p.wave === 'square', max = square ? 1 : .5;
      const x = t => left + t * (right - left) / 2;
      const y = v => top + (1 - v / max) * .5 * (bottom - top);
      const grid = [], zero = [], axis = [];
      for (let i=0; i<=8; i++) {
        const v = max * (1 - i / 4);
        (i === 4 ? zero : grid).push('M' + left + ' ' + y(v) + 'H' + right);
        if (i%2 === 0) axis.push(text(left - 6,y(v)+4,fmt(v),'end'));
      }
      for (let i=0; i<=16; i++) {
        grid.push('M' + x(i/8) + ' ' + top + 'V' + bottom);
        if (i%4 === 0 && (w >= 360 || i%8 === 0)) {
          axis.push(text(x(i/8), bottom+21,fmt(1000*i/(8*p.f), 3),i === 16 ? 'end' : 'middle'));
        }
      }
      axis.push(text(left-6, 13, 'V', 'end'),text(15,bottom+21,'ms','middle'));
      const stream = (model, key) => {
        const points = [];
        const add = (t, prior=false) => points.push(x(t).toFixed(2) + ',' + y(model.sample(t, prior)[key]).toFixed(2));
        if (square) {
          // 对每次跳变后的 0…10τ 加密采样，长平台只需保留末端。
          const window = Math.min(.5, 10 * model.tau * p.f);
          for (let i=0; i<4; i++) {
            const t0 = i/2;
            for (let j=0; j<120; j++) add(t0 + window * j/120);
            add(t0 + .5, true);
          }
          add(2);
        } else {
          for (let i=0; i<=512; i++) add(i/256);
        }
        return 'M' + points.join('L');
      };
      const comparison = p.compare ? path(stream(model({...p,c:otherC()}), 'vc'), '#9caeb9', 1.9, '2 4') : '';
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      svg.innerHTML = path(grid.join(''), '#30434c', 1) + path(zero.join(''), '#62757f', 1.2) +
        axis.join('') + comparison + traces.map(([name, color], i) =>
          path(stream(circuit, name), color, i ? 2.3 : 1.8, i ? '' : '7 5')).join('') +
        '<g class="rc-marker">' + path('M0 ' + (top-8) + 'V' + bottom, '#fff', 1.4) +
        '<path d="M-5 10H5L0 17Z" fill="white"/>' +
        traces.map(([,color])=>'<circle cx="0" r="4.2" stroke="#13242b" stroke-width="1.5" fill="' + color + '"/>').join('') + '</g>';
      graph = { x, y, left, right, marker: $('.rc-marker'), points: all('.rc-marker circle') };
      updateCursor();
    }

    function explain() {
      const square = p.wave === 'square';
      const {tau, peak, phase, gain} = circuit;
      const other = model({...p, c:otherC()});
      if (square) {
        $('.rc-prompt').textContent = p.c === 100 && p.compare ?
          '对照浅灰点线，看看电容从 10 nF 增大到 100 nF 后，同样的半个周期里电压能升到多高。' :
          '把游标从上升沿向右移。输入已经跳高，电容电压和充电电流各自怎么变？';
        $('.rc-concept').textContent = '电容为何跟不上输入？';
        $('.rc-explain').textContent = '上升沿刚过，输入从 −0.5 V 跳到 +0.5 V，电容电压还停在 ' +
          volts(-peak) + '。电阻两端的压差驱动电流流入电容。电容电压越接近输入，电流就越小。下降沿过后，电流反向。';
        $('.rc-math').textContent = 'τ = RC = ' + duration(tau) + '。每个高电平只维持 ' + duration(.5/p.f) +
          '，约为 ' + fmt(.5/(p.f*tau), 2) + ' 个 τ。到下降沿前，电容电压升至 ' + volts(peak) + '。';
      } else {
        $('.rc-prompt').textContent = '依次选 100 Hz、1 kHz 和 10 kHz。比较两条曲线的高度，再看哪一条先过零。';
        $('.rc-concept').textContent = '换个测点，就从低通变成高通';
        $('.rc-explain').textContent = '频率升高，电容的容抗减小，更多电压分到电阻上。电容两端保留低频，电阻两端保留高频。两者的电压始终相加等于输入，但波峰出现的时刻不同。';
        $('.rc-math').textContent = '在 ' + freq(p.f) + '，电容电压为输入幅度的 ' + percent(gain) +
          '，滞后 ' + angles(phase) + '。电阻电压为 ' + percent(Math.sin(phase)) + '，超前 ' +
          angles(turn/4 - phase) + '。在截止频率处，两路幅度比都约为 70.7%。';
      }
      $('.rc-compare-text').textContent = (p.compare ? '浅灰点线对应 ' : '作为对照，换成 ') +
        otherC() + ' nF，保持其他参数不变。时间常数为 ' + duration(other.tau) +
        '，截止频率为 ' + freq(other.fc) + '，电容电压峰峰值为 ' +
        volts(square ? 2*other.peak : other.gain) + '。当前为 ' + volts(square ? 2*peak : gain) + '。';
    }

    function render() {
      circuit = model(p);
      const square = p.wave === 'square';
      // 预设按钮表示用户选中的目标。经过 500 Hz 等中间点时，不误亮其他按键。
      const choice = target || p;
      const selected = !square && choice.r===15.8 && choice.c===10 ? 3 :
        square && choice.f===500 && choice.r===15.8 ? (choice.c===10 ? 1 : choice.c===100 ? 2 : 0) : 0;
      for (const [key, value] of Object.entries({ step:selected, wave:p.wave, freq:choice.f })) {
        all('[data-rc-' + key + ']').forEach(el => el.setAttribute('aria-pressed', String(
          el.getAttribute('data-rc-' + key) === String(value))));
      }
      const units = { f:freq(p.f), r:p.r + ' kΩ', c:p.c + ' nF' };
      all('[data-rc-range]').forEach(el => {
        const key = el.dataset.rcRange;
        el.value = p[key];
        el.style.setProperty('--pct', ((el.value - el.min) / (el.max - el.min) * 100) + '%');
        el.setAttribute('aria-valuetext', units[key]);
        $('[data-rc-value="' + key + '"]').textContent = units[key];
      });
      $('.rc-compare input').checked = p.compare;
      $('.rc-compare span').textContent = '叠加 ' + otherC() + ' nF 的电容电压';
      $('.rc-tau').textContent = duration(circuit.tau);
      $('.rc-fc').textContent = freq(circuit.fc);
      $('.rc-period').textContent = '周期 ' + duration(1 / p.f);
      $('.rc-source').setAttribute('d', square ? 'M35 102H43V88H55V102H61' : 'M35 95Q41 77 48 95T61 95');
      $('.rc-r-label').textContent = units.r;
      $('.rc-c-label').textContent = units.c;
      // 调参途中保留按钮节点，避免键盘焦点、指针按下和松开分属两个按钮。
      if (jumpWave !== p.wave) {
        jumpWave = p.wave;
        $('.rc-jumps').innerHTML = set('jump', square ?
          [[1000,'上升沿'],[1250,'高电平中点'],[1499,'下降沿前']] :
          [[1000,'输入过零'],[1250,'输入峰值']]);
      }
      // 只在落定时排版下方的长文，避免每帧刷新长段公式影响读者的滚动位置。
      if (!target) explain();
      plot();
      if (!graph) updateCursor();
    }
    // p 是画面当前真实参数，target 是按键选定的终点。保存、切页时先落到终点，
    // 直接拖动则接手当前值，旧帧不得覆盖读者刚设定的滑块。
    function halt(finish = false) {
      cancelAnimationFrame(sweepFrame);
      const end = target;
      target = null;
      delete screen.dataset.sweep;
      if (finish && end) { p = end; render(); }
    }
    /**
     * 用预设切换频率、电容或游标。沿用两周期横轴，按对数步进扫过真实元件值，
     * 各帧重新求解 RC 模型，方波边沿和游标读数保持一致。换波形则直接换轴。
     */
    function sweepTo(end) {
      halt();
      const start = p;
      const tuning = ['f','r','c'].some(k => start[k] !== end[k]);
      if (start.wave !== end.wave || reduced.matches || !graph || document.hidden ||
          (!tuning && start.cursor === end.cursor)) {
        p = end; render(); return;
      }
      target = end;
      const began = performance.now(), ms = tuning ? 390 : 260;
      if (tuning) screen.dataset.sweep = '调参演示';
      function advance(now) {
        const t = clamp((now - began) / ms, 0, 1);
        if (t === 1 || reduced.matches || document.hidden || !graph) { halt(true); return; }
        const a = t * t * (3 - 2 * t);
        const step = (key, unit) => Math.round(start[key] * (end[key] / start[key]) ** a / unit) * unit;
        p = {...end, f:step('f',10), r:+step('r',.1).toFixed(1), c:step('c',1),
          cursor:Math.round(start.cursor + a * (end.cursor - start.cursor))};
        if (tuning) render();
        else updateCursor();
        sweepFrame = requestAnimationFrame(advance);
      }
      sweepFrame = requestAnimationFrame(advance);
    }
    window.addEventListener('hashchange', () => halt(true));
    document.addEventListener('visibilitychange', () => { if (document.hidden) halt(true); });
    reduced.addEventListener('change', () => { if (reduced.matches) halt(true); });
    root.addEventListener('click', e => {
      const button = e.target.closest('button');
      if (!button || !root.contains(button)) return;
      const { rcStep, rcWave, rcFreq, rcJump } = button.dataset;
      const next = {...(target || p)};
      if (rcJump) next.cursor = Number(rcJump);
      else if (rcStep) {
        Object.assign(next, initial);
        if (rcStep === '2') { next.c = 100; next.compare = true; }
        if (rcStep === '3') { next.wave = 'sine'; next.f = 100; next.cursor = 1250; }
      } else if (rcWave) next.wave = rcWave;
      else if (rcFreq) next.f = Number(rcFreq);
      else return;
      sweepTo(next);
    });
    root.addEventListener('input', e => {
      halt();
      const key = e.target.dataset.rcRange;
      if (key) p[key] = Number(e.target.value);
      else if (e.target === $('.rc-compare input')) p.compare = e.target.checked;
      else return;
      render();
    });

    function drag(e) {
      if (!graph || e.pointerId !== activePointer) return;
      const px = e.clientX - screen.getBoundingClientRect().left;
      p.cursor = clamp(Math.round(2000 * (px-graph.left)/(graph.right-graph.left)), 0, 2000);
      updateCursor();
    }
    screen.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !e.isPrimary) return;
      halt(true);
      activePointer = e.pointerId;
      screen.setPointerCapture(activePointer);
      drag(e);
    });
    screen.addEventListener('pointermove', drag);
    screen.addEventListener('lostpointercapture', e => {
      if (activePointer === e.pointerId) activePointer = undefined;
    });
    screen.addEventListener('keydown', e => {
      const stride = e.shiftKey ? 25 : 1;
      const changes = { ArrowLeft:-stride, ArrowRight:stride, ArrowUp:stride, ArrowDown:-stride,
        Home:-2000, End:2000, PageUp:100, PageDown:-100 };
      if (!Object.prototype.hasOwnProperty.call(changes, e.key)) return;
      e.preventDefault();
      halt(true);
      p.cursor = clamp(p.cursor + changes[e.key], 0, 2000);
      updateCursor();
    });
    render();
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(plot).observe(screen);
    else window.addEventListener('resize', plot);

    return {
      /** 记录瞬时读数与参数副本，后续调节不影响已保存的记录。 */
      snapshot() {
        halt(true);
        const v = readout();
        return { params:{...p},
          setup:(p.wave==='square' ? '方波' : '正弦波') + ' ' + freq(p.f) + '，' + p.r + ' kΩ，' +
            p.c + ' nF，游标 ' + duration(u()/p.f),
          values:'输入 ' + v.vin + '，电容 ' + v.vc + '，电阻 ' + v.vr + '，电流 ' +
            v.current + '，τ = ' + duration(circuit.tau) + '，截止频率 ' + freq(circuit.fc) };
      },
      /** 只接收本章字段，按控件的范围与步长修正旧记录或缺失值。 */
      restore(params) {
        halt();
        const raw = params && typeof params === 'object' ? params : {};
        p = {...initial, wave:raw.wave === 'sine' ? 'sine' : 'square', compare:raw.compare === true};
        for (const [key, min, max, scale] of [['f',100,10000,.1],['r',1,47,10],['c',1,220,1],['cursor',0,2000,1]]) {
          if (Number.isFinite(raw[key])) p[key] = Math.round(clamp(raw[key],min,max) * scale) / scale;
        }
        render();
      }
    };
  };
})();
