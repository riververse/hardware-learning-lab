/** 八章课程使用稳定的锚点地址，与九个原有专项实验互相链接。 */
(() => {
  'use strict';
  const chapters = [
    ['chain','从传感器到单片机','滤掉细纹，能保住原来的波形吗？','振动传感器把抖动变成电压。我们想看每秒起伏 100 次的轮廓（100 Hz），却混进每秒 2,000 次的细纹（2 kHz）。在第三个测点，切换「RC 低通」，看电阻和电容组成的滤波器削弱了哪种起伏。'],
    ['components','认识 10 种元器件','每个元件对信号做了什么？','同一个传感器，为什么接上后级电路读数就低了？从电阻开始。先看输入电压，再看输出电压。如果两条线的高度变了，记下变了多少，再看波峰有没有向右移动。'],
    ['basics','电阻、电容与电感','电阻看大小，电容和电感看变化','把电压从 0 升到 1 V，用时越短，电流一定越大吗？固定电阻时，到达 1 V 的瞬间电流只看电压。换成电容，充得越快就需要越大电流。式子里的导数描述的正是这种变化速度。'],
    ['rc','RC 充放电与滤波','同一组电阻和电容，哪里能滤掉细纹？','将电阻（R）和电容（C）串联。拖动游标，看开关合上后哪边的电压先升高。再用正弦波改变频率。电容两端更能保留缓慢变化，叫低通。电阻两端更能保留快速变化，叫高通。'],
    ['harmonics','时域、频域与谐波','方波的棱角从哪来？','让开关每秒开合 1,000 次，理想电压就在高低两档间来回跳。按时间画变化叫时域波形，拆成不同频率的正弦波、按频率画出各自大小就是幅度频谱。先只留 1 kHz 的基波，再加 3 kHz、5 kHz 这些整数倍的谐波，看边沿如何变陡。'],
    ['board','读懂学习板原理图','同样是电容，为什么接在这里？','芯片突然需要更多电流，电源线上的电压可能短暂下降。怎样在图上找出给芯片临时供电的电容？点一个元件编号（位号），看它是否跨接在供电脚与地之间，再与信号线上的电容比较。'],
    ['path','九阶段学习路线','从读懂原理图到设计滤波器','从“接上电路，电压就变低”开始。第一步先保持输入不动，检查电流从哪里流走。之后让电压快慢交替，学会辨认哪些起伏被减小了，最后判断采样到的数字是否仍能代表原信号。'],
    ['problem','第一道电路练习','开关合上，电容电压会跳变吗？','开关刚合上就读取电压，可能把还在上升的读数误当成最终值。先猜它会上升多快，再找达到总变化量约 63% 的时刻。经历的这段时间叫时间常数，可用来估计要等多久再读。']
  ];
  const stages = [
    ['电压、电流、电阻、基尔霍夫定律','沿电流路径计算分压点电压，检查流入与流出是否相等。'],
    ['电容、电感、充放电、时间常数','在接通前预测电容电压和电感电流的上升与衰减。'],
    ['正弦波、方波、频率、相位、谐波','把时域中的波形变化对应到频域中的分量变化。'],
    ['阻抗、容抗、感抗、交流分压','不查电路名，直接判断测点是低通还是高通。'],
    ['RC、RL、LC、RLC 滤波器','按截止频率选无源器件，检查谐振峰和阻尼。'],
    ['运放、负反馈、输入与输出阻抗','设计跟随器和同相放大器，检查负载与削顶。'],
    ['传递函数、波特图、二阶滤波器','从幅频和相频曲线选定 Q，反推有源滤波器参数。'],
    ['ADC、DAC、采样定理、混叠','解释模拟信号变成数字序列并重建时丢掉了什么。'],
    ['噪声、接地、去耦、PCB 布局','辨认供电与回流引起的干扰，缩小高频回路并验证。']
  ];
  function pathTable(root,passed,solved){
    // 由已有自测结果推导下一站，即使跳着学也能回到最早还没通过的实验。
    const next=CircuitLessons.find(l=>!passed.includes(l.id));
    const target=next?(next.id==='harmonics'?'harmonics/lab':next.id):'problem';
    const headline=next?next.title:solved?'重温第一道电路练习':'试试第一道电路练习';
    root.innerHTML='<a class="next-task" href="#'+target+'"><div><small>专项自测 · 已答对 '+passed.length+' / '+stages.length+'</small>'+
      '<strong>'+headline+'</strong></div><span>'+(passed.length?'继续':'开始')+'练习 →</span></a>'+
      '<div class="path-table">'+stages.map(([subject,goal],i)=>{
      const {id,title}=CircuitLessons[i];
      return '<a href="#'+id+(id==='harmonics'?'/lab':'')+'"><span class="key-no">0'+(i+1)+'</span><div><h2>'+subject+'</h2><p>'+goal+'</p></div><div class="path-link">'+
        (passed.includes(id)?'<b>自测已答对</b>':'')+title+' <span>↗</span></div></a>';
    }).join('')+'</div><p class="path-foot">'+(solved?'已答对第一道练习的四个问题。':'')+'可以先用示波器观察变化，再把数学工具补上。先从时间常数出发，用微分方程描述充放电，最后再用传递函数看频率响应。</p>';
  }

  // 信号链使用可重复的两音输入，不依赖随机数。每级共用同一个物理模型。
  // 中心偏置 1.65 V，各级用相对于偏置的交流量计算。级间忽略加载。
  const links=[
    ['传感器','原始信号','M3 18H8Q11 18 12 10T18 14 24 18 30 12 35 18H39','100 Hz 有用信号上可能叠加 2 kHz 干扰。用下面的滑杆改变干扰，看细小的起伏从哪里来。','谐波与频谱','harmonics'],
    ['电阻分压','幅度减半','M1 16H7L10 10 15 22 20 10 25 22 30 10 33 16H39','两只等值电阻把交流幅度都减半。干扰也减半，有用信号与干扰的比例没有改善。','试试接入负载','divider'],
    ['电容滤波','压低高频','M1 10H39M20 10V17M10 17H30M10 22H30M20 22V28','电容需要时间充放电。低通让 100 Hz 的起伏基本保留，叠在上面的 2 kHz 干扰变小了。','进入 RC 滤波实验','rc'],
    ['运放放大','提高幅度','M1 11H10M1 23H10M10 3V30L33 16ZM33 16H39M14 11H20M17 8V14M14 22H20','同相放大器把交流信号放大 8 倍。它也会放大前级残留的干扰，所以先做滤波更容易观察到有用信号。','调整运放增益','opamp'],
    ['ADC 采样','连续变离散','M2 25V20H9V14H16V6H23V12H30V21H38','模数转换器每 125 μs 取一次样，把电压量化成 0 至 4095 的整数。图中用对应电压标出采样点。','采样与混叠','sampling'],
    ['单片机处理','四点滑动平均','M8 5H32V27H8ZM14 11H26V21H14ZM14 1V5M20 1V5M26 1V5M14 27V31M20 27V31M26 27V31M3 10H8M3 16H8M3 22H8M32 10H37M32 16H37M32 22H37','单片机对最近四次读数求平均。这里四个样本恰好覆盖干扰的一个周期，因此 2 kHz 分量大幅抵消，代价是输出有延迟。','看看采样间隔','sampling']
  ];
  const questions=[
    ['输入是什么样的？','先找信号来源、直流偏置和幅度。这里是以 1.65 V 为中心的 100 Hz 正弦信号，叠加了 2 kHz 干扰。示波器用直流耦合能同时看到偏置和交流起伏。'],
    ['经过这一级，幅度变了多少？','把探头分别接在输入和输出，记录峰峰值。若有多个频率，先拆开看。分压器把两个频率一起减半，运放又一起放大。'],
    ['不同频率会受到相同影响吗？','把电阻分压和电容滤波两步来回切换。前者对两种频率按相同比例缩放，后者让 2 kHz 的细碎起伏比 100 Hz 的轮廓衰减得更多。'],
    ['相位和波形发生了什么变化？','把干扰调到零，比较两条曲线向上过中线的时刻。低通除了减小幅度，也会改变相位。对单个正弦波，可用时间差除以周期再乘 360° 求相位差大小。'],
    ['设计者为什么把它放在这里？','试着旁路电容滤波再观察运放输出。模拟滤波能在采样前压低带外干扰，减少它占用的幅度空间。采样后，已经折叠进信号频带的干扰很难再分离。']
  ];
  function signalChain(root){
    root.innerHTML='<div class="scope-board"><div class="flow-guide"><span><b>拖动探头</b>　2 kHz 干扰峰值</span><button id="play-chain" aria-pressed="false">逐级演示</button></div>'+
    '<div class="signal-route" role="group" aria-label="点选或拖动探头，比较各级输出的 2 kHz 干扰峰值">'+links.map(([name,,shape],i)=>
      '<button data-stage="'+i+'"><span class="node-diagram"><svg viewBox="0 0 40 32" aria-hidden="true"><path opacity=".28" d="'+shape+'"/><path pathLength="1" d="'+shape+'"/></svg><i class="test-pad"></i></span><span class="node-label"><small aria-hidden="true">0'+(i+1)+'</small>'+name+'</span>'+
      '<span class="ripple-meter"><b></b><span></span></span></button>'
    ).join('')+'<svg class="board-rail" aria-hidden="true"><path class="loopback"/><path class="board-current" pathLength="100"/></svg></div></div>'+
    '<div class="chain-desk"><figure class="chain-figure"><figcaption><div class="chain-tabs" role="group" aria-label="观察方式"><button data-domain="time">时域波形</button><button data-domain="spectrum">频谱</button></div><div class="legend"><span><b class="key in"></b><span id="beforeName"></span></span><span><b class="key out"></b><span id="afterName"></span></span></div></figcaption>'+
    '<svg class="chain-wave"></svg><div class="chain-axis"></div>'+
    '<div class="probe-readings"><span id="probeMode"></span><span id="probeBefore"></span><span id="probeAfter"></span></div></figure>'+
    '<div class="chain-controls"><header><small id="station"></small><h2 id="stationTitle"></h2></header><p id="description"></p>'+
    '<div class="mix-row"><label for="noiseLevel">干扰峰值</label><output for="noiseLevel" id="noiseVal"></output></div>'+
    '<div class="noise-track"><input type="range" id="noiseLevel" min="0" max="70" step="5" value="40"><i aria-hidden="true"></i></div>'+
    '<button id="bypass" role="switch" aria-label="接入 RC 低通"><span>RC 低通</span><span class="chain-status"></span><i></i></button>'+
    '<div id="cap-bank" role="group" aria-label="更换滤波电容"><div>更换电容 <span id="cutoff"></span></div><div class="cap-options">'+
    [10,33,100].map(c=>'<button data-cap="'+c+'" aria-pressed="'+(c===33)+'">'+c+' nF</button>').join('')+'</div></div>'+
    '<a id="explore"></a></div></div>'+
    '<div class="chain-read"><strong>跟着信号读图</strong><div><p id="chainGuide"></p><p id="chainData" aria-live="polite"></p><p id="chainVerdict"></p></div></div>'+
    '<section class="think"><div><h2>看原理图，先问五个问题</h2><p>先选一个测点，预测它应该出现的波形。再点开问题，对照上面的电路检查。</p></div><div>'+
    questions.map(([q,a],i)=>'<details><summary><span>0'+(i+1)+'</span>'+q+'</summary><p>'+a+'</p></details>').join('')+'</div></section>'+
    '<details class="chain-model"><summary>信号链的计算条件</summary><p>教学模型只画相对 1.65 V 的变化。100 Hz 有用信号峰值为 100 mV，2 kHz 正弦波用来模拟单一干扰。两只等值电阻相对偏置分压，级间假定有理想缓冲。RC 低通取 15.8 kΩ，默认电容为 33 nF。截止频率为 1 / (2πRC)。放大器交流增益为 8。12 位 ADC 满量程 3.3 V，采样率 8 kS/s。用 4095 等间隔映射两端点。滑动平均包含当前点和前三个点，图从稳态开始。线路亮点只提示信号方向，不表示实际传播时间。</p></details>';
    const get=id=>root.querySelector('#'+id);
    const svg=root.querySelector('.chain-wave');
    // 手机上优先把波形与控制区放进同一屏。保留快捷导航和接续阅读链接，
    // 在台面下方接着选择，避免有学习记录的人额外损失一行可用高度。
    const narrow=matchMedia('(max-width:740px)');
    const short=matchMedia('(max-width:740px) and (max-height:810px)');
    const shortcuts=document.querySelector('.quick-labs'),resume=document.getElementById('resumeChapter');
    function arrange(){
      if(narrow.matches)root.querySelector('.chain-desk').after(resume,shortcuts);
      else document.getElementById('book').before(shortcuts,resume);
      // 矮屏的首要操作是切换滤波。调换两个真实按钮，保留按下状态和事件监听，
      // 同时让键盘焦点顺序与当前布局一致。
      root.querySelector('.flow-guide').append(get(short.matches?'bypass':'play-chain'));
      root.querySelector('.noise-track').after(get(short.matches?'play-chain':'bypass'));
    }
    arrange();narrow.addEventListener('change',arrange);
    short.addEventListener('change',arrange);
    const buttons=Array.from(root.querySelectorAll('[data-stage]'));
    // 探头和电缆绘制在真实焊盘上。位置由每个按钮的几何中心求得，
    // 不用百分比猜测列距，因此手机改成两排、浏览器缩放后依然可以对准。
    const route=root.querySelector('.signal-route');
    const frameBox=document.createElement('span');
    frameBox.className='meter-tip';
    frameBox.setAttribute('aria-hidden','true');
    frameBox.innerHTML='<svg viewBox="0 0 66 52" aria-hidden="true"><defs><linearGradient id="barrel" x2="0" y2="1"><stop stop-color="#922d13"/><stop offset=".25" stop-color="#ff9a5e"/><stop offset=".6" stop-color="#e55223"/><stop offset="1" stop-color="#9b311a"/></linearGradient></defs>'+
      '<path d="M66 52L14 14 Q6 8 1 14" fill="none" stroke="#384849" stroke-width="3"/>'+
      '<g transform="translate(66 52) rotate(216)"><path d="M0 0L12-2V2Z" fill="#333f40"/><path d="M10-2L27-4V4L10 2Z" fill="#314042"/>'+
      '<rect x="25" y="-6" width="34" height="12" rx="3" fill="url(#barrel)"/><rect x="23" y="-9" width="4" height="18" rx="1" fill="#a93f21"/>'+
      '<path stroke="#822914" d="M32-5V5M35-5V5M38-5V5M41-5V5"/></g></svg>';
    route.append(frameBox);
    let stage=2,enabled=true,spectrum=false,cap=33;
    let position=.1,inspect;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const play=get('play-chain'), duration=1900;
    let timer=0,frame=0,scanStarted=null;
    let measuredStage=-1;
    let drag=null, firstSweep=true, scanDuration=1050;
    const rail=route.querySelector('.board-rail'),wire=rail.querySelector('.board-current');
    const pads=buttons.map(button=>button.querySelector('.test-pad'));
    function pad(i){
      const p=pads[i].getBoundingClientRect(), r=route.getBoundingClientRect();
      return {x:p.left+p.width/2-r.left, y:p.top+p.height/2-r.top};
    }
    // 连续转动时，从探头还在运动中的实际位置出发，不重播旧的起始帧。
    function alignStation(animate){
      const old=frameBox.getBoundingClientRect(),base=route.getBoundingClientRect();
      const {x,y}=pad(stage),dx=old.left-base.left-x,dy=old.top-base.top-y;
      const moving=measuredStage!==stage;
      measuredStage=stage;
      if(!moving&&!animate&&Math.abs(dx)+Math.abs(dy)<.1)return;
      frameBox.getAnimations().forEach(anim=>anim.cancel());
      frameBox.style.transform='translate('+x+'px,'+y+'px)';
      if(!moving||!animate||reduced.matches||!frameBox.animate||drag)return;
      const first=Math.abs(old.left-base.left)<1;
      const start=first?0:dx;
      frameBox.animate([
        {transform:'translate('+(x+start)+'px,'+(first?y-14:y+dy)+'px)'},
        {transform:'translate('+(x+start*.46)+'px,'+(first?y-9:y+dy*.43-13)+'px)',offset:.49},
        {transform:'translate('+x+'px,'+y+'px)'}
      ],{duration:Math.abs(dy)>45?460:360,easing:'cubic-bezier(.35,.12,.19,1)'});
      const caption=root.querySelector('.chain-controls header');
      caption.getAnimations().forEach(anim=>anim.cancel());
      caption.animate([{opacity:.62,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
    }
    // 线路走向按实际行数绘制。手机在两行之间预留回线，保证从 03 连至 04。
    function wiring(){
      const w=route.clientWidth;
      if(!w)return;
      const a=pad(0).y,b=pad(5).y;
      const mid=buttons[2].offsetTop+buttons[2].offsetHeight+7;
      const loop=b-a>20?'M'+(w-8)+' '+a+'q7 0 7 7V'+(mid-6)+'q0 6-6 6H7q-6 0-6 6V'+(b-7)+'q0 7 7 7':'';
      rail.querySelector('.loopback').setAttribute('d',loop);
      wire.setAttribute('d','M8 '+a+'H'+(w-8)+(loop?loop.slice(loop.indexOf('q'))+' H'+(w-8):''));
    }
    // 按钮仍然提供点击、键盘和读屏操作。手指从焊盘附近横向划动才接管，
    // 直接按住探头可跨行移动。移动时只在最近测点改变后重算全部波形。
    route.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      stop();
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,claimed:false,tip:frameBox.contains(e.target)};
    });
    route.addEventListener('pointermove',e=>{
      if(e.pointerId!==drag?.id)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.claimed){
        if(Math.abs(dx)+Math.abs(dy)<6)return;
        if(!drag.tip&&Math.abs(dy)>Math.abs(dx)){drag=null;return}
        drag.claimed=true;route.setPointerCapture(e.pointerId);
        route.classList.add('moving-tip');
      }
      const r=route.getBoundingClientRect();
      let best=Infinity,next=stage;
      buttons.forEach((b,i)=>{
        const center=pad(i);
        const d=Math.hypot(center.x-e.clientX+r.left,center.y-e.clientY+r.top);
        if(d<best){best=d;next=i}
      });
      if(next!==stage){stage=next;draw(true);}
    });
    function release(e){
      if(e.pointerId!==drag?.id)return;
      // 触屏默认由探头图形捕获指针。交给整张电路图时，图形先冒泡一次
      // lostpointercapture，手指仍在移动。只让电路图本身的失捕结束拖动。
      if(e.type==='lostpointercapture'&&e.target!==route)return;
      if(!drag.claimed&&drag.tip)buttons[stage].focus({preventScroll:true});
      drag=null;route.classList.remove('moving-tip');
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])route.addEventListener(type,release);
    window.addEventListener('pointerup',release);
    window.addEventListener('pointercancel',release);
    new ResizeObserver(wiring).observe(route);
    wiring();
    // 手动测量优先。停止动画只移去扫描层，保留所选级、开关和测量游标。
    function stop(){
      clearTimeout(timer);timer=0;
      cancelAnimationFrame(frame);scanStarted=null;
      svg.querySelector('.scope-scan')?.remove();
      svg.querySelector('.scope-muted')?.remove();
      play.setAttribute('aria-pressed','false');
      play.textContent='逐级演示';
      root.querySelector('.in-tour')?.classList.remove('in-tour');
    }
    // 横移游标只刷新测点层，不重建整幅波形。归一化位置可在换级、改变干扰、
    // 横竖屏切换后继续使用。纵向滚动由浏览器处理，频谱模式不响应时间游标。
    const probeEvent=e=>{
      if(!spectrum&&inspect)inspect(e.clientX-svg.getBoundingClientRect().left);
    };
    svg.onpointerdown=e=>{
      if(spectrum||!e.isPrimary||e.button!==0)return;
      stop();
      svg.setPointerCapture(e.pointerId);
      probeEvent(e);
    };
    svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))probeEvent(e);};
    svg.onkeydown=e=>{
      if(spectrum||!inspect)return;
      const step=stage>=4?1/160:1/1200;
      const keys={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1};
      if(e.key==='Home')position=0;
      else if(e.key==='End')position=1;
      else if(Object.hasOwn(keys,e.key))position+=keys[e.key]*step*(e.shiftKey?10:1);
      else return;
      e.preventDefault();stop();inspect();
    };
    const pi=Math.PI, omega=2*pi, fs=8000;
    // 诊断面板只单独改变观察用的采样率。RC 仍由原有的 compare 更新，避免
    // 切回信号链时，主图、旁路开关或元件交接读到不同的电容。
    const ripplePanel=HardwareRipple.mount(root,next=>compare(next!==0,next||cap));
    function draw(animate=false){
      const w=svg.clientWidth,h=svg.clientHeight;
      if(!w||!h){stop();return;}
      cancelAnimationFrame(frame);
      // 不同测点之间保留同一份信号。手动切换时只做输入输出交接，
      // 扫描光标留给逐级演示，避免刚点一次就与测量游标抢位置。
      const handoff=animate&&measuredStage>=0&&Math.abs(measuredStage-stage)===1;
      const forward=measuredStage<stage;
      if(animate&&!reduced.matches&&!drag&&(firstSweep||timer||play.getAttribute('aria-pressed')==='true'||spectrum)){
        scanDuration=firstSweep?2050:1050;
        scanStarted=performance.now();
      }
      firstSweep=false;
      const fc=1/(omega*15800*cap*1e-9);
      const noise=Number(get('noiseLevel').value);
      ripplePanel.update(enabled?cap:0,noise);
      const sine=(f,t,filtered=false)=>{
        const x=filtered&&enabled?f/fc:0;
        return Math.sin(omega*f*t-Math.atan(x))/Math.hypot(1,x);
      };
      const ideal=t=>100*sine(100,t);
      const original=t=>ideal(t)+noise*sine(2000,t);
      const divided=t=>original(t)/2;
      const filtered=t=>50*sine(100,t,true)+noise/2*sine(2000,t,true);
      const amplified=t=>8*filtered(t);
      const digit=t=>Math.round((amplified(t)+1650)*4095/3300)*3300/4095-1650;
      const average=t=>(digit(t)+digit(t-1/fs)+digit(t-2/fs)+digit(t-3/fs))/4;
      const chain=[ideal,original,divided,filtered,amplified,digit,average];
      const attenuation=f=>enabled?1/Math.hypot(1,f/fc):1;
      const mains=100*attenuation(100), ripple=noise*attenuation(2000);
      // 四点平均的增益为 |sin(4πf/fs)/(4sin(πf/fs))|。忽略量化误差，
      // 只展示原始两条谱线，避免把 ADC 引入的量化误差理解为模拟输入本身的干扰。
      const values=[100,100,50,mains/2,4*mains,4*mains,4*mains*Math.sin(pi*4*100/fs)/(4*Math.sin(pi*100/fs))];
      const noises=[0,noise,noise/2,ripple/2,ripple*4,ripple*4,0];
      const limit=[200,200,100,800,800,800][stage],x0=w<400?39:47;
      const x=u=>x0+(w-x0-10)*u,y=v=>12+(limit-v)*(h-40)/(2*limit);
      const txt=(a,b,v,align='middle')=>'<text x="'+a+'" y="'+b+'" text-anchor="'+align+'">'+v+'</text>';
      const line=(p,cls)=>'<path d="'+p+'" class="'+cls+'"/>';
      let image='';
      for(let i=0;i<=20;i++){
        const a=x(i/20);
        image+=line('M'+a+' '+y(limit)+'V'+y(-limit),i%5?'faint':'major');
        if(i%5===0)image+=txt(a,h-6,i);
      }
      for(let i=-4;i<=4;i++){
        const v=limit*i/4,b=y(v);
        image+=line('M'+x0+' '+b+'H'+x(1),i===0?'baseline':i%2?'faint':'major');
        if(i%2===0)image+=txt(x0-7,b+4,v,'end');
      }
      const curve=(which,isInput)=>{
        const steps=which>=5?160:1200;
        let d='',dots='';
        for(let j=0;j<=steps;j++){
          const a=x(j/steps).toFixed(2),b=y(chain[which](.02*j/steps)).toFixed(2);
          d+=(j?'L':'M')+a+' '+b;
          if(which>=5)dots+='<circle cx="'+a+'" cy="'+b+'" r="'+(w<500?1.25:1.85)+'" class="'+(isInput?'dot-before':'dot-after')+'"/>';
        }
        const fill=which<5&&!isInput?line(d+'L'+x(1)+' '+y(0)+'H'+x0+'Z','under'):'';
        return fill+(which<5?line(d,isInput?'before':'after'):'')+dots;
      };
      svg.setAttribute('viewBox','0 0 '+w+' '+h);
      if(spectrum){
        const top=[125,125,60,500,500,500][stage];
        const sy=v=>24+(h-55)*(1-v/top);
        image='';
        for(let j=0;j<=5;j++){
          const yy=sy(j*top/5);
          image+=line('M'+x0+' '+yy+'H'+x(1),'major')+txt(x0-8,yy+4,j*top/5,'end');
        }
        const step=Math.min((w-x0)*.14,66);
        [values,noises].forEach((a,group)=>{
          const center=x(group?.75:.25);
          image+=txt(center,h-7,group?'2 kHz 干扰':'100 Hz 信号');
          for(const after of [0,1]){
            const v=a[stage+after],xx=center+(after?.5:-.5)*step;
            image+='<rect class="'+(after?'dot-after':'dot-before')+'" x="'+(xx-step*.42)+'" y="'+sy(v)+'" width="'+step*.84+'" height="'+(sy(0)-sy(v))+'" rx="2"/>';
            image+=txt(xx,sy(v)-7,Number(v.toFixed(1)));
          }
        });
        svg.innerHTML=image;
        if(scanStarted!==null){
          svg.querySelectorAll('rect').forEach((bar,i)=>{
            // 频谱柱的长度代表真实幅度，用明度接力，避免短时间内读到虚假的峰值。
            const motion=bar.animate([{opacity:.48},{opacity:1}],
              {duration:250,delay:32*i,fill:'backwards',easing:'ease-out'});
            motion.currentTime=performance.now()-scanStarted;
          });
        }
        svg.setAttribute('role','img');
        for(const attr of ['aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext','tabindex'])svg.removeAttribute(attr);
        get('probeMode').textContent='本级输出峰值';
        get('probeBefore').textContent='100 Hz · '+Number(values[stage+1].toFixed(1))+' mV';
        get('probeAfter').textContent='2 kHz · '+Number(noises[stage+1].toFixed(1))+' mV';
      }else{
        const output=curve(stage+1,false);
        svg.innerHTML=image+'<g class="incoming">'+curve(stage,true)+'</g><g class="outgoing">'+output+'</g><g class="probe"></g>';
        if(handoff&&!reduced.matches){
          // 第 n 级输出等于第 n+1 级输入。先让同一条线从绿变橙，再显出新输出。
          // 回看时交换角色。图形直接用目标量程，保持真实采样点和游标坐标。
          const shared=svg.querySelector(forward?'.incoming':'.outgoing');
          const fresh=svg.querySelector(forward?'.outgoing':'.incoming');
          shared.classList.add(forward?'from-output':'from-input');
          fresh.animate([{opacity:.22},{opacity:1}],{duration:300,delay:80,fill:'backwards',easing:'ease-out'});
        }
        // 扫描点沿实际输出走一遍。量化和平均两级只踏过真实采样点。
        // 叠加层不改变下方波形和读数，尺寸变化重绘时沿用同一时间起点。
        if(scanStarted!==null&&performance.now()-scanStarted<scanDuration){
          const tail=Math.min(130,w*.24);
          svg.querySelector('.probe').insertAdjacentHTML('beforebegin',
            '<g class="scope-scan" aria-hidden="true" pointer-events="none">'+
            '<defs><linearGradient id="scope-tail"><stop stop-color="#55e2c4" stop-opacity="0"/><stop offset="1" stop-color="#55e2c4" stop-opacity=".23"/></linearGradient></defs>'+
            '<rect y="12" height="'+(h-40)+'" fill="url(#scope-tail)"/>'+
            '<line y1="12" y2="'+(h-28)+'" stroke="#83ffe2" stroke-opacity=".8"/>'+
            '<g><circle r="13" fill="#55e2c4" fill-opacity=".25"/><circle r="5" fill="#e9fffa" stroke="#55e2c4" stroke-width="2"/></g></g>');
          const head=svg.querySelector('.scope-scan'),trail=head.querySelector('rect');
          // 扫描右侧只压低背景并保留完整曲线。采样点、游标与读数从始至终对应同一组真实数值。
          head.insertAdjacentHTML('beforebegin','<rect class="scope-muted" aria-hidden="true" pointer-events="none" y="12" height="'+(h-40)+'" fill="var(--coal)" opacity=".40"/>');
          const muted=svg.querySelector('.scope-muted');
          const steps=stage>=4?160:1200;
          function sweep(now){
            const progress=Math.max(0,(now-scanStarted)/scanDuration);
            if(progress>=1){head.remove();muted.remove();scanStarted=null;return;}
            const u=Math.round(progress*steps)/steps, width=Math.min(tail,x(u)-x0);
            muted.setAttribute('x',x(u));muted.setAttribute('width',x(1)-x(u));
            head.setAttribute('transform','translate('+x(u)+' 0)');
            head.setAttribute('opacity',Math.min(1,(1-progress)*8));
            trail.setAttribute('width',width);trail.setAttribute('x',-width);
            head.lastElementChild.setAttribute('transform','translate(0 '+y(chain[stage+1](u*.02))+')');
            frame=requestAnimationFrame(sweep);
          }
          sweep(performance.now());
        }
        svg.setAttribute('role','slider');
        svg.setAttribute('tabindex','0');
        svg.setAttribute('aria-valuemin','0');
        svg.setAttribute('aria-valuemax','20');
        // 数字级必须吸附到真实采样点。模拟级使用绘图时的 1200 等分坐标，
        // 因而游标、两路电压和屏幕上的曲线始终对应同一时刻。
        inspect=px=>{
          const steps=stage>=4?160:1200;
          const u=px===undefined?position:(px-x0)/(x(1)-x0);
          position=Math.round(Math.min(1,Math.max(0,u))*steps)/steps;
          const t=position*.02,xx=x(position),ms=Number((t*1000).toFixed(3));
          const a=chain[stage](t),b=chain[stage+1](t);
          const point=(v,color)=>'<circle cx="'+xx+'" cy="'+y(v)+'" r="4" class="'+color+'"/>';
          svg.querySelector('.probe').innerHTML=line('M'+xx+' '+y(limit)+'V'+y(-limit),'probe-line')+
            point(a,'dot-before')+point(b,'dot-after');
          get('probeMode').textContent=ms+' ms';
          get('probeBefore').textContent=Number(a.toFixed(1))+' mV';
          get('probeAfter').textContent=Number(b.toFixed(1))+' mV';
          svg.setAttribute('aria-valuenow',ms);
          svg.setAttribute('aria-valuetext',ms+' 毫秒，'+get('beforeName').textContent+' '+get('probeBefore').textContent+
            '，'+get('afterName').textContent+' '+get('probeAfter').textContent);
        };
      }
      svg.setAttribute('aria-label',spectrum?'100 Hz 和 2 kHz 分量的输入、输出峰值，单位毫伏':'拖动或用左右键移动游标，比较两路电压');
      root.querySelector('.chain-axis').innerHTML=spectrum?'<span>频谱 · 只看两个频率</span><span>峰值 / mV</span>':'<span>电压 / mV · 相对 1.65 V</span><span>时间 / ms</span>';
      root.querySelectorAll('[data-domain]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.domain==='spectrum')===spectrum)));
      const names=['原始信号','等阻值分压','一阶低通','同相放大','量化采样','滑动平均'];
      const link=links[stage],bypass=stage===2&&!enabled;
      buttons.forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(i===stage));
        const meter=b.querySelector('.ripple-meter');
        // 所有测点共用 280 mV 上限，避免换级自动缩放掩盖滤波和放大。
        meter.firstElementChild.style.transform='scaleX('+(noises[i+1]/280)+')';
        meter.lastElementChild.textContent=Number(noises[i+1].toFixed(1))+' mV';
      });
      if(animate&&!reduced.matches&&!drag){
        const path=buttons[stage].querySelector('path:last-child');
        path.getAnimations().forEach(motion=>motion.cancel());
        path.animate([{strokeDashoffset:1,opacity:.35},{strokeDashoffset:0,opacity:1}],{duration:540,easing:'ease-out'});
      }
      alignStation(animate);
      root.dataset.tap=stage;
      root.dataset.filter=enabled?'on':'off';
      // 旁路时保留上方的直通导线，让接地分支与信号线显式分离。
      const capacitor=buttons[2].querySelector('svg');
      const glyph=enabled?links[2][2]:'M1 10H39M20 14V17M10 17H30M10 22H30M20 22V28';
      capacitor.querySelectorAll('path').forEach(p=>p.setAttribute('d',glyph));
      buttons[2].querySelector('.node-label').lastChild.nodeValue=enabled?links[2][0]:'已旁路';
      get('station').textContent='测点 0'+(stage+1)+' / 06　'+names[stage];
      get('stationTitle').textContent=bypass?'滤波器已旁路':link[1];
      get('description').textContent=bypass?'现在两条曲线重叠，分压后的信号直接送往运放。重新接入 RC 低通，比较细小的高频起伏。':
        stage===2&&noise===0?'已去掉干扰，只剩 100 Hz。比较两条曲线的峰顶和过零点，观察低通带来的幅度衰减和相位滞后。':
        stage===2?'2 kHz 干扰从 '+Number((noise/2).toFixed(1))+' 降到 '+Number(noises[3].toFixed(1))+' mV。'+
        (cap===100?'电容较大，100 Hz 信号也只保留约 '+Math.round(mains)+'%。':'100 Hz 信号保留约 '+Math.round(mains)+'%。试试换一只电容。'):link[3];
      get('noiseVal').textContent=noise+' mV';
      get('noiseLevel').style.setProperty('--pct',100*noise/70+'%');
      get('bypass').setAttribute('aria-checked',String(enabled));
      get('bypass').hidden=stage<2;
      get('cap-bank').hidden=stage!==2;
      get('cutoff').textContent=enabled?'截止 '+Math.round(fc)+' Hz':'选值后接入';
      for(const b of get('cap-bank').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.cap===cap));
      root.querySelector('.chain-status').textContent=enabled?'已接入':'已旁路';
      get('beforeName').textContent=stage===0?'理想信号':stage===5?'采样点':'本级输入';
      get('afterName').textContent=stage===0?'传感器输出':stage===4?'量化点':stage===5?'平均值':'本级输出';
      if(!spectrum){
        get('probeBefore').dataset.label=get('beforeName').textContent;
        get('probeAfter').dataset.label=get('afterName').textContent;
        inspect();
      }
      get('explore').href='#'+link[5];get('explore').textContent=link[4]+'　↗';
      if(stage===2)get('explore').textContent='用 '+cap+' nF 做 RC 实验　↗';
      get('chainGuide').textContent=(spectrum
        ?'频谱把混在一起的起伏按频率分开。左边是慢的轮廓，右边是快的细纹。每组先看输入，再看输出。'
        :'时域波形从左往右记录电压随时间的变化。点「频谱」能分别看到慢轮廓和快细纹各有多高。')+
        '峰值是单个波偏离中心的最大幅度，1,000 毫伏（mV）等于 1 伏。';
      get('chainData').textContent='在'+(bypass?'直通线路':link[0])+'这一级，输出的 100 Hz 峰值约 '+Number(values[stage+1].toFixed(1))+' mV，2 kHz 干扰峰值约 '+Number(noises[stage+1].toFixed(1))+' mV。'+
        (stage>=4?'幅值估算忽略量化误差。':stage===2&&enabled?'15.8 kΩ 与 '+cap+' nF 组成低通，截止频率约 '+Math.round(fc)+' Hz。':'');
      // 两条谱线共用绘图数据。保留率只在确有输入时计算，避免把无干扰误报为滤除了全部干扰。
      const share=(series)=>Math.round(100*series[stage+1]/series[stage])+'%';
      const verdict=[
        '把干扰峰值调到零，再慢慢加回去。传感器本身的 100 Hz 起伏保持原样，新增的小纹路会随干扰变大。',
        '两种起伏都减半，两者之间的比例没变。下一步选第三个测点，试试能否把细纹压得更低。',
        bypass?'电容已断开，输入输出一样高。接回低通，先比较两组柱子各自缩短了多少。':
          '慢轮廓保留 '+share(values)+'。'+(noise?'快细纹只保留 '+share(noises)+'。':'把干扰调到 40 mV，才能比较滤波前后。')+'换大电容后，检查慢轮廓有没有一起损失。',
        '运算放大器（运放）把起伏放大 8 倍。前面没滤掉的细纹也会放大，换成直通线路就能看出差别。',
        '模数转换器（ADC）每秒记下 8,000 个数。时域里的点表示一次次读数。两点之间发生的变化没有直接被记录。',
        '每秒 8,000 个点，2,000 次细纹每次恰好有 4 个点。取连续 4 点的平均值，细纹的正负起伏刚好抵消。换个干扰频率就未必有这个效果。'
      ];
      get('chainVerdict').textContent=verdict[stage];
    }
    // 只在主动点击后播放一轮，任何手动干预都取消下一个计时器。
    function tour(i){
      if(i===buttons.length||!svg.clientWidth||document.hidden){stop();return;}
      if(i)buttons[i-1].classList.remove('in-tour');
      stage=i;
      buttons[i].classList.add('in-tour');
      draw(true);timer=setTimeout(()=>tour(i+1),duration);
    }
    root.style.setProperty('--tour-duration',duration+'ms');
    play.onclick=()=>{
      if(timer){stop();return;}
      play.setAttribute('aria-pressed','true');play.textContent='停止演示';
      tour(0);
    };
    window.addEventListener('hashchange',stop);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    reduced.addEventListener('change',()=>{stop();draw();});
    // 保留原生滑块的触摸及键盘行为。光环中心扣除滑钮半径，
    // 在最终值确认时才扩散一次，连续拖动中不堆叠动画。
    const slider=get('noiseLevel'),pulse=slider.nextElementSibling;
    slider.onpointerdown=stop;
    slider.oninput=()=>{stop();pulse.getAnimations().forEach(a=>a.cancel());draw();};
    slider.onchange=()=>{
      if(reduced.matches)return;
      pulse.style.left=(9.5+(slider.clientWidth-19)*slider.valueAsNumber/Number(slider.max))+'px';
      pulse.animate([{transform:'scale(1)',opacity:.86},{transform:'scale(2.7)',opacity:0}],
        {duration:510,easing:'cubic-bezier(.2,.65,.35,1)'});
    };
    // 横轴含义变化时不在毫秒、赫兹之间插值。只把同一个选中块移过去，
    // 用扫过的亮度引导视线。图形和轴标签从第一帧起就是新量纲。
    let curtain;
    root.querySelectorAll('[data-domain]').forEach(b=>b.onclick=()=>{
      stop();
      const to=b.dataset.domain==='spectrum';
      if(to===spectrum)return;
      const tabs=b.parentNode;
      const before=(curtain||tabs.querySelector('[aria-pressed=true]')).getBoundingClientRect();
      curtain?.remove();curtain=null;
      spectrum=to;draw(true);
      if(reduced.matches||!svg.animate)return;
      const now=b.getBoundingClientRect(),bar=document.createElement('i');
      bar.className='domain-slide';bar.setAttribute('aria-hidden','true');b.append(bar);
      curtain=bar;
      const move=bar.animate([
        {transform:'translateX('+(before.x-now.x)+'px) scaleX('+before.width/now.width+')'},
        {transform:'none'}
      ],{duration:360,easing:'cubic-bezier(.18,.7,.29,1)'});
      move.onfinish=move.oncancel=()=>{bar.remove();if(curtain===bar)curtain=null;};
      if(!to)svg.querySelector('.outgoing').animate([
        {clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}
      ],{duration:510,easing:'cubic-bezier(.21,.68,.3,1)'});
    });
    // 接入和旁路共用相同的量程。保留一次有明确标注的上次输出作为比较，
    // 当前曲线和游标立即就位。切换测点或调参重绘后，旧图层随原 SVG 内容移除。
    function compare(nextEnabled,nextCap){
      stop();
      const old=!spectrum&&!reduced.matches&&svg.animate&&svg.querySelector('.outgoing')?.cloneNode(true);
      enabled=nextEnabled;cap=nextCap;draw(true);
      if(!old)return;
      old.querySelector('.under')?.remove();
      old.setAttribute('class','last-output');old.setAttribute('aria-hidden','true');
      old.insertAdjacentHTML('beforeend','<text x="52" y="20">虚线 · 上次输出</text>');
      svg.insertBefore(old,svg.querySelector('.incoming'));
      const fade=old.animate([{opacity:.85},{opacity:.78,offset:.52},{opacity:0}],{duration:1700,fill:'forwards'});
      fade.onfinish=fade.oncancel=()=>old.remove();
    }
    get('bypass').onclick=()=>compare(!enabled,cap);
    get('cap-bank').querySelectorAll('button').forEach(b=>{
      b.onclick=()=>{if(!enabled||+b.dataset.cap!==cap)compare(true,+b.dataset.cap)};
    });
    buttons.forEach((button,i)=>{
      button.onclick=()=>{stop();stage=i;draw(true);};
      button.onkeydown=e=>{
        const stride=buttons[3].offsetTop!==buttons[0].offsetTop?3:1;
        const move={ArrowRight:1,ArrowLeft:-1,ArrowDown:stride,ArrowUp:-stride,Home:-i,End:buttons.length-1-i};
        if(!Object.hasOwn(move,e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
        e.preventDefault();
        const next=buttons[i+move[e.key]];
        if(next&&next!==button){next.focus();next.click();}
      };
    });
    new ResizeObserver(()=>draw()).observe(svg);draw(true);
    return ripplePanel;
  }
  // 每个分量的频率、滤波后的峰值与相位直接从同一组实验参数得到。
  // 缩略图是每条正弦波单独归一化的形状，幅度由旁边的数值和上方频谱表示。
  function harmonicPanel(root,study,change){
    const modes=[
      ['只留基波',{count:1,filter:0}],
      ['加到九次谐波',{count:5,filter:0}],
      ['接入低通',{count:5,filter:1,fc:1000}]
    ];
    root.innerHTML='<div class="harm-presets">'+modes.map(([s],i)=>'<button data-mode="'+i+'">'+(i+1)+'　'+s+'</button>').join('')+'</div>'+
      '<div class="part-row"><span>单独开关</span><div id="partials"></div></div>';
    study.innerHTML='<div class="harm-decode"><div><h2>每一项都是正弦波</h2><p>基波振动一次，三次谐波振动三次，五次谐波振动五次。点选上方的各次分量，看哪一项在修整边沿，哪一项在改变波顶。</p>'+
      '<p>小图分别放大到相同高度，显示一个基波周期内的变化。用峰值列比较幅度，频谱用同一纵轴显示真实比例。</p>'+
      '<a href="#rc">去 RC 电路里看充放电　↗</a></div><div id="partRows"></div></div>'+
      '<div class="time-frequency"><h2>一个现象，两种解释</h2><p>示波器上的曲线回答“何时发生了什么”，频谱回答“哪些频率组成了它”。本章目标方波是 ±1 V，第四章是 ±0.5 V。换幅度时，下面的比例关系保持不变。</p>'+
      '<table><thead><tr><th>时域看波形</th><th>频域看成分</th></tr></thead><tbody>'+
      '<tr><td>一个周期 T、峰值和峰峰值</td><td>基频 f = 1/T，各分量叠加决定峰值</td></tr>'+
      '<tr><td>电容充放电需要时间</td><td>在 RC 低通中，高频成分受到更多衰减</td></tr>'+
      '<tr><td>上升沿和下降沿变缓</td><td>维持陡峭边沿的高次谐波被削弱</td></tr>'+
      '<tr><td>过零点偏移，出现延迟</td><td>各频率的相位发生变化，单频相位差对应时间差</td></tr>'+
      '<tr><td>跳变处出现过冲和振铃</td><td>本例截断有限项造成边沿起伏，真实电路还可能因谐振而振铃</td></tr>'+
      '<tr><td>削顶、失真，形状发生变化</td><td>非线性削顶会产生新的谐波。线性滤波也能改变已有分量的比例和相位</td></tr>'+
      '</tbody></table><p>试着按“接入低通”。截止频率指一阶 RC 低通的输出幅度降到低频幅度约 70.7% 时的频率。它没有把高频一刀切掉。把截止频率调到 1 kHz 后，1 kHz 这一项还能保留约 70.7%，9 kHz 那一项只剩约 11.0%。</p></div>';
    const strip=root.querySelector('#partials');
    const list=study.querySelector('#partRows');
    const quick=root.querySelectorAll('[data-mode]');
    let current;
    quick.forEach((btn,i)=>btn.onclick=()=>change({f:1000,fc:2000,mute:0,...modes[i][1]}));
    function update(p,data){
      current=p;
      quick.forEach((btn,i)=>{
        const on=Object.entries(modes[i][1]).every(([k,v])=>p[k]===v)&&p.f===1000&&!p.mute;
        btn.setAttribute('aria-pressed',String(on));
      });
      const spec=data.plots[1];
      const n=Math.max(5,p.count);
      const name=i=>i===0?'基波':(2*i+1)+' 次';
      if(strip.children.length!==n){
        strip.innerHTML=Array.from({length:n},(_,i)=>'<button data-part="'+i+'">'+name(i)+'</button>').join('');
      }
      Array.from(strip.children).forEach((btn,i)=>{
        btn.setAttribute('aria-pressed',String(spec.values[i]>0));
        btn.onclick=()=>{
          // 从单项模式点选更高的谐波时只打开这一项，保留中间各项的关闭状态。
          if(i>=current.count){
            let mask=current.mute;
            for(let k=current.count;k<i;k++)mask|=1<<k;
            change({count:i+1,mute:mask&~(1<<i)});
          }else change({mute:current.mute^(1<<i)});
        };
      });
      list.innerHTML='<div class="part-head"><span>频率</span><span>波形</span><span>理想峰值</span><span>当前峰值</span></div>'+
        Array.from({length:n},(_,i)=>{
          const k=2*i+1, phase=p.filter?-Math.atan(k*p.f/p.fc):0;
          const wave=Array.from({length:181},(_,s)=>(s?'L':'M')+s+' '+(16-12*Math.sin(2*Math.PI*k*s/180+phase)).toFixed(2)).join('');
          return '<div class="part-line '+(spec.values[i]?'':'muted')+'"><span>'+spec.labels[i]+' kHz</span>'+
            '<svg viewBox="0 0 180 32" aria-hidden="true"><path d="'+wave+'"/></svg>'+
            '<span>'+spec.base[i].toFixed(3)+' V</span><span>'+(spec.values[i]?spec.values[i].toFixed(3)+' V':'已关')+'</span></div>';
        }).join('');
    }
    return update;
  }
  globalThis.HardwareCourse={chapters,pathTable,signalChain,harmonicPanel};
})();
