const dictionaryCard=document.querySelector('#dictionary-card');
const dictionaryCharacter=document.querySelector('#dictionary-character');
const dictionaryLoading=document.querySelector('#dictionary-loading');
const dictionaryContent=document.querySelector('#dictionary-content');
const dictionaryPinyin=document.querySelector('#dictionary-pinyin');
const pronunciationButton=document.querySelector('#dictionary-pronounce');
const pronunciationStatus=document.querySelector('#dictionary-pronunciation-status');
const dictionaryMeta=document.querySelector('#dictionary-meta');
const dictionaryMeaning=document.querySelector('#dictionary-meaning');
const dictionaryWords=document.querySelector('#dictionary-word-list');
const dictionaryPromises=new Map();
const dictionaryDataVersion='3';
let activePronunciation;

function stopPronunciation(){
  if(!activePronunciation)return;
  activePronunciation=undefined;
  window.speechSynthesis.cancel();
}

function readPronunciation(){
  const speech=window.speechSynthesis;
  if(!speech||!window.SpeechSynthesisUtterance){
    pronunciationStatus.textContent='当前浏览器不支持朗读。';
    return;
  }

  stopPronunciation();
  pronunciationStatus.textContent='';
  const utterance=new window.SpeechSynthesisUtterance(dictionaryCharacter.textContent);
  utterance.lang='zh-CN';
  utterance.rate=0.85;
  const mandarinVoices=speech.getVoices().filter(voice=>/^(?:cmn(?:-.*)?|zh(?:-hans)?(?:-(?:cn|sg))?)$/i.test(voice.lang.replace(/_/g,'-')));
  const voice=mandarinVoices.find(voice=>voice.localService)||mandarinVoices[0];
  if(voice)utterance.voice=voice;

  utterance.onend=()=>{
    if(activePronunciation===utterance)activePronunciation=undefined;
  };
  utterance.onerror=()=>{
    if(activePronunciation!==utterance)return;
    activePronunciation=undefined;
    pronunciationStatus.textContent='朗读失败，请检查设备是否已安装普通话语音后重试。';
  };
  activePronunciation=utterance;
  speech.speak(utterance);
}

pronunciationButton?.addEventListener('click',readPronunciation);

window.getHanziDictionary=(character)=>window.HANZI_DICTIONARY_DATA?.[character];
window.loadHanziDictionary=(character,retry=0)=>{
  const existing=window.getHanziDictionary(character);
  if(existing)return Promise.resolve(existing);
  const bundle=window.HANZI_INDEX?.[character];
  if(!bundle)return Promise.reject(new Error('missing-dictionary-entry'));
  if(!retry&&dictionaryPromises.has(bundle))return dictionaryPromises.get(bundle).then(()=>window.getHanziDictionary(character));
  const promise=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.async=true;
    script.src=`data/dictionary-chunks/${bundle}.js?v=${dictionaryDataVersion}${retry?`&retry=${Date.now()}`:''}`;
    script.onload=()=>{script.remove();resolve();};
    script.onerror=()=>{script.remove();reject(new Error('dictionary-load-failed'));};
    document.head.append(script);
  });
  dictionaryPromises.set(bundle,promise);
  return promise.then(()=>window.getHanziDictionary(character)).catch(error=>{
    dictionaryPromises.delete(bundle);
    if(retry<1)return window.loadHanziDictionary(character,retry+1);
    throw error;
  });
};

function clearDictionary(){
  dictionaryCharacter.textContent='—';
  dictionaryContent.hidden=true;
  dictionaryLoading.hidden=false;
  dictionaryLoading.textContent='输入汉字后查看释义与组词。';
}

function showDictionary(character,data){
  dictionaryCharacter.textContent=character;
  dictionaryLoading.hidden=true;
  dictionaryContent.hidden=false;
  dictionaryPinyin.textContent=data.p||'暂未收录拼音';
  pronunciationButton?.setAttribute('aria-label',`朗读“${character}”`);
  const radicalOverride = window.HANZI_RADICAL_OVERRIDES?.[character];
  const radical = radicalOverride?.radical || data.r || '暂未收录';
  const remaining = radicalOverride ? `　部外笔画：${radicalOverride.remaining}` : '';
  dictionaryMeta.textContent = `部首：${radical}${remaining}　总笔画：${data.s || '暂未收录'}`;
  // Editorial correction for a source entry that only refers to a rare term.
  const meaning=character==='条'
    ? '细长的树枝或长条形的东西，如「枝条」「布条」。也指分项列出的内容，如「条款」。作量词时，可数细长的东西或分项的内容，如「一条鱼」「一条建议」。'
    : data.m;
  dictionaryMeaning.textContent=meaning||'暂未收录释义。';
  dictionaryWords.replaceChildren();
  if(data.g?.length){
    data.g.forEach(word=>{const item=document.createElement('span');item.textContent=word;dictionaryWords.append(item);});
  }else{
    const empty=document.createElement('span');empty.textContent='暂未收录常用组词';dictionaryWords.append(empty);
  }
}

window.renderCharacterInfo=(character,token,getToken)=>{
  stopPronunciation();
  if(pronunciationStatus)pronunciationStatus.textContent='';
  if(!character){clearDictionary();return;}
  dictionaryCharacter.textContent=character;
  dictionaryContent.hidden=true;
  dictionaryLoading.hidden=false;
  dictionaryLoading.textContent='正在准备汉字释义…';
  window.loadHanziDictionary(character).then(data=>{if(token===getToken())showDictionary(character,data||{});}).catch(()=>{if(token===getToken())dictionaryLoading.textContent='释义数据加载失败，请重新点“演示”重试。';});
};
