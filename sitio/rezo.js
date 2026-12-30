// Arma los rezos. Lo usan la pagina y el generador de audios.
const S={lib:null,lib1:null,big:null};
const H={laudes:['Laudes','Oración de la mañana','getLaudes'],tercia:['Tercia','Media mañana','getTertia'],sexta:['Sexta','Mediodía','getSexta'],nona:['Nona','Media tarde','getNona'],visperas:['Vísperas','Oración de la tarde','getVesperae'],completas:['Completas','Antes de dormir','getCompletorium'],oficio:['Oficio de lectura','A cualquier hora','getOfficium'],evangelio:['Evangelio','El de la Misa del día','getEvangelium']};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
/* primeras visperas de las solemnidades */
function usar(M,ds){S.lib=new M.default(new Date(),{dataset:ds});const v=ds.schedules.vesperae,one=new Map(v.filter(x=>/_1v$/.test(x.id)&&!/^easter_|faithful_departed/.test(x.id)).map(x=>[x.id.slice(0,-3),x]));
 S.lib1=new M.default(new Date(),{dataset:{...ds,schedules:{...ds.schedules,vesperae:[...one].map(([id,x])=>({...x,id}))}}})}
const feria=x=>/_(sunday|monday|tuesday|wednesday|thursday|friday|saturday)$|december_\d/.test(x?.id||'');
/* si en Argentina no se celebra esa memoria, se reza la feria */
function elegir(list,santos){const i=list.findIndex(feria);return list.length>1&&!(santos||[]).some(x=>/^[SFM]/.test(x))&&i>=0?i:0}
const hablar=t=>t.replace(/\s*\n+\s*/g,' ').replace(/[«»*“”]/g,'').replace(/\s*—\s*/g,', ').replace(/, ,|,,/g,',').trim();
const SUB={'2027-04-07':[2025,3,30],'2028-02-23':[2025,1,26],'2027-11-06':[2025,10,8],'2028-11-06':[2025,10,3],'2029-11-06':[2026,10,3]};
const good=r=>r&&(!Array.isArray(r)||r.length);
async function fetchHour(h,d){
 const f=H[h][2],k=iso(d);if((h=='oficio'||h=='evangelio')&&S.big)await S.big();
 const info=await S.lib.getLiturgyInformation(d);let r=null,note='';
 if(h=='visperas'){const t=new Date(d);t.setDate(t.getDate()+1);const it=await S.lib.getLiturgyInformation(t);
  if(info.rank!='SOLEMNITY'&&it.rank=='SOLEMNITY'||it.rank=='FEAST'&&t.getDay()==0)try{const q=await S.lib1.getVesperae(t);if(good(q)&&q[0].himno){r=[q[0]];note='Primeras vísperas: '+it.celebration}}catch{}
  if(!r&&d.getDay()==6&&d.getMonth()==11&&d.getDate()>16&&d.getDate()<24)note='Ojo: esta base trae las vísperas de la feria, no las primeras del domingo.'}
 if(!r)try{r=await S.lib[f](d)}catch{}
 if(!good(r)){const a=new Date(d);a.setDate(a.getDate()-3);const s=SUB[k];for(const x of [s&&new Date(...s,12),d.getDay()==0&&a].filter(Boolean)){try{r=await S.lib[f](x)}catch{}if(good(r)){note=s?'Se reza la feria del día.':'Ascensión del Señor';if(s&&Array.isArray(r))r=r.slice(-1);break}}}
 return{info,note,list:good(r)?[].concat(r):[]}}
