/* 编码器排查练习。浏览器与 Node 测试使用同一模型，幅度单位为 mV 峰值。
 * 把信号源、分压、低通、运放的结果推到 ADC 输入端，单看干扰的采样点。
 * 不执行主实验的 12 位量化和四点平均，否则会把抗混叠和数字滤波混在一起。 */
(()=>{
  'use strict';
  const tau=2*Math.PI;
  /** cap 为电容值（nF），0 表示旁路。noise 是原始干扰峰值。
   * after 为真时，保持旁路峰值不变，将干扰等效加在 ADC 输入端。
   * 这个反例仅用于比较耦合位置，不模拟任何具体器件的电源抑制比。 */
  function solve(cap,noise,rate,after=false){
    const rc=15800*cap*1e-9;
    const response=f=>({gain:1/Math.hypot(1,tau*f*rc),phase:-Math.atan(tau*f*rc)});
    const signal=response(100);
    const disturbed=after?{gain:1,phase:0}:response(2000);
    const peak=4*noise*disturbed.gain;
    const alias=Math.abs(2000-rate*Math.round(2000/rate));
    // 长窗看到一次或三次低频摆动。回到 8 kS/s 后放大前 2 ms，
    // 防止在窄屏上将一百个模拟周期压进不足三百个像素，产生显示混叠。
    const span=rate===8000 ? .002 : .05;
    const count=Math.round(rate*span);
    const points=Array.from({length:count+1},(_,n)=>peak*Math.sin(tau*2000*n/rate+disturbed.phase));
    return {alias,span,points,peak,phase:signal.phase*360/tau,main:400*signal.gain};
  }
  /** 采样图在统一时间窗中标记实际采样点。纵轴自适应并给出上、下限，
   * 衰减请比较旁边同一量纲的数字，不能直接比较不同量程下曲线的高度。 */
  function plot(node,model){
    const {points,span,peak}=model,scale=peak>0?Math.ceil(peak/5)*5:5;
    const coords=points.map((v,i)=>[+(i*440/(points.length-1)).toFixed(2),+(72-65*v/scale).toFixed(2)]);
    const line=node.querySelector('polyline');
    line.setAttribute('points',coords.join(' '));
    node.querySelector('g').innerHTML=coords.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.7"/>`).join('');
    node.querySelector('.rp-scale').textContent='±'+scale+' mV';
    node.querySelector('.rp-time').textContent=(span*1000)+' ms';
    if(line.animate&&matchMedia('(prefers-reduced-motion:no-preference)').matches)
      line.animate([{strokeDasharray:'1 1',strokeDashoffset:1},{strokeDasharray:'1 1',strokeDashoffset:0}],{duration:360,easing:'ease-out'});
  }
  /** 在第一章的原图前插入同页练习。setCap 会调用台架自己的切换逻辑，
   * 由台架的下一次 draw 回传新值，防止两块面板各有一套 RC 状态。 */
  function mount(root,setCap){
    const board=document.createElement('section');
    board.className='rp-panel';
    board.hidden=true;
    board.setAttribute('aria-label','编码器采样诊断');
    board.innerHTML=`<header><strong>匀速排查　/　模拟通道</strong><a href="#chain">回到六级信号链 ↗</a></header>
      <div class="rp-layout">
        <div class="rp-scope">
          <div class="rp-label">干扰在采样后落到 <strong class="rp-hz"></strong></div>
          <div class="rp-wave">
            <div><span>干扰分量 · 自动量程</span><span class="rp-scale"></span></div>
            <svg viewBox="0 0 440 144" aria-hidden="true"><polyline pathLength="1"/><g></g></svg>
            <div><span>0 ms</span><span>采样点连线</span><span class="rp-time"></span></div>
          </div>
          <dl>
            <div><dt>100 Hz 峰值</dt><dd class="rp-main"></dd></div>
            <div><dt>100 Hz 相移</dt><dd class="rp-phase"></dd></div>
            <div><dt>干扰峰值</dt><dd class="rp-peak"></dd></div>
          </dl>
          <small>模拟输入端的计算值。连线只辅助读点，比较幅度请看数值。原始干扰为 2 kHz。</small>
        </div>
        <div class="rp-controls">
          <div>① 保持轴速，换采样率 <small>点 / 秒</small></div>
          <div role="group" aria-label="每秒采样点数">
            <button data-rate="1980">1,980</button><button data-rate="1940">1,940</button><button data-rate="8000">8,000</button>
          </div>
          <div>② 比较滤波电容 <small>与下方台架联动</small></div>
          <div role="group" aria-label="滤波电容">
            <button data-rp-cap="0">旁路</button><button data-rp-cap="10">10 nF</button><button data-rp-cap="33">33 nF</button><button data-rp-cap="100">100 nF</button>
          </div>
          <div>③ 假设干扰从哪里进入？</div>
          <div role="group" aria-label="假设的干扰注入位置">
            <button data-inject="0">滤波前 · 信号源</button><button data-inject="1">滤波后 · 采样端</button>
          </div>
          <p class="rp-result" role="status" aria-atomic="true"></p>
        </div>
      </div>
      <div class="rp-note"><strong>下一步测什么</strong><p></p></div>
      <details><summary>怎样区分偏心、混叠和供电纹波？</summary>
        <ol>
          <li><b>先固定转速。</b>同步记录电路上实际的采样节拍和模拟输入波形。模拟端 2 kHz 不动，数字谱线却从 20 Hz 移到 60 Hz，支持混叠假设。留意采样率变化也可能改变系统负载，最好离线重采样同一段高采样率记录复核。</li>
          <li><b>再换转速。</b>若峰值频率不随采样率动，却随转速成比例变化，并与每圈零位保持固定相位，再检查机械偏心或码道误差。电机同步电噪声也可能跟转速一起变。</li>
          <li><b>最后查耦合。</b>在同一时间基准下比较电源、基准电压、滤波前后和采样输入。固定转速与负载，比较不同供电条件下各点的同频幅相。滤波前无峰、后级才有峰时，优先查后级电源、参考及回流。仅有同频峰不能认定电源是原因。</li>
        </ol>
      </details>
      <details><summary>计算条件与参考资料</summary>
        <p>这里只拆出模拟通道中的一条干扰，不推算最终转速误差。主信号从 100 mV 峰值出发，等阻分压后再放大 8 倍。假定各级理想缓冲，电阻为 15.8 kΩ。设 x = 2πfRC，低通的幅度比为 1 / √(1 + x²)，相移为 −arctan(x)。固定相移本身不能说明匀速时必有速度波动。</p>
        <p>滤波前干扰取下方台架设置的 2 kHz 分量。切换到滤波后时，假设干扰以旁路时的峰值直接叠加在采样输入端，便于隔离耦合路径。实际供电纹波的影响还取决于频率、芯片和参考电压。</p>
        <p>折叠频率为 |f − n × 采样率|，n 取最接近 f / 采样率的整数。仅改变本练习的理想采样时刻，下方台架仍按 8,000 点/秒进行量化与四点平均。</p>
        <p class="rp-links"><a href="https://physicslabs.colorado.edu/courses/phys-3330/lab-guides/lab3/">科罗拉多大学 · 滤波实验</a><a href="https://www.analog.com/media/en/training-seminars/tutorials/MT-002.pdf">ADI · 采样与混叠</a><a href="https://www.analog.com/media/en/training-seminars/tutorials/MT-043.pdf">ADI · 运放电源抑制</a></p>
      </details>
      <footer><a href="#sampling">继续调采样率和输入频率 →</a><button type="button" class="rp-reset">恢复初始对照</button></footer>`;
    root.prepend(board);
    const el=selector=>board.querySelector(selector);
    let rate=1980,after=false,cap=33,noise=40;
    function render(){
      if(board.hidden)return;
      const m=solve(cap,noise,rate,after);
      plot(el('.rp-wave'),m);
      el('.rp-hz').textContent=noise?m.alias+' Hz':'无干扰';
      el('.rp-main').textContent=m.main.toFixed(1)+' mV';
      el('.rp-phase').textContent=m.phase.toFixed(1)+'°';
      el('.rp-peak').textContent=m.peak.toFixed(2)+' mV';
      for(const [key,value] of Object.entries({rate,rpCap:cap,inject:+after})){
        for(const b of board.querySelectorAll('[role=group] button')){
          if(key in b.dataset)b.setAttribute('aria-pressed',String(+b.dataset[key]===value));
        }
      }
      const label=rate===8000?'2 kHz 低于 4 kHz 的奈奎斯特频率，没有折叠。横轴放大至 2 ms。':
        '2,000 − '+rate.toLocaleString('en-US')+' = '+m.alias+' Hz。'+(rate===1980?'与轴的转频重合。试试 1,940 点/秒。':'转速未变，干扰峰却移动了。');
      el('.rp-result').textContent=noise?label+' 干扰峰值 '+m.peak.toFixed(2)+' mV。':'信号源干扰已调为 0。恢复初始对照，或调高下方的干扰峰值。';
      el('.rp-note p').textContent=!noise?'观察主信号。换大电容也会让有用信号变小、相位滞后。':
        after?'来回切换 33 和 100 nF。干扰直接注入采样端，电容只能改变主信号。实测时请检查运放供电、参考电压和地线回流。':
        '让电容在 33 和 100 nF 之间切换。比较干扰峰值，也记下 100 Hz 的幅度和相移。再把干扰改到滤波后，看看换电容还管不管用。';
    }
    board.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(!button)return;
      if('rpCap' in button.dataset){setCap(+button.dataset.rpCap);return;}
      if('rate' in button.dataset)rate=+button.dataset.rate;
      if('inject' in button.dataset)after=!!+button.dataset.inject;
      if(button.classList.contains('rp-reset')){
        rate=1980;after=false;
        root.querySelector('#noiseLevel').value=40;
        setCap(33);
      }
      render();
    });
    return {
      show(open){board.hidden=!open;render();},
      update(nextCap,nextNoise){
        if(cap===nextCap&&noise===nextNoise)return;
        cap=nextCap;noise=nextNoise;render();
      }
    };
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={solve};
  else globalThis.HardwareRipple={mount};
})();
