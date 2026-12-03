const ratios = {desk:457/426,box:555/420,chair:374/465,bag:433/477,'pencil case':481/350,bin:383/458,closed:720/523,raised:707/580};
const anchors = {
  desk:{on:[51,21],under:[52,78]},chair:{on:[49,55],under:[53,83]},box:{in:[49,56]},
  closed:{on:[47,15]},raised:{under:[53,88]},bag:{in:[59,51]},'pencil case':{in:[45,68]},bin:{in:[50,36]}
};
const rims = {
  box:'polygon(1% 61%,15% 68%,29% 53%,39% 60%,96% 46%,100% 100%,0 100%)',
  bag:'polygon(0 65%,30% 66%,62% 64%,84% 58%,100% 54%,100% 100%,0 100%)',
  'pencil case':'polygon(0 68%,28% 76%,63% 77%,88% 69%,100% 55%,100% 100%,0 100%)',
  bin:'polygon(0 30%,19% 38%,43% 46%,65% 43%,87% 34%,100% 22%,100% 100%,0 100%)'
};
function propVariant(model) {
  if (model.loc !== 'box' || model.rel === 'in') return model.loc;
  return model.rel === 'on' ? 'closed' : 'raised';
}
function distractors(model) {
  const choices = [
    {item:'eraser',rel:'in',loc:'bin'},{item:'book',rel:'on',loc:'desk'},
    {item:'pen',rel:'in',loc:'pencil case'},{item:'marker',rel:'on',loc:'chair'},
    {item:'pencil',rel:'in',loc:'box'},{item:'ruler',rel:'under',loc:'chair'}
  ];
  return choices.filter(entry => entry.item!==model.item && entry.loc!==model.loc)
    .filter((entry,index,list)=>list.findIndex(other=>other.loc===entry.loc)===index).slice(0,2);
}
function scene(model,level,{interactive=false,glow=false,wide=false,focused=false,solo=false}={}) {
  const sides = level > 0 && !wide ? distractors(model) : [];
  const renderClue = (entry,main,index=0) => {
    const variant = propVariant(entry);
    const [anchorX,anchorY,itemWidth,itemHeight,angle] = evidenceView.geometry(variant,entry.rel,entry.item,anchors[variant][entry.rel]);
    const itemStyle = 'left:'+anchorX+'%;top:'+anchorY+'%;width:'+itemWidth+'%;height:'+itemHeight+'%;rotate:'+angle+'deg';
    const piece='cluePiece'+(entry.rel==='in'?' concealed':'')+(entry.rel!=='on'?' heldPiece':'');
    const marked = main && glow;
    const mark = marked ? ' lit' : '';
    const splitScene = level>0 && !wide;
    const width = main ? splitScene ? 75 : wide ? 66 : 82 : 40;
    const ceiling = ratios[variant] * (main ? splitScene ? 49 : 72 : 35);
    const y = main ? solo ? 22 : splitScene ? 6 : 14 : 60;
    const x = main ? 50 : index===0 ? 25 : 75;
    const item = interactive ? btn(image(entry.item),'object:'+entry.item,{
      css:'evidenceObject '+piece+mark,attrs:'data-inspect style="'+itemStyle+'" aria-label="'+entry.item+'"'
    }) : '<img alt="" class="item '+piece+mark+'" style="'+itemStyle+'" src="'+art[entry.item]+'">';
    const emphasis = main && solo ? ' soloClue' : main && focused ? ' selectedPair' : !main && solo ? ' leavingClue' : '';
    return '<div class="clue'+emphasis+'" style="left:'+x+'%;bottom:'+y+'%;--wide:'+width+'%;--tall:'+ceiling+
      'cqh;--aspect:'+ratios[variant]+'">'+image(variant,'prop'+mark)+
      '<i class="shadow contactShadow" style="top:'+Math.min(95,anchorY+itemHeight*.27)+'%;left:'+(anchorX-12)+'%;width:24%;height:4%"></i>'+
      item+evidenceView.foreground(variant,entry.rel,art[variant],'prop rim',rims)+'</div>';
  };
  return '<div class="scene" role="group" aria-label="Pictured evidence">'+
    sides.map((entry,index)=>renderClue(entry,false,index)).join('')+renderClue(model,true)+
    evidenceView.tool+(interactive&&!focused?btn('Inspect clue','inspect',{css:'focusClue'}):'')+'</div>';

}

