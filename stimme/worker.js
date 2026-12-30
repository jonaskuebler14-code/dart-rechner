importScripts('laute.js','ort.wasm.min.js');
ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL('./',self.location.href).href;
let session=null,grenze=0; // grenze: hoechste Lautnummer, die die Stimme kennt
let teile=null; // Programm und Sprachdaten nur einmal holen, nicht bei jedem Satz
const holen=async f=>{const r=await fetch(new URL(f,self.location.href));if(!r.ok)throw Error(f+' '+r.status);return r.arrayBuffer()};
let laute=null,mal=0,out=null,err=''; // einmal starten und behalten, sonst sammelt sich bei jedem Satz Speicher an
async function ids(text){ // Text -> Nummern der Laute
  teile??=await Promise.all([holen('laute.wasm'),holen('laute.data')]);
  for(let v=0;v<2;v++){
    if(!laute||mal++>=100){mal=1;laute=await createPiperPhonemize({wasmBinary:teile[0],getPreloadedPackage:()=>teile[1],print:s=>{try{out=JSON.parse(s).phoneme_ids}catch(e){err+=s}},printErr:s=>{err+=s+' '},locateFile:f=>f})}
    out=null;err='';
    try{laute.callMain(['-l','de','--input',JSON.stringify([{text}]),'--espeak_data','/espeak-ng-data'])}catch(e){err+=e?.message||e}
    if(out)return out;laute=null; // frisch starten und noch einmal
  }
  throw Error('Laute: '+err.slice(0,200));
}
// Namen weicher: im Satz die starke Betonung (120) eines Namens durch die schwache (121) ersetzen
const merk=new Map();
async function weich(p,names){
  for(const n of names||[]){
    try{
      if(!merk.has(n)){const a=await ids(n);merk.set(n,a.slice(a[0]===1?1:0).filter(x=>x!==0&&x!==2))}
      const k=merk.get(n),at=[];p.forEach((x,i)=>{if(x!==0)at.push(i)});if(!k.length)continue;
      for(let i=0;i+k.length<=at.length;i++)if(k.every((x,j)=>p[at[i+j]]===x))for(let j=0;j<k.length;j++)if(k[j]===120)p[at[i+j]]=121;
    }catch(x){}
  }
  return p;
}
onmessage=async e=>{const {id,model,text,speed,max,names}=e.data;try{
  if(model){grenze=max||0;session=await ort.InferenceSession.create(model,{executionProviders:['wasm'],graphOptimizationLevel:'all'});postMessage({id,ready:true});return}
  const t0=performance.now(),p=(await weich([...await ids(text)],names)).filter((x,i,a)=>!grenze||x<=grenze&&!(i&&x===0&&a[i-1]>grenze)),t1=performance.now();
  const r=await session.run({input:new ort.Tensor('int64',BigInt64Array.from(p,BigInt),[1,p.length]),input_lengths:new ort.Tensor('int64',BigInt64Array.of(BigInt(p.length)),[1]),scales:new ort.Tensor('float32',Float32Array.of(.667,speed||1,.8),[3])});
  const pcm=Float32Array.from(r.output.data);postMessage({id,pcm,betont:p.filter(x=>x===120).length,schwach:p.filter(x=>x===121).length,laut:t1-t0,ms:performance.now()-t0},[pcm.buffer]);
}catch(x){postMessage({id,error:String(x?.message||x)})}};
