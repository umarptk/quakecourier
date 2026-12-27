'use strict'
const $ = id=>document.getElementById(id)
let lang='en', page='receiver', rx=new Simulation.Receiver(), qc=new Simulation.Queue(), zoom=1
const t=(en,id)=>lang==='id'?id:en
const icons={
  receiver:'M3 12h4l3-9 4 18 3-9h4',
  qc:'M4 6h2m4 0h10M4 12h2m4 0h10M4 18h2m4 0h10',
  story:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
  reset:'M4 10a8 8 0 1 1 2 8M4 4v6h6',
  pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  home:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
  plus:'M12 5v14M5 12h14',
  send:'M21 3 3 10l7 3 3 8 8-18ZM10 13 21 3',
  lock:'M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3',
  check:'m4 12 5 5 11-11',arrow:'M4 12h16m-6-6 6 6-6 6',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
  layer:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  bell:'M4 17h16c-2-2-2-4-2-8a6 6 0 0 0-12 0c0 4 0 6-2 8M10 20h4',
  note:'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h4',
  down:'M4 5h16M12 8v12m-5-5 5 5 5-5'
}
function icon(key){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>'
}
function button(action,text,style='',disabled=false){
  return '<button data-do="'+action+'" class="'+style+'" '+(disabled?'disabled':'')+'>'+text+'</button>'
}
function place(e) {
  const d={S:t('South of','Selatan'),N:t('North of','Utara'),W:t('West of','Barat'),E:t('East of','Timur')}
  return d[e.dir]+' '+e.name
}
const group=i=>t('Group ','Grup ')+('ABC'[i])
const list=a=>a.map(group).join(', ')
function state(e){
  if(e.targets.includes('uncertain'))return ['hold',t('Review','Periksa')]
  if(e.alarm)return ['urgent',t('Alarm','Alarm')]
  if(e.targets.every(s=>s==='verified'))return ['ok',t('Verified','Terverifikasi')]
  if(e.targets.includes('verified'))return ['partial',t('Partial','Sebagian')]
  return ['wait',t('Unsent','Belum dikirim')]
}
function drawShell(){
  document.documentElement.lang=lang
  document.title='QuakeCourier · '+t('Earthquake Information Dissemination System','Sistem Diseminasi Informasi Gempa')
  const pages={
    receiver:[t('Receiver','Receiver'),t('Receiver console','Konsol Receiver'),t('Review earthquake alerts and simulate delivery to local groups.','Periksa gempa dan simulasikan pengiriman ke grup lokal.')],
    qc:[t('QC lab','Lab QC'),t('Quality control lab','Lab kendali mutu'),t('Keep new events moving while older ones get a turn.','Dahulukan event baru sambil memberi giliran pada event lama.')],
    story:[t('Case study','Studi kasus'),t('Inside QuakeCourier','Di balik QuakeCourier'),t('Engineering a reliable path from detection to a verified bulletin.','Merancang alur dari deteksi hingga buletin terverifikasi.')]
  }
  $('pages').innerHTML=Object.entries(pages).map(([key,[label]])=>button(key,icon(key)+label)).join('')
  $('pages').querySelector('[data-do="'+page+'"]').setAttribute('aria-current','page')
  $('offline').textContent=t('Offline demo','Demo offline')
  for(const key of ['en','id'])$(key).setAttribute('aria-pressed',key===lang)
  $('heading').textContent=pages[page][1]
  $('lead').textContent=pages[page][2]
  $('foot').textContent=t('Fictional events and geography · No external delivery','Event dan geografi rekaan · Tanpa pengiriman nyata')
  for (const key in pages)$(key).hidden=page!==key
  $('actions').innerHTML=(page==='story'?'':button('reset',icon('reset')+t('Reset','Ulangi'),'plain'))+
    (page==='receiver'?button('arrive',icon('plus')+t('Simulate event','Simulasi event'),'primary'):
    page==='story'?button('receiver',t('Try the demo','Coba demo')+icon('arrow'),'primary'):'')
  if(page==='receiver')receiver()
  if(page==='qc')lab()
  if(page==='story')story()
}
function receiver(){
  const e=rx.selected
  $('alert').innerHTML=rx.alarms?'<div>'+icon('bell')+'<strong>'+rx.alarms+' '+t(rx.alarms===1?'active alert':'active alerts','alarm aktif')+'</strong> · '+t('Preview locked to ','Preview terkunci pada ')+e.id+'</div>'+button('stop',t('Stop all alarms','Stop semua alarm')):''
  $('eventsTitle').innerHTML=icon('receiver')+t('Event queue','Antrean event')
  $('count').textContent=rx.visible.length
  $('events').innerHTML=rx.visible.map(item=>{
    const [type,status]=state(item)
    return button(item.id,'<span class="mag '+(item.magnitude>=4?'strong':'')+'">'+item.magnitude.toFixed(1)+'</span><span class="event"><b>'+place(item)+'</b><small>'+item.time+' · '+item.depth+' km</small></span><span class="chip '+type+'">'+status+'</span>',item===e?'selected':'',!!rx.pending)
  }).join('')
  const selected=$('events').querySelector('.selected')
  if(selected)selected.setAttribute('aria-current','true')
  $('mapLabel').innerHTML=icon('layer')+t('Synthetic terrain','Peta sintetis')
  $('map').setAttribute('aria-label',t('Simulated epicenter','Episenter simulasi')+' · '+place(e)+' · M '+e.magnitude.toFixed(1))
  for(const [key,title] of [['plus',t('Zoom in','Perbesar')],['minus',t('Zoom out','Perkecil')],['home',t('Reset zoom','Ukuran awal')]]){
    $(key).title=title
    $(key).setAttribute('aria-label',title)
  }
  $('home').innerHTML=icon('home')
  $('plus').disabled=zoom>=2.5
  $('minus').disabled=zoom<=1
  const stat=(label,value)=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>'
  $('summary').innerHTML='<div class="place">'+icon('pin')+'<div><strong>'+place(e)+'</strong><small>'+e.id+' · '+t('Simulated','Simulasi')+'</small></div></div>'+
    stat(t('Magnitude','Magnitudo'),'M '+e.magnitude.toFixed(1))+stat(t('Depth','Kedalaman'),e.depth+' km')+stat(t('Origin · UTC','Asal · UTC'),e.time)
  $('bulletinTitle').innerHTML=icon('note')+t('Bulletin preview','Preview buletin')
  $('eventCode').textContent=e.id
  $('caption').textContent=t('[SIMULATION] Earthquake','[SIMULASI] Gempa')+' M'+e.magnitude.toFixed(1)+' · '+e.time+' UTC · '+place(e)+' · '+t('Depth ','Kedalaman ')+e.depth+' km.'
  $('extra').innerHTML=icon('lock')+t('Map and bulletin stay together when new events arrive.','Peta dan buletin tetap terkunci saat event baru masuk.')
  $('sendTitle').innerHTML=icon('send')+t('Simulated delivery','Simulasi pengiriman')
  $('logTitle').innerHTML=icon('clock')+t('Session history','Riwayat sesi')
  const logNames={loaded:t('Demo ready','Demo siap'),new:t('New alert','Alarm baru'),silent:t('All alarms stopped','Semua alarm berhenti'),sent:t('Delivery verified','Pengiriman terverifikasi'),missing:t('Receipt missing','Bukti hilang'),recovered:t('Receipt found without resending','Bukti ditemukan tanpa kirim ulang')}
  $('activity').innerHTML=rx.log.map(([action,key,indices])=>'<li><span class="code">'+key+'</span> '+logNames[action]+(indices?.length?' · '+list(action==='missing'?indices.slice(0,1):indices):'')+'</li>').join('')
  delivery(e)
  Terrain.draw(e,zoom,lang==='id')
}
function delivery(e) {
  const labels={ready:t('Unsent','Belum dikirim'),verified:t('Verified','Terverifikasi'),uncertain:t('Review','Periksa')}
  const status=e.targets.map((s,i)=>'<span class="target '+s+'">'+group(i)+'<b>'+labels[s]+'</b></span>').join('')
  let html='<div class="targets">'+status+'</div>'
  if(rx.pending){
    const p=rx.pending
    html+='<p><b>'+e.id+' · M '+e.magnitude.toFixed(1)+'</b><br>'+list(p.eligible)+'</p>'+
      '<div class="row">'+button('cancel',t('Cancel','Batal'))+button('confirm',t('Confirm simulation','Konfirmasi simulasi'),'primary')+'</div>'
  } else {
    const review=e.targets.indexOf('uncertain')
    if(review>=0)html+='<p>'+t('No receipt. Resend blocked.','Bukti belum ada. Kirim ulang diblokir.')+'</p>'+button('recover',t('Simulate late ACK','Simulasi ACK susulan')+' · '+group(review),'wide')
    if(e.targets.includes('ready')){
      html+='<div class="row">'+[2,3].map(size=>{
        const names=e.targets.map((s,i)=>s==='ready'&&i<size?'ABC'[i]:null).filter(Boolean)
        return names.length?button('route'+size,t('Preview ','Tinjau ')+names.join(' + '),'primary'):''
      }).filter((v,i,a)=>a.indexOf(v)===i).join('')+'</div>'+
        '<label><input id="loss" type="checkbox" '+(rx.missing?'checked':'')+'>'+t('Simulate a lost receipt (ACK)','Simulasi kehilangan bukti (ACK)')+'</label>'
    }else if(review===-1)html+='<p class="success">'+icon('check')+t('All destinations verified','Semua tujuan terverifikasi')+'</p>'
  }
  $('delivery').innerHTML=html
}

