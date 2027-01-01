const get=async n=>{const r=await fetch('/content/'+n+'.json');if(!r.ok)throw Error(n);return r.json()};
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const url=(v)=>{try{const u=new URL(v,location.origin);return ['http:','https:'].includes(u.protocol)?u.href:'#'}catch{return '#'}};
function style(el,s){if(!el||!s)return;for(const [k,v] of Object.entries({a:s.accent,black:s.background,text:s.text,title:s.title,button:s.button,border:s.border}))el.style.setProperty('--'+k,v);el.style.backgroundColor=s.background;el.style.color=s.text;el.style.fontFamily=s.font;el.style.fontSize=s.size+'px';el.querySelectorAll('p').forEach(p=>{p.style.fontFamily=s.font;p.style.fontSize=s.size+'px'});}
(async()=>{const page=document.body.dataset.page;const s=await get('settings');style(document.body,s[page]);style(document.querySelector('header'),s.header);style(document.querySelector('footer'),s.footer);if(page==='home'){const h=document.querySelector('.stage');h.querySelector('img').src=url(s.home.artwork);h.querySelector('p').textContent=s.home.headline;style(document.querySelector('#soundcloud'),s.soundcloud)}if(page==='home'||page==='soundcloud'){const cfg=s[page]||{};const section=document.querySelector('#soundcloud');const desc=document.querySelector('#editable-description');if(desc)desc.textContent=cfg.description||'';const title=document.querySelector('#player-title');if(title&&page==='soundcloud')title.textContent=cfg.player_title||'SoundCloud';try{const target=new URL(cfg.soundcloud_url||'https://soundcloud.com/breaking-cycles-ww');if(target.protocol!=='https:'||!['soundcloud.com','www.soundcloud.com','on.soundcloud.com','api.soundcloud.com'].includes(target.hostname))throw Error('Invalid SoundCloud URL');const frame=section.querySelector('iframe');const embed=new URL(frame.src);embed.searchParams.set('url',target.href);frame.src=embed.href;section.querySelector('.line a').href=target.href;}catch(e){console.warn(e)}}if(page==='releases'){const data=await get('releases');const g=document.querySelector('.grid');g.replaceChildren(...data.items.map(i=>{const a=node('a');a.href=url(i.link);const im=node('img');im.src=url(i.artwork);im.alt=i.title;a.append(im,node('strong',i.title),node('p',i.artist));return a}));style(g,s.releases)}if(page==='artists'){const data=await get('artists');const g=document.querySelector('.roster');g.replaceChildren(...data.items.map(i=>{const a=node('article','','profile'),im=node('img'),c=node('div','','artist-copy');im.src=url(i.artwork);im.alt=i.name;c.append(node('h3',i.name),node('p',i.bio));if(i.link){const l=node('a','Perfil');l.href=url(i.link);c.append(l)}a.append(im,c);return a}));style(g,s.artists)}})().catch(console.error);