const app = document.querySelector('#app');
const panel = document.querySelector('#settings');
const titles = ['One-Word Repair','Find the Fault','Double Edit'];
const descriptions = ['Listen for the right position.','Fix the position or the location.','Check both parts of the report.'];
const levelIcons = ['mic','magnifier','edit'];
const relations = ['in','on','under'];
const locations = ['desk','box','chair','bag','pencil case','bin'];
const words = {in:'裡面',on:'上面',under:'下面'};
const items = ['pen','pencil','eraser','book','ruler','marker'];
const photos = ['logo','room','closed','raised',...items,...locations,'mic','magnifier','speaker','correct','edit','incorrect'];
const art = Object.fromEntries(photos.map(name => [name, 'assets/' + name.replace(' ','_') + '.webp']));
const defaults = {project:false,audio:true,sfx:true,chinese:false,timer:0};
const starter = [
  {
    "level": 1,
    "item": "book",
    "actual": {
      "preposition": "under",
      "location": "chair"
    },
    "report": {
      "preposition": "on",
      "location": "chair"
    }
  },
  {
    "level": 1,
    "item": "pencil",
    "actual": {
      "preposition": "in",
      "location": "box"
    },
    "report": {
      "preposition": "on",
      "location": "box"
    }
  },
  {
    "level": 1,
    "item": "marker",
    "actual": {
      "preposition": "on",
      "location": "desk"
    },
    "report": {
      "preposition": "under",
      "location": "desk"
    }
  },
  {
    "level": 1,
    "item": "pen",
    "actual": {
      "preposition": "in",
      "location": "pencil case"
    },
    "report": {
      "preposition": "in",
      "location": "pencil case"
    }
  },
  {
    "level": 1,
    "item": "eraser",
    "actual": {
      "preposition": "in",
      "location": "bin"
    },
    "report": {
      "preposition": "in",
      "location": "bin"
    }
  },
  {
    "level": 1,
    "item": "ruler",
    "actual": {
      "preposition": "in",
      "location": "bag"
    },
    "report": {
      "preposition": "in",
      "location": "bag"
    }
  },
  {
    "level": 2,
    "item": "pen",
    "actual": {
      "preposition": "on",
      "location": "desk"
    },
    "report": {
      "preposition": "under",
      "location": "desk"
    }
  },
  {
    "level": 2,
    "item": "pencil",
    "actual": {
      "preposition": "in",
      "location": "bag"
    },
    "report": {
      "preposition": "in",
      "location": "pencil case"
    }
  },
  {
    "level": 2,
    "item": "eraser",
    "actual": {
      "preposition": "in",
      "location": "bin"
    },
    "report": {
      "preposition": "in",
      "location": "box"
    }
  },
  {
    "level": 2,
    "item": "book",
    "actual": {
      "preposition": "under",
      "location": "chair"
    },
    "report": {
      "preposition": "under",
      "location": "chair"
    }
  },
  {
    "level": 2,
    "item": "ruler",
    "actual": {
      "preposition": "on",
      "location": "box"
    },
    "report": {
      "preposition": "on",
      "location": "box"
    }
  },
  {
    "level": 2,
    "item": "marker",
    "actual": {
      "preposition": "in",
      "location": "pencil case"
    },
    "report": {
      "preposition": "in",
      "location": "pencil case"
    }
  },
  {
    "level": 3,
    "item": "marker",
    "actual": {
      "preposition": "in",
      "location": "pencil case"
    },
    "report": {
      "preposition": "on",
      "location": "box"
    }
  },
  {
    "level": 3,
    "item": "book",
    "actual": {
      "preposition": "on",
      "location": "desk"
    },
    "report": {
      "preposition": "under",
      "location": "desk"
    }
  },
  {
    "level": 3,
    "item": "eraser",
    "actual": {
      "preposition": "in",
      "location": "bin"
    },
    "report": {
      "preposition": "in",
      "location": "bag"
    }
  },
  {
    "level": 3,
    "item": "pencil",
    "actual": {
      "preposition": "in",
      "location": "box"
    },
    "report": {
      "preposition": "in",
      "location": "box"
    }
  },
  {
    "level": 3,
    "item": "ruler",
    "actual": {
      "preposition": "under",
      "location": "chair"
    },
    "report": {
      "preposition": "under",
      "location": "chair"
    }
  },
  {
    "level": 3,
    "item": "pen",
    "actual": {
      "preposition": "in",
      "location": "bag"
    },
    "report": {
      "preposition": "in",
      "location": "bag"
    }
  }
];

