window.ridGeography=({transform,svg,makeSvg,mapPoint,overlay,assetUrl,layerState,entityData,ensure,clear,dragged})=>{const{toSource,zero,inverse,inverseX}=window.ridCoordinates;const seaScale=1800/2000;const wrap=x=>((x%2000)+2000)%2000;const degrees=(v,suffix)=>Math.abs(v).toFixed(2)+'°'+(Math.abs(v)<.005?'':' '+suffix[Number(v<0)]);const shell=svg.parentNode;const coords=shell.querySelector('[data-map-coords]');const grid=svg.querySelector('#rid-grid');const base=svg.querySelector('#rid-base');for(const node of[...base.querySelectorAll('.rid-map-world'),overlay]){node.setAttribute('transform',transform+' '+(node.getAttribute('transform')||''));}const track=makeSvg('g');const sheet=makeSvg('g',{id:'rid-sheet'});sheet.append(grid,overlay);track.append(base,sheet);svg.append(track);const copies=new Map();const draw=window.ridRenderer?.(svg,base,layerState,assetUrl);const axes=window.ridAxes?.(svg,makeSvg,zero,layerState);const label=window.ridOceanLabel(svg,makeSvg,entityData);const paths=['','',''];function mark(d,line){paths[d===0?2:d%30===0?1:0]+=line;}for(let d=-180;d<180;d+=10)mark(d,`M${wrap(zero+d*2000/360)} 0v1000`);for(let d=-90;d<=90;d+=10)mark(d,`M0 ${500-d*1000/180}h2000`);const lines=paths.map((d,i)=>makeSvg('path',{d,fill:'none',stroke:i===2?'#9df4dd':'#c3d6e8','stroke-opacity':[.12,.21,.6][i],'stroke-width':1,'vector-effect':'non-scaling-stroke','stroke-dasharray':i===2?'6 6':'none'}));grid.append(...lines);const read=({clientX,clientY})=>{const{x,y}=mapPoint(clientX,clientY);const lat=Math.max(-90,Math.min(90,90-y*.18));const lon=wrap(x-zero+1000)*.18-180;return coords.textContent=y<-.0001||y>1000.0001?'':'≈ '+degrees(lat,['с. ш.','ю. ш.'])+'  ·  '+(Math.abs(lat)>89.99997?'—':Math.abs(lon)>179.99995?'180.00°':degrees(lon,['в. д.','з. д.']));};const on=(...args)=>svg.addEventListener(...args);let hover,cursor;on('pointermove',e=>{cursor=e;if(e.buttons||hover)return;hover=requestAnimationFrame(()=>{hover=0;if(!cursor.buttons)read(cursor)});});on('pointerup',read);on('pointerdown',read);on('pointerleave',()=>{cancelAnimationFrame(hover);hover=0;coords.textContent=''});let last,previous;function update(view,unit,width,height){draw?.(view,unit,width,height);if(previous!==view)closeTip();previous=view;const cache=view.w>=900;track.style.willChange=cache?'transform':'auto';track.style.transform=cache?`translate3d(${-view.x}px,${-view.y}px,0)`:'none';const center=view.x+view.w/2;const pad=width*unit/2+Math.max(230,150*unit);const lo=Math.floor((center-pad)/2000),hi=Math.floor((center+pad)/2000);if(track.lo!==lo||track.hi!==hi){track.lo=lo;track.hi=hi;for(const[i,pair]of copies)if(i<lo||i>hi){pair.forEach(n=>n.remove());copies.delete(i);}for(let i=lo;i<=hi;i++)if(i&&!copies.has(i)){const tile=href=>makeSvg('use',{href,x:i*2000,'aria-hidden':'true'});const pair=[tile('#rid-base'),tile('#rid-sheet')];copies.set(i,pair);track.prepend(pair[0]);track.append(pair[1]);}track.querySelector('[data-band]')?.refresh();}label.move(view,unit,width,cache);axes?.(view,unit,width,height);if(last===unit)return;last=unit;lines[0].setAttribute('display',unit<.85?'inline':'none');}const features=([["sand-linlight","Пустыня Линлайт",600,401,260],["sand-kemadas","Пустыня Кемадас",662,590,260],["sand-megalitero","Пустыня Мегалитеро",1233,407,560],["sand-azar","Пустыня Азар",1378,628,260],["fire-mts","Горы Огня · Арено",436,76,260],["redhill","Горы Редхиль",519,94,260],["nordjor","Горы Нордйор",580,93,260],["frostlock","Горы Фростлок · Киро",627,118,260],["dragon-range","Хребет Дракона",734,184,260],["kapero","Горы Каперо",532,489,260],["sils","Хребет Силс",605,641,260],["monte-sirano","Горы Монте-Сирано",626,749,260],["lindon","Горы Линдон",316,851,260],["akagi-range","Хребет Акаги",1464,219,390],["highlands","Нагорье Хэйлун Цзяо",1519,260,260],["chan-bai-mts","Горы Чан-Бай",1586,448,260],["kisingo","Горы Кисинго",1005,502,260],["ulvann-mts","Горы Ульванн",1515,869,260],["well","Остров Велл",889,297,250]]).map(([id,name,x,y,focusWidth])=>({id,name,x,y,focusWidth,style:'relief',layer:'relief',type:id==='well'?'Остров':id.startsWith('sand-')?'Пустыня':'Горная система',wiki:'/rid/wiki/geography/'+(id==='well'?'ozoria':'natural-zones')+'/',minZoom:id.startsWith('sand-')?1.45:2.1}));const regions={lazaria:'nanse seromorye belomorye slate zameria keiser kantia kemadas lain kastero almaria',habo:'mirvik kandiya akagi heilun-jiao parama chan-bai melgar kairan megalitero kisingiya palimiya zelenomorye alsiya asida azariya veiros',zrizer:'stekllo vardenn mortannia orkheimm ulvann varrgvud mortein stekloriy savein',efilia:'efilia-region aelinor liorn efiriy',ozoria:'skerri argosian kandiy'};const contexts={lazaria:['Леса, равнины, горы и пустыни.','На севере прохладно и влажно, в центре умеренно, на юге есть жаркие сухие области.'],habo:['Леса, горы, нагорья и пустыни.','Холодный север, сухие жаркие области внутри материка, более влажные побережья.'],zrizer:['Леса, горы и болота Варденна.','Преимущественно прохладно и влажно, местами холодно.'],efilia:['Леса, влажные низины и горы Линдон.','Прохладный влажный морской климат.'],ozoria:['Острова, холодные воды и сезонные льды.','От прохладного Аргосиана до сурового Скерри и ледового Кандия.']};const local={vardenn:'Обширные болота и влажные низины.',lindon:'Влажные леса на нижних склонах.','efilia-region':'Леса, влажные земли и горы Линдон.',skerri:'Холодные острова и сезонные льды.',kandiy:'Полярные воды без постоянной суши.',well:'Остров в Аргосиане.',azariya:'Пустыня Азар и полуостров Азар.',megalitero:'Пустыня Мегалитеро.',kemadas:'Пустыня Кемадас.',ulvann:'Горный полуостров на холодном юге.'};const owners={well:'ozoria',lindon:'efilia','ulvann-mts':'zrizer'};for(const id of['sand-megalitero','sand-azar','akagi-range','highlands','chan-bai-mts','kisingo'])owners[id]='habo';const basins={'ocean-south':['sea-angel','sea-efilia'],'ocean-everian':['sea-kantia','sea-asida','sea-alsia'],'ocean-keiser':['sea-zameria','mortein','sea-death','sea-orc','sea-palimiya','sea-green'],'ocean-kandi':['sea-crown','sea-splintered','sea-lightblue','sea-blue','sea-white','sea-grey']};const basinOf=id=>Object.keys(basins).find(k=>basins[k].includes(id));function describe(e){const owner=regions[e.id]?e.id:owners[e.id]||(e.layer==='relief'?'lazaria':Object.keys(regions).find(k=>regions[k].split(' ').includes(e.id)));const block=contexts[owner];const parts=[];const key=basinOf(e.id);const ocean=entityData.get(key);if(ocean)parts.push(ocean.name);if(e.layer==='seas'||e.layer==='oceans')parts.push('Подсветка следует берегам. Границы в открытой воде показаны приблизительно.');else if(e.id==='well')parts.push('Здесь проходит нулевой меридиан. Точка столицы Озории не установлена.');else if(e.layer==='relief')parts.push('Видимый рельеф по Rid Map v3. Контур приблизительный.');else if(e.summary)parts.push(e.summary);if(block&&layerState.get('nature')){const nature=local[e.id]||(e.layer==='relief'?(e.type==='Пустыня'?'Песчаные и сухие земли.':'Горный рельеф.'):'');parts.push(nature||'В блоке встречаются '+block[0].toLowerCase());}if(block&&layerState.get('climate'))parts.push('Климат блока · '+block[1]);return parts.join('\n')||e.type;}function highlight(e){const area=makeSvg('g',{class:'rid-map-selection-area is-shape'});if(e.layer==='cities'){area.append(makeSvg('circle',{cx:inverseX(e.x),cy:inverse(e.y),r:4,stroke:'#ffe590',fill:'#45261d'}));}else if(regions[e.id]){area.append(makeSvg('use',{href:assetUrl('/assets/maps/rid/blocks.svg')+'#block-'+e.id,'stroke-linejoin':'round','stroke-linecap':'round'}));}else if(e.layer==='relief'){area.append(makeSvg('use',{href:assetUrl('/assets/maps/rid/relief.svg')+'#area-'+e.id,'stroke-width':2.5}));}else if(['seas','oceans'].includes(e.layer)){const y=inverse(0),height=inverse(1000)-y;const mask=makeSvg('mask',{id:'rid-wet',maskUnits:'userSpaceOnUse',x:0,y,width:2000,height});mask.append(makeSvg('rect',{width:2000,y,height,fill:'white',stroke:'none'}),makeSvg('use',{href:assetUrl('/assets/maps/rid/physical.svg')+'#land',transform:'scale(.33333333)',fill:'black',stroke:'none'}));const id=e.id.replace(/-(west|east)$/,'');if(e.layer==='oceans'){area.setAttribute('transform',transform);window.ridOceanBand(area,track,mask,makeSvg,assetUrl('/assets/maps/rid/'+id+'.png'));return area;}const soft=makeSvg('filter',{id:'rid-fade',x:'-50%',y:'-50%',width:'200%',height:'200%'});soft.append(makeSvg('feGaussianBlur',{stdDeviation:12}));const sea=makeSvg('g',{mask:'url(#rid-wet)'});const extent=makeSvg('g',{filter:'url(#rid-fade)',stroke:'none',fill:'#55e1f4',opacity:.36});extent.append(makeSvg('use',{href:assetUrl('/assets/maps/rid/seas.svg')+'#area-'+id,transform:'scale('+(1/seaScale)+')'}));sea.append(extent);area.append(mask,soft,sea);}return area;}let shapes;function geometry(file,scale){return fetch(assetUrl('/assets/maps/rid/'+file+'.svg')).then(r=>{if(!r.ok)throw Error(file);return r.text();}).then(text=>{const paths=[];for(const[,id,d]of text.matchAll(/<path id="(?:area-)?([a-z0-9-]+)"[^>]*d="([^"]+)"/g)){
        if(file!=='physical'||id==='water'||id==='land')paths.push({id,scale,shape:new Path2D(d)});
      }
      return paths;
    }).catch(()=>[]);
  }
  const tip=shell.querySelector('[data-map-tip]');
  const check=shell.querySelector('[data-map-inspect]');
  let serial=0;
  function closeTip(){serial++;if(!tip.hidden)tip.hidden=true}
  check.addEventListener('change',()=>{
    closeTip();
    if(check.checked){
      clear();
      if(svg.clientWidth<760)shell.querySelector('details').open=false;
    }
  });
  on('keydown',e=>{if(e.key==='Escape')closeTip()});
  on('pointerdown',closeTip);
  window.addEventListener('resize',closeTip);
  on('click',async e=>{
    if(!check.checked || dragged() || e.detail===0)return;
    e.stopPropagation();
    const point=mapPoint(e.clientX,e.clientY);
    if(point.y<0||point.y>1000)return;
    const request=++serial;
    const position=read(e);
    const X=wrap(point.x),pixel=toSource(X,point.y);
    const y=inverse(point.y);
    const ctx=document.createElement('canvas').getContext('2d');
    shapes ||= Promise.all([geometry('relief',3),geometry('atlas',1),geometry('seas',seaScale),geometry('physical',3),geometry('blocks',1)]);
    const [terrain,atlas,seas,physical,blocks]=await shapes;
    if([terrain,atlas,seas,physical,blocks].some(rows=>!rows.length))shapes=null;
    await ensure();
    if(request!==serial)return;
    const x=inverseX(X);
    const contains=({shape,scale})=>ctx.isPointInPath(shape,x*scale,y*scale,'evenodd');
    const name=({id})=>entityData.get(id)?.name;
    const land=pixel&&physical.some(o=>o.id==='land'&&contains(o));
    const wet=land&&physical.some(o=>o.id==='water'&&ctx.isPointInPath(o.shape,pixel.x,pixel.y,'evenodd'));
    // The faces straddling the join are continuous, extending outside [0,2000].
    const period=2000/window.ridCoordinates.sx;
    const region=atlas.find(o=>contains(o)||ctx.isPointInPath(o.shape,x+(x<1000?period:-period),y,'evenodd'));
    const block=blocks.find(contains);
    const sea=!land && seas.find(o=>o.id.startsWith('sea-')&&contains(o));
    const ocean=!land && seas.find(o=>o.id.startsWith('ocean-')&&contains(o));
    const rows=[position];
    if(physical.length)rows.push(land?(wet?'Река или озеро':'Суша'):sea&&name(sea)?name(sea)+' ≈':ocean?'':'Морская вода');
    if(physical.length&&ocean&&name(ocean))rows.push(name(ocean)+' ≈');
    if(block&&name(block))rows.push('Блок · '+name(block));
    if(region && name(region))rows.push('Регион · '+name(region));
    else if(pixel)rows.push('Регион не уточнён');
    if(land)rows.push(...terrain.filter(contains).map(name));
    for(const city of entityData.values())if(city.layer==='cities'&&Math.hypot(wrap(point.x-city.x+1000)-1000,point.y-city.y)<=2)rows.push(city.name);
    showTip(e,rows);
  },true);
  function showTip(e,rows){
    tip.textContent=rows.filter(Boolean).join('\n');
    tip.hidden=false;
    const box=shell.getBoundingClientRect();
    const edge=(p,limit,size)=>Math.max(4,Math.min(limit-size-6,p+size+14<limit?p+12:p-size-12));
    tip.style.left=edge(e.clientX-box.left,box.width,tip.offsetWidth)+'px';
    tip.style.top=edge(e.clientY-box.top,box.height,tip.offsetHeight)+'px';
  }
  function timeline(data,year){
    const years=data.publicYears;
    const toggle=shell.querySelector('[data-map-layer-toggle="cities"]');
    toggle.parentNode.hidden=!svg.querySelector('[data-map-layer="cities"]');
    if(years.length<2)return;
    const select=document.createElement('select');
    select.dataset.mapYear='';
    select.setAttribute('aria-label','Год карты');
    for(const n of years)select.add(new Option(n+' год',n,false,n===year));
    select.onchange=()=>{
      const u=new URL(location.href);
      u.searchParams.set('date',select.value);
      location.assign(u.href);
    };
    shell.querySelector('[data-map-date-status]').after(select);
  }
  function search(searchItems,q,normalizeSearch,searchResults,choose){
      const ranked = searchItems.map((entity) => {
        const name = normalizeSearch(entity.name);
        const aliases = (entity.aliases || []).map(normalizeSearch);
        let score = name === q ? 0 : name.startsWith(q) ? 1 : name.includes(q) ? 2 : aliases.some((alias) => alias.startsWith(q)) ? 3 : aliases.some((alias) => alias.includes(q)) ? 4 : 99;
        return { entity, score };
      }).filter((item) => item.score < 99).sort((a, b) => a.score - b.score || a.entity.name.localeCompare(b.entity.name, 'ru')).slice(0, 8);
      if (!ranked.length) {
        const empty = document.createElement('p');
        empty.className = 'rid-map-search-empty';
        empty.textContent = 'Ничего не найдено';
        searchResults.appendChild(empty);
        searchResults.hidden = false;
        return [];
      }
      ranked.forEach(({ entity }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'rid-map-search-result';
        const name = document.createElement('strong');
        name.textContent = entity.name;
        const type = document.createElement('span');
        type.textContent = entity.type;
        button.append(name, type);
        button.addEventListener('click', () => choose(entity));
        searchResults.appendChild(button);
      });
      searchResults.hidden = false;
      return ranked;
  }
  return {label,track,sheet,update,features,highlight,describe,timeline,search};
};
