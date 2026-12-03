const tool = "vocabulary-bank";
const starter = {"stationery": ["pen", "pencil", "eraser", "book", "ruler", "marker"], "locations": ["desk", "box", "chair", "bag", "pencil case", "bin"], "positions": ["in", "on", "under"], "sentences": [{"item": "pen", "relation": "in", "location": "pencil case", "question": "Where’s the pen?", "answer": "It’s in the pencil case."}, {"item": "pencil", "relation": "in", "location": "box", "question": "Where’s the pencil?", "answer": "It’s in the box."}, {"item": "eraser", "relation": "in", "location": "bin", "question": "Where’s the eraser?", "answer": "It’s in the bin."}, {"item": "book", "relation": "in", "location": "bag", "question": "Where’s the book?", "answer": "It’s in the bag."}, {"item": "ruler", "relation": "in", "location": "box", "question": "Where’s the ruler?", "answer": "It’s in the box."}, {"item": "marker", "relation": "in", "location": "pencil case", "question": "Where’s the marker?", "answer": "It’s in the pencil case."}, {"item": "pen", "relation": "on", "location": "desk", "question": "Where’s the pen?", "answer": "It’s on the desk."}, {"item": "pencil", "relation": "on", "location": "chair", "question": "Where’s the pencil?", "answer": "It’s on the chair."}, {"item": "eraser", "relation": "on", "location": "box", "question": "Where’s the eraser?", "answer": "It’s on the box."}, {"item": "book", "relation": "on", "location": "desk", "question": "Where’s the book?", "answer": "It’s on the desk."}, {"item": "ruler", "relation": "on", "location": "box", "question": "Where’s the ruler?", "answer": "It’s on the box."}, {"item": "marker", "relation": "on", "location": "chair", "question": "Where’s the marker?", "answer": "It’s on the chair."}, {"item": "pen", "relation": "under", "location": "chair", "question": "Where’s the pen?", "answer": "It’s under the chair."}, {"item": "pencil", "relation": "under", "location": "desk", "question": "Where’s the pencil?", "answer": "It’s under the desk."}, {"item": "eraser", "relation": "under", "location": "box", "question": "Where’s the eraser?", "answer": "It’s under the box."}, {"item": "book", "relation": "under", "location": "chair", "question": "Where’s the book?", "answer": "It’s under the chair."}, {"item": "ruler", "relation": "under", "location": "desk", "question": "Where’s the ruler?", "answer": "It’s under the desk."}, {"item": "marker", "relation": "under", "location": "box", "question": "Where’s the marker?", "answer": "It’s under the box."}]};
'use strict';
const app=document.querySelector('#app'),panel=document.querySelector('#settings');
const teacher=tool==='teacher-upload';
const type=tool==='sentence-bank'?'sentence':'vocabulary';
const title=teacher?'Teacher Upload':type==='sentence'?'Sentence Bank':'Vocabulary Bank';
const relations=starter.positions,items=starter.stationery,places=starter.locations;
const photos=['logo','room','closed','raised',...items,...places,'individual','group','speaker','upload','approval','shuffle'];
const art = Object.fromEntries(photos.map(name => [name, 'assets/' + name.replace(' ','_') + '.webp']));
const shapes={desk:457/426,box:555/420,chair:374/465,bag:433/477,'pencil case':481/350,bin:383/458,closed:720/523,raised:707/580};
const support={desk:[54,23],chair:[50,55],closed:[47,17]};
const rims={
 box:'polygon(0% 65%,15% 70%,28% 54%,39% 62%,98% 46%,100% 100%,0 100%)',
 bag:'polygon(0 65%,30% 66%,62% 64%,84% 58%,100% 54%,100% 100%,0 100%)',
 'pencil case':'polygon(0 68%,28% 76%,63% 77%,88% 69%,100% 55%,100% 100%,0 100%)',
 bin:'polygon(0 30%,19% 38%,43% 46%,65% 43%,87% 34%,100% 22%,100% 100%,0 100%)'
};
let settings={audio:true,sfx:true,project:false};
let saved=[],persistent=null,menu=false,notice='',waiting=null;
let activeDeck=type==='sentence'?'sentences':'stationery';
let mode='individual',index=0,revealed=new Set(),wordFirst=false,coverQuestion=false,showChinese=false;
let filterRelation='',filterLocation='',practiceKind=type==='sentence'?'listen':'word',practice,order=null;
let editorType='vocabulary',draft=null,cardIndex=0,dirty=false,pending=false,previewOnly=false;
let clip,audioVersion=0,playing=false;
const escapeText=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const clone=value=>JSON.parse(JSON.stringify(value));
const id=()=>globalThis.crypto?.randomUUID?.()||'card-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const announce=message=>{document.querySelector('#live').textContent=message;};
const pic=(name,css='',alt='')=>'<img class="'+css+'" alt="'+escapeText(alt)+'" draggable="false" src="'+art[name]+'">';
const btn=(text,action,css='',attrs='')=>'<button type="button" class="'+css+'" data-action="'+action+'" '+attrs+'>'+text+'</button>';
const selectOptions=(values,value,placeholder='')=>(placeholder?'<option value="">'+placeholder+'</option>':'')+
 values.map(entry=>{
  const [key,label]=Array.isArray(entry)?entry:[entry,entry];
  return '<option value="'+escapeText(key)+'"'+(key===value?' selected':'')+'>'+escapeText(label)+'</option>';
 }).join('');
