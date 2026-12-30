// Genera los audios de los proximos dias y los deja en sitio/dia/
// Con los secretos de Azure usa esas voces; sin ellos, las voces libres (Piper).
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {spawn} from 'node:child_process';import {createInterface} from 'node:readline';import * as M from 'breviarium';
const R=path.resolve(import.meta.dirname,'..'),z=await import(path.join(R,'sitio/rezo.js'));
const C=JSON.parse(fs.readFileSync(R+'/config.json')),SAN=JSON.parse(fs.readFileSync(R+'/sitio/santos.json'));
const KEY=(process.env.AZURE_KEY||'').trim(),REG=(process.env.AZURE_REGION||'').trim().toLowerCase().replace(/\s/g,''),URL_=process.env.AZURE_URL||`https://${REG}.tts.speech.microsoft.com/cognitiveservices/v1`;
const AZURE=!!KEY&&!!(REG||process.env.AZURE_URL),VOCES=AZURE?C.voces:C.voces_libres;console.log('Voces:',AZURE?'Azure':'libres (Piper)');
const CA=R+'/cache';fs.mkdirSync(CA,{recursive:true});const OUT=R+'/sitio/dia';fs.mkdirSync(OUT,{recursive:true});
const GAP=+(process.env.ESPERA??3200),sleep=ms=>new Promise(r=>setTimeout(r,ms));
// Formato: MP3 24 kHz 48 kbps mono. Cada cuadro = 144 bytes = 24 ms. El silencio se arma con cuadros vacios.
const mudo=Buffer.alloc(144);mudo.set([0xff,0xf3,0x64,0xc4]);const silencio=ms=>Buffer.concat(Array(Math.max(1,Math.round(ms/24))).fill(mudo));
const limpiar=b=>{let i=0;if(b.toString('latin1',0,3)=='ID3')i=10+(b[6]<<21|b[7]<<14|b[8]<<7|b[9]);while(i<b.length-1&&!(b[i]==0xff&&(b[i+1]&0xe0)==0xe0))i++;b=b.subarray(i);return b.subarray(0,b.length-b.length%144)};
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
let letras=0,pedidos=0,last=0;
// Como pronuncia mejor la voz libre (probado con un reconocedor de voz). Solo cambia el audio.
const TIT={Himno:'El himno',Preces:'Las preces',Responsorio:'El responsorio',Cántico:'El cántico',Padrenuestro:'El Padrenuestro',Invitatorio:'El invitatorio'};
const oral=t=>AZURE?t:t.replace(/\.\s+(Amén|Aleluya)\b/g,(m,w)=>', '+w.toLowerCase()).replace(/\bam[eé]n\b/gi,m=>(m[0]=='A'?'A':'a')+'mmén').replace(/\baleluya\b/gi,m=>(m[0]=='A'?'A':'a')+'leluia').replace(/\bsiglos\b/g,'sigglos').replace(/\bSiglos\b/g,'Sigglos').replace(/\bJosé\b/g,'Jjosé').replace(/\bjuramento\b/g,'jjuramento');
// Grabaciones reales de las partes fijas (grabaciones/NN.mp3, textos en sitio/grabar/textos.json)
const llave=t=>t.replace(/\s+/g,' ').trim(),REC={};
try{for(const x of JSON.parse(fs.readFileSync(R+'/sitio/grabar/textos.json'))){const f=R+'/grabaciones/'+x.id+'.mp3';if(fs.existsSync(f))REC[llave(x.texto)]=limpiar(fs.readFileSync(f))}}catch(e){console.error('grabaciones',e.message)}
console.log('Grabaciones reales:',Object.keys(REC).length);
let py,cola=[];
function libre(t,voz,f){if(!py){py=spawn('python3',[R+'/generador/voz_libre.py'],{stdio:['pipe','pipe','inherit'],env:{...process.env,VOCES:process.env.VOCES||CA+'/voces'}});createInterface({input:py.stdout}).on('line',l=>cola.shift()?.ok(JSON.parse(l)));const cae=()=>{for(const c of cola.splice(0))c.no(Object.assign(Error('Se cerro el programa de voz libre.'),{fatal:1}))};py.on('exit',cae);py.on('error',cae)}
 return new Promise((ok,no)=>{cola.push({ok,no});const [n,v]=voz.split('@');py.stdin.write(JSON.stringify({t,voz:n,f,escala:1/((1+parseFloat(C.velocidad)/100)*(+v||1))})+'\n')})}
