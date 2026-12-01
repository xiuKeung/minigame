import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';

const [unihanZip,radicalFile]=process.argv.slice(2);
if(!unihanZip||!radicalFile)throw new Error('Usage: node hanzi/tools/apply-unihan-radicals.mjs Unihan.zip CJKRadicals.txt');
const root=resolve(import.meta.dirname,'..');
const load=path=>{const context={window:{}};vm.runInNewContext(readFileSync(path,'utf8'),context);return context.window;};
const index=load(resolve(root,'data-index.js')).HANZI_INDEX;
const lookup=load(resolve(root,'lookup-index.js')).HANZI_LOOKUP_INDEX;
const supported=new Set(Object.keys(index));
const radicals=new Map();
for(const line of readFileSync(radicalFile,'utf8').split('\n')){
  const match=/^([1-9]\d*'{0,3});\s*[0-9A-F]*;\s*([0-9A-F]+)/.exec(line);
  if(match)radicals.set(match[1],String.fromCodePoint(parseInt(match[2],16)));
}
const records=new Map();
const source=execFileSync('unzip',['-p',unihanZip,'Unihan_IRGSources.txt'],{encoding:'utf8',maxBuffer:30*1024*1024});
for(const line of source.split('\n')){
  const match=/^U\+([0-9A-F]+)\tkRSUnicode\t(.+)$/.exec(line);
  if(!match)continue;
  const character=String.fromCodePoint(parseInt(match[1],16));
  if(!supported.has(character))continue;
  const choices=match[2].split(' ').map(value=>/^([1-9]\d*'{0,3})\.(-?\d+)$/.exec(value)).filter(Boolean);
  const choice=choices.find(value=>radicals.has(value[1]));
  if(choice)records.set(character,{radical:radicals.get(choice[1]),remaining:Number(choice[2])});
}
// These nine encoded radical components are not unified ideographs in Unihan.
for(const character of '⺀⺈⺊⺌⺍⺗⺮⺳⺼')records.set(character,{radical:character,remaining:0});
// Correct a malformed source entry that incorrectly uses the whole character as its radical.
const corrections={釐:'里'};
for(const [character,radical] of Object.entries(corrections)){
  if(!records.has(character))continue;
  for(const characters of Object.values(lookup.r)){
    const position=characters.indexOf(character);
    if(position!==-1)characters.splice(position,1);
  }
  records.get(character).radical=radical;
}
for(const [radical,characters] of Object.entries(lookup.r))if(!characters.length){delete lookup.r[radical];delete lookup.rs[radical];}
let added=0;
const alreadyCovered=new Set(Object.values(lookup.r).flat());
lookup.rr=lookup.rr||{};
for(const [character,{radical,remaining}] of records){
  if(!alreadyCovered.has(character)){
    (lookup.r[radical]??=[]).push(character);
    added+=1;
  }
  // Use the source's residual stroke count when its radical matches the displayed group.
  if(lookup.r[radical]?.includes(character))lookup.rr[character]=remaining;
  if(!(radical in lookup.rs)){
    const count=lookup.c[radical]||lookup.c[character]-remaining;
    lookup.rs[radical]=count||0;
  }
}
for(const characters of Object.values(lookup.r))characters.sort((a,b)=>a.localeCompare(b,'zh-CN'));
writeFileSync(resolve(root,'lookup-index.js'),`window.HANZI_LOOKUP_INDEX=${JSON.stringify(lookup)};\n`);
const chunks=resolve(root,'data/dictionary-chunks');
for(const name of readdirSync(chunks)){
  const path=resolve(chunks,name),entries=load(path).HANZI_DICTIONARY_DATA;
  for(const [character,entry] of Object.entries(entries)){
    if((!entry.r||character in corrections)&&records.has(character))entry.r=records.get(character).radical;
  }
  writeFileSync(path,`window.HANZI_DICTIONARY_DATA=window.HANZI_DICTIONARY_DATA||{};Object.assign(window.HANZI_DICTIONARY_DATA,${JSON.stringify(entries)});\n`);
}
console.log(JSON.stringify({supported:supported.size,unihan:records.size,added,covered:new Set(Object.values(lookup.r).flat()).size}));
