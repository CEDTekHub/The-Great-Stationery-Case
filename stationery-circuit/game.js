'use strict';

const app = document.querySelector('#app');
const panel = document.querySelector('#settings');
const items = ['pen','pencil','eraser','book','ruler','marker'];
const locations = ['desk','box','chair','bag','pencil case','bin'];
const relations = ['in','on','under'];
const titles = ['Answer Circuit','Choose and Connect','Dialogue Circuit'];
const descriptions = ['Build one answer from three tiles.','Choose the right words from a mixed bank.','Wire the question and the answer.'];
const levelIcons = ['plug','socket','power'];
const photos = ['logo','room','closed','raised',...items,...locations,'plug','socket','power','correct','incorrect','undo','speaker'];
const art = Object.fromEntries(photos.map(name => [name, 'assets/' + name.replace(' ','_') + '.webp']));
const decks = [
  [['pencil','in','box'],['pen','on','desk'],['eraser','under','chair'],['book','in','bag'],
   ['ruler','on','box'],['marker','in','pencil case'],['pencil','under','desk'],['eraser','in','bin']],
  [['marker','on','desk'],['eraser','in','bin'],['pencil','under','chair'],['book','in','bag'],
   ['pen','in','pencil case'],['ruler','under','desk'],['marker','on','box'],['eraser','on','chair']],
  [['pen','under','chair'],['pencil','in','bag'],['eraser','on','desk'],['book','on','box'],
   ['marker','in','pencil case'],['ruler','under','desk'],['pencil','in','bin'],['marker','under','chair']]
];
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
const defaults = {project:false,audio:true,sfx:true,timed:false,short:45,long:90};
const practice = {item:'marker',rel:'in',loc:'box'};

let settings = {...defaults,...load('settings',{})};
let history = load('history',{});
let screen = 'home';
let selectedPreview = 0;
let run;
let review;
let menu = false;
let voiceContext;
let drag;
let suppressClick = false;
let resizeObserver;
const replays = load('replays',[0,0,0]);
const recent = load('order',[null,null,null]);

