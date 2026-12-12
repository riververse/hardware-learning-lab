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
      saved.passed=lessons.filter(l=>data.passed.includes(l.id)).map(l=>l.id);
      saved.notes=data.notes.filter(n=>n&&Object.hasOwn(models,n.id)&&n.params&&typeof n.note==='string');
    }
  }catch{available=false;}
  function persist(){
    try{localStorage.setItem(storageKey,JSON.stringify(saved));available=true;}
    catch{available=false;}
    renderNav();
  }
  const state=Object.fromEntries(lessons.map(({id})=>[id,{...models[id].defaults}]));
  let page,lesson,model,params,answer,feedback,recordData;
  const charts=[0,1].map(i=>CircuitPlots.mount($('plot'+i),i,icon,count=>setParam('count',count)));
  function renderNav(){
    const done=saved.passed.length;
    $('progressText').textContent=done+' / 9';
    $('progress').innerHTML=lessons.map((l,i)=>'<span class="'+(saved.passed.includes(l.id)?'passed':i===page?'current':'')+'"></span>').join('');
    $('route').innerHTML=lessons.map(({id},i)=>{
      const passed=saved.passed.includes(id);
      return '<a href="#'+id+'" data-page="'+i+'" '+(i===page?'aria-current="step"':'')+'><span class="num '+(passed?'passed':'')+'">'+
        (passed?icon('check')+'<span class="sr">已答对</span>':num(i))+'</span>'+models[id].name+(i===page?icon('right'):'')+'</a>';
    }).join('');
    $('n-count').hidden=!saved.notes.length;
    $('n-count').textContent=saved.notes.length;
    $('test-state').textContent=(saved.passed.includes(lesson.id)?'本节已答对':'答对后记入本机进度')+(!available?' · 仅本次有效':'');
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
    charts.forEach((render,i)=>render(m.plots[i]));
    $('metrics').innerHTML=m.metrics.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('');
    $('insight').textContent=m.insight;
    $('diagram').innerHTML=circuitDiagram(lesson.id,params);
    recordData={id:lesson.id,params:{...params},setup:summary.join(' · '),values:m.metrics.map(row=>row.join(' ')).join(' · ')};
  }
  function setParam(key,value){params[key]=value;refresh();}
  $('params').addEventListener('input',e=>{
    if(e.target.tagName==='INPUT')setParam(e.target.dataset.param,Number(e.target.value));
  });
  $('params').addEventListener('click',e=>{
    const btn=e.target.closest('button');if(!btn)return;
    const key=btn.dataset.param;
    setParam(key,btn.getAttribute('role')==='switch'?1-params[key]:Number(btn.value));
  });
  $('reset').onclick=()=>{Object.assign(params,model.defaults);refresh();};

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
    for(const a of document.querySelectorAll('.section-nav a,.back,.topic-link')){
      a.href='#'+lesson.id+'/'+a.hash.split('/').pop().replace('#','');
    }
    $('lessonIndex').textContent='实验 '+num(index);
    $('category').textContent=model.name;
    $('question').textContent=lesson.title;
    $('lead').textContent=lesson.intro;
    $('idea').textContent=lesson.idea;
    $('equation').textContent=lesson.equation;
    $('exercise').textContent=lesson.practice;
    $('tip').textContent=tips[index];
    $('params').innerHTML=model.controls.map(control).join('');
    $('prev').disabled=index===0;
    $('next').disabled=index===lessons.length-1;
    $('continue').innerHTML=index===8?'回到学习路线'+icon('list'):'下一节　'+models[lessons[index+1].id].name+icon('arrow');
    renderNav();refresh();quiz();
  }

  // 深链接始终包含课程 id，防止刷新“动手验证”等锚点后退回默认实验。
  const drawer=$('drawer');
  function readURL(){
    const [id,section]=location.hash.slice(1).split('/');
    let index=lessons.findIndex(l=>l.id===id);
    if(index<0)index=2;
    if(page!==index)show(index);
    if(['principle','practice','test'].includes(section))$(section).scrollIntoView();
    else window.scrollTo(0,0);
  }
  function go(i,section){
    drawer.close();
    const hash='#'+lessons[i].id+(section?'/'+section:'');
    if(location.hash===hash)readURL();
    else location.hash=hash;
  }
  window.addEventListener('hashchange',readURL);
  document.addEventListener('click',e=>{
    const link=e.target.closest('[data-page]');
    if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    go(+link.dataset.page);
  });
  $('prev').onclick=()=>go(page-1);
  $('next').onclick=()=>go(page+1);
  $('continue').onclick=()=>page===8?routeDialog():go(page+1);
  function open(title,content){
    $('drawerTitle').textContent=title;
    $('drawerBody').innerHTML=content;
    if(!drawer.open)drawer.showModal();
    drawer.scrollTop=0;
  }
  function routeDialog(){open('学习路线 · '+saved.passed.length+' / 9','<nav class="mobile-route">'+$('route').innerHTML+'</nav>');}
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
  const entryName=n=>models[n.id].name;
  function detail(parent,record){
    const h=document.createElement('h3');h.textContent=entryName(record);parent.append(h);
    for(const value of [record.setup,record.values,record.note]){
      if(!value)continue;
      const p=document.createElement('p');p.textContent=value;parent.append(p);
    }
  }
  $('record').onclick=()=>{
    open('记录这次实验','<div class="detail"></div><label for="note">我的观察（选填）</label>'+
      '<textarea id="note" rows="4" maxlength="1200" placeholder="改变了哪个参数？波形和预测有什么不同？"></textarea>'+
      '<button class="primary" id="save">保存参数与读数</button>');
    detail(drawer.querySelector('.detail'),recordData);
    $('save').onclick=()=>{
      saved.notes.unshift({...recordData,note:$('note').value.trim(),at:Date.now()});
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
        const index=lessons.findIndex(l=>l.id===n.id);
        const m=models[n.id],values={...m.defaults};
        for(const c of m.controls){
          const v=n.params[c.key];
          if(!Number.isFinite(v))continue;
          if(c.toggle?[0,1].includes(v):c.options?(c.values||c.options.map((_,j)=>j)).includes(v):v>=c.min&&v<=c.max)values[c.key]=v;
        }
        Object.assign(state[n.id],values);
        if(page===index)refresh();
        go(index);
      };
      remove.onclick=()=>{
        remove.textContent='确认删除';
        remove.onclick=()=>{notes.splice(i,1);persist();notebook();};
      };
      article.append(load,remove);$('drawerBody').append(article);
    });
  }
  $('notebook').onclick=()=>notebook();
  if(location.hostname==='127.0.0.1'&&location.port==='8317'){
    document.querySelector('.brand').href='../signal-learning-lab/start/';
  }
  readURL();
})();
