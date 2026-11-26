const $ = selector => document.querySelector(selector);
const gallery = $('#gallery'), viewer = $('#viewer'), fullImage = $('#full-image'), stage = $('#stage');
let works = [], visible = [], series = '全部', index = 0, zoom = 1, pan = {x:0,y:0}, drag = null, opener;
const readSetting = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch { return fallback; } };
const saveSetting = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
$('#year').textContent = new Date().getFullYear();
function render() {
  const query = $('#search').value.trim().toLowerCase();
  visible = works.filter(w => (series === '全部' || w.series === series) && `${w.title} ${w.filename} ${w.variant}`.toLowerCase().includes(query));
  gallery.replaceChildren();
  visible.forEach((work, i) => {
    const card = document.createElement('article'); card.className = 'portfolio-item';
    const button = document.createElement('button'); button.className = 'artwork-button'; button.setAttribute('aria-label', `查看 ${work.title}`);
    const img = document.createElement('img'); img.src = work.thumb; img.alt = work.title; img.width = work.width; img.height = work.height; img.loading = i < 6 ? 'eager' : 'lazy'; img.decoding = 'async';
    const overlay = document.createElement('span'); overlay.className = 'image-overlay'; overlay.textContent = '↗'; overlay.setAttribute('aria-hidden','true');
    button.append(img, overlay); button.addEventListener('click', () => openViewer(i, button));
    const caption = document.createElement('div'); caption.className = 'art-caption';
    const title = document.createElement('h3'); title.textContent = work.title;
    const label = document.createElement('small'); label.textContent = `AIGC ART${work.variant ? ' / ' + work.variant.toUpperCase() : ''}`; title.append(label);
    const resolution = document.createElement('span'); resolution.textContent = `${work.width} × ${work.height}`; caption.append(title, resolution); card.append(button, caption); gallery.append(card);
  });
  $('#result-count').textContent = `${String(visible.length).padStart(2,'0')} 件作品 / ${series === '全部' ? '全部系列' : series}`;
  $('#empty').hidden = visible.length !== 0;
  $('#random').disabled = visible.length === 0;
}
function drawImage() {
  const work = visible[index]; if (!work) return;
  const maxX = Math.max(0, (work.width * zoom - stage.clientWidth) / 2 + 40);
  const maxY = Math.max(0, (work.height * zoom - stage.clientHeight) / 2 + 40);
  pan.x = Math.max(-maxX, Math.min(maxX, pan.x)); pan.y = Math.max(-maxY, Math.min(maxY, pan.y));
  fullImage.style.width = `${work.width * zoom}px`;
  fullImage.style.transform = `translate(-50%,-50%) translate(${pan.x}px,${pan.y}px)`;
  $('#zoom-value').value = `${Math.round(zoom * 100)}%`;
  $('#zoom-out').disabled = zoom <= .05; $('#zoom-in').disabled = zoom >= 8;
}
function fit() { const w = visible[index]; if (!w) return; pan = {x:0,y:0}; zoom = Math.min((stage.clientWidth-32)/w.width,(stage.clientHeight-32)/w.height); zoom = Math.max(.05,zoom); drawImage(); }
function setZoom(value) { zoom = Math.max(.05,Math.min(8,value)); drawImage(); }
function showWork() {
  const work = visible[index]; fullImage.src = work.src; fullImage.alt = work.title;
  $('#viewer-title').textContent = work.title; $('#viewer-meta').textContent = `${work.width} × ${work.height} / ${work.series}${work.variant ? ' / ' + work.variant : ''}`;
  $('#viewer-index').textContent = `${index+1} / ${visible.length}`;
  $('#download').href = work.src; $('#download').download = work.filename; fit();
}
function openViewer(i, button) { index = i; opener = button || document.activeElement; if (!viewer.open) viewer.showModal(); showWork(); }
function closeViewer() { if (document.fullscreenElement) document.exitFullscreen().catch(()=>{}); viewer.close(); opener?.focus(); }
function navigate(step) { index = (index + step + visible.length) % visible.length; showWork(); }
$('#close').onclick = closeViewer;
viewer.addEventListener('cancel', e => { e.preventDefault(); closeViewer(); });
$('#previous').onclick = () => navigate(-1); $('#next').onclick = () => navigate(1);
$('#zoom-in').onclick = () => setZoom(zoom * 1.25); $('#zoom-out').onclick = () => setZoom(zoom / 1.25);
$('#fit').onclick = fit; $('#actual').onclick = () => { pan = {x:0,y:0}; setZoom(1); };
$('#fullscreen').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await viewer.requestFullscreen(); } catch { $('#fullscreen').textContent = '当前浏览器不支持'; } };
stage.addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.1 : 1/1.1)); }, {passive:false});
stage.addEventListener('pointerdown', e => { if (e.button !== 0) return; drag = {x:e.clientX,y:e.clientY,px:pan.x,py:pan.y}; stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => { if (!drag) return; pan = {x:drag.px+e.clientX-drag.x,y:drag.py+e.clientY-drag.y}; drawImage(); });
stage.addEventListener('pointerup', () => drag = null); stage.addEventListener('pointercancel', () => drag = null);
stage.addEventListener('dblclick', () => zoom === 1 ? fit() : (pan={x:0,y:0},setZoom(1)));
document.addEventListener('keydown', e => { if (!viewer.open) return; if (e.key === 'ArrowLeft') {e.preventDefault();navigate(-1);} if (e.key === 'ArrowRight') {e.preventDefault();navigate(1);} if (e.key === '+' || e.key === '=') setZoom(zoom*1.25); if(e.key === '-') setZoom(zoom/1.25); });
window.addEventListener('resize', () => { if(viewer.open) fit(); });
$('#random').onclick = () => { if(visible.length) openViewer(Math.floor(Math.random()*visible.length)); };
$('#about-open').onclick = () => $('#about').showModal(); $('#about-close').onclick = () => $('#about').close();
$('#about').addEventListener('click', e => { if(e.target === $('#about')) {const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();} });
$('#size').value = readSetting('gallery-size','390');
function resizeGallery() { gallery.style.setProperty('--card-width',`${$('#size').value}px`); saveSetting('gallery-size',$('#size').value); }
$('#size').addEventListener('input',resizeGallery); resizeGallery(); $('#search').addEventListener('input',render);
fetch('assets/works.json').then(r => {if(!r.ok)throw new Error('作品清单加载失败');return r.json();}).then(data => {
  works = data; $('#total-count').textContent = works.length;
  ['全部',...new Set(works.map(w=>w.series))].forEach(name => {
    const button = document.createElement('button'); button.className = `filter${name === series ? ' active' : ''}`; button.textContent = name; button.setAttribute('aria-pressed',String(name===series));
    button.onclick = () => {series=name;document.querySelectorAll('.filter').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});render();}; $('#filters').append(button);
  }); render();
}).catch(() => { $('#empty').hidden=false;$('#empty').textContent='作品暂时无法加载，请刷新页面重试。'; });
