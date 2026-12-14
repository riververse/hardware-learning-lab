/* 每节用两个可比工况拆开原模型。各行依次为问题、教学条件、工况一和二、
 * 验证提示。工况内包含按钮、数值、计算、解释。保持与上方自由实验参数隔离，
 * 读者可以同时对照自己的读数和这组固定条件。 */
(()=>{
  'use strict';
  const steps={
    chain:['换大电容，哪部分一起变小？','单看 15.8 kΩ 和 33 nF 组成的低通。把输入的不同频率分别看作 100%，比较能从电容这一端出来的比例。',
      ['100 Hz 信号','95.0%','1 ÷ √(1 + (100 ÷ 305)²) ≈ 0.950','这组元件的截止频率约 305 Hz。100 Hz 的变化较慢，电容电压大致能跟上。'],
      ['2 kHz 干扰','15.1%','1 ÷ √(1 + (2000 ÷ 305)²) ≈ 0.151','快速起伏衰减得更多。若这一级的输入干扰峰值为 20 mV，出来只剩约 3 mV。'],
      '在上方选滤波前后的测点，再把电容换到 100 nF。截止频率降到约 101 Hz，2 kHz 干扰只剩约 5%，100 Hz 主波也只剩约 71%。'],
    components:['输入阻抗到底改变了什么？','把前级看作 1 V 信号源串联 10 kΩ。下一只元件也会取电流，用输入端的等效电阻表示这个负担。',
      ['接 10 kΩ','0.50 V','1 V × 10 ÷ (10 + 10) = 0.50 V','信号源一半电压落在自身串联电阻上，接收端只能看到另一半。'],
      ['接 1 MΩ','0.99 V','1 MΩ = 1000 kΩ，1 × 1000 ÷ 1010 ≈ 0.99 V','接收端取走的电流小得多。电压跟随器利用这个特点隔开信号源和负载。'],
      '回看运放和电阻的接法。先画出信号电流从哪里来、经哪里返回，再判断接上后一级会不会拉低电压。'],
    basics:['电压都升高 1 V，电容电流一样吗？','假设一个 100 nF 的理想电容，两端电压从 0 匀速升至 1 V。需要补入的电荷相同，电流取决于用时。',
      ['1 ms 升完','0.1 mA','100 nF × 1 V ÷ 1 ms = 100 μA','累计电荷是 100 nC。电流就是每秒通过多少电荷。'],
      ['0.1 ms 升完','1 mA','100 nF × 1 V ÷ 0.1 ms = 1 mA','同样多的电荷在十分之一时间内流过，电流升为十倍。'],
      '把斜坡反过来，按相同参考方向计算，符号会改变。电压停在 1 V 不再变化时，理想电容电流降至 0。'],
    rc:['低通和高通的读数为什么加起来超过 1 V？','串联电阻与电容，输入正弦峰值 1 V，频率恰在截止点。两个端口分别以电容和电阻两端为输出。',
      ['比各自峰值','0.707 V','每一路峰值 = 1 ÷ √2 ≈ 0.707 V','两路峰值发生的时间不同。电容电压滞后输入 45°，电阻电压领先 45°。'],
      ['比同一时刻','1.00 V','输入在正峰值时，两路各为 0.707 × cos 45° ≈ 0.50 V','沿同一回路方向把这一时刻的电压相加，才是当前输入值。'],
      '拖动游标到输入正峰附近，先读同一时刻的两项之和。再分别找最大值，比较两个峰顶在时间轴上的位置。'],
    board:['去耦电容为什么要靠近芯片？','假设芯片在 100 ns 内需要额外 20 mA。这段时间先由附近的电容供应，忽略走线与电容本身的寄生参数。',
      ['100 nF','下降 20 mV','20 mA × 100 ns ÷ 100 nF = 0.020 V','去耦电容为很短的电流需求预存电荷，以减小本地供电的变化。'],
      ['1 μF','下降 2 mV','20 mA × 100 ns ÷ 1 μF = 0.002 V','只看储存的电荷，更大容量使下降变小。但快速电流经过长走线也会产生额外压降。'],
      '在原理图上找出供电脚、旁边的电容和回流引脚，再到布局图看回路长度。两个图解决的问题不同。'],
    path:['先学哪一步，才能解释自己的波形？','观察到 3.3 V 输入经过电阻网络后只有 1.1 V。先分清它是一直偏低，还是只在快速变化时偏低。',
      ['静止时就偏低','先查分压','3.3 × 5 ÷ (10 + 5) = 1.1 V','例如下臂 10 kΩ 并上 10 kΩ 负载后只剩 5 kΩ。先做第一项负载实验，找出电流分支。'],
      ['仅快变时偏低','先查频率响应','1.1 ÷ 3.3 ≈ 0.333','若直流增益为 1，正弦输出幅度只有三分之一，可能受到带宽限制。先做阻抗实验，再看幅频曲线。'],
      '用同样幅度的低频和高频正弦做对照。只有一个幅度读数时，分压和滤波都可能解释它。'],
    problem:['什么时候可以说电容已经充好了？','设电阻 10 kΩ、电容 100 nF，时间常数为 1 ms。由 0 V 向 3.3 V 充电，只看离最终值还剩的差。',
      ['过 1 ms','还差 1.21 V','3.3 × exp(−1) ≈ 1.21 V','exp 表示指数函数。每过一个时间常数，剩余差值约乘 0.368。'],
      ['过 5 ms','还差 22 mV','3.3 × exp(−5) ≈ 0.022 V','已经达到最终值约 99.33%，可若要求误差小于 10 mV，仍须等待。'],
      '再多等 1 ms，剩余差值约为 8.2 mV。先定能接受的误差，再去算等待时间。'],
    divider:['为什么一接测量仪就读低了？','3.3 V 输入，上下两臂各 10 kΩ。把测量仪的输入电阻接在中点和地之间，相当于在下臂又接一条电流通路。',
      ['断开负载','1.65 V','3.3 × 10 ÷ (10 + 10) = 1.65 V','上下电阻相等，电流通过两只电阻时产生相同的电压降。'],
      ['10 kΩ 负载','1.10 V','下臂变成 5 kΩ，3.3 × 5 ÷ (10 + 5) = 1.10 V','两只 10 kΩ 并联，相同电压下总电流翻倍，等效电阻减半。'],
      '在上面的电流柱图里比较两条支路。各流出 110 μA 时，上臂必须流入 220 μA。'],
    storage:['充电和放电过一倍时间常数，各剩多少？','10 kΩ 配 100 nF 得 1 ms。两次实验都从切换后的第 1 ms 读数。',
      ['从 0 V 充电','2.09 V','3.3 × (1 − 0.368) ≈ 2.09 V','起初与目标差 3.3 V，过 1 ms 只剩约 36.8% 的差距。'],
      ['从 3.3 V 放电','1.21 V','3.3 × 0.368 ≈ 1.21 V','目标改为 0 V，剩余差距就是当前电容电压。'],
      '把电阻翻倍，曲线的时间刻度也要看。达到相同比例所需的时间会从 1 ms 变为 2 ms。'],
    harmonics:['第三次谐波为什么特别容易被削弱？','基波 1 kHz，三次谐波 3 kHz。理想对称方波里，三次谐波本来只有基波峰值的三分之一。',
      ['不接滤波器','33.3%','三次峰值 ÷ 基波峰值 = 1/3','去掉三次分量时，过渡边沿变缓，波顶的平坦程度也会变化。'],
      ['2 kHz 一阶低通','20.7%','(1/3) × 0.555 ÷ 0.894 ≈ 0.207','三次保留约 55.5%，基波保留约 89.4%。两项都变小，比例要用各自滤波后的峰值。'],
      '只保留 1 和 3 kHz，对照频谱柱高，再看波形。低通还会改变相位，因此峰高比不能完全确定波形。'],
    impedance:['电容对变化快慢有多敏感？','对于 160 nF 的理想电容，用容抗大小表示正弦电压峰值与电流峰值之比。将它和 1000 Ω 的串联电阻比较。',
      ['1 kHz','995 Ω','1 ÷ (2π × 1000 × 160 × 10⁻⁹) ≈ 995 Ω','两项大小接近，电容和电阻上的峰值接近。'],
      ['10 kHz','99.5 Ω','频率乘 10，容抗除以 10','同样的串联电流下，电容端电压峰值约为电阻端的十分之一。'],
      '改变取样位置，比较两端曲线。电阻和电容的电压相位不同，不能按普通电阻把这两个数直接相加。'],
    passive:['无源电路里 1 V 怎么会变成 2 V？','用串联电阻、电感和电容举例。在谐振点，电感与电容的电压等大反向，假设二者的电抗大小都是 100 Ω，输入峰值 1 V。',
      ['串联 50 Ω','电容峰值 2 V','1 V ÷ 50 Ω × 100 Ω = 2 V','谐振时总电流峰值为 20 mA。电容上的 2 V 与电感上的 2 V 在回路中互相抵消。'],
      ['串联 100 Ω','电容峰值 1 V','1 V ÷ 100 Ω × 100 Ω = 1 V','电阻增大，总电流变小，谐振放大效应也减弱。'],
      '比较负载和损耗变化前后的峰高。元件上有较大电压，不代表整个网络能额外提供功率。'],
    opamp:['峰值和峰峰值差在哪里？','假设正弦输入峰峰值为 1 V，输出中心固定 1.65 V，理想允许范围为 0 到 3.3 V。暂忽略源和负载损失。',
      ['放大 2 倍','0.65 到 2.65 V','峰值 = 1 ÷ 2 × 2 = 1 V','峰峰值是最大与最小之差。把峰值分别加到和减出中心电压，得到两个端点。'],
      ['放大 4 倍','发生削顶','理想端点 = 1.65 ± 2 V，即 −0.35 到 3.65 V','两端都越界，实际波形被截平。真实器件的输出摆幅还受负载等条件影响。'],
      '先调低输入幅度，再看削顶是否消失。若消失，多半是幅度余量不足，继续查真实允许摆幅。'],
    bode:['固有频率等于截止频率吗？','在这里的二阶低通模型里，当输入频率等于固有频率，幅值比恰好等于品质因数 Q。截止通常按低频幅度下降到 0.707 倍判断。',
      ['Q = 0.707','约 −3.01 dB','20 × log₁₀(0.707) ≈ −3.01','分贝是比值的对数表示。这里固有频率几乎就是通常说的截止点。'],
      ['Q = 1','0 dB','20 × log₁₀(1) = 0','此时幅值仍与低频相同，继续向高频找 −3 dB 交点。'],
      '将观察频率和固有频率都放在 1 kHz，只改 Q。读数与变化后的截止标记应分开看。'],
    sampling:['能从这些采样点认出 7 kHz 吗？','假设每秒采 8000 个点。每相邻两点，7 kHz 正弦向前转 7/8 圈。',
      ['看相邻点','像倒退 1/8 圈','7/8 − 1 = −1/8','只看圆上的落点，向前 7/8 圈与向后 1/8 圈相同。折叠后的频率大小是 1 kHz。'],
      ['采样率翻倍','仍可见 7 kHz','7000 ÷ 16000 = 0.4375 圈','每步不足半圈。在输入已限制在半采样率以下时，可以区分这条 7 kHz 分量。'],
      '先固定输入再改变采样率，看峰往哪里移动。提高量化位数只能让幅度刻度更细，不能把已混在一起的频率分开。'],
    noise:['电流一样大，为什么边沿更快反而更吵？','只看回流路径中 16 nH 的电感。电流从 0 匀速上升到 80 mA，电感压降由电流变化速度决定。',
      ['上升 10 ns','128 mV','16 nH × 80 mA ÷ 10 ns = 128 mV','电感反对电流突然改变。这里算的是边沿期间的电感项。'],
      ['上升 40 ns','32 mV','16 nH × 80 mA ÷ 40 ns = 32 mV','电流变化速度降到四分之一，电感项也降到四分之一。'],
      '切到短回路，再观察尖峰。实际模型还叠加了电阻压降，比较时请分开看平台和边沿。']
  };

  /** 通过章节标题栏识别实际显示页。翻页有交接动画，hashchange 时旧页可能仍在。 */
  const tag=document.getElementById('chapterTag');
  if(!tag)return;
  // 暂存台架的一次实际输出。仅保存在内存中，离开测点后量程改变，不跨级套用。
  // 使用主图原有的路径和采样点，避免复制采样、滤波或量化逻辑带来两套结果。
  function wireReference(){
    const label=document.getElementById('chainData');
    const panel=label?.closest('[data-chapter="chain"]');
    const plot=panel?.querySelector('.chain-wave');
    if(!plot||panel.querySelector('.trace-compare'))return;
    const header=document.createElement('div');
    header.className='trace-compare';
    header.innerHTML='<span>当前测点输出</span><button type="button" aria-pressed="false">固定绿线对照</button>';
    const prompt=header.firstElementChild;
    const button=header.lastElementChild;
    button.title='记录当前输出作对照。换测点或切到频谱会清空。';
    panel.querySelector('.probe-readings').after(header);
    const bars=document.createElement('div');
    bars.className='gain-pair';
    bars.innerHTML='<div>滤波后保留的幅度</div>'+['100 Hz','2 kHz'].map(f=>'<div><span>'+f+'</span><i><b></b></i><strong></strong></div>').join('');
    panel.querySelector('#description').after(bars);
    // 在两组读数右侧画出 100 Hz 至 2 kHz 的理想幅频曲线。横轴为对数，
    // 两端与读数共用增益函数，旁路时自然回到一条水平线。
    bars.insertAdjacentHTML('beforeend','<svg class="rc-response" aria-hidden="true" viewBox="0 0 80 60"><path d="M6 6H74V54H6ZM6 30H74M40 6V54" stroke="#adc3c9" fill="none" stroke-dasharray="2 2"/><path fill="none" stroke="#155066" stroke-width="2"/><circle cx="6" r="4" fill="#078174"/><circle cx="74" r="4" fill="#bc6030"/></svg>');
    const graph=bars.lastElementChild;
    let lastRC;
    // 示波器重绘后只读取原图的实际坐标。沿同一时间刻度标出两路读数的间距，
    // 频域切换为刻度纹理，柱顶位置保持不变。忽略注入层以免干扰固定对照。
    function probeAccent(){
      plot.querySelector('.scope-accent')?.remove();
      const probe=plot.querySelector('.probe');
      if(probe){
        const [first,second]=probe.querySelectorAll('circle');
        if(!second)return;
        const x=first.cx.baseVal.value,y=first.cy.baseVal.value,z=second.cy.baseVal.value;
        const dx=x>plot.viewBox.baseVal.width-36?-11:11;
        if(Math.abs(z-y)>10)probe.insertAdjacentHTML('afterbegin',
          '<path class="scope-accent" aria-hidden="true" pointer-events="none" fill="none" stroke="#d7fff9" opacity=".7" d="M'+x+' '+y+'h'+dx+'V'+z+'H'+x+'"/>');
      }else{
        const bars=plot.querySelectorAll('rect.dot-before,rect.dot-after');
        let marks='';
        for(const rect of bars){
          const [x,y,width,height]=['x','y','width','height'].map(key=>rect[key].baseVal.value);
          for(let h=height-6;h>0;h-=6)marks+='M'+x+' '+(y+h)+'h'+width;
        }
        if(marks)plot.insertAdjacentHTML('beforeend','<path class="scope-accent" aria-hidden="true" pointer-events="none" stroke="#071e2e" opacity=".19" d="'+marks+'"/>');
      }
    }
    new MutationObserver(probeAccent).observe(plot,{attributes:true,attributeFilter:['role','aria-valuenow']});
    probeAccent();
    let saved=null;
    const capacitor=()=>panel.querySelector('[data-cap][aria-pressed=true]').dataset.cap;
    const enabled=()=>panel.dataset.filter==='on';
    function update(){
      const tap=Number(panel.dataset.tap);
      // 幅度比例由与台架相同的 RC 传递函数计算，与当前输入幅度无关。
      bars.hidden=tap!==2;
      if(tap===2){
        const rc=enabled()?15800*Number(capacitor())*1e-9:0;
        if(lastRC!==rc){
          lastRC=rc;
          const response=f=>1/Math.hypot(1,2*Math.PI*f*rc);
          bars.querySelectorAll('b').forEach((el,i)=>{
            const gain=response(i?2000:100);
            el.style.transform='scaleX('+gain+')';
            el.parentElement.nextElementSibling.textContent=(gain*100).toFixed(1)+'%';
            graph.querySelectorAll('circle')[i].setAttribute('cy',54-48*gain);
          });
          const line=graph.children[1];
          line.setAttribute('d',Array.from({length:35},(_,i)=>(i?'L':'M')+(6+2*i)+' '+(54-48*response(100*20**(i/34)))).join(''));
          if(matchMedia('(prefers-reduced-motion:no-preference)').matches)
            line.animate([{strokeDasharray:'120',strokeDashoffset:120},{strokeDasharray:'120',strokeDashoffset:0}],{duration:430,easing:'ease-out'});
        }
      }
      header.hidden=plot.getAttribute('role')!=='slider';
      if(saved&&(saved.tap!==tap||header.hidden))saved=null;
      button.setAttribute('aria-pressed',String(!!saved));
      button.textContent=saved?'移除对照':'固定绿线对照';
      prompt.textContent=saved?saved.name:'改参数前，保留当前输出';
      plot.querySelector('.reference-trace')?.remove();
      if(!saved)return;
      // 固定对照期间只显示用户指定的那一次输出，避免和自动渐隐的上一帧混淆。
      plot.querySelector('.last-output')?.remove();
      // 缩放时只映射绘图区。左右和上下刻度留白不参与变形，原采样时刻不变。
      const {width,height}=plot.viewBox.baseVal;
      const sx=(width-(width<400?39:47)-10)/(saved.width-(saved.width<400?39:47)-10);
      const sy=(height-40)/(saved.height-40);
      saved.shape.setAttribute('transform','translate('+(width<400?39:47)+' 12) scale('+sx+' '+sy+') translate(-'+(saved.width<400?39:47)+' -12)');
      plot.querySelector('.outgoing')?.after(saved.shape);
    }
    button.onclick=()=>{
      if(saved){saved=null;update();return}
      const output=plot.querySelector('.outgoing');
      if(!output)return;
      const shape=output.cloneNode(true);
      shape.querySelector('.under')?.remove();
      shape.setAttribute('class','reference-trace');
      shape.setAttribute('aria-hidden','true');
      const tap=Number(panel.dataset.tap);
      const {width,height}=plot.viewBox.baseVal;
      const name='对照 · '+panel.querySelector('#noiseVal').textContent+(tap>=2?(enabled()?' / '+capacitor()+' nF':' / 旁路'):'');
      saved={tap,width,height,shape,name};update();
    };
    new MutationObserver(update).observe(label,{childList:true});
    update();
  }
  function attach(){
    wireReference();
    const id=location.hash.slice(1).split('/')[0]||'chain';
    if(!Object.hasOwn(steps,id))return;
    const lab=!document.getElementById('labs').hidden;
    const before=document.querySelector(lab?'#practice':'.course-footer');
    const old=before?.parentElement.querySelector('.calc-pair');
    if(!before||old?.dataset.topic===id)return;
    old?.remove();
    const [title,scene,first,second,tip]=steps[id];
    const make=(name,value='',cls='')=>{
      const el=document.createElement(name);
      el.className=cls;el.textContent=value;return el;
    };
    const box=make('div','','calc-pair');
    box.dataset.topic=id;
    const intro=make('div');
    intro.append(make('small','算一遍 · 独立示例'),make('h2',title),make('div',scene));
    const row=make('div','','calc-choices');
    const paper=make('div','','calc-paper');
    const data=make('div','','calc-answer');
    data.setAttribute('role','status');
    data.setAttribute('aria-atomic','true');
    const show=([key,value,formula,why])=>{
      for(const b of row.children)b.setAttribute('aria-pressed',String(b.textContent===key));
      data.replaceChildren(make('strong',value),make('div',formula,'calc-math'),make('div',why));
    };
    for(const entry of [first,second]){
      const button=make('button',entry[0]);
      button.type='button';
      button.addEventListener('click',()=>show(entry));
      row.append(button);
    }
    show(first);
    const note=make('div',tip,'calc-tip');
    note.prepend(make('b','回到实验　'));
    paper.append(row,data);box.append(intro,paper,note);before.before(box);
  }
  attach();
  new MutationObserver(attach).observe(tag,{childList:true});
})();