let settings = {...defaults,...load('settings',{})};
let history = load('history',{});
let screen = 'home';
let menu = false;
let run;
let review;
let preview = 0;
let playing = false;
let spokenToken = 0;
let soundEngine;
const deckPlays = load('replays',[0,0,0]);
const previousOrders = load('order',[]);
function load(key,fallback) {
  try { return JSON.parse(localStorage.getItem('false-report-'+key)) ?? fallback; }
  catch { return fallback; }
}
function save(key,value) {
  try { localStorage.setItem('false-report-'+key,JSON.stringify(value)); }
  catch { /* A blocked local store does not prevent play. */ }
}
function shuffled(values) {
  const list = [...values];
  for (let i=list.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function deck(level,model=false) {
  const authored = starter.filter(entry=>entry.level===level+1);
  if (model) return authored;
  const other = deckPlays[level]++%2;
  save('replays',deckPlays);
  const changed = authored.map(entry=>{
    if (!other) return entry;
    const alternate = {pen:'marker',marker:'pen',pencil:level===1?'pencil':'ruler',ruler:level===1?'ruler':'pencil',book:'book',eraser:'eraser'};
    return {...entry,item:alternate[entry.item]};
  });
  const cases = shuffled(changed);
  const order = () => cases.map(entry=>entry.item).join(',');
  if (order()===previousOrders[level]) cases.push(cases.shift());
  previousOrders[level]=order();
  save('order',previousOrders);
  return cases;
}
function model() { return run.cases[run.index]; }
function same(a,b) { return a.preposition===b.preposition && a.location===b.location; }
function question(entry) { return 'Where’s the '+entry.item+'?'; }
function sentence(value) { return 'It’s '+value.preposition+' the '+value.location+'.'; }
function stage(entry,level,options={}) {
  return scene({item:entry.item,rel:entry.actual.preposition,loc:entry.actual.location},level,options);
}
function image(name,css='',alt='') {
  return '<img draggable="false" src="'+art[name]+'" class="'+css+'" alt="'+alt+'">';
}
function btn(label,action,{css='',disabled=false,attrs=''}={}) {
  return '<button type="button" data-action="'+action+'" class="'+css+'"'+(disabled?' disabled':'')+' '+attrs+'>'+label+'</button>';
}
function announce(value) { document.querySelector('#live').textContent=value; }
function availableVoices() { return window.speechSynthesis?.getVoices() || []; }
function canSpeak() { return settings.audio && availableVoices().some(voice=>voice.lang.toLowerCase().startsWith('en')); }
function stopVoice() {
  spokenToken++;
  playing=false;
  window.speechSynthesis?.cancel();
}
function say(text,onEnd=()=>{}) {
  stopVoice();
  if (!canSpeak()) { onEnd(false); return; }
  const voices=availableVoices();
  const english=voices.filter(voice=>voice.lang.toLowerCase().startsWith('en'));
  if (!english.length) { onEnd(false); return; }
  const selected=[...english].sort((a,b)=>{
    const rank=voice=>Number(voice.lang.toLowerCase()==='en-us')*4+Number(/natural|premium|enhanced|google/i.test(voice.name));
    return rank(b)-rank(a);
  })[0];
  const speech=new SpeechSynthesisUtterance(text);
  speech.lang=selected.lang;
  speech.voice=selected;
  speech.rate=.88;
  const token=spokenToken;
  const finish=ok=>{
    if (token!==spokenToken) return;
    spokenToken++;
    playing=false;
    onEnd(ok);
  };
  speech.onend=()=>finish(true);
  speech.onerror=()=>finish(false);
  try { speechSynthesis.speak(speech); }
  catch { finish(false); }
}
function cue(correct) {
  if (!settings.sfx) return;
  const Engine=window.AudioContext||window.webkitAudioContext;
  if (!Engine) return;
  try {
    soundEngine??=new Engine();
    soundEngine.resume().catch(()=>{});
    const tone=soundEngine.createOscillator();
    const gain=soundEngine.createGain();
    const time=soundEngine.currentTime;
    tone.frequency.setValueAtTime(correct?520:345,time);
    tone.frequency.exponentialRampToValueAtTime(correct?790:278,time+.14);
    gain.gain.setValueAtTime(.032,time);
    gain.gain.exponentialRampToValueAtTime(.001,time+.17);
    tone.connect(gain).connect(soundEngine.destination);
    tone.start(time);
    tone.stop(time+.18);
  } catch { /* Sound effects are optional. */ }
}
function audio(label,action,icon='speaker') {
  return btn(image(icon,'icon')+' '+label,action,{disabled:!canSpeak()});
}
function listLocations(entry) {
  const preferred=[...new Set([entry.report.location,entry.actual.location])];
  const groups={in:['box','bag','pencil case','bin'],on:['desk','chair','box'],under:['desk','chair','box']};
  const pool=[...new Set([...shuffled(groups[entry.report.preposition]),...shuffled(groups[entry.actual.preposition]),...locations])];
  return shuffled([...preferred,...pool.filter(name=>!preferred.includes(name)).slice(0,4-preferred.length)]);
}
function setupCase() {
  run.mode='judge';
  run.result=null;
  run.attempts=0;
  run.failure='';
  run.field=run.level===0?'preposition':null;
  run.draft={...model().report};
  run.locationChoices=listLocations(model());
  run.clockStarted=false;
  run.inspected=false;
  run.transcript=false;
  run.heard=false;
  run.remaining=1000*settings.timer;
  run.tick=performance.now();
  run.paused=false;
}
function start(level) {
  stopVoice();
  menu=false;
  screen='game';
  run={level,cases:deck(level),index:0,score:0,completed:[]};
  setupCase();
  redraw('listen');
}
function setTimerReady() {
  if (!run.clockStarted) {
    run.clockStarted=true;
    run.tick=performance.now();
  }
}
function listen() {
  if (run.result) return say(sentence(model().report));
  if (!canSpeak()) {
    run.transcript=true;
    setTimerReady();
    redraw('showReport');
    return;
  }
  const entry=model();
  const first=!run.heard;
  run.heard=true;
  say(sentence(entry.report),ok=>{
    if (screen!=='game'||model()!==entry) return;
    if (!ok) run.transcript=true;
    setTimerReady();
    redraw();
  });
  if (first) {
    playing=true;
    const token=spokenToken;
    setTimeout(()=>{
      if (token!==spokenToken) return;
      playing=false;
      if (screen==='game'&&model()===entry) redraw();
    },1500);
  }
  redraw('listen');
}
function finish(result) {
  if (run.result) return;
  stopVoice();
  run.result=result;
  if (result==='solved') run.score++;
  cue(result==='solved');
  announce(sentence(model().actual));
  redraw('next');
}
function check(repair) {
  if (run.result) return;
  const entry=model();
  const draft=repair?run.draft:entry.report;
  if (repair&&same(draft,entry.report)) return;
  run.attempts++;
  if (same(draft,entry.actual)) return finish('solved');
  if (run.attempts===2) return finish('revealed');
  run.failure=(repair?'Repair: ':'Approved: ')+sentence(draft);
  if (!repair) run.mode='judge';
  cue(false);
  announce('Check the picture and listen again.');
  redraw(repair?'checkRepair':'edit');
}
function finalText(entry) {
  const rel=entry.actual.preposition;
  const loc=entry.actual.location;
  return 'It’s '+(rel!==entry.report.preposition?'<strong class="changed">'+rel+'</strong>':rel)+
    ' the '+(loc!==entry.report.location?'<strong class="changed">'+loc+'</strong>':loc)+'.';
}
function levelCards() {
  return '<div class="levelList">'+titles.map((title,level)=>btn(image(levelIcons[level])+
    '<div><small>LEVEL '+(level+1)+'</small><strong>'+title+'</strong><p>'+descriptions[level]+'</p></div>',
    'start:'+level,{css:'levelCard glass',attrs:'data-preview="'+level+'"'})).join('')+'</div>';
}
function homePage() {
  return '<section class="home"><div class="hero">'+image('mic','figure left')+image('edit','figure right')+
    image('logo','logo','Fix the False Report')+'<div class="entry"><p>Listen, check the evidence, and fix the report.</p>'+
    '<div class="actions">'+btn('Play','levels',{css:'gold'})+btn('Review Only','reviewOnly')+
    '</div></div></div>'+levelCards()+'</section>';
}
function previewContent() {
  const entry=deck(preview,true)[0];
  return stage(entry,preview,{wide:true})+'<div class="previewWords"><h2>'+titles[preview]+'</h2><p>'+question(entry)+
    '</p><div class="transcript"><p>'+sentence(entry.report)+'</p></div>'+
    '<div class="actions"><span>Correct</span><span>·</span><span>Fix It</span></div></div>';
}
function levelsPage() {
  return '<section class="levelPage"><div class="bar">'+btn('← Game Menu','home')+
    '<h1>Choose a level</h1></div>'+levelCards()+'<div class="preview glass" id="levelPreview">'+previewContent()+'</div></section>';
}
function gameBar() {
  const dots=run.cases.map((_,index)=>'<i class="dot '+(index<run.index?'done':index===run.index?'active':'')+'"></i>').join('');
  return '<div class="bar">'+btn('← Levels','levels')+'<h1>'+titles[run.level]+'</h1>'+
    '<div class="progress"><span class="dots" aria-hidden="true">'+dots+'</span> Case '+(run.index+1)+'/6 · '+run.score+' points'+
    (settings.timer&&!run.result&&run.clockStarted?'<span id="clock"> · '+Math.ceil(run.remaining/1000)+'s</span>':'')+'</div></div>';
}
function evidence(entry) {
  return '<aside class="evidencePanel glass"><div class="evidenceTop"><h2>Picture evidence</h2><div class="targetCard">'+
    image(entry.item,'',entry.item)+' '+entry.item+'</div></div>'+stage(entry,run.level,{interactive:!run.result,glow:Boolean(run.result)||run.inspected,focused:run.inspected})+
    '<div class="evidenceCaption">'+(run.inspected||run.result?'<p>'+question(entry)+'</p><div class="actions">'+audio('Play Question','questionAudio')+'</div>':'')+'</div></aside>';
}
function fieldButton(field) {
  const active=run.field===field;
  const text=run.draft[field];
  return btn(text,'field:'+field,{
    css:'strip'+(active?' active':''),
    attrs:'aria-label="'+(field==='preposition'?'Position':'Location')+', '+text+'" aria-pressed="'+active+'"'
  });
}
function editor() {
  const entry=model();
  const field=run.field;
  const values=field==='preposition'?relations:run.locationChoices;
  const choices=field?'<div class="actions repairChoices">'+values.map(value=>btn(
    value+(field==='preposition'&&settings.chinese?' <small lang="zh-Hant">'+words[value]+'</small>':''),
    'value:'+value,{attrs:'aria-pressed="'+(run.draft[field]===value)+'"'})).join('')+'</div>':
    '<p class="attempt">Tap the part you want to change.</p>';
  return '<div class="transcript"><span class="reportLabel">Edit the report</span><p>It’s '+fieldButton('preposition')+
    ' the '+(run.level>0?fieldButton('location'):entry.report.location)+'.</p></div>'+choices+
    '<div class="reportActions">'+btn('Back','back')+
    btn('Check Repair','checkRepair',{css:'gold',disabled:same(run.draft,entry.report)})+'</div>';
}
function resultCard(entry) {
  const truthful=same(entry.report,entry.actual);
  return (!truthful?'<div class="transcript"><span class="reportLabel">Original Report</span><p>'+sentence(entry.report)+'</p></div>':'')+
    '<div class="finalReport"><span class="'+(run.result==='solved'?'stampResult':'reportLabel')+'">'+
    (run.result==='solved'?image('correct','icon')+' '+(truthful?'Approved Report':'Repaired Report'):
    run.result==='expired'?'Time’s up · Final Report':run.result==='passed'?'Passed · Final Report':'Revealed · Final Report')+
    '</span><p>'+finalText(entry)+'</p></div><div class="actions">'+audio('Play Final Report','answerAudio')+'</div>'+
    '<p class="attempt">Take turns asking and answering.</p>';
}
function reportPanel(entry) {
  const fallback=!canSpeak();
  const visible=run.transcript||fallback||run.mode==='approve';
  const wave=playing?'<span class="wave" aria-hidden="true"><i></i><i></i><i></i></span>':'';
  const transcript='<div class="transcript"><span class="reportLabel">Original Report</span>'+
    (visible?'<p>'+sentence(entry.report)+'</p>':'<p class="prompt">Listen and compare the report with the picture.</p>')+'</div>';
  const verdict=run.mode==='approve'?'<div class="reportActions">'+btn('Back','back')+
    btn(image('correct','icon')+' Stamp Report','stamp',{css:'approved'})+'</div>':'<div class="reportActions">'+
    btn(image('correct','icon')+' Correct','approve',{css:'approved'})+btn(image('edit','icon')+' Fix It','edit',{css:'gold'})+'</div>';
  const footer=run.result?'<div class="reportActions">'+btn(run.index===5?'Level Review':'Next','next',{css:'gold'})+'</div>':
    '<div class="attempt '+(run.failure?'wrong':'')+'">'+(run.failure?image('incorrect','icon')+' '+run.failure+
      '<br>Check the picture and listen again.':'')+'</div>';
  return '<section class="reportPanel glass"><div class="teacherRow">'+
    (audio(run.heard?'Replay Report':'Listen to Report','listen','mic'))+wave+
    btn(run.transcript?'Hide Report':'Show Report','showReport',{disabled:fallback||Boolean(run.result)})+'</div>'+
    '<div class="readout">'+(run.result?resultCard(entry):run.mode==='edit'?editor():transcript+verdict)+'</div>'+footer+'</section>';
}
function gamePage() {
  const body=run.paused?'<div class="pauseBox glass">'+image('mic')+'<h2>Report paused</h2>'+
    btn('Resume','pause',{css:'gold'})+'</div>':'<div class="board">'+evidence(model())+(run.inspected||run.result?reportPanel(model()):
      '<section class="pauseBox glass inspectPrompt">'+image('magnifier')+
      '<h2>Inspect the evidence</h2><p>Double-tap the pictured item to open the report.</p>'+
      btn('Inspect clue','inspect',{css:'aqua'})+'</section>')+'</div>';
  return '<section class="game reportGame">'+gameBar()+body+'</section>';
}
function openReview(level,only) {
  stopVoice();
  review={level,only,index:0,show:!only,cases:only?history[level]||deck(level,true):run.completed};
  screen='review';
  redraw();
}
function selectedReview() { return review.cases[review.index]; }
function reviewPage() {
  const entry=selectedReview();
  const score=review.cases.filter(value=>value.outcome==='solved').length;
  const outcomes={solved:'Solved',revealed:'Revealed',passed:'Passed',expired:'Time expired'};
  return '<section class="review reportReview"><div class="bar">'+btn('← Game Menu','home')+
    '<h1>'+(review.only?'Review Only':'Evidence Review')+'</h1><span class="progress">'+
    (entry.outcome?score+'/6 points':titles[review.level])+'</span></div><div>'+
    (review.only?'<div class="actions">'+titles.map((title,level)=>btn(title,'reviewLevel:'+level,{
      attrs:'aria-pressed="'+(level===review.level)+'"'})).join('')+'</div>':'')+
    '<div class="tabs">'+review.cases.map((value,index)=>btn(image(value.item,'thumb')+(index+1),'reviewCase:'+index,{
      attrs:'aria-label="Case '+(index+1)+': '+value.item+'" aria-pressed="'+(index===review.index)+'"'})).join('')+'</div></div>'+
    '<div class="reviewBoard">'+stage(entry,review.level,{wide:true,glow:review.show})+'<div class="reviewText glass">'+
    '<h2>'+question(entry)+'</h2><div><h2>Original Report</h2><p>'+sentence(entry.report)+'</p></div>'+
    (review.show?'<div><h2>Final Report</h2><p class="model">'+finalText(entry)+'</p></div>':'')+
    (entry.outcome?'<span>'+outcomes[entry.outcome]+' · '+entry.attempts+' '+(entry.attempts===1?'attempt':'attempts')+'</span>':'')+
    '<div class="actions">'+audio('Original','reportAudio')+
    (review.show?audio('Final','answerAudio'):btn('Show Final Report','revealReview',{css:'aqua'}))+
    '</div></div></div><div class="paging">'+btn('← Previous','previous',{disabled:review.index===0})+
    (review.only?'<span>Case '+(review.index+1)+'/6</span>':btn('Replay Level','start:'+review.level,{css:'gold'}))+
    btn('Next →','nextReview',{disabled:review.index===5})+'</div></section>';
}
function teacherPanel() {
  document.querySelector('#teacher').setAttribute('aria-expanded',menu);
  panel.hidden=!menu;
  if (!menu) return;
  panel.innerHTML='<h2>Teacher controls</h2><div class="actions">'+btn('Level Select','levels')+
    btn('Close','closeTeacher')+'</div>'+
    (screen==='game'?'<div class="actions">'+btn(run.paused?'Resume':'Pause','pause',{disabled:Boolean(run.result)})+
      btn('Restart Level','start:'+run.level)+btn('Pass','pass',{disabled:run.paused||Boolean(run.result)})+'</div>':'')+
    '<label>Timer <select data-setting="timer">'+[0,15,30,45,60,90].map(sec=>'<option value="'+sec+'"'+
      (sec===settings.timer?' selected':'')+'>'+(sec?sec+' seconds':'Untimed')+'</option>').join('')+'</select></label>'+
    [['audio','English voice'],['sfx','Sound effects'],['chinese','Traditional Chinese hints'],['project','Project Mode']].map(([key,label])=>
      '<label>'+label+'<input type="checkbox" data-setting="'+key+'"'+(settings[key]?' checked':'')+'></label>').join('')+
    '<div class="actions">'+btn('Full Screen','full')+'</div>';
}
function redraw(focus) {
  const previous=app.contains(document.activeElement)?document.activeElement.dataset.action:null;
  document.body.classList.toggle('project',settings.project);
  document.querySelector('#project').setAttribute('aria-pressed',settings.project);
  document.querySelector('#full').hidden=!document.documentElement.requestFullscreen;
  app.innerHTML=screen==='home'?homePage():screen==='levels'?levelsPage():screen==='game'?gamePage():reviewPage();
  teacherPanel();
  const action=focus||previous;
  if (action) {
    const desired=[...app.querySelectorAll('[data-action]')].find(node=>node.dataset.action===action&&!node.disabled);
    (desired||app).focus({preventScroll:true});
  }
}
function navigate(destination) {
  stopVoice();
  menu=false;
  screen=destination;
  redraw();
  app.focus({preventScroll:true});
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen?.();
  } catch { announce('Use Project Mode if full screen is unavailable.'); }
}
function setSetting(key,value) {
  settings[key]=value;
  save('settings',settings);
  if (key==='audio'&&!value) {
    stopVoice();
    if (run&&screen==='game'&&!run.result) setTimerReady();
  }
  if (key==='timer'&&run) {run.remaining=1000*settings.timer;run.tick=performance.now();}
  redraw();
  if (menu) panel.querySelector('[data-setting="'+key+'"]')?.focus();
}
function act(action) {
  const [type,value]=action.split(':');
  if (type==='home'||type==='levels') return navigate(type);
  if (type==='start') return start(Number(value));
  if (type==='full') return fullscreen();
  if (type==='closeTeacher') { menu=false;teacherPanel();document.querySelector('#teacher').focus();return; }
  if (type==='reviewOnly') return openReview(0,true);
  if (type==='reviewLevel') return openReview(Number(value),true);
  if (['reviewCase','nextReview','previous'].includes(type)) {
    stopVoice();
    review.index=type==='reviewCase'?Number(value):review.index+(type==='nextReview'?1:-1);
    review.show=!review.only;
    return redraw('reviewCase:'+review.index);
  }
  if (type==='revealReview') {review.show=true;return redraw('answerAudio');}
  if (type==='questionAudio') return say(question(model()));
  if (type==='answerAudio') return say(sentence((screen==='review'?selectedReview():model()).actual));
  if (type==='reportAudio') return say(sentence(selectedReview().report));
  if (screen!=='game') return;
  if (type==='pause') {
    stopVoice();
    menu=false;
    run.paused=!run.paused;
    run.tick=performance.now();
    return redraw(run.paused?'pause':'listen');
  }
  if (run.paused) return;
  if ((type==='inspect'||type==='object')&&!run.result) {
    if (type==='object'&&value!==model().item) return announce('Look for the '+model().item+'.');
    run.inspected=true;
    if (!canSpeak()) setTimerReady();
    if (canSpeak()) say(question(model()));
    return redraw('listen');
  }
  if (type==='next'&&run.result) {
    stopVoice();
    run.completed.push({...model(),outcome:run.result,attempts:run.attempts});
    if (run.index===5) {
      history[run.level]=run.completed;
      save('history',history);
      return openReview(run.level,false);
    }
    run.index++;
    setupCase();
    return redraw('listen');
  }
  if (type==='listen') return listen();
  if (run.result) return;
  if (type==='pass') {menu=false;return finish('passed');}
  if (type==='showReport') {
    run.transcript=!run.transcript;
    if (run.transcript) setTimerReady();
    return redraw();
  }
  if (type==='approve'||type==='edit'||type==='back') {
    run.mode=type==='back'?'judge':type;
    if (type==='edit') {
      setTimerReady();
      run.field=run.level===0?'preposition':null;
      run.draft={...model().report};
    }
    if (type==='approve') setTimerReady();
    return redraw(type==='approve'?'stamp':type==='edit'?'field:preposition':'approve');
  }
  if (type==='field'&&run.mode==='edit') {
    if (run.level===1&&run.field!==value) run.draft={...model().report};
    run.field=value;
    return redraw('field:'+value);
  }
  if (type==='value'&&run.mode==='edit'&&run.field) {run.draft[run.field]=value;return redraw('value:'+value);}
  if (type==='stamp'&&run.mode==='approve') return check(false);
  if (type==='checkRepair'&&run.mode==='edit') return check(true);
}
function selectPreview(event) {
  const candidate=event.target.closest('[data-preview]');
  if (screen!=='levels'||!candidate||Number(candidate.dataset.preview)===preview) return;
  preview=Number(candidate.dataset.preview);
  document.querySelector('#levelPreview').innerHTML=previewContent();
}
app.addEventListener('pointerover',selectPreview);
app.addEventListener('focusin',selectPreview);
document.addEventListener('click',event=>{
  const button=event.target.closest('button[data-action]');
  if (button&&!button.disabled) act(button.dataset.action);
});
document.addEventListener('change',event=>{
  const key=event.target.dataset.setting;
  if (key) setSetting(key,event.target.type==='checkbox'?event.target.checked:Number(event.target.value));
});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu)act('closeTeacher');});
document.querySelector('#home').addEventListener('click',()=>navigate('home'));
document.querySelector('#full').addEventListener('click',fullscreen);
document.querySelector('#project').addEventListener('click',()=>setSetting('project',!settings.project));
document.querySelector('#teacher').addEventListener('click',()=>{
  menu=!menu;teacherPanel();if(menu)panel.querySelector('button').focus();
});
document.addEventListener('visibilitychange',()=>{if(run)run.tick=performance.now();});
setInterval(()=>{
  if (!run||screen!=='game') return;
  const now=performance.now();
  if (run.inspected&&!canSpeak()&&!run.clockStarted&&!run.paused&&!run.result) setTimerReady();
  if (settings.timer&&run.clockStarted&&!run.paused&&!run.result&&!menu&&!document.hidden) {
    run.remaining=Math.max(0,run.remaining-(now-run.tick));
    const clock=app.querySelector('#clock');
    if (clock) clock.textContent=' · '+Math.ceil(run.remaining/1000)+'s';
    if (!run.remaining) finish('expired');
  }
  run.tick=now;
},100);
window.speechSynthesis?.addEventListener('voiceschanged',()=>{if(!playing)redraw();});
Object.values(art).forEach(src=>{const img=new Image();img.src=src;});
redraw();