async function decir(t,voz){const f=CA+'/'+createHash('sha1').update([voz,C.velocidad,t,'v2'].join('|')).digest('hex')+'.mp3';if(fs.existsSync(f))return fs.readFileSync(f);
 if(!AZURE){const r=await libre(t,voz,f+'.tmp.mp3');if(r.error)throw Error('Voz libre: '+r.error);const b=limpiar(fs.readFileSync(f+'.tmp.mp3'));fs.rmSync(f+'.tmp.mp3');if(!b.length)throw Error('audio vacio');fs.writeFileSync(f,b);letras+=t.length;pedidos++;return b}
 const body=`<speak version='1.0' xml:lang='${voz.slice(0,5)}'><voice name='${voz}'><prosody rate='${C.velocidad}'>${esc(t)}</prosody></voice></speak>`;
 for(let i=0;;i++){await sleep(Math.max(0,last+GAP-Date.now()));last=Date.now();
  let r;try{r=await fetch(URL_,{method:'POST',headers:{'Ocp-Apim-Subscription-Key':KEY,'Content-Type':'application/ssml+xml','X-Microsoft-OutputFormat':'audio-24khz-48kbitrate-mono-mp3','User-Agent':'reza-conmigo'},body,signal:AbortSignal.timeout(60000)})}catch(e){if(i<3){await sleep(GAP*3);continue}throw e}
  if(r.ok){const b=limpiar(Buffer.from(await r.arrayBuffer()));if(!b.length)throw Error('Azure devolvio un audio vacio');letras+=t.length;pedidos++;fs.writeFileSync(f+'.tmp',b);fs.renameSync(f+'.tmp',f);return b}
  if(r.status==401)throw Object.assign(Error('Azure rechazo la clave o la region (401).'),{fatal:1});if(r.status==403)throw Object.assign(Error('Azure no autoriza o se termino el cupo gratis del mes (403).'),{fatal:1});
  if((r.status==429||r.status>=500)&&i<4){await sleep(GAP*4*(i+1));continue}throw Object.assign(Error('Azure respondio '+r.status+' '+(await r.text()).slice(0,200)),{fatal:r.status==429})}}
z.usar(M,await M.loadBundledDataset());
// "hoy" en Argentina
const [y,m,d]=(process.env.HOY||new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}).format(new Date())).split('-').map(Number);
let hechos=0,corte=null;
for(let n=0;n<C.dias&&!corte;n++){const D=new Date(y,m-1,d+n,12),k=z.iso(D),P={};
 for(const h of C.rezos){if(corte)break;try{
  const q=await z.fetchHour(h,D);if(!q.list.length){console.log(k,h,'sin textos');continue}
  const i=z.elegir(q.list,SAN[k]),segs=await z.build(h,q.list[i],q.info,D),A={};
  for(const ac of C.acentos){const [v1,v2]=VOCES[ac],B=[];let by=0,cue=[];const put=b=>{B.push(b);by+=b.length};put(silencio(400));
   for(const [j,s] of segs.entries()){cue.push(by/6000);if(s.say){put(silencio(300));put(await decir(oral(TIT[s.say]||s.say)+'.',v1));put(silencio(900))}
    const t0=by/6000;if(REC[llave(s.text)])put(REC[llave(s.text)]);else put(await decir(oral(z.hablar(s.text)),s.who=='R'||s.coro?v2:v1));(cue[j]=[+cue[j].toFixed(2),+t0.toFixed(2),+(by/6000).toFixed(2)]);
    put(silencio(s.rest||(segs[j+1]&&segs[j+1].sec!=s.sec?1800:650)))}
   const buf=Buffer.concat(B),f=`${k}-${h}-${ac}-${createHash('sha1').update(buf).digest('hex').slice(0,8)}.mp3`;fs.writeFileSync(OUT+'/'+f,buf);A[ac]={f,cue,dur:Math.round(by/6000)}}
  P[h]={cual:i,nota:q.note,fiesta:q.info.celebration||'',segs:segs.map(({text,who,k,sec,sub,coro})=>({text,who,k,sec,sub,...(coro?{coro:1}:{})})),audio:A};hechos++;
  console.log(k,h,Object.values(A).map(a=>Math.round(a.dur/60)+' min').join(),'| letras nuevas:',letras)
 }catch(e){console.error(k,h,e.message);if(e.fatal)corte=e}}
 if(Object.keys(P).length)fs.writeFileSync(`${OUT}/${k}.json`,JSON.stringify(P))}
console.log(`Listo: ${hechos} rezos, ${pedidos} pedidos y ${letras} letras nuevas.`);if(!AZURE&&C.muestras?.length&&!corte){const MD=R+'/sitio/muestras';fs.mkdirSync(MD,{recursive:true});const T='Dios mío, ven en mi auxilio. Señor, date prisa en socorrerme. Gloria al Padre, y al Hijo, y al Espíritu Santo.';const L=[];
 for(const [i,[voz,nom]] of C.muestras.entries()){try{fs.writeFileSync(`${MD}/${i+1}.mp3`,await decir(T,voz));L.push(`<li><b>${i+1}. ${nom}</b><audio controls preload="none" src="${i+1}.mp3"></audio></li>`)}catch(e){console.error('muestra',voz,e.message)}}
 fs.writeFileSync(MD+'/index.html',`<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Voces para elegir</title><style>body{font:18px/1.4 system-ui,sans-serif;max-width:640px;margin:auto;padding:20px}li{list-style:none;margin:0 0 22px}audio{width:100%;margin-top:6px}</style><h1>Voces para elegir</h1><p>Escuchá cada una y decile a Claude el número de la que te guste.</p><ul>${L.join('')}</ul><p><a href="../">Volver a Rezá conmigo</a></p></html>`)}
py?.stdin.end();if(!hechos)process.exit(1);
