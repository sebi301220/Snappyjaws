// Tap to Speak — Assistive PWA Logic (v2.3)
(function(){
  const outputBar = document.getElementById('outputBar');
  const voiceSelect = document.getElementById('voiceSelect');
  const caregiverPhoneInput = document.getElementById('caregiverPhone');
  const tiles = Array.from(document.querySelectorAll('.tile'));
  const prevBtn = document.getElementById('prevPage');
  const nextBtn = document.getElementById('nextPage');
  const dotsWrap = document.getElementById('pageDots');
  const refreshVoicesBtn = document.getElementById('refreshVoices');

  const pages = [...new Set(tiles.map(t=>t.getAttribute('data-page')))].map(n=>parseInt(n)).sort((a,b)=>a-b);
  let currentPage = parseInt(localStorage.getItem('currentPage')||pages[0]);
  function isLandscape(){ return window.matchMedia('(orientation: landscape)').matches; }
  function renderPager(){ dotsWrap.innerHTML=''; pages.forEach(p=>{ const d=document.createElement('div'); d.className='dot'+(p===currentPage?' active':''); dotsWrap.appendChild(d); }); }
  function applyPage(){ const landscape=isLandscape(); tiles.forEach(t=>{ const show = landscape || parseInt(t.getAttribute('data-page'))===currentPage; t.style.display = show ? 'flex' : 'none'; }); localStorage.setItem('currentPage', currentPage); renderPager(); }
  prevBtn.addEventListener('click', ()=>{ const idx=pages.indexOf(currentPage); currentPage = pages[(idx-1+pages.length)%pages.length]; applyPage(); });
  nextBtn.addEventListener('click', ()=>{ const idx=pages.indexOf(currentPage); currentPage = pages[(idx+1)%pages.length]; applyPage(); });
  window.addEventListener('orientationchange', applyPage); window.addEventListener('resize', applyPage);

  const settings = { bigText: JSON.parse(localStorage.getItem('bigText')||'false'), highContrast: JSON.parse(localStorage.getItem('highContrast')||'false'), phone: localStorage.getItem('caregiverPhone')||'', voiceName: localStorage.getItem('voiceName')||'' };
  document.getElementById('toggleBigText').checked = settings.bigText; document.getElementById('toggleHighContrast').checked = settings.highContrast; caregiverPhoneInput.value = settings.phone;
  if (settings.bigText) document.body.classList.add('big-text'); if (settings.highContrast) document.body.classList.add('high-contrast');

  if ('serviceWorker' in navigator) { window.addEventListener('load', () => { navigator.serviceWorker.register('./service-worker.js'); }); }

  // Robust voice handling
  let voices = [];
  function waitForVoices(timeoutMs = 3500) { return new Promise(resolve => { const start=Date.now(); function check(){ const list=speechSynthesis.getVoices(); if (list && list.length) return resolve(list); if (Date.now()-start>timeoutMs) return resolve(list); setTimeout(check,150);} check(); speechSynthesis.onvoiceschanged = () => resolve(speechSynthesis.getVoices()); }); }
  function isIOS(){ return /iPad|iPhone|iPod/.test(navigator.userAgent); }
  function choosePreferredVoice(vlist){ const byName=(n)=>vlist.find(v=>v.name===n); const contains=(s)=>vlist.find(v=>v.name && v.name.toLowerCase().includes(s.toLowerCase())); const byLang=(l)=>vlist.filter(v=>v.lang && v.lang.toLowerCase().startsWith(l.toLowerCase())); if (isIOS()) { return byName('Samantha') || byLang('en-us').find(v=>/Samantha/i.test(v.name)) || byLang('en-us')[0] || vlist[0]; } return byName('Google US English') || contains('Google US English') || byLang('en-us').find(v=>/Samantha|Zira|Allison|Aria|Jenny|Female|US/i.test(v.name)) || byLang('en-us')[0] || vlist[0]; }
  async function initVoices(){ voices = await waitForVoices(3500); voiceSelect.innerHTML=''; voices.forEach(v=>{ const opt=document.createElement('option'); opt.value=v.name; opt.textContent=`${v.name} (${v.lang})`; voiceSelect.appendChild(opt); }); const saved=localStorage.getItem('voiceName'); if (saved && voices.some(v=>v.name===saved)) { voiceSelect.value=saved; } else { const preferred=choosePreferredVoice(voices); if (preferred) voiceSelect.value=preferred.name; } localStorage.setItem('voiceName', voiceSelect.value); }
  initVoices().catch(()=>{});
  refreshVoicesBtn?.addEventListener('click', async ()=>{ await initVoices(); beep(80, 1200); });
  voiceSelect.addEventListener('change', ()=>{ localStorage.setItem('voiceName', voiceSelect.value); beep(60, 1000); });

  function beep(duration=120, frequency=880, volume=0.25){ try{ const ctx=new (window.AudioContext||window.webkitAudioContext)(); const osc=ctx.createOscillator(); const gain=ctx.createGain(); osc.type='sine'; osc.frequency.value=frequency; gain.gain.value=volume; osc.connect(gain); gain.connect(ctx.destination); osc.start(); setTimeout(()=>{ osc.stop(); ctx.close(); }, duration); }catch(e){} }
  function vibrate(pattern=[30]){ if (navigator.vibrate) navigator.vibrate(pattern); }

  async function speak(text){ outputBar.textContent=text; logTap(text); beep(); vibrate([20]); if (!('speechSynthesis' in window)) return; let chosen=voices.find(v=>v.name===voiceSelect.value); if (!chosen){ voices=await waitForVoices(2500); chosen=voices.find(v=>v.name===voiceSelect.value) || choosePreferredVoice(voices); if (chosen) localStorage.setItem('voiceName', chosen.name); } const u=new SpeechSynthesisUtterance(text); if (chosen) u.voice=chosen; u.lang='en-US'; u.rate=1; u.pitch=1; u.volume=1; try{ speechSynthesis.cancel(); speechSynthesis.speak(u); }catch(e){ setTimeout(()=>speechSynthesis.speak(u),100); } }

  tiles.forEach(btn=>{ btn.addEventListener('click', ()=>{ const phrase=btn.getAttribute('data-phrase'); speak(phrase); if (btn.id==='tile-panic'){ vibrate([60,30,60,30,120]); const phone=localStorage.getItem('caregiverPhone'); if (phone){ const tel=`tel:${phone.replace(/[^+\d]/g,'')}`; const a=document.createElement('a'); a.href=tel; a.style.display='none'; document.body.appendChild(a); a.click(); document.body.removeChild(a); } } }, {passive:true}); });

  (function(){ let t; outputBar.addEventListener('touchstart', ()=>{ t=setTimeout(openSettings,900); }, {passive:true}); outputBar.addEventListener('touchend', ()=>{ clearTimeout(t); }, {passive:true}); outputBar.addEventListener('mousedown', ()=>{ t=setTimeout(openSettings,900); }); outputBar.addEventListener('mouseup', ()=>{ clearTimeout(t); }); })();

  document.getElementById('toggleBigText').addEventListener('change', (e)=>{ document.body.classList.toggle('big-text', e.target.checked); localStorage.setItem('bigText', JSON.stringify(e.target.checked)); });
  document.getElementById('toggleHighContrast').addEventListener('change', (e)=>{ document.body.classList.toggle('high-contrast', e.target.checked); localStorage.setItem('highContrast', JSON.stringify(e.target.checked)); });
  document.getElementById('toggleFullscreen').addEventListener('click', ()=>{ const el=document.documentElement; if (!document.fullscreenElement) { el.requestFullscreen?.(); } else { document.exitFullscreen?.(); } });

  const modal=document.getElementById('settingsModal');
  const openSettings=()=>{ modal.classList.add('open'); modal.setAttribute('aria-hidden','false'); };
  const closeSettings=()=>{ modal.classList.remove('open'); modal.setAttribute('aria-hidden','true'); };
  document.getElementById('settingsBtn').addEventListener('click', openSettings);
  document.getElementById('closeSettings').addEventListener('click', closeSettings);

  document.getElementById('saveSettings').addEventListener('click', ()=>{ const phone=caregiverPhoneInput.value.trim(); localStorage.setItem('caregiverPhone', phone); localStorage.setItem('voiceName', voiceSelect.value); beep(80,1200); closeSettings(); });
  document.getElementById('testCall').addEventListener('click', ()=>{ const phone=caregiverPhoneInput.value.trim(); if (phone){ const tel=`tel:${phone.replace(/[^+\d]/g,'')}`; const a=document.createElement('a'); a.href=tel; a.style.display='none'; document.body.appendChild(a); a.click(); document.body.removeChild(a); } });

  function getLogs(){ try{ return JSON.parse(localStorage.getItem('tapLogs')||'[]'); }catch{ return []; } }
  function setLogs(arr){ localStorage.setItem('tapLogs', JSON.stringify(arr)); }
  function logTap(phrase){ const now=new Date().toISOString(); const logs=getLogs(); logs.push({time:now, phrase}); if (logs.length>500) logs.splice(0, logs.length-500); setLogs(logs); }
  function exportCSV(){ const rows=[["time_iso","phrase"]]; getLogs().forEach(l=>rows.push([l.time,l.phrase])); const csv=rows.map(r=>r.map(v=>'"'+String(v).replace('"','""')+'"').join(',')).join('\n'); const blob=new Blob([csv],{type:'text/csv'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='tap-log.csv'; a.click(); URL.revokeObjectURL(url); }
  document.getElementById('exportLog').addEventListener('click', exportCSV);
  document.getElementById('clearLog').addEventListener('click', ()=>{ setLogs([]); beep(80,800); });

  applyPage();
})();
