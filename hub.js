'use strict';

const missions = [
  {id:'classroom-freeze-frame',folder:'freeze-frame',stem:'freeze',title:'Classroom Freeze Frame',
    skill:'Observe & speak',description:'Freeze the classroom, find the clue, and say where it is.',
    alt:'X-ray preview of a pencil inside a cardboard carton.'},
  {id:'stationery-circuit',folder:'stationery-circuit',stem:'circuit',title:'Stationery Circuit',
    skill:'Build sentences',description:'Connect the phrase tiles to power the question and answer.',
    alt:'A pencil under a chair, beside the sentence-building circuit.'},
  {id:'fix-the-false-report',folder:'false-report',stem:'report',title:'Fix the False Report',
    skill:'Listen & correct',description:'Compare a spoken report with the picture and repair any errors.',
    alt:'Gameplay preview showing a book under a chair, the report “It’s on the chair,” and Correct and Fix It buttons.'},
  {id:'classroom-scan',folder:'classroom-scan',stem:'scan',title:'Classroom Scan',
    skill:'Find & describe',description:'Scan the classroom and say where the stationery is.',
    alt:'Scanner lens over stationery hidden in the classroom.'},
  {id:'choose-the-evidence',folder:'choose-the-evidence',stem:'evidence',title:'Choose the Evidence',
    skill:'Compare & describe',description:'Match a photo to the correct stationery position.',
    alt:'X-ray evidence photo with three answer pictures showing in, on and under the same carton.'},
  {id:'flashlight-search',folder:'flashlight-search',stem:'flashlight',title:'Flashlight Search',
    skill:'Ask, search & report',description:'Sweep the classroom, find the clue, and tell your partner where it is.',
    alt:'Flashlight beam illuminating a stationery clue in the twilight classroom.'},
  {id:'two-team-evidence-dash',folder:'two-team-evidence-dash',stem:'dash',title:'Two-Team Evidence Dash',
    skill:'Listen, match & report',description:'Two teams solve the same clue and say where the stationery is.',
    alt:'Two matching team lanes display shuffled evidence photos under one shared clue.'}
];
const tools = [
  {id:'vocabulary-bank',folder:'vocabulary-bank',stem:'vocab',title:'Vocabulary Bank',
    description:'Review stationery, places and positions with picture flashcards and practice.',
    alt:'Group flashcards showing in, on and under, with X-ray on the inside card.'},
  {id:'sentence-bank',folder:'sentence-bank',stem:'sentences',title:'Sentence Bank',
    description:'Practice illustrated questions and answers with individual and group flashcards.',
    alt:'A book under a chair, beside the illustrated question and answer.'},
  {id:'teacher-upload',folder:'teacher-upload',stem:'upload',title:'Teacher Upload',
    description:'Create, preview and publish your own teaching cards.',
    alt:'Teacher Upload editor previewing a card with a book under a chair.'}
];
const toolLinks = document.querySelector('#toolLinks');
toolLinks.innerHTML=tools.map(tool=>'<button type="button" data-tool="'+tool.id+'" aria-pressed="false">'+tool.title+'</button>').join('');
function onToolSelect(event){
  const button=event.target.closest('[data-tool]');
  const tool=tools.find(entry=>entry.id===button?.dataset.tool);
  if(tool)selectTool(tool);
}
for(const event of ['pointermove','focusin','click'])toolLinks.addEventListener(event,onToolSelect);
let mountedTool=null;
const asset = path => 'assets/' + path;
const embedded = null;
const map = document.querySelector('#map');
const player = document.querySelector('#player');
const cards = document.querySelector('#cards');
const preview = document.querySelector('#preview');
let selection = 0;
let selectedTool=null;
let viewer;
let mode = 'play';
let settings = {audio:true,sfx:true,project:false};

try { settings = {...settings,...JSON.parse(localStorage.getItem('stationery-hub-settings')||'{}')}; }
catch { /* Preferences are optional when files open without storage. */ }

function save() {
  try { localStorage.setItem('stationery-hub-settings',JSON.stringify(settings)); }
  catch { /* The live game still shares preferences for this session. */ }
}
function renderPreferences() {
  document.body.classList.toggle('hubProject',settings.project);
  document.querySelectorAll('[data-pref]').forEach(button=>{
    const key=button.dataset.pref;
    button.setAttribute('aria-pressed',settings[key]);
    if (key==='audio'||key==='sfx') button.textContent=(key==='audio'?'Voice':'Effects')+' '+(settings[key]?'On':'Off');
  });
}
cards.innerHTML=missions.map((game,index)=>
  '<button type="button" class="card" data-game="'+index+'" aria-pressed="false">'+
  '<img alt="" src="'+asset(game.stem+'-logo.webp')+'"><span><strong>'+game.title+
  '</strong><small>'+game.skill+'</small></span></button>').join('');
