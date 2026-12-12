/**
 * 各章的接线图随参数切换。坐标以 360 × 180 为基准，标签留在导线外，
 * 避免在窄屏上依赖悬停提示。图中橙色标输入，青色标观测量。
 */
globalThis.circuitDiagram = (() => {
  'use strict';
  const ink = '#253f38', input = '#a95711', out = '#087365', quiet = '#586962';
  const wire = (d, color = ink, width = 1.8) =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" />`;
  const dot = (x, y, color = ink, radius = 3, open = false) =>
    `<circle cx="${x}" cy="${y}" r="${radius}" stroke="${color}" stroke-width="1.8" fill="${open ? 'white' : color}" />`;
  const port = (x, y, color) => dot(x, y, color, 4, true);
  const label = (x, y, text, color = ink, size = 14, align = 'middle') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${align}">${text}</text>`;
  const earth = (x, y) => wire(`M${x} ${y}v7m-11 0h22m-18 5h14m-10 5h6`) +
    label(x, y + 33, 'GND', quiet, 12);
  const arrow = (x, y, down = false, color = ink) =>
    `<path fill="${color}" transform="translate(${x} ${y}) rotate(${down ? 90 : 0})" d="M5 0L-5 -4V4Z" />`;

  // 先画横向元件，再连线到两端接点。只旋转元件，不旋转标签。
  const shapes = {
    R: 'M-16 -5.5h32v11h-32z',
    C: 'M-16 0h13m0 -12v24M3 -12v24M3 0h13',
    L: 'M-16 0' + 'a4 5 0 0 1 8 0'.repeat(4)
  };
  function part(kind, x1, y1, x2, y2) {
    const half = Math.hypot(x2 - x1, y2 - y1) / 2;
    const angle = x1 === x2 ? 90 : 0;
    return `<g transform="translate(${(x1+x2)/2} ${(y1+y2)/2}) rotate(${angle})">` +
      wire(`M-${half} 0H-16M16 0H${half}` + shapes[kind]) + '</g>';
  }
  const across = (kind, left, right, y) => part(kind, left, y, right, y);
  const vertical = (kind, x, top, bottom) => part(kind, x, top, x, bottom);
  const amplifier = (x, y) =>
    wire(`M${x} ${y-38}l64 38l-64 38z`) +
    wire(`M${x+7} ${y-19}h10m-5 -5v10M${x+7} ${y+19}h10`);
  function source(x, kind, title) {
    const icon = {
      dc: 'M-5 -7h10m-5 -5v10M-5 8h10',
      step: 'M-12 7H0V-7H12',
      sine: 'M-12 0C-8 -18 -4 -18 0 0S8 18 12 0'
    };
    return wire(`M${x} 42V69M${x} 109V136`) + dot(x, 89, input, 20, true) +
      `<g transform="translate(${x} 89)">${wire(icon[kind], input, 2)}</g>` +
      label(x, 23, title, input);
  }

  function divider(p) {
    const on = Boolean(p.load);
    return source(42, 'dc', '3.3 V') +
      across('R', 42, 175, 42) + label(108, 25, 'R₁') + arrow(146, 42) +
      vertical('R', 175, 42, 136) + label(200, 94, 'R₂') + arrow(175, 60, true) +
      wire('M175 42H226M269 42H293M42 136H293') +
      wire(on ? 'M226 42H269' : 'M226 42L263 26') +
      port(226, 42, ink) + port(269, 42, ink) + label(246, 65, on ? '接通' : '断开', quiet, 13) +
      vertical('R', 293, 42, 136) + label(312, 94, '负载', ink, 14, 'start') +
      (on ? arrow(293, 60, true) : '') + dot(175, 42, out) + label(175, 23, '输出', out) +
      dot(175, 136) + earth(42, 136);
  }

  // 串联分压电路统一让被测元件接地，切换测点时会交换两只元件的位置。
  function ladder(series, lower, step = false, loss = false) {
    const current = step && lower === 'L';
    let drawing = source(52, step ? 'step' : 'sine', step ? '阶跃输入' : '正弦输入') +
      wire('M52 136H228') + earth(52, 136);
    const width = 176 / series.length;
    series.forEach((kind, i) => {
      const x = 52 + i * width;
      drawing += across(kind, x, x + width, 42) +
        label(x + width/2, 24, loss && kind === 'R' ? 'r' : kind);
    });
    drawing += vertical(lower, 228, 42, 136) + label(203, 94, lower);
    if (current) {
      return drawing + wire('M258 60V115', out) + arrow(258, 115, true, out) +
        label(300, 94, '电感电流', out);
    }
    return drawing + dot(228, 42) + wire('M228 42H300') + port(300, 42, out) +
      label(300, 23, step ? '电容电压' : '输出', out) +
      (loss ? label(140, 74, 'r = 10 Ω', quiet, 13) : '');
  }

  // 选取首两项和末项，省略号代表中间的奇次分量。各正弦波共用幅度标尺。
  function harmonics(p) {
    const count = p.count || 1;
    const selected=Array.from({length:count},(_,i)=>2*i+1).filter((_,i)=>!(p.mute&(1<<i)));
    const len=selected.length;
    const rows=len<2?[[selected[0]||0,86]]:len===2?[[selected[0],52],[selected[1],120]]:
      [[selected[0],35],[selected[1],83],[selected[len-1],137]];
    let drawing = '';
    for (const [n, y] of rows) {
      const trace = Array.from({length: 241}, (_, i) => {
        const v = !n?0:17 * Math.sin(2 * Math.PI * n * i / 240) / n;
        return (i ? 'L' : 'M') + (40+i/4) + ' ' + (y-v).toFixed(2);
      }).join('');
      drawing += label(33, y + 5, n===0?'0 V':(n === 1 ? '' : n) + 'f', input, 14, 'end') +
        wire(trace, input, 1.7) + wire(`M100 ${y}L141 86`);
    }
    if (len > 3) drawing += label(64, 116, '⋮', quiet, 18);
    drawing += dot(141, 86, ink, 20, true) + label(141, 93, 'Σ', ink, 21) +
      label(154, 136, len + ' 项叠加', quiet, 13);
    if (p.filter) {
      drawing += across('R', 161, 261, 86) + label(211, 68, 'R') +
        vertical('C', 261, 86, 136) + label(289, 116, 'C') + dot(261, 86) + earth(261, 136);
    } else {
      drawing += wire('M161 86H261') + label(241, 68, '直通', quiet);
    }
    return drawing + wire('M261 86H326') + port(326, 86, out) + label(326, 68, '输出', out);
  }

  function opamp(p) {
    // 输入偏置和负反馈分压共用 1.65 V 基准。输出内阻在反馈环之外，
    // 所以负载获得的电压已包含内阻分压，基准也会随分压发生偏移。
    const follower = p.buffer || p.gain === 1;
    return across('R', 15, 75, 48) + port(15, 48, input) + label(45, 30, '源内阻') +
      wire('M75 48H164') + dot(75, 48, input) + label(109, 30, '输入', input) +
      vertical('R', 75, 48, 127) + label(40, 92, '1 MΩ') +
      wire('M75 127V147') + port(75, 147, ink) + label(75, 170, '基准 1.65 V', quiet, 13) +
      amplifier(164, 67) + label(201, 18, '限幅 0 ~ 3.3 V', quiet, 13) +
      wire('M164 86H148V127M228 67H240V127') + dot(240, 67) +
      (follower ? wire('M148 127H240') + label(194, 151, '直接反馈', quiet, 13) :
        across('R', 75, 148, 127) + label(111, 113, '下臂', ink, 13) + dot(75, 127) + dot(148, 127) +
        across('R', 148, 240, 127) + label(194, 151, '反馈电阻', ink, 13)) +
      across('R', 240, 314, 67) + label(277, 49, '10 Ω') +
      dot(314, 67, out) + label(320, 30, '输出', out) +
      vertical('R', 314, 67, 136) + label(284, 106, '负载') + earth(314, 136);
  }

  function bode() {
    // 等阻值、单位增益的二阶低通。C₁ 接到输出，不能误接在对地的 C₂ 上。
    return across('R', 20, 100, 76) + port(20, 76, input) + label(23, 54, '输入', input) +
      label(60, 58, 'R₁') + across('R', 100, 176, 76) + label(138, 58, 'R₂') +
      vertical('C', 176, 76, 136) + label(150, 111, 'C₂') + earth(176, 136) +
      dot(100, 76) + dot(176, 76) + wire('M176 76H222') +
      amplifier(222, 95) + wire('M222 114H209V149H305V95M286 95H339') +
      wire('M100 76V31M305 31V95') + across('C', 100, 305, 31) + label(177, 22, 'C₁') +
      dot(305, 95) + port(339, 95, out) + label(338, 74, '输出', out) +
      label(71, 135, 'R₁ = R₂ = 10 kΩ', quiet, 13);
  }

  function sampling(p) {
    // 三幅小图共享八个采样间隔。先舍去浮点计算的尾差，再舍入到最近的端点码。
    const f = Number(p.f) || 7000, fs = Number(p.fs) || 8000, bits = Number(p.bits) || 8;
    const last = 2**bits - 1;
    const voltage = i => 1.65 + 1.5 * Math.sin(2 * Math.PI * f / fs * i);
    const height = v => +(121 - 72 * v/3.3).toFixed(2);
    let drawing = '';
    ['正弦输入', '模数转换', '数模保持'].forEach((title, i) => {
      const x = 58 + 122*i;
      drawing += label(x, 27, title, [input, ink, out][i]) +
        wire(`M${x-48} 49V121H${x+48}`, '#adbac2', 1.2);
      if (i !== 2) drawing += wire(`M${x+48} 22h23`) + arrow(x+71, 22);
    });
    let curve = 'M10 85', stairs = '';
    for (let i = 1; i <= 384; i++) curve += `L${10+i/4} ${height(voltage(i/48))}`;
    for (let i = 0; i <= 8; i++) {
      const code = Math.round(Number(voltage(i).toFixed(10)) * last / 3.3);
      const y = height(3.3 * code / last);
      drawing += wire(`M${132+i*12} 121V${y}`, quiet, 1.3) + dot(132+i*12, y, ink, 1.8);
      stairs += i ? `h12V${y}` : `M254 ${y}`;
    }
    return drawing + wire(curve, input, 1.6) + wire(stairs, out, 2) +
      label(58, 148, f/1000 + ' kHz', input) + label(180, 148, bits + ' 位') +
      label(302, 148, fs/1000 + ' kS/s', out);
  }

  function noise(p) {
    // 压降模型使用整条回路的阻抗。用对称的两半区分源地和芯片的本地地。
    let drawing = source(34, 'dc', '电源') + earth(34, 136);
    for (const y of [42, 136]) {
      const base = y === 42 ? 23 : 161;
      drawing += across('R', 34, 116, y) + label(75, base, 'R/2') +
        across('L', 116, 198, y) + label(157, base, 'L/2') + wire(`M198 ${y}H291`) +
        dot(291, y, out);
    }
    if (p.cap > 0) drawing += vertical('C', 224, 42, 136) + label(199, 94, 'C') +
      dot(224, 42) + dot(224, 136);
    return drawing + wire('M291 42V69M291 109V136') + dot(291, 89, ink, 20, true) +
      wire('M291 77V97') + arrow(291, 97, true) + label(332, 85, '脉冲') +
      label(332, 102, '负载') + label(291, 23, '芯片供电', out) + label(291, 161, '本地地', out);
  }

  const circuits = {
    divider: ['电阻分压与并联负载', divider],
    storage: ['阶跃输入与储能元件', p => ladder(['R'], p.mode ? 'L' : 'C', true)],
    harmonics: ['奇次谐波叠加与可选低通', harmonics],
    impedance: ['交流分压，输出取自接地元件', p => {
      const z = p.mode ? 'L' : 'C';
      return p.probe ? ladder([z], 'R') : ladder(['R'], z);
    }],
    passive: ['无源低通电路', p => p.mode === 1 ? ladder(['L'], 'R') :
      ladder(p.mode >= 2 ? ['R', 'L'] : ['R'], 'C', false, p.mode === 2)],
    opamp: ['运放、反馈和闭环输出内阻的等效模型', opamp],
    bode: ['单位增益二阶低通，电阻相等，电容 C₁ 从输出反馈', bode],
    sampling: ['同一时间窗内的正弦输入、量化采样和保持输出', sampling],
    noise: ['供电和回流各占一半回路阻抗，旁路电容可选', noise]
  };
  /**
   * 根据实验 id 和当前模型参数 p 产生一幅独立 SVG。章节或控件切换后调用，
   * 未匹配的实验返回空字符串。所有标签均由静态文本和数值构成。
   */
  return function circuitDiagram(id, p = {}) {
    if (!Object.prototype.hasOwnProperty.call(circuits, id)) return '';
    const [title, draw] = circuits[id];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 180" width="100%" role="img" aria-label="${title}" style="display:block;height:auto" stroke-linejoin="round" stroke-linecap="round" font-family="Arial, Microsoft YaHei, PingFang SC, sans-serif"><title>${title}</title>${draw(p)}</svg>`;
  };
})();
