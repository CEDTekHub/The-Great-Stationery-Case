'use strict';

const app = document.querySelector('#app');
const teacherPanel = document.querySelector('#teacherPanel');
const items = ['pen','pencil','eraser','book','ruler','marker'];
const locations = ['desk','box','chair','bag','pencil case','bin'];
const relations = ['in','on','under'];
const titles = ['Catch the Switch','Find the Real Clue','Secret Switch'];
const coverIcons = ['freeze','camera','replay'];
const descriptions = ['Watch one clue move around the carton.','Find the right item among six clues.','Hide a clue for your partner to rebuild.'];
const photos = ['logo','room','closed','raised',...items,...locations,'freeze','camera','replay','correct','incorrect','speaker'];
const art = Object.fromEntries(photos.map(name => [name, 'assets/' + name.replace(' ','_') + '.webp']));
const media = matchMedia('(prefers-reduced-motion: reduce)');
const defaults = { audio:true, effects:true, chinese:false, timer:0, project:false, balanced:false, speaking:false };
const authored = [
  [['in','pencil case'],['under','desk']],
  [['on','chair'],['in','box']],
  [['in','bin'],['on','desk']],
  [['in','bag'],['under','chair']],
  [['under','desk'],['on','box']],
  [['on','desk'],['in','pencil case']]
];
const permutations = [
  ['in','on','under'],['in','under','on'],['on','in','under'],
  ['on','under','in'],['under','in','on'],['under','on','in']
];
const allowed = {in:['box','bag','pencil case','bin'],on:['desk','chair','box'],under:['desk','chair','box']};
const translation = {in:'裡面',on:'上面',under:'下面'};
const aspect = {desk:457/426,box:555/420,chair:374/465,bag:433/477,'pencil case':481/350,bin:383/458,closed:720/523,raised:707/580};
const props = {
  desk: {on:[51,19],under:[52,78]},
  chair: {on:[49,52],under:[53,81]},
  box: {in:[49,54]},
  closed: {on:[47,15]},
  raised: {under:[53,88]},
  bag: {in:[59,49]},
  'pencil case': {in:[45,66]},
  bin: {in:[49,30]}
};
const rims = {
  box:'polygon(1% 61%, 15% 68%, 29% 53%, 39% 60%, 96% 46%, 100% 100%, 0 100%)',
  bag:'polygon(0 65%, 30% 66%, 62% 64%, 84% 58%, 100% 54%, 100% 100%, 0 100%)',
  'pencil case':'polygon(0 68%, 28% 76%, 63% 77%, 88% 69%, 100% 55%, 100% 100%, 0 100%)',
  bin:'polygon(0 30%, 19% 38%, 43% 46%, 65% 43%, 87% 34%, 100% 22%, 100% 100%, 0 100%)'
};

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('cff-' + key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem('cff-' + key, JSON.stringify(value)); }
  catch { /* Local storage can be disabled. */ }
}

let settings = {...defaults,...read('settings',{})};
let reviewHistory = read('reviews',{});
let screen = 'home';
let preview = 0;
let run;
let review;
let teacherOpen = false;
let animation;
let voiceContext;
const recentOrders = read('order',{});
let levelTwoSet = read('variant',0);
let drag;
let dragCompleted = false;

