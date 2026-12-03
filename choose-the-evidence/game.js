const mission = {"key": "choose-the-evidence", "title": "Choose the Evidence", "levels": ["Compare Two", "Compare Three", "Snapshot Memory"], "mode": "evidence", "icons": ["camera", "peek", "check"], "cases": [[{"item": "pen", "relation": "on", "location": "desk", "choices": ["on", "under"]}, {"item": "pencil", "relation": "under", "location": "chair", "choices": ["on", "under"]}, {"item": "eraser", "relation": "in", "location": "box", "choices": ["in", "on"]}, {"item": "book", "relation": "on", "location": "chair", "choices": ["on", "under"]}, {"item": "ruler", "relation": "under", "location": "desk", "choices": ["on", "under"]}, {"item": "marker", "relation": "in", "location": "box", "choices": ["in", "under"]}], [{"item": "pen", "relation": "in", "location": "box", "choices": ["in", "on", "under"]}, {"item": "pencil", "relation": "on", "location": "box", "choices": ["in", "on", "under"]}, {"item": "eraser", "relation": "under", "location": "box", "choices": ["in", "on", "under"]}, {"item": "book", "relation": "on", "location": "box", "choices": ["in", "on", "under"]}, {"item": "ruler", "relation": "under", "location": "box", "choices": ["in", "on", "under"]}, {"item": "marker", "relation": "in", "location": "box", "choices": ["in", "on", "under"]}], [{"item": "pen", "relation": "under", "location": "box", "choices": ["in", "on", "under"]}, {"item": "pencil", "relation": "in", "location": "box", "choices": ["in", "on", "under"]}, {"item": "eraser", "relation": "on", "location": "box", "choices": ["in", "on", "under"]}, {"item": "book", "relation": "under", "location": "box", "choices": ["in", "on", "under"]}, {"item": "ruler", "relation": "in", "location": "box", "choices": ["in", "on", "under"]}, {"item": "marker", "relation": "on", "location": "box", "choices": ["in", "on", "under"]}]]};
'use strict';
'use strict';
const app=document.querySelector('#app');
const panel=document.querySelector('#settings');
const items=['pen','pencil','eraser','book','ruler','marker'];
const places=['desk','box','chair','bag','pencil case','bin'];
const relations=['in','on','under'];
const photos=['logo','room','closed','raised',...items,...places,...mission.icons];
const art = Object.fromEntries(photos.map(name => [name, 'assets/' + name.replace(' ','_') + '.webp']));
const comparison=mission.mode==='evidence';
const flash=mission.mode==='flashlight';
const sizes={desk:457/426,box:555/420,chair:374/465,bag:433/477,'pencil case':481/350,bin:383/458,closed:720/523,raised:707/580};
const contact={desk:[52,22],chair:[50,54],closed:[49,17]};
const rims={
 box:'polygon(0% 65%,15% 70%,28% 54%,39% 62%,98% 46%,100% 100%,0 100%)',
 bag:'polygon(0 65%,30% 66%,62% 64%,84% 58%,100% 54%,100% 100%,0 100%)',
 'pencil case':'polygon(0 68%,28% 76%,63% 77%,88% 69%,100% 55%,100% 100%,0 100%)',
 bin:'polygon(0 30%,19% 38%,43% 46%,65% 43%,87% 34%,100% 22%,100% 100%,0 100%)'
};
const entryKey=mission.key+'-';
function read(key,otherwise){try{return JSON.parse(localStorage.getItem(entryKey+key))??otherwise;}catch{return otherwise;}}
function save(key,value){try{localStorage.setItem(entryKey+key,JSON.stringify(value));}catch{}}
let settings={audio:true,sfx:true,project:false,high:false,...read('settings',{})};
let records=read('review',{});
let screen='levels',run,review,teacher=false,tutorial=false,sound;
let gesture=null,lastTap=null,suppressClicksUntil=0,supportTimer;
const shuffle=values=>{
 const copy=[...values];
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [copy[i],copy[j]]=[copy[j],copy[i]];
 }
 return copy;
};
const pic=(name,css='',alt='')=>'<img draggable="false" class="'+css+'" src="'+art[name]+'" alt="'+alt+'">';
const btn=(text,action,css='',attrs='')=>'<button type="button" data-action="'+action+'" class="'+css+'" '+attrs+'>'+text+'</button>';
const question=entry=>'Where’s the '+entry.item+'?';
const answer=entry=>'It’s '+entry.relation+' the '+entry.location+'.';
const announce=text=>{document.querySelector('#live').textContent=text;};
function hasVoice(){return settings.audio&&Boolean(window.speechSynthesis?.getVoices().some(voice=>voice.lang.toLowerCase().startsWith('en')));}
function stopAudio(){window.speechSynthesis?.cancel();}
function speak(text){
 if(!hasVoice())return;
 stopAudio();
 const phonation=new SpeechSynthesisUtterance(text);
 const voices=speechSynthesis.getVoices().filter(voice=>voice.lang.toLowerCase().startsWith('en'));
 const rank=voice=>Number(voice.lang.toLowerCase()==='en-us')*4+Number(/natural|premium|enhanced|google/i.test(voice.name));
 phonation.voice=voices.sort((a,b)=>rank(b)-rank(a))[0];
 phonation.lang=phonation.voice.lang;
 phonation.rate=.88;
 speechSynthesis.speak(phonation);
}
function tone(ok){
 if(!settings.sfx)return;
 const Engine=window.AudioContext||window.webkitAudioContext;
 if(!Engine)return;
 try{
  sound??=new Engine();
  sound.resume().catch(()=>{});
  const pulse=sound.createOscillator(),volume=sound.createGain(),t=sound.currentTime;
  pulse.frequency.value=ok?675:290;
  volume.gain.setValueAtTime(.035,t);volume.gain.exponentialRampToValueAtTime(.001,t+.16);
  pulse.connect(volume).connect(sound.destination);pulse.start(t);pulse.stop(t+.18);
 }catch{}
}
function current(){return run.cases[run.index];}
function variant(entry){
 if(entry.location!=='box'||entry.relation==='in')return entry.location;
 return entry.relation==='under'?'raised':'closed';
}
function valid(item,place){
 if(item==='book')return !['pencil case','bin'].includes(place);
 return !(item==='ruler'&&place==='pencil case');
}
function makeScene(target,level){
 const count=flash?[3,5,6][level]:6;
 const available=shuffle(places.filter(place=>place!==target.location));
 const pool=shuffle(items.filter(item=>item!==target.item)).slice(0,count-1)
  .sort((a,b)=>Number(['ruler','book'].includes(b))-Number(['ruler','book'].includes(a)));
 const distractors=pool.map(item=>{
  const index=available.findIndex(place=>valid(item,place));
  const [location]=available.splice(index,1);
  const relation=['bag','bin','pencil case'].includes(location)?'in':
   shuffle(location==='box'?relations:['on','under'])[0];
  return {item,location,relation};
 });
 return shuffle([target,...distractors]);
}
function makeCases(level){
 const authored=mission.cases[level].map(entry=>({...entry}));
 const playCount=read('play-count-'+level,0);
 if(!comparison&&playCount%2){
  for(const [left,right] of [[0,2],[1,4],[3,5]]){
   const a=authored[left],b=authored[right];
   if((a.relation!=='in'||valid(a.item,b.location))&&(b.relation!=='in'||valid(b.item,a.location))&&a.relation===b.relation){
    [a.location,b.location]=[b.location,a.location];
   }
  }
 }
 save('play-count-'+level,playCount+1);
 const values=shuffle(authored);
 const previous=read('order-'+level,'');
 if(values.map(entry=>entry.item).join()===previous)values.push(values.shift());
 save('order-'+level,values.map(entry=>entry.item).join());
 return values.map(entry=>({...entry,scene:comparison?[]:makeScene(entry,level),
  choices:comparison?shuffle(entry.choices||relations):[]}));
}
function start(level){
 stopAudio();clearTimeout(supportTimer);teacher=false;tutorial=false;screen='game';
 run={level,cases:makeCases(level),index:0,results:[],score:0};
 setup();
 draw();
 if(!flash)speak(question(current()));
}
function setup(){
 Object.assign(run,{phase:flash?'ask':comparison&&run.level===2?'study':'play',attempts:0,selected:null,wrong:null,
  support:0,showFrame:false,showPicture:false,oral:false,wide:false,paused:false,x:.48,y:.52,outcome:null});
 lastTap=gesture=null;
}
function artPair(entry,interactive,chosen,missed){
 const asset=variant(entry);
 const [x,anchorY,w,h,angle]=evidenceView.geometry(asset,entry.relation,entry.item,contact[asset]||[50,50]);
 const depth={box:8,bag:3,'pencil case':6,bin:3};
 const y=anchorY-(entry.relation==='in'?depth[asset]||0:0);
 const style='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;rotate:'+angle+'deg';
 const pieceClass='piece'+(entry.relation==='in'?' concealed':'');
 const piece=interactive?btn(pic(entry.item),'candidate:'+entry.item,pieceClass,
  'style="'+style+'" data-item="'+entry.item+'" aria-label="'+entry.item+'" aria-pressed="'+chosen+'"'):
  '<img alt="" class="'+pieceClass+'" data-piece="'+entry.item+'" src="'+art[entry.item]+'" style="'+style+'">';
 return '<div class="subject" data-subject="'+entry.item+'" style="--aspect:'+sizes[asset]+'">'+pic(asset,'propArt')+
  piece+evidenceView.foreground(asset,entry.relation,art[asset],'rimArt',rims)+(missed?'<span class="miss" aria-hidden="true">×</span>':'')+'</div>';
}
function sceneLayout(entries,{single=false,interactive=false,wrong=null}={}){
 return '<div class="layout'+(single?' single':'')+'">'+entries.map(entry=>'<div class="cell">'+
  artPair(entry,interactive,interactive&&run.selected===entry.item,wrong===entry.item)+'</div>').join('')+'</div>';
}
function photo(entry){return '<div class="stage" role="img" aria-label="Evidence showing the '+entry.item+'">'+sceneLayout([entry],{single:true})+'</div>';}
function huntStage(){
 const entry=current(),report=flash&&run.phase==='report',resolved=run.phase==='result';
 const solo=report||resolved;
 const entries=solo?[entry]:entry.scene;
 const active=run.phase==='play';
 const layout=sceneLayout(entries,{single:solo,interactive:active&&!flash,wrong:active?run.wrong:null});
 const lens=(active||report)&&(!comparison)?'<div class="scanLens" aria-hidden="true"><div class="scanCopy">'+sceneLayout(entries)+'</div></div>':'';
 const shade=flash?'<div class="darkness" aria-hidden="true"></div>':'';
 return '<div id="stage" class="stage'+(flash?' flash':'')+(settings.high?' high':'')+
  (resolved?' bright selectedPair':'')+(report?' selectedPair':'')+'" tabindex="0" aria-label="'+
  (flash?'Flashlight stage. Move the beam with arrow keys. Enter locks a lit clue.':'Classroom scan. Move the lens with arrow keys, or Tab to a clue.')+'">'+
  (active&&!flash&&run.level===0?'<div class="halo" aria-hidden="true"></div>':'')+layout+lens+shade+
  (active?'<i class="scanRing" aria-hidden="true"></i>':'')+'</div>';
}
function cover(title,message,buttons,icon=mission.icons[0]){
 return '<section class="cover">'+pic(icon)+'<h2>'+title+'</h2><p>'+message+'</p><div class="actions">'+buttons+'</div></section>';
}
function levels(){
 return '<section class="levels"><div class="hero">'+pic('logo','',mission.title)+'</div><div class="levelCards">'+
  mission.levels.map((title,i)=>btn('<small>LEVEL '+(i+1)+'</small><strong>'+title+'</strong>','start:'+i)).join('')+
  '</div><div class="actions">'+btn('Review Only','reviewOnly')+
  (flash?btn('How to Play','tutorial'):'')+'</div></section>';
}
function gameBar(){
 return '<div class="bar">'+btn('← Levels','levels')+'<h1>'+mission.levels[run.level]+
  '</h1><small>Case '+(run.index+1)+'/6 · '+run.score+' '+(flash?'badges':'points')+'</small></div>';
}
function targetBar(){
 const entry=current();
 const picture=run.level!==2||run.showPicture||flash||comparison;
 const text=flash&&run.level===2&&run.phase!=='result'||!flash&&!comparison&&run.level===2&&hasVoice()&&!run.showPicture&&run.phase==='play';
 const asker=run.index%2===0?'A':'B';
 return '<div class="target glass">'+(flash?'<span class="role">Asker '+asker+'</span>':'')+
  (picture?pic(entry.item,'',entry.item):'')+'<p>'+(text&&hasVoice()?'Listen to the question':question(entry))+'</p>'+
  btn('Replay Question','q')+(flash?'<span class="role">Finder '+(asker==='A'?'B':'A')+'</span>':'')+
  (!flash&&!comparison&&run.level===2&&!run.showPicture&&run.phase==='play'?btn('Show Picture','showPicture'):'')+'</div>';
}
function footer(message,buttons){
 return '<div class="footer glass">'+message+'<div class="actions">'+buttons+'</div></div>';
}
function resultFooter(){
 const outcome={solved:flash?'✓ Badge earned':'✓ Evidence matched',revealed:'Evidence revealed',passed:'Case passed'}[run.outcome];
 return footer('<p class="supported">'+outcome+(run.support?' · Supported':'')+'</p><p class="model">'+answer(current())+'</p>',
  btn('Replay Answer','a')+btn(run.index===5?'Level Review':'Next','next','gold'));
}
function compareGame(){
 const entry=current(),phase=run.phase,resolved=phase==='result';
 const memory=run.level===2&&!resolved;
 const reference=memory&&phase==='play'?cover('Photo covered','Say where the item was, then choose the matching picture.','', 'camera'):
  '<button type="button" class="referencePhoto" data-action="enlarge" aria-label="Enlarge evidence photo">'+photo(entry)+'</button>';
 let choices;
 if(memory&&phase!=='play')choices=cover(phase==='peek'?'Teacher Peek':'Study the photo',
  phase==='peek'?'The choices stay covered while you check the reference.':'Remember where the '+entry.item+' is.',
  btn(phase==='peek'?'Cover Photo':'Ready',phase==='peek'?'hidePeek':'ready','gold'),'camera');
 else choices='<div class="gridChoices">'+entry.choices.map((relation,i)=>{
  const correct=resolved&&relation===entry.relation;
  const wrong=run.wrong===relation&&!resolved;
  const named=run.level===0||resolved;
  return btn(photo({...entry,relation})+'<span>'+(correct?'✓ ':wrong?'× ':'')+
   (named?relation:String.fromCharCode(65+i))+'</span>','choice:'+relation,
   'photoCard'+(correct?' correct':wrong?' wrong':''),'aria-pressed="'+(run.selected===relation)+'"'+
    (resolved?' disabled':''));
 }).join('')+'</div>';
 const board='<div class="board">'+targetBar()+'<div class="compareBoard"><section class="reference glass">'+
  '<h2>Evidence Photo</h2>'+reference+'</section><section class="choices glass"><h2>Match the Position</h2>'+choices+'</section></div></div>';
 const bottom=resolved?resultFooter():footer(run.wrong?'<p class="feedback">× Look at the position and try again.</p>':
  '<p>Compare the position of the '+entry.item+'.</p>',phase==='play'?btn('Match Evidence','submit','gold',run.selected?'':'disabled'):'');
 return board+bottom;
}
function searchGame(){
 if(flash&&run.phase==='swap')return cover('Swap Roles','Trade places. The next asker reads the clue aloud.',btn('Continue','swap','gold'),'swap')+footer('','');
 let bottom;
 if(run.phase==='result')bottom=resultFooter();
 else if(run.phase==='report'){
  bottom=footer('<p>Say where it is.</p>'+(run.level===0||run.showFrame?'<p class="model">It’s ___ the ___.</p>':''),
   (run.level>0&&!run.showFrame?btn('Show Frame','frame'):'')+btn('Reveal & Check','reveal','gold'));
 }else if(run.phase==='ask')bottom=footer('<p>Asker, say the question. Finder, get ready to sweep.</p>'+
   (run.level===0?'<p>It’s ___ the ___.</p>':''),btn('Start Search','search','gold')+btn('How to Play','tutorial'));
 else {
  const hint=run.wrong?'<p class="feedback">× Try another clue.</p>':flash?
   '<p>Sweep first, then lock the item inside the beam.</p>':'<p>Sweep the scanner. Double-tap an item or select it and press Scan This Item.</p>';
  bottom=footer(hint,(flash&&run.level===0?['Left','Center','Right'].map((name,i)=>btn(name,'zone:'+i)).join(''):'')+
   btn(flash?'Lock Clue':'Scan This Item','lock','gold',!flash&&!run.selected?'disabled':''));
 }
 return '<div class="board">'+targetBar()+huntStage()+'</div>'+bottom;
}
function play(){
 if(tutorial)return '<section class="screen">'+gameBar()+tutorialView()+footer('',btn('Back to Case','closeTutorial','gold'))+'</section>';
 if(run.paused)return '<section class="screen">'+gameBar()+cover('Paused','Resume when everyone is ready.',btn('Resume','pause','gold'))+footer('','')+'</section>';
 return '<section class="screen">'+gameBar()+(comparison?compareGame():searchGame())+'</section>';
}
function tutorialView(){
 return cover('Ask · Sweep · Lock · Report','Try “Where’s the pencil?” Move the beam, lock the pencil, say where it is, then swap roles.',
  pic('pencil','tutorialPencil','Pencil'),'flashlight');
}
function openReview(level,only){
 stopAudio();screen='review';teacher=false;
 review={level,only,index:0,show:!only,compare:false,entries:only?records[level]||mission.cases[level]:run.results};
 draw();
}
function reviewPage(){
 const entry=review.entries[review.index],count=review.entries.length;
 const outcome={solved:'Solved',passed:'Passed',revealed:'Revealed'}[entry.outcome]||'';
 const comparePhotos=review.compare?'<div class="gridChoices comparisons">'+
  (entry.choices||relations).map(rel=>'<div class="photoCard glass">'+photo({...entry,relation:rel})+'<span>'+rel+'</span></div>').join('')+'</div>':photo(entry);
 return '<section class="screen"><div class="bar">'+btn('← Levels','levels')+'<h1>'+(review.only?'Review Only':'Level Review')+
  '</h1><small>'+(review.only?mission.levels[review.level]:run.score+'/6')+'</small></div>'+
  '<div class="reviewBody">'+comparePhotos+'<section class="reviewText glass"><h2>Question</h2><p>'+question(entry)+'</p>'+
  (review.show?'<h2>Answer</h2><p class="model">'+answer(entry)+'</p>':'')+
  (outcome?'<p class="supported">'+outcome+(entry.support?' · Supported':'')+(entry.oral?' · Speaking checked':'')+'</p>':'')+
  '<div class="actions">'+btn('Replay Question','q')+(review.show?btn('Replay Answer','a'):btn('Show Answer','showAnswer','gold'))+
  (comparison?btn(review.compare?'Single Photo':'Compare Positions','compareReview'):'')+'</div></section></div>'+
  footer('<p>Case '+(review.index+1)+' of '+count+'</p>',
   btn('Previous','previous','',review.index===0?'disabled':'')+btn('Next','nextReview','',review.index===count-1?'disabled':'')+
   (review.only?mission.levels.map((title,i)=>btn(title,'reviewLevel:'+i,'','aria-pressed="'+(i===review.level)+'"')).join(''):
    btn('Play Again','start:'+review.level,'gold')))+'</section>';
}
function teacherPanel(){
 panel.hidden=!teacher;
 document.querySelector('#teacher').setAttribute('aria-expanded',teacher);
 if(!teacher)return;
 const playing=screen==='game';
 panel.innerHTML='<h2>Teacher Controls</h2><div class="actions">'+btn('Level Select','levels')+btn('Close','closeTeacher')+'</div>'+
  (playing?'<div class="actions">'+btn(run.paused?'Resume':'Pause','pause')+btn('Restart','start:'+run.level)+
   btn('Pass','pass','',['result','swap'].includes(run.phase)?'disabled':'')+'</div>':'')+
  (playing&&comparison&&run.level===2&&run.phase==='play'?btn('Peek at Reference','peek'):'')+
  (playing&&flash&&run.phase==='play'?btn('Widen Beam','widen'):'')+
  (flash?'<label>Beam Size <input type="range" min="40" max="100" step="5" value="'+(settings.beam||65)+'" id="beamSize"><output id="beamValue">'+(settings.beam||65)+'%</output></label>':'')+
  (playing&&flash&&['result','report'].includes(run.phase)?
   btn('Speaking Check','oral','','aria-pressed="'+run.oral+'"'):'')+
  [['audio','English voice'],['sfx','Sound effects'],['project','Project Mode'],...(flash?[['high','High Visibility']]:[])].map(([key,label])=>
   '<label>'+label+'<input type="checkbox" data-setting="'+key+'" '+(settings[key]?'checked':'')+'></label>').join('')+
  '<div class="actions">'+btn('Full Screen','full')+'</div>';
}
function draw(focus){
 const active=document.activeElement?.dataset.action;
 document.body.classList.toggle('project',settings.project);
 app.innerHTML=screen==='levels'?(tutorial?'<section class="levels">'+tutorialView()+
  '<div class="actions">'+btn('Choose a Level','closeTutorial','gold')+'</div></section>':levels()):
  screen==='review'?reviewPage():play();
 teacherPanel();
 updateBeam();
 const target=focus||active;
 if(target){
  const next=[...app.querySelectorAll('button')].find(button=>button.dataset.action===target&&!button.disabled);
  (next||app).focus({preventScroll:true});
 }
}
function navigate(destination){
 stopAudio();clearTimeout(supportTimer);gesture=lastTap=null;teacher=tutorial=false;screen=destination;draw();app.focus({preventScroll:true});
}
function setSetting(key,value){
 settings[key]=value;save('settings',settings);
 if(key==='audio'&&!value)stopAudio();
 draw();
 if(teacher)panel.querySelector('[data-setting="'+key+'"]')?.focus();
}
function beamRadius(stage){
 const {width,height}=stage.getBoundingClientRect();
 if(!flash)return Math.min(125,Math.max(64,height*.24));
 if(run.phase==='report')return Math.min(width*.4,height*.49);
 if(run.phase==='ask')return 0;
 return Math.min(width*[.14,.106,.08][run.level]*(run.wide?1.38:1),height*.35)*(Number(settings.beam||65)/65);
}
function updateBeam(){
 const stage=document.querySelector('#stage');
 if(!stage||!run)return;
 const box=stage.getBoundingClientRect();
 stage.style.setProperty('--x',run.x*box.width+'px');
 stage.style.setProperty('--y',run.y*box.height+'px');
 stage.style.setProperty('--radius',beamRadius(stage)+'px');
}
function point(stage,x,y,offset=0){
 const box=stage.getBoundingClientRect();
 run.x=Math.max(.01,Math.min(.99,(x-box.left)/box.width));
 run.y=Math.max(.01,Math.min(.99,(y-box.top-offset)/box.height));
 updateBeam();
}
function illuminated(stage,hit=null){
 const box=stage.getBoundingClientRect(),r=beamRadius(stage),x=box.left+run.x*box.width,y=box.top+run.y*box.height;
 const candidates=[...stage.querySelectorAll('.layout .piece')].map(node=>{
  const bounds=node.getBoundingClientRect();
  const distance=Math.hypot(x-(bounds.left+bounds.width/2),y-(bounds.top+bounds.height/2));
  return {node,bounds,distance};
 }).filter(entry=>entry.distance<r-Math.min(18,entry.bounds.width*.12)).sort((a,b)=>a.distance-b.distance);
 if(hit){
  const target=candidates.find(entry=>entry.node===hit);
  return target?.node.dataset.piece||null;
 }
 return candidates.length&&(!candidates[1]||candidates[1].distance-candidates[0].distance>12)?
  candidates[0].node.dataset.piece:null;
}
function lock(candidate){
 if(run.phase!=='play'||!candidate)return;
 const key=comparison?current().relation:current().item;
 if(candidate===key)return resolve('solved');
 run.attempts++;
 run.wrong=candidate;
 announce('Incorrect. Try again.');
 tone(false);
 if(run.attempts===2)return resolve('revealed');
 draw();
}
function resolve(outcome){
 if(['result','report','swap'].includes(run.phase))return;
 run.outcome=outcome;run.selected=null;
 gesture=lastTap=null;
 if(outcome==='solved')run.score++;
 if(flash){
  run.phase='report';run.x=.5;run.y=.53;
  announce('Say where it is.');
  draw('reveal');
 }else showResult();
 tone(outcome==='solved');
}
function showResult(){
 run.phase='result';
 announce(answer(current()));
 draw('next');
 speak(answer(current()));
}
function advance(){
 stopAudio();
 run.results.push({...current(),outcome:run.outcome,support:run.support,oral:run.oral});
 if(run.index===5){
  records[run.level]=run.results;save('review',records);return openReview(run.level,false);
 }
 run.index++;
 setup();
 if(flash)run.phase='swap';
 draw(flash?'swap':undefined);
 if(!flash)speak(question(current()));
}
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen?.();}
 catch{announce('Project Mode is available.');}
}
function enlarge(){
 const dialog=document.createElement('dialog');
 dialog.className='glass zoom';
 dialog.innerHTML=photo(current())+'<form method="dialog"><button>Close Photo</button></form>';
 dialog.addEventListener('close',()=>dialog.remove());
 document.body.append(dialog);dialog.showModal();
}
function act(action,event){
 const [type,value]=action.split(':');
 if(type==='levels'||type==='home')return navigate('levels');
 if(type==='start')return start(Number(value));
 if(type==='reviewOnly')return openReview(0,true);
 if(type==='reviewLevel')return openReview(Number(value),true);
 if(type==='full')return fullscreen();
 if(type==='closeTeacher'){teacher=false;teacherPanel();document.querySelector('#teacher').focus();return;}
 if(type==='tutorial'||type==='closeTutorial'){tutorial=type==='tutorial';return draw();}
 if(screen==='review'){
  const entry=review.entries[review.index];
  if(type==='q')return speak(question(entry));
  if(type==='a'&&review.show)return speak(answer(entry));
  if(type==='previous'||type==='nextReview'){
   stopAudio();review.index+=type==='previous'?-1:1;review.show=!review.only;return draw();
  }
  if(type==='showAnswer'){review.show=true;return draw();}
  if(type==='compareReview'){review.compare=!review.compare;return draw();}
 }
 if(screen!=='game')return;
 if(type==='q')return speak(question(current()));
 if(type==='a'&&run.phase==='result')return speak(answer(current()));
 if(type==='pause'){stopAudio();run.paused=!run.paused;gesture=lastTap=null;teacher=false;return draw();}
 if(run.paused)return;
 if(type==='pass'){teacher=false;return resolve('passed');}
 if(type==='oral'){run.oral=!run.oral;return teacherPanel();}
 if(type==='widen'&&run.phase==='play'){
  run.wide=true;run.support++;teacher=false;draw();
  const active=run,index=run.index;
  clearTimeout(supportTimer);
  supportTimer=setTimeout(()=>{if(run===active&&run.index===index){run.wide=false;updateBeam();}},6000);
  return;
 }
 if(type==='peek'&&comparison&&run.phase==='play'&&run.level===2){run.phase='peek';run.support++;teacher=false;return draw('hidePeek');}
 if(type==='hidePeek'&&run.phase==='peek'){run.phase='play';return draw();}
 if(type==='ready'&&run.phase==='study'){run.phase='play';return draw();}
 if(type==='enlarge'&&comparison&&!(run.level===2&&run.phase==='play'))return enlarge();
 if(type==='choice'&&comparison&&run.phase==='play'){run.selected=value;if(run.level===0)speak(value);return draw(action);}
 if(type==='submit'&&comparison&&run.selected)return lock(run.selected);
 if(type==='showPicture'){run.showPicture=true;return draw();}
 if(type==='candidate'&&!flash&&run.phase==='play'){
  if(event?.detail===0)return lock(value);
  const now=performance.now();
  if(lastTap?.value===value&&now-lastTap.time<850){lastTap=null;return lock(value);}
  lastTap={value,time:now};run.selected=value;
  app.querySelectorAll('[data-item]').forEach(node=>node.setAttribute('aria-pressed',node.dataset.item===value));
  app.querySelector('[data-action="lock"]').disabled=false;
  return;
 }
 if(type==='search'&&run.phase==='ask'){
  run.phase='play';run.x=run.level===0?(current().scene.findIndex(entry=>entry.item===current().item)%3===0?.83:.17):.5;
  run.y=.5;draw();document.querySelector('#stage')?.focus({preventScroll:true});return;
 }
 if(type==='zone'&&flash&&run.phase==='play'){
  run.x=[.17,.5,.83][Number(value)];run.y=.5;return updateBeam();
 }
 if(type==='lock'&&run.phase==='play'){
  const item=flash?illuminated(document.querySelector('#stage')):run.selected;
  if(item)return lock(item);
  announce('Move the light over one item before locking.');return;
 }
 if(type==='frame'&&run.phase==='report'){run.showFrame=true;return draw();}
 if(type==='reveal'&&run.phase==='report')return showResult();
 if(type==='next'&&run.phase==='result')return advance();
 if(type==='swap'&&run.phase==='swap'){run.phase='ask';return draw('search');}
}
app.addEventListener('pointerdown',event=>{
 const stage=event.target.closest('#stage');
 if(!stage||run.phase!=='play')return;
 gesture={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
 if(event.pointerType==='touch'&&flash)stage.setPointerCapture(event.pointerId);
});
app.addEventListener('pointermove',event=>{
 const stage=event.target.closest('#stage');
 if(!stage||run.phase!=='play')return;
 if(gesture?.id===event.pointerId&&Math.hypot(gesture.x-event.clientX,gesture.y-event.clientY)>9){
  gesture.moved=true;lastTap=null;
 }
 point(stage,event.clientX,event.clientY,event.pointerType==='touch'&&gesture?.moved?24:0);
});
app.addEventListener('pointerup',event=>{
 const stage=event.target.closest('#stage');
 const previous=gesture;gesture=null;
 if(!stage||run.phase!=='play'||!previous)return;
 if(previous.moved){lastTap=null;suppressClicksUntil=performance.now()+275;return;}
 if(flash){
  const target=[...stage.querySelectorAll('.piece[data-piece]')].find(node=>{
   const box=node.getBoundingClientRect();
   return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom;
  });
  const lit=target&&illuminated(stage,target);
  if(lit)lock(lit);
  else if(event.pointerType==='touch')point(stage,event.clientX,event.clientY);
 }else point(stage,event.clientX,event.clientY);
});
app.addEventListener('pointercancel',()=>{gesture=lastTap=null;});
app.addEventListener('focusin',event=>{
 const piece=event.target.closest('[data-item]'),stage=piece?.closest('#stage');
 if(!stage)return;
 const box=piece.getBoundingClientRect();point(stage,box.x+box.width/2,box.y+box.height/2);
});
app.addEventListener('keydown',event=>{
 const stage=event.target.closest('#stage');
 if(!stage||run.phase!=='play'||event.target!==stage)return;
 const offsets={ArrowLeft:[-.035,0],ArrowRight:[.035,0],ArrowUp:[0,-.055],ArrowDown:[0,.055]};
 if(event.key==='Enter'){event.preventDefault();return act('lock');}
 if(event.key==='Home'){event.preventDefault();run.x=run.y=.5;return updateBeam();}
 const offset=offsets[event.key];
 if(offset){
  event.preventDefault();run.x=Math.max(.01,Math.min(.99,run.x+offset[0]));run.y=Math.max(.01,Math.min(.99,run.y+offset[1]));
  updateBeam();
  if(!flash){
   const box=stage.getBoundingClientRect();
   const hit=document.elementFromPoint(box.left+run.x*box.width,box.top+run.y*box.height)?.closest('[data-item]');
   if(hit){run.selected=hit.dataset.item;app.querySelector('[data-action="lock"]').disabled=false;}
  }
 }
});
document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-action]');
 if(button&&!button.disabled&&!(performance.now()<suppressClicksUntil&&button.dataset.item&&event.detail!==0))act(button.dataset.action,event);
});
document.addEventListener('change',event=>{
 const key=event.target.dataset.setting;if(key)setSetting(key,event.target.checked);
});
document.querySelector('#home').addEventListener('click',()=>navigate('levels'));
document.querySelector('#project').addEventListener('click',()=>setSetting('project',!settings.project));
document.querySelector('#full').addEventListener('click',fullscreen);
document.querySelector('#teacher').addEventListener('click',()=>{
 teacher=!teacher;teacherPanel();if(teacher)panel.querySelector('button').focus();
});
document.addEventListener('input',event=>{
 if(event.target.id!=='beamSize')return;
 settings.beam=Number(event.target.value);
 document.querySelector('#beamValue').textContent=settings.beam+'%';
 updateBeam();
});
document.addEventListener('change',event=>{if(event.target.id==='beamSize')save('settings',settings);});
window.addEventListener('resize',updateBeam);
window.addEventListener('pagehide',()=>{gesture=lastTap=null;clearTimeout(supportTimer);stopAudio();});
window.speechSynthesis?.addEventListener('voiceschanged',()=>{if(screen==='game'&&run.level===2&&!gesture)draw();});
draw();
