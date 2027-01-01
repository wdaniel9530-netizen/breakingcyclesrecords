'use strict';
// Keep the native Decap schema usable even when this enhancement is unavailable.
(() => {
  const { CMS, h, BCRDropCatalog } = window;
  function selectForm(){
    const packs = /^#\/collections\/content\/entries\/samplepacks(?:[/?]|$)/.test(location.hash);
    document.documentElement.classList.toggle('bcr-pack-page',packs);
  }
  window.addEventListener('hashchange',selectForm);
  selectForm();
  // Share the exact public URL parser with the purchase field, including on mobile.
  const stringWidget = CMS?.getWidget?.('string');
  if (h && BCRDropCatalog?.storeLink && stringWidget?.control?.prototype?.render) {
    class ShopString extends stringWidget.control {
      render() {
        const input = super.render();
        if (this.props.field?.get('name') !== 'purchase_url') return input;
        const href = BCRDropCatalog.storeLink(this.props.value);
        const note = href
          ? h('a',{href,target:'_blank',rel:'noopener noreferrer'},'Probar enlace de compra · '+href)
          : String(this.props.value||'').trim()
            ? 'Revisá el enlace. El botón no se mostrará con esta dirección.'
            : 'Agregá un enlace para mostrar el botón de compra.';
        return h('div',{},input,h('div',{role:'status',style:{
          font:'500 13px/1.5 system-ui,sans-serif',padding:'7px 4px 0',
          wordBreak:'break-word',color:href?'#075c53':'#803908'}},note));
      }
    }
    CMS.registerWidget('string',ShopString,stringWidget.preview,stringWidget.schema);
  }
  const object = CMS?.getWidget?.('object');
  const NativeObject = object?.control;
  if (!h || !NativeObject?.prototype?.controlFor || !NativeObject.prototype.render) return;

  const tabs = [
    ['appearance', 'Imagen y colores'],
    ['audio', 'Sonidos'],
    ['setup', 'Ajustes']
  ];
  const lanes = ['drums', 'basses', 'synths', 'vocals', 'fx'];
  const pageFor = name => name === 'appearance' ? 'appearance' : lanes.includes(name) ? 'audio' : 'setup';
  const demo = BCRDropCatalog?.catalog([{title:'Demo'}])[0]?.tracks;
  const numberOfClips = value => lanes.reduce((n,id) => n + (value?.getIn([id, 'sounds'])?.size || 0), 0);

  class PackObject extends NativeObject {
    editDemo() {
      const { field, value, onChange } = this.props;
      if (!demo || numberOfClips(value)) return;
      // Use Decap's immutable Map and List types. Keep the existing art, levels and settings.
      const empty = field.clear();
      let next = value || empty;
      for (const track of demo) {
        const clips = track.sounds.map(s => empty.merge({
          name: s.name,
          file: '/sample-packs/build-your-drop/loops/' + s.key + '.mp3',
          pattern: s.pattern,
          published: true
        }));
        next = next.setIn([track.id,'sounds'],field.get('fields').clear().push(...clips));
      }
      if (!next.get('bpm')) next = next.set('bpm',150);
      if (!next.get('key')) next = next.set('key','F Minor');
      onChange(next);
      // Native lists allocate their item keys on mount. Rebuild the five lists once
      // after importing, so edits and reordering work immediately, before the first save.
      this.setState(prev => ({ importNumber:(prev.importNumber || 0)+1 }));
    }
    focus(path) {
      if (this.props.field.get('name') === 'sampler' && typeof path === 'string') {
        this.setState({page:pageFor(path.split('.')[0])});
      }
      if (super.focus) super.focus(path);
    }
    render() {
      const { field, value, forID } = this.props;
      if (field.get('name') === 'appearance' && field.get('fields')?.some(f=>f.get('name')==='dropColor')) {
        return h('div',{className:'bcr-appearance',id:forID},
          ...field.get('fields').map(f=>this.controlFor(f,f.get('name'))).toArray());
      }
      if (field.get('name') !== 'sampler' || !field.get('fields')) return super.render();
      const page = this.state?.page ?? 'appearance';
      const total = numberOfClips(value);
      const show = key => this.setState({page:key});
      return h('section',{className:'bcr-sampler', id:forID, 'aria-label':'Sampler de este pack'},
        h('div',{className:'bcr-bar'},
          h('strong',{},'Build Your Drop'),
          h('button',{type:'button','aria-expanded':Boolean(page),onClick:()=>show(page?'':'appearance')},page?'Ocultar':'Editar sampler')),
        h('div',{hidden:!page},
          h('div',{className:'bcr-tabs',role:'group','aria-label':'Editar sampler'},
            ...tabs.map(([key,label])=>h('button',{key,type:'button','aria-pressed':page===key,onClick:()=>show(key)},label))),
          BCRDropCatalog && h('div',{className:'bcr-small-preview'},
            h('button',{type:'button','aria-expanded':!!this.state?.preview,
              onClick:()=>this.setState(prev=>({preview:!prev.preview}))},
              this.state?.preview?'Cerrar vista previa':'Ver vista previa'),
            this.state?.preview && previewCard({title:'Sampler',sampler:value?.toJS()},this.props.getAsset,true)),
          value?.get('mode') === 'off' ? h('p',{className:'bcr-hint'},'Este sampler está oculto. Podés activarlo en Ajustes.') : null,
          ...tabs.map(([key,label])=>h('div',{
            key:key==='audio' && total && this.state?.importNumber ? key+this.state.importNumber : key,
            hidden:key!==page,className:'bcr-panel','aria-label':label
          },
            key==='audio' ? h('div',{className:'bcr-instructions'},
              h('p',{},total ? 'Abrí un canal para cambiar los archivos, nombres y volumen. El primer sonido de la lista se escucha al iniciar.'
                : 'Podés empezar con los sonidos de la demo o abrir un canal para subir tus propios audios.'),
              !total && demo ? h('button',{type:'button',className:'bcr-demo',onClick:()=>this.editDemo()},'Editar los 23 sonidos de la demo') : null,
              total ? h('b',{},total+' '+(total===1?'sonido en este pack':'sonidos en este pack')) : null
            ) : null,
            ...field.get('fields').filter(f=>pageFor(f.get('name'))===key).map(f=>this.controlFor(f,f.get('name'))).toArray()
          ))
        )
      );
    }
  }
  CMS.registerWidget('object',PackObject,object.preview,object.schema);

  // Use the same display settings as the public player in Decap's preview pane.
  if (!BCRDropCatalog || !CMS.registerPreviewTemplate) return;
  function previewCard(pack,getAsset,compact) {
    const file = path => path && (getAsset?.(path)?.toString() || path);
    const speaker='/sample-packs/build-your-drop/speaker.webp';
    const [m]=BCRDropCatalog.catalog([{...pack,published:true}]);
    const a=m.appearance, point=a.x+'% '+a.y+'%';
    const img=a.image && pack.sampler?.appearance?.image;
    const art=img ? file(img) : speaker;
    return h('article',{style:{marginBottom:compact?0:24,overflowWrap:'anywhere'}},
      h('div',{style:{position:'relative',overflow:'hidden',borderRadius:12,background:'#07090a',padding:'24px 16px',color:'#fff'}},
        h('div',{style:{position:'absolute',overflow:'hidden',inset:'0 0 0 35%',maskImage:'linear-gradient(90deg,transparent,black 50%)'}},
          h('img',{key:art,alt:'',src:art,referrerPolicy:'no-referrer',
            onError:e=>{if(!e.target.src.endsWith(speaker)){e.target.removeAttribute('style');e.target.style.cssText='width:100%;height:100%;object-fit:cover';e.target.src=speaker;}},
            style:{width:'100%',height:'100%',objectFit:img?a.fit:'cover',objectPosition:img?point:'center',
              transformOrigin:point,transform:img?'scale('+a.zoom/100+')':'none',opacity:img ? .97*(1-a.darkness/100) : .97}})),
        h('div',{style:{position:'relative',textShadow:'0 1px 6px #000'}},
          h('b',{style:{font:'bold 12px monospace',letterSpacing:1,color:'#55f5d0'}},m.title.toUpperCase()),
          h('div',{style:{font:'italic 900 clamp(24px,6vw,48px)/1 system-ui,sans-serif',letterSpacing:-1.2,margin:'12px 0',color:a.titleColor}},'BUILD YOUR ',h('span',{style:{color:a.dropColor}},'DROP')),
          h('div',{style:{font:'13px monospace'}},!m.enabled?'Sampler oculto':[m.bpm+' BPM',m.key,m.demo?'Demo':''].filter(Boolean).join(' · ')))),
      h('div',{style:{display:'flex',flexWrap:'wrap',gap:10,background:'#13191c',padding:14,borderRadius:10,marginTop:5}},
        ...m.tracks.map(t=>h('b',{key:t.id,style:{fontSize:13,color:t.hue}},t.name+' '+t.sounds.length))),

      compact ? null : h('div',{style:{display:'flex',alignItems:'start',gap:16,marginTop:16}},
        pack.artwork?h('img',{alt:'Portada',src:file(pack.artwork),style:{width:'25%',maxWidth:130,height:'auto',borderRadius:6}}):null,
        h('div',{},h('strong',{},m.title),h('div',{style:{whiteSpace:'pre-line'}},pack.description),h('strong',{},pack.price))),
      !compact && m.purchase ? h('a',{href:m.purchase,target:'_blank',rel:'noopener noreferrer',style:{
        display:'block',marginTop:14,padding:'13px 12px',fontWeight:800,textTransform:'uppercase',
        textAlign:'center',letterSpacing:1,textDecoration:'none',background:'#53f5d4',color:'#050809'
      }},m.buyLabel) : null
    );
  }
  function PackPreview({entry,getAsset}) {
    const packs=entry.getIn(['data','items'])?.toJS() || [];
    return h('main',{style:{font:'15px/1.5 system-ui,sans-serif',color:'#20313c',padding:'12px'}},
      ...packs.filter(Boolean).map((pack,index)=>h('div',{key:index},previewCard(pack,getAsset,false))));
  }
  CMS.registerPreviewTemplate('samplepacks',PackPreview);
})();
