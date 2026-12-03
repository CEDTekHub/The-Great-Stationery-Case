/* Geometry and scanner shared by the three missions. */
const evidenceView = (() => {
  const inside = {
    box:[51,67,44,42,34],bag:[58,63,39,36,22],
    'pencil case':[48,76,43,34,42],bin:[50,47,41,37,27]
  };
  const underneath = {
    desk:[49,76,43,22,42],chair:[51,76,39,20,42],raised:[51,86,35,16,42]
  };
  const legs = {
    desk:'polygon(2% 58%, 25% 48%, 27% 69%, 77% 69%, 80% 36%, 100% 43%, 100% 100%, 74% 100%, 72% 74%, 27% 74%, 27% 100%, 0 100%)',
    chair:'polygon(9% 60%, 92% 60%, 100% 100%, 63% 100%, 54% 68%, 33% 68%, 28% 100%, 0 100%)',
    raised:'polygon(0 72%, 100% 72%, 100% 100%, 0 100%)'
  };
  const tool = '<button type="button" class="xrayToggle" aria-pressed="false" title="Hover to scan, or tap to enable touch scanning. Use arrow keys to move the lens."><span aria-hidden="true">◉</span> X-ray</button>';
  function geometry(variant,relation,item,[x,y]) {
    const long = ['pen','pencil','ruler','marker'].includes(item);
    if (relation==='in') {
      const [cx,cy,w,h,angle]=inside[variant];
      return [cx,cy,w,h,long?angle:0];
    }
    if (relation==='under') {
      const [cx,cy,w,h,angle]=underneath[variant];
      return [cx,cy,w,h,long?angle:0];
    }
    const height=36;
    return [x,y-height*.40,45,height,long?32:0];
  }
  function foreground(variant,relation,src,css,rims) {
    const clip = relation==='in'?rims[variant]:relation==='under'?legs[variant]:null;
    return clip ? '<img class="'+css+' obstruction" src="'+src+'" alt="" style="clip-path:'+clip+'">' : '';
  }
  let roaming=false;
  let master;
  let scene;
  let layer;
  let locked = false;
  let point = [0,0];
  function clear() {
    layer?.remove();
    scene?.querySelector('.xrayToggle')?.setAttribute('aria-pressed','false');
    scene?.classList.remove('scannerOn');
    scene=layer=null;
    locked=false;
  }
  function move(x,y) {
    if (!scene||!layer) return;
    const box=scene.getBoundingClientRect();
    point=[Math.min(box.width,Math.max(0,x)),Math.min(box.height,Math.max(0,y))];
    const radius=Math.max(60,Math.min(120,box.height*.26));
    layer.style.setProperty('--scan-x',point[0]+'px');
    layer.style.setProperty('--scan-y',point[1]+'px');
    layer.style.setProperty('--scan-r',radius+'px');
  }
  function show(next) {
    if (next===scene&&layer) return;
    clear();
    scene=next;
    scene.classList.add('scannerOn');
    const copy=scene.cloneNode(true);
    copy.classList.add('xrayCopy');
    copy.classList.remove('scannerOn');
    copy.removeAttribute('id');
    copy.querySelectorAll('.obstruction,.xrayToggle,.zone,.captionChip').forEach(node=>node.remove());
    copy.querySelectorAll('button').forEach(button=>{
      button.tabIndex=-1;
      for (const name of ['data-action','data-inspect','aria-label']) button.removeAttribute(name);
    });
    layer=document.createElement('div');
    layer.className='xrayLayer';
    layer.setAttribute('aria-hidden','true');
    layer.inert=true;
    layer.append(copy,document.createElement('i'));
    scene.append(layer);
    move(scene.clientWidth/2,scene.clientHeight/2);
  }
  document.addEventListener('pointerover',event=>{
    const button=event.target.closest('.xrayToggle');
    if (button&&event.pointerType==='mouse'&&!locked) show(button.closest('.scene'));
  });
  document.addEventListener('pointermove',event=>{
    if(roaming){
      const next=event.target.closest('.scene,.dashPhoto,.stage');
      if(next&&!next.classList.contains('xrayCopy'))show(next);
    }
    if (!scene) return;
    if (!scene.isConnected) return clear();
    if (!scene.contains(event.target)) {
      if (!locked) clear();
      return;
    }
    const box=scene.getBoundingClientRect();
    move(event.clientX-box.left,event.clientY-box.top);
  });
  document.addEventListener('pointerdown',event=>{
    if(roaming){
      const next=event.target.closest('.scene,.dashPhoto,.stage');
      if(next)show(next);
    }
    if ((!locked&&!roaming)||!scene?.contains(event.target)||event.target.closest('.xrayToggle')) return;
    const box=scene.getBoundingClientRect();
    move(event.clientX-box.left,event.clientY-box.top);
  },true);
  function syncSwitches() {
    document.body.classList.toggle('xrayRoaming',roaming);
    for(const button of document.querySelectorAll('.globalScanner'))
      button.setAttribute('aria-pressed',roaming);
  }
  function bindScanner(button,scope='#app') {
    button.classList.add('globalScanner');
    button.title='Turn on X-ray, then move over a picture or drag across it';
    button.setAttribute('aria-pressed',roaming);
    button.onclick=()=>{
      roaming=!roaming;
      syncSwitches();
      if(!roaming){clear();return;}
      const first=button.closest('dialog')?.querySelector('.scene')||
        document.querySelector(scope)?.querySelector('.scene,.dashPhoto,.stage');
      if(first)show(first);
    };
  }
  function attachScanner(header) {
    master=document.createElement('button');
    master.type='button';master.textContent='X-ray';
    header.append(master);
    bindScanner(master);
  }
  document.addEventListener('pointerup',event=>{
    if(roaming&&scene?.contains(event.target))event.stopImmediatePropagation();
  },true);
  let last;
  document.addEventListener('click',event=>{
    const button = event.target.closest('.xrayToggle');
    if (button) {
      event.stopImmediatePropagation();
      if (locked&&scene===button.closest('.scene')) return clear();
      show(button.closest('.scene'));
      locked=true;
      button.setAttribute('aria-pressed','true');
      return;
    }
    const direct=event.target.closest('[data-inspect]');
    const holder=event.target.closest('.prop[data-loc], .clue');
    const target=direct || holder?.querySelector('[data-inspect]');
    if ((locked||roaming)&&scene&&scene.contains(event.target)&&event.detail!==0) {
      event.stopImmediatePropagation();
      return;
    }
    if (!target||event.detail===0) return;
    const now=performance.now();
    if (!last||last.target!==target||now-last.time>850) {
      last={target,time:now};
      event.stopImmediatePropagation();
      return;
    }
    last=null;
    if (!direct) {
      event.stopImmediatePropagation();
      target.click();
    }
  },true);
  document.addEventListener('keydown',event=>{
    if (!scene) return;
    if (event.key==='Escape') {roaming=false;syncSwitches();return clear();}
    if (!event.target.closest('.xrayToggle,.globalScanner')) return;
    const offsets={ArrowLeft:[-25,0],ArrowRight:[25,0],ArrowUp:[0,-25],ArrowDown:[0,25]};
    const offset=offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    move(point[0]+offset[0],point[1]+offset[1]);
  });
  new MutationObserver(()=>{if(scene&&!scene.isConnected) clear();}).observe(document.body,{childList:true,subtree:true});
  return {geometry,foreground,tool,attachScanner,bindScanner};
})();
