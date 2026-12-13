/**
 * 硬件读图练习。组件只依赖浏览器 DOM，各章重新挂载时清空原有内容。
 * 三个公开入口分别渲染元件图鉴、元件方程、滤波板电容推演。都不写入全局学习记录。
 */
(() => {
  'use strict';
  const pi = Math.PI;
  const fmt = (v, n = 2) => String(+v.toFixed(n)).replace('-', '−');
  const $ = (parent, name) => parent.querySelector('.cb-' + name);
  const link = (target, title) => '<a class="cb-go" href="#' + target + '">' + title + ' <span aria-hidden="true">↗</span></a>';
  const svg = (body, label, view = '0 0 420 172') =>
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + view + '" role="img" aria-label="' + label + '">' + body + '</svg>';
  const draw = (d, cls = '') => '<path class="' + cls + '" d="' + d + '"/>';
  const text = (x, y, str, anchor = 'middle') =>
    '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor + '">' + str + '</text>';
  const button = (label, i, active) =>
    '<button type="button" value="' + i + '" aria-pressed="' + (i === active) + '">' + label + '</button>';

  // 保留按键节点，鼠标点击和键盘切换后焦点都留在原控件。
  function select(parent, labels, name, onSelect, initial = 0) {
    const keys = document.createElement('div');
    keys.setAttribute('role', 'group');
    keys.setAttribute('aria-label', name);
    keys.className = 'cb-keys';
    keys.innerHTML = labels.map((l, i) => button(l, i, initial)).join('');
    parent.replaceChildren(keys);
    function choose(index) {
      const b=keys.children[index];
      if(!b)return;
      for (const item of keys.children) item.setAttribute('aria-pressed', String(item === b));
      onSelect(index);
    }
    keys.addEventListener('click', e => {
      const b=e.target.closest('button');
      if(!b||b.getAttribute('aria-pressed')==='true')return;
      choose(+b.value);
    });
    choose(initial);
    return choose;
  }

  // 绘制横轴为时间的归一化曲线。幅度示意图使用固定量程，避免滑动时自动缩放掩盖差异。
  function trace(fn, cls, center, scale, count = 540, hold = false) {
    let d = '';
    for (let i = 0; i <= count; i++) {
      const t = i / count, x = (12 + t * 396).toFixed(2), y = (center - scale * fn(t)).toFixed(2);
      d += i && hold ? 'H' + x + 'V' + y : (i ? 'L' : 'M') + x + ' ' + y;
    }
    return draw(d, cls);
  }
  function scope(lines, plot, caption) {
    const grid = Array.from({ length: 13 }, (_, i) => 'M' + (12 + 33 * i) + ' 8v156').join('') +
      Array.from({ length: 7 }, (_, i) => 'M12 ' + (8 + 26 * i) + 'h396').join('');
    return '<figure class="cb-scope"><div class="cb-legend"><span>' + lines[0] + '</span><span>' + lines[1] +
      '</span></div>' + svg(draw(grid, 'cb-grid') + plot, caption) + '<figcaption>' + caption + '</figcaption></figure>';
  }
  function control(label, min, max, current) {
    return '<label class="cb-range"><span>' + label + '</span><output></output><input type="range" min="' + min +
      '" max="' + max + '" value="' + current + '" aria-label="' + label + '"></label>';
  }
  // 复用实验台滑轨的进度样式，同时为键盘和读屏用户提供带单位的数值。
  function reading(input, value) {
    input.parentElement.querySelector('output').textContent = value;
    input.setAttribute('aria-valuetext', value);
    input.style.setProperty('--pct', 100 * (input.value - input.min) / (input.max - input.min) + '%');
  }

  // 每个示例保留自己独立的电路假设，波形仅用于比较同一示例中的相对形状。
  const parts = [
    {
      name: '电阻', mark: 'R', title: '把电流读成电压',
      effect: '电压与电流成正比。电流流过电阻，在两端产生压降，电能转为热。',
      uses: '分压、限流、电流转电压、电压转电流',
      label: '下臂电阻', max: 9, init: 3, unit: k => k + ' kΩ',
      names: ['输入电压', '分压输出'], target: ['divider', '实验 · 分压与负载'],
      hint: k => '上臂固定 3 kΩ。输出取下臂，幅度为输入的 ' + fmt(k / (3 + k) * 100, 1) + '%，峰与谷出现的时刻相同。',
      response: (x, k) => Math.sin(x) * k / (3 + k)
    },
    {
      name: '电容', mark: 'C', title: '让电压变化慢一些',
      effect: '电场储能。电容两端的电压要改变，就要有电流给它充电或放电。',
      uses: '平滑电压、交流耦合、滤波、延时、去耦',
      label: '电容量', max: 10, init: 4, unit: k => 10 * k + ' nF',
      names: ['输入电压', '电容电压'], target: ['rc', '实验 · RC 低通与高通'],
      hint: k => '1 kHz 正弦波经 10 kΩ 给电容充放电。电容量越大，输出越弱，波峰也越靠后。当前滞后约 ' +
        fmt(Math.atan(.2 * pi * k) * 180 / pi, 1) + '°。',
      response: (x, k) => Math.sin(x - Math.atan(.2 * pi * k)) / Math.hypot(1, .2 * pi * k)
    },
    {
      name: '电感', mark: 'L', title: '让电流变化慢一些',
      effect: '磁场储能。电感中的电流变化越快，维持这种变化所需的电压就越高。',
      uses: '平滑电流、滤波、谐振',
      label: '电感量', max: 12, init: 5, unit: k => 5 * k + ' mH',
      names: ['仅有电阻时的电流', '串电感后的电流'], target: ['passive', '实验 · 无源滤波与谐振'],
      hint: k => '给 100 Ω 电阻串入电感，信号频率固定为 1 kHz。此时感抗约 ' + fmt(10 * pi * k, 1) +
        ' Ω，电流比原来更小，峰值也更晚出现。',
      response: (x, k) => Math.sin(x - Math.atan(.1 * pi * k)) / Math.hypot(1, .1 * pi * k)
    },
    {
      name: '二极管', mark: 'D', title: '只留下一个方向的电流',
      effect: '导通具有方向性，电流与电压的关系是非线性的。正向电流较大时，反向电流通常很小。',
      uses: '整流、限幅、检波',
      label: '输入峰值', max: 10, init: 8, unit: k => fmt(k / 5) + ' V',
      names: ['输入电压', '负载电压'], target: ['harmonics', '相关实验 · 波形与谐波'],
      hint: k => '半波整流中把正向压降近似取为 0.6 V，负载峰值约 ' + fmt(Math.max(0, k / 5 - .6)) +
        ' V。真实二极管会逐渐导通，压降也随电流和温度改变。',
      input: (x, k) => k / 10 * Math.sin(x), response: (x, k) => Math.max(0, k / 10 * Math.sin(x) - .3)
    },
    {
      name: '三极管', mark: 'BJT', title: '小电流控制大电流',
      effect: '双极型三极管在放大区可以用较小的基极电流控制集电极电流。接近截止或饱和时，线性近似失效。',
      uses: '放大、开关、非线性处理',
      label: '基极电流峰值', max: 10, init: 7, unit: k => k * 10 + ' μA',
      names: ['基极电流', '集电极电流'], target: ['opamp', '相关实验 · 放大与削顶'],
      hint: k => '两条线的满量程分别为 100 μA 和 10 mA。假设电流放大倍数为 100，负载最多允许 6 mA，输出峰值为 ' +
        Math.min(k, 6) + ' mA。试试找出波顶刚变平的位置。',
      input: (x, k) => k / 20 * (1 + Math.sin(x)), response: (x, k) => Math.min(.6, k / 20 * (1 + Math.sin(x)))
    },
    {
      name: '场效应管', mark: 'MOS', title: '改变开关接通的时间',
      effect: '绝缘栅场效应管（MOS 管）用栅极与源极之间的电压控制沟道导通。开关时，驱动器还要给栅极电容充放电。',
      uses: '开关、放大、调制',
      label: '栅极高电平占比', max: 9, init: 4, unit: k => k * 10 + '%',
      names: ['栅极电压', '漏极电压'], target: ['harmonics', '相关实验 · 方波与频谱'],
      hint: k => '把 N 沟道管当作理想低端开关，漏极经电阻上拉。栅极拉高时，漏极被拉低，漏极高电平占一个周期的 ' +
        (100 - k * 10) + '%。改变导通时间就能调节负载平均功率。',
      input: (x, k) => x % (2 * pi) < .2 * pi * k ? 1 : 0, response: (x, k) => x % (2 * pi) < .2 * pi * k ? 0 : 1
    },
    {
      name: '运算放大器', mark: 'OP', title: '让反馈决定电压增益',
      effect: '运放放大两个输入端之间的电压差。配合负反馈，能把闭环增益设在希望的数值上。',
      uses: '放大、缓冲、加减运算、积分、滤波',
      label: '闭环增益', max: 8, init: 3, unit: k => k + ' 倍',
      names: ['输入电压', '输出电压'], target: ['opamp', '实验 · 负反馈与削顶'],
      hint: k => '输入峰值 0.5 V，输出限于 ±2 V。' + (k > 4 ? '期望峰值超过输出能力，正弦波两端出现削顶。' :
        k === 1 ? '两条波形重合。跟随器的作用在于减轻前级负载。' : '输出峰值约为 ' + fmt(k / 2) + ' V，波形仍是正弦。'),
      input: x => Math.sin(x) / 4, response: (x, k) => Math.max(-1, Math.min(1, k * Math.sin(x) / 4))
    },
    {
      name: '比较器', mark: 'CMP', title: '把电压高低变成逻辑判断',
      effect: '比较两个输入电压。信号接同相端，参考电压接反相端，超过阈值时输出高电平。',
      uses: '阈值判断、波形整形',
      label: '比较阈值', max: 9, init: 5, unit: k => fmt(k / 5) + ' V',
      names: ['输入与虚线阈值', '逻辑输出'], target: ['sampling', '相关实验 · 模拟到数字'],
      hint: () => '正弦输入在 0 到 2 V 之间变化。把阈值上移，正弦波在阈值以上的时间就缩短，输出的高电平也变窄。',
      input: x => Math.sin(x), response: (x, k) => Math.sin(x) > k / 5 - 1 ? .74 : -.74
    },
    {
      name: '模数转换器', mark: 'ADC', title: '分时刻记录，再取最近一格',
      effect: '把连续的模拟电压转换成数字码。采样决定何时读一次，量化决定可以分辨多少级。',
      uses: '采样、量化、传感器读数',
      label: '量化位数', max: 8, init: 3, unit: k => k + ' 位',
      names: ['模拟输入', '采样码值'], target: ['sampling', '实验 · 采样与混叠'],
      hint: k => '每周期固定采样 24 次。' + k + ' 位有 ' + 2 ** k + ' 种码值，点的位置按满量程折算显示。提高位数能细分电压，采样时刻仍然相同。',
      // 消除正弦过零点的浮点残差，使恰好处于半个码之间的样本统一向上舍入。
      response: (x, k) => 2 * Math.round((+Math.sin(x).toFixed(12) + 1) / 2 * (2 ** k - 1)) / (2 ** k - 1) - 1
    },
    {
      name: '数模转换器', mark: 'DAC', title: '把一串数值变回电压',
      effect: '把数字码转换成相应的模拟量。若输出保持到下一次更新，连续看起来就是一段段台阶。',
      uses: '波形生成、信号重建',
      label: '每周期更新次数', min: 4, max: 32, init: 8, unit: k => k + ' 次',
      names: ['目标正弦', '保持输出'], target: ['sampling', '实验 · 采样与保持'],
      hint: () => '这里忽略幅度量化误差。每周期更新越多，台阶越短。实际电路可在输出后加重建低通，衰减更新产生的高频分量。',
      response: x => Math.sin(x)
    }
  ];

  /** 挂载十个元件示例，切换元件时换入对应的电路假设、单个控制量和图形。 */
  // 进入元件页时可从信号链带入电容。元件图中单独施加一条 2 kHz 正弦，
  // 因而归一化增益、滞后角与上一页的干扰分量完全相同。独立进课保留原始例题。
  function linkedCapacitor(part,cap){
    const ratio=n=>turnRatio*n;
    const turnRatio=2*pi*2000*15800*1e-9;
    return {...part,min:1,max:220,init:cap,unit:k=>k+' nF',
      target:['rc','带入 RC 实验'],
      names:['2 kHz 输入','电容电压'],
      hint:k=>'沿用测点 03 的 15.8 kΩ。单独观察 2 kHz 正弦波，振幅保留 '+
        fmt(100/Math.hypot(1,ratio(k)),1)+'%，输出滞后 '+fmt(Math.atan(ratio(k))*180/pi,1)+'°。',
      response:(x,k)=>Math.sin(x-Math.atan(ratio(k)))/Math.hypot(1,ratio(k))
    };
  }
  globalThis.mountComponents = root => {
    root.innerHTML = '<div class="cb-book">' +
      '<div class="cb-parts"></div><div class="cb-example"></div></div>';
    const area = $(root, 'example');
    const values=new Map();
    let linkedPart;
    const choose=select($(root, 'parts'), parts.map(p => '<b>' + p.mark + '</b>' + p.name), '选择元件', index => {
      const p = index===1&&linkedPart?linkedPart:parts[index];
      area.innerHTML = '<div><h3>' + p.title + '</h3><p>' + p.effect + '</p><p class="cb-uses"><strong>常用场景</strong>' +
        p.uses + '</p>' + link(...p.target) + '</div><div><div class="cb-chart"></div>' +
        control(p.label, p.min || 1, p.max, p.init) + '<p class="cb-hint"></p></div>';
      const range = area.querySelector('input');
      if(values.has(index))range.value=values.get(index);
      function update() {
        const k = +range.value;
        values.set(index,k);
        if(index===1&&linkedPart)area.querySelector('a').dataset.cap=k;
        reading(range, p.unit(k));
        const input = u => (p.input || Math.sin)(4 * pi * u, k), response = u => p.response(4 * pi * u, k);
        const positive = ['BJT', 'MOS'].includes(p.mark), center = positive ? 148 : 86, scale = positive ? 124 : 62;
        let lines = trace(input, 'cb-in', center, scale);
        if (p.mark === 'CMP') lines += draw('M12 ' + (86 - 62 * (k / 5 - 1)) + 'h396', 'cb-guide');
        if (p.mark === 'ADC') {
          for (let j = 0; j <= 48; j++) lines += '<circle class="cb-dot" cx="' + (12 + 396 * j / 48) +
            '" cy="' + (center - scale * response(j / 48)) + '" r="2.8"/>';
        } else lines += trace(response, 'cb-out', center, scale, p.mark === 'DAC' ? 2 * k : 540, p.mark === 'DAC');
        $(area, 'chart').innerHTML = scope(p.names, lines, '横轴为时间，显示两个周期 · 波形示意');
        $(area, 'hint').textContent = p.hint(k);
      }
      range.addEventListener('input', update);
      update();
      if(!document.documentElement.dataset.turn&&!matchMedia('(prefers-reduced-motion: reduce)').matches && area.animate){
        $(area,'chart').querySelector('svg').animate(
          [{clipPath:'inset(0 98% 0 0)'},{clipPath:'inset(0 0 0 0)'}],
          {duration:480,easing:'cubic-bezier(.2,.7,.24,1)'});
        area.querySelector('h3').animate([{opacity:.25,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:230});
      }
    });
    // 只有从第一章明确前进才改选元件，后退、书签、打开记录不会触发。
    return (stage,cap)=>{
      const target=[0,0,1,6,8,8][stage];
      if(target===1&&cap){
        linkedPart=linkedCapacitor(parts[1],cap);values.set(1,cap);
      }
      choose(target);
    };
  };

  /** 用两条独立纵轴对比激励与响应，固定横轴为 0 至 5 ms。 */
  globalThis.mountBasics = root => {
    root.innerHTML = '<div class="cb-book">' +
      '<div class="cb-modes"></div><div class="cb-basic"></div>' +
      '<div class="cb-table"><table><caption>把电容和电感放到一起看</caption><thead><tr><th>理想元件</th><th>电容 C</th><th>电感 L</th></tr></thead>' +
      '<tbody><tr><th>能量存在哪</th><td>电场，½Cu²</td><td>磁场，½Li²</td></tr>' +
      '<tr><th>什么不能突变</th><td>有限电流下的电压</td><td>有限电压下的电流</td></tr>' +
      '<tr><th>直流稳态</th><td>相当于开路</td><td>相当于短路</td></tr>' +
      '<tr><th>正弦频率升高</th><td>容抗变小<br>1/(2πfC)</td><td>感抗变大<br>2πfL</td></tr></tbody></table></div>' +
      '<p class="cb-hint">直流稳态指暂态过程已经结束。充满电的电容仍可有电压，稳定通流的电感也仍可有电流。实际元件还会有漏电、绕线电阻等影响。</p></div>';
    const basic = $(root, 'basic');
    select($(root, 'modes'), ['电阻 R', '电容 C', '电感 L'], '选择元件方程', type => {
      const cap = type === 1;
      const equation = ['u<sub>R</sub> = R i', 'i<sub>C</sub> = C · du<sub>C</sub>/dt', 'u<sub>L</sub> = L · di<sub>L</sub>/dt'][type];
      const copy = [
        '理想电阻不储能，满足欧姆定律。电压与电流同相、同步变化，比例与频率无关。这里取 1 kΩ，每流过 1 mA，电阻两端就增加 1 V 压降。',
        '导数 du/dt 就是电压变化的速度。用同一段时间比较，电压变化越多，充放电电流的绝对值就越大。电压不变时，理想电容的电流为零。',
        '导数 di/dt 就是电流变化的速度。让电流更快地变化，需要给电感更大的电压。电流不变时，理想电感两端的电压为零。'
      ][type];
      basic.innerHTML = '<div><div class="cb-equation">' + equation + '</div><p>' + copy + '</p>' +
        (type ? '<div class="cb-mode"></div><div class="cb-direction"></div>' :
          '<p class="cb-examples"><span>1 mA → 1 V</span><span>2 mA → 2 V</span><span>3 mA → 3 V</span></p>') +
        link(...(type ? ['storage', '实验 · 观察充放电'] : ['divider', '实验 · 核对支路电流'])) +
        '</div><div><div class="cb-chart"></div><div class="cb-params"></div><p class="cb-sum" role="status"></p></div>';
      const params = $(basic, 'params');
      function setMode(fixed) {
        let direction = 1;
        params.innerHTML = !type ? control('流过的电流', 1, 3, 2) :
          (fixed ? '' : control('变化用时', 1, 4, 2)) + control(cap ? '电容量' : '电感量', 1, 4, 2);
        const inputs = [...params.querySelectorAll('input')];
        function update() {
          const [value, size] = [+inputs[0].value, +inputs.at(-1).value];
          const unit = !type ? ' mA' : cap ? ' μF' : ' mH';
          inputs.forEach((input, i) => {
            const s = input.value + (inputs.length === 2 && !i ? ' ms' : unit);
            reading(input, s);
          });
          let lines, names, result;
          if (!type) {
            names = ['电流 · 毫安', '电压 · 伏'];
            const steps = t => t < .2 || t >= .8 ? 0 : value;
            lines = trace(steps, 'cb-in', 76, 20) + trace(steps, 'cb-out', 156, 20);
            result = '1 kΩ × ' + value + ' mA = ' + value + ' V。上下两条波形的跳变时刻相同。';
          } else {
            // 0.5 ms 开始爬升。电容用 V、μF、mA，电感用 A、mH、V，两者都以 ms 计时。
            const change = cap ? '电压' : '电流', drive = cap ? '电流' : '电压';
            const driveUnit = cap ? ' mA' : ' V', changeUnit = cap ? ' V' : ' A';
            const duration = fixed ? 1 : value;
            const height = fixed ? 1 / size : 1, level = size * height / duration;
            const ramp = t => height * ((direction > 0 ? 0 : 1) +
              direction * Math.min(1, Math.max(0, (t * 5 - .5) / duration)));
            const pulse = t => t >= .1 && t < (duration + .5) / 5 ? direction * level : 0;
            names = ['上方 · ' + change, '下方 · ' + drive];
            lines = trace(ramp, 'cb-in', 76, 60) + draw('M12 125h396', 'cb-guide') + trace(pulse, 'cb-out', 125, 9);
            const action = direction > 0 ? '升高' : '降低';
            result = !direction ? change + '保持在 1' + changeUnit + '，斜率为零，' + drive + '也为零。' +
              (cap ? '电容里仍然储有电场能量。' : '电感中仍然储有磁场能量。') :
              fixed ? '施加 ' + fmt(direction) + driveUnit + '，持续 1 ms，' + change + action + ' ' + fmt(height, 3) + changeUnit +
              '。' + (cap ? '同样的电流，电容越大，电压变化越慢。' : '同样的电压，电感越大，电流变化越慢。') :
              '在 ' + duration + ' ms 内' + action + ' 1' + changeUnit + '，斜率为 ' + fmt(direction / duration, 3) + changeUnit +
              '/ms，所需' + drive + '为 ' + fmt(direction * level, 3) + driveUnit + '。进入平段后，' + drive + '回到零。';
          }
          $(basic, 'chart').innerHTML = scope(names, lines, '横轴从 0 到 5 ms · ' + (type ? '虚线为下方曲线的零线' : '上下分别显示电流与电压'));
          $(basic, 'sum').textContent = result;
        }
        inputs.forEach(input => input.addEventListener('input', update));
        if (type) select($(basic, 'direction'), fixed ? ['上升', '下降'] : ['上升', '下降', '保持不变'], '变化方向', j => {
          direction = [1, -1, 0][j];
          inputs.forEach(input => { input.disabled = !direction; });
          update();
        });
        else update();
      }
      if (type) select($(basic, 'mode'), ['改变所用时间', cap ? '固定电流' : '固定电压'], '选择激励方式', setMode);
      else setMode(0);
    });
  };

  // 元件位号、网络和数值按教学板的原理草案编写。三个对照实验均从原始参数单独出发。
  const board = [
    {
      id: 'C4', value: '100 nF', role: '主控去耦', route: 'noise',
      path: ['3.3 V', '主控电源脚', '地'],
      reason: '主控引脚翻转时可能突然需要较大电流。C4 与电源并联，放在供电脚附近，缩短瞬态电流回路。',
      prompts: [
        '失去一处就近供电路径，边沿处的电源下陷和尖峰可能更大。板上还有其他去耦电容，不能据此断言主控一定复位。',
        '换成 1 μF。同样的短脉冲只靠理想电容供电，按 Δu = IΔt/C，电压变化降到十分之一。实际效果还取决于走线和电容的寄生电感。',
        '这里把频率理解为负载脉冲的重复频率。脉宽和峰值不变且脉冲互不重叠时，平均脉冲电流变成十倍。单个边沿的压降还取决于电流变化率。'
      ]
    },
    {
      id: 'C10', value: '100 nF', role: '旋钮采样', route: 'sampling',
      path: ['旋钮', '采样输入', '地'], resistor: 'R7 · 1 kΩ',
      reason: '旋钮信号经 R7 到模数转换器的输入端。C10 对地旁路快速变化，减少读数抖动。只算 R7 时，时间常数为 100 μs。',
      prompts: [
        '旋钮的直流电压仍能送到输入端，快速扰动更容易混进采样值。旋钮没有转动，读数也可能跳动。',
        '换成 1 μF。仅计 R7 时，时间常数增至 1 ms，截止频率从约 1.59 kHz 降至 159 Hz。10 kΩ 电位器本身还会增加等效源阻抗。',
        '以旋钮信号上的正弦干扰为例。只计 R7，干扰从 1 kHz 升到 10 kHz，通过的幅度比例约从 85% 降至 16%。提高干扰频率与提高采样率是两件事。'
      ]
    },
    {
      id: 'C101', value: '10 μF', role: '参考偏置', route: 'divider',
      path: ['分压点', '缓冲输入', '地'],
      reason: '两只 10 kΩ 电阻将模拟电源平分到约 1.65 V，C101 与 100 nF 的 C102 并联，先稳住分压点，再交给运放缓冲。',
      prompts: [
        '分压比例保持不变，仍有 C102 在工作。按等效电阻 5 kΩ 计算，时间常数从约 50.5 ms 降到 0.5 ms，参考电压更容易跟随电源扰动。',
        '换成 100 μF。计入 C102 后，时间常数约 500.5 ms。纹波更难通过，上电后等参考电压稳定也要更久。',
        '分压点低通的截止频率约 3.15 Hz。相同幅度的电源纹波从 10 Hz 升到 100 Hz，按低频分压值归一化后，幅度比约从 30% 降到 3.2%。'
      ]
    },
    {
      id: 'C105', value: '680 pF', role: '正弦重建', route: 'bode',
      resist: '10 kΩ', second: 'C106 · 330 pF',
      reason: '数模转换器输出带台阶的正弦波。C105 从第一个电阻节点接回运放输出，配合 C106 组成二阶低通，固有频率约 33.6 kHz。方波另走一条支路。',
      prompts: [
        '两只 10 kΩ 电阻串联给 330 pF 的 C106 充电。忽略源阻抗后退化为一阶低通，截止约 24.1 kHz，远端高频分量衰减更慢。',
        '换成 6.8 nF。固有频率约降到 10.6 kHz，品质因数 Q 从约 0.72 增至 2.27，响应可能出现明显凸峰。只改一只电容也会改变阻尼。',
        '保持更新方式和元件值不变，只比较正弦基波。由 1 kHz 提至 10 kHz 仍低于固有频率，幅度变化很小，滞后角从约 2.4° 增至 24.5°。'
      ]
    },
    {
      id: 'C107', value: '10 nF', role: '一阶低通', route: 'rc',
      path: ['输入', '输出', '参考电压'], resistor: 'R111 · 15.8 kΩ',
      reason: '选择低通的 1 kHz 档，输出取自 C107 上端。变化越快，容抗越小，信号在 15.8 kΩ 电阻上的压降越大，输出越小。',
      prompts: [
        '保持选中这一档。理想高阻输出下，电阻后面几乎没有电流，输出接近输入，原本的低通作用消失。实际还有寄生电容和探头负载。',
        '换成 100 nF，相当于切到 C108 那一档。时间常数从 158 μs 增至 1.58 ms，截止频率从约 1 007 Hz 降至 101 Hz。',
        '输入从 1 kHz 升到 10 kHz，电容的容抗变为原来的十分之一。输入保持 1 V 峰峰值，交流输出由约 0.710 V 降至 0.100 V 峰峰值。'
      ]
    },
    {
      id: 'C109', value: '10 nF', role: '一阶高通', route: 'impedance',
      path: ['输入', '输出', '参考电压'], series: 'R114 · 15.8 kΩ',
      reason: '选择高通的 1 kHz 档，这次 C109 串在信号路径上。R114 把输出偏置在参考电压附近，输入变化越快，交流分量越容易通过。',
      prompts: [
        '拆下后这一档的串联通路断开。理想情况下，输出由 R114 拉到参考电压附近，几乎没有输入交流信号。用导线短接电容会得到完全不同的结果。',
        '换成 100 nF，相当于切到 C110 那一档。截止频率降到约 101 Hz，原先被压低的部分低频信号可以通过，直流仍然被隔开。',
        '输入从 1 kHz 升到 10 kHz，输入保持 1 V 峰峰值。交流输出由约 0.705 V 增至 0.995 V 峰峰值。和 C107 比一比，同样的容抗变化为何方向相反？'
      ]
    },
    {
      id: 'C111 / C112', value: '各 10 nF', role: '二阶有源低通', route: 'bode',
      resist: '11.3 kΩ', second: 'C113 · 10 nF',
      reason: '两只 10 nF 电容并联成 20 nF，构成反馈支路。搭配对参考电压的 C113 和两只等值电阻，固有频率约 996 Hz，品质因数 Q 约 0.707。',
      prompts: [
        '只拆下 C111，保留 C112。反馈电容减半，固有频率升到约 1.41 kHz，Q 降到 0.5，仍是二阶电路。两只都拆下才会退化成一阶。',
        '只把 C111 换成 100 nF，C112 仍为 10 nF。总反馈电容为 110 nF，固有频率约 425 Hz，Q 升至约 1.66，阶跃可能出现明显过冲。',
        '两只都保留原值。正弦输入从 1 kHz 升至 10 kHz，理想模型中的幅度比从约 70.4% 降到约 1%。一阶低通在 10 kHz 仍有约 10%。'
      ]
    }
  ];

  // 将串联、并联、反馈画成三种拓扑。每个节点均按实际信号连接，省略供电脚和跳帽。
  function sketch(p) {
    const dot = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="3.4"/>';
    let body = '';
    if (p.resist) {
      body = draw('M14 106H48v-8h48v16H48v-8m48 0h68v-8h48v16h-48v-8m48 0h86' +
        'M298 86v80l60 -40zM307 146H316M307 106h9m-4.5 -4.5v9M358 126h46M378 126v60H282v-40h16' +
        'M128 106V46h107m12 0H378v80M247 106v31m-14 0h28m-28 10h28m-14 0v30') +
        draw('M235 31v30m12 -30v30', 'cb-hi') + dot(128,106) + dot(247,106) + dot(378,126) +
        text(73,83,p.resist) + text(188,83,p.resist) + text(240,22,p.id) + text(240,202,'参考电压') +
        text(218,151,p.second,'end') + text(14,135,'输入','start') + text(419,106,'输出','end');
    } else {
      const branch = p.series ? 'M251 91v15h-9v39h18v-39h-9m0 39v18' : 'M251 78v40m-16 0h32m-32 10h32m-16 0v35';
      body = draw('M16 78h96M192 78h212') + dot(251,78) + text(16,56,p.path[0],'start') + text(404,56,p.path[1],'end') +
        text(251,188,p.path[2]) + draw(branch, p.series ? '' : 'cb-hi') +
        text(278,132,p.series || p.id,'start');
      if (p.resistor) body += draw('M112 78h11v-9h58v18h-58v-9m58 0h11') + text(152,51,p.resistor);
      else if (p.series) body += draw('M112 78h34m12 0h34M146 63v30m12 -30v30', 'cb-hi') +
        draw('M251 78v13') + text(152,51,p.id);
      else body += draw('M112 78h80');
    }
    return '<figure class="cb-sketch">' + svg(body, p.id + ' · ' + p.role + '局部原理图', '0 0 420 218') +
      '<figcaption>局部连接示意 · 橙色标出所选电容</figcaption></figure>';
  }

  /** 挂载七处元件和三种假设。改变位号或条件均先收起结论，便于独立练习。 */
  globalThis.mountBoard = root => {
    root.innerHTML = '<div class="cb-book">' +
      '<div class="cb-spots"></div><div class="cb-board"></div>' +
      '<p class="cb-hint">按 3.3 V 滤波学习板原理草案计算，参考电压约 1.65 V。数值采用理想近似，尚未实测。示波器地夹接板上地（GND），不要接参考电压。</p></div>';
    const area = $(root, 'board');
    select($(root, 'spots'), board.map(p => '<b>' + p.id + '</b>' + p.role), '按位号查看电容', index => {
      const p = board[index];
      area.innerHTML = '<div class="cb-slice">' + sketch(p) + '<div><h3>' + p.id + '　' + p.value + '</h3>' +
        '<p>' + p.reason + '</p>' + link(p.route, '查看相关实验') + '</div></div>' +
        '<div class="cb-predict"><h4>只改一个条件，先预测变化</h4><div class="cb-conditions"></div>' +
        '<details><summary>核对预测</summary><p></p></details></div>';
      const details = area.querySelector('details');
      select($(area, 'conditions'), [index === 6 ? '拆下 C111' : '拆下电容', index === 6 ? 'C111 增至十倍' : '电容增至十倍',
        index === 0 ? '脉冲频率升至十倍' : '输入频率升至十倍'],
        '预测条件', j => {
          details.open = false;
          details.querySelector('p').textContent = p.prompts[j];
        });
    }, 4);
  };
})();
