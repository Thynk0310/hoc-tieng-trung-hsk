/* Đọc tệp người học đưa vào -> {ten, muc:[{t, doan:[]}], canh}, giữ đúng thứ tự trong tệp. Chạy hoàn toàn trên máy người dùng.
   Mỗi định dạng trả về một dãy khối {s: chữ, h: cấp tiêu đề nếu tệp có ghi, tr: số trang}; chia() dùng chung để cắt thành bài. */
const HAN=/[\u3400-\u9fff]/g, dem=s=>(s.match(HAN)||[]).length;
const gon=s=>s.replace(/[\u00a0\u3000\t\r\n ]+/g,' ').replace(/([\u3400-\u9fff，。！？、；：“”]) (?=[\u3400-\u9fff，。！？、；：“”])/g,'$1').trim();
/* nơi để các thư viện trong lib/; bản một tệp thay hàm này bằng địa chỉ blob */
const LIB=globalThis.HSK_LIB||(f=>new URL('./lib/'+f,import.meta.url).href);
const loi=m=>Object.assign(new Error(m),{vi:m});

/* ---------- nhận ra đầu bài ---------- */
const SO='[一二三四五六七八九十百零〇两\\d]+';
const KIEU=[['课'],['章'],['回'],['讲'],['bài'],['lesson'],['chapter'],['chương'],['buổi'],['tuần|week'],['天|day'],['节'],['篇'],['unit'],['单元'],['部分'],['phần|part'],['册|卷|部']].map(([k])=>[k,/[a-zà-ỹ]/i.test(k)?RegExp(`^(?:${k})\\s*(\\d+|[ivxl]+)(?=$|[\\s:：.、\\-–—|])`,'i'):RegExp(`^第\\s*(${SO})\\s*(?:${k})`)]);
const CHA=new Set(['unit','单元','部分','phần|part','册|卷|部']);
const laTua=s=>s.length<=60&&!/[。！？，；,;!?]$/.test(s)&&!/[。；]/.test(s);
const tuaCua=s=>{if(!laTua(s))return null;for(const[k,r]of KIEU){const m=s.match(r);if(m)return[k,m[1].toLowerCase()]}return null};
const dep=t=>t.replace(RegExp(`^(第\\s*${SO}\\s*(?:单元|部分|[课章回讲天节篇册卷部]))(?=[^\\s:：.、\\-–—|])`),'$1 ');
const MUCLUC=/(?:[.…·．]\s*){3,}\d+\s*$/;