(()=>{const link=(v,sc=false)=>{try{if(!v)return null;const u=new URL(v,location.origin);return ['https:','http:'].includes(u.protocol)&&(!sc||(u.protocol==='https:'&&['soundcloud.com','www.soundcloud.com','api.soundcloud.com','on.soundcloud.com'].includes(u.hostname)))?u.href:null}catch{return null}};const el=(tag,t,cls)=>{const e=document.createElement(tag);if(t)e.textContent=t;if(cls)e.className=cls;return e};if(document.body.dataset.page!=='samplepacks'){const n=document.querySelector('nav');if(n&&!n.querySelector('[href="/sample-packs/"]')){const a=el('a','Sample Packs');a.href='/sample-packs/';n.append(a);const s=el('style','nav{gap:clamp(10px,2vw,35px)}@media(max-width:700px){.bar{height:auto;min-height:62px;flex-wrap:wrap;gap:8px;padding-block:10px}nav{flex-wrap:wrap;gap:12px}nav a{min-height:28px}}');document.head.append(s)}return}
  const grid = document.querySelector('#pack-grid');
  if (!grid) return;

  function soundcloud(pack, href) {
    const frame = el('iframe');
    frame.title = pack.title + ' SoundCloud preview';
    frame.loading = 'lazy';
    frame.src = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(href) + '&auto_play=false&visual=false';
    return frame;
  }

  function product(pack, mixer) {
    const card = el('article', '', 'pack');
    const copy = el('div', '', 'pack-copy');
    const title = (pack.title || '').trim();
    const cover = link(pack.artwork);
    if (cover) {
      const image = el('img');
      image.alt = title;
      image.loading = 'lazy';
      image.src = cover;
      card.append(image);
    }
    copy.append(el('div', pack.collection || 'BCR / SIGNATURE COLLECTION', 'pack-kicker'),
                el('h3', title), el('p', pack.description));
    const specs = el('div', '', 'pack-specs');
    for (const [value, label] of [[pack.sample_count,'SAMPLES'],[pack.audio_format,'AUDIO FORMAT'],[pack.license,'LICENSE']]) {
      if (value) {
        const spec = el('div');
        spec.append(el('b', value), el('small', label));
        specs.append(spec);
      }
    }
    if (specs.children.length) copy.append(specs);

    const sample = link(pack.preview);
    const cloud = link(pack.soundcloud_url, true);
    if (sample) {
      const audio = el('audio');
      audio.controls = true;
      audio.preload = 'none';
      audio.setAttribute('aria-label', title + ' preview');
      audio.src = sample;
      copy.append(audio);
      // Native controls remain usable if the optional player cannot initialize.
      try { window.BCRPackPlayer?.(audio, title); } catch (error) {
        audio.hidden = false;
        audio.controls = true;
        console.warn('Using standard audio controls.', error);
      }
    }
    if (cloud && !sample) copy.append(soundcloud(pack, cloud));
    if (cloud && sample) {
      const alternate = el('details', '', 'pp-alternate');
      alternate.append(el('summary', 'SoundCloud'));
      alternate.addEventListener('toggle', () => {
        if (alternate.open) {
          document.querySelectorAll('#pack-grid audio').forEach(a => a.pause());
          if (!alternate.querySelector('iframe')) alternate.append(soundcloud(pack, cloud));
        } else alternate.querySelector('iframe')?.remove();
      });
      copy.append(alternate);
    }
    if (pack.price) copy.append(el('strong', pack.price));
    // The purchase link works independently of the sampler's visibility.
    const purchase = mixer ? mixer.purchase : (/^https?:\/\//i.test(pack.purchase_url||'') && link(pack.purchase_url));
    if (purchase) {
      const button = el('a', mixer?.buyLabel || 'Get this pack', 'pack-buy');
      button.href = purchase;
      button.target = '_blank';
      button.rel = 'noopener noreferrer';
      copy.append(button);
    }
    if (mixer?.enabled) {
      card.id = 'pack-' + mixer.id;
      const launch = el('a', '', 'open-sampler');
      launch.href = '/sample-packs/build-your-drop/?pack=' + encodeURIComponent(mixer.id);
      launch.append(el('span', 'Build Your Drop'));
      if (mixer.demo) launch.append(el('small', 'Demo'));
      launch.addEventListener('click', () => {
        grid.querySelectorAll('audio').forEach(audio => audio.pause());
        grid.querySelectorAll('details[open]').forEach(panel => panel.open = false);
      });
      copy.append(launch);
    }
    card.append(copy);
    return card;
  }

  get('samplepacks').then(data => {
    const visible = (data.items || []).filter(p => p.published !== false);
    const mixers = window.BCRDropCatalog?.catalog(visible);
    for (const [index, pack] of visible.entries()) grid.append(product(pack, mixers?.[index]));
    if (location.hash.startsWith('#pack-')) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    if (!visible.length) grid.append(el('p', 'New sound libraries coming soon.', 'pack-empty'));
  }).catch(() => grid.append(el('p', 'Catalog temporarily unavailable.', 'pack-empty')));
})();
