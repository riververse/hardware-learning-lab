/* 算例读图台。图中每个刻度由相同的教学条件计算，时间回放仅放慢过程，
 * 不读取主实验的参数，不修改学习记录。所有 SVG 内容均来自下方固定模型。 */
(() => {
  'use strict';
  const amber='#ffbf74',mint='#6af0d8',white='#f3fcff',dim='#b1c9d1';
  const turn=2*Math.PI;
  const text=(x,y,label,color=white,anchor='start')=>
    '<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="'+anchor+'">'+label+'</text>';
  const line=(path,color=dim,width=1,dash='')=>
    '<path d="'+path+'" stroke="'+color+'" stroke-width="'+width+'" fill="none" stroke-dasharray="'+dash+'"/>';
  const dot=(x,y,color,r=4)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
  const rect=(x,y,w,h,color)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+color+'"/>';
  const fixed=(x,n=2)=>Number(x.toFixed(n)).toFixed(n);

  // 两条曲线共享同一个横轴。纵坐标在各题里按实际物理量或注明的参考值缩放。
  function graph(guide,labels,series,read,mid=.5,extra=''){
    const x=t=>14+288*t;
    let base=text(14,20,labels[0],amber)+text(302,20,labels[1],mint,'end')+extra;
    for(let i=0;i<=6;i++)base+=line('M'+x(i/6)+' 32v96','#34545c');
    for(let y=32;y<=128;y+=24)base+=line('M14 '+y+'h288',y===80?'#66858c':'#34545c');
    series.forEach((fn,j)=>{
      const coords=Array.from({length:289},(_,i)=>[14+i,fixed(fn(i/288))].join(','));
      base+=line('M'+coords.join('L'),j?mint:amber,j?2.5:2,j?'':'4 3');
    });
    return {guide,base,mid,axis:true,frame(t){
      const value=read(t);
      const marks=series.map((fn,j)=>dot(x(t),fn(t),j?mint:amber,j?3.5:5)).join('');
      return [line('M'+x(t)+' 30v100',white)+marks+text(158,150,value,white,'middle'),value];
    }};
  }

  // 测量仪和前级组成分压。滑动改变输入比例，保留有无下臂的接线差别。
  function meter(branch,k){
    const source=branch?3.3:1;
    const load=branch?(k?5:10):(k?1000:10);
    const ratio=load/(load+10);
    const resistor='M50 63h12l5 -8 10 16 10 -16 10 16 5 -8H'+(branch?222:154);
    let base=line(resistor,amber,2)+text(82,43,'10 kΩ',amber,'middle')
      +line('M27 45v18h23M27 91v37H'+(branch?268:154)+'M9 45h36M17 91h20',dim,2)
      +dot(154,63,mint)+line('M154 63v15',mint,2)
      +line('M154 78v6l-7 4 14 8 -14 8 7 4v20',mint,2)
      +text(137,100,branch||!k?'10 kΩ':'1 MΩ',mint,'end')+text(27,79,'电源',white,'middle')
      +text(242,43,branch?(k?'接入测量仪':'测量仪断开'):'接收端',dim,'middle');
    if(branch){
      base+=line('M222 63h46v10M268 88v6l-7 4 14 8 -7 4v18',dim,2)
        +line(k?'M268 73v15':'M268 73l-12 11',k?mint:dim,2)+text(249,112,'10 kΩ',dim,'end');
    }
    return {base,mid:1,guide:branch?'把电源从零调到 3.3 V，再接入测量仪。留意中点的电压，以及上方电阻里多出的电流。':'拖动改变电源电压，观察绿色端口。输入电阻越大，同样输入下越少电压损失在前面的 10 kΩ 上。',
      frame(t){
        const v=source*t, out=v*ratio;
        const value='电源 '+fixed(v)+' V　电流 '+fixed(v*1000/(10+load),1)+' μA';
        return [text(158,21,'端口 '+fixed(out)+' V',mint,'middle')+
          rect(156,68,62*out/source,5,mint)+text(158,150,value,white,'middle'),value+'，端口 '+fixed(out)+' V'];
      }};
  }

  // 样点为离散的时刻，运动过程仅用作解释。两种转法按同一方向约定画出。
  function wheel(k){
    const step=k?7/16:7/8;
    const wrap=k?step:step-1;
    const point=(x,t,r)=>[x+Math.sin(t*turn)*r,80-Math.cos(t*turn)*r];
    let base=text(81,20,'连续转动',amber,'middle')+text(235,20,'取最短转向',mint,'middle');
    for(const x of [81,235]){
      base+='<circle cx="'+x+'" cy="80" r="43" fill="#0e2932" stroke="#5b7b85"/>';
      for(let i=0;i<16;i++)base+=dot(...point(x,i/16,43),dim,i%4?1.3:2.5);
      for(let n=0;n<=4;n++)base+=dot(...point(x,n*step,43),white,3);
    }
    return {base,mid:.25,guide:k?'白点是五次采样的落点。每次向前走 7/16 圈，不到半圈。看同一对落点，最短转向和实际转向一致。':'看两个指针从十二点出发。左边顺时针走了大半圈，右边只回退一小段。每次碰到白点时，两边记录的位置完全相同。',
      frame(t){
        let html='';
        for(const [x,angle,c] of [[81,t*4*step,amber],[235,t*4*wrap,mint]]){
          const end=point(x,angle,43);
          html+=line('M'+x+' 80L'+end.join(' '),c,3)+dot(x,80,c)+dot(...end,c,5);
        }
        const value='相隔 '+fixed(t*4,1)+' 个采样周期';
        return [html+text(158,150,value,white,'middle'),value];
      }};
  }

  function chip(k){
    const base=text(18,21,'去耦电容',amber)+text(290,21,'芯片',mint,'end')
      +line('M64 69v-23h155M64 88v23h155','#90adac',6)
      +line('M44 69h40M44 88h40',amber,5)
      +line('M64 46h155M219 111H64',mint,2)
      +rect(216,33,80,94,'#476771')+rect(220,37,72,86,'#0e2530')
      +dot(231,48,dim,3)+text(256,85,'20 mA',white,'middle')
      +text(138,73,'电压下降',dim,'middle');
    return {base,mid:1,guide:'把时间拉回起点，看电容向芯片短时供电。两次移出的电荷相同，换大电容后电压下降得更慢。光点只示意电流方向。',
      frame(t){
        const drop=t*(k?2:20), value=fixed(t*100,0)+' ns　已移出 '+fixed(t*2,1)+' nC';
        return [dot(64+t*152,46,white)+dot(216-t*152,111,white)
          +text(138,96,fixed(drop,1)+' mV',amber,'middle')+text(158,150,value,white,'middle'),value+'，下降 '+fixed(drop,1)+' mV'];
      }};
  }

  function scene(id,k){
    const sin=t=>Math.sin(turn*t);
    const volts=(a,b)=>fixed(a)+' V　/　'+fixed(b)+' V';
    switch(id){
      case 'components':case 'divider': return meter(id==='divider',k);
      case 'board':return chip(k);
      case 'sampling':return wheel(k);
      case 'chain':{
        const w=(k?2000:100)/305;
        const output=t=>sin(t-Math.atan(w)/turn)/Math.hypot(1,w);
        const peak=.25+Math.atan(w)/turn;
        return graph('横向拖动白线，读数随它移动。此图只画一周期。橙色虚线到顶时，绿色实线还在爬升。把白线移到绿色小三角，看输出最高能到输入峰值的百分之几。',['输入 / 原峰值','输出 / 原峰值'],
          [t=>80-44*sin(t),t=>80-44*output(t)],
          t=>fixed((k ? .5 : 10)*t,2)+' ms　'+fixed(100*sin(t),1)+'%　/　'+fixed(100*output(t),1)+'%',.25,
          '<path d="M'+(14+288*peak)+' 35l-5 -7h10z" fill="'+mint+'"/>');
      }
      case 'basics':case 'noise':{
        const cap=id==='basics',duration=cap?(k ? .1 : 1):(k?40:10);
        const end=duration/(cap?1.25:50);
        const level=t=>Math.min(t/end,1);
        const peak=cap?(k?1:.1):(k?32:128);
        const slope=t=>t<end?peak:0;
        return graph(cap?'绿线越高，电荷来得越快。把电压升到同样高度，绿色脉冲变窄又变高，面积保持不变。':'橙线顶端是稳定的 80 mA。看边沿结束的那一刻，电流还在流，绿色的电感压降已回到零。',
          cap?['电压 · 满格 1 V','电流 · 满格 1 mA']:['电流 · 80 mA','压降 · 128 mV'],
          [t=>128-96*level(t),t=>128-96*slope(t)/(cap?1:128)],
          t=>cap?fixed(t*1.25)+' ms　'+fixed(level(t))+' V　'+fixed(slope(t),1)+' mA':
            fixed(t*50,1)+' ns　'+fixed(level(t)*80,1)+' mA　'+slope(t)+' mV',end/2);
      }
      case 'rc':case 'impedance':case 'passive':{
        const rc=id==='rc',res=id==='passive';
        const peak=rc?Math.SQRT1_2:res?(k?1:2):1;
        const a=t=>peak*sin(t+(rc ? .125 : res ? .25 : 0));
        const b=t=>(res?-a(t):peak*(rc?1:k ? .09947 : .9947)*sin(t-(rc ? .125 : .25)));
        const scale=res?21:44;
        const guide=rc?'从橙色最高点拖到绿色最高点。中间两线相交时，每路都只有 0.50 V，两项相加恰好是输入的峰值。':
          res?'把游标停在电容电压的最高点。这时电感电压刚好在最低点。无论滑到哪一刻，两项相加都为零。':
          '固定串联电流峰值为 1 mA，横向各画一个周期。频率升高十倍，电阻两端的峰值不变，电容两端的峰值缩到原来的十分之一。';
        return graph(guide,[res?'电感电压':'电阻电压','电容电压'],
          [t=>80-scale*a(t),t=>80-scale*b(t)],t=>volts(a(t),b(t)),rc&&!k ? .125 : rc ? .25 : .5);
      }
      case 'path':{
        const a=t=>3.3*(k?sin(t*2):1),b=t=>a(t)/3;
        return graph(k?'只比较幅度，暂不画相位差。把输入变慢，检查输出是否能恢复。若能恢复，应查看不同频率的放大倍数。':'先让输入保持不动，再看输出。一直低于输入时，画出每条分流路径，比换一个更快的器件更有用。',['源端','观察点'],
          [t=>80-13*a(t),t=>80-13*b(t)],t=>volts(a(t),b(t)),.125);
      }
      case 'problem':case 'storage':{
        const charge=id==='problem'||!k;
        const ms=id==='problem'?(k?5:1):1;
        const v=t=>3.3*(charge?1-Math.exp(-ms*t):Math.exp(-ms*t));
        return graph('橙色虚线是最终电压。往右拖动，绿线越来越接近它。两线之间的距离就是此刻离目标还差多少。',['目标 '+(charge?'3.3':'0')+' V','电容两端'],
          [()=>charge?32:128,t=>128-96*v(t)/3.3],
          t=>fixed(t*ms)+' ms　'+fixed(v(t),3)+' V　差 '+fixed(3300*Math.exp(-ms*t),0)+' mV',1);
      }
      case 'harmonics':{
        const wave=(n,t)=>sin(n*t-Math.atan(k*n/2)/turn)/Math.hypot(1,k*n/2)/n;
        return graph('让基波原峰值为 1，橙线是基波，绿线是再加一项后的形状。沿一个周期拖动，看看三次谐波在哪里抬高波形，在哪里把它压低。',['基波','基波 + 三次'],
          [t=>80-43*wave(1,t),t=>80-43*(wave(1,t)+wave(3,t))],
          t=>'基波 '+fixed(wave(1,t))+'　三次 '+fixed(wave(3,t))+'　和 '+fixed(wave(1,t)+wave(3,t)),.25);
      }
      case 'opamp':{
        const wanted=t=>1.65+(k?2:1)*sin(t);
        const actual=t=>Math.max(0,Math.min(3.3,wanted(t)));
        return graph('两条水平线是输出上下限。放大四倍时，把游标从峰顶往两边拖，绿线沿着上限走平，这一截波形的细节已经丢了。',['理想输出','限幅后'],
          [t=>80-22*(wanted(t)-1.65),t=>80-22*(actual(t)-1.65)],
          t=>volts(wanted(t),actual(t)),.25,line('M14 43.7h288M14 116.3h288',dim,1.5));
      }
      case 'bode':{
        const ratio=t=>2*t;
        const gain=t=>1/Math.hypot(1-ratio(t)**2,ratio(t)/(k?1:.707));
        return graph('从左向右提高频率。中间竖线代表固有频率。找到绿线和橙色虚线的交点，改变 Q，再看它有没有离开中间位置。',['截止参考 0.707','输出 / 输入'],
          [()=>128-76*Math.SQRT1_2,t=>128-76*gain(t)],
          t=>'固有频率的 '+fixed(ratio(t))+' 倍　增益 '+fixed(gain(t),3),.5,line('M158 32v96',dim,2));
      }
    }
  }

  /** 创建固定算例的动态插图。传入课程 id，返回容器和条件切换函数。
   * 每次切换先停回放，然后定位最有解释力的时刻。只在主动播放时更新，
   * 不抢走读者的游标，偏好减少动态效果时提供手动步进。 */
  window.createCircuitScene=id=>{
    const wrap=document.createElement('div');
    wrap.className='calc-scene';
    wrap.innerHTML='<div class="calc-display"><svg viewBox="0 0 316 164" aria-hidden="true"><g></g><g></g></svg>'+
      '<div class="calc-scrub"><button type="button"></button><input type="range" min="0" max="1200" step="1" aria-label="拖动读图"></div></div><p></p>';
    const [base,overlay]=wrap.querySelectorAll('g');
    const svg=wrap.querySelector('svg');
    const input=wrap.querySelector('input'),play=wrap.querySelector('button');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let model,handle;
    function draw(t){
      const [html,label]=model.frame(t);
      overlay.innerHTML=html;
      input.value=Math.round(t*1200);
      input.style.setProperty('--pct',(100*t)+'%');
      input.setAttribute('aria-valuetext',label);
    }
    function stop(){
      cancelAnimationFrame(handle);
      handle=0;
      play.textContent=reduce.matches?'步进':'回放';
    }
    play.onclick=()=>{
      if(handle){stop();return}
      if(reduce.matches){draw(input.valueAsNumber===1200?0:Math.min(1,input.valueAsNumber/1200+.05));return}
      const start=performance.now();
      function tick(now){
        if(!wrap.isConnected||!wrap.getClientRects().length||reduce.matches){stop();return}
        const t=Math.min(1,Math.max(0,(now-start)/5200));
        draw(t);
        if(t<1)handle=requestAnimationFrame(tick);
        else stop();
      }
      play.textContent='暂停';
      handle=requestAnimationFrame(tick);
    };
    input.oninput=()=>{stop();draw(input.valueAsNumber/1200)};
    // 仅对以横轴读数的波形开放直接拖动，垂直滑动仍交由浏览器滚动页面。
    const scrub=e=>{
      const bounds=svg.getBoundingClientRect();
      const x=(e.clientX-bounds.left)*316/bounds.width;
      stop();
      draw(Math.min(1,Math.max(0,(x-14)/288)));
    };
    svg.onpointerdown=e=>{
      if(!model.axis||e.button!==0||!e.isPrimary)return;
      svg.setPointerCapture(e.pointerId);
      scrub(e);
    };
    svg.onpointermove=e=>{
      if(model.axis&&svg.hasPointerCapture(e.pointerId))scrub(e);
    };
    return {wrap,show(k){
      stop();
      model=scene(id,k);
      svg.classList.toggle('read-axis',!!model.axis);
      base.innerHTML=model.base;
      wrap.querySelector('p').textContent=model.guide;
      draw(model.mid);
    }};
  };
})();
