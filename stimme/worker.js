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
onmessage=async e=>{const {id,model,text,speed,max}=e.data;try{
  if(model){grenze=max||0;session=await ort.InferenceSession.create(model,{executionProviders:['wasm'],graphOptimizationLevel:'all'});postMessage({id,ready:true});return}
  const t0=performance.now(),p=(await ids(text)).filter((x,i,a)=>!grenze||x<=grenze&&!(i&&x===0&&a[i-1]>grenze)),t1=performance.now();
  const r=await session.run({input:new ort.Tensor('int64',BigInt64Array.from(p,BigInt),[1,p.length]),input_lengths:new ort.Tensor('int64',BigInt64Array.of(BigInt(p.length)),[1]),scales:new ort.Tensor('float32',Float32Array.of(.667,speed||1,.8),[3])});
  const pcm=Float32Array.from(r.output.data);postMessage({id,pcm,laut:t1-t0,ms:performance.now()-t0},[pcm.buffer]);
}catch(x){postMessage({id,error:String(x?.message||x)})}};
