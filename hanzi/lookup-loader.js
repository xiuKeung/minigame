const lookupButton=document.querySelector('#lookup-toggle');
let lookupLoadPromise;
const loadLookupScript=source=>new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src=source;
  script.onload=resolve;
  script.onerror=()=>{script.remove();reject(new Error(`Failed to load ${source}`));};
  document.head.append(script);
});

lookupButton.addEventListener('click',async()=>{
  if(!lookupLoadPromise){
    lookupButton.disabled=true;
    lookupButton.textContent='正在打开…';
    lookupLoadPromise=loadLookupScript('lookup-index.js').then(()=>loadLookupScript('lookup.js?v=2'));
  }
  try{
    await lookupLoadPromise;
    lookupButton.textContent='查字典';
    lookupButton.disabled=false;
    window.openHanziLookup();
  }catch(error){
    lookupLoadPromise=null;
    lookupButton.textContent='重试查字典';
    lookupButton.disabled=false;
  }
});
