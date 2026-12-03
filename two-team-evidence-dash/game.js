const decks = [[{"item": "pen", "answer": {"relation": "in", "location": "box"}, "choices": [{"relation": "in", "location": "box"}, {"relation": "on", "location": "box"}, {"relation": "under", "location": "box"}]}, {"item": "pencil", "answer": {"relation": "on", "location": "box"}, "choices": [{"relation": "in", "location": "box"}, {"relation": "on", "location": "box"}, {"relation": "under", "location": "box"}]}, {"item": "eraser", "answer": {"relation": "under", "location": "box"}, "choices": [{"relation": "in", "location": "box"}, {"relation": "on", "location": "box"}, {"relation": "under", "location": "box"}]}, {"item": "book", "answer": {"relation": "in", "location": "box"}, "choices": [{"relation": "in", "location": "box"}, {"relation": "on", "location": "box"}, {"relation": "under", "location": "box"}]}, {"item": "ruler", "answer": {"relation": "on", "location": "box"}, "choices": [{"relation": "in", "location": "box"}, {"relation": "on", "location": "box"}, {"relation": "under", "location": "box"}]}, {"item": "marker", "answer": {"relation": "under", "location": "box"}, "choices": [{"relation": "in", "location": "box"}, {"relation": "on", "location": "box"}, {"relation": "under", "location": "box"}]}], [{"item": "pen", "answer": {"relation": "in", "location": "box"}, "choices": [{"relation": "in", "location": "box"}, {"relation": "on", "location": "box"}, {"relation": "in", "location": "bag"}]}, {"item": "pencil", "answer": {"relation": "on", "location": "desk"}, "choices": [{"relation": "on", "location": "desk"}, {"relation": "under", "location": "desk"}, {"relation": "on", "location": "chair"}]}, {"item": "eraser", "answer": {"relation": "under", "location": "chair"}, "choices": [{"relation": "under", "location": "chair"}, {"relation": "on", "location": "chair"}, {"relation": "under", "location": "desk"}]}, {"item": "book", "answer": {"relation": "in", "location": "box"}, "choices": [{"relation": "in", "location": "box"}, {"relation": "under", "location": "box"}, {"relation": "in", "location": "bag"}]}, {"item": "ruler", "answer": {"relation": "on", "location": "box"}, "choices": [{"relation": "on", "location": "box"}, {"relation": "under", "location": "box"}, {"relation": "on", "location": "desk"}]}, {"item": "marker", "answer": {"relation": "under", "location": "desk"}, "choices": [{"relation": "under", "location": "desk"}, {"relation": "on", "location": "desk"}, {"relation": "under", "location": "box"}]}], [{"item": "pen", "answer": {"relation": "in", "location": "pencil case"}, "locations": ["pencil case", "box", "bag"]}, {"item": "pencil", "answer": {"relation": "under", "location": "desk"}, "locations": ["desk", "chair", "box"]}, {"item": "eraser", "answer": {"relation": "in", "location": "bin"}, "locations": ["bin", "bag", "pencil case"]}, {"item": "book", "answer": {"relation": "on", "location": "box"}, "locations": ["box", "desk", "chair"]}, {"item": "ruler", "answer": {"relation": "under", "location": "chair"}, "locations": ["chair", "desk", "box"]}, {"item": "marker", "answer": {"relation": "on", "location": "bag"}, "locations": ["bag", "chair", "box"], "pose": "bag-flat"}]];
'use strict';
const app=document.querySelector('#app'), panel=document.querySelector('#settings');
const items=['pen','pencil','eraser','book','ruler','marker'];
const places=['desk','box','chair','bag','pencil case','bin'];
const relations=['in','on','under'];
const titles=['Read and Match','Listen and Match','Look and Report'];
const photos=['logo','room','closed','raised','bag-flat',...items,...places,'speaker','camera','timer','stamp','incorrect','swap'];
const art = Object.fromEntries(photos.map(name => [name, 'assets/' + name.replace(' ','_') + '.webp']));
const statusNames={correct:'Correct',exhausted:'Two attempts used',passed:'Passed',timeout:'Time expired',open:'Ready'};
const aspect={desk:457/426,box:555/420,chair:374/465,bag:433/477,'bag-flat':1.79,'pencil case':481/350,bin:383/458,closed:720/523,raised:707/580};
const contact={desk:[55,21],chair:[50,57],closed:[49,16],'bag-flat':[53,58]};
const rims={
 box:'polygon(0% 65%,15% 70%,28% 54%,39% 62%,98% 46%,100% 100%,0 100%)',
 bag:'polygon(0 65%,30% 66%,62% 64%,84% 58%,100% 54%,100% 100%,0 100%)',
 'pencil case':'polygon(0 68%,28% 76%,63% 77%,88% 69%,100% 55%,100% 100%,0 100%)',
 bin:'polygon(0 30%,19% 38%,43% 46%,65% 43%,87% 34%,100% 22%,100% 100%,0 100%)'
};
function read(key,fallback){try{return JSON.parse(localStorage.getItem('evidence-dash-'+key))??fallback;}catch{return fallback;}}
function save(key,value){try{localStorage.setItem('evidence-dash-'+key,JSON.stringify(value));}catch{}}
let settings={audio:true,sfx:true,project:false,timed:false,seconds:30,quiet:false,clue:false,names:['Team A','Team B'],...read('settings',{})};
const histories=read('history',{});
let screen='levels',run,review,menu=false,clock=0,audioToken=0,audioContext,lastReplay=-Infinity;
const contacts=new Map();
const pic=(name,css='',alt='')=>'<img class="'+css+'" alt="'+alt+'" draggable="false" src="'+art[name]+'">';
const button=(label,action,css='',attrs='')=>'<button type="button" data-action="'+action+'" class="'+css+'" '+attrs+'>'+label+'</button>';
const question=entry=>'Where’s the '+entry.item+'?';
const sentence=desc=>'It’s '+desc.relation+' the '+desc.location+'.';
const equal=(a,b)=>a.relation===b.relation&&a.location===b.location;
const escapeText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const team=i=>escapeText(settings.names[i]);
const active=()=>run.cases[run.index];
const sayStatus=text=>{document.querySelector('#live').textContent=text;};
const shuffle=values=>{
 const copy=[...values];
 for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
 return copy;
};
function voice(){
 if(!settings.audio)return;
 const voices=window.speechSynthesis?.getVoices()||[];
 const rating=v=>Number(v.lang.toLowerCase()==='en-us')*4+Number(/natural|premium|enhanced|google/i.test(v.name));
 return voices.filter(v=>v.lang.toLowerCase().startsWith('en')).sort((a,b)=>rating(b)-rating(a))[0];
}
function stopSpeech(){audioToken++;window.speechSynthesis?.cancel();}
function speak(text,onFinish){
 stopSpeech();
 const chosen=voice();
 if(!chosen){onFinish?.(false);return;}
 const token=audioToken;
 const line=new SpeechSynthesisUtterance(text);
 line.voice=chosen;line.lang=chosen.lang;line.rate=.88;
 line.onend=()=>{if(token===audioToken)onFinish?.(true);};
 line.onerror=()=>{if(token===audioToken)onFinish?.(false);};
 try{speechSynthesis.speak(line);}catch{onFinish?.(false);}
}
function sound(){
 if(!settings.sfx)return;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  audioContext??=new Audio();audioContext.resume().catch(()=>{});
  const oscillator=audioContext.createOscillator(),gain=audioContext.createGain(),t=audioContext.currentTime;
  oscillator.frequency.setValueAtTime(620,t);
  oscillator.frequency.exponentialRampToValueAtTime(820,t+.14);
  gain.gain.setValueAtTime(.027,t);gain.gain.exponentialRampToValueAtTime(.001,t+.17);
  oscillator.connect(gain).connect(audioContext.destination);oscillator.start(t);oscillator.stop(t+.18);
 }catch{}
}
function nextDeck(level){
 const order=shuffle(decks[level]);
 const signature=()=>order.map(entry=>entry.item).join(',');
 if(signature()===read('order-'+level,''))order.push(order.shift());
 save('order-'+level,signature());return order;
}
function lanesFor(entry){
 const pool=entry.choices||entry.locations;
 return [0,1].map(()=>({cards:shuffle(pool),status:'open',misses:0,wrong:new Set(),relation:null,location:null,failed:null}));
}
function releaseInputs(){contacts.clear();}
function cancelClock(){clearInterval(clock);clock=0;}
function clearActive(){cancelClock();stopSpeech();releaseInputs();}
function start(level){
 clearActive();menu=false;screen='game';
 run={level,cases:nextDeck(level),index:0,results:[],scores:[0,0],display:[0,0]};
 prepare();
 if(voice())playCue();
}
function prepare(){
 clearActive();
 run.lanes=lanesFor(active());
 run.phase='ready';run.remaining=settings.seconds*1000;run.deadline=0;run.paused=false;run.cue='waiting';
 draw('startCase');
}
function cueText(){
 const entry=active();
 return question(entry)+(run.level===2?'':' '+sentence(entry.answer));
}
function begin(){
 if(run.phase!=='ready'||run.paused)return;
 if(!artReady){
  const round=run,index=run.index;
  mediaReady.then(()=>{if(screen==='game'&&run===round&&run.index===index)begin();});
  return;
 }
 stopSpeech();
 run.phase='play';run.cue='played';
 if(settings.timed){run.deadline=performance.now()+run.remaining;clock=setInterval(updateClock,90);}
 draw();
}
function playCue(){
 const now=performance.now();
 if(now-lastReplay<550||run.paused)return;
 lastReplay=now;
 if(run.phase!=='ready')return speak(cueText());
 if(!voice())return sayStatus('Read the clue aloud, then press Start.');
 run.cue='reading';
 draw('startCase');
 speak(cueText(),ok=>{
  if(screen!=='game'||run.phase!=='ready'||run.paused)return;
  if(ok)begin();
  else {run.cue='waiting';draw('startCase');}
 });
}
function updateClock(){
 if(run?.phase!=='play'||run.paused||!settings.timed)return;
 run.remaining=Math.max(0,run.deadline-performance.now());
 const node=document.querySelector('#clock');
 if(node)node.textContent=Math.ceil(run.remaining/1000)+' s';
 if(run.remaining===0)reveal('timeout');
}
function togglePause(){
 if(run.phase==='ready'||run.phase==='play'){
  if(!run.paused){
   updateClock();
   if(run.phase==='result')return;
   run.paused=true;run.cue='waiting';clearActive();
  }else{
   run.paused=false;
   if(run.phase==='play'&&settings.timed){run.deadline=performance.now()+run.remaining;clock=setInterval(updateClock,90);}
  }
  menu=false;draw(run.paused?'pause':'startCase');
 }
}
function photo(item,placement){
 const {relation,location}=placement;
 const variant=location==='box'?(relation==='on'?'closed':relation==='under'?'raised':'box'):
  location==='bag'&&relation==='on'?'bag-flat':location;
 const [x,anchor,w,h,angle]=evidenceView.geometry(variant,relation,item,contact[variant]||[50,50]);
 const depth={box:8,bag:3,'pencil case':6,bin:3};
 const y=anchor-(relation==='in'?depth[variant]||0:0);
 const css='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;rotate:'+angle+'deg';
 return '<div class="dashPhoto"><div class="dashPair" style="--aspect:'+aspect[variant]+'">'+pic(variant,'dashProp')+
  '<img src="'+art[item]+'" alt="" class="dashItem'+(relation==='in'?' concealed':'')+'" style="'+css+'">'+
  evidenceView.foreground(variant,relation,art[variant],'dashProp dashRim',rims)+'</div></div>';
}
function scoreHeader(i){
 return '<div class="score glass" id="score-'+i+'"><strong>'+team(i)+'</strong><span class="scoreLabel">Score</span><span class="points">'+run.display[i]+'</span><span class="scoreTotal">/ 6</span><span class="pointPop" aria-hidden="true"></span></div>';
}
function laneControls(i){
 const lane=run.lanes[i],entry=active();
 if(lane.status!=='open')return '<div class="locked"><p>Locked</p></div>';
 const enabled=run.phase==='play'&&!run.paused;
 const disabled=enabled?'':'disabled';
 if(run.level<2)return '<div class="tiles">'+lane.cards.map((placement,j)=>button(photo(entry.item,placement)+
   (lane.wrong.has(j)?'<span class="wrongMark">'+pic('incorrect')+'</span>':''),
   'pick:'+i+':'+j,'dashChoice'+(lane.wrong.has(j)?' rejected':''),'data-lane-input aria-label="Picture '+(j+1)+
   '" '+(lane.wrong.has(j)?'disabled':disabled))).join('')+'</div>';
 return '<div class="pairChoices"><div class="actions">'+relations.map(rel=>button(rel,'relation:'+i+':'+rel,'',
  'data-lane-input aria-pressed="'+(lane.relation===rel)+'" '+disabled)).join('')+'</div><div class="places">'+
  lane.cards.map(location=>button(pic(location==='bag'&&entry.pose==='bag-flat'?'bag-flat':location)+location,
   'location:'+i+':'+location,'place', 'data-lane-input aria-pressed="'+(lane.location===location)+'" '+disabled)).join('')+
  '</div><div class="actions">'+button('Lock Answer','lock:'+i,'gold','data-lane-input '+(canLock(i)?'': 'disabled'))+'</div></div>';
}
function canLock(i){
 const lane=run.lanes[i];
 return run.phase==='play'&&!run.paused&&lane.status==='open'&&lane.relation&&lane.location&&
  lane.failed!==lane.relation+'|'+lane.location;
}
function laneArea(i){
 return '<section class="lane glass" aria-label="'+team(i)+' choices"><div class="laneContents" id="lane-'+i+'">'+laneControls(i)+
  '</div><p class="laneFeedback" id="feedback-'+i+'" role="status">'+(run.lanes[i].status==='open'&&run.lanes[i].misses?'× Try again':'')+'</p></section>';
}
function topLine(){
 return '<div class="bar">'+button('← Levels','levels')+'<h1>'+titles[run.level]+'</h1><small>Case '+(run.index+1)+'/6</small></div>';
}
function clockText(){
 return settings.timed?Math.ceil(run.remaining/1000)+' s':'Untimed';
}
function clue(){
 const entry=active();
 const show=run.level===0||(run.level===1&&(settings.clue||!voice()));
 return '<div class="sharedClue glass"><div class="clueLine">'+pic(entry.item,'targetIcon',entry.item)+
  '<h2>'+question(entry)+'</h2>'+button(pic('speaker','smallIcon')+' '+(run.phase==='ready'?'Play Clue':'Replay Clue'),'cue')+
  '<span class="clockTag">'+pic('timer','smallIcon')+' <b id="clock">'+clockText()+'</b></span></div>'+
  (show?'<p class="cueAnswer">'+sentence(entry.answer)+'</p>':'')+'</div>';
}
function evidencePanel(entry){
 return '<div class="sharedEvidence glass">'+photo(entry.item,entry.answer)+'</div>';
}
function playing(){
 const pre=run.phase==='ready';
 const extra=run.level===2?evidencePanel(active()):'';
 return '<div class="dashField'+(run.level===2?' reportMode':'')+'">'+clue()+extra+
  '<div class="scores">'+scoreHeader(0)+scoreHeader(1)+'</div><div class="lanes">'+laneArea(0)+laneArea(1)+'</div>'+
  (pre?'<div class="actions startLine">'+button(run.cue==='reading'?'Start Now':'Start','startCase','gold')+
   '<span>'+(run.cue==='reading'?'The case starts after the clue.':voice()?'Play the clue or read it aloud before Start.':'Read the clue aloud before Start.')+'</span></div>':'')+'</div>';
}
function how(){
 return '<div class="cover glass">'+pic('logo','dashLogo','Two-Team Evidence Dash')+
 '<h2>One clue. Two teams.</h2><p>Each team answers in its own lane. Rotate players after each case.</p></div>';
}
function levels(){
 return '<section class="levels">'+how()+'<div class="levelCards">'+titles.map((title,level)=>
  button('<small>LEVEL '+(level+1)+'</small><strong>'+title+'</strong>','start:'+level)).join('')+
  '</div><div class="actions">'+button('Review Only','reviewOnly')+'</div></section>';
}
function result(){
 const entry=active();
 return '<div class="pairReview">'+evidencePanel(entry)+'<div class="reviewText glass"><h2>'+question(entry)+'</h2>'+
  '<p class="model">'+sentence(entry.answer)+'</p><div class="resultTeams">'+run.lanes.map((lane,i)=>
  '<p><strong>'+team(i)+'</strong><br>'+statusNames[lane.status]+' · '+run.scores[i]+' / 6'+(settings.quiet&&lane.status==='correct'?' · +1':'')+'</p>').join('')+'</div>'+
  '<div class="actions">'+button('Replay Question','q')+button('Replay Answer','a')+'</div><p class="sayLine">One player from each team says the answer.</p></div></div>';
}
function summary(){
 const [a,b]=run.scores;
 const result=a===b?'Tie!':team(a>b?0:1)+' wins!';
 return '<div class="cover glass">'+pic('stamp')+'<h2>'+result+'</h2><div class="resultTeams">'+
  '<p>'+team(0)+'<br>'+a+' / 6</p><p>'+team(1)+'<br>'+b+' / 6</p></div>'+
  '<div class="actions">'+button('Level Review','summaryReview','gold')+button('Play Again','start:'+run.level)+'</div></div>';
}
function game(){
 if(run.phase==='summary')return '<section class="screen">'+topLine()+summary()+'</section>';
 let stage;
 if(run.paused)stage='<div class="cover glass">'+pic('timer')+'<h2>Paused</h2><p>'+clockText()+'</p>'+button('Resume','pause','gold')+'</div>';
 else if(run.phase==='swap')stage='<div class="cover glass">'+pic('swap')+'<h2>Swap Players</h2><p>One new player from each team.</p>'+button('Continue','continue','gold')+'</div>';
 else stage=run.phase==='result'?result():playing();
 return '<section class="screen">'+topLine()+stage+(run.phase==='result'?'<div class="actions">'+
  button(run.index===5?'Scores':'Next','next','gold')+'</div>':'')+'</section>';
}
function openReview(level,only){
 clearActive();screen='review';menu=false;
 review={level,only,index:0,show:!only,cases:only?histories[level]||decks[level]:run.results};
 draw();
}
function reviewPage(){
 const entry=review.cases[review.index];
 return '<section class="screen"><div class="bar">'+button('← Levels','levels')+'<h1>'+(review.only?'Review Only':'Level Review')+
  '</h1><small>Case '+(review.index+1)+'/6</small></div><div class="pairReview">'+evidencePanel(entry)+
  '<section class="reviewText glass"><h2>'+question(entry)+'</h2>'+(review.show?'<p class="model">'+sentence(entry.answer)+'</p>':'')+
  (entry.outcomes?'<div class="resultTeams">'+entry.outcomes.map((outcome,i)=>'<p>'+team(i)+'<br>'+statusNames[outcome]+'</p>').join('')+'</div>':'')+
  '<div class="actions">'+button('Replay Question','q')+(review.show?button('Replay Answer','a'):
   button('Show Answer','showAnswer','gold'))+'</div></section></div><div class="actions">'+
  button('Previous','previous','',review.index===0?'disabled':'')+button('Next','nextReview','',review.index===5?'disabled':'')+
  (review.only?titles.map((title,i)=>button(title,'reviewLevel:'+i,'','aria-pressed="'+(review.level===i)+'"')).join(''):
   button('Scores','scores')+button('Play Again','start:'+review.level,'gold'))+'</div></section>';
}
function updateLane(i){
 const content=document.querySelector('#lane-'+i);
 if(!content)return;
 const lane=run.lanes[i];
 if(lane.status!=='open')content.innerHTML=laneControls(i);
 else if(run.level<2){
  for(const tile of lane.wrong){
   const button=content.querySelector('[data-action="pick:'+i+':'+tile+'"]');
   if(button&&!button.disabled){
    button.disabled=true;button.classList.add('rejected');
    button.insertAdjacentHTML('beforeend','<span class="wrongMark">'+pic('incorrect')+'</span>');
   }
  }
 }else{
  content.querySelectorAll('[aria-pressed]').forEach(control=>{
   const [group,,value]=control.dataset.action.split(':');
   control.setAttribute('aria-pressed',lane[group]===value);
  });
  content.querySelector('[data-action="lock:'+i+'"]').disabled=!canLock(i);
 }
 document.querySelector('#feedback-'+i).textContent=lane.status==='open'&&lane.misses?'× Try again':'';
}
function pop(i){
 const capsule=document.querySelector('#score-'+i);
 if(!capsule)return;
 capsule.querySelector('.points').textContent=run.display[i];
 const notice=capsule.querySelector('.pointPop');
 notice.textContent='+1';
 notice.classList.add('popping');
}
function settle(i,outcome){
 if(run.lanes[i].status!=='open')return;
 run.lanes[i].status=outcome;
 if(outcome==='correct'){
  run.scores[i]++;
  if(!settings.quiet){run.display[i]=run.scores[i];pop(i);sound();}
 }
 updateLane(i);
 if(run.lanes.every(lane=>lane.status!=='open'))reveal('passed');
}
function reveal(openStatus){
 if(!['ready','play'].includes(run.phase))return;
 for(const lane of run.lanes)if(lane.status==='open')lane.status=openStatus;
 run.display=[...run.scores];run.phase='result';
 clearActive();menu=false;
 sayStatus(sentence(active().answer));
 draw('next');
 speak(sentence(active().answer));
}
function submit(i,pick){
 if(!run||run.phase!=='play'||run.paused)return;
 if(settings.timed){updateClock();if(run.phase!=='play')return;}
 const lane=run.lanes[i];
 if(lane.status!=='open')return;
 let submission;
 if(run.level<2){
  if(lane.wrong.has(pick)||!lane.cards[pick])return;
  submission=lane.cards[pick];
 }else{
  if(!canLock(i))return;
  submission={relation:lane.relation,location:lane.location};
 }
 if(equal(submission,active().answer))return settle(i,'correct');
 lane.misses++;
 if(run.level<2)lane.wrong.add(pick);
 else lane.failed=lane.relation+'|'+lane.location;
 if(lane.misses===2)return settle(i,'exhausted');
 updateLane(i);
}
let reviewTimer;
function moveNext(){
 stopSpeech();
 run.results.push({...active(),outcomes:run.lanes.map(lane=>lane.status)});
 if(run.index===5){
  histories[run.level]=run.results;save('history',histories);
  run.phase='summary';draw('summaryReview');
  const completed=run;
  reviewTimer=setTimeout(()=>{
   if(screen==='game'&&run===completed&&run.phase==='summary')openReview(run.level,false);
  },5000);
 }else{
  run.phase='swap';draw('continue');
 }
}
function teacherPanel(){
 panel.hidden=!menu;
 document.querySelector('#teacher').setAttribute('aria-expanded',menu);
 if(!menu)return;
 const playing=screen==='game'&&['ready','play'].includes(run.phase);
 const switches=[['timed','Timed cases'],['quiet','Quiet Scores'],['clue','Show Clue Text'],['audio','English voice'],['sfx','Sound effects'],['project','Project Mode']];
 panel.innerHTML='<h2>Teacher Controls</h2><div class="actions">'+button('Close','closeTeacher')+
  button('Level Select','levels')+button('Review Only','reviewOnly')+'</div>'+
  (screen==='game'?'<div class="actions">'+button('Restart Level','start:'+run.level)+
   (playing?button(run.paused?'Resume':'Pause','pause')+button('End Case','endCase'):'')+'</div>':'')+
  (playing?'<div class="actions">'+[0,1].map(i=>button('Pass '+team(i),'pass:'+i,'',
   run.lanes[i].status!=='open'?'disabled':'')).join('')+'</div>':'')+
  settings.names.map((name,i)=>'<label>Team '+(i===0?'A':'B')+' name <input class="nameInput" data-name="'+i+
  '" type="text" maxlength="28" value="'+escapeText(name)+'"></label>').join('')+
  switches.map(([key,name])=>'<label>'+name+' <input type="checkbox" data-setting="'+key+'" '+(settings[key]?'checked':'')+
  (key==='timed'&&playing&&run.phase==='play'?' disabled':'')+'></label>').join('')+
  '<label>Seconds per case <input class="numberInput" type="number" min="10" max="120" data-setting="seconds" value="'+settings.seconds+'"'+
  (playing&&run.phase==='play'?' disabled':'')+'></label><div class="actions">'+button('Full Screen','full')+
  (playing?button('Replay Clue','cue'):'')+'</div>';
}
function draw(focus){
 document.body.classList.toggle('project',settings.project);
 const before=document.activeElement?.dataset.action;
 app.innerHTML=screen==='levels'?levels():screen==='review'?reviewPage():game();
 teacherPanel();
 const action=focus||before;
 if(action){
  const target=[...app.querySelectorAll('[data-action]')].find(node=>node.dataset.action===action&&!node.disabled);
  (target||app).focus({preventScroll:true});
 }
}
function navigate(destination){
 clearTimeout(reviewTimer);clearActive();menu=false;screen=destination;draw();app.focus({preventScroll:true});
}
function setSetting(key,value){
 settings[key]=value;save('settings',settings);
 if(key==='audio'&&!value){stopSpeech();if(run?.phase==='ready')run.cue='waiting';}
 if(run?.phase==='ready'&&key==='seconds')run.remaining=value*1000;
 draw();
 if(menu)panel.querySelector('[data-setting="'+key+'"]')?.focus();
}
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen?.();}
 catch{sayStatus('Project Mode is available.');}
}
function act(action){
 const [type,a,b]=action.split(':');
 if(type==='levels'||type==='home')return navigate('levels');
 if(type==='start'){clearTimeout(reviewTimer);return start(Number(a));}
 if(type==='full')return full();
 if(type==='closeTeacher'){menu=false;teacherPanel();document.querySelector('#teacher').focus();return;}
 if(type==='reviewOnly'){clearTimeout(reviewTimer);return openReview(0,true);}
 if(type==='reviewLevel')return openReview(Number(a),true);
 if(screen==='review'){
  if(type==='showAnswer'){review.show=true;return draw('a');}
  if(type==='q')return speak(question(review.cases[review.index]));
  if(type==='a'&&review.show)return speak(sentence(review.cases[review.index].answer));
  if(type==='previous'||type==='nextReview'){
   stopSpeech();review.index+=type==='previous'?-1:1;review.show=!review.only;return draw();
  }
  if(type==='scores'&&!review.only){screen='game';run.phase='summary';return draw();}
 }
 if(screen!=='game')return;
 if(type==='pause')return togglePause();
 if(type==='endCase')return reveal('passed');
 if(type==='pass'&&['ready','play'].includes(run.phase)){
  menu=false;teacherPanel();return settle(Number(a),'passed');
 }
 if(type==='summaryReview'){clearTimeout(reviewTimer);return openReview(run.level,false);}
 if(type==='q'&&run.phase==='result')return speak(question(active()));
 if(type==='a'&&run.phase==='result')return speak(sentence(active().answer));
 if(type==='next'&&run.phase==='result')return moveNext();
 if(type==='continue'&&run.phase==='swap'){run.index++;prepare();if(voice())playCue();return;}
 if(run.paused)return;
 if(type==='startCase')return begin();
 if(type==='cue')return playCue();
 if(type==='pick')return submit(Number(a),Number(b));
 if(type==='lock')return submit(Number(a));
 if((type==='relation'||type==='location')&&run.phase==='play'&&run.lanes[Number(a)].status==='open'){
  const i=Number(a);run.lanes[i][type]=b;updateLane(i);
 }
}
// Track each contact independently. Lane state changes never replace the other lane’s controls.
app.addEventListener('pointerdown',event=>{
 const control=event.target.closest('[data-lane-input]');
 if(!control||control.disabled||event.button!==0)return;
 contacts.set(event.pointerId,{control,caseIndex:run.index,x:event.clientX,y:event.clientY});
});
document.addEventListener('pointerup',event=>{
 const contact=contacts.get(event.pointerId);
 contacts.delete(event.pointerId);
 if(!contact||run?.index!==contact.caseIndex||!contact.control.isConnected||
  contact.control.disabled||Math.hypot(event.clientX-contact.x,event.clientY-contact.y)>22)return;
 const hit=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-lane-input]');
 if(hit!==contact.control&&!contact.control.contains(event.target))return;
 act(contact.control.dataset.action);
});
document.addEventListener('pointercancel',event=>contacts.delete(event.pointerId));
document.addEventListener('click',event=>{
 const control=event.target.closest('button[data-action]');
 if(!control||control.disabled)return;
 if(control.hasAttribute('data-lane-input')&&event.detail!==0)return;
 act(control.dataset.action);
});
document.addEventListener('change',event=>{
 const {setting,name}=event.target.dataset;
 if(setting){
  const value=setting==='seconds'?Math.max(10,Math.min(120,Number(event.target.value)||30)):event.target.checked;
  setSetting(setting,value);
 }else if(name!==undefined){
  settings.names[Number(name)]=event.target.value.trim().slice(0,28)||('Team '+(name==='0'?'A':'B'));
  save('settings',settings);draw();panel.querySelector('[data-name="'+name+'"]')?.focus();
 }
});
document.querySelector('#home').addEventListener('click',()=>navigate('levels'));
document.querySelector('#full').addEventListener('click',full);
document.querySelector('#project').addEventListener('click',()=>setSetting('project',!settings.project));
document.querySelector('#teacher').addEventListener('click',()=>{
 menu=!menu;teacherPanel();if(menu)panel.querySelector('button').focus();
});
window.addEventListener('pagehide',()=>{clearTimeout(reviewTimer);clearActive();});
window.speechSynthesis?.getVoices();
let artReady=false;
const mediaReady=Promise.all(Object.values(art).map(src=>{
 const preload=new Image();preload.src=src;
 return preload.decode().catch(()=>{});
})).then(()=>{artReady=true;});
draw();
