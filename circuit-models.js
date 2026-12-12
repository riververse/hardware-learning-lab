/**
 * 九个实验的无状态计算模型。参数面板使用标明的工程单位，内部按 SI 换算。
 * 每个 solve(p) 同时返回曲线、测量值和物理解释，保证拖动时图文使用同一组数据。
 * 曲线使用物理量坐标，屏幕缩放和读数由视图处理。
 */
(() => {
  'use strict';
  const pi = Math.PI, tau = 2*pi;
  const {sin, exp, hypot, sqrt, log10, atan, atan2} = Math;
  const fmt = (x, digits=2) => String(+x.toFixed(digits)).replace('-', '−');
  const hz = x => x >= 1000 ? fmt(x/1000,3)+' kHz' : fmt(x,2)+' Hz';
  const time = x => x >= .001 ? fmt(x*1000,3)+' ms' : fmt(x*1e6,3)+' μs';
  const db = x => 20*log10(x);
  const deg = x => fmt(x*180/pi,1)+'°';
  const clamp = (x,a,b) => Math.max(a, Math.min(b,x));
  const samples = (n,fn) => Array.from({length:n+1},(_,i)=>fn(i/n));
  const range = (label,key,min,max,step,unit,show) => ({label,key,min,max,step,unit,show});
  const choice = (label,key,options,values) => ({label,key,options,values});
  const freq = (max=10000) => range('信号频率','f',100,max,100,hz);
  const line = (name,fn,style='out',count=540) => ({name,style,pts:samples(count,u=>[u,fn(u)])});
  const plot = (title,unit,xLabel,span,y,series,extra={}) => ({title,unit,xLabel,span,y,series,...extra});
  const volts = (title,x,span,y,series,extra) => plot(title,'V',x,span,y,series,extra);
  const bars = (title,unit,labels,values,top,extra={}) => ({title,unit,labels,values,top,...extra});
  const result = (plots,metrics,insight) => ({plots,metrics,insight});

  // 频率响应按十倍频程等距取样。额外插入选定频率，以便光标处的读数与计算吻合。
  function sweep(title,unit,fn,lo,hi,y,at,style='out',ref) {
    const decades = log10(hi/lo);
    const toX = f=>log10(f/lo)/decades;
    const toF = u=>lo*10**(u*decades);
    const data = line('',u=>fn(toF(u)),style,660);
    data.pts.push([toX(at),fn(at)]);
    data.pts.sort((a,b)=>a[0]-b[0]);
    return plot(title,unit,'Hz',hi,y,[data],{lo,decades,mark:toX(at),ref});
  }
  function waves(f,gain,phase,limit=1.25) {
    return volts('时域波形','ms',2000/f,[-limit,limit],[
      line('输入',u=>sin(2*tau*u),'in'),line('输出',u=>gain*sin(2*tau*u+phase))
    ]);
  }
  function second(x,q) {
    const a=1-x*x,b=x/q;
    return [1/hypot(a,b),-atan2(b,a)];
  }
  // 解 |H|²=1/2 的正根，不能把任意 Q 下的固有频率都当作截止频率。
  function halfPower(q) {
    const a=1/(q*q)-2;
    return sqrt((sqrt(a*a+4)-a)/2);
  }
  const models = {
    divider:{
      name:'电阻分压与负载',
      defaults:{r1:10,r2:10,load:10},
      controls:[
        range('上臂电阻 R₁','r1',1,50,1,'kΩ'), range('下臂电阻 R₂','r2',1,50,1,'kΩ'),
        choice('负载电阻','load',['断开','5 kΩ','10 kΩ','50 kΩ'],[0,5,10,50])
      ],
      solve({r1,r2,load}){
        const lower=load ? 1/(1/r2+1/load) : r2;
        const g=lower/(r1+lower), g0=r2/(r1+r2);
        const v=3.3*g, i=(3.3-v)*1000/r1;
        return result([
          volts('分压特性','输入 V',3.3,[0,3.3],[
            line('空载',u=>3.3*u*g0,'in'),line('当前输出',u=>3.3*u*g)
          ],{mark:1}),
          bars('支路电流 · 输入 3.3 V','μA',['流入上臂','流出下臂','流向负载'],[i,v*1000/r2,load?v*1000/load:0],i*1.3)
        ],[['节点电压',fmt(v,3)+' V'],['上臂电流',fmt(i,1)+' μA'],['等效下臂',fmt(lower)+' kΩ']],
        load?'下臂与负载并联，节点电压从 '+fmt(3.3*g0,3)+' V 降到 '+fmt(v,3)+' V。比较下方三根柱子，两条支路流出的电流之和恰好等于上臂电流。':
          '空载时两条线重叠，电流只经过 R₁ 和 R₂。接入负载后，看看下臂电阻不变时，节点电压为何仍会下降。');
      }
    },
    storage:{
      name:'储能与时间常数',
      defaults:{mode:0,r:10,c:100,rl:100,l:10},
      controls:[
        choice('储能元件','mode',['RC 电容','RL 电感']),
        range('串联电阻 R','r',1,30,1,'kΩ',p=>!p.mode),range('电容 C','c',10,200,10,'nF',p=>!p.mode),
        range('串联电阻 R','rl',20,300,10,'Ω',p=>p.mode),range('电感 L','l',1,40,1,'mH',p=>p.mode)
      ],
      solve({mode,r,c,rl,l}){
        const t=mode?l*.001/rl:r*c*1e-6, max=mode?3300/rl:3.3;
        const unit=mode?'mA':'V', scale=mode?1e6:1000;
        const name=mode?'电感电流':'电容电压';
        const response=up=>plot(up?'阶跃上升':'断开激励后衰减',unit,mode?'μs':'ms',t*scale*5,[0,max*1.12],[
          line(name,u=>max*(up?1-exp(-5*u):exp(-5*u)),up?'out':'input')
        ],{mark:.2,ref:max*(up?1-exp(-1):exp(-1)),ticks:5});
        return result([response(true),response(false)],
          [['时间常数 τ',time(t)],['10% → 90%',time(t*Math.log(9))],['稳态'+(mode?'电流':'电压'),fmt(max)+' '+unit]],
          '输入从 0 跳到 3.3 V，经过 '+time(t)+'，'+name+' 升到 '+fmt(.63212056*max,3)+' '+unit+'。下图从稳态将电源置零并保留放电回路。两图横轴都跟随 τ 缩放，请比较时间刻度。');
      }
    },
    harmonics:{
      name:'谐波合成与低通滤波',
      defaults:{f:1000,count:5,filter:0,fc:2000,mute:0},
      controls:[
        range('基波频率','f',100,3000,100,hz),
        range('候选谐波数','count',1,10,1,'项'),
        {label:'RC 低通滤波',key:'filter',toggle:true},
        {...range('截止频率','fc',100,15000,100,hz),disabled:p=>!p.filter}
      ],
      solve({f,count,filter,fc,mute=0}){
        const n=Array.from({length:10},(_,i)=>2*i+1);
        const amps=n.map(k=>4/(pi*k));
        const gain=n.map(k=>filter?1/hypot(1,k*f/fc):1);
        const phases=n.map(k=>filter?-atan(k*f/fc):0);
        // 位掩码记录单独静音的谐波。保留候选上限，便于随时重新加入某一项。
        const out=amps.map((a,i)=>i<count&&!(mute&(1<<i))?a*gain[i]:0);
        const used=n.filter((k,i)=>out[i]>0);
        const highest=used.at(-1)||0;
        const sum=u=>out.reduce((s,a,i)=>s+a*sin(tau*2*n[i]*u+phases[i]),0);
        const target={name:'理想方波',style:'in',pts:[[0,1],[.25,1],[.25,-1],[.5,-1],[.5,1],[.75,1],[.75,-1],[1,-1]]};
        const spectrum=bars('频域 · 幅度谱','V',n.map(k=>fmt(k*f/1000,1)),out,1.5,
          {base:amps,xLabel:'kHz',selectable:true,count,caption:'点选频率，保留到该次谐波'});
        const phase=phases[0];
        const waveform=line(filter?'滤波输出':'合成波',sum,'out',1200);
        const limit=Math.max(1.5,Math.ceil(2*Math.max(...waveform.pts.map(t=>Math.abs(t[1]))))/2);
        const custom=!used.length?'当前分量全都关闭了，只有零电平。重新加入基波，观察一条正弦波从哪里出现。':
          '保留 '+used.map(k=>k===1?'基波':'第 '+k+' 次').join('、')+'。'+(used.length===1?'单独看这一项，它是正弦波。':'波形由这些分量逐点相加。')+(filter?'低通后，最高一项的幅度保留 '+fmt(gain[(highest-1)/2]*100,1)+'%。':'');
        const contrast=count>1?'第 '+n[count-1]+' 次谐波剩 '+fmt(gain[count-1]*100,1)+'%。':'加回高次分量，比较它们的衰减。';
        const change=filter?'低通后，基波幅度剩 '+fmt(gain[0]*100,1)+'%。'+contrast+'基波相位为 '+deg(phase)+'，对应滞后 '+time(-phase/(tau*f))+'。':
          count===1?'只保留基波时，合成波是正弦波。它的峰值约 1.27 V，比目标方波的 1 V 还高。试着加回第 3 次谐波，看看波顶怎么变。':
          '现在把 '+count+' 条正弦波加在一起，最高到第 '+n[count-1]+' 次谐波。继续加项，边沿会更陡，跳变附近的起伏会更窄。打开低通，观察高频分量怎样衰减。';
        return result([volts('时域 · 波形','ms',2000/f,[-limit,limit],[target,waveform]),spectrum],
          [['基波周期',time(1/f)],['最高频率',highest?hz(highest*f):'无'],['基波峰值',fmt(out[0],3)+' V']],mute?custom:change);
      }
    },
    impedance:{
      name:'阻抗与交流分压',
      defaults:{mode:0,probe:0,f:1000,r:1000,c:160,l:100},
      controls:[choice('串联电路','mode',['RC','RL']),{...choice('输出测点','probe',['储能元件','电阻 R']),names:p=>[p.mode?'电感 L':'电容 C','电阻 R']},
        freq(20000),range('电阻 R','r',100,3000,100,'Ω'),range('电容 C','c',10,500,10,'nF',p=>!p.mode),range('电感 L','l',5,200,5,'mH',p=>p.mode)],
      solve({mode,probe,f,r,c,l}){
        const fc=mode?r/(tau*l*.001):1e9/(tau*r*c), high=mode!==probe;
        const x=f/fc,g=(high?x:1)/hypot(1,x),phase=(high?pi/2:0)-atan(x);
        const react=mode?tau*f*l*.001:1e9/(tau*f*c);
        return result([waves(f,g,phase),sweep('幅频响应','dB',v=>db((high?v/fc:1)/hypot(1,v/fc)),10,1e6,[-90,6],f,'out',-3.01)],
          [[mode?'感抗':'容抗',fmt(react,1)+' Ω'],['幅度比',fmt(g,3)],['相位差',deg(phase)]],
          '当前取'+(probe?'电阻':mode?'电感':'电容')+'两端的电压，呈'+(high?'高通':'低通')+'特性。截止频率约 '+hz(fc)+'。正弦输出'+(high?'超前':'滞后')+'输入 '+time(Math.abs(phase)/(tau*f))+'，换个测点再比较。');
      }
    },
    passive:{
      name:'无源滤波与谐振',
      defaults:{mode:3,f:15900,r:50,c:100,l:1},
      controls:[choice('低通电路','mode',['RC','RL','LC','RLC']),freq(50000),
        range('总串联电阻 R','r',10,300,5,'Ω',p=>p.mode!==2),
        range('电感 L','l',.5,5,.5,'mH',p=>p.mode!==0),
        range('电容 C','c',20,300,10,'nF',p=>p.mode!==1)],
      solve({mode,f,r,c,l}){
        const L=l*.001, C=c*1e-9, R=mode===2?10:r;
        const f0=mode===0?1/(tau*R*C):mode===1?R/(tau*L):1/(tau*sqrt(L*C));
        const q=sqrt(L/C)/R;
        const h=v=>mode>=2?second(v/f0,q):[1/hypot(1,v/f0),-atan(v/f0)];
        const [g,phase]=h(f);
        const fc=f0*(mode>=2?halfPower(q):1);
        return result([waves(f,g,phase,Math.max(1.2,g*1.15)),sweep('幅频响应','dB',v=>db(h(v)[0]),10,1e6,[-100,40],f,'out',-3.01)],
          [['截止频率',hz(fc)],['电压增益',fmt(g,3)+' 倍'],[mode>=2?'品质因数 Q':'相位差',mode>=2?fmt(q):deg(phase)]],
          mode>=2?(mode===2?'LC 保留 10 Ω 串联损耗，防止理想谐振发散。':'')+'在 '+hz(f0)+' 谐振处，电容两端电压为输入的 '+fmt(q)+' 倍。'+(q>Math.SQRT1_2?'幅度峰值出现在 '+hz(f0*sqrt(1-.5/(q*q)))+'。':'此时阻尼较强，幅频曲线没有凸峰。'):
          '一阶低通在 '+hz(fc)+' 输出约为低频幅度的 70.7%。在远高于截止频率的区域，频率每增加十倍，幅度约降为十分之一。');
      }
    },
    opamp:{
      name:'运放与负反馈',
      defaults:{buffer:0,gain:4,amp:1,rs:1,load:10000},
      controls:[choice('负反馈方式','buffer',['同相放大','电压跟随']),
        range('闭环增益','gain',1,8,.5,'倍',p=>!p.buffer),
        range('信号源峰峰值','amp',.2,2,.1,'V'),
        choice('信号源内阻','rs',['1 kΩ','100 kΩ','1 MΩ'],[1,100,1000]),
        choice('负载电阻','load',['100 Ω','1 kΩ','10 kΩ'],[100,1000,10000])],
      solve({buffer,gain,amp,rs,load}){
        const g=buffer?1:gain, a=amp/2*1000/(rs+1000), k=load/(load+10);
        const v=u=>1.65+g*a*sin(2*tau*u);
        const ac=g*a, clip=ac>1.65, m=Math.max(2,ac*1.12);
        const actual=u=>clamp(v(u),0,3.3)*k;
        return result([volts('输入与负载输出','ms',2,[0,3.5],[line('输入端',u=>1.65+a*sin(2*tau*u),'in'),line('负载端',actual)]),
          volts('限幅与负载效应','ms',2,[1.65-m,1.65+m],[line('理想放大',v,'in'),line('实际模型',actual)],{ref:3.3})],
          [['输入端峰峰值',fmt(2*a,3)+' V'],['输出峰峰值',fmt(Math.min(2*ac,3.3)*k,3)+' V'],['削顶',clip?'出现':'未出现']],
          '1 kHz 信号以 1.65 V 为中心。输入电阻 1 MΩ，限幅前需要 '+fmt(1.65-ac)+' 至 '+fmt(1.65+ac)+' V。'+
          (clip?'超出 0 至 3.3 V 的部分被削平。':'输出尚在电源轨内。')+'闭环输出电阻简化为 10 Ω，忽略带宽和电流限制。');
      }
    },
    bode:{
      name:'波特图与二阶低通',
      defaults:{f0:1000,q:.707,f:1000},
      controls:[
        range('固有频率 f₀','f0',200,5000,100,hz),
        range('品质因数 Q','q',.4,2,.001,''),
        choice('典型 Q 值','q',['0.5','0.707','1','2'],[.5,.707,1,2]),freq(20000)
      ],
      solve({f0,q,f}){
        const h=v=>second(v/f0,q);
        const [g,phase]=h(f);
        const c=1e9/(tau*f0*1e4);
        return result([sweep('幅频响应','dB',v=>db(h(v)[0]),10,1e5,[-110,10],f,'out',db(Math.SQRT1_2)),
          sweep('相频响应','°',v=>h(v)[1]*180/pi,10,1e5,[-180,0],f,'input',-90)],
          [['−3 dB 频率',hz(f0*halfPower(q))],['当前增益',fmt(db(g))+' dB'],['当前相位',deg(phase)]],
          '两只电阻均取 10 kΩ，理想单位增益电路可选反馈电容 C₁ ≈ '+fmt(2*q*c,3)+' nF、对地电容 C₂ ≈ '+fmt(c/(2*q),3)+' nF。在 f₀ 处增益为 '+fmt(db(q))+' dB，相位恒为 −90°。');
      }
    },
    sampling:{
      name:'采样、保持与混叠',
      defaults:{f:7000,fs:8000,bits:8},
      controls:[freq(11000),range('采样率','fs',4000,24000,1000,x=>fmt(x/1000)+' kS/s'),range('量化位数','bits',3,12,1,'位')],
      solve({f,fs,bits}){
        const alias=f-Math.round(f/fs)*fs, levels=2**bits-1;
        const quant=x=>Math.round(x*levels/3.3)*3.3/levels;
        const wave=(freq,u)=>1.65+1.5*sin(tau*freq*u*16/fs);
        // 让两幅图都覆盖 16 个采样间隔。舍入到最近的端点码，半码按向上处理。
        const pts=samples(16,u=>[u,quant(+wave(f,u).toFixed(10))]);
        const stair=pts.flatMap(([u,v],i)=>i?[[u,pts[i-1][1]],[u,v]]:[[u,v]]);
        const dots={name:'量化点',style:'dots',pts};
        const span=16000/fs;
        const ambiguous=Math.abs(alias)===fs/2 || !alias;
        return result([volts('采样前后','ms',span,[0,3.5],[line('原信号',u=>wave(f,u),'input',2000),dots]),
          volts('重建与保持','ms',span,[0,3.5],[line(ambiguous?'直流参考':'折叠频率',u=>ambiguous?1.65:wave(alias,u),'in',720),{name:'保持输出',style:'out',pts:stair}])],
          [['采样间隔',time(1/fs)],['折叠频率',hz(Math.abs(alias))],['量化间距',fmt(3300/levels,3)+' mV']],
          (ambiguous?'本例正弦从零相位开始，采样点都落在中线，无法从这些点恢复振幅。':f>fs/2?'信号越过采样率的一半，另一条 '+hz(Math.abs(alias))+' 的正弦波也穿过同一组未量化采样点。':'当前满足单音采样条件，调高频率越过 '+hz(fs/2)+'，再看两幅图。')+'模型把 0 到 3.3 V 等分为 '+levels+' 个间隔，数模转换器保持每次的量化电压。');
      }
    },
    noise:{
      name:'回流、噪声与去耦',
      defaults:{layout:1,cap:0,rise:10,amp:80},
      controls:[choice('回流路径','layout',['短回路','长回路']),
        choice('就近去耦','cap',['无','10 nF','100 nF','1 μF'],[0,10,100,1000]),
        range('上升与下降时间','rise',5,50,5,'ns'),range('脉冲电流','amp',10,150,10,'mA')],
      solve({layout,cap,rise,amp}){
        const R=layout?.16:.04, L=layout?16:2, C=cap;
        const pulse=t=>amp*clamp(Math.min((t-40)/rise,(300+rise-t)/rise),0,1);
        const slope=t=>t>=40&&t<40+rise?amp/rise:t>=300&&t<300+rise?-amp/rise:0;
        const raw=t=>R*pulse(t)+L*slope(t);
        // 以 ns、nH、nF、mA、mV 为一组相容单位。电容两端压降 d 和线路电流 i 满足
        // L di/dt = d − Ri，C dd/dt = i负载 − i。用显式中点法分步积分，C=0 直接用解析式。
        let i=0,d=0,peak=0,limit=0;
        const pts=[],ground=[],base=[];
        for(let j=0;j<=5000;j++){
          const t=j*.1, before=raw(t), now=C?d:before;
          peak=Math.max(peak,now);
          limit=Math.max(limit,Math.abs(before),Math.abs(now));
          if(j%5===0){
            pts.push([t/500,now]);
            ground.push([t/500,now/2]);
            base.push([t/500,before]);
          }
          if(C){
            const midI=i+.05*(d-R*i)/L, midD=d+.05*(pulse(t)-i)/C;
            i+=.1*(midD-R*midI)/L;
            d+=.1*(pulse(t+.05)-midI)/C;
          }
        }
        const span=limit*1.15;
        return result([plot('芯片供电压降','mV','ns',500,[-span,span],[
          {name:'无去耦',style:'in',pts:base},{name:'当前',style:'out',pts}]),
          plot('共地电位变化','mV','ns',500,[-span/2,span/2],[{name:'本地地相对源地',style:'input',pts:ground}])],
          [['最大压降',fmt(peak,1)+' mV'],['回路电感',L+' nH'],['回路电阻',fmt(R)+' Ω']],
          '40 ns 开始增加负载，300 ns 开始回落。供电线和回流线各占一半阻抗，负压降表示电源过冲。'+(C?'理想电容与线路电感也可能振铃，换更短的回路再比较。':'未去耦时，边沿单由电感带来的压降约 '+fmt(L*amp/rise,1)+' mV。')+'模型忽略电容寄生参数。');
      }
    }
  };
  globalThis.CircuitModels=models;
})();
