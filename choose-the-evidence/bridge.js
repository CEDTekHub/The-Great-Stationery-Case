(() => {
  const inHub = window.parent !== window;
  const missionHome = document.querySelector('#home');
  missionHome.textContent = '← Mission Map';
  missionHome.setAttribute('aria-label','Back to Mission Map');
  missionHome.classList.add('missionBack');
  const header=document.querySelector('header');
  const badge=document.createElement('img');
  badge.className='windowLogo';badge.alt='';badge.src=art.logo;
  missionHome.after(badge);
  const controls=header.querySelector('nav,.tools')||header;
  if((typeof mission!=='undefined'&&mission.mode==='evidence')||
    document.title.startsWith('Two-Team Evidence Dash'))evidenceView.attachScanner(controls);
  const projectButton=document.querySelector('#project');
  const fullButton=document.querySelector('#full');
  function updateDisplay(){
    if(projectButton){
      projectButton.setAttribute('aria-pressed',Boolean(settings.project));
      projectButton.textContent=settings.project?'Exit Project Mode':'Project Mode';
    }
    if(fullButton){
      fullButton.hidden=false;
      fullButton.textContent=(document.fullscreenElement||(inHub&&window.parent.document.fullscreenElement))?'Exit Full Screen':'Full Screen';
    }
  }
  document.addEventListener('fullscreenchange',updateDisplay);
  if(inHub)window.parent.document.addEventListener('fullscreenchange',updateDisplay,{signal:windowAbort().signal});
  function windowAbort(){
    const controller=new AbortController();
    window.addEventListener('pagehide',()=>controller.abort(),{once:true});
    return controller;
  }
  document.addEventListener('click',async event=>{
    if(!event.target.closest('#full,[data-action="full"]'))return;
    event.preventDefault();event.stopImmediatePropagation();
    try{
      const host=inHub?window.parent.document:document;
      if(host.fullscreenElement)await host.exitFullscreen();
      else if(document.fullscreenElement)await document.exitFullscreen();
      else if(host.documentElement.requestFullscreen)await host.documentElement.requestFullscreen();
      else setSetting('project',!settings.project);
    }catch{
      try{await document.documentElement.requestFullscreen();}
      catch{setSetting('project',true);}
    }
    updateDisplay();
  },true);
  updateDisplay();
  const common = ['audio','sfx','project'];
  const effectKey = Object.hasOwn(settings,'effects') ? 'effects' : 'sfx';
  const original = setSetting;
  const send = detail=>window.parent.postMessage({source:'stationery-mission',...detail},'*');
  function stop() { window.speechSynthesis?.cancel(); }
  function back() {
    stop();
    if (inHub) send({type:'back'});
    else location.href='../index.html#map';
  }
  document.addEventListener('click',event=>{
    if (!event.target.closest('#home, [data-action="home"]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    back();
  },true);
  window.addEventListener('pagehide',stop);
  if (!inHub) return;
  setSetting=(key,value)=>{
    original(key,value);
    updateDisplay();
    const shared=key===effectKey?'sfx':key;
    if (common.includes(shared)) send({type:'setting',key:shared,value:Boolean(value)});
  };
  let initialized=false;
  window.addEventListener('message',event=>{
    if (event.source!==window.parent||event.data?.source!=='stationery-hub') return;
    const detail=event.data;
    if (detail.type==='stop') stop();
    if (detail.type!=='init'||initialized) return;
    initialized=true;
    for (const key of common) {
      const local=key==='sfx'?effectKey:key;
      const incoming=detail.settings?.[key];
      if (typeof incoming==='boolean'&&settings[local]!==incoming) original(local,incoming);
    }
    if (detail.mode==='review') {
      if (typeof handle==='function') handle('reviewOnly');
      else act('reviewOnly');
    } else if (typeof go==='function') go('levels');
    else navigate('levels');
    updateDisplay();
  });
  send({type:'ready'});
})();