function select(index) {
  const game=missions[index];
  if (!game) return;
  selection=index;
  selectedTool=null;
  renderPreview(game);
}
function selectTool(tool){
  selectedTool=tool;
  renderPreview(tool);
}
function renderPreview(game){
  cards.querySelectorAll('[data-game]').forEach((card,cardIndex)=>card.setAttribute('aria-pressed',!selectedTool&&cardIndex===selection));
  toolLinks.querySelectorAll('[data-tool]').forEach(button=>button.setAttribute('aria-pressed',button.dataset.tool===selectedTool?.id));
  document.querySelector('#review').hidden=Boolean(selectedTool);
  const play=document.querySelector('#play');
  play.firstChild.textContent=selectedTool?'Open Tool ':'Play Game ';
  const src=asset(game.stem+'-preview.webp');
  if (!preview.firstChild || preview.firstChild.getAttribute('src')!==src) {
    const img=new Image();
    img.src=src;
    img.alt=game.alt;
    preview.replaceChildren(img);
  }
  document.querySelector('#missionTitle').textContent=game.title;
  document.querySelector('#missionDescription').textContent=game.description;
}
function launch(nextMode) {
  location.hash=selectedTool?.id || missions[selection].id+(nextMode==='review'?'/review':'');
}
function showRoute() {
  const [route,sub]=location.hash.slice(1).split('/');
  const index=missions.findIndex(entry=>entry.id===route);
  const tool=tools.find(entry=>entry.id===route);
  if (index<0&&!tool) {
    viewer?.contentWindow?.postMessage({source:'stationery-hub',type:'stop'},'*');
    player.replaceChildren();
    const returning=Boolean(viewer);
    const lastTool=mountedTool;
    mountedTool=null;
    viewer=null;
    player.hidden=true;
    map.hidden=false;
    if(lastTool)selectTool(lastTool);
    else select(selection);
    if(lastTool)toolLinks.querySelector('[data-tool="'+lastTool.id+'"]')?.focus({preventScroll:true});
    else if (returning) cards.querySelector('[data-game="'+selection+'"]')?.focus({preventScroll:true});
    return;
  }
  if(tool)selectTool(tool);
  else select(index);
  mountedTool=tool||null;
  mode=sub==='review'?'review':'play';
  map.hidden=true;
  player.hidden=false;
  const game=tool||missions[index];
  viewer=document.createElement('iframe');
  viewer.title=game.title;
  viewer.allowFullscreen=true;
  viewer.setAttribute('allow','fullscreen; autoplay');
  if (embedded) viewer.srcdoc=embedded[game.id];
  else viewer.src='./'+game.folder+'/index.html';
  player.replaceChildren(viewer);
  window.scrollTo(0,0);
}
function onSelect(event) {
  const card=event.target.closest('[data-game]');
  if (card) select(Number(card.dataset.game));
}
cards.addEventListener('pointermove',onSelect);
cards.addEventListener('focusin',onSelect);
cards.addEventListener('click',onSelect);
document.querySelector('#play').addEventListener('click',()=>launch('play'));
document.querySelector('#review').addEventListener('click',()=>launch('review'));
document.querySelector('#fullscreen').addEventListener('click',async()=>{
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
    else {settings.project=!settings.project;save();renderPreferences();}
  } catch { settings.project=true;save();renderPreferences(); }
});
document.querySelector('#fullscreen').hidden=false;
document.addEventListener('fullscreenchange',()=>{document.querySelector('#fullscreen').textContent=document.fullscreenElement?'Exit Full Screen':'Full Screen';});
document.querySelectorAll('[data-pref]').forEach(button=>button.addEventListener('click',()=>{
  const key=button.dataset.pref;
  settings[key]=!settings[key];
  save();
  renderPreferences();
}));
window.addEventListener('hashchange',showRoute);
window.addEventListener('message',event=>{
  if (!viewer||event.source!==viewer.contentWindow||event.data?.source!=='stationery-mission') return;
  const detail=event.data;
  if (detail.type==='ready') {
    viewer.contentWindow.postMessage({source:'stationery-hub',type:'init',settings,mode},'*');
  } else if (mountedTool && ['deck-request','deck-save','deck-publish','deck-delete'].includes(detail.type)) {
    const recipient=event.source;
    const teacher=mountedTool.id==='teacher-upload';
    if(detail.type!=='deck-request'&&!teacher)return;
    const reply=(type,data)=>{
      if(viewer?.contentWindow===recipient)recipient.postMessage({source:'stationery-hub',type,...data},'*');
    };
    const result=detail.type==='deck-request'?deckStore.snapshot(teacher):deckStore.change(detail);
    result.then(data=>reply('deck-data',{data,request:detail.request})).catch(error=>
      reply('deck-error',{request:detail.request,message:error.message}));
  } else if (detail.type==='back') {
    location.hash='map';
  } else if (detail.type==='setting'&&['audio','sfx','project'].includes(detail.key)&&typeof detail.value==='boolean') {
    settings[detail.key]=detail.value;
    save();
    renderPreferences();
  }
});
[...missions,...tools].forEach(game=>{const img=new Image();img.src=asset(game.stem+'-preview.webp');});
renderPreferences();
showRoute();