/* ---- limpieza ---- */
const tidy=s=>(s||'').replace(/<br\s*\/?>/g,'\n').replace(/<[^>]+>/g,'').replace(/[_$]/g,'').replace(/[ \t]+/g,' ').replace(/ ?\n ?/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
function alt(s,c){s=s||'';s=s.replace(/\$\(Tiempo pascual:\$(.*?)\$\)\$/gs,c.pas?'$1':'');const p=s.split(/\$([^$]*:)\s*\$/);if(p.length<3)return tidy(s);
 const L=[['',p[0]]];for(let i=1;i<p.length;i+=2)L.push([p[i].trim(),p[i+1]]);const ok=L.filter(x=>tidy(x[1]));
 const g=ok.find(x=>x[0]=='Año '+c.cycle+':')||ok.find(x=>/Fuera de España/.test(x[0]))||ok.find(x=>c.pas?/^Tiempo pascual/.test(x[0]):/^Fuera del tiempo/.test(x[0]))||ok[0];return tidy(g?.[1])}
const cut=(t,m=520)=>{const o=[];for(const p of t.split(/\n\s*\n/)){if(p.length<=m){if(p.trim())o.push(p.trim());continue}let b='';for(const x of p.match(/[^.!?…]+[.!?…]+[»”")]*\s*|[^.!?…]+$/g)||[p]){if(b&&(b+x).length>m){o.push(b.trim());b=''}b+=x}if(b.trim())o.push(b.trim())}return o};
/* ---- textos fijos ---- */
const G=['Gloria al Padre, y al Hijo, y al Espíritu Santo.','Como era en el principio, ahora y siempre, por los siglos de los siglos. Amén.'];
const PN='Padre nuestro, que estás en el cielo,\nsantificado sea tu Nombre;\nvenga a nosotros tu reino;\nhágase tu voluntad en la tierra como en el cielo.\nDanos hoy nuestro pan de cada día;\nperdona nuestras ofensas,\ncomo también nosotros perdonamos a los que nos ofenden;\nno nos dejes caer en la tentación,\ny líbranos del mal. Amén.';
const BEN=['Bendito sea el Señor, Dios de Israel,\nporque ha visitado y redimido a su pueblo,\nsuscitándonos una fuerza de salvación\nen la casa de David, su siervo,\nsegún lo había predicho desde antiguo\npor boca de sus santos profetas.','Es la salvación que nos libra de nuestros enemigos\ny de la mano de todos los que nos odian;\nrealizando la misericordia\nque tuvo con nuestros padres,\nrecordando su santa alianza\ny el juramento que juró a nuestro padre Abrahán.','Para concedernos que, libres de temor,\narrancados de la mano de los enemigos,\nle sirvamos con santidad y justicia,\nen su presencia, todos nuestros días.','Y a ti, niño, te llamarán profeta del Altísimo,\nporque irás delante del Señor\na preparar sus caminos,\nanunciando a su pueblo la salvación,\nel perdón de sus pecados.','Por la entrañable misericordia de nuestro Dios,\nnos visitará el sol que nace de lo alto,\npara iluminar a los que viven en tinieblas\ny en sombra de muerte,\npara guiar nuestros pasos\npor el camino de la paz.'];
const MAG=['Proclama mi alma la grandeza del Señor,\nse alegra mi espíritu en Dios, mi salvador;\nporque ha mirado la humillación de su esclava.','Desde ahora me felicitarán todas las generaciones,\nporque el Poderoso ha hecho obras grandes por mí:\nsu nombre es santo,\ny su misericordia llega a sus fieles\nde generación en generación.','Él hace proezas con su brazo:\ndispersa a los soberbios de corazón,\nderriba del trono a los poderosos\ny enaltece a los humildes,\na los hambrientos los colma de bienes\ny a los ricos los despide vacíos.','Auxilia a Israel, su siervo,\nacordándose de la misericordia\n—como lo había prometido a nuestros padres—\nen favor de Abrahán\ny su descendencia por siempre.'];
const NUN=['Ahora, Señor, según tu promesa,\npuedes dejar a tu siervo irse en paz.','Porque mis ojos han visto a tu Salvador,\na quien has presentado ante todos los pueblos:','luz para alumbrar a las naciones\ny gloria de tu pueblo Israel.'];
const YC='Yo confieso ante Dios todopoderoso\ny ante ustedes, hermanos,\nque he pecado mucho\nde pensamiento, palabra, obra y omisión.\nPor mi culpa, por mi culpa, por mi gran culpa.\nPor eso ruego a santa María, siempre Virgen,\na los ángeles, a los santos\ny a ustedes, hermanos,\nque intercedan por mí ante Dios, nuestro Señor.';
const SAL='Dios te salve, Reina y Madre de misericordia,\nvida, dulzura y esperanza nuestra; Dios te salve.\nA ti llamamos los desterrados hijos de Eva;\na ti suspiramos, gimiendo y llorando en este valle de lágrimas.\nEa, pues, Señora, abogada nuestra,\nvuelve a nosotros esos tus ojos misericordiosos;\ny después de este destierro muéstranos a Jesús,\nfruto bendito de tu vientre.\n¡Oh clementísima, oh piadosa,\noh dulce Virgen María!';
const REG='Reina del cielo, alégrate, aleluya,\nporque el Señor, a quien has merecido llevar, aleluya,\nha resucitado, según su palabra, aleluya.\nRuega al Señor por nosotros, aleluya.';
/* ---- armado del rezo ---- */
async function build(h,o,info,d,cfg={}){
 const S=[],sea=info.seasons||[],c={cycle:info.cycle,pas:sea.includes('EASTER_TIME')},lent=sea.includes('LENT')||sea.includes('PASCHAL_TRIDUUM');
 let sec='',sub='',say='';const part=(t,s='',v=t)=>{sec=t;sub=s;say=v};
 const add=(text,who='V',k='',x={})=>{if(!text)return;S.push({text,who,k,sec,sub,say,...x});say=sub='';};
 const gloria=()=>{add(G[0]);add(G[1],'R')};
 const st=(t,x)=>cut(t).forEach((p,i)=>add(p,'V','',{coro:i%2==1,...x}));
 const resp=L=>{for(const l of [].concat(L||[])){const m=/^\$([℣℟])\. ?\$?/.exec(l);m?add(tidy(l.slice(m[0].length)),m[1]=='℟'?'R':'V'):add(alt(l,c),'V','A')}};
 const psalms=n=>{const N=['primer','segundo','tercer'].slice(0,n).filter(p=>o[p+'_salmo_texto']);let pend='';N.forEach((p,i)=>{const a=alt(o[p+'_salmo_antifona'],c),ci=tidy(o[p+'_salmo_cita']),nm=/^salmo/i.test(ci)?['Primer salmo','Segundo salmo','Tercer salmo'][i]:'Cántico';
  part(nm,ci);if(a)pend=a;add(a,'V','A');let tx=tidy(o[p+'_salmo_texto']);const gl=/\s*Gloria al Padre,? y al Hijo,? y al Esp[ií]ritu Santo\.?\s*Como era[^]*$/i;const had=gl.test(tx);tx=tx.replace(gl,'');st(tx);if(had||!/Dan|Dn|Apocalipsis|Ap /i.test(ci))gloria();
  const nx=N[i+1];if(pend&&(!nx||alt(o[nx+'_salmo_antifona'],c))){add(pend,'R','A');pend=''}})};
 const cant=(t,ci,L,a)=>{part(t,ci);a=alt(a,c);add(a,'V','A');L.forEach((p,i)=>add(p,'V','',{coro:i%2==1}));gloria();add(a,'R','A')};
 const open=()=>{part('Comienzo','','');add('Dios mío, ven en mi auxilio.');add('Señor, date prisa en socorrerme.','R');add(G[0]);add(G[1]+(lent?'':' Aleluya.'),'R')};
 const himno=()=>{part('Himno');st(alt(o.himno,c))};
 const fin=t=>{part('Oración final','','Oremos');add(alt(t,c).replace(/^Oremos:?\s*/,''));add('Amén.','R')};
 const bye=()=>{part('Despedida','','');add('El Señor nos bendiga, nos guarde de todo mal y nos lleve a la vida eterna.');add('Amén.','R')};
 const bless=()=>{part('Despedida','','');add('Bendigamos al Señor.');add('Demos gracias a Dios.','R')};
 if(h=='evangelio'){for(const l of o.evangelium_lectiones||o.lecturas||[]){const m=/^([^:]*):?(.*)$/s.exec(tidy(l.ref)),b={Mt:'Mateo',Mc:'Marcos',Lc:'Lucas',Jn:'Juan'}[m[1].trim().slice(0,2)];part('Evangelio',tidy(l.ref),'');add('Lectura del santo Evangelio'+(b?' según san '+b:'')+'.');add('Gloria a ti, Señor.','R');cut(tidy(l.texto)).forEach(p=>add(p));add('Palabra del Señor.');add('Gloria a ti, Señor Jesús.','R','',{rest:5000})}return S}
 if(h=='laudes'&&cfg.invit){const v=await S.lib.getInvitatorium(d).catch(()=>0),ps=(await S.lib.getInvitatoriumPsalms())[0];part('Invitatorio',ps.title,'');add('Señor, abre mis labios.');add('Y mi boca proclamará tu alabanza.','R');const a=alt(v?.val,c);add(a,'V','A');ps.psalm.split(/<small.*?<\/small>/gs).map(tidy).filter(Boolean).forEach(p=>{if(/^gloria al padre/i.test(p))return;add(p);add(a,'R','A')});gloria();add(a,'R','A')}else open();
 if(h=='completas'){part('Examen de conciencia','Un momento de silencio para repasar el día');add('Hagamos un breve silencio para repasar el día y pedir perdón.','V','',{rest:20000});add(YC,'V');add('Dios todopoderoso tenga misericordia de nosotros, perdone nuestros pecados y nos lleve a la vida eterna.');add('Amén.','R');
  himno();psalms(2);part('Lectura breve',tidy(o.lectura_biblica_cita));add(tidy(o.lectura_biblica_texto),'V','',{rest:5000});part('Responsorio');
  const oct=/octava de pascua/i.test(info.celebration)||(info.periods||[]).includes('EASTER_OCTAVE');
  if(sea.includes('PASCHAL_TRIDUUM'))add(tidy(o.antifona_triduo),'V','A');else if(oct)add(tidy(o.antifona_inalbis),'V','A');else resp(c.pas?o.responsorio_pascua:o.responsorio);
  cant('Cántico de Simeón','Lc 2, 29-32',NUN,o.cantico_evangelico_antifona);fin(o.final);part('Despedida','','');add('El Señor todopoderoso nos conceda una noche tranquila y una santa muerte.');add('Amén.','R');part('A la Virgen María','','Antífona a la Virgen María');add(c.pas?REG:SAL);return S}
 himno();psalms(3);
 if(h=='oficio'){resp(o.responsorio1);const y=d.getFullYear()+(sea.includes('ADVENT')||sea.includes('CHRISTMAS_TIME')&&d.getMonth()==11?1:0),q=y%2?'i':'p',v=n=>tidy(o[n+'_'+q]||o[n+'_a']).replace(/^Dibro/,'Del libro');
  for(const [t,n,r] of [['Primera lectura','biblica','responsorio2'],['Segunda lectura','patristica','responsorio3']]){if(!v('lectura_'+n+'_texto'))continue;part(t,v('lectura_'+n+'_cita'));add(v('lectura_'+n+'_titulo'),'V','A');cut(v('lectura_'+n+'_texto')).forEach(p=>add(p));S.at(-1).rest=5000;resp(o[r+'_'+q]||o[r+'_a'])}
  fin(o.oracion_final);bless();return S}
 part('Lectura breve',tidy(o.lectura_biblica_cita));add(tidy(o.lectura_biblica),'V','',{rest:5000});
 part('Responsorio');resp(o.responsorios);
 if(h=='laudes'||h=='visperas'){h=='laudes'?cant('Cántico de Zacarías','Lc 1, 68-79',BEN,o.cantico_evangelico_antifona):cant('Cántico de María','Lc 1, 46-55',MAG,o.cantico_evangelico_antifona);
  part('Preces');add(alt(o.preces_intro,c));const r=alt(o.preces_respuesta,c);add(r,'R');for(const p of o.preces_contenido||[]){add(alt(p,c).replace(/^-\s*/,''));add(r,'R')}
  part('Padrenuestro');add(alt(o.invitacion_padrenuestro,c));add(PN,'V');fin(o.oracion_final);bye()}else{fin(o.oracion_final);bless()}
 return S}

export{S,H,iso,usar,feria,elegir,hablar,fetchHour,build,cut,G,PN,BEN,MAG,NUN,YC,SAL,REG};