function shuffle(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function question(item) { return 'Where’s the ' + item + '?'; }
function sentence(frame) { return 'It’s ' + frame.rel + ' the ' + frame.loc + '.'; }
function makeFrame(item, rel, loc) { return {item,rel,loc}; }
function picture(name, className = '', alt = '') {
  return '<img draggable="false" src="' + art[name] + '" class="' + className + '" alt="' + alt + '">';
}
function button(label, action, {className='',disabled=false,extra=''} = {}) {
  return '<button type="button" data-action="' + action + '" class="' + className + '"' + (disabled ? ' disabled' : '') + ' ' + extra + '>' + label + '</button>';
}
function choice(label, action, selected, wrong = false) {
  return button(label + (wrong ? ' ' + picture('incorrect','icon','Incorrect') : ''), action, {
    className:(selected ? 'selected ' : '') + (wrong ? 'wrong' : ''), extra:'aria-pressed="' + selected + '"'
  });
}
function announce(value) { document.querySelector('#announce').textContent = value; }
function speak(value) {
  if (!settings.audio || !window.speechSynthesis) return;
  const line = new SpeechSynthesisUtterance(value);
  line.lang = 'en-US';
  line.rate = .87;
  const voice = speechSynthesis.getVoices().filter(candidate => candidate.lang.toLowerCase() === 'en-us')
    .sort((a,b) => Number(/natural|premium|enhanced|google/i.test(b.name)) - Number(/natural|premium|enhanced|google/i.test(a.name)))[0];
  if (voice) line.voice = voice;
  speechSynthesis.cancel();
  speechSynthesis.speak(line);
}
function sound(success) {
  if (!settings.audio || !settings.effects) return;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  try {
    voiceContext ??= new AudioEngine();
    voiceContext.resume().catch(() => {});
    const tone = voiceContext.createOscillator();
    const volume = voiceContext.createGain();
    const time = voiceContext.currentTime;
    tone.type = 'sine';
    tone.frequency.setValueAtTime(success ? 620 : 330,time);
    tone.frequency.exponentialRampToValueAtTime(success ? 880 : 475,time+.13);
    volume.gain.setValueAtTime(.035,time);
    volume.gain.exponentialRampToValueAtTime(.001,time+.17);
    tone.connect(volume).connect(voiceContext.destination);
    tone.start(time);
    tone.stop(time+.18);
  } catch { /* Play remains available on devices with no audio engine. */ }
}
function valid(item, rel, loc) {
  if (!allowed[rel]?.includes(loc)) return false;
  if (rel === 'in' && item === 'book') return ['bag','box'].includes(loc);
  if (rel === 'in' && item === 'ruler') return loc !== 'pencil case';
  return true;
}
function casesFor(level, fallback = false) {
  let order = fallback ? [...items] : shuffle(items);
  if (!fallback && order.join() === recentOrders[level]) order.push(order.shift());
  if (!fallback) {
    recentOrders[level] = order.join();
    save('order',recentOrders);
  }
  const sequence = fallback ? permutations : shuffle(permutations);
  const variant = !fallback && level === 1 ? levelTwoSet++ % 3 : 0;
  if (!fallback && level===1) save('variant',levelTwoSet);
  return order.map((item,index) => {
    const itemIndex = items.indexOf(item);
    let cues = level === 0 ? sequence[index].map(rel => [rel,'box']) : authored[itemIndex];
    if (level === 1 && variant === 1) cues = [...cues].reverse();
    if (level === 1 && variant === 2) cues = [
      [['on','desk'],['in','pencil case']], [['in','box'],['under','chair']],
      [['in','bin'],['on','chair']], [['under','desk'],['in','bag']],
      [['on','box'],['under','desk']], [['in','pencil case'],['on','desk']]
    ][itemIndex];
    if (level === 2) cues = [authored[itemIndex][0]];
    return {item,frames:cues.map(([rel,loc]) => makeFrame(item,rel,loc))};
  });
}
function currentCase() { return run.cases[run.caseIndex]; }
function currentFrame() { return currentCase().frames[run.frameIndex]; }
function stageFor(frame, level, {empty=false, interactive=false, evidence=false, label='', picker=null, switching=false, scanner=true} = {}) {
  const locationList = level === 0 ? ['box'] : locations;
  const present = new Map();
  if (frame && !empty) present.set(frame.loc,frame);
  if (level === 1 && !empty && frame) {
    const others = items.filter(item => item !== frame.item);
    const candidateLocations = locations.filter(loc => loc !== frame.loc);
    // Fit items that can use every opening after assigning the least flexible ones.
    for (const item of [...others].sort((a,b) => Number(b === 'book') - Number(a === 'book') || Number(b === 'ruler') - Number(a === 'ruler'))) {
      const index = candidateLocations.findIndex(loc => relations.some(rel => valid(item,rel,loc)));
      if (index === -1) continue;
      const [loc] = candidateLocations.splice(index,1);
      const rel = (['desk','chair'].includes(loc) ? ['on','under'] : relations).find(relation => valid(item,relation,loc));
      present.set(loc,makeFrame(item,rel,loc));
    }
  }
  return '<div class="scene' + (switching ? ' switching' : '') + '" ' + (picker ? 'data-drop-stage' : '') + '>' +
    (label ? '<span class="captionChip">' + label + '</span>' : '') +
    (frame&&!empty&&!switching&&scanner?evidenceView.tool:'') +
    locationList.map((loc,index) => {
      const clue = present.get(loc);
      const pose = clue?.rel || picker?.rel;
      const variant = loc === 'box' && pose === 'on' ? 'closed' : loc === 'box' && pose === 'under' ? 'raised' : loc;
      const firstRow = index < 3;
      const left = level === 0 ? 50 : [19,50,81][index%3];
      const floor = level === 0 ? 10 : firstRow ? 51 : 6;
      const width = level === 0 ? 55 : 28;
      const heightWidth = level === 0 ? 79 : 38;
      const marked = (evidence || (interactive && run?.targetFound)) && loc === frame?.loc;
      return '<div class="prop' + (marked&&interactive?' selectedPair':'') + '" data-loc="' + loc + '" style="left:' + left + '%;bottom:' + floor +
        '%;--w:' + width + '%;--hw:' + heightWidth + 'cqh;--ratio:' + aspect[variant] + '">' +
        picture(variant,'object' + (marked ? ' evidence' : ''),'') +
        (clue ? stageItem(clue,variant,interactive,evidence && clue.item === frame.item) : '') +
        (picker ? placementZones(loc,variant,picker) : '') + '</div>';
    }).join('') + '</div>';
}
function stageItem(frame, variant, interactive, evidence) {
  const [left,top,width,height,rotate] = evidenceView.geometry(variant,frame.rel,frame.item,props[variant][frame.rel]);
  const style = 'left:' + left + '%;top:' + top + '%;width:' + width + '%;height:' + height +
    '%;z-index:2;rotate:' + rotate + 'deg';
  const selected = interactive && run?.targetFound && frame.item === currentCase().item;
  const wrong = interactive && run?.wrongTargets.includes(frame.item);
  const decoration = ' cluePiece'+(frame.rel==='in'?' concealed':'')+(frame.rel!=='on'?' heldPiece':'')+(selected ? ' selected' : '') + (wrong ? ' wrong' : '') + (evidence ? ' good' : '');
  const content = interactive ? button(picture(frame.item) + (wrong ? picture('incorrect','cross','') : ''),'target:' + frame.item,{
    className:'item' + decoration,extra:'data-inspect style="' + style + '" aria-label="' + frame.item + '" aria-pressed="' + Boolean(selected) + '"'
  }) : '<img class="item' + decoration + '" style="' + style + '" src="' + art[frame.item] + '" alt="">';
  const rim=evidenceView.foreground(variant,frame.rel,art[variant],'object rim',rims);
  const shadow='<i class="shadow" style="left:'+(left-width*.22)+'%;top:'+
    Math.min(97,top+height*.26)+'%;width:'+width*.48+'%;height:4%"></i>';
  return shadow + content + rim;
}
function placementZones(loc,variant,picker) {
  const candidates = relations.filter(rel=>valid(picker.item,rel,loc) &&
    (!picker.limit || (picker.limit.loc===loc && picker.limit.rel===rel)));
  return candidates.map(rel=>{
    const anchor=props[variant][rel]?.[1] ?? (rel==='under'?88:rel==='on'?15:58);
    return button('', 'place:'+loc+':'+rel, {
      className:'zone'+(picker.rel===rel?' preferredZone':''),
      extra:'data-drop-relation="'+rel+'" style="left:50%;top:'+anchor+'%" aria-label="'+rel+' the '+loc+'"'
    });
  }).join('');
}
function levelCards(detail) {
  return '<div class="levelStrip">' + titles.map((title,index) => button(
    picture(coverIcons[index]) + '<div><small>LEVEL ' + (index+1) + '</small><strong>' +
    title + '</strong>' + (detail ? '<p>' + descriptions[index] + '</p>' : '') + '</div>',
    'start:' + index,{className:'levelCard glass',extra:'data-preview="' + index + '"'})).join('') + '</div>';
}
function homePage() {
  return '<section class="homeLayout"><div class="hero">' +
    '<div class="heroProps">' + picture('desk') + picture('raised') + '</div>' +
    picture('logo','heroLogo','Classroom Freeze Frame') +
    '<div class="heroActions"><p>Find the stationery. Say where it is.</p><div class="actionRow">' +
    button('Play','levels',{className:'gold'}) + button('Review Only','reviewOnly') +
    '</div></div></div>' + levelCards(true) + '</section>';
}
function levelPage() {
  return '<section class="levelPage"><div class="gameBar">' + button('← Home','home') +
    '<h1>Choose a level</h1></div>' + levelCards(true) +
    '<div class="levelPreview glass" id="levelPreview">' + levelPreview() + '</div></section>';
}
function levelPreview() {
  const frame = casesFor(preview,true)[0].frames[0];
  return stageFor(frame,preview,{empty:preview===2,label:titles[preview]});
}
function start(level) {
  clearTimeout(animation);
  run = {level,cases:casesFor(level),caseIndex:0,frameIndex:0,completed:[],results:[],epoch:0};
  screen = 'play';
  resetCase();
  draw();

}
function resetCase() {
  run.secret = null;
  run.itemPicked = null;
  run.guess = null;
  run.draft = null;
  run.speaking = {question:false,answer:false};
  resetFrame();
}
function resetFrame() {
  run.phase = run.level === 2 ? 'secret' : 'ready';
  run.wrongTargets = [];
  run.wrongRels = [];
  run.wrongPairs = [];
  run.errors = {target:0,relation:0};
  run.targetFound = false;
  run.relation = null;
  run.location = null;
  run.notice = '';
  run.error = false;
  run.lastResult = null;
  run.remaining = Number(settings.timer)*1000;
  run.tick = performance.now();
  run.paused = false;
}
function playBar() {
  const progress = run.cases.map((_,i) => '<i class="dot ' + (i < run.caseIndex ? 'past' : i === run.caseIndex ? 'now' : '') + '"></i>').join('');
  return '<div class="gameBar">' + button('← <span class="backLabel">Levels</span>','levels',{extra:'aria-label="Back to level selection"'}) +
    '<h2>' + titles[run.level] + '</h2><div class="dots" aria-hidden="true">' + progress + '</div>' +
    '<span class="progressText">Case ' + (run.caseIndex+1) + '/6' +
    (run.level < 2 ? ' · Frame ' + (run.frameIndex+1) + '/' + currentCase().frames.length : '') + '</span>' +
    (settings.timer && ['target','relation','rebuild'].includes(run.phase) ? '<span id="clock" class="phaseTag">' +
     Math.ceil(run.remaining/1000) + 's</span>' : '') + '</div>';
}
function questionBar(item, allowAudio = true) {
  return '<div class="question glass">' + picture(item,'target',item) +
    '<h1>' + question(item) + '</h1>' + (allowAudio ? button(picture('speaker','icon'),'sayQuestion',{
      extra:'aria-label="Replay question audio" title="Replay question audio"'}) : '') + '</div>';
}
function cover(title, message, icon, action, label, additionalClass = '') {
  return '<section class="cover glass ' + additionalClass + '">' + picture(icon) + '<h2>' + title +
    '</h2><p>' + message + '</p>' + button(label,action,{className:'gold'}) + '</section>';
}
function controls(message, content) {
  return '<section class="controls glass"><p class="instruction' + (run.error ? ' error' : '') +
    '">' + (run.notice || message) + '</p>' + content + '</section>';
}
function relationButtons(isPlacement = false) {
  return '<div class="actionRow">' + relations.map(rel => {
    const selected = run.relation === rel;
    const wrong = !isPlacement && run.wrongRels.includes(rel);
    return button((run.level === 0 ? '<span class="relationPicture ' + rel + '" aria-hidden="true"></span> ' : '') +
      rel[0].toUpperCase() + rel.slice(1) + (settings.chinese ? ' <small lang="zh-Hant">' + translation[rel] +
      '</small>' : '') + (wrong ? ' ' + picture('incorrect','icon','Incorrect') : ''),'rel:' + rel,{
      className:'relation ' + (selected ? 'selected ' : '') + (wrong ? 'wrong' : ''),
      extra:'aria-pressed="' + (selected && run.level > 0) + '"'
    });
  }).join('') + '</div>';
}
function playPage() {
  const entry = currentCase();
  const frame = currentFrame();
  if (run.paused) return '<section class="gameLayout">' +
    cover('Classroom paused','Resume when the class is ready.','freeze','pause','Resume','paused') + '</section>';
  let body;
  if (run.phase === 'caseReview') {
    body = caseReview(entry);
  } else if (run.level === 2) {
    body = partnerPage(entry);
  } else {
    const ready = run.phase === 'ready';
    const first = run.frameIndex === 0;
    const shown = ready && !first ? entry.frames[run.frameIndex-1] : frame;
    const interactive = ['target','relation'].includes(run.phase);
    const evidence = ['speak','result'].includes(run.phase);
    const options = run.phase === 'relation'
      ? controls(run.level === 0 ? 'Is it in, on, or under the box?' : 'Choose a preposition and a location.',relationButtons() +
        (run.level === 1 ? '<div class="actionRow locations">' + locations.map(loc => choice(
          picture(loc) + ' ' + loc,'loc:' + loc,run.location === loc)).join('') +
          button('Check pair','checkPair',{className:'violet',disabled:!run.relation || !run.location}) + '</div>' : ''))
      : run.phase === 'target' ? controls('Double-tap the ' + entry.item + ' to open the question and choices.',
        '<div class="actionRow">'+button('Inspect clue','target:'+entry.item,{className:'ice'})+'</div>')
      : ready ? controls(first ? 'Ask the question. Then freeze the classroom.' : 'Ask again. Where will it be this time?',
        '<div class="actionRow">' + button(picture('freeze','icon') + ' FREEZE!','freeze',{className:'ice'}) + '</div>')
      : run.phase === 'switch' ? controls('The classroom is switching…','')
      : run.phase === 'speak' ? controls('Say the full answer aloud. Then ask the teacher to reveal it.',
        '<div class="actionRow">' + button('Reveal','reveal',{className:'violet'}) + '</div>')
      : resultControls(frame);
    body = stageFor(shown,run.level,{empty:ready && first,interactive,evidence,switching:run.phase === 'switch'}) + options;
  }
  return '<section class="gameLayout level-' + run.level + '">' + playBar() + (run.level<2&&['ready','switch','target'].includes(run.phase)
    ? '<div class="question glass">'+picture(entry.item,'target',entry.item)+'<h1>Find the '+entry.item+'</h1></div>'
    : questionBar(run.phase==='secret' ? run.itemPicked || run.draft?.item || entry.item : entry.item,run.phase !== 'handoff')) + body + '</section>';
}
function partnerPage(entry) {
  const item = entry.item;
  const setter = run.caseIndex % 2 === 0 ? 'B' : 'A';
  const asker = setter === 'B' ? 'A' : 'B';
  if (run.phase === 'handoff') {
    return cover('Pass to Player ' + asker,'The secret is covered. Player ' + asker + ', take the device when you are ready.',
      'freeze','uncover','I’m ready') + '<div></div>';
  }
  if (run.phase === 'result') {
    return '<div class="pair">' + stageFor(run.secret,2,{evidence:true,label:'Secret scene'}) +
      stageFor(run.guess,2,{empty:!run.guess,evidence:run.lastResult === 'match',label:'Recreated scene'}) +
      '</div>' + resultControls(run.secret);
  }
  const setup = run.phase === 'secret';
  const balanced = setup && settings.balanced ? currentFrame() : null;
  const placement = run.draft;
  const relation = balanced?.rel || run.relation;
  const title = setup ? 'Player ' + setter + ' · Secret setup' : 'Player ' + asker + ' · Recreate the scene';
  const chosen=balanced?.item || run.itemPicked || placement?.item || item;
  const tray=(balanced?[balanced.item]:items).map(name=>
    '<button type="button" data-action="pickItem:'+name+'" class="dragItem" data-drag-item="'+name+
    '" aria-pressed="'+(name===chosen)+'" aria-label="Pick up the '+name+'">'+picture(name,'icon')+' '+name+'</button>').join('');
  const hint = balanced ? 'Place the ' + item + ' ' + balanced.rel + ' the ' + balanced.loc + '.' :
    setup ? 'Player ' + asker + ', look away. Your partner can choose any item to hide.' :
    'Listen, then drag the matching item to the same spot.';
  return stageFor(placement,2,{empty:!placement,label:title,picker:{item:chosen,rel:relation,limit:balanced}}) +
    controls(hint,(balanced ? '' : relationButtons(true)) + '<div class="actionRow secretTray">' + tray +
      button(setup ? 'Lock & Cover' : 'Compare','commitPlacement',{className:'gold',disabled:!placement}) + '</div>');
}
function resultControls(frame) {
  const correct = ['solved','match'].includes(run.lastResult);
  const feedback = correct ? 'Evidence confirmed' : run.lastResult === 'passed' ? 'Passed · model answer' : 'Model answer';
  return '<section class="controls glass"><p class="instruction">' + picture(correct ? 'correct' : 'incorrect','icon') +
    ' ' + feedback + '</p><p class="model">' + sentence(frame) + '</p><div class="actionRow">' +
    button(picture('speaker','icon') + ' Replay Audio','sayAnswer',{className:'small'}) +
    button(run.level < 2 && run.frameIndex < currentCase().frames.length-1 ? 'Next Frame' : 'Case Evidence',
      'nextFrame',{className:'gold'}) + '</div></section>';
}
function caseReview(entry) {
  const snapshots = run.results.map((frame,index) => button(stageFor(frame,run.level,{evidence:true,label:'Frame '+(index+1),scanner:false}) +
    '<b>' + sentence(frame) + '</b>','caseAudio:' + index,{className:'snapshot glass',extra:'aria-label="Replay frame ' +
      (index+1) + ' question and answer"'})).join('');
  const stamp = run.results.every(result => ['solved','match'].includes(result.outcome));
  return '<div class="snapshots">' + snapshots + '</div><section class="controls glass"><div class="actionRow">' +
    (stamp ? picture('camera','stamp','') + '<span>Camera stamp earned</span>' : '<span>Case evidence</span>') +
    (run.level === 2 && settings.speaking ? '<label><input type="checkbox" data-mark="question" ' +
      (run.speaking.question ? 'checked' : '') + '> Question spoken</label><label><input type="checkbox" data-mark="answer" ' +
      (run.speaking.answer ? 'checked' : '') + '> Full answer spoken</label>' : '') +
    button(run.caseIndex === 5 ? 'Level Review' : 'Next Case','nextCase',{className:'gold'}) + '</div></section>';
}
function openReview(level, only) {
  review = {level,only,index:0,frame:0,visible:!only};
  review.cases = only ? reviewHistory[level] || casesFor(level,true) : run.completed;
  screen = 'review';
  draw();
}
function reviewed() { return review.cases[review.index].frames[review.frame]; }
function reviewPage() {
  const frame = reviewed();
  const active = review.cases[review.index];
  const cards = review.cases.map(({item},index) => choice(picture(item) + ' ' + item,
    'reviewCase:' + index,review.index === index)).join('');
  return '<section class="review"><div class="gameBar">' + button('← Home','home') +
    '<h1>' + (review.only ? 'Review Only' : 'Level Review') + '</h1><span class="progressText">' +
    (review.only ? 'Choose a level' : titles[review.level]) + '</span></div><div>' +
    (review.only ? '<div class="actionRow">' + titles.map((title,id) => choice(title,'reviewLevel:' + id,
      review.level === id)).join('') + '</div>' : '') + '<div class="reviewCards">' + cards +
    '</div></div><div class="reviewStage parallelReview">' + stageFor(frame,review.level,{evidence:review.visible}) +
    '<div class="glass reviewLanguage"><h2>Question</h2><p>'+question(frame.item)+'</p>'+
    (review.visible?'<h2>Answer</h2><p class="model">'+sentence(frame)+'</p>':'')+'</div>'+
    '</div><section class="controls glass">' +
    '<div class="actionRow">' + (active.frames.length > 1 ? active.frames.map((_,index) =>
      choice('Frame ' + (index+1),'reviewFrame:' + index,review.frame === index)).join('') : '') +
    button(picture('speaker','icon') + ' Question','sayQuestion',{className:'small'}) +
    (review.visible ? button(picture('speaker','icon') + ' Answer','sayAnswer',{className:'small'}) :
      button('Show Sentence','showSentence',{className:'violet'})) +
    (!review.only ? button('Replay Level','start:' + review.level,{className:'gold'}) : '') +
    '</div></section></section>';
}
function renderTeacher() {
  document.querySelector('#teacher').setAttribute('aria-expanded',teacherOpen);
  teacherPanel.hidden = !teacherOpen;
  if (!teacherOpen) return;
  const playing = screen === 'play';
  const checkbox = (key,label) => '<label>' + label + '<input type="checkbox" data-setting="' + key +
    '" ' + (settings[key] ? 'checked' : '') + '></label>';
  teacherPanel.innerHTML = '<h2>Teacher controls</h2>' +
    '<div class="actionRow">' + button('Level Select','levels') + button('Close','closeTeacher') + '</div>' +
    (playing ? '<div class="actionRow">' + button(run.paused ? 'Resume' : 'Pause','pause') +
      button('Restart Level','start:' + run.level) + button('Pass','pass',{disabled:run.paused ||
        ['switch','result','caseReview','handoff'].includes(run.phase)}) + '</div>' : '') +
    '<label>Practice timer <select data-setting="timer">' + [0,15,30,45,60].map(seconds =>
      '<option value="' + seconds + '"' + (+settings.timer === seconds ? ' selected' : '') + '>' +
      (seconds ? seconds + ' seconds' : 'Untimed') + '</option>').join('') + '</select></label>' +
    checkbox('audio','English audio') + checkbox('effects','Sound effects') +
    checkbox('chinese','Traditional Chinese hints') + checkbox('project','Project Mode') +
    checkbox('balanced','Balanced Secret Switch') + checkbox('speaking','Speaking marks') +
    '<div class="actionRow">' + button('Full Screen','full') + '</div>' +
    '<p>One student asks. Their partner answers in a full sentence.</p>';
}
function draw(focusAction) {
  const focused = document.activeElement;
  const previousAction = app.contains(focused) ? focused?.dataset.action : null;
  document.body.classList.toggle('project',Boolean(settings.project));
  document.querySelector('#project').setAttribute('aria-pressed',settings.project);
  const audioButton = document.querySelector('#audio');
  audioButton.innerHTML = picture('speaker','icon') + (settings.audio ? '' : ' ×');
  audioButton.setAttribute('aria-pressed',settings.audio);
  document.querySelector('#full').hidden = !document.documentElement.requestFullscreen;
  app.innerHTML = screen === 'home' ? homePage() : screen === 'levels' ? levelPage() :
    screen === 'review' ? reviewPage() : playPage();
  renderTeacher();
  const action = focusAction || previousAction;
  if (action) {
    const nextFocus = [...app.querySelectorAll('[data-action]')].find(el => el.dataset.action === action && !el.disabled);
    (nextFocus || app).focus({preventScroll:true});
  }
}
function changedNotice(message,error=false) {
  run.notice = message;
  run.error = error;
  announce(message);
}
function finish(outcome) {
  clearTimeout(animation);
  const frame = run.level === 2 ? run.secret || run.draft || currentFrame() : currentFrame();
  if (run.level === 2) run.secret = frame;
  run.results.push({...frame,outcome});
  run.lastResult = outcome;
  run.phase = 'result';
  run.notice = '';
  run.error = false;
  sound(outcome === 'solved' || outcome === 'match');
  speak(sentence(frame));
  announce(sentence(frame));
  draw('nextFrame');
}
function wrongStep(step,message) {
  run.errors[step]++;
  if (run.errors[step] === 2) {
    finish('revealed');
  } else {
    changedNotice(message,true);
    draw();
  }
}
function relationAccepted() {
  run.phase = 'speak';
  changedNotice('');
  sound(true);
  draw('reveal');
}
function freeze() {
  if (run.phase !== 'ready') return;
  const activeRun = run;
  const stage = app.querySelector('.scene');
  run.phase = 'switch';
  for (const entry of app.querySelectorAll('button')) entry.disabled = true;
  app.querySelector('.instruction').textContent = 'The classroom is switching…';
  if (!media.matches) stage.classList.add('switching');
  const swap = () => {
    if (screen !== 'play' || run !== activeRun || run.phase !== 'switch') return;
    const temp = document.createElement('template');
    temp.innerHTML = stageFor(currentFrame(),run.level);
    stage.replaceChildren(...temp.content.firstElementChild.childNodes);
    animation = setTimeout(() => {
      if (screen !== 'play' || run !== activeRun || run.phase !== 'switch') return;
      run.phase = 'target';
      run.tick = performance.now();
      draw('target:' + (run.level === 0 ? currentCase().item : items.find(item => item !== currentCase().item)));
    },media.matches ? 0 : 245);
  };
  sound(false);
  animation = setTimeout(swap,media.matches ? 0 : 235);
}
function nextCase() {
  run.completed.push({item:currentCase().item,frames:run.results,speaking:run.speaking});
  if (run.caseIndex === 5) {
    reviewHistory[run.level] = run.completed;
    save('reviews',reviewHistory);
    openReview(run.level,false);
    return;
  }
  run.caseIndex++;
  run.frameIndex = 0;
  run.results = [];
  resetCase();
  draw(run.level === 2 ? 'rel:in' : 'freeze');

}
function place(loc, relation, dragged) {
  const rel = relation || run.relation;
  const item = dragged || run.itemPicked || run.draft?.item || currentCase().item;
  if (!valid(item,rel,loc) || (run.phase === 'secret' && settings.balanced && currentFrame().loc !== loc)) {
    changedNotice('Choose an available zone for the ' + item + '.',true);
    draw();
    return;
  }
  run.draft = makeFrame(item,rel,loc);
  run.itemPicked = null;
  changedNotice('');
  draw('commitPlacement');
}
function commitPlacement() {
  if (!run.draft) return;
  if (run.phase === 'secret') {
    run.secret = run.draft;
    currentCase().item = run.secret.item;
    run.draft = run.relation = null;
    run.itemPicked = null;
    run.phase = 'handoff';
    draw('uncover');
  } else {
    run.guess = run.draft;
    if (run.guess.item === run.secret.item && run.guess.rel === run.secret.rel && run.guess.loc === run.secret.loc) {
      finish('match');
    } else {
      wrongStep('relation','Try again. Ask your partner to repeat the full answer.');
    }
  }
}
function replayExchange(frame) { speak(question(frame.item) + ' … ' + sentence(frame)); }
function go(screenName) {
  clearTimeout(animation);
  window.speechSynthesis?.cancel();
  teacherOpen = false;
  screen = screenName;
  draw();
  app.focus({preventScroll:true});
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
  } catch { announce('Full screen is unavailable here. Project Mode is available.'); }
}
function setSetting(key,value) {
  settings[key] = value;
  save('settings',settings);
  if (key === 'audio' && !value) window.speechSynthesis?.cancel();
  if (key === 'timer' && run) {
    run.remaining = Number(value)*1000;
    run.tick = performance.now();
  }
  if (key === 'balanced' && run?.phase === 'secret') {
    run.draft = run.relation = null;
  }
  draw();
  if (teacherOpen) teacherPanel.querySelector('[data-setting="' + key + '"]')?.focus();
}
function handle(action) {
  const [type,value,relation] = action.split(':');
  if (['home','levels'].includes(type)) return go(type);
  if (type === 'start') { teacherOpen = false; return start(Number(value)); }
  if (type === 'closeTeacher') {
    teacherOpen = false;
    renderTeacher();
    document.querySelector('#teacher').focus();
    return;
  }
  if (type === 'full') return fullscreen();
  if (type === 'reviewOnly') return openReview(0,true);
  if (type === 'reviewLevel') return openReview(Number(value),true);
  if (type === 'reviewCase' || type === 'reviewFrame') {
    if (type === 'reviewCase') {
      review.index = Number(value);
      review.frame = 0;
    } else review.frame = Number(value);
    review.visible = !review.only;
    return draw(action);
  }
  if (type === 'showSentence') { review.visible = true; return draw('sayAnswer'); }
  if (type === 'sayQuestion') return speak(question(screen === 'review' ? reviewed().item : currentCase().item));
  if (type === 'sayAnswer') return speak(sentence(screen === 'review' ? reviewed() :
    run.level === 2 ? run.secret : currentFrame()));
  if (screen !== 'play' || !run || run.phase === 'switch') return;
  if (type === 'pause') {
    run.paused = !run.paused;
    run.tick = performance.now();
    teacherOpen = false;
    if (run.paused) window.speechSynthesis?.cancel();
    return draw(run.paused ? 'pause' : 'freeze');
  }
  if (run.paused) return;
  if (type === 'pass' && !['result','caseReview','handoff'].includes(run.phase)) {
    teacherOpen = false;
    return finish('passed');
  }
  if (type === 'freeze') return freeze();
  if (type === 'target' && run.phase === 'target') {
    if (value !== currentCase().item) {
      if (run.wrongTargets.includes(value)) return;
      run.wrongTargets.push(value);
      return wrongStep('target','Try again. Find the ' + currentCase().item + '.');
    }
    run.targetFound = true;
    speak(question(currentCase().item));
    run.phase = 'relation';
    changedNotice('');
    return draw('rel:in');
  }
  if (type === 'rel' && ['secret','rebuild','relation'].includes(run.phase)) {
    run.relation = value;
    changedNotice('');
    if (run.phase === 'relation' && run.level === 0) {
      if (value === currentFrame().rel) return relationAccepted();
      if (run.wrongRels.includes(value)) return;
      run.wrongRels.push(value);
      return wrongStep('relation','Try again. Look at the carton.');
    }
    return draw(action);
  }
  if (type === 'loc' && run.phase === 'relation') { run.location = value; return draw(action); }
  if (type === 'checkPair' && run.phase === 'relation' && run.relation && run.location) {
    if (run.relation === currentFrame().rel && run.location === currentFrame().loc) return relationAccepted();
    const pair = [run.relation,run.location].join('/');
    if (run.wrongPairs.includes(pair)) {
      changedNotice('Try a different pair.',true);
      return draw();
    }
    run.wrongPairs.push(pair);
    run.relation = run.location = null;
    return wrongStep('relation','✕ Try again. Choose a different pair.');
  }
  if (type === 'pickItem' && ['secret','rebuild'].includes(run.phase)) {
    run.itemPicked = value;
    changedNotice('');
    return draw();
  }
  if (type === 'place' && ['secret','rebuild'].includes(run.phase)) return place(value,relation);
  if (type === 'commitPlacement' && ['secret','rebuild'].includes(run.phase)) return commitPlacement();
  if (type === 'uncover' && run.phase === 'handoff') {
    run.phase = 'rebuild';
    run.remaining = Number(settings.timer)*1000;
    run.tick = performance.now();
    changedNotice('');
    speak(question(currentCase().item));
    return draw('rel:in');
  }
  if (type === 'reveal' && run.phase === 'speak') return finish('solved');
  if (type === 'nextFrame' && run.phase === 'result') {
    if (run.level < 2 && run.frameIndex+1 < currentCase().frames.length) {
      run.frameIndex++;
      resetFrame();
      return draw('freeze');
    }
    run.phase = 'caseReview';
    changedNotice('');
    return draw('caseAudio:0');
  }
  if (type === 'nextCase' && run.phase === 'caseReview') return nextCase();
  if (type === 'caseAudio' && run.phase === 'caseReview') replayExchange(run.results[Number(value)]);
}
function choosePreview(event) {
  const button = event.target.closest('[data-preview]');
  if (screen !== 'levels' || !button) return;
  preview = Number(button.dataset.preview);
  document.querySelector('#levelPreview').innerHTML = levelPreview();
}
app.addEventListener('pointerover',choosePreview);
app.addEventListener('focusin',choosePreview);
document.addEventListener('click',event => {
  const target = event.target.closest('button[data-action]');
  if (dragCompleted) { dragCompleted = false; return; }
  if (target && !target.disabled) return handle(target.dataset.action);
  const prop=event.target.closest('[data-loc]');
  if (prop&&run?.itemPicked&&['secret','rebuild'].includes(run.phase)) {
    place(prop.dataset.loc,dropRelation(prop,event.clientY,event.target));
  }
});
document.addEventListener('change',event => {
  const setting = event.target.dataset.setting;
  const mark = event.target.dataset.mark;
  if (setting) setSetting(setting,event.target.type === 'checkbox' ? event.target.checked : Number(event.target.value));
  if (mark && run?.phase === 'caseReview') run.speaking[mark] = event.target.checked;
});
document.querySelector('#home').addEventListener('click',() => go('home'));
document.querySelector('#audio').addEventListener('click',() => setSetting('audio',!settings.audio));
document.querySelector('#project').addEventListener('click',() => setSetting('project',!settings.project));
document.querySelector('#full').addEventListener('click',fullscreen);
document.querySelector('#teacher').addEventListener('click',() => {
  teacherOpen = !teacherOpen;
  renderTeacher();
  if (teacherOpen) teacherPanel.querySelector('button')?.focus();
});
document.addEventListener('keydown',event => {
  if (event.key === 'Escape' && teacherOpen) handle('closeTeacher');
  if (event.key === 'Escape' && drag) clearDrag();
});
function clearDrag() {
  drag?.ghost?.remove();
  app.classList.remove('draggingClue');
  drag = null;
}
app.addEventListener('pointerdown',event => {
  const token = event.target.closest('[data-drag-item]');
  if (!token || event.button !== 0 || drag) return;
  drag = {item:token.dataset.dragItem,id:event.pointerId,x:event.clientX,y:event.clientY};
  token.setPointerCapture(event.pointerId);
});
app.addEventListener('pointermove',event => {
  if (!drag || drag.id !== event.pointerId) return;
  if (!drag.ghost && Math.hypot(event.clientX-drag.x,event.clientY-drag.y) > 8) {
    drag.ghost = document.createElement('img');
    drag.ghost.src = art[drag.item];
    drag.ghost.className = 'dragGhost';
    drag.ghost.alt = '';
    document.body.append(drag.ghost);
    app.classList.add('draggingClue');
  }
  if (drag.ghost) {
    drag.ghost.style.left = event.clientX + 'px';
    drag.ghost.style.top = event.clientY + 'px';
  }
});
function dropRelation(prop,y,hit) {
  if (run.phase==='secret'&&settings.balanced) return currentFrame().rel;
  const zone=hit?.closest('[data-drop-relation]');
  if (zone) return zone.dataset.dropRelation;
  const box=prop.getBoundingClientRect();
  const fraction=(y-box.top)/box.height;
  const loc=prop.dataset.loc;
  if (['desk','chair','box'].includes(loc)) {
    if (fraction>.73) return 'under';
    if (loc==='box'&&fraction>.29) return 'in';
    return 'on';
  }
  return 'in';
}
app.addEventListener('pointerup',event => {
  if (!drag || drag.id !== event.pointerId) return;
  if (drag.ghost) {
    const hit = document.elementFromPoint(event.clientX,event.clientY);
    const prop = hit?.closest('[data-loc]') || [...app.querySelectorAll('[data-loc]')].find(node=>{
      const rect=node.getBoundingClientRect();
      return event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top-10&&event.clientY<=rect.bottom+26;
    });
    const loc=prop?.dataset.loc;
    const rel=prop?dropRelation(prop,event.clientY,hit):null;
    dragCompleted = true;
    setTimeout(() => { dragCompleted = false; },0);
    if (loc) place(loc,rel,drag.item);
    else {
      changedNotice('Drop the item on an available location.',true);
      draw();
    }
  }
  clearDrag();
});
app.addEventListener('pointercancel',clearDrag);
document.addEventListener('visibilitychange',() => {
  if (run) run.tick = performance.now();
});
setInterval(() => {
  if (!run || screen !== 'play') return;
  const now = performance.now();
  if (settings.timer && !run.paused && !teacherOpen && !document.hidden &&
      ['target','relation','rebuild'].includes(run.phase)) {
    run.remaining = Math.max(0,run.remaining-(now-run.tick));
    const clock = document.querySelector('#clock');
    if (clock) clock.textContent = Math.ceil(run.remaining/1000) + 's';
    if (run.remaining === 0) finish('passed');
  }
  run.tick = now;
},100);

draw();
Object.values(art).forEach(src => { const asset = new Image(); asset.src = src; });
window.speechSynthesis?.getVoices();
