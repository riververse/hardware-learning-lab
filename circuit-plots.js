/**
 * 两幅图共用线性坐标、对数横轴和读数逻辑。绘图层只接收模型算好的物理量，
 * 频谱按离散频率作图，绝不在不同谐波之间插值。无外部图表库，离线可运行。
 */
(() => {
  'use strict';
  const round=(n,k=2)=>String(+n.toFixed(k)).replace('-','−');
  const coord=n=>+n.toFixed(2);
  const text=(x,y,t,align='middle',cls='')=>'<text class="'+cls+'" x="'+x+'" y="'+y+'" text-anchor="'+align+'">'+t+'</text>';
  const path=(d,cls)=>'<path class="'+cls+'" d="'+d+'"/>';
  const pt=(x,y)=>coord(x)+','+coord(y);
  const between=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

  // 纵向跳变采用右连续读数。散点单独标出最近的真实采样时刻。
  function getPoint(s,u){
    const pts=s.pts;
    let l=0,r=pts.length-1;
    while(l<r-1){
      const m=(l+r)>>1;
      if(pts[m][0]<=u)l=m;
      else r=m;
    }
    const a=pts[l],b=pts[r];
    if(s.style==='dots')return Math.abs(a[0]-u)<Math.abs(b[0]-u)?a:b;
    return [u,b[0]===a[0]?b[1]:a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0])];
  }
  const legend=(style,label)=>'<span><b class="key '+style+'"></b>'+label+'</span>';

  /**
   * mount(figure, index, icon, onSelect) 挂载一次图表。update(data) 刷新现有控件，
   * resize 时按容器宽度重排刻度。onSelect 仅用于第三课点选谐波。
   */
  function mount(figure,index,icon,onSelect){
    figure.innerHTML='<figcaption></figcaption><div class="graph"><svg aria-hidden="true"></svg><div class="tip" hidden></div></div><div class="graph-help"></div>';
    const head=figure.querySelector('figcaption'),graph=figure.querySelector('.graph');
    const svg=graph.querySelector('svg'),tip=graph.querySelector('.tip'),help=figure.querySelector('.graph-help');
    let chart,w,h,x0,x1,y0,y1,bw,x,y,active=false,u=.25,lastSize='';
    function draw(){
      if(!chart)return;
      const d=chart;
      const bars=!!d.values;
      w=graph.clientWidth;h=graph.clientHeight;
      if(w<50||h<50)return;
      lastSize=w+'x'+h;
      const small=w<450;
      const digits=Math.max(...(bars?[d.top]:d.y).map(n=>Math.floor(Math.log10(Math.abs(n)||1))+1));
      x0=(small?34:43)+Math.max(0,digits-2)*7;x1=w-(small?12:19);
      y0=13;y1=h-(small?24:25);
      const [min,max]=bars?[0,d.top]:d.y;
      const zero=between(0,min,max),mid=Math.abs(min+max)<1e-8;
      x=n=>x0+n*(x1-x0);
      y=n=>y1-(n-min)/(max-min)*(y1-y0);
      const clip='limits-'+index;
      let s='<defs><clipPath id="'+clip+'"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath>'+
        '<linearGradient id="fill-'+index+'" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#53edc9" stop-opacity=".13"/><stop offset="1" stop-color="#53edc9" stop-opacity=".05"/></linearGradient>'+
        '<linearGradient id="bar-'+index+'" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#69f4d2"/><stop offset="1" stop-color="#25bda1"/></linearGradient></defs>'+
        '<rect class="frame" x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/>';
      const ny=d.selectable?3:mid?6:4;
      const prec=max-min<.2?3:2;
      for(let j=0;j<=ny;j++){
        let val=min+j*(max-min)/ny;
        if(d.selectable)val=j*.5;
        const yy=coord(y(val));
        s+=path('M'+x0+' '+yy+'H'+x1,Math.abs(val)<1e-8?'zero':'grid');
        s+=text(x0-8,yy+3.6,round(val,prec),'end');
        if(j<ny&&!bars)s+=path('M'+x0+' '+coord(y(val+(max-min)/ny/2))+'H'+x1,'grid minor');
      }
      if(bars){
        bw=(x1-x0)/d.values.length;
        d.values.forEach((v,j)=>{
          const xx=x0+(j+.5)*bw;
          const width=Math.min(bw*.37,42);
          if(d.base){
            const yy=y(d.base[j]);
            s+='<rect class="ghost" x="'+(xx-width/2)+'" y="'+yy+'" width="'+width+'" height="'+(y1-yy)+'" rx="2"/>';
            s+=path('M'+(xx-width/2-1)+' '+yy+'h'+(width+2),'amp');
          }
          if(v>0)s+='<rect class="column" fill="url(#bar-'+index+')" x="'+(xx-width/2)+'" y="'+y(v)+'" width="'+width+'" height="'+(y1-y(v))+'" rx="2"/>';
          if(!d.base||(!small&&j<d.count))s+=text(xx,y(v)-6,round(v,d.base?2:1),'middle','bar-val');
          s+=text(xx,y1+17,d.labels[j],'middle',d.selectable&&j<d.count?'kept':'');
        });
      }else{
        const ticks=d.decades||d.ticks||4;
        for(let j=0;j<=ticks;j++){
          const xx=coord(x(j/ticks));
          const val=d.decades?d.lo*10**j:d.span*j/ticks;
          const label=d.decades&&val>=1e6?(val/1e6)+'M':d.decades&&val>=1000?(val/1000)+'k':round(val,d.span<1?3:2);
          const align=j===ticks?'end':j===0?'start':'middle';
          s+=path('M'+xx+' '+y0+'V'+y1,'grid')+text(xx,y1+17,label,align);
          if(j<ticks){
            for(let k=1;k<(d.decades?9:4);k++){
              const u=(j+(d.decades?Math.log10(k+1):k/4))/ticks;
              s+=path('M'+coord(x(u))+' '+y0+'V'+y1,'grid minor');
            }
          }
        }
        s+='<g clip-path="url(#'+clip+')">';
        if(d.ref!=null)s+=path('M'+x0+' '+y(d.ref)+'H'+x1,'guide');
        if(d.mark!=null)s+=path('M'+x(d.mark)+' '+y0+'V'+y1,'guide');
        for(const series of d.series){
          if(series.style==='dots'){
            s+=series.pts.map(([u,v])=>'<circle class="sample" cx="'+x(u)+'" cy="'+y(v)+'" r="3.8"/>').join('');
            continue;
          }
          const coords=series.pts.map(([u,v])=>pt(x(u),y(v)));
          const shape='M'+coords.join('L');
          if(series.style==='out'&&index===0&&!d.decades)
            s+='<path d="'+shape+'L'+pt(x1,y(zero))+'L'+pt(x0,y(zero))+'Z" fill="url(#fill-'+index+')"/>';
          s+=path(shape,'trace '+series.style);
          if(d.mark!=null){
            const [mx,my]=getPoint(series,d.mark);
            s+='<circle class="marker '+series.style+'" r="4" cx="'+x(mx)+'" cy="'+y(my)+'"/>';
          }
        }
        s+='</g>';
      }
      svg.setAttribute('viewBox','0 0 '+w+' '+h);
      svg.innerHTML=s+'<g class="cross"></g>';
      if(active)inspect();
    }
    function inspect(){
      if(!chart||!x)return;
      active=true;
      const d=chart;
      const i=d.values?between(Math.floor(u*d.values.length),0,d.values.length-1):0;
      let xx=d.values?x0+(i+.5)*bw:x(u);
      const unit=d.xLabel||'';
      let details,extra='';
      if(d.values){
        details=d.labels[i]+' '+unit;
        if(d.base)details+='<br>第 '+(i*2+1)+' 次 · 理想 '+round(d.base[i],3)+' V<br>当前 ';
        else details+=' · ';
        details+=round(d.values[i],3)+' '+d.unit;
      }else{
        const value=d.decades?d.lo*10**(u*d.decades):u*d.span;
        details=round(value,3)+' '+unit;
        for(const series of d.series){
          const [a,v]=getPoint(series,u);
          details+='<br>'+(series.name||d.title)+' '+round(v,3)+' '+d.unit;
          if(series.style==='dots')details+=' @ '+round(a*d.span,3)+' ms';
          extra+='<circle cx="'+x(a)+'" cy="'+y(v)+'" r="4" class="marker '+series.style+'"/>';
        }
      }
      svg.querySelector('.cross').innerHTML=path('M'+xx+' '+y0+'V'+y1,'cursor')+extra;
      tip.innerHTML=details;tip.hidden=false;
      tip.style.left=between(xx>w/2?xx-tip.offsetWidth-10:xx+10,0,w-tip.offsetWidth)+'px';
      graph.setAttribute('aria-valuenow',d.selectable?i+1:Math.round(1000*u));
      graph.setAttribute('aria-valuetext',details.replaceAll('<br>','，'));
    }
    function clear(){
      active=false;tip.hidden=true;
      const group=svg.querySelector('.cross');if(group)group.innerHTML='';
    }
    function point(e){
      if(!x||!chart)return;
      u=between((e.clientX-graph.getBoundingClientRect().left-x0)/(x1-x0),0,1);
      inspect();
    }
    graph.addEventListener('pointermove',point);
    graph.addEventListener('pointerdown',point);
    graph.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')clear();});
    graph.addEventListener('pointercancel',clear);
    graph.addEventListener('blur',clear);
    graph.addEventListener('click',e=>{
      if(!chart.selectable)return;
      point(e);
      onSelect(between(Math.floor(u*10)+1,1,10));
      clear();
    });
    graph.addEventListener('keydown',e=>{
      if(e.key==='Escape'){clear();return;}
      const keys=['ArrowRight','ArrowUp','ArrowLeft','ArrowDown','Home','End'];
      if(!keys.includes(e.key))return;
      e.preventDefault();
      const inc=keys.indexOf(e.key)<2?1:-1;
      if(chart.selectable){
        const count=e.key==='Home'?1:e.key==='End'?10:between(chart.count+inc,1,10);
        u=(count-.5)/10;onSelect(count);
      }else{
        const step=chart.values?1/chart.values.length:e.shiftKey?.05:.005;
        u=between(e.key==='Home'?0:e.key==='End'?1:u+inc*step,0,1);
      }
      inspect();
    });
    const observer=new ResizeObserver(()=>{
      if(lastSize!==graph.clientWidth+'x'+graph.clientHeight)draw();
    });
    observer.observe(graph);
    graph.tabIndex=0;
    graph.setAttribute('role','slider');
    return data=>{
      const d=chart=data;
      clear();
      const keys=d.base?legend('base','理想幅度')+legend('bar','当前幅度'):
        d.series?d.series.filter(s=>s.name).map(s=>legend(s.style,s.name)).join(''):'';
      head.innerHTML='<h2>'+icon(d.selectable?'spectrum':d.values?'bars':'wave')+d.title+'</h2><div class="legend">'+keys+'</div>';
      help.innerHTML='<span>'+(d.caption||'横向滑动读数')+'</span><span class="units">纵轴 '+d.unit+(d.xLabel?'　横轴 '+d.xLabel:'')+'</span>';
      graph.classList.toggle('pick',!!d.selectable);
      graph.setAttribute('aria-label',d.title+'，'+(d.selectable?'用左右键调整谐波项数':'用左右键移动读数光标'));
      graph.setAttribute('aria-valuemin',d.selectable?1:0);
      graph.setAttribute('aria-valuemax',d.selectable?10:1000);
      graph.setAttribute('aria-valuenow',d.selectable?d.count:Math.round(u*1000));
      graph.removeAttribute('aria-valuetext');
      if(d.selectable)u=(d.count-.5)/10;
      draw();
    };
  }
  globalThis.CircuitPlots={mount};
})();
