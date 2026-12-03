'use strict';
const deckStore=(()=>{
 const media=/^data:(image\/(?:jpeg|png|webp)|audio\/(?:mpeg|mp4|x-m4a|wav|x-wav|ogg|webm|aac));base64,[A-Za-z0-9+/]+=*$/i;
 const maxImage=8*1024*1024,maxAudio=12*1024*1024;
 const cardFields=['id','word','meaning','item','relation','location','question','answer','image','audio','questionAudio','answerAudio'];
 const deckFields=['id','type','title','custom','cards'];
 const validId=value=>typeof value==='string'&&/^[a-z0-9-]{8,80}$/i.test(value);
 function mediaOK(value,image){
  if(!value)return true;
  if(typeof value!=='string'||value.length>((image?maxImage:maxAudio)*4/3+96))return false;
  const match=media.exec(value);
  return Boolean(match&&(image?match[1].startsWith('image/'):match[1].startsWith('audio/')));
 }
 function validate(deck,publish=false){
  if(!deck||!validId(deck.id)||!['vocabulary','sentence'].includes(deck.type)||
   typeof deck.title!=='string'||deck.title.length>100||!Array.isArray(deck.cards)||deck.cards.length>80)
   throw Error('This deck has an invalid title, type or card list.');
  if(publish&&(!deck.title.trim()||!deck.cards.length))throw Error('Add a title and at least one card.');
  const ids=new Set();
  for(const [i,card] of deck.cards.entries()){
   if(!card||!validId(card.id)||ids.has(card.id))throw Error('Card '+(i+1)+' has an invalid or duplicate ID.');
   ids.add(card.id);
   for(const key of ['word','meaning','item','relation','location','question','answer'])
    if(card[key]!==undefined&&(typeof card[key]!=='string'||card[key].length>300))throw Error('Check the text on card '+(i+1)+'.');
   if(!mediaOK(card.image,true)||!['audio','questionAudio','answerAudio'].every(key=>mediaOK(card[key],false)))
    throw Error('Check the media type or size on card '+(i+1)+'.');
   if(publish&&(deck.type==='vocabulary'?(!card.word?.trim()||!card.image):
    (!['pen','pencil','eraser','book','ruler','marker'].includes(card.item)||
     !['desk','box','chair','bag','pencil case','bin'].includes(card.location)||
     !['in','on','under'].includes(card.relation)||
     (!card.image&&!(card.relation==='in'?['box','bag','pencil case','bin'].includes(card.location):
        ['box','chair','desk'].includes(card.location)))||
     (deck.custom&&(!card.question?.trim()||!card.answer?.trim())))))
    throw Error('Complete the required fields on card '+(i+1)+'.');
  }
  const safe=Object.fromEntries(deckFields.map(key=>[key,deck[key]]));
  safe.custom=Boolean(safe.custom);
  safe.cards=deck.cards.map(card=>Object.fromEntries(cardFields.filter(key=>card[key]!==undefined).map(key=>[key,card[key]])));
  return safe;
 }
 const keys=['image','audio','questionAudio','answerAudio'];
 async function mapMedia(deck,mapper){
  return {...deck,cards:await Promise.all(deck.cards.map(async card=>{
   const next={...card};
   for(const key of keys)if(next[key])next[key]=await mapper(next[key]);
   return next;
  }))};
 }
 function toURL(blob){
  if(typeof blob==='string')return Promise.resolve(blob);
  return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});
 }
 function toBlob(value){
  const [header,payload]=value.split(',');
  const bytes=Uint8Array.from(atob(payload),char=>char.charCodeAt(0));
  return new Blob([bytes],{type:header.slice(5,header.indexOf(';'))});
 }
 let db=null,records=[],queue=Promise.resolve();
 const loaded=new Promise(resolve=>{
  let request;
  try{request=indexedDB.open('eduspark-stationery-decks',1);}catch{resolve();return;}
  request.onupgradeneeded=()=>request.result.createObjectStore('decks',{keyPath:'id'});
  request.onerror=request.onblocked=()=>resolve();
  request.onsuccess=()=>{
   db=request.result;
   db.onversionchange=()=>{db?.close();db=null;};
   const readAll=db.transaction('decks').objectStore('decks').getAll();
   readAll.onerror=()=>{db?.close();db=null;resolve();};
   readAll.onsuccess=async()=>{
    try{records=await Promise.all(readAll.result.map(async row=>({id:row.id,
     draft:row.draft&&await mapMedia(row.draft,toURL),published:row.published&&await mapMedia(row.published,toURL)})));}
    catch{db?.close();db=null;}
    resolve();
   };
  };
 });
 async function snapshot(teacher){
  await loaded;
  return {persistent:Boolean(db),records:teacher?records:records.flatMap(row=>row.published?[row.published]:[])};
 }
 function change(detail){
  const task=queue.then(async()=>{
   await loaded;
   const remove=detail.type==='deck-delete';
   const deck=remove?null:validate(detail.deck,detail.type==='deck-publish');
   const id=remove?detail.id:deck.id;
   if(!validId(id))throw Error('This deck ID is invalid.');
   const old=records.find(row=>row.id===id);
   if(old?.published&&deck&&old.published.type!==deck.type)throw Error('Create a separate deck for this card type.');
   const row=remove?null:{id,draft:deck,published:detail.type==='deck-publish'?deck:old?.published};
   if(db){
    const stored=row?{id,draft:await mapMedia(row.draft,toBlob),published:row.published&&await mapMedia(row.published,toBlob)}:null;
    await new Promise((resolve,reject)=>{
     const tx=db.transaction('decks','readwrite');
     tx.oncomplete=()=>resolve();
     tx.onabort=tx.onerror=()=>reject(Error('The change could not be saved in this browser. Check storage space or export the deck.'));
     const store=tx.objectStore('decks');
     if(remove)store.delete(id);else store.put(stored);
    });
   }
   records=[...records.filter(previous=>previous.id!==id),...(row?[row]:[])];
   return snapshot(true);
  });
  queue=task.catch(()=>{});
  return task;
 }
 return {snapshot,change};
})();
