/** 电路实验台。导航、实验参数、独立自测记录均与原站的学习进度隔离。 */
(() => {
  'use strict';
  const $ = id=>document.getElementById(id);
  const lessons=globalThis.CircuitLessons, models=globalThis.CircuitModels;
  const icons={
    external:'M5 19 18 6M7 6h11v11',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    left:'m14 5-7 7 7 7',right:'m10 5 7 7-7 7', arrow:'M3 12h17m-7-7 7 7-7 7',
    check:'m5 12 4 4L19 6',checkCircle:'M21 12a9 9 0 1 1-9-9q2.4 0 4 1M8 11l4 4L21 5',
    chip:'M6 6h12v12H6zM9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4M18 9h4m-4 6h4M10 10h4v4h-4z',
    list:'M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2',
    reset:'M4 5v6h6M4 11a8.4 8.4 0 1 1 2 7', bookmark:'M6 3h12v18l-6-4-6 4z',
    sliders:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9M9 4a2 2 0 1 0 .01 0M16 10a2 2 0 1 0 .01 0M10 16a2 2 0 1 0 .01 0',
    bulb:'M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4M12 18v-7l2-2m-2 2-2-2',
    scope:'M2 4h20v14H2zM5 11h3l2-4 3 8 2-4h4M7 21h10',
    close:'M5 5l14 14M5 19 19 5', wave:'M1 12C5 12 4 4 7 4s3 16 6 16 3-16 6-16c2 0 2 8 4 8',
    spectrum:'M3 20v-8m4 8V4m5 16V9m5 11V6m4 14v-6',bars:'M3 20h18M5 17V4h3v13m3 0V8h3v9m3 0v-5h3v5',
    download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
  };
  const icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="icon"><path d="'+icons[key]+'"/></svg>';
  document.querySelectorAll('[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon));
  const tips=[
    '用直流耦合读取节点的平均电压。若分压电阻很大，先查探头的输入电阻，把它也并入下臂再计算。',
    '用输入上升沿触发。测电感电流时，在低侧串入已知取样电阻，测它对地的压降。取样电阻也要算入总电阻。',
    '先把时基设为每格 0.2 ms，屏幕十格刚好容纳两个 1 kHz 周期。有频谱功能时，找 1、3、5 kHz 的峰，比较相对高度。图中频谱采用峰值。',
    '把两路设成相同的探头倍率。量同方向过零点之间的时间差 Δt，相位差的大小为 360° × Δt / 周期。别把峰值差当成时间差。',
    '扫频时以实际输入幅度为准。谐振处电容电压可能高于信号源幅度，记录各频率下输出和输入的峰峰值之比。',
    '用直流耦合检查静态偏置和电源轨。先把输入减半，若削顶消失，检查增益和输出摆幅。真实运放还要核对输入共模范围。',
    '在低频先量一次通带增益，再逐步升频。当增益降至通带的 0.707 倍时记下频率。若有峰值，别从峰顶往下量。',
    '把仪器采样率设得远高于被测频率，先确认真实输入。再对照单片机的采样结果，避免把示波器自身的混叠算到电路上。',
    '把探头尖端和地弹簧同时接到本地地，确认测量回路拾取了多少噪声。实验图中的正压降代表芯片实际供电降低。'
  ];
  const num=i=>String(i+1).padStart(2,'0');
  const storageKey='river.circuit-lab.v1';
  let saved={passed:[],notes:[]}, available=true;
  // 记录只存当前浏览器。存储不可用时仍保留内存中的笔记，允许当场导出。
  try{
    const data=JSON.parse(localStorage.getItem(storageKey));
    if(data&&Array.isArray(data.passed)&&Array.isArray(data.notes)){
      saved.solved=data.solved===true;
      saved.passed=lessons.filter(l=>data.passed.includes(l.id)).map(l=>l.id);
      saved.notes=data.notes.filter(n=>n&&(n.id==="rc"||Object.hasOwn(models,n.id))&&n.params&&typeof n.note==='string');
    }
  }catch{available=false;}
  function persist(){
    try{localStorage.setItem(storageKey,JSON.stringify(saved));available=true;}
    catch{available=false;}
    renderNav();
  }
  const state=Object.fromEntries(lessons.map(({id})=>[id,{...models[id].defaults}]));
  // 每一项实验独立保留一个对照，只存在本页内存中。与持久化的实验记录分开，
  // 使得回看旧记录或更换拓扑时仍能回到之前的参数，不写入历史记录。
  const references=new Map();
  let page,lesson,model,params,answer,feedback,recordData;
  const charts=[0,1].map(i=>CircuitPlots.mount($('plot'+i),i,icon,count=>setParam('count',count)));
  function renderNav(){
    $('chapters').innerHTML=chapterLinks();
    const done=saved.passed.length;
    $('progressText').textContent='已答对 '+done+' / 9';
    $('progress').innerHTML=lessons.map((l,i)=>'<span class="'+(saved.passed.includes(l.id)?'passed':activeLab&&i===page?'current':'')+'"></span>').join('');
    $('route').innerHTML=lessons.map(({id},i)=>{
      const passed=saved.passed.includes(id);
      return '<a href="#'+asExperiment(id)+'" data-page="'+i+'" '+(activeLab&&i===page?'aria-current="step"':'')+'><span class="num '+(passed?'passed':'')+'">'+
        (passed?icon('check')+'<span class="sr">已答对</span>':num(i))+'</span>'+models[id].name+(activeLab&&i===page?icon('right'):'')+'</a>';
    }).join('');
    $('n-count').hidden=!saved.notes.length;
    $('n-count').textContent=saved.notes.length;
    $('test-state').textContent=(saved.passed.includes(lesson?.id)?'本节已答对':'答对后记入本机进度')+(!available?' · 仅本次有效':'');
  }
  function control(c,i){
    const label='<span>'+c.label+'</span>';
    if(c.toggle)return '<div class="control switch"><button type="button" role="switch" data-param="'+c.key+'">'+label+'<b></b></button></div>';
    if(c.options)return '<div class="control select" role="group" aria-label="'+c.label+'">'+label+
      '<div class="segments">'+c.options.map((s,j)=>'<button data-param="'+c.key+'" value="'+(c.values?c.values[j]:j)+'">'+s+'</button>').join('')+'</div></div>';
    return '<div class="control slider"><label for="p'+i+'">'+label+'<output for="p'+i+'"></output></label>'+
      '<input id="p'+i+'" data-param="'+c.key+'" type="range" min="'+c.min+'" max="'+c.max+'" step="'+c.step+'"></div>';
  }
  const format=(c,n)=>typeof c.unit==='function'?c.unit(n):n+(c.unit?' '+c.unit:'');
  function refresh(){
    const summary=[];
    model.controls.forEach((c,i)=>{
      const node=$('params').children[i],n=params[c.key];
      node.hidden=!!c.show&&!c.show(params);
      if(node.hidden)return;
      let val;
      if(c.toggle){
        node.firstElementChild.setAttribute('aria-checked',String(!!n));
        val=n?'接入':'旁路';
      }else if(c.options){
        const labels=c.names?c.names(params):c.options;
        node.querySelectorAll('button').forEach((btn,j)=>{
          const selected=Number(btn.value)===n;
          btn.textContent=labels[j];
          btn.setAttribute('aria-pressed',String(selected));
          if(selected)val=labels[j];
        });
      }else{
        const el=node.querySelector('input');
        el.disabled=!!c.disabled&&c.disabled(params);
        node.classList.toggle('off',el.disabled);
        el.value=n;
        el.style.setProperty('--pct',100*(n-c.min)/(c.max-c.min)+'%');
        val=format(c,n);
        el.setAttribute('aria-valuetext',val);
        node.querySelector('output').textContent=val;
        if(el.disabled)return;
      }
      if(val&&c.label!=='典型 Q 值')summary.push(c.label+' '+val);
    });
    const m=model.solve(params);
    if(lesson.id==='harmonics'){
      harmonicsView(params,m);
      summary.push('参与合成 '+(m.plots[1].values.map((v,i)=>v?String(2*i+1):'').filter(Boolean).join('、')||'无'));
    }
    charts.forEach((render,i)=>render(m.plots[i]));
    const reference=references.get(lesson.id);
    if(reference){
      // 例如切换电容/电感后“稳态电压”会改为“稳态电流”，不能按位置硬配。
      const live=new Map(m.metrics),prior=reference.metrics;
      const keys=new Set([...live.keys(),...prior.keys()]);
      $('metrics').innerHTML=Array.from(keys,key=>{
        const different=live.get(key)!==prior.get(key);
        return '<div><dt>'+key+'</dt><dd class="'+(different?'changed':'')+'"><small>当前</small> '+(live.get(key)??'—')+
          '</dd><dd class="prior"><small>对照</small> '+(prior.get(key)??'—')+'</dd></div>';
      }).join('');
    }else{
      $('metrics').innerHTML=m.metrics.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('');
    }
    $('insight').textContent=m.insight;
    $('diagram').innerHTML=circuitDiagram(lesson.id,params);
    recordData={id:lesson.id,params:{...params},setup:summary.join(' · '),values:m.metrics.map(row=>row.join(' ')).join(' · ')};
  }
  function setParam(key,value){if(key==='count')params.mute=0;params[key]=value;refresh();}
  $('params').addEventListener('input',e=>{
    if(e.target.tagName==='INPUT')setParam(e.target.dataset.param,Number(e.target.value));
  });
  $('params').addEventListener('click',e=>{
    const btn=e.target.closest('button');if(!btn)return;
    const key=btn.dataset.param;
    setParam(key,btn.getAttribute('role')==='switch'?1-params[key]:Number(btn.value));
  });
  $('reset').onclick=()=>{Object.assign(params,model.defaults);refresh();};
  function syncReference(){
    const ref=references.get(lesson.id);
    $('pin').setAttribute('aria-pressed',String(!!ref));
    $('pin').textContent=ref?'清除对照':'设为对照';
    $('pin').title=ref?'只清除本节的临时对照，保留当前参数':'保留当前读数，调节参数后查看差异。刷新页面会清除对照。';
    $('recall').hidden=$('reference').hidden=!ref;
    $('reference').open=false;
    $('reference').querySelector('p').textContent=ref?.setup||'';
    $('metrics').classList.toggle('comparing',!!ref);
  }
  $('pin').onclick=()=>{
    if(references.has(lesson.id))references.delete(lesson.id);
    else references.set(lesson.id,{...recordData,metrics:new Map(model.solve(params).metrics)});
    syncReference();refresh();
  };
  $('recall').onclick=()=>{
    const ref=references.get(lesson.id);
    if(ref){Object.assign(params,ref.params);refresh();}
  };

  function quiz(){
    const q=lesson.quiz;
    $('prompt').textContent=q.q;
    $('options').innerHTML=q.options.map((t,i)=>'<button><b>'+String.fromCharCode(i+65)+'</b>'+t+'</button>').join('');
    answer=undefined;
    feedback=$('feedback');feedback.textContent='';
  }
  $('options').onclick=e=>{
    const btn=e.target.closest('button');if(!btn)return;
    const q=lesson.quiz;
    answer=Array.from($('options').children).indexOf(btn);
    const right=answer===q.answer;
    for(const child of $('options').children)child.className='';
    btn.className=feedback.className=right?'correct':'again';
    feedback.textContent=(right?'答对了。':'再试一次。')+q.explain[answer];
    if(right&&!saved.passed.includes(lesson.id)){
      saved.passed.push(lesson.id);persist();
    }
  };
  function show(index){
    page=index;lesson=lessons[page];model=models[lesson.id];params=state[lesson.id];
    document.title=model.name+' · 硬件学习实验室 · RIVER';
    $('question').textContent=lesson.title;
    $('lead').textContent=lesson.intro;
    $('idea').textContent=lesson.idea;
    $('equation').textContent=lesson.equation;
    $('exercise').textContent=lesson.practice;
    $('tip').textContent=tips[index];
    $('params').innerHTML=model.controls.map(control).join('');
    $('continue').innerHTML=index===8?'回到学习路线'+icon('list'):'下一节　'+models[lessons[index+1].id].name+icon('arrow');
    renderNav();syncReference();refresh();quiz();
  }

  // 八章课程与既有九个专项实验共用一套地址。第五章直接使用谐波实验，
  // 第七章列出全部专项。保留旧地址、作答记录和书签里的实验参数。
  const drawer=$('drawer');
  const {chapters,pathTable,signalChain,harmonicPanel}=HardwareCourse;
  const pages=new Map();
  let currentID,chapterIndex,rcAPI,rippleAPI,followComponent,pendingLink,activeLab=false;
  const harmonicsView=harmonicPanel($('harmonicActions'),$('harmonicStudy'),delta=>{
    Object.assign(state.harmonics,delta);
    refresh();
  });
  function chapterLinks(){
    return chapters.map(([id,name],index)=>{
      const active=index===chapterIndex;
      const solved=index===7&&saved.solved;
      return '<a href="#'+id+'" '+(active?'aria-current="page"':'')+'><span>'+num(index)+'</span>'+name+(solved?icon('check'):'')+'</a>';
    }).join('');
  }
  function mountChapter(id){
    if(!pages.has(id)){
      const root=document.createElement('div');
      root.className='book-page';
      root.dataset.chapter=id;
      $('pages').append(root);
      pages.set(id,root);
      switch(id){
        case 'chain':rippleAPI=signalChain(root);break;
        case 'components':followComponent=mountComponents(root);break;
        case 'basics':mountBasics(root);break;
        case 'rc':rcAPI=mountRC(root);break;
        case 'board':mountBoard(root);break;
        case 'problem':mountProblem(root);break;
      }
    }
    for(const [key,node] of pages)node.hidden=id!==key;
    if(id==='path')pathTable(pages.get(id),saved.passed,saved.solved);
  }
  $('pages').addEventListener('problem-solved',()=>{
    saved.solved=true;persist();
  });
  // 谐波合成既是第五章，也是专项 03。由专项进入时保持专项的前后顺序。
  function asExperiment(id){return id==='harmonics'?'harmonics/lab':id;}
  function adjacent(dir){
    if(chapterIndex>=0)return chapters[chapterIndex+dir]?.[0];
    const target=page+dir;
    return asExperiment(lessons[target]?.id)||'path';
  }
  // 仅读取白名单中的章节编号。返回入口与实验数据分开，打开首页不会抹掉上次进度。
  const readingKey='river.hardware.reading.v1';
  const resume=$('resumeChapter');
  const titles=new Map(chapters.map(([id,title])=>[id,title]));
  for(const {id} of lessons)titles.set(asExperiment(id),models[id].name);
  function remember(chapter){
    resume.hidden=true;
    try{
      if(chapter==='chain'){
        const last=JSON.parse(localStorage.getItem(readingKey))?.chapter;
        if(last&&last!=='chain'&&titles.has(last)){
          resume.href='#'+last;
          resume.textContent='接着上次读　'+titles.get(last)+'  →';
          resume.hidden=false;
        }
      }else if(titles.has(chapter)){
        localStorage.setItem(readingKey,JSON.stringify({chapter}));
      }
    }catch{/* 无持久存储时仍可正常翻页。 */}
  }
  function readURL(offset){
    const [key,part,sub]=location.hash.slice(1).split('/');
    const section=part==='lab'?sub:part;
    const labIndex=lessons.findIndex(l=>l.id===key);
    const index=key==='harmonics'&&part==='lab'?-1:chapters.findIndex(([id])=>id===key);
    chapterIndex=index<0&&labIndex<0?0:index;
    const priorID=currentID;
    // 交接数据只消费一次。上一条点击若已被浏览器后退或再次翻页取代，
    // 目标地址会不一致，此时沿用页面本身保存的参数。
    const handoff=pendingLink;
    pendingLink=null;
    currentID=chapterIndex>=0?chapters[chapterIndex][0]:key;
    activeLab=labIndex>=0;
    document.querySelector('.quick-labs').hidden=currentID!=='chain';
    const chapter=chapters[chapterIndex];
    drawer.close();
    $('book').hidden=activeLab;
    $('labs').hidden=!activeLab;
    $('aside').classList.toggle('show-labs',chapterIndex<0);
    $('route').hidden=chapterIndex>=0;
    $('chapterTag').innerHTML=chapter?'<b>第 '+num(chapterIndex)+' 章</b><span>'+chapter[1]+'</span>':'<a href="#path">专项实验</a><b>'+num(labIndex)+' / 09</b><span>'+models[currentID].name+'</span>';
    $('prev').disabled=!adjacent(-1);
    $('next').disabled=!adjacent(1);
    $('rc-save').hidden=currentID!=='rc';
    const number=chapterIndex>=0?chapterIndex:labIndex;
    const total=chapterIndex>=0?chapters.length:lessons.length;
    const bar=document.querySelector('.reading-line');
    bar.style.setProperty('--read',String((number+1)/total));
    remember(chapterIndex>=0?currentID:asExperiment(currentID));
    for(const [button,step,label] of [['prev',-1,'上一节'],['next',1,'下一节']]){
      const title=titles.get(adjacent(step));
      $(button).title=title?label+' · '+title:label;
      $(button).setAttribute('aria-label',$(button).title);
    }
    if(activeLab){
      const isHarmonic=currentID==='harmonics';
      $('harmonicActions').hidden=$('harmonicStudy').hidden=!isHarmonic;
      if(page!==labIndex)show(labIndex);
      else document.title=model.name+' · 硬件学习实验室 · RIVER';
      const base=chapterIndex>=0?currentID:asExperiment(currentID);
      for(const a of document.querySelectorAll('.section-nav a')){
        a.href='#'+base+'/'+a.hash.split('/').pop().replace('#','');
      }
      if(isHarmonic){
        $('lead').textContent=chapters[4][3];
        $('continue').innerHTML=(chapterIndex>=0?'第 06 章　读懂学习板原理图':'下一节　阻抗与交流分压')+icon('arrow');
      }
    }else{
      document.title=chapter[1]+' · 硬件学习实验室 · RIVER';
      $('chapterTitle').textContent=chapter[2];
      $('chapterIntro').textContent=chapter[3];
      mountChapter(currentID);
      // 故障练习是第一章内的分支。仍然挂载原台架，共享电容和信号源设置；
      // 独立网址让用户返回、分享或记录疑问时能区分诊断练习和原信号链。
      if(currentID==='chain'){
        const diagnosing=section==='ripple';
        rippleAPI.show(diagnosing);
        if(diagnosing){
          $('chapterTitle').textContent='编码器匀速，20\u00a0Hz 波动从哪里来？';
          document.title=$('chapterTitle').textContent+' · 硬件学习实验室';
          $('chapterIntro').textContent='轴每分钟转 1,200 圈，每秒正好 20 圈。模拟通道每转输出 5 个周期，主信号为 100 Hz。采样里又多出一条 20 Hz 的谱线，能据此判定轴偏心吗？';
        }else{
          const link=document.createElement('a');
          link.href='#chain/ripple';
          link.className='ripple-entry';
          link.textContent='排查编码器周期波动 →';
          $('chapterIntro').append(link);
        }
      }
      if(handoff?.to===currentID&&handoff.from===priorID){
        if(currentID==='components'){
          followComponent(handoff.stage,handoff.cap);
        }else if(currentID==='rc'){
          rcAPI.restore({wave:'sine',r:15.8,c:handoff.cap,f:2000,cursor:250});
          $('chapterIntro').textContent='初始值来自上一页的 15.8 kΩ 和 '+handoff.cap+' nF。先单独观察 2 kHz 分量，再改动参数比较电阻与电容两端的电压。';
        }
      }
      const next=chapters[chapterIndex+1];
      $('turnPage').href='#'+(next?next[0]:'path');
      $('turnPage').innerHTML=(next?'下一章　'+next[1]:'回到九阶段学习路线')+icon('arrow');
    }
    renderNav();
    // 低矮桌面屏上，专项实验列表可能超出侧栏。局部滚动，避免正文被一起拖走。
    const selected=$('aside').querySelector('a[aria-current]');
    if(selected&&$('aside').clientHeight){
      const nav=$('aside').getBoundingClientRect(),row=selected.getBoundingClientRect();
      if(row.bottom>nav.bottom-12)$('aside').scrollTop+=row.bottom-nav.bottom+12;
      else if(row.top<nav.top+12)$('aside').scrollTop-=nav.top-row.top+12;
    }
    const anchor=activeLab&&['principle','practice','test'].includes(section)?$(section):null;
    // 目录重建后，键盘焦点不能落回文档开头。连续翻页时保持上、下一节按钮可操作。
    if(anchor){
      anchor.tabIndex=-1;anchor.focus({preventScroll:true});
    }else if(key==='lesson'||priorID&&priorID!==currentID&&!document.activeElement.closest('.pager')||currentID==='chain'&&priorID==='chain'){
      $('lesson').focus({preventScroll:true});
    }
    if(Number.isFinite(offset))window.scrollTo({top:offset,behavior:'instant'});
    else if(anchor)anchor.scrollIntoView({behavior:quiet.matches||priorID!==currentID?'instant':'smooth'});
    else window.scrollTo({top:0,behavior:'instant'});
  }

  // 每一条历史记录保存自己的滚动位置。页底翻章和返回只交接可见画面，
  // 避免浏览器用数千像素长的章节截图进行拉伸，也不播放长距离滚屏。
  let turn,turnSerial=0;
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  // 普通目录翻页不覆盖手动选择。直接从元件进入滤波实验时才带入电容值。
  // 首章的下一章按探头选择对应的元件，形成「电路 → 元件 → 波形」的观察路径。
  function jump(id,source=null){
    if(!id)return;
    drawer.close();
    if(location.hash==='#'+id){
      turn?.skipTransition();readURL();return;
    }
    pendingLink=null;
    const selection=pages.get('chain')?.querySelector('[data-cap][aria-pressed=true]');
    const cap=Number(selection?.dataset.cap);
    if(currentID==='chain'&&id==='components'&&['next','turnPage'].includes(source?.id)){
      pendingLink={from:currentID,to:id,stage:+pages.get('chain').dataset.tap,cap};
    }else if(id==='rc'&&source?.id==='explore'&&currentID==='chain'){
      pendingLink={from:currentID,to:id,cap};
    }else if(id==='rc'&&source?.dataset.cap&&currentID==='components'){
      pendingLink={from:currentID,to:id,cap:+source.dataset.cap};
    }
    history.replaceState({...history.state,coursePosition:scrollY},'');
    location.hash=id;
  }
  function turnChapter(){
    const serial=++turnSerial;
    turn?.skipTransition();turn=null;
    const [key,part]=location.hash.slice(1).split('/');
    const next=part==='lab'?key+'/lab':key||'chain';
    const prev=chapterIndex>=0?currentID:asExperiment(currentID);
    const offset=history.state?.coursePosition;
    const screen=document.documentElement;
    delete screen.dataset.turn;
    if(next===prev||!titles.has(next)||quiet.matches||document.hidden){
      readURL(offset);return;
    }
    const backwards=chapterIndex>=0&&chapters.some(([id])=>id===next)
      ?chapters.findIndex(([id])=>id===next)<chapterIndex
      :chapterIndex<0&&lessons.findIndex(l=>l.id===key)<page;
    if(!document.startViewTransition){
      readURL(offset);
      $(activeLab?'labs':'book').animate?.([{opacity:.48,transform:'translateY(5px)'},{opacity:1,transform:'none'}],
        {duration:220,easing:'ease-out'});
      return;
    }
    screen.dataset.turn=scrollY>64||offset>64?'deep':backwards?'back':'forward';
    const transition=document.startViewTransition(()=>{
      if(serial===turnSerial)readURL(offset);
    });
    turn=transition;
    transition.ready.catch(()=>{}); // 截图被跳过时，浏览器仍会执行切页回调。
    transition.finished.finally(()=>{
      if(turn===transition){delete screen.dataset.turn;turn=null;}
    });
  }
  quiet.addEventListener('change',()=>{if(quiet.matches)turn?.skipTransition()});
  window.addEventListener('hashchange',turnChapter);
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if(!link||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(link.classList.contains('skip')){e.preventDefault();$('lesson').focus();return;}
    if(!titles.has(link.hash.slice(1).split('/')[0]))return;
    e.preventDefault();jump(link.hash.slice(1),link);
  });
  $('prev').onclick=()=>jump(adjacent(-1));
  $('next').onclick=()=>jump(adjacent(1),$('next'));
  $('continue').onclick=()=>jump(adjacent(1)||'path');
  function open(title,content){
    $('drawerTitle').textContent=title;
    $('drawerBody').innerHTML=content;
    if(!drawer.open)drawer.showModal();
    drawer.scrollTop=0;
  }
  function routeDialog(){
    open('课程目录','<nav class="book-nav">'+chapterLinks()+'</nav><h3 class="dialog-labs">专项实验 · 自测 '+saved.passed.length+' / 9</h3><nav class="mobile-route">'+$('route').innerHTML+'</nav>');
  }
  $('mobileMenu').onclick=routeDialog;
  $('close').onclick=()=>drawer.close();
  drawer.addEventListener('click',e=>{
    if(e.target===drawer){
      const r=drawer.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)drawer.close();
    }
  });
  // 笔记正文和本机读到的字符串只写入 textContent，导出为纯文本。
  const dateStr=n=>new Date(n.at).toLocaleString('zh-CN',{hour12:false});
  const entryName=n=>n.id==='rc'?'RC 充放电与滤波':models[n.id].name;
  function detail(parent,record){
    const h=document.createElement('h3');h.textContent=entryName(record);parent.append(h);
    for(const value of [record.setup,record.values,record.note]){
      if(!value)continue;
      const p=document.createElement('p');p.textContent=value;parent.append(p);
    }
  }
  $('record').onclick=$('rc-save').onclick=()=>{
    const snapshot=currentID==='rc'?{id:'rc',...rcAPI.snapshot()}:recordData;
    open('记录这次实验','<div class="detail"></div><label for="note">我的观察（选填）</label>'+
      '<textarea id="note" rows="4" maxlength="1200" placeholder="改变了哪个参数？波形和预测有什么不同？"></textarea>'+
      '<button class="primary" id="save">保存参数与读数</button>');
    detail(drawer.querySelector('.detail'),snapshot);
    $('save').onclick=()=>{
      saved.notes.unshift({...snapshot,note:$('note').value.trim(),at:Date.now()});
      persist();notebook(true);
    };
  };
  function download(){
    const lines=saved.notes.map(n=>[entryName(n)+'　'+dateStr(n),n.setup,n.values,n.note].join('\n'));
    const a=document.createElement('a');
    a.download='电路与信号-实验记录.txt';
    a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\n\n')],{type:'text/plain;charset=utf-8'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  function notebook(justSaved=false){
    const notes=saved.notes;
    open('实验记录 · '+notes.length,'<p class="noteHelp" role="status">'+
      (available?(justSaved?'已保存。':'')+'记录仅保存在当前浏览器，清除站点数据会丢失记录。':'当前浏览器无法保存，离开前请导出记录。')+'</p>'+
      (notes.length?'<button id="export">'+icon('download')+'导出全部记录</button>':'<p>还没有实验记录。调整参数后，点击“记录这次实验”，就能保存设置、测量结果和自己的观察。</p>'));
    if(!notes.length)return;
    $('export').onclick=download;
    notes.forEach((n,i)=>{
      const article=document.createElement('article');
      const time=document.createElement('small');time.textContent=dateStr(n);article.append(time);
      detail(article,n);
      const load=document.createElement('button'),remove=document.createElement('button');
      load.textContent='还原参数';remove.innerHTML=icon('trash')+'删除';
      load.onclick=()=>{
        if(n.id==='rc'){
          if(!rcAPI)mountChapter('rc');
          rcAPI.restore(n.params);
          jump('rc');
          return;
        }
        const index=lessons.findIndex(l=>l.id===n.id);
        const m=models[n.id],values={...m.defaults};
        for(const c of m.controls){
          const v=n.params[c.key];
          if(!Number.isFinite(v))continue;
          if(c.toggle?[0,1].includes(v):c.options?(c.values||c.options.map((_,j)=>j)).includes(v):v>=c.min&&v<=c.max)values[c.key]=v;
        }
        if(n.id==='harmonics'&&Number.isInteger(n.params.mute)&&n.params.mute>=0&&n.params.mute<1024)values.mute=n.params.mute;
        Object.assign(state[n.id],values);
        if(page===index)refresh();
        jump(n.id);
      };
      remove.onclick=()=>{
        remove.textContent='确认删除';
        remove.onclick=()=>{notes.splice(i,1);persist();notebook();};
      };
      article.append(load,remove);$('drawerBody').append(article);
    });
  }
  $('notebook').onclick=()=>notebook();
  if(location.protocol!=='file:'&&location.pathname.startsWith('/hardware-learning-lab/')){
    // 站点之间使用同级路径，直接打开本机文件时回到首页源码目录。
    document.querySelectorAll('.brand,.back-home').forEach(a=>a.href='/signal-learning-lab/start/');
  }
  if(location.protocol==='file:'){
    for(const link of document.querySelectorAll('.brand,.back-home'))link.href='../首页/index.html';
  }
  readURL(history.state?.coursePosition);
})();