function lab(){
  const next=qc.next
  const jobs=qc.jobs.map(j=>{
    const [style,label]=j.done?['ok',t('Passed','Lulus')]:j.due>qc.time?['hold',t('Retry in 30 s','Ulang 30 dtk lagi')]:
      next.includes(j)?['partial',t('Next batch','Giliran berikut')]:['wait',t('Waiting','Menunggu')]
    return '<div class="job"><strong>QC-0'+j.id+'</strong><span class="chip '+style+'">'+label+'</span></div>'
  }).join('')
  $('qc').innerHTML='<section class="panel inset"><h2>'+icon('qc')+qc.jobs.filter(j=>j.done).length+' / 8 · '+qc.time+' s</h2><p>'+
    t('Each round takes the three newest available jobs and the oldest remaining job. QC-07 fails once. Run two batches, advance the clock, then retry.',
      'Tiap putaran mengambil tiga tugas terbaru yang siap dan satu tugas tersisa paling lama. QC-07 gagal sekali. Jalankan dua putaran, majukan waktu, lalu coba lagi.')+
    '</p><div class="jobs">'+jobs+'</div><div class="row">'+button('run',qc.complete?t('Complete','Selesai'):t('Run batch','Proses antrean'),'primary',!next.length)+
    button('tick',t('Advance 30 s','Maju 30 detik'),'',!qc.waiting)+'</div><p>'+(qc.complete?t('Queue clear. Other rollback checks still apply.','Antrean kosong. Syarat rollback lainnya tetap perlu diperiksa.'):t('Rollback on hold while jobs or retries remain.','Rollback ditahan selama masih ada tugas atau percobaan ulang.'))+'</p></section><ol class="panel">'+
    qc.history.map(h=>'<li>'+h.time+' s · '+t('Passed ','Lulus ')+h.passed.join(', ')+(h.retry?t(' · 7 deferred',' · 7 ditunda'):'')+'</li>').join('')+'</ol>'
}
function story(){
  const sections=[
    [t('From detection to review','Dari deteksi ke tinjauan'),
     t('The listener queues a map and a bulletin for the same event. The receiver acknowledges their transfer. This receipt says nothing about delivery to a group.',
       'Listener mengantrekan peta dan buletin untuk event yang sama. Receiver mengonfirmasi penerimaan data. Bukti transfer ini belum membuktikan pengiriman ke grup.')],
    [t('Keep the right map','Jaga kecocokan peta'),
     t('Preview A + B, then simulate a new event. Stop all alarms and check the event ID before confirming. The new alert stays unsent. Acknowledging an alarm never counts as a delivery.',
       'Tinjau A + B, lalu simulasikan event baru. Stop semua alarm dan periksa ID sebelum konfirmasi. Event baru tetap belum dikirim. Menghentikan alarm tidak menandai pengiriman.')],
    [t('When a receipt goes missing','Saat bukti hilang'),
     t('Reset the receiver, enable lost ACK and confirm A + B. Only C remains eligible. Simulate a late ACK to verify A without sending twice.',
       'Ulangi simulasi Receiver, aktifkan kehilangan ACK dan konfirmasi A + B. Hanya C yang masih bisa dipilih. Simulasikan ACK susulan untuk memverifikasi A tanpa kirim ulang.')],
    [t('Give older work a turn','Beri giliran untuk tugas lama'),
     t('In the QC lab, job 1 runs alongside job 8. Reserving a place for older work costs one slot for recent jobs but prevents a constant stream of arrivals from starving the queue.',
       'Di Lab QC, tugas 1 diproses bersama tugas 8. Satu slot untuk tugas lama mengurangi kapasitas tugas baru, tetapi memastikan tugas lama tetap diproses saat event terus masuk.')]
  ]
  $('story').innerHTML='<section class="panel inset intro"><h2>Python · Qt · SQLite · GMT · Selenium · systemd</h2><p>'+
    t('These tools support the original system. This independent browser model uses JavaScript, Canvas and fictional data. It has no live connection or audio.',
      'Teknologi ini digunakan pada sistem asli. Model browser mandiri ini memakai JavaScript, Canvas dan data rekaan, tanpa koneksi langsung atau suara.')+'</p></section><div class="cards">'+
    sections.map(([title,body],i)=>'<section class="panel inset"><small>0'+(i+1)+'</small><h2>'+title+'</h2><p>'+body+'</p></section>').join('')+'</div>'
}
document.addEventListener('change',e=>{if(e.target.id==='loss')rx.missing=e.target.checked})
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  const a=b.dataset.do||b.id
  if(['en','id'].includes(a))lang=a
  else if(['receiver','qc','story'].includes(a))page=a
  else if(a==='reset'){
    if(page==='qc')qc=new Simulation.Queue()
    else {rx=new Simulation.Receiver();zoom=1}
  }else if(a==='arrive'){rx.arrive();$('events').scrollTop=0}
  else if(a==='stop')rx.silence()
  else if(a.startsWith('SIM-')&&rx.select(a))zoom=1
  else if(a==='plus')zoom=Math.min(2.5,zoom+.5)
  else if(a==='minus')zoom=Math.max(1,zoom-.5)
  else if(a==='home')zoom=1
  else if(a.startsWith('route'))rx.begin(Number(a.slice(-1)))
  else if(a==='cancel')rx.cancel()
  else if(a==='confirm')rx.confirm()
  else if(a==='recover')rx.reconcile(rx.selected.targets.indexOf('uncertain'))
  else if(a==='run')qc.run()
  else if(a==='tick')qc.advance()
  drawShell()
  if(!b.isConnected)document.querySelector('[data-do="'+a+'"]')?.focus({preventScroll:true})
})
drawShell()
new ResizeObserver(()=>{if(page==='receiver')Terrain.draw(rx.selected,zoom,lang==='id')}).observe($('atlas'))
