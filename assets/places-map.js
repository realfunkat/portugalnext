(() => {
  const selector = document.querySelector('#place-select');
  if (!selector) return;
  const options = [...selector.options];
  const info = new Map(options.map(option => [option.value, {
    name: option.textContent,
    guide: option.dataset.guide || option.value,
    section: option.dataset.section || null,
    position: [Number(option.dataset.lat), Number(option.dataset.lng)]
  }]));
  const profile = () => document.querySelector('#area-profile');
  const path = slug => '/places/' + slug + '/';
  const snapshots = new Map();
  let selected = profile().dataset.place;
  let pending = null;
  let selectMarker = () => {};

  function updateContents() {
    const links = [...profile().querySelectorAll('.area-section-links a')];
    const edge = document.querySelector('.site-masthead').offsetHeight + 45;
    let active = links[0];
    for (const link of links) {
      if (document.querySelector(link.hash).getBoundingClientRect().top <= edge) active = link;
    }
    for (const link of links) {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  let scrollFrame = 0;
  window.addEventListener('scroll', () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; updateContents(); });
  }, {passive: true});

  // Keep the map mounted while the selected, independently linkable article changes.
  function snapshot(doc) {
    return {
      article: doc.querySelector('#area-profile'),
      title: doc.title,
      head: [...doc.querySelectorAll('head meta[name="description"], head link[rel="canonical"], head meta[property^="og:"], head script[type="application/ld+json"]')]
    };
  }
  function placeAtAddress() {
    const slug = location.pathname.split('/')[2] || 'praia-da-luz';
    const section = location.hash.slice(1);
    const local = section && info.get(section);
    return local && local.guide === slug && local.section === section ? section : slug;
  }

  async function showPlace(key, navigation) {
    const place = info.get(key);
    if (!place) return;
    const slug = place.guide;
    if (pending) pending.abort();
    const request = new AbortController();
    pending = request;
    const dest = path(slug);
    try {
      const requestedPath = navigation === 'history' ? location.pathname : dest;
      const canonical = document.querySelector('link[rel="canonical"]').href;
      if (slug !== selected || canonical !== location.origin + requestedPath) {
        let page = snapshots.get(requestedPath);
        if (!page) {
          profile().setAttribute('aria-busy', 'true');
          const response = await fetch(requestedPath, {signal:request.signal, cache:'no-cache'});
          if (!response.ok) throw new Error('Area unavailable');
          page = snapshot(new DOMParser().parseFromString(await response.text(), 'text/html'));
          if (page.article?.dataset.place !== slug) throw new Error('Unexpected area');
          snapshots.set(requestedPath, page);
        }
        if (request.signal.aborted) return;
        profile().replaceWith(document.importNode(page.article, true));
        document.title = page.title;
        document.head.querySelectorAll('meta[name="description"], link[rel="canonical"], meta[property^="og:"], script[type="application/ld+json"]').forEach(node => node.remove());
        page.head.forEach(node => document.head.append(document.importNode(node, true)));
      }
      selected = slug;
      selector.value = key;
      selectMarker(key);
      if (navigation === 'select') {
        const url = dest + (place.section ? '#' + place.section : '');
        if (location.pathname + location.hash !== url) history.pushState({place:key}, '', url);
        const focusTarget = document.getElementById(place.section || 'area-name');
        focusTarget.focus({preventScroll:true});
        (place.section ? focusTarget : profile()).scrollIntoView({block:'start'});
      } else if (location.hash) {
        document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'start'});
      }
      updateContents();
    } catch (error) {
      if (request.signal.aborted) return;
      if (navigation === 'select') location.assign(dest + '#' + (place.section || 'area-profile'));
      else location.reload();
    } finally {
      if (pending === request) {
        pending = null;
        profile().removeAttribute('aria-busy');
      }
    }
  }

  snapshots.set(location.pathname, snapshot(document));
  // Save detached copies so later changes to the current document cannot change our cache.
  for (const page of snapshots.values()) {
    page.article = page.article.cloneNode(true);
    page.head = page.head.map(node => node.cloneNode(true));
  }
  selector.addEventListener('change', () => showPlace(selector.value, 'select'));
  window.addEventListener('popstate', () => {
    showPlace(placeAtAddress(), 'history');
  });
  updateContents();
  selector.value = placeAtAddress();
  if (!window.L) return;

  const canvas = document.querySelector('#area-canvas');
  const region = L.latLngBounds([[36.45,-9.6],[37.95,-6.8]]);
  const places = L.latLngBounds([...info.values()]
    .filter(place => !place.section)
    .map(place => place.position));
  const desktopOverview = L.latLngBounds([[36.94,-9.02],[37.41,-7.39]]);
  const map = L.map(canvas, {
    center:places.getCenter(), zoom:8, zoomSnap:.25, zoomDelta:1, minZoom:6.5, maxZoom:17,
    maxBounds:region, maxBoundsViscosity:.85, trackResize:false,
    scrollWheelZoom:false, zoomAnimation:false, markerZoomAnimation:false
  });
  map.on('focus', () => map.scrollWheelZoom.enable());
  map.on('blur', () => map.scrollWheelZoom.disable());

  const narrow = () => canvas.clientWidth < 700;
  const overviewBounds = () => narrow() ? places : desktopOverview;
  const padding = () => narrow() ? L.point(18,24) : L.point(12,12);
  let overviewZoom;
  function fit() {
    map.fitBounds(overviewBounds(), {padding:padding(), animate:false});
  }

  // At the phone overview every place fits. Let a vertical swipe scroll the page.
  // Zooming in restores map dragging and access to the surrounding region.
  function updateOverview() {
    const atOverview = narrow() && map.getZoom() <= overviewZoom;
    const limits = atOverview ? places : region;
    if (map.options.maxBounds !== limits) map.setMaxBounds(limits);
    canvas.classList.toggle('map-overview', atOverview);
    if (atOverview) map.dragging.disable();
    else map.dragging.enable();
  }

  function refreshSize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const wasOverview = overviewZoom === undefined || map.getZoom() === overviewZoom;
    // Invalidate Leaflet's cached container size before fitting or laying out pins.
    map.invalidateSize({animate:false});
    map.setMinZoom(6.5);
    overviewZoom = map.getBoundsZoom(overviewBounds(), false, padding().multiplyBy(2));
    if (narrow()) map.setMinZoom(overviewZoom);
    if (wasOverview) fit();
    updateOverview();
  }
  refreshSize();
  map.on('zoomend', updateOverview);
  const base = map.createPane('baseGeography');
  base.style.zIndex = '190';
  L.imageOverlay('/assets/algarve-basemap.svg', [[36.4,-10.6],[38.5,-5.7]], {pane:'baseGeography',interactive:false}).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    updateWhenIdle:true
  }).addTo(map);

  const frame = document.querySelector('.map-frame');
  const reset = frame.querySelector('.map-reset');
  reset.hidden = false;
  reset.addEventListener('click', fit);
  const pins = [];
  for (const [slug, place] of info) {
    const label = document.createElement('a');
    label.href = path(place.guide) + '#' + (place.section || 'area-profile');
    label.textContent = place.name;
    label.className = 'map-place';
    label.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      showPlace(slug, 'select');
    });
    const leader = document.createElement('span');
    leader.className = 'map-leader';
    leader.setAttribute('aria-hidden', 'true');
    const contents = document.createElement('span');
    contents.append(leader, label);
    const dot = L.circleMarker(place.position, {radius:5,weight:1.75,color:'#fffef6',fillColor:'#294938',fillOpacity:1,bubblingMouseEvents:false})
      .addTo(map).on('click', () => showPlace(slug, 'select'));
    const marker = L.marker(place.position,{
      icon:L.divIcon({className:'place-marker',html:contents,iconAnchor:[0,0],iconSize:[0,0]}),
      interactive:false,keyboard:false,autoPanOnFocus:false
    }).addTo(map);
    pins.push({slug,position:place.position,local:!!place.section,label,leader,dot,marker});
  }

  // At overview scale several villages sit a few pixels apart. Place their
  // names in free space and draw a leader back to the true geographic point.
  const sides = [[0,-1],[0,1],[1,0],[-1,0],[-1,-1],[1,-1],[-1,1],[1,1]];
  function overlaps(a,b,margin) {
    return a.x < b.x+b.w+margin && a.x+a.w+margin > b.x && a.y < b.y+b.h+margin && a.y+a.h+margin > b.y;
  }
  const localPinsVisible = () => map.getZoom() >= 12;
  function positionLabels() {
    const size = map.getSize();
    const occupied = [{x:0,y:0,w:54,h:103},{x:size.x-reset.offsetWidth-18,y:0,w:reset.offsetWidth+18,h:48}];
    const visiblePins = pins.filter(pin => !pin.local || localPinsVisible());
    const points = visiblePins.map(pin => map.latLngToContainerPoint(pin.position));
    visiblePins.forEach((pin,index) => {
      const pt=points[index];
      const shown=pt.x>=0 && pt.x<=size.x && pt.y>=0 && pt.y<=size.y;
      pin.label.hidden=pin.leader.hidden=!shown;
      if (!shown) return;
      const w=pin.label.offsetWidth, h=pin.label.offsetHeight;
      let best, lowest=Infinity;
      for (let distance=8; distance<=size.y; distance+=7) {
        for (const [dx,dy] of sides) {
          const left=pt.x-w/2+dx*(distance+w/2), top=pt.y-h/2+dy*(distance+h/2);
          const x=Math.max(4,Math.min(size.x-w-4,left));
          const y=Math.max(4,Math.min(size.y-h-22,top));
          const box={x,y,w,h};
          if (occupied.some(rect=>overlaps(box,rect,3))) continue;
          if (points.some(p=>overlaps(box,{x:p.x-4,y:p.y-4,w:8,h:8},1))) continue;
          const score=Math.hypot(x+w/2-pt.x,y+h/2-pt.y);
          if(score<lowest){lowest=score;best=box;}
        }
        if(best && distance>lowest) break;
      }
      best ??= {x:Math.min(Math.max(3,pt.x-w/2),size.x-w-3),y:Math.min(Math.max(4,pt.y-h-7),size.y-h-22),w,h};
      occupied.push(best);
      const x=best.x-pt.x,y=best.y-pt.y;
      pin.label.style.transform='translate('+x+'px,'+y+'px)';
      const ex=Math.max(x,Math.min(0,x+w)),ey=Math.max(y,Math.min(0,y+h));
      pin.leader.style.width=Math.hypot(ex,ey)+'px';
      pin.leader.style.transform='rotate('+Math.atan2(ey,ex)+'rad)';
    });
  }
  let layoutFrame=0;
  function scheduleLabels(){
    if(!layoutFrame) layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;positionLabels();});
  }
  function updateLocalLayers() {
    for (const pin of pins.filter(item => item.local)) {
      if (localPinsVisible()) {
        if (!map.hasLayer(pin.marker)) {
          pin.marker.addTo(map);
          pin.dot.addTo(map);
        }
      } else if (map.hasLayer(pin.marker)) {
        pin.marker.remove();
        pin.dot.remove();
      }
    }
    scheduleLabels();
  }
  map.on('zoomend', updateLocalLayers);
  updateLocalLayers();

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-local-map]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const places = [...info.values()].filter(item => item.section && item.guide === selected);
    if (!places.length) return;
    event.preventDefault();
    map.fitBounds(places.map(item => item.position), {padding:[40,30],maxZoom:15,animate:false});
    map.getContainer().focus({preventScroll:true});
    frame.scrollIntoView({block:'start'});
  });

  selectMarker = slug => {
    const place = info.get(slug);
    if (place?.section) map.setView(place.position,15,{animate:false});
    else if (place && !map.getBounds().contains(place.position)) fit();
    for(const pin of pins){
      const active=pin.slug===slug;
      if(active)pin.label.setAttribute('aria-current','true');
      else pin.label.removeAttribute('aria-current');
      pin.dot.setStyle({fillColor:active?'#ab783a':'#294938',radius:active?6:5});
    }
  };
  selectMarker(selector.value || selected);
  map.on('move zoom resize',scheduleLabels);
  document.fonts?.ready.then(scheduleLabels);
  let resizeFrame = 0;
  function scheduleResize() {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      refreshSize();
      scheduleLabels();
    });
  }
  if (window.ResizeObserver) new ResizeObserver(scheduleResize).observe(canvas);
  else window.addEventListener('resize', scheduleResize);
  window.addEventListener('pageshow', scheduleResize);
  positionLabels();
})();