function load(key,fallback) {
  try { return JSON.parse(localStorage.getItem('stationery-circuit-' + key)) ?? fallback; }
  catch { return fallback; }
}
function save(key,value) {
  try { localStorage.setItem('stationery-circuit-' + key,JSON.stringify(value)); }
  catch { /* Offline playback also works without local storage. */ }
}
function shuffled(values) {
  const list = [...values];
  for (let index=list.length-1; index>0; index--) {
    const other = Math.floor(Math.random()*(index+1));
    [list[index],list[other]] = [list[other],list[index]];
  }
  return list;
}
function toCase([item,rel,loc]) { return {item,rel,loc}; }
function valid(item,rel,loc) {
  if (rel === 'in') {
    if (item === 'book') return ['bag','box'].includes(loc);
    if (item === 'ruler') return ['bin','bag','box'].includes(loc);
    return ['bag','bin','box','pencil case'].includes(loc);
  }
  return ['desk','box','chair'].includes(loc);
}
function deckFor(level,model=false) {
  const base = decks[level].map(toCase);
  if (model) return base;
  const alternate = replays[level]++ % 2 === 1;
  save('replays',replays);
  if (alternate) {
    const swaps = level === 0 ? [[0,5],[1,4],[2,6]] : level === 1 ? [[0,5],[1,4],[2,7]] : [[0,4],[1,5],[2,7]];
    for (const [left,right] of swaps) {
      if (valid(base[right].item,base[left].rel,base[left].loc) &&
          valid(base[left].item,base[right].rel,base[right].loc)) {
        [base[left].item,base[right].item] = [base[right].item,base[left].item];
      }
    }
  }
  const list = shuffled(base);
  const signature = list.map(model => [model.item,model.rel,model.loc].join('/')).join('|');
  if (signature === recent[level]) list.push(list.shift());
  recent[level] = list.map(model => [model.item,model.rel,model.loc].join('/')).join('|');
  save('order',recent);
  return list;
}
function question(model) { return 'Where’s the ' + model.item + '?'; }
function answer(model) { return 'It’s ' + model.rel + ' the ' + model.loc + '.'; }
function image(name,className='',alt='') {
  return '<img src="' + art[name] + '" alt="' + alt + '" draggable="false" class="' + className + '">';
}
function btn(label,action,{css='',disabled=false,attrs=''}={}) {
  return '<button type="button" data-action="' + action + '" class="' + css + '"' +
    (disabled?' disabled':'') + ' ' + attrs + '>' + label + '</button>';
}
function audioButton(label,action) {
  return btn(image('speaker','icon') + ' ' + label,action,{disabled:!settings.audio});
}
function announce(message) { document.querySelector('#live').textContent = message; }
function say(message) {
  if (!settings.audio || !window.speechSynthesis) return;
  const speech = new SpeechSynthesisUtterance(message);
  speech.lang = 'en-US';
  speech.rate = .88;
  const voice = speechSynthesis.getVoices().filter(candidate => candidate.lang.toLowerCase()==='en-us')
    .sort((a,b) => Number(/natural|premium|enhanced|google/i.test(b.name))-Number(/natural|premium|enhanced|google/i.test(a.name)))[0];
  if (voice) speech.voice = voice;
  speechSynthesis.cancel();
  speechSynthesis.speak(speech);
}
function cue(correct) {
  if (!settings.sfx) return;
  const Engine = window.AudioContext || window.webkitAudioContext;
  if (!Engine) return;
  try {
    voiceContext ??= new Engine();
    voiceContext.resume().catch(()=>{});
    const time = voiceContext.currentTime;
    const notes = correct ? [523,659,784] : [392,330];
    notes.forEach((frequency,index) => {
      const tone = voiceContext.createOscillator();
      const gain = voiceContext.createGain();
      const start = time+index*.095;
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(.001,start);
      gain.gain.linearRampToValueAtTime(.036,start+.015);
      gain.gain.exponentialRampToValueAtTime(.001,start+.13);
      tone.connect(gain).connect(voiceContext.destination);
      tone.start(start);
      tone.stop(start+.15);
    });
  } catch { /* Devices can mute game audio without interrupting play. */ }
}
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
function rowModel(model,level) {
  const finish = model.loc + '.';
  const answerTiles = level === 0 ? ['It’s',model.rel,'the '+finish] : ['It’s',model.rel,'the',finish];
  const extraRelation = relations.find(rel=>rel!==model.rel && valid(model.item,rel,model.loc)) ||
    shuffled(relations.filter(rel=>rel!==model.rel))[0];
  const alternateLoc = model.loc === 'chair' && model.rel === 'under' ? 'desk' :
    shuffled(locations.filter(loc=>loc!==model.loc && valid(model.item,model.rel,loc)))[0];
  const answerRow = makeRow('answer',answerTiles,level ? [extraRelation,alternateLoc+'.'] : []);
  if (level < 2) return [answerRow];
  const otherItem = shuffled(items.filter(item=>item!==model.item))[0];
  return [makeRow('question',['Where’s','the',model.item+'?'],[otherItem+'?']),answerRow];
}
function makeRow(name,expected,distractors) {
  const ids = [...expected,...distractors].map((text,index)=>({id:name[0]+index,text}));
  const tiles = shuffled(ids);
  if (tiles.every((tile,index)=>tile.id===ids[index].id)) tiles.push(tiles.shift());
  return {name,expected,tiles,slots:expected.map(()=>null)};
}
function activeModel() { return run.practice ? practice : run.cases[run.index]; }
function timing() { return 1000 * Number(run.level === 2 ? settings.long : settings.short); }
function setBoard() {
  run.rows = rowModel(activeModel(),run.level);
  run.result = null;
  run.highlight = false;
  run.inspected = false;
  run.selected = null;
  run.mark = null;
  run.attempts = 0;
  run.failedSignature = null;
  run.snapshots = [];
  run.paused = false;
  run.remaining = timing();
  run.tick = performance.now();
}
function start(level) {
  menu = false;
  screen = 'game';
  run = {level,cases:deckFor(level),index:0,practice:level===0,completed:[],score:0};
  setBoard();
  redraw('questionAudio');
  
}
function levelCards() {
  return '<div class="levelList">'+titles.map((title,level)=>btn(image(levelIcons[level])+
    '<div><small>LEVEL '+(level+1)+'</small><strong>'+title+'</strong><p>'+descriptions[level]+'</p></div>',
    'start:'+level,{css:'levelCard glass',attrs:'data-preview="'+level+'"'})).join('')+'</div>';
}
function homePage() {
  return '<section class="home"><div class="hero">'+image('plug','figure left')+image('power','figure right')+
    image('logo','logo','Stationery Circuit')+'<div class="entry"><p>Look at the clue. Build the sentence. Power the circuit.</p>'+
    '<div class="actions">'+btn('Play','levels',{css:'gold'})+btn('Review Only','reviewOnly')+
    '</div></div></div>'+levelCards()+'</section>';
}
function previewContent() {
  const model = toCase(decks[selectedPreview][0]);
  return scene(model,selectedPreview,{wide:true})+'<div class="previewWords">'+
    '<h2>'+titles[selectedPreview]+'</h2><p>'+descriptions[selectedPreview]+'</p><p>'+
    question(model)+'</p><div class="actions">'+rowModel(model,selectedPreview).at(-1).tiles.map(tile=>
      '<span class="previewTile">'+tile.text+'</span>').join('')+'</div></div>';
}
function levelsPage() {
  return '<section class="levelPage"><div class="bar">'+btn('← Home','home')+
    '<h1>Choose a level</h1></div>'+levelCards()+'<div class="preview glass" id="levelPreview">'+
    previewContent()+'</div></section>';
}
function gameBar() {
  const dots = run.cases.map((_,index)=>'<i class="dot '+(index<run.index?'done':index===run.index&&!run.practice?'active':'')+'"></i>').join('');
  return '<div class="bar">'+btn('← Levels','levels')+'<h1>'+titles[run.level]+'</h1>'+
    '<div class="progress"><span class="dots" aria-hidden="true">'+dots+'</span> '+
    (run.practice?'Practice':'Case '+(run.index+1)+'/8 · '+run.score+' points')+
    (settings.timed&&!run.practice&&!run.result?'<span id="clock"> · '+Math.ceil(run.remaining/1000)+'s</span>':'')+'</div></div>';
}
function evidencePanel(model) {
  const result = run.result;
  const showQuestion = run.level!==2 || result;
  return '<aside class="evidencePanel glass"><div class="evidenceTop"><h2>Picture clue</h2>'+
    '<div class="targetCard">'+image(model.item,'',model.item)+' <span>'+model.item+'</span></div></div>'+
    scene(model,run.level,{interactive:!result,glow:Boolean(result)||run.highlight,focused:run.highlight,solo:run.level===2&&result==='solved'})+
    '<div class="evidenceCaption">'+(showQuestion&&(run.inspected||result)?'<p>'+question(model)+'</p>':'')+
    (result?'<p class="model">'+answer(model)+'</p>':'')+
    '<div class="actions">'+(showQuestion&&(run.inspected||result)?audioButton('Question','questionAudio'):'')+
    (result?audioButton('Answer','answerAudio'):'')+'</div></div></aside>';
}
function cable(index,offset) {
  const curve = index%2 ? 'M0 23 C 12 23, 13 34, 24 34 S 36 23, 48 23' :
    'M0 23 C 12 23, 13 12, 24 12 S 36 23, 48 23';
  return '<svg viewBox="0 0 48 46" preserveAspectRatio="none" aria-hidden="true" class="cable" style="--delay:'+
    (offset+index*108)+'ms"><path class="jacket" d="'+curve+'"/><path class="core" d="'+curve+'"/></svg>';
}
function rowView(row,index) {
  const live = run.result==='solved';
  const offset = index*400;
  const sockets = row.slots.map((id,slot)=>{
    const tile = row.tiles.find(entry=>entry.id===id);
    const wrong = run.mark?.row===index && run.mark.slot===slot;
    const selected = id && run.selected?.id===id && run.selected.row===index;
    const position = slot===row.slots.length-1?' long':'';
    const look = tile ? 'filled':'empty';
    const label = row.name+' socket '+(slot+1)+(tile?', '+tile.text:', empty');
    return cable(slot,offset)+btn('<i class="inputPort" aria-hidden="true"></i>'+(tile?.text||'')+
      (wrong?image('incorrect','mark','Try again'):''),
      'socket:'+index+':'+slot,{
        css:'socket '+look+position+(wrong?' invalid':'')+(selected?' selected':'')+(run.result?' locked':'')+
          (live?' valid':''),disabled:Boolean(run.result),
        attrs:'aria-label="'+label+'" data-slot="'+slot+'" data-row="'+index+'"'+
          (tile?' data-tile="'+id+'"':'')
      });
  }).join('');
  const bank = row.tiles.map(tile=>{
    const placed = row.slots.includes(tile.id);
    const selected = tile.id===run.selected?.id && index===run.selected.row;
    return btn(tile.text,'tile:'+index+':'+tile.id,{
      css:'tile'+(placed?' placed':'')+(selected?' selected':''),
      disabled:placed||Boolean(run.result),
      attrs:'data-tile="'+tile.id+'" data-row="'+index+'" aria-pressed="'+selected+'"'+(placed?' aria-hidden="true"':'')
    });
  }).join('');
  return '<section class="row '+row.name+'"><h2>'+(row.name==='question'?'Question':'Answer')+'</h2>'+
    '<div class="line'+(live?' live':'')+'" data-line="'+index+'">'+image('plug','plug')+sockets+'</div>'+
    '<div class="bank'+(run.selected?.row===index?' canDrop':'')+'" data-bank="'+index+
    '" role="group" aria-label="'+row.name+' tile bank">'+bank+'</div></section>';
}
function notice() {
  if (run.result==='solved') return image('correct','icon')+' Circuit powered! Read '+(run.level===2?'the dialogue':'the answer')+' aloud.';
  if (run.result==='revealed') return image('incorrect','icon')+' Reveal · Read the model aloud.';
  if (run.result==='expired') return 'Time’s up · Read the model aloud.';
  if (run.result==='passed') return 'Passed · Read the model aloud.';
  if (run.mark) return 'Try again. Change the tile marked with an X.';
  if (run.practice) return 'Practice: tap a tile, then tap a socket. <span class="practiceDemo" aria-hidden="true"><b>It’s</b> → <i></i></span><span class="sr">Start with It’s in the first socket.</span>';
  return run.level===2?'Arrange the question and answer. Then connect both rows.':'Look at the clue and build the answer.';
}
function circuitPanel() {
  const locked = Boolean(run.result);
  const ready = run.rows.every(row=>row.slots.every(Boolean));
  const resultLabel = {solved:'Solved',revealed:'Reveal',expired:'Reveal · Time expired',passed:'Reveal · Passed'};
  return '<section class="circuitPanel glass"><p class="instruction'+(run.mark?' error':'')+
    (run.result==='solved'?' success':'')+'">'+notice()+'</p><div class="wiring"><div class="rows">'+
    run.rows.map(rowView).join('')+'</div><div class="powerWrap'+(run.result==='solved'?' on':'')+'">'+
    '<svg class="feed" aria-hidden="true"></svg>'+image('power','power','Power module')+'</div></div><div class="playActions">'+
    (locked ? '<span class="resultBadge">'+resultLabel[run.result]+(run.result==='solved'&&!run.practice?' · +1 point':'')+
      '</span>'+btn(run.practice?'Start Case 1':run.index===7?'Level Review':'Next','next',{css:'gold primary'})
      : '<div class="actions">'+btn(image('undo','icon')+' Undo','undo',{disabled:!run.snapshots.length})+
      btn('Return Tile','returnTile',{disabled:!run.selected||!run.rows[run.selected.row].slots.includes(run.selected.id)})+
      btn('Reset Tiles','reset',{disabled:run.rows.every(row=>row.slots.every(id=>!id))})+'</div>'+
      btn('Connect & Check','check',{css:'aqua primary',disabled:!ready}))+ '</div></section>';
}
function gamePage() {
  const body = run.paused ? '<div class="pauseBox glass">'+image('power')+
    '<h2>Circuit paused</h2>'+btn('Resume','pause',{css:'gold'})+'</div>' :
    '<div class="board">'+evidencePanel(activeModel())+(run.inspected||run.result?circuitPanel():
      '<section class="pauseBox glass inspectPrompt">'+image('socket')+
      '<h2>Inspect the clue</h2><p>Double-tap the pictured item to open the circuit.</p>'+
      btn('Inspect clue','inspect',{css:'aqua'})+'</section>')+'</div>';
  return '<section class="game level'+run.level+'">'+gameBar()+body+'</section>';
}
function layoutWires() {
  const module = app.querySelector('.powerWrap');
  if (!module) return;
  const feed = module.querySelector('svg');
  const moduleBox = module.getBoundingClientRect();
  const targetBox = module.querySelector('img').getBoundingClientRect();
  const width = moduleBox.width;
  const height = moduleBox.height;
  if (!width || !height) return;
  feed.setAttribute('viewBox','0 0 '+width+' '+height);
  feed.classList.toggle('live',run.result==='solved');
  const landX = targetBox.left-moduleBox.left+targetBox.width*.24;
  feed.innerHTML = [...app.querySelectorAll('[data-line]')].map((line,index,lines)=>{
    const socket = line.querySelector('.socket:last-child').getBoundingClientRect();
    const startY = socket.top-moduleBox.top+socket.height/2;
    const landY = targetBox.top-moduleBox.top+targetBox.height*(lines.length===1?.5:index===0?.32:.68);
    const color = lines.length===2 && index===0 ? '#67e9ff' : '#c986ff';
    const curve = 'M0 '+startY+' C '+landX*.72+' '+startY+' '+landX*.18+' '+landY+' '+landX+' '+landY;
    const delay = index*400+run.rows[index].slots.length*108;
    return '<g style="--wire:'+color+';--delay:'+delay+'ms"><path class="jacket" d="'+curve+
      '"/><path class="core" d="'+curve+'"/></g>';
  }).join('');
}
function openReview(level,only) {
  const cases = only ? history[level] || deckFor(level,true) : run.completed;
  review = {level,only,cases,index:0,show:!only};
  screen = 'review';
  redraw();
}
function currentReview() { return review.cases[review.index]; }
function reviewPage() {
  const model = currentReview();
  const labels = {solved:'Solved',revealed:'Revealed',expired:'Time expired',passed:'Passed'};
  const score = review.cases.filter(entry=>entry.outcome==='solved').length;
  const tabs = review.cases.map((entry,index)=>btn(image(entry.item,'thumb')+(index+1),'reviewCase:'+index,{
    attrs:'aria-label="Case '+(index+1)+': '+entry.item+'" aria-pressed="'+(review.index===index)+'"'
  })).join('');
  return '<section class="review"><div class="bar">'+btn('← Home','home')+
    '<h1>'+(review.only?'Review Only':'Level Review')+'</h1><span class="progress">'+
    (review.cases[0].outcome?score+'/8 points':titles[review.level])+'</span></div><div>'+
    (review.only?'<div class="actions reviewLevels">'+titles.map((title,level)=>btn(title,'reviewLevel:'+level,{
      attrs:'aria-pressed="'+(level===review.level)+'"'
    })).join('')+'</div>':'')+'<div class="tabs">'+tabs+'</div></div><div class="reviewBoard">'+
    scene(model,review.level,{wide:true,glow:review.show})+'<div class="reviewText glass"><div><h2>Question</h2><p>'+
    question(model)+'</p></div>'+(review.show?'<div><h2>Answer</h2><p class="model">'+answer(model)+'</p></div>':'')+
    (model.outcome?'<span>'+labels[model.outcome]+' · '+model.attempts+' '+(model.attempts===1?'attempt':'attempts')+'</span>':'')+
    '<div class="actions">'+audioButton('Question','questionAudio')+(review.show?audioButton('Answer','answerAudio'):
      btn('Show Answer','showAnswer',{css:'aqua'}))+'</div></div></div><div class="paging">'+
    btn('← Previous','previous',{disabled:review.index===0})+
    (!review.only?btn('Replay Level','start:'+review.level,{css:'gold'}):'<span>Case '+(review.index+1)+'/8</span>')+
    btn('Next →','nextReview',{disabled:review.index===review.cases.length-1})+'</div></section>';
}
function teacherPanel() {
  document.querySelector('#teacher').setAttribute('aria-expanded',menu);
  panel.hidden = !menu;
  if (!menu) return;
  const toggles = [['timed','Timed practice'],['audio','English voice'],['sfx','Sound effects'],['project','Project Mode']];
  const select = (key,title,values) => '<label>'+title+'<select data-setting="'+key+'">'+values.map(value=>
    '<option value="'+value+'"'+(settings[key]===value?' selected':'')+'>'+value+' seconds</option>').join('')+'</select></label>';
  panel.innerHTML = '<h2>Teacher controls</h2><div class="actions">'+btn('Level Select','levels')+
    btn('Close','closeTeacher')+'</div>'+
    (screen==='game'?'<div class="actions">'+btn(run.paused?'Resume':'Pause','pause',{disabled:Boolean(run.result)})+
      btn('Restart Level','start:'+run.level)+btn('Pass','pass',{disabled:run.paused||Boolean(run.result)})+'</div>':'')+
    toggles.map(([key,label])=>'<label>'+label+'<input type="checkbox" data-setting="'+key+'"'+
      (settings[key]?' checked':'')+'></label>').join('')+
    select('short','Levels 1–2',[15,30,45,60,90,120])+select('long','Level 3',[30,45,60,90,120,180])+
    '<div class="actions">'+btn('Full Screen','full')+'</div>';
}
function redraw(focusAction) {
  const previous = app.contains(document.activeElement)?document.activeElement.dataset.action:null;
  resizeObserver?.disconnect();
  document.body.classList.toggle('project',settings.project);
  document.querySelector('#project').setAttribute('aria-pressed',settings.project);
  document.querySelector('#full').hidden = !document.documentElement.requestFullscreen;
  app.innerHTML = screen==='home'?homePage():screen==='levels'?levelsPage():screen==='game'?gamePage():reviewPage();
  teacherPanel();
  const module = app.querySelector('.powerWrap');
  if (module) {
    layoutWires();
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(layoutWires);
      resizeObserver.observe(module);
    }
  }
  const next = focusAction || previous;
  if (next) {
    const desired = [...app.querySelectorAll('[data-action]')].find(node=>node.dataset.action===next&&!node.disabled);
    (desired||app).focus({preventScroll:true});
  }
}
function navigate(page) {
  window.speechSynthesis?.cancel();
  menu = false;
  screen = page;
  redraw();
  app.focus({preventScroll:true});
}
function recordPlacement() {
  run.snapshots.push(run.rows.map(row=>[...row.slots]));
}
function removeStaleMark() {
  const mark = run.mark;
  if (mark && run.rows[mark.row].slots[mark.slot] !== mark.id) run.mark = null;
}
function chooseTile(row,id,keyboard=false) {
  const selected = run.selected?.row===row && run.selected.id===id;
  run.selected = selected ? null : {row,id};
  const slots = run.rows[row].slots;
  const firstEmpty = slots.indexOf(null);
  const name = run.rows[row].tiles.find(tile=>tile.id===id).text;
  announce(selected?'Tile deselected.':name+' selected. Choose a socket.');
  redraw(keyboard&&!selected?'socket:'+row+':'+(firstEmpty<0?0:firstEmpty):undefined);
}
function placeTile(from,destRow,destSlot) {
  if (from.row!==destRow) {
    announce('Choose a socket in the same row.');
    return false;
  }
  const row = run.rows[destRow];
  const source = row.slots.indexOf(from.id);
  if (source===destSlot) {
    run.selected = null;
    redraw('socket:'+destRow+':'+destSlot);
    return true;
  }
  recordPlacement();
  const previous = row.slots[destSlot];
  if (source>=0) row.slots[source] = previous;
  row.slots[destSlot] = from.id;
  run.selected = null;
  removeStaleMark();
  announce(row.tiles.find(tile=>tile.id===from.id).text+' placed in socket '+(destSlot+1)+'.');
  redraw('socket:'+destRow+':'+destSlot);
  return true;
}
function activateSocket(row,slot,keyboard) {
  if (run.selected) return placeTile(run.selected,row,slot);
  const id = run.rows[row].slots[slot];
  if (id) chooseTile(row,id,keyboard);
  else announce('Choose a tile from the bank first.');
}
function returnTile(source) {
  if (!source) return;
  const row = run.rows[source.row];
  const index = row.slots.indexOf(source.id);
  if (index===-1) return;
  recordPlacement();
  row.slots[index] = null;
  run.selected = null;
  removeStaleMark();
  announce('Tile returned to the bank.');
  redraw('tile:'+source.row+':'+source.id);
}
function finish(outcome) {
  if (run.result) return;
  run.result = outcome;
  run.mark = run.selected = null;
  if (outcome==='solved') {
    if (!run.practice) run.score++;
    cue(true);
  } else {
    run.rows.forEach(row=>{
      const remaining = [...row.tiles];
      row.slots = row.expected.map(text=>{
        const index = remaining.findIndex(tile=>tile.text===text);
        return remaining.splice(index,1)[0].id;
      });
    });
  }
  announce(notice().replace(/<[^>]*>/g,'')+' '+answer(activeModel()));
  redraw('next');
  if (run.level===2 && outcome==='solved') {
    const fading=app.querySelectorAll('.leavingClue');
    setTimeout(()=>fading.forEach(clue=>clue.remove()),matchMedia('(prefers-reduced-motion: reduce)').matches?0:360);
  }
}
function checkBoard() {
  if (run.result || !run.rows.every(row=>row.slots.every(Boolean))) return;
  const signature = run.rows.map(row=>row.slots.map(id=>row.tiles.find(tile=>tile.id===id).text).join('|')).join('/');
  if (run.failedSignature===signature) {
    announce('Change at least one tile before checking again.');
    return;
  }
  run.attempts++;
  for (const [rowIndex,row] of run.rows.entries()) {
    const wrong = row.slots.findIndex((id,index)=>row.tiles.find(tile=>tile.id===id).text!==row.expected[index]);
    if (wrong<0) continue;
    if (run.attempts===2) {
      finish('revealed');
    } else {
      run.failedSignature = signature;
      run.mark = {row:rowIndex,slot:wrong,id:row.slots[wrong]};
      run.selected = null;
      cue(false);
      announce('Try again. Check '+row.name+' socket '+(wrong+1)+'.');
      redraw('socket:'+rowIndex+':'+wrong);
    }
    return;
  }
  finish('solved');
}
function nextCase() {
  if (!run.result) return;
  if (run.practice) {
    run.practice = false;
  } else {
    run.completed.push({...activeModel(),outcome:run.result,attempts:run.attempts});
    if (run.index===7) {
      history[run.level] = run.completed;
      save('history',history);
      return openReview(run.level,false);
    }
    run.index++;
  }
  setBoard();
  redraw('questionAudio');
  
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else announce('Use Project Mode on this device.');
  } catch { announce('Full screen is unavailable. Project Mode is available.'); }
}
function setSetting(key,value) {
  settings[key] = value;
  save('settings',settings);
  if (key==='audio'&&!value) window.speechSynthesis?.cancel();
  if (run && ['timed','short','long'].includes(key)) {
    run.remaining = timing();
    run.tick = performance.now();
  }
  redraw();
  if (menu) panel.querySelector('[data-setting="'+key+'"]')?.focus();
}
function act(action,event) {
  const [type,value,id] = action.split(':');
  if (type==='home'||type==='levels') return navigate(type);
  if (type==='start') return start(Number(value));
  if (type==='full') return fullscreen();
  if (type==='closeTeacher') {
    menu = false;
    teacherPanel();
    document.querySelector('#teacher').focus();
    return;
  }
  if (type==='reviewOnly') return openReview(0,true);
  if (type==='reviewLevel') return openReview(Number(value),true);
  if (['reviewCase','previous','nextReview'].includes(type)) {
    review.index = type==='reviewCase'?Number(value):review.index+(type==='previous'?-1:1);
    review.show = !review.only;
    return redraw('reviewCase:'+review.index);
  }
  if (type==='showAnswer') { review.show = true; return redraw('answerAudio'); }
  if (type==='questionAudio'||type==='answerAudio') {
    const model = screen==='review'?currentReview():activeModel();
    return say(type==='questionAudio'?question(model):answer(model));
  }
  if (screen!=='game') return;
  if (type==='pause') {
    menu = false;
    run.paused = !run.paused;
    run.tick = performance.now();
    if (run.paused) window.speechSynthesis?.cancel();
    return redraw(run.paused?'pause':'questionAudio');
  }
  if (run.paused) return;
  if (type==='next') return nextCase();
  if (run.result) return;
  if (type==='pass') { menu = false; return finish('passed'); }
  if (type==='object'||type==='inspect') {
    const found = type==='inspect'||value===activeModel().item;
    run.inspected ||= found;
    if (found && run.level!==2) say(question(activeModel()));
    run.highlight = found;
    announce(run.highlight?'Target item highlighted.':'Look for the '+activeModel().item+'.');
    return redraw(action);
  }
  if (type==='tile') return chooseTile(Number(value),id,event?.detail===0);
  if (type==='socket') return activateSocket(Number(value),Number(id),event?.detail===0);
  if (type==='returnTile') return returnTile(run.selected);
  if (type==='undo' || type==='reset') {
    if (type==='reset') recordPlacement();
    const restore = type==='undo'?run.snapshots.pop():run.rows.map(row=>row.slots.map(()=>null));
    if (restore) run.rows.forEach((row,index)=>{row.slots=restore[index];});
    run.selected = null;
    removeStaleMark();
    announce(type==='reset'?'Tiles reset.':'Last move undone.');
    return redraw();
  }
  if (type==='check') return checkBoard();
}
function showPreview(event) {
  const tile = event.target.closest('[data-preview]');
  if (screen!=='levels'||!tile) return;
  const value = Number(tile.dataset.preview);
  if (selectedPreview===value) return;
  selectedPreview = value;
  document.querySelector('#levelPreview').innerHTML = previewContent();
}
function clearDrag() { drag?.ghost?.remove(); drag = null; }
app.addEventListener('pointerdown',event=>{
  const button = event.target.closest('button[data-tile]');
  if (!button||button.disabled||event.button!==0||drag||run.result) return;
  drag = {pointer:event.pointerId,row:Number(button.dataset.row),id:button.dataset.tile,x:event.clientX,y:event.clientY};
  button.setPointerCapture(event.pointerId);
});
app.addEventListener('pointermove',event=>{
  if (!drag||drag.pointer!==event.pointerId) return;
  if (!drag.ghost && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>8) {
    drag.ghost = document.createElement('span');
    drag.ghost.className = 'dragGhost';
    drag.ghost.textContent = run.rows[drag.row].tiles.find(tile=>tile.id===drag.id).text;
    document.body.append(drag.ghost);
  }
  if (drag.ghost) {
    drag.ghost.style.left = event.clientX+'px';
    drag.ghost.style.top = event.clientY+'px';
  }
});
app.addEventListener('pointerup',event=>{
  if (!drag||drag.pointer!==event.pointerId) return;
  const source = drag;
  if (source.ghost) {
    const hit = document.elementFromPoint(event.clientX,event.clientY);
    const socket = hit?.closest('[data-slot]');
    const bank = hit?.closest('[data-bank]');
    suppressClick = true;
    setTimeout(()=>{suppressClick=false;},0);
    if (socket) placeTile(source,Number(socket.dataset.row),Number(socket.dataset.slot));
    else if (bank&&Number(bank.dataset.bank)===source.row) returnTile(source);
    else announce('Drop the tile on a socket or its own tray.');
  }
  clearDrag();
});
app.addEventListener('pointercancel',clearDrag);
app.addEventListener('pointerover',showPreview);
app.addEventListener('focusin',showPreview);
document.addEventListener('click',event=>{
  if (suppressClick) { suppressClick = false; return; }
  const button = event.target.closest('button[data-action]');
  if (button && !button.disabled) return act(button.dataset.action,event);
  const bank = event.target.closest('[data-bank]');
  if (screen==='game'&&bank&&run.selected?.row===Number(bank.dataset.bank)) returnTile(run.selected);
});
document.addEventListener('change',event=>{
  const key = event.target.dataset.setting;
  if (key) setSetting(key,event.target.type==='checkbox'?event.target.checked:Number(event.target.value));
});
document.addEventListener('keydown',event=>{
  if (event.key==='Escape'&&menu) act('closeTeacher');
  else if (event.key==='Escape'&&drag) clearDrag();
  else if (event.key==='Escape'&&screen==='game'&&run.selected) {
    run.selected = null;
    redraw();
  }
});
document.querySelector('#home').addEventListener('click',()=>navigate('home'));
document.querySelector('#project').addEventListener('click',()=>setSetting('project',!settings.project));
document.querySelector('#full').addEventListener('click',fullscreen);
document.querySelector('#teacher').addEventListener('click',()=>{
  menu = !menu;
  teacherPanel();
  if (menu) panel.querySelector('button').focus();
});
document.addEventListener('visibilitychange',()=>{if(run)run.tick=performance.now();});
setInterval(()=>{
  if (!run||screen!=='game') return;
  const now = performance.now();
  if (settings.timed&&run.inspected&&!run.paused&&!run.practice&&!run.result&&!menu&&!document.hidden) {
    run.remaining = Math.max(0,run.remaining-(now-run.tick));
    const clock = app.querySelector('#clock');
    if (clock) clock.textContent = ' · '+Math.ceil(run.remaining/1000)+'s';
    if (run.remaining===0) finish('expired');
  }
  run.tick = now;
},100);

const preloads = Object.values(art).map(src=>{const asset=new Image();asset.src=src;return asset;});
window.speechSynthesis?.getVoices();
redraw();
