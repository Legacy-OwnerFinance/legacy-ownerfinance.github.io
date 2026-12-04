/* Buyer document slots: ID and Proof of income each start with one upload slot and can grow to MAX with a "+" button.
   Pure helpers (no DOM) so the rules can be tested: slot counts, draft rows, and the optional description text.
   Server mirror: supabase/functions/api/index.ts (DOC_SLOT_MAX, cleanDocDescription). */
(function(){
  const MAX=3;           // uploaded + empty slots per document type, per buyer
  const DESC_MAX=120;    // characters kept for the optional description

  function cleanDescription(v){
    return String(v==null?'':v).replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,DESC_MAX);
  }
  function uploadedCount(files){return Array.isArray(files)?files.length:0;}

  // Draft (not yet uploaded) slot descriptions for one key. A type with nothing uploaded always shows 1 slot.
  function drafts(state,key,uploaded){
    const n=uploadedCount(uploaded)||(+uploaded||0);
    let list=(state&&Array.isArray(state[key]))?state[key].slice():[];
    if(!n&&!list.length)list=[''];
    return list.slice(0,Math.max(0,MAX-n));
  }
  function canAdd(state,key,uploaded){
    const n=uploadedCount(uploaded)||(+uploaded||0);
    return n+drafts(state,key,n).length<MAX;
  }
  function add(state,key,uploaded){
    const n=uploadedCount(uploaded)||(+uploaded||0);
    const list=drafts(state,key,n);
    if(n+list.length>=MAX){state[key]=list;return false;}
    list.push('');state[key]=list;return true;
  }
  // A slot can be removed before saving. The only slot left of a type that has nothing uploaded stays.
  function canRemove(state,key,uploaded){
    const n=uploadedCount(uploaded)||(+uploaded||0);
    return n>0||drafts(state,key,n).length>1;
  }
  function remove(state,key,index,uploaded){
    const n=uploadedCount(uploaded)||(+uploaded||0);
    const list=drafts(state,key,n);
    if(index<0||index>=list.length)return false;
    if(!n&&list.length<=1)return false;
    list.splice(index,1);state[key]=list;return true;
  }
  function setDescription(state,key,index,text,uploaded){
    const n=uploadedCount(uploaded)||(+uploaded||0);
    const list=drafts(state,key,n);
    if(index<0||index>=list.length)return false;
    list[index]=String(text==null?'':text).slice(0,DESC_MAX);state[key]=list;return true;
  }
  // After a draft slot uploaded, drop it (the uploaded file takes its place in the count).
  function uploadedFrom(state,key,index){
    const list=Array.isArray(state[key])?state[key].slice():[];
    if(index>=0&&index<list.length)list.splice(index,1);
    state[key]=list;
  }
  function slotKey(offerId,forId,slot){return [offerId||'',forId||'',slot||''].join('|');}
  // Existing offers keep working: the old single ID is slot 1; a missing description is empty.
  function filesOf(person,slot){
    if(!person)return [];
    if(slot==='ID')return Array.isArray(person.IDS)&&person.IDS.length?person.IDS:(person.ID?[person.ID]:[]);
    return Array.isArray(person.INCOME)?person.INCOME:[];
  }
  function describe(item){return cleanDescription(item&&(item.desc!=null?item.desc:item.description));}

  const api={MAX,DESC_MAX,cleanDescription,drafts,canAdd,add,canRemove,remove,setDescription,uploadedFrom,slotKey,filesOf,describe};
  if(typeof window!=='undefined')window.LegacyDocSlots=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
