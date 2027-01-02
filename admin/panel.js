// Breaking Cycles · Decap keeps the session, validation, uploads, drafts and GitHub saves.
(() => {
  'use strict';
  const { CMS, h } = window;
  const $ = (selector,root=document) => root.querySelector(selector);
  const id = name => document.getElementById('bc-'+name);
  const classic = new URLSearchParams(location.search).has('classic');
  if (classic || !h || !CMS?.getWidget) return;
  const objects = CMS.getWidget('object'), lists = CMS.getWidget('list');
  if (!objects?.control?.prototype?.controlFor || !lists?.control?.prototype?.renderListControl) return;
  const doc = document.documentElement;
  const media = '/sample-packs/build-your-drop/';
  const speaker = media+'speaker.webp', cover = '/assets/image-0.webp';
  const shape = {
    home:'M3 10 12 3l9 7v10H15v-7H9v7H3z',
    right:'M4 12h16m-6-6 6 6-6 6', out:'M6 18 18 6M7 6h11v11',
    branch:'M6 4v12m1 0c0-5 11-1 11-8M9 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    disc:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM5.7 12A6.3 6.3 0 0 1 12 5.7M18.3 12a6.3 6.3 0 0 1-6.3 6.3',
    artists:'M16 20v-1a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v1M13 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM17 4a3.7 3.7 0 0 1 0 7m4 9v-1a5 5 0 0 0-3.4-4.7',
    layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    sound:'M2 10v4m4-7v10m4-14v18m4-15v12m4-10v8m4-6v4',
    palette:'M22 11c0 3-2 4-5 4h-2c-2 0-2.4 1.5-1.6 3 1.1 2 .3 4-2.4 4a10 10 0 1 1 11-11ZM7 11v.4M10 7v.4M15 7v.4M18 10.5v.4',
    picture:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l6-6 4 4 3-3 5 5M16.5 7.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z',
    bag:'M4 8h16l1 13H3ZM8 10V6a4 4 0 0 1 8 0v4',
    music:'M9 17V6l12-3v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM21 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    folder:'M3 6q0-2 2-2h5l3 3h6q2 0 2 2v9q0 2-2 2H5q-2 0-2-2ZM3 10h18',
    eye:'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    down:'m6 9 6 6 6-6', pencil:'M3 21l1-5L17 3q1-1 2 0l2 2q1 1 0 2L8 20zM15 5l4 4'
  };
  const icon = key => '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+shape[key]+'"/></svg>';
  document.querySelectorAll('[data-icon]').forEach(node=>node.innerHTML=icon(node.dataset.icon));
  const desk=id('desk'), nav=id('nav'), tools=id('tools'), select=id('section'), view=id('quickview');
  const sectionNames={home:'Inicio',releases:'Lanzamientos',artists:'Artistas',soundcloud:'SoundCloud',header:'Encabezado',footer:'Pie de página'};
  const catalogs={
    releases:['Lanzamientos','disc','lanzamiento'],
    artists:['Artistas','artists','artista'],
    samplepacks:['Sample packs','layers','pack']
  };
  const areas={
    cover:['Portada y textos','home','Cambiá la imagen principal, el eslogan y la descripción del sello.'],
    single:['Canción destacada','music','Elegí qué suena en Inicio. La pestaña SoundCloud se edita por separado.'],
    banner:['Banner de Inicio','picture','Cambiá el altavoz de Build Your Drop. La imagen de cada sampler se edita en Sample packs.'],
    blocks:['Secciones visibles','eye','Activá o desactivá secciones de Inicio sin borrar su contenido.'],
    weekly:['Drop de la semana','layers','Fijá una mezcla o dejá que cambie cada lunes.'],
    spotlight:['Artista del mes','artists','Destacá un artista de tu catálogo en Inicio.'],
    upcoming:['Próximos lanzamientos','disc','Agregá las fechas para la cuenta regresiva de Inicio.'],
    cloud:['Pestaña SoundCloud','sound','Este reproductor tiene su propio enlace. Podés usar un perfil, una canción o una playlist.']
  };
  for (const [key,text] of Object.entries(sectionNames)) {
    areas['design-'+key]=['Diseño · '+text,'palette','Los colores y la tipografía se aplican solo a esta sección.'];
  }
  for (const [name,keys] of [['Página de inicio',Object.keys(areas).slice(0,7)],['Reproductor',['cloud']],['Diseño por sección',Object.keys(areas).slice(8)]]) {
    const group=document.createElement('optgroup');
    group.label=name;
    keys.forEach(key=>group.append(new Option(areas[key][0],key)));
    select.append(group);
  }
  const styleKeys=['background','title','text','accent','button','border','font','size'];
  const groupFor=(name,key)=>{
    if(styleKeys.includes(key))return 'design-'+name;
    if(name==='soundcloud')return 'cloud';
    if(name!=='home')return 'design-'+name;
    if(['player_title','soundcloud_url','tracklist','featured'].includes(key))return 'single';
    if(key==='producers')return 'banner';
    return ['weekly','spotlight','upcoming','blocks'].includes(key)?key:'cover';
  };
  const entry = () => location.hash.match(/^#\/collections\/content\/entries\/(settings|releases|artists|samplepacks)(?:[/?]|$)/)?.[1];
  let area='cover', sale=false, previous='', raf=0;
  const subscribers=new Set();
  function top(){
    const pane=$('#nc-root .Pane1 > [class*="-ControlPaneContainer"]');
    if(pane)pane.scrollTop=0;
    const outer=$('#nc-root .Pane1');
    if(outer)outer.scrollTop=0;
  }
  function showPreview(open){
    doc.classList.toggle('bc-view',open);
    view.setAttribute('aria-expanded',String(open));
    $('i',view).innerHTML=icon(open?'pencil':'eye');
    $('span',view).textContent=open?'Editar':'Vista previa';
    if(doc.classList.contains('bc-editor'))top();
  }
  function choose(key){
    area=areas[key]?key:'cover';
    select.value=area;
    id('section-icon').innerHTML=icon(areas[area][1]);
    showPreview(false);
    subscribers.forEach(ctrl=>ctrl.setState({area}));
    requestAnimationFrame(top);
  }
  select.addEventListener('change',()=>choose(select.value));
  view.onclick=()=>showPreview(!doc.classList.contains('bc-view'));
  desk.addEventListener('click',e=>{
    const link=e.target.closest('a');
    if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    sale=!!link.dataset.sale;
    area=link.dataset.area||'cover';
  });
  function mediaButton(){
    return $('#nc-root [class*="-AppHeader"] nav button');
  }
  id('assets').onclick=()=>mediaButton()?.click();
  // Keep Decap's router and toolbar. Only replace the library landing screen
  // once the authenticated collection and all four native links are ready.
  function sync(){
    raf=0;
    const file=entry(), root=$('#nc-root');
    if(!root)return;
    const landing=!file && /^#?\/?(?:collections\/content\/?)?(?:\?.*)?$/.test(location.hash)
      && !!mediaButton() && ['settings',...Object.keys(catalogs)].every(key=>root.querySelector('a[href*="/entries/'+key+'"]'));
    const ready=file&&root.querySelector('[class*="-EditorContainer"] [class*="-ToolbarContainer"]')
      && root.querySelector(file==='settings'?'.bc-object':'.bc-list');
    const mode=landing?'desk':ready?file:'';
    if(previous===mode)return;
    previous=mode;
    nav.hidden=desk.hidden=!landing;
    tools.hidden=!ready;
    doc.classList.toggle('bc-desk',landing);
    doc.classList.toggle('bc-editor',!!ready);
    if(!ready)doc.classList.remove('bc-view');
    if(landing){window.scrollTo(0,0);area='cover';sale=false}
    if(ready){
      select.hidden=file!=='settings';
      id('heading').hidden=file==='settings';
      if(file==='settings')choose(area);
      else{
        id('heading').textContent=catalogs[file][0];
        id('section-icon').innerHTML=icon(catalogs[file][1]);
        showPreview(false);
      }
    }
  }
  function queue(){if(!raf)raf=requestAnimationFrame(sync)}
  window.addEventListener('hashchange',queue);
  new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
  // Each control still belongs to the original file. Hiding a group never unmounts
  // its form state or clears uncommitted values when switching between sections.
  const imgPath=(file,getAsset)=>{
    if(typeof file!=='string'||!file.trim())return '';
    try{
      const src=getAsset?.(file)?.toString()||file;
      return /^(?:\/(?!\/)|https:\/\/|blob:|data:image\/)/i.test(src)?src:'';
    }catch{return ''}
  };
  function photo(src,backup,cls=''){
    if(!src&&!backup)return null;
    return h('img',{alt:'',src:src||backup,className:cls,referrerPolicy:'no-referrer',onLoad:e=>e.target.hidden=false,onError:e=>{
      if(backup&&e.target.getAttribute('src')!==backup)e.target.src=backup;
      else e.target.hidden=true;
    }});
  }
  const preview = (...children)=>h('aside',{className:'bc-preview','aria-label':'Vista previa'},
    h('div',{className:'bc-pre-title'},'Vista previa'),...children);
  const big=(t)=>h('strong',{className:'bc-title'},t);
  function settingsPreview(page,data,asset,fields){
    let v=data;
    const img=key=>imgPath(key,asset);
    const card=(...nodes)=>h('div',{className:'bc-surface'},...nodes);
    const note=text=>h('p',{className:'bc-note'},text);
    const pill=text=>h('span',{className:'bc-pill'},text);
    if(page.startsWith('design-')){
      const color=(v,f)=>/^#[a-f\d]{3,8}$/i.test(v)?v:f;
      const accent=color(v.accent,'#53f5d4');
      const style={background:color(v.background,'#050809'),color:color(v.text,'#c2cfce'),borderColor:color(v.border,'#263333'),fontFamily:v.font,fontSize:Math.max(12,Math.min(30,Number(v.size)||16))};
      return preview(h('div',{className:'bc-surface bc-example',style},
        h('small',{style:{color:accent}},sectionNames[page.slice(7)]),
        h('strong',{style:{color:color(v.title,'white')}},'Breaking Cycles'),
        h('div',{},'Rewind the Future'),
        h('span',{className:'bc-pill',style:{background:color(v.button,accent)}},'Listen now')),
        note('Muestra de colores y tipografía · '+(v.font||'Arial')+' · '+(v.size||16)+' px'));
    }
    if(page==='cover')return preview(card(photo(img(v.artwork),cover,'bc-cover'),big(v.headline||'Rewind the Future'),note(v.description||'Independent brostep & dubstep label.')));
    if(page==='banner'){
      const hidden=v.blocks?.producers===false;
      v=v.producers||{};
      return preview(h('div',{className:'bc-surface bc-banner'},photo(img(v.image),speaker),h('small',{},v.label||'For producers'),big(v.title||'Build your drop'),v.description&&note(v.description),pill(v.button||'Try sampler')),
        note(hidden?'El banner está apagado en Secciones visibles.':v.pack?'Pack destacado · '+v.pack:'Se usa el primer pack con sampler activo.'));
    }
    if(page==='blocks'){
      const labels=fields.find(f=>f.get('name')==='blocks').get('fields').filter(f=>v.blocks?.[f.get('name')]!==false);
      return preview(card(big('En Inicio'),labels.size?labels.map(f=>h('p',{key:f.get('name'),className:'bc-yes'},f.get('label'))).toArray():note('Todas las secciones están desactivadas.')),note('Se muestran cuando tienen contenido.'));
    }
    if(page==='weekly'){v=v.weekly||{};return preview(card(big(v.title||'Drop of the Week'),note(v.description||(v.link?'Mezcla fija':'Rotación semanal')),pill(v.button||'Remix this drop')))}
    if(page==='spotlight'){v=v.spotlight||{};return preview(card(h('small',{},v.title||'Artist of the Month'),photo(img(v.image),null,'bc-art'),big(v.name||'Selección mensual'),v.bio&&note(v.bio),pill(v.button||'Meet the artist')))}
    if(page==='upcoming'){v=v.upcoming||{};return preview(card(big(v.title||'Coming soon'),...(v.items||[]).map((i,n)=>h('div',{className:'bc-mini',key:n},photo(img(i.cover)),h('div',{},h('strong',{},i.title),note([i.artist,i.date].filter(Boolean).join(' · '))))),!v.items?.length&&note('Aún no hay fechas.')))}
    const track=v.featured||{};
    return preview(card(h('small',{},v.player_title||(page==='cloud'?'SoundCloud':'New release')),photo(img(track.cover),null,'bc-art'),big(track.title||'SoundCloud'),note(track.artist||v.soundcloud_url||''),v.description&&page==='cloud'&&note(v.description)),note('Los datos automáticos y la reproducción se cargan en la web.'));
  }
  const nested=['producers','weekly','spotlight','upcoming','blocks'];
  class Sections extends objects.control {
    constructor(...args){
      super(...args);
      const field=this.props.field, name=field.get('name'), fields=field.get('fields');
      this.isSection=!!sectionNames[name]&&!!fields?.some(f=>f.get('name')==='background');
      this.isSimple=nested.includes(name)&&!!fields;
      if(this.isSection||this.isSimple)this.state={...this.state,collapsed:false,area};
    }
    componentDidMount(){
      super.componentDidMount?.();
      if(this.isSection)subscribers.add(this);
    }
    componentWillUnmount(){
      subscribers.delete(this);
      super.componentWillUnmount?.();
    }
    focus(path){
      if(this.isSection&&typeof path==='string')choose(groupFor(this.props.field.get('name'),path.split('.')[0]));
      super.focus?.(path);
    }
    render(){
      if(!this.isSection&&!this.isSimple)return super.render();
      const {field,forID,value,getAsset}=this.props, fields=field.get('fields'),name=field.get('name');
      const control=f=>this.controlFor(f,f.get('name'));
      if(this.isSimple){
        const sorted=name==='producers'?fields.sortBy(f=>f.get('name')==='image'?0:1):fields;
        return h('div',{id:forID,className:'bc-inline bc-'+name},...sorted.map(control).toArray());
      }
      const active=this.state.area, groups=new Map();
      fields.forEach(f=>{
        const key=groupFor(name,f.get('name'));
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(f);
      });
      return h('div',{id:forID,hidden:!groups.has(active),className:'bc-object bc-frame'},
        h('div',{className:'bc-fields'},
          ...Array.from(groups,([key,group])=>h('section',{key,hidden:key!==active,className:'bc-group','data-key':key},
            h('p',{className:'bc-help'},areas[key][2]),...group.map(control)))),
        groups.has(active)?settingsPreview(active,value?.toJS?.()||{},getAsset,fields):null);
    }
  }
  CMS.registerWidget('object',Sections,objects.preview,objects.schema);
  const parts={info:'Ficha',shop:'Venta',audio:'Audio',sampler:'Sampler'};
  const partFor=field=>['price','button_text','purchase_url','paypal_url','creator'].includes(field)?'shop':
    ['preview','soundcloud_url'].includes(field)?'audio':field==='sampler'?'sampler':'info';
  const btn=(text,onClick,extra={})=>h('button',{type:'button',onClick,...extra},text);
  // Compare only unambiguous amounts written in the link itself. No payment
  // service calls and no writes to either the price or the checkout link.
  function saleNote(item){
    const raw=String(item?.get('paypal_url')||'').trim();
    const external=String(item?.get('purchase_url')||'').trim();
    const price=String(item?.get('price')||'').trim();
    const catalog=window.BCRDropCatalog;
    if(!catalog)return null;
    const message=(s,warn=false)=>h('p',{className:warn?'bc-inconsistent':'bc-sale',role:'status'},s);
    if(!raw)return catalog.storeLink(external)?message('La compra abre la tienda externa.'):message('Para mostrar el botón de compra, agregá un enlace de PayPal o de una tienda.',true);
    const [model]=catalog.catalog([{title:'Check',paypal_url:raw}]);
    if(!model?.purchase?.startsWith('/checkout/'))return message('Revisá la dirección de PayPal. La web solo usará el enlace externo si es válido.',true);
    const url=new URL(raw);
    if(/^(?:www\.)?paypal\.me$/i.test(url.hostname)){
      const amount=url.pathname.match(/^\/[^/]+\/(\d+(?:\.\d{1,2})?)([a-z]{3})?\/?$/i);
      if(amount){
        const shown=price.replace(/\s+/g,'').match(/^(?:US\$|\$|USD)?(\d+(?:[.,]\d{1,2})?)(?:USD)?$/i);
        const expected=amount[1]+' '+(amount[2]||'').toUpperCase();
        if(shown&&Number(shown[1].replace(',','.'))!==Number(amount[1])){
          return message('Revisá el precio. La web muestra '+price+' y el enlace de PayPal indica '+expected.trim()+'. Cambiá el precio o el enlace para que coincidan.',true);
        }
        return message('El enlace de PayPal indica '+expected.trim()+'. Verificá el importe y la moneda antes de publicar.');
      }
    }
    return message('La compra usa PayPal. Revisá el producto y el monto en PayPal antes de publicar.');
  }
  function scrollItem(index){
    requestAnimationFrame(()=>{
      const target=$('#nc-root [data-bc-index="'+index+'"]');
      if(target)target.scrollIntoView({block:'start',behavior:'instant'});
    });
  }
  function listPreview(name,item,asset){
    if(!item)return preview(h('div',{className:'bc-surface'},'Agregá una ficha para ver su contenido.'));
    if(name==='samplepacks'&&window.BCRSamplerPreview){
      return preview(h('div',{className:'bc-pack-preview'},item.published===false?h('small',{},'Oculto en la web'):null,window.BCRSamplerPreview(item,asset,false)));
    }
    return preview(h('div',{className:'bc-surface'},
      photo(imgPath(item.artwork,asset),media+'brand.svg','bc-art'),
      big(item.name||item.title||'Sin título'),h('p',{className:'bc-note'},item.artist||item.bio||'')));
  }
  class Catalog extends lists.control {
    constructor(...args){
      super(...args);
      const field=this.props.field;
      const keys=field.get('fields')?.map(f=>f.get('name'))?.toArray()||[];
      this.kind=field.get('name')==='items'&&keys.includes('artwork')&&(
        keys.includes('purchase_url')?'samplepacks':keys.includes('bio')?'artists':keys.includes('artist')?'releases':null);
      if(!this.kind||!Array.isArray(this.state.keys)||typeof this.renderItem!=='function') {
        this.kind=null;
        return;
      }
      const activeShop=this.kind==='samplepacks'&&sale;
      this.state={...this.state,listCollapsed:false,
        itemsCollapsed:this.state.keys.map((_,i)=>!(activeShop&&this.state.keys.length===1&&i===0)),
        tab:activeShop?'shop':'info',selected:0,term:'',removal:null};
      const native=this.renderItem;
      this.renderItem=(item,index)=>this.entryCard(item,index,native(item,index));
    }
    open(index){
      const expand=this.state.itemsCollapsed[index];
      this.setState({selected:index,removal:null,itemsCollapsed:this.state.keys.map((_,i)=>!expand||i!==index)});
      if(expand)scrollItem(index);
    }
    add(e){
      const last=this.state.keys.length;
      this.handleAdd(e);
      this.setState(state=>({term:'',selected:last,tab:'info',removal:null,
        listCollapsed:false,itemsCollapsed:state.keys.map((_,i)=>i!==last)}));
      scrollItem(last);
    }
    move(oldIndex,newIndex){
      this.onSortEnd({oldIndex,newIndex});
      this.setState({selected:newIndex,removal:null});
      scrollItem(newIndex);
    }
    focus(path){
      if(!this.kind||typeof path!=='string')return super.focus?.(path);
      const [pos,field]=path.split('.');
      const index=Number(pos);
      showPreview(false);
      this.setState({tab:partFor(field),selected:index,term:'',removal:null,
        itemsCollapsed:this.state.keys.map((_,i)=>index!==i)},()=>{
          super.focus?.(path);
          scrollItem(index);
        });
    }
    entryCard(item,index,native){
      const {keys,itemsCollapsed,term,tab,removal}=this.state;
      const key=keys[index], collapsed=itemsCollapsed[index], count=keys.length;
      const art=imgPath(item?.get('artwork'),this.props.getAsset);
      const title=item?.get('title')||item?.get('name')||'Sin título';
      const pack=this.kind==='samplepacks';
      const sub=item?.get('artist')||(pack?[item?.get('price'),item?.get('published')===false?'Oculto':'Visible'].filter(Boolean).join(' · '):this.kind==='artists'?'Perfil de artista':'Lanzamiento');
      const error=!!this.hasError?.(index);
      const hidden=collapsed&&!error&&!!term&&!(title+' '+sub).toLowerCase().includes(term.trim().toLowerCase());
      return h('section',{key,className:'bc-row','data-bc-index':index,'data-open':!collapsed,hidden},
        h('button',{type:'button',className:'bc-summary','aria-expanded':!collapsed,onClick:()=>this.open(index)},
          h('span',{className:'bc-thumb'},photo(art,media+'brand.svg')),
          h('span',{},h('strong',{},title),h('small',{className:error?'bc-error':''},error?'Revisá los campos de esta ficha':sub)),
          h('svg',{'aria-hidden':true,width:20,height:20,viewBox:'0 0 24 24',stroke:'currentColor',strokeWidth:2,fill:'none'},h('path',{d:shape.down}))),
        h('div',{className:'bc-detail',hidden:!!collapsed},
          pack&&h('div',{className:'bc-parts',role:'group','aria-label':'Editar pack'},
            ...Object.entries(parts).map(([k,label])=>btn(label,()=>this.setState({tab:k,removal:null}),{key:k,'aria-pressed':k===tab}))),
          pack&&tab==='shop'&&!collapsed&&saleNote(item),
          h('div',{className:'bc-native','data-part':pack?tab:null},native),
          h('div',{className:'bc-actions'},removal===key?
            h('div',{className:'bc-confirm'},h('strong',{},'¿Quitar «'+title+'» de la lista?'),
              btn('Cancelar',()=>this.setState({removal:null})),
              btn('Sí, quitar',e=>{this.handleRemove(index,e);this.setState({removal:null,selected:0})},{className:'bc-danger'})):
            [btn('↑ Subir',()=>this.move(index,index-1),{key:'up',disabled:!index}),
             btn('↓ Bajar',()=>this.move(index,index+1),{key:'down',disabled:index===count-1}),
             btn('Quitar',()=>this.setState({removal:key}),{key:'del',className:'bc-danger'})])));
    }
    render(){
      if(!this.kind)return super.render();
      const {value,getAsset}=this.props;
      const {term,selected,tab}=this.state;
      const n=value?.size||0, title=catalogs[this.kind];
      return h('div',{className:'bc-list bc-frame'},
        h('div',{className:'bc-fields'},
          h('div',{className:'bc-count'},h('strong',{},n+' '+(n===1?title[2]:title[0].toLowerCase())),btn('+ Agregar',e=>this.add(e),{'aria-label':'Agregar '+title[2]})),
          (n>4||term)?h('input',{className:'bc-search',type:'search',placeholder:'Buscar en '+title[0].toLowerCase(),'aria-label':'Buscar',value:term,onChange:e=>this.setState({term:e.target.value,removal:null})}):null,
          !n&&h('p',{className:'bc-help'},'Tocá Agregar para crear tu primera ficha.'),
          n>1&&this.kind==='samplepacks'&&tab==='shop'&&this.state.itemsCollapsed.every(Boolean)&&h('p',{className:'bc-help'},'Elegí el pack para cambiar su precio y su enlace de compra.'),
          h('div',{className:'bc-rows'},super.render()),
          term&&h('p',{className:'bc-empty'},'No hay coincidencias.'),
          n>0&&h('p',{className:'bc-tip'},'Tocá una ficha para editarla. Usá Publicar para guardar los cambios en GitHub.')),
        listPreview(this.kind,(value?.get(selected)||value?.first())?.toJS?.(),getAsset));
    }
  }
  CMS.registerWidget('list',Catalog,lists.preview,lists.schema);
  // Decap creates the field IDs. Only group first-level pack fields so that
  // nested files, lists and the sampler keep their own placement and handlers.
  const css=document.createElement('style');
  for(const name of ['title','artwork','description','collection','sample_count','audio_format','license','published','price','button_text','purchase_url','paypal_url','creator','preview','soundcloud_url','sampler']){
    css.textContent+='.bc-native[data-part]:not([data-part="'+partFor(name)+'"]) > [class*="-ListItem"] > div > div > [class*="-ControlContainer"]:has(> [class*="-ControlTopbar"] label[for^="'+name+'-field-"]){display:none!important}\n';
  }
  document.head.append(css);
  doc.classList.add('bc-active');
  queue();
})();