const shuffle=values=>{
 const copy=[...values];
 for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
 return copy;
};
const safeMedia=(value,kind)=>typeof value==='string'&&new RegExp('^data:'+kind+'/[a-z0-9.-]+;base64,[a-z0-9+/]+=*$','i').test(value);
function question(card,custom=false){return custom?card.question||'':'Where’s the '+(card.item||'item')+'?';}
function answer(card,custom=false){return custom?card.answer||'':'It’s '+(card.relation||'___')+' the '+(card.location||'___')+'.';}
function scene(card){
 if(safeMedia(card.image,'image'))return '<div class="scene"><img class="media" alt="Teaching picture" src="'+card.image+'"></div>';
 if(card.asset&&art[card.asset])return '<div class="scene">'+pic(card.asset,'media',card.word)+'</div>';
 if(!items.includes(card.item)||!places.includes(card.location)||!relations.includes(card.relation))return '<div class="cover">Add a teaching picture</div>';
 const key=card.location==='box'?(card.relation==='on'?'closed':card.relation==='under'?'raised':'box'):card.location;
 const valid=card.relation==='in'?['box','bag','pencil case','bin'].includes(key):['desk','chair','closed','raised'].includes(key);
 if(!valid)return '<div class="cover">Upload a picture for this position</div>';
 const [x,anchor,w,h,rotation]=evidenceView.geometry(key,card.relation,card.item,support[key]||[50,50]);
 const y=anchor-(card.relation==='in'?({box:8,bag:3,'pencil case':6,bin:3}[key]||0):0);
 return '<div class="scene" role="img" aria-label="Illustrated stationery scene"><div class="subject" style="--aspect:'+shapes[key]+'">'+
  pic(key,'prop')+'<img class="piece'+(card.relation==='in'?' concealed':'')+'" alt="" src="'+art[card.item]+'" style="left:'+x+'%;top:'+y+'%;width:'+w+
  '%;height:'+h+'%;rotate:'+rotation+'deg">'+evidenceView.foreground(key,card.relation,art[key],'prop rim',rims)+
  '</div></div>';
}
function builtIn(){
 if(type==='sentence')return [{id:'sentences',title:'Illustrated exchanges',cards:starter.sentences}];
 return [
  {id:'stationery',title:'Stationery',cards:items.map(word=>({word,asset:word}))},
  {id:'locations',title:'Locations',cards:places.map(word=>({word,asset:word}))},
  {id:'positions',title:'Positions',cards:relations.map(relation=>({word:relation,item:'eraser',relation,location:'box'}))}
 ];
}
function decks(){return [...builtIn(),...saved.filter(deck=>deck.type===type)];}
function deck(){return decks().find(candidate=>candidate.id===activeDeck)||builtIn()[0];}
function cards(){
 const selected=deck();
 const list=selected.cards.filter(card=>type!=='sentence'||(!filterRelation||card.relation===filterRelation)&&(!filterLocation||card.location===filterLocation));
 if(!order)return list;
 return [...order.filter(card=>list.includes(card)),...list.filter(card=>!order.includes(card))];
}
function stopAudio(){
 audioVersion++;playing=false;
 if(clip){clip.pause();clip=null;}
 window.speechSynthesis?.cancel();
}
function playOne(text,url,onDone){
 if(!settings.audio){onDone?.();return;}
 const token=audioVersion;
 const done=()=>{if(token===audioVersion)onDone?.();};
 if(safeMedia(url,'audio')){
  clip=new Audio(url);clip.onended=done;clip.onerror=done;
  clip.play().catch(done);return;
 }
 const voice=window.speechSynthesis?.getVoices().filter(candidate=>candidate.lang.toLowerCase().startsWith('en'))
  .sort((a,b)=>Number(b.lang.toLowerCase()==='en-us')-Number(a.lang.toLowerCase()==='en-us'))[0];
 if(!voice){announce(text);done();return;}
 const line=new SpeechSynthesisUtterance(text);line.voice=voice;line.lang=voice.lang;line.rate=.87;
 line.onend=done;line.onerror=done;speechSynthesis.speak(line);
}
function audioCard(card,part,custom=deck().custom){
 if(part==='word')return [card.word,card.audio];
 return part==='q'?[question(card,custom),card.questionAudio]:[answer(card,custom),card.answerAudio];
}
function speakCard(card,part,custom){stopAudio();if(card)playOne(...audioCard(card,part,custom));}
function pageSize(){return mode==='group'?(type==='sentence'?3:6):1;}
function showText(card,visible,group=false){
 if(type==='vocabulary')return visible||wordFirst?'<p class="answer">'+escapeText(card.word)+'</p>'+
  (showChinese&&card.meaning?'<p lang="zh-Hant">'+escapeText(card.meaning)+'</p>':''):'<p>Word covered</p>';
 const q=coverQuestion&&!visible?'<p>Question covered</p>':'<p>'+escapeText(question(card,deck().custom))+'</p>';
 return q+(visible?'<p class="answer">'+escapeText(answer(card,deck().custom))+'</p>':'<p>Answer covered</p>');
}
function canShowPicture(visible){return type!=='vocabulary'||!wordFirst||visible;}
function individual(card){
 const visible=revealed.has(index);
 return '<div class="bankBody single '+(type==='vocabulary'?'vocabSingle':'')+'">'+
  btn(canShowPicture(visible)?scene(card):'<div class="cover">Picture covered</div>','flip:'+index,'pictureBtn glass',
   'aria-label="'+(visible?'Cover flashcard':'Reveal flashcard')+'"')+
  '<section class="panelText glass">'+showText(card,visible)+'<div class="row">'+
  btn(visible?'Hide':type==='sentence'?'Show Answer':'Reveal','flip:'+index,'gold')+
  (type==='sentence'?btn('Play Question','audio:'+index+':q')+(visible?btn('Play Answer','audio:'+index+':a'):''):
   btn('Play Word','audio:'+index+':word'))+btn('Enlarge','enlarge:'+index)+'</div></section></div>';
}
function group(list){
 return '<div class="bankBody cardGrid">'+list.slice(index,index+pageSize()).map((card,offset)=>{
  const slot=index+offset,visible=revealed.has(slot);
  return '<section class="flashCard glass">'+btn(canShowPicture(visible)?scene(card):'<div class="cover">Picture covered</div>',
   'flip:'+slot,'pictureBtn','aria-label="Flip card '+(slot+1)+'"')+showText(card,visible,true)+
   '<div class="row">'+btn(visible?'Hide':'Reveal','flip:'+slot)+btn('Enlarge','enlarge:'+slot)+'</div></section>';
 }).join('')+'</div>';
}
function practiceOptionsFor(card,list){
 if(type==='vocabulary')return shuffle([card,...shuffle(list.filter(alt=>alt.word!==card.word))
  .filter((alt,i,all)=>all.findIndex(candidate=>candidate.word===alt.word)===i).slice(0,2)]);
 if(deck().id==='sentences')return shuffle([card,...shuffle(starter.sentences.filter(alt=>alt.item===card.item&&
  (alt.relation!==card.relation||alt.location!==card.location))).slice(0,2)]);
 return shuffle([card,...shuffle(list.filter(alt=>alt.item===card.item&&alt.image!==card.image&&
  (alt.relation!==card.relation||alt.location!==card.location))).filter((alt,i,all)=>
   all.findIndex(candidate=>answer(candidate,deck().custom)===answer(alt,deck().custom))===i).slice(0,2)]);
}
function resetPractice(){
 const list=cards();
 practice={cases:shuffle(list).slice(0,6).map(card=>({card,options:practiceOptionsFor(card,list)})),
  index:0,misses:0,score:0,wrong:new Set(),selected:{},done:false,review:false,retry:[],look:''};
}
function practiceView(){
 const state=practice;
 const entry=state.cases[state.index];
 if(state.review){
  const missed=state.retry;
  const reviewCards=missed.length?missed:state.cases.map(current=>current.card);
  const card=reviewCards[state.index%reviewCards.length];
  return '<div class="bankBody single">'+scene(card)+'<section class="panelText glass"><h2>'+
   (missed.length?'Missed-item review':'Practice complete')+'</h2><p>'+state.score+' / '+state.cases.length+'</p>'+
   showText(card,true)+'<div class="row">'+btn('Play','practiceAudio')+btn('Practice Again','again','gold')+'</div></section></div>';
 }
 const {card,options}=entry;
 if(state.done)return '<div class="bankBody single">'+scene(card)+'<section class="panelText glass"><h2>'+
  (state.misses===2?'Answer revealed':'Correct')+'</h2>'+showText(card,true)+'<div class="row">'+
  btn('Play','practiceAudio')+btn(state.index===state.cases.length-1?'Practice Review':'Next','practiceNext','gold')+'</div></section></div>';
 if(options.length<3){
  return '<div class="bankBody single">'+scene(card)+'<section class="panelText glass"><h2>Teacher-led practice</h2><p>'+
   (type==='sentence'?escapeText(question(card,deck().custom)):'Say the word for this picture.')+'</p>'+
   btn('Reveal','practiceReveal','gold')+'</section></div>';
 }
 if(type==='sentence'&&practiceKind==='look'){
  const locations=shuffleOnceLocations(entry);
  return '<div class="bankBody single">'+scene(card)+'<section class="panelText glass"><p>'+escapeText(question(card,deck().custom))+
   '</p><div class="row">'+relations.map(value=>btn(value,'pair:relation:'+value,'','aria-pressed="'+(state.selected.relation===value)+'"')).join('')+
   '</div><div class="row">'+locations.map(value=>btn(value,'pair:location:'+value,'','aria-pressed="'+(state.selected.location===value)+'"')).join('')+'</div>'+
   '<p class="feedback">'+(state.misses?'Try again. ': '')+'Say the complete answer before checking.</p>'+
   btn('Check & Reveal','checkPair','gold',!state.selected.location||!state.selected.relation?'disabled':'')+'</section></div>';
 }
 const listening=type==='sentence'||practiceKind==='word';
 const clue=type==='sentence'?answer(card,deck().custom):card.word;
 return '<div class="bankBody practice"><div class="practicePrompt glass">'+(listening?
  (type==='vocabulary'||state.look||!availableVoice()&&!card.answerAudio?escapeText(clue):'Listen, then choose a picture.')+
  ' '+btn('Play Clue','practiceAudio')+(type==='sentence'&&!state.look?btn('Show Clue','showClue'):''):
  'Choose the matching word.')+'</div><div class="practiceChoices">'+(listening?options.map((alt,i)=>btn(scene(alt),'guess:'+i,
  state.wrong.has(i)?'wrong':'','aria-label="Picture '+(i+1)+'" '+(state.wrong.has(i)?'disabled':''))).join(''):
  scene(card)+'<div class="row">'+options.map((alt,i)=>btn(escapeText(alt.word),'guess:'+i,state.wrong.has(i)?'wrong':'',
   state.wrong.has(i)?'disabled':'')).join('')+'</div>')+'</div><p class="feedback">'+(state.misses?'× Try again':'')+'</p></div>';
}
function shuffleOnceLocations(entry){
 entry.locations??=shuffle([entry.card.location,...shuffle(places.filter(location=>location!==entry.card.location)).slice(0,2)]);
 return entry.locations;
}
function availableVoice(){return settings.audio&&Boolean(window.speechSynthesis?.getVoices().some(v=>v.lang.toLowerCase().startsWith('en')));}
function currentPractice(){
 if(practice.review){
  const list=practice.retry.length?practice.retry:practice.cases.map(entry=>entry.card);
  return list[practice.index%list.length];
 }
 return practice.cases[practice.index]?.card;
}
function resolvePractice(correct){
 if(correct)practice.score++;
 else if(!practice.retry.includes(currentPractice()))practice.retry.push(currentPractice());
 practice.done=true;draw('practiceNext');
}
function verifyPractice(correct){
 if(correct)return resolvePractice(true);
 practice.misses++;
 if(practice.misses===2)return resolvePractice(false);
 draw();announce('Try again.');
}
function paging(list){
 const length=practice&&mode==='practice'?(practice.review?(practice.retry.length||practice.cases.length):practice.cases.length):list.length;
 const at=mode==='practice'?practice?.index||0:index;
 const size=pageSize();
 const last=(mode==='practice'?at+1:at+size)>=length;
 const label=length?(mode==='group'?(at+1)+'–'+Math.min(at+size,length):(at+1))+' / '+length:'0 cards';
 return '<div class="paging glass">'+btn('← Previous','previous','',at<=0||mode==='practice'&&!practice?.review?'disabled':'')+
  '<span>'+label+'</span>'+btn('Next →','next','',last||mode==='practice'&&!practice?.review?'disabled':'')+'</div>';
}
function bank(){
 const list=cards();
 if(mode==='practice'&&!practice)resetPractice();
 return '<section class="screen">'+heading()+
  '<div class="switches glass"><div class="row"><label>Deck <select data-bank-setting="deck">'+
  selectOptions(decks().map(value=>[value.id,value.title]),activeDeck)+'</select></label>'+
  ['individual','group','practice'].map((key,i)=>btn((i<2?pic(key,'controlIcon')+' ':'')+['Individual Flash','Group Flash','Practice'][i],
   'mode:'+key,'','aria-pressed="'+(key===mode)+'"')).join('')+'</div><div class="row">'+
  (type==='sentence'?'<select aria-label="Filter by preposition" data-bank-setting="relation">'+selectOptions(relations,filterRelation,'All positions')+
   '</select><select aria-label="Filter by location" data-bank-setting="location">'+selectOptions(places,filterLocation,'All locations')+'</select>':'')+
  '<button type="button" class="bankXray" data-bank-xray>◉ X-ray</button>'+
  btn(pic('shuffle','controlIcon')+' Shuffle','shuffle')+'</div>'+
  (mode==='group'?'<div class="row">'+btn('Reveal All','revealAll')+btn('Hide All','hideAll')+btn(playing?'Stop':'Play Group',playing?'stop':'playGroup')+'</div>':'')+
  (mode==='practice'?'<div class="row"><select aria-label="Practice mode" data-bank-setting="practice">'+
   selectOptions(type==='sentence'?[['listen','Listen & Match'],['look','Look & Answer']]:[['word','Listen / read and match'],['image','Picture to word']],practiceKind)+
   '</select></div>':'')+'</div>'+
  (!list.length?'<div class="cover">No cards match these filters.</div>':mode==='individual'?individual(list[index]||list[0]):
   mode==='group'?group(list):practiceView())+paging(list)+'</section>';
}
function heading(){return '<div class="bankHeader">'+'<h1>'+title+'</h1></div>';}
function input(label,key,value,attrs=''){
 return '<label>'+label+'<input type="text" maxlength="300" data-card-field="'+key+'" value="'+escapeText(value)+'" '+attrs+'></label>';
}
function selectField(label,key,values,value){
 return '<label>'+label+'<select data-card-field="'+key+'">'+selectOptions(values,value)+'</select></label>';
}
function fileControl(label,key,image=false){
 return '<label>'+label+'<input type="file" data-file="'+key+'" accept="'+(image?'image/jpeg,image/png,image/webp':'audio/*')+'"></label>';
}
function previewContents(){
 const current=draft?.cards[cardIndex];
 const currentPreview=current?scene(current):'<div class="cover">Select or add a card</div>';
 return '<h2>Live Preview</h2>'+currentPreview+
  (current?editorType==='vocabulary'?'<p>'+escapeText(current.word)+'</p>'+btn('Play Word','teacherAudio:word'):
   '<p>'+escapeText(question(current,draft.custom))+'</p><p>'+escapeText(answer(current,draft.custom))+
   '</p><div class="row">'+btn('Play Question','teacherAudio:q')+btn('Play Answer','teacherAudio:a')+'</div>':'')+
  (draft&&editorType==='sentence'?'<p class="tip">Check that the picture matches the stated position before publishing.</p>':'');
}
function refreshEditor(){
 const preview=app.querySelector('.previewPane');
 if(preview&&!preview.contains(document.activeElement))preview.innerHTML=previewContents();
 const banner=app.querySelector('.editorNotice');
 if(banner)banner.textContent=notice;
}
function workspace(){
 const current=draft?.cards[cardIndex];
 const list=saved.filter(row=>(row.draft||row.published)?.type===editorType);
 const fieldset=current?(editorType==='vocabulary'?input('Word or phrase','word',current.word)+
  input('Traditional Chinese meaning','meaning',current.meaning)+fileControl('Word audio','audio'):
  selectField('Stationery','item',items,current.item)+selectField('Position','relation',relations,current.relation)+
  selectField('Location','location',places,current.location)+(draft.custom?input('Question','question',current.question)+
   input('Answer','answer',current.answer):'')+fileControl('Question audio','questionAudio')+fileControl('Answer audio','answerAudio'))+
  '<div class="drop" data-drop>Drop an image here. '+fileControl('JPEG, PNG or WebP','image',true)+
  (current.image?btn('Remove Photo','clearImage'):'')+'</div>':'';
 return '<section class="screen">'+heading()+'<div class="switches glass"><div class="row">'+
  btn('Vocabulary Decks','deckType:vocabulary','','aria-pressed="'+(editorType==='vocabulary')+'"')+
  btn('Sentence Decks','deckType:sentence','','aria-pressed="'+(editorType==='sentence')+'"')+
  btn('Preview','togglePreview','','aria-pressed="'+previewOnly+'"')+'</div><div class="row">'+
  btn('New Deck','newDeck')+btn('Import Deck','import')+'<input id="importFile" hidden type="file" accept=".json,application/json">'+
  (draft?btn('Export Deck','export'):'')+'</div></div>'+
  '<div class="editor'+(previewOnly?' previewOnly':'')+'"><section class="glass deckPane"><h2>Decks</h2><div class="deckList">'+
  list.map(row=>btn(escapeText((row.draft||row.published).title||'Untitled')+(row.published?' · Published':' · Draft'),
   'openDeck:'+row.id,'','aria-pressed="'+(draft?.id===row.id)+'"')).join('')+'</div>'+
  (draft?'<div class="deckList"><h2>Cards</h2>'+draft.cards.map((card,i)=>btn((i+1)+'. '+escapeText(card.word||card.item||'New card'),
   'selectCard:'+i,'','aria-pressed="'+(cardIndex===i)+'"')).join('')+'</div>':'')+
  '</section><section class="glass editPane"><h2>Editor</h2>'+
  (draft?'<label>Deck title<input type="text" maxlength="100" data-deck-title value="'+escapeText(draft.title)+'"></label>'+
   (editorType==='sentence'?'<label><span>Use custom question and answer text</span><input type="checkbox" data-custom '+(draft.custom?'checked':'')+'></label>':'')+
   '<div class="row">'+btn('Add Card','addCard')+(current?btn('Duplicate','duplicate')+btn('Move Up','move:-1','',cardIndex===0?'disabled':'')+
    btn('Move Down','move:1','',cardIndex===draft.cards.length-1?'disabled':'')+btn('Delete Card','deleteCard'):'')+'</div>'+fieldset:
    '<p>Create or import a deck to begin.</p>')+'</section>'+
  '<section class="glass previewPane">'+previewContents()+'</section></div>'+
  '<div class="switches glass"><div><p class="tip">'+(persistent===false?'Session only. Export your deck before closing the hub.':
   'Decks stay in this browser. Use Export and Import to move them.')+'</p><p class="editorNotice" role="status">'+escapeText(notice)+'</p></div>'+
  '<div class="row">'+(draft?btn('Save Draft','saveDraft','',pending?'disabled':'')+
   btn('Publish to Bank','publish','gold',pending?'disabled':'')+btn('Remove Deck','removeDeck','',pending?'disabled':''):'')+
  '</div></div></section>';
}
function saveChange(operation,deckValue=draft){
 if(!deckValue||pending)return;
 pending=true;
 waiting=id();
 window.parent.postMessage({source:'stationery-mission',type:operation,deck:deckValue,id:deckValue.id,request:waiting},'*');
 notice='Saving…';draw();
}
function requestDecks(){
 window.parent.postMessage({source:'stationery-mission',type:'deck-request',request:id()},'*');
}
function okayToLeave(){
 return !pending&&(!dirty||confirm('Discard the unsaved edits to this deck?'));
}
function markDirty(){dirty=true;notice='Unsaved edits';}
function addCard(copy=null){
 if(!draft||draft.cards.length>=80)return;
 const card=copy?{...copy,id:id()}:editorType==='vocabulary'?{id:id(),word:'',meaning:''}:
  {id:id(),item:'pen',relation:'in',location:'box'};
 if(copy)draft.cards.splice(cardIndex+1,0,card),cardIndex++;
 else {draft.cards.push(card);cardIndex=draft.cards.length-1;}
 markDirty();draw();
}
function reader(file){
 return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('This file could not be read.'));r.readAsDataURL(file);});
}
function validateMedia(url,image){
 return new Promise((resolve,reject)=>{
  if(!safeMedia(url,image?'image':'audio')){reject(Error('Use a supported '+(image?'image':'audio')+' file.'));return;}
  const media=image?new Image():new Audio();
  const timer=setTimeout(()=>finish(false),6500);
  function finish(ok){
   clearTimeout(timer);media.onload=media.onloadedmetadata=media.onerror=null;
   if(ok)resolve();else reject(Error('The '+(image?'image':'audio')+' could not be decoded.'));
  }
  media.onerror=()=>finish(false);
  if(image)media.onload=()=>finish(Boolean(media.naturalWidth&&media.naturalHeight));
  else {media.preload='metadata';media.onloadedmetadata=()=>finish(true);}
  media.src=url;
 });
}
async function upload(file,key){
 if(!file||!draft?.cards[cardIndex])return;
 const image=key==='image',limit=image?8:12,card=draft.cards[cardIndex];
 try{
  if(file.size>limit*1024*1024)throw Error('Choose a file under '+limit+' MB.');
  if(image&&!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Use JPEG, PNG or WebP.');
  const data=await reader(file);
  await validateMedia(data,image);
  if(!draft?.cards.includes(card))return;
  card[key]=data;markDirty();draw();
 }catch(error){notice=error.message;draw();}
}
async function restore(file){
 if(!file||!okayToLeave())return;
 try{
  if(file.size>48*1024*1024)throw Error('Choose a deck export under 48 MB.');
  const payload=JSON.parse(await file.text());
  const incoming=payload?.deck;
  if(payload?.format!=='eduspark-stationery-deck'||payload.version!==1||!incoming||typeof incoming.title!=='string'||
   !['vocabulary','sentence'].includes(incoming.type)||!Array.isArray(incoming.cards)||incoming.cards.length>80)
   throw Error('This is not a supported EduSPARK deck export.');
  const checked=clone(incoming);
  for(const card of checked.cards){
   if(!card||typeof card!=='object')throw Error('A card is invalid.');
   for(const key of ['image','audio','questionAudio','answerAudio'])if(card[key]){
    const limit=(key==='image'?8:12)*1024*1024*4/3+96;
    if(typeof card[key]!=='string'||card[key].length>limit)throw Error('A card file exceeds the allowed size.');
    await validateMedia(card[key],key==='image');
   }
  }
  if(saved.some(row=>row.id===checked.id))checked.id=id();
  editorType=checked.type;draft=checked;cardIndex=0;markDirty();saveChange('deck-save');
 }catch(error){notice=error instanceof SyntaxError?'This file could not be read as a deck.':error.message;draw();}
}
function exportDeck(){
 const blob=new Blob([JSON.stringify({format:'eduspark-stationery-deck',version:1,deck:draft})],{type:'application/json'});
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);
 link.download=(draft.title.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'Stationery_Deck')+'.json';
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
function enlarge(slot){
 const card=cards()[slot];
 if(!card)return;
 const dialog=document.createElement('dialog');
 dialog.className='glass';
 const visible=revealed.has(slot);
 dialog.innerHTML=(canShowPicture(visible)?scene(card):'<div class="cover">Picture covered</div>')+
  showText(card,visible)+'<form method="dialog" class="row"><button type="button" class="bankXray" data-bank-xray>◉ X-ray</button><button>Close</button></form>';
 const source=document.activeElement;
 dialog.addEventListener('close',()=>{dialog.remove();source?.focus();});
 document.body.append(dialog);dialog.showModal();
 evidenceView.bindScanner(dialog.querySelector('[data-bank-xray]'));
}
function draw(focus){
 const last=focus||document.activeElement?.dataset.action;
 document.body.classList.toggle('project',settings.project);
 app.innerHTML=teacher?workspace():bank();
 if(!teacher)evidenceView.bindScanner(app.querySelector('[data-bank-xray]'));
 panel.hidden=!menu;
 document.querySelector('#teacher').setAttribute('aria-expanded',menu);
 if(menu)panel.innerHTML='<h2>Controls</h2>'+
  [['audio','English audio'],['project','Project Mode'],...(teacher?[]:type==='sentence'?[['coverQuestion','Cover Question']]:
  [['wordFirst','Word First'],['showChinese','Traditional Chinese']])].map(([key,label])=>'<label>'+label+
  '<input type="checkbox" data-setting="'+key+'" '+((key in settings?settings[key]:key==='wordFirst'?wordFirst:key==='coverQuestion'?coverQuestion:showChinese)?'checked':'')+
  '></label>').join('')+btn('Close','closeMenu');
 if(last)[...app.querySelectorAll('[data-action]')].find(el=>el.dataset.action===last&&!el.disabled)?.focus({preventScroll:true});
}
function navigate(){requestDecks();draw();}
function setSetting(key,value){
 settings[key]=value;
 if(!value&&key==='audio')stopAudio();
 draw();if(menu)panel.querySelector('[data-setting="'+key+'"]')?.focus();
}
function navigateCard(direction){
 stopAudio();
 if(mode==='practice'){
  if(!practice?.review)return;
  const count=practice.retry.length||practice.cases.length;
  practice.index=Math.min(count-1,Math.max(0,practice.index+direction));
 }else{
  const step=pageSize(),last=Math.floor((cards().length-1)/step)*step;
  index=Math.max(0,Math.min(last,index+direction*step));revealed.clear();
 }
 draw(direction<0?'previous':'next');
}
function groupAudio(){
 stopAudio();
 const lines=cards().slice(index,index+pageSize()).flatMap((card,i)=>{
  if(type==='vocabulary')return revealed.has(index+i)||wordFirst?[audioCard(card,'word')]:[];
  const parts=coverQuestion&&!revealed.has(index+i)?[]:[audioCard(card,'q')];
  if(revealed.has(index+i))parts.push(audioCard(card,'a'));
  return parts;
 });
 if(!lines.length){announce('Reveal the cards before playing the group.');return;}
 const token=audioVersion;
 playing=true;draw('stop');
 const advance=i=>{
  if(token!==audioVersion)return;
  if(i===lines.length){playing=false;draw('playGroup');return;}
  playOne(...lines[i],()=>advance(i+1));
 };
 advance(0);
}
function bankAct(typeAction,value,part){
 if(typeAction==='mode'){stopAudio();mode=value;index=0;revealed.clear();practice=null;return draw('mode:'+value);}
 if(typeAction==='previous'||typeAction==='next')return navigateCard(typeAction==='previous'?-1:1);
 if(typeAction==='shuffle'){stopAudio();order=shuffle(cards());index=0;revealed.clear();practice=null;return draw('shuffle');}
 if(typeAction==='flip'){
  stopAudio();
  const slot=Number(value);
  if(revealed.has(slot))revealed.delete(slot);else revealed.add(slot);
  return draw('flip:'+slot);
 }
 if(typeAction==='audio')return speakCard(cards()[Number(value)],part);
 if(typeAction==='enlarge')return enlarge(Number(value));
 if(typeAction==='revealAll'||typeAction==='hideAll'){
  stopAudio();revealed.clear();
  if(typeAction==='revealAll')cards().slice(index,index+pageSize()).forEach((_,i)=>revealed.add(index+i));
  return draw(typeAction);
 }
 if(typeAction==='playGroup')return groupAudio();
 if(typeAction==='stop'){stopAudio();return draw('playGroup');}
 if(!practice)return;
 if(typeAction==='again'){stopAudio();resetPractice();return draw();}
 if(typeAction==='showClue'){practice.look=true;return draw();}
 if(typeAction==='practiceAudio')return speakCard(currentPractice(),type==='sentence'?'a':'word');
 if(typeAction==='practiceReveal'){practice.done=true;return draw('practiceNext');}
 if(typeAction==='guess'){
  const choice=Number(value),entry=practice.cases[practice.index];
  if(practice.done||practice.wrong.has(choice))return;
  practice.wrong.add(choice);
  return verifyPractice(entry.options[choice]===entry.card);
 }
 if(typeAction==='pair'){practice.selected[value]=part;return draw('pair:'+value+':'+part);}
 if(typeAction==='checkPair'){
  const target=currentPractice(),key=practice.selected.relation+'|'+practice.selected.location;
  if(practice.lastPair===key){announce('Change a position or location before trying again.');return;}
  practice.lastPair=key;
  return verifyPractice(target.relation===practice.selected.relation&&target.location===practice.selected.location);
 }
 if(typeAction==='practiceNext'){
  stopAudio();
  if(practice.index+1===practice.cases.length){practice.review=true;practice.index=0;}
  else {practice.index++;practice.misses=0;practice.done=false;practice.wrong.clear();practice.selected={};practice.lastPair=null;practice.look='';}
  return draw();
 }
}
function teacherAct(typeAction,value){
 const current=draft?.cards[cardIndex];
 if(typeAction==='deckType'){
  if(editorType!==value&&okayToLeave()){editorType=value;draft=null;dirty=false;notice='';draw();}
  return;
 }
 if(typeAction==='openDeck'){
  const row=saved.find(item=>item.id===value);
  if(row&&okayToLeave()){draft=clone(row.draft||row.published);cardIndex=0;dirty=false;notice='';draw();}
  return;
 }
 if(typeAction==='newDeck'&&okayToLeave()){
  draft={id:id(),title:'',type:editorType,custom:false,cards:[]};cardIndex=0;return addCard();
 }
 if(typeAction==='togglePreview'){previewOnly=!previewOnly;return draw('togglePreview');}
 if(typeAction==='import')return document.querySelector('#importFile').click();
 if(!draft||pending)return;
 if(typeAction==='export')return exportDeck();
 if(typeAction==='selectCard'){cardIndex=Number(value);return draw();}
 if(typeAction==='addCard')return addCard();
 if(typeAction==='duplicate'&&current)return addCard(current);
 if(typeAction==='move'&&current){
  const next=cardIndex+Number(value);
  if(next<0||next>=draft.cards.length)return;
  [draft.cards[cardIndex],draft.cards[next]]=[draft.cards[next],draft.cards[cardIndex]];
  cardIndex=next;markDirty();return draw();
 }
 if(typeAction==='deleteCard'&&current){draft.cards.splice(cardIndex,1);cardIndex=Math.max(0,cardIndex-1);markDirty();return draw();}
 if(typeAction==='clearImage'&&current){delete current.image;markDirty();return draw();}
 if(typeAction==='teacherAudio')return speakCard(current,value,draft.custom);
 if(typeAction==='saveDraft')return saveChange('deck-save');
 if(typeAction==='publish'){
  if(draft.type==='sentence'&&!confirm('Do all the pictures match the question and position on each card?'))return;
  return saveChange('deck-publish');
 }
 if(typeAction==='removeDeck'&&confirm('Remove this deck and its published cards from this browser?'))return saveChange('deck-delete');
}
function act(action){
 const [key,value,part]=action.split(':');
 if(key==='closeMenu'){menu=false;draw();document.querySelector('#teacher').focus();return;}
 if(teacher)return teacherAct(key,value);
 return bankAct(key,value,part);
}
window.addEventListener('message',event=>{
 if(event.source!==window.parent||event.data?.source!=='stationery-hub')return;
 const message=event.data;
 if(message.type==='stop'){stopAudio();return;}
 if(message.type==='deck-error'&&teacher&&message.request===waiting){
  pending=false;notice=message.message;return draw();
 }
 if(message.type!=='deck-data')return;
 persistent=message.data.persistent;
 const own=teacher&&waiting&&message.request===waiting;
 if(own){
  const previous=saved.find(row=>row.id===draft?.id);
  const next=message.data.records.find(row=>row.id===draft?.id);
  pending=false;waiting=null;dirty=false;
  if(!next){draft=null;notice='Deck removed.';}
  else if(next.published&&JSON.stringify(next.published)!==JSON.stringify(previous?.published))
   notice=persistent?'Published to Bank.':'Published for this session. Export to keep a copy.';
  else notice=persistent?'Draft saved.':'Draft available for this session. Export to keep a copy.';
 }
 saved=message.data.records;
 draw();
});
document.addEventListener('click',event=>{
 if(event.target.closest('#home')&&teacher&&!okayToLeave()){
  event.preventDefault();event.stopImmediatePropagation();
 }
},true);
document.addEventListener('click',event=>{
 const control=event.target.closest('button[data-action]');
 if(control&&!control.disabled)act(control.dataset.action);
});
document.addEventListener('input',event=>{
 if(!teacher||!draft)return;
 const node=event.target;
 if(node.hasAttribute('data-deck-title')){draft.title=node.value.slice(0,100);markDirty();}
 if(node.dataset.cardField&&draft.cards[cardIndex]){
  draft.cards[cardIndex][node.dataset.cardField]=node.value;markDirty();
 }
 refreshEditor();
});
document.addEventListener('change',event=>{
 const node=event.target,setting=node.dataset.setting;
 if(setting){
  if(setting in settings)return setSetting(setting,node.checked);
  if(setting==='wordFirst')wordFirst=node.checked;
  if(setting==='coverQuestion')coverQuestion=node.checked;
  if(setting==='showChinese')showChinese=node.checked;
  revealed.clear();return draw();
 }
 const bankSetting=node.dataset.bankSetting;
 if(bankSetting){
  stopAudio();index=0;revealed.clear();practice=null;order=null;
  if(bankSetting==='deck'){activeDeck=node.value;filterRelation=filterLocation='';}
  else if(bankSetting==='relation')filterRelation=node.value;
  else if(bankSetting==='location')filterLocation=node.value;
  else practiceKind=node.value;
  return draw();
 }
 if(!teacher)return;
 if(node.id==='importFile')return restore(node.files[0]);
 if(node.dataset.file)return upload(node.files[0],node.dataset.file);
 if(node.hasAttribute('data-custom')&&draft){
  draft.custom=node.checked;
  if(draft.custom)draft.cards.forEach(card=>{card.question||=question(card);card.answer||=answer(card);});
  markDirty();draw();
 }else if(node.dataset.cardField||node.hasAttribute('data-deck-title'))refreshEditor();
});
app.addEventListener('dragover',event=>{if(event.target.closest('[data-drop]'))event.preventDefault();});
app.addEventListener('drop',event=>{
 if(!event.target.closest('[data-drop]'))return;
 event.preventDefault();upload(event.dataTransfer.files[0],'image');
});
document.addEventListener('keydown',event=>{
 if(teacher||document.querySelector('dialog[open]')||event.target.closest('input,select,textarea,[data-bank-xray]'))return;
 if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
  event.preventDefault();navigateCard(event.key==='ArrowLeft'?-1:1);
 }
 if(event.code==='Space'&&mode==='individual'&&event.target===app){
  event.preventDefault();bankAct('flip',index);
 }
});
document.querySelector('#teacher').addEventListener('click',()=>{menu=!menu;draw();});
document.querySelector('#project').addEventListener('click',()=>setSetting('project',!settings.project));
document.querySelector('#full').addEventListener('click',async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen?.();}catch{}
});
window.addEventListener('pagehide',stopAudio);
window.addEventListener('beforeunload',event=>{if(teacher&&dirty){event.preventDefault();event.returnValue='';}});
draw();
