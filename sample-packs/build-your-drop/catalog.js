'use strict';
// Shared by the pack catalog and its mixer. Content comes from Decap, never from the query string.
(() => {
  const channels = [
    ['drums','Drums','#54f3c7'],
    ['basses','Basses','#b196ff'],
    ['synths','Synths','#66bafa'],
    ['vocals','Vocals','#ffa873'],
    ['fx','FX','#f984bc']
  ];
  const examples = {
    drums: Array.from({length:10},(_,i)=>{
      const n=String(i+1).padStart(2,'0');
      return [i===0 ? 'drums' : 'drums'+n, 'Drum Loop '+n];
    }),
    basses: [['basses','Yoi Bass'],['growls','Growls'],['screeches','Screeches']],
    synths: [['synths','Chords'],['lead','Lead'],['stabs','Stabs']],
    vocals: [['vocals','Vocal Chops'],['shouts','Shouts'],['lowchops','Low Chops']],
    fx: [['fx','FX Combo'],['lasers','Lasers'],['impacts','Impacts'],['risers','Risers']]
  };
  const included = new Map(Object.values(examples).flat().map(([key]) =>
    ['/sample-packs/build-your-drop/loops/'+key+'.mp3',key]));
  const clamp = (raw,defaultValue,min,max) =>
    raw == null || raw === '' || !Number.isFinite(+raw) ? defaultValue : Math.max(min,Math.min(max,+raw));
  function storeLink(value) {
    const raw=String(value||'').trim();
    if(!raw || /[\\\u0000-\u001f\u007f]/.test(raw))return null;
    // A pasted domain is a store, never a relative path on the record label's site.
    const complete=/^https?:\/\//i.test(raw);
    const host=raw.replace(/^https?:\/\//i,'').split(/[/?#]/,1)[0];
    if(!host || /[@\s]/.test(host))return null;
    if(!complete && !/^[^:]+\.[^:]+(?::\d+)?$/.test(host))return null;
    try {
      const u=new URL(complete ? raw : 'https://'+raw);
      if(!['https:','http:'].includes(u.protocol) || !u.hostname || u.username || u.password)return null;
      if(!complete && u.hostname.split('.').some(label=>!label || /^-|-$/.test(label)))return null;
      return u.href;
    } catch { return null; }
  }
  function paypalLink(value) {
    try {
      const u = new URL(String(value || '').trim());
      return u.protocol === 'https:' && ['paypal.com','www.paypal.com','paypal.me','www.paypal.me'].includes(u.hostname) && !u.username && !u.password && !u.port ? u.href : null;
    } catch { return null; }
  }
  const buyLabel = value => String(value||'').replace(/[↗➚➜➝→⟶⇗⬈\uFE0F]+/gu,'').trim() || 'Get this pack';
  function fileURL(value) {
    const raw=String(value||'').trim();
    if(!raw || !/^(?:\/(?!\/)|https?:\/\/|assets\/)/i.test(raw))return null;
    try{
      const u=new URL(raw,location.origin+'/');
      return (u.origin===location.origin||u.protocol==='https:')&&!u.username&&!u.password?u.href:null;
    }catch{return null}
  }
  const slug=value=>String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'pack';
  function color(value, fallback) {
    const hex=String(value||'').trim();
    return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex) ? hex : fallback;
  }
  function optionsFor(pack) {
    const cfg = pack.sampler || {};
    const visual = cfg.appearance || {};
    const appearance = {
      image: fileURL(visual.image),
      fit: visual.fit==='contain' ? 'contain' : 'cover',
      zoom: clamp(visual.zoom,100,50,200),
      x: clamp(visual.x,50,0,100),
      y: clamp(visual.y,50,0,100),
      darkness: clamp(visual.darkness,0,0,100),
      titleColor: color(visual.titleColor,'#fafbfc'),
      dropColor: color(visual.dropColor,'#55f5d0')
    };
    const tracks = channels.map(([id,name,hue])=>{
      const cfgTrack=cfg[id]||{};
      const choices=Array.isArray(cfgTrack.sounds)?cfgTrack.sounds:[];
      const sounds=choices.filter(o=>o && o.published !== false).map(o=>{
        const url=fileURL(o.file);
        const clip={url,name:String(o.name||'Sample').trim()||'Sample',pattern:String(o.pattern||'loop8')};
        // Retain the original gain, MP3 trimming and waveform for the built-in clips.
        if(url) {
          const src=new URL(url);
          if(src.origin===location.origin && included.has(src.pathname)) clip.key=included.get(src.pathname);
        }
        return clip;
      }).filter(o=>o.url);
      return {id,name,hue:color(visual[id],hue),level:Math.round(clamp(cfgTrack.volume,90,0,100)),sounds};
    });
    const configured=channels.some(([id])=>Array.isArray(cfg[id]?.sounds)&&cfg[id].sounds.length);
    const automatic=!configured && cfg.mode!=='own';
    if(automatic) for(const track of tracks) {
      track.sounds=examples[track.id].map(([key,name],i)=>({
        url:'./loops/'+key+'.mp3',name,key,pattern:i===0?'loop8':'loop4'
      }));
    }
    const enabled=cfg.mode!=='off' && tracks.some(t=>t.sounds.length);
    const demo=automatic || (enabled && tracks.every(t=>t.sounds.every(s=>s.key)));
    const bpm=automatic?150:clamp(cfg.bpm,150,50,250);
    const key=automatic?'F Minor':String(cfg.key||'').trim();
    return {enabled, demo, tracks, appearance, bpm, key, duration:8*4*60/bpm,
      title:String(pack.title||'Sample Pack').trim(),purchase: storeLink(pack.purchase_url),
      buyLabel:buyLabel(pack.button_text)};
  }
  function catalog(items) {
    const used=new Set();
    return (Array.isArray(items)?items:[]).filter(p=>p && p.published!==false).map(pack=>{
      const key=slug(pack.sampler?.slug || pack.title);
      let id=key, n=1;
      while(used.has(id)) id=key+'-'+(++n);
      used.add(id);
      const options = optionsFor(pack);
      if (paypalLink(pack.paypal_url)) options.purchase = '/checkout/?pack=' + encodeURIComponent(id);
      return {id,pack, ...options};
    });
  }
  window.BCRDropCatalog={catalog,storeLink};
})();
