const downloadButton=document.querySelector('#download-library');
const offlineStatus=document.querySelector('#offline-status');
const offlineProgress=document.querySelector('#offline-progress');
const offlineLibraryVersion=window.HANZI_LIBRARY_VERSION||'1';
const offlineDictionaryVersion='3';
const offlineCacheName=`hanzi-offline-${offlineLibraryVersion}`;
const bundleNames=[...new Set(Object.values(window.HANZI_INDEX||{}))];
const bundleUrls=bundle=>[new URL(`data/chunks/${bundle}.js?v=${offlineLibraryVersion}`,document.baseURI).href,new URL(`data/dictionary-chunks/${bundle}.js?v=${offlineDictionaryVersion}`,document.baseURI).href];
const totalPackages=bundleNames.length*2;
let downloadInProgress=false;

const cachedUrls=async cache=>new Set((await cache.keys()).map(request=>request.url));
const cachedBundleCount=urls=>bundleNames.filter(bundle=>bundleUrls(bundle).every(url=>urls.has(url))).length;

async function refreshOfflineState(){
  if(location.protocol==='file:'){
    downloadButton.disabled=true;
    downloadButton.textContent='本地文件已完整';
    offlineStatus.textContent='当前本地文件夹已包含完整字库，无需再次下载。';
    return;
  }
  if(!('caches'in window)){
    offlineStatus.textContent='当前浏览器不支持离线字库下载。';
    downloadButton.disabled=true;
    return;
  }
  let count,cacheNames,hasCachedStrokes;
  try{
    const [cache,names]=await Promise.all([caches.open(offlineCacheName),caches.keys()]);
    const urls=await cachedUrls(cache);
    count=cachedBundleCount(urls);
    cacheNames=names;
    hasCachedStrokes=bundleNames.some(bundle=>urls.has(bundleUrls(bundle)[0]));
  }catch(error){if(!downloadInProgress)offlineStatus.textContent='无法读取离线字库缓存，请在 HTTPS 页面中重试。';return;}
  if(downloadInProgress)return;
  const hasOlderVersion=cacheNames.some(name=>name.startsWith('hanzi-offline-')&&name!==offlineCacheName);
  if(count===bundleNames.length){
    downloadButton.disabled=true;
    downloadButton.textContent='已下载';
    offlineStatus.textContent='完整离线字库已下载，可在断网时使用笔顺、释义与组词。';
    return;
  }
  downloadButton.textContent=count?'继续下载':hasOlderVersion||hasCachedStrokes?'下载更新':'下载离线字库';
  offlineStatus.textContent=count?`已下载 ${count} / ${bundleNames.length} 个汉字包。`:hasOlderVersion||hasCachedStrokes?'发现新版离线字库，可下载更新。':'需要时下载完整字库，之后断网也能使用所有汉字。';
}

downloadButton.addEventListener('click',async()=>{
  if(downloadInProgress)return;
  if(!('caches'in window)){offlineStatus.textContent='当前浏览器不支持离线字库下载。';return;}
  downloadInProgress=true;
  downloadButton.disabled=true;
  downloadButton.textContent='正在下载…';
  offlineProgress.hidden=false;
  offlineStatus.textContent='正在准备离线字库…';
  try{
    const cache=await caches.open(offlineCacheName);
    const urls=await cachedUrls(cache);
    let complete=bundleNames.reduce((count,bundle)=>count+bundleUrls(bundle).filter(url=>urls.has(url)).length,0);
    offlineProgress.value=Math.min(complete/totalPackages*100,100);
    for(const bundle of bundleNames){
      for(const url of bundleUrls(bundle)){
        if(urls.has(url))continue;
        offlineStatus.textContent=`正在下载完整字库：${complete} / ${totalPackages} 个数据包`;
        const response=await fetch(url,{cache:'reload'});
        if(!response.ok)throw new Error('download-failed');
        await cache.put(url,response.clone());
        urls.add(url);
        complete+=1;
        offlineProgress.value=complete/totalPackages*100;
        offlineStatus.textContent=`正在下载完整字库：${complete} / ${totalPackages} 个数据包`;
      }
    }
    await navigator.storage?.persist?.();
    await Promise.all((await caches.keys()).filter(name=>name.startsWith('hanzi-offline-')&&name!==offlineCacheName).map(name=>caches.delete(name)));
    offlineStatus.textContent='完整离线字库已下载，可在断网时使用笔顺、释义与组词。';
    downloadButton.textContent='已下载';
  }catch(error){
    const completed=await caches.open(offlineCacheName).then(cachedUrls).then(cachedBundleCount).catch(()=>0);
    offlineStatus.textContent=`下载在 ${completed} / ${bundleNames.length} 个汉字包后中断，可再次点击继续。`;
    downloadButton.textContent='继续下载';
    downloadButton.disabled=false;
  }finally{
    downloadInProgress=false;
  }
});

refreshOfflineState();