const chia=(khoi,ten)=>{
 khoi=khoi.map(b=>({...b,s:gon(b.s)})).filter(b=>b.s&&!MUCLUC.test(b.s)&&!/^(目\s*[录錄]|mục lục)$/i.test(b.s));
 const coH=khoi.filter(b=>b.h&&b.h<=2);
 if(coH.length>=2)for(const b of khoi)b.dau=b.h&&b.h<=2?b.h:0;
 else{const loai=khoi.map(b=>tuaCua(b.s)),nhieu=k=>new Set(loai.filter(x=>x?.[0]===k).map(x=>x[1])).size>1,chinh=KIEU.map(x=>x[0]).find(nhieu);
  khoi.forEach((b,i)=>{const k=loai[i]?.[0];b.dau=k&&k===chinh?2:k&&CHA.has(k)&&nhieu(k)?1:0})}
 let muc=[],cur={t:'',doan:[],tr:khoi[0]?.tr};muc.push(cur);
 for(const b of khoi){if(b.dau){cur={t:dep(b.s),cap:b.dau,doan:[],tr:b.tr};muc.push(cur)}else cur.doan.push(b.s)}
 if(muc.length>1){
  const dai=m=>m.doan.join('').length,ma=t=>tuaCua(t)?.join()||t;
  /* trang mục lục: tiêu đề gần như trống mà lát sau xuất hiện lại */
  const cuoi=new Map();muc.forEach((m,i)=>cuoi.set(m.cap+ma(m.t),i));
  muc=muc.filter((m,i)=>!i||dai(m)>30||cuoi.get(m.cap+ma(m.t))===i);
  /* tên phần lớn không có nội dung riêng thì ghép vào bài đầu tiên của phần đó */
  const ra=[];let cha='';for(const m of muc){if(m.cap===1&&!dai(m)){cha=cha?cha+' · '+m.t:m.t;continue}if(cha){m.t=cha+' · '+m.t;cha=''}ra.push(m)}if(cha)ra.push({t:cha,doan:[cha]});
  muc=ra;const m0=muc[0];if(!m0.t){if(!m0.doan.length)muc.shift();else if(dai(m0)<60&&muc[1]){muc[1].doan.unshift(...m0.doan);muc.shift()}else m0.t='Mở đầu'}
  muc=muc.filter(m=>m.doan.length);
 }else{ /* không có đầu bài nào: cắt theo độ dài, không cắt giữa đoạn */
  muc=[];let m=null,n=0;for(const b of khoi){if(!m||n>=800){m={doan:[],a:b.tr,b:b.tr};muc.push(m);n=0}m.doan.push(b.s);m.b=b.tr;n+=dem(b.s)+b.s.length/8}
  if(muc.length>1&&n<200){const c=muc.pop();muc.at(-1).doan.push(...c.doan);muc.at(-1).b=c.b}
  muc.forEach((x,i)=>x.t=muc.length===1?ten:x.a?(x.a===x.b?`Trang ${x.a}`:`Trang ${x.a}–${x.b}`):`Phần ${i+1}`)}
 /* đoạn quá dài thì ngắt theo câu; bài quá dài thì chia tiếp */
 const ra=[];for(const m of muc){const ds=m.doan.flatMap(s=>s.length<=400?[s]:(s.match(/[^。！？!?]+[。！？!?”"』」]*|[。！？!?]+/g)||[s]).reduce((a,c)=>{if(a.length&&(a.at(-1)+c).length<=300)a[a.length-1]+=c;else a.push(c);return a},[]));
  const ph=[[]];let n=0;for(const s of ds){if(n>3000){ph.push([]);n=0}ph.at(-1).push(s);n+=s.length}
  ph.forEach((p,i)=>ra.push({t:m.t.slice(0,120)+(ph.length>1?` (${i+1}/${ph.length})`:''),doan:p}))}
 return ra};

/* ---------- từng định dạng ---------- */
const chu=buf=>{const u=new Uint8Array(buf);if(u[0]===255&&u[1]===254)return new TextDecoder('utf-16le').decode(u);if(u[0]===254&&u[1]===255)return new TextDecoder('utf-16be').decode(u);try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}catch{return new TextDecoder('gb18030').decode(u)}};
const xml=(s,k='text/xml')=>new DOMParser().parseFromString(s,k);
const tag=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
const KHOI=/^(p|h[1-6]|li|tr|div|section|article|main|body|pre|blockquote|dt|dd|dl|ul|ol|table|tbody|thead|figure|figcaption|header|footer|aside|center)$/i;
const tuHtml=doc=>{doc.querySelectorAll('script,style,rt,rp,nav,template,noscript').forEach(e=>e.remove());const ra=[];
 const di=(n,h)=>{let t='';const xa=()=>{for(const s of t.split('\n'))if(s.trim())ra.push({s,h});t=''};
  for(const c of n.childNodes){if(c.nodeType===3)t+=c.data.replace(/\s+/g,' ');else if(c.nodeType===1){const g=c.localName.toLowerCase();if(g==='br')t+='\n';else if(g==='tr'){xa();ra.push({s:[...c.children].map(x=>gon(x.textContent)).filter(Boolean).join(' · ')})}else if(KHOI.test(g)||c.querySelector('p,div,h1,h2,h3,li,tr')){xa();di(c,/^h[1-6]$/.test(g)?+g[1]:h)}else if(c.querySelector('br')){c.querySelectorAll('br').forEach(b=>b.replaceWith('\n'));t+=c.textContent}else t+=c.textContent.replace(/\s+/g,' ')}}xa()};
 if(doc.body)di(doc.body);return ra};
const moZip=async buf=>{const{unzipSync}=await import(LIB('fflate.js'));let z;try{z=unzipSync(new Uint8Array(buf),{filter:f=>/\.(xml|rels|x?html?|opf|ncx)$/i.test(f.name)&&f.originalSize<6e7})}catch{throw loi('Tệp bị hỏng hoặc không đúng định dạng.')}
 const g=p=>{const k=z[p]?p:Object.keys(z).find(x=>x.toLowerCase()===p.toLowerCase());return k?chu(z[k]):null};g.ds=Object.keys(z);return g};
const noi=(goc,href)=>{const a=goc.split('/').slice(0,-1);for(const p of decodeURIComponent(href.split('#')[0]).split('/'))if(p==='..')a.pop();else if(p&&p!=='.')a.push(p);return a.join('/')};
const rels=(z,p)=>{const f=p.replace(/([^/]+)$/,'_rels/$1.rels'),s=z(f),m={};if(s)for(const r of tag(xml(s),'Relationship'))m[r.getAttribute('Id')]=r.getAttribute('Target').startsWith('/')?r.getAttribute('Target').slice(1):noi(p,r.getAttribute('Target'));return m};
const rid=e=>[...e.attributes].find(a=>a.localName==='id'&&a.prefix)?.value;

const DOC={
 async txt(buf){return chu(buf).split(/\r\n?|\n/).map(s=>{const m=s.match(/^(#{1,6})\s+(.*)/);return m?{s:m[2],h:m[1].length}:{s}})},
 async srt(buf){return chu(buf).split(/\r\n?|\n/).filter(s=>!/^\s*\d+\s*$|-->|^WEBVTT/.test(s)).map(s=>({s:s.replace(/<[^>]+>|\{\\[^}]*\}/g,'')}))},
 async csv(buf){return chu(buf).split(/\r\n?|\n/).map(s=>({s:(s.includes('\t')?s.split('\t'):(s.match(/("([^"]|"")*"|[^,;]*)([,;]|$)/g)||[]).map(x=>x.replace(/[,;]$/,'').replace(/^"|"$/g,'').replace(/""/g,'"'))).map(x=>x.trim()).filter(Boolean).join(' · ')}))},
 async html(buf){return tuHtml(xml(chu(buf),'text/html'))},
 async docx(buf){const z=await moZip(buf),s=z('word/document.xml');if(!s)throw loi('Không tìm thấy nội dung trong tệp Word này.');
  const cap={},st=z('word/styles.xml');if(st)for(const e of tag(xml(st),'style')){const n=tag(e,'name')[0],o=tag(e,'outlineLvl')[0],m=(n?.getAttribute('w:val')||'').match(/^heading (\d)/i);if(m)cap[e.getAttribute('w:styleId')]=+m[1];else if(o&&+o.getAttribute('w:val')<6)cap[e.getAttribute('w:styleId')]=+o.getAttribute('w:val')+1}
  const doan=p=>{let t='';const di=n=>{for(const c of n.children){if(c.localName==='rt'||c.localName==='pPr'||c.localName==='Fallback')continue;if(c.localName==='t')t+=c.textContent;else if(c.localName==='tab')t+=' ';else if(c.localName==='br'||c.localName==='cr')t+='\n';else if(c.localName!=='p')di(c)}};di(p);return t};
  const ra=[],di=n=>{for(const c of n.children){if(c.localName==='p'){const id=tag(c,'pStyle')[0]?.getAttribute('w:val'),o=tag(c,'pPr')[0]&&tag(tag(c,'pPr')[0],'outlineLvl')[0],h=o?+o.getAttribute('w:val')+1:cap[id];for(const s of doan(c).split('\n'))ra.push({s,h})}else if(c.localName==='tr')ra.push({s:tag(c,'tc').map(x=>gon(tag(x,'p').map(doan).join(' '))).filter(Boolean).join(' · ')});else if(!/^(sectPr|tblPr|tblGrid|sdtPr)$/.test(c.localName))di(c)}};di(tag(xml(s),'body')[0]);return ra},
 async xlsx(buf){const z=await moZip(buf),w=z('xl/workbook.xml');if(!w)throw loi('Không tìm thấy bảng tính trong tệp này.');const sh=(z('xl/sharedStrings.xml')&&tag(xml(z('xl/sharedStrings.xml')),'si').map(e=>tag(e,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('')))||[],r=rels(z,'xl/workbook.xml'),ra=[],ds=tag(xml(w),'sheet');
  for(const e of ds){const s=z(r[rid(e)]||'');if(!s)continue;const hang=tag(xml(s),'row').map(h=>tag(h,'c').map(c=>{const v=tag(c,'v')[0]?.textContent;return gon(c.getAttribute('t')==='s'?sh[+v]??'':c.getAttribute('t')==='inlineStr'?tag(c,'t').map(t=>t.textContent).join(''):v??'')}).filter(Boolean).join(' · ')).filter(Boolean);if(hang.length){if(ds.length>1)ra.push({s:e.getAttribute('name'),h:1});hang.forEach(s=>ra.push({s}))}}return ra},
 async pptx(buf){const z=await moZip(buf),w=z('ppt/presentation.xml');if(!w)throw loi('Không tìm thấy trang chiếu trong tệp này.');const r=rels(z,'ppt/presentation.xml');return tag(xml(w),'sldId').flatMap((e,i)=>{const s=z(r[rid(e)]||'');return s?tag(xml(s),'p').map(p=>({s:tag(p,'t').map(t=>t.textContent).join(''),tr:i+1})):[]})},
 async epub(buf){const z=await moZip(buf),c=z('META-INF/container.xml'),p=c&&tag(xml(c),'rootfile')[0]?.getAttribute('full-path'),o=p&&z(p);if(!o)throw loi('Tệp EPUB này thiếu phần mục lục, không đọc được.');
  const d=xml(o),it={};for(const e of tag(d,'item'))it[e.getAttribute('id')]={f:noi(p,e.getAttribute('href')),nav:/\bnav\b/.test(e.getAttribute('properties')||''),ncx:/ncx/.test(e.getAttribute('media-type')||'')};
  const tua={},ghi=(goc,href,t)=>{const f=noi(goc,href||'');if(t&&!tua[f])tua[f]=gon(t)};for(const x of Object.values(it)){const s=(x.nav||x.ncx)&&z(x.f);if(!s)continue;if(x.nav)xml(s,'text/html').querySelectorAll('nav a[href]').forEach(a=>ghi(x.f,a.getAttribute('href'),a.textContent));else for(const n of tag(xml(s),'navPoint'))ghi(x.f,tag(n,'content')[0]?.getAttribute('src'),tag(n,'text')[0]?.textContent)}
  const ra=[];for(const e of tag(d,'itemref')){const x=it[e.getAttribute('idref')],s=x&&!x.nav&&z(x.f);if(!s)continue;const b=tuHtml(xml(s.replace(/<(script|title|style)([^>]*)\/>/gi,''),'text/html')),t=tua[x.f];
   if(t&&b.length){const i=b.slice(0,3).findIndex(k=>gon(k.s)===t);if(i>=0)b.splice(i,1);b.unshift({s:t,h:1})}ra.push(...b)}
  if(!ra.length&&z('META-INF/encryption.xml'))throw loi('Sách EPUB này bị khóa bản quyền nên không đọc được.');return ra},
 async pdf(buf,bao){const L=await import(LIB('pdf.js'));L.GlobalWorkerOptions.workerSrc=LIB('pdf.worker.js');let cm;
  class Cmap{async fetch({name}){cm??=fetch(LIB('cmap.json')).then(r=>r.json());const b=(await cm)[name];if(!b)throw Error('cmap '+name);return{cMapData:Uint8Array.from(atob(b),c=>c.charCodeAt(0)),isCompressed:true}}}
  let d;try{d=await L.getDocument({data:new Uint8Array(buf),isEvalSupported:false,CMapReaderFactory:Cmap,useWorkerFetch:false,disableFontFace:true,useSystemFonts:false,verbosity:0}).promise}catch(e){throw loi(e?.name==='PasswordException'?'PDF này có mật khẩu. Hãy bỏ mật khẩu rồi thử lại.':'Không mở được PDF này, tệp có thể bị hỏng.')}
  const N=d.numPages,T=[];let trong=0;
  for(let i=1;i<=N;i++){if(i%5===1||i===N)bao?.(`Đang đọc trang ${i}/${N}`);const p=await d.getPage(i),c=await p.getTextContent(),dong=[];let l=null;
   for(const x of c.items){if(x.str===undefined)continue;const y=x.transform[5],a=x.transform[4],co=Math.abs(x.transform[3])||x.height;if(x.str.trim()){if(!l||Math.abs(y-l.y)>Math.max(3,co*.5)){l={y,s:'',b:a,co};dong.push(l)}else if(a-l.b>co*.25&&!/\s$/.test(l.s))l.s+=' ';l.s+=x.str;l.b=a+x.width;l.co=Math.max(l.co,co)}else if(l&&x.str)l.s+=' '}
   if(dong.reduce((s,x)=>s+x.s.trim().length,0)<8)trong++;T.push(dong.map(x=>({...x,s:gon(x.s)})).filter(x=>x.s));p.cleanup()}
  if(trong===N||trong>N*.8)throw loi('PDF này là ảnh chụp hoặc bản scan, bên trong không có chữ để đọc. Hãy dùng bản PDF có chữ, hoặc chuyển sang chữ bằng công cụ nhận dạng (OCR) rồi đưa vào lại.');
  /* bỏ số trang và dòng đầu, cuối trang lặp lại */
  const kh=s=>s.replace(/\d+/g,'#'),lap=new Map();for(const t of T)for(const x of new Set([t[0],t[1],t.at(-1),t.at(-2)].filter(Boolean).map(x=>kh(x.s))))lap.set(x,(lap.get(x)||0)+1);
  const bo=(x,i,t)=>(i<2||i>=t.length-2)&&(/^[-–—\s]*\d{1,4}[-–—\s]*$/.test(x.s)||(N>=4&&lap.get(kh(x.s))>=Math.max(3,N*.4)&&!tuaCua(x.s)));
  /* mục lục có sẵn trong PDF */
  const dau=new Map(),ol=await d.getOutline().catch(()=>null);const di=async(ds,h)=>{for(const x of ds||[]){try{const v=typeof x.dest==='string'?await d.getDestination(x.dest):x.dest;if(v){const g=typeof v[0]==='object'?await d.getPageIndex(v[0]):v[0];if(!dau.has(g))dau.set(g,[]);dau.get(g).push({t:gon(x.title),h})}}catch{}if(h<2)await di(x.items,h+1)}};await di(ol,1);const coOl=[...dau.values()].flat().length>=2;
  const ra=[];T.forEach((t0,i)=>{const t=t0.filter((x,k)=>!bo(x,k,t0)),phai=Math.max(...t.map(x=>x.b),0),cho=coOl?[...(dau.get(i)||[])]:[],vt=new Map();
   for(const o of cho){const g=s=>s.replace(/\s/g,'').toLowerCase(),k=t.findIndex((x,j)=>!vt.has(j)&&g(x.s)&&(g(x.s)===g(o.t)||(g(x.s).length>2&&g(o.t).includes(g(x.s)))||g(x.s).startsWith(g(o.t))));if(k>=0)vt.set(k,o);else ra.push({s:o.t,h:o.h,tr:i+1})}
   let tr=null;t.forEach((x,k)=>{const o=vt.get(k);if(o){ra.push({s:o.t,h:o.h,tr:i+1});tr=null;return}const cuoi=ra.at(-1);
    if(tr&&cuoi&&tr.b>phai*.9&&!/[。！？.!?:：”」]$/.test(cuoi.s)&&!tuaCua(x.s)&&!tuaCua(cuoi.s)&&Math.abs(x.co-tr.co)<1.5)cuoi.s+=(/[\u3400-\u9fff，、；]$/.test(cuoi.s)?'':' ')+x.s;else ra.push({s:x.s,tr:i+1});tr=x})});
  await d.destroy();ra.canh=trong?`${trong}/${N} trang là ảnh, không có chữ nên bị bỏ qua.`:'';return ra}};
const LOAI={txt:'txt',md:'txt',markdown:'txt',srt:'srt',vtt:'srt',csv:'csv',tsv:'csv',htm:'html',html:'html',xhtml:'html',docx:'docx',xlsx:'xlsx',pptx:'pptx',epub:'epub',pdf:'pdf'};
export const DUOI=Object.keys(LOAI).map(x=>'.'+x).join(',');

export const doc=async(tep,bao=()=>{})=>{
 tep=[...tep].sort((a,b)=>a.name.localeCompare(b.name,'vi',{numeric:true,sensitivity:'base'}));const muc=[],canh=[];
 for(const f of tep){const m=f.name.match(/^(.*?)(?:\.([^.]+))?$/),ten=m[1]||f.name,k=LOAI[(m[2]||'').toLowerCase()];bao(`Đang đọc ${f.name}`);
  if(!k)throw loi(/^(doc|xls|ppt)$/i.test(m[2])?`${f.name} là định dạng Office cũ. Hãy mở bằng Word, Excel hoặc PowerPoint rồi lưu thành .${m[2].toLowerCase()}x.`:/^(mobi|azw3?|prc)$/i.test(m[2])?`${f.name} là sách Kindle. Hãy chuyển sang EPUB rồi thử lại.`:/^(jpe?g|png|heic|webp)$/i.test(m[2])?`${f.name} là ảnh. Trang chỉ đọc được tệp có chữ.`:`Chưa đọc được loại tệp của ${f.name}.`);
  if(f.size>1.2e8)throw loi(`${f.name} lớn hơn 120 MB. Hãy tách nhỏ rồi thử lại.`);
  const b=await DOC[k](await f.arrayBuffer(),bao);if(b.canh)canh.push(`${f.name}: ${b.canh}`);const ds=chia(b,ten);muc.push(...(tep.length>1&&!(ds.length===1&&ds[0].t===ten)?ds.map(x=>({...x,t:`${ten} · ${x.t}`})):ds))}
 if(!muc.some(x=>x.doan.some(s=>dem(s))))throw loi('Không thấy chữ Hán nào trong tệp này.');
 return{ten:tep[0].name.replace(/\.[^.]+$/,''),muc,canh:canh.join(' ')}};
