'use strict'
// This teaching model has no transport. Each new instance is an isolated session.
const Simulation = (() => {
  const places = [
    ['Selara', .49, .60, 4.6, 18, 'S'],
    ['Nuvora', .77, .34, 3.2, 32, 'N'],
    ['Velari', .23, .74, 3.8, 24, 'E'],
    ['Merava', .84, .7, 2.9, 12, 'W'],
    ['Orenda', .32, .21, 3.5, 45, 'N'],
    ['Selara', .63, .27, 5.1, 21, 'E'],
    ['Velari', .15, .42, 3.1, 14, 'N'],
    ['Nuvora', .9, .5, 4.2, 35, 'S']
  ]
  const pad = n => String(n).padStart(2,'0')
  function event(id, seconds, place) {
    const [name,x,y,magnitude,depth,dir] = places[place % places.length]
    const time = [Math.floor(seconds/3600)%24, Math.floor(seconds/60)%60, seconds%60].map(pad).join(':')
    return {id:'SIM-'+String(id).padStart(3,'0'), name, time, x,y,magnitude,depth,dir,
      targets:['ready','ready','ready'], alarm:false}
  }
  class Receiver {
    constructor() {
      this.seconds = 10*3600 + 42*60 + 18
      this.events = [0, 294, 843, 1722, 2186].map((dt,i) => event(5-i,this.seconds-dt,i))
      this.events[1].targets = ['verified','verified','ready']
      this.events[3].targets = ['verified','verified','verified']
      this.selected = this.events[0]
      this.missing = false
      this.pending = null
      this.log = [['loaded', 'SIM-005']]
    }
    record(action,e,targets=[]) {
      this.log.unshift([action,e.id,targets])
      this.log.length = Math.min(12,this.log.length)
    }
    get visible() { return this.events.slice(0,10) }
    get alarms() { return this.events.filter(e=>e.alarm).length }
    arrive() {
      this.seconds += 15
      const next = event(this.events.length+1,this.seconds,this.events.length)
      next.alarm = true
      this.events.unshift(next)
      this.record('new',next)
    }
    silence() {
      this.events.forEach(e=>{e.alarm=false})
      this.record('silent',this.selected)
    }
    select(id) {
      const item = this.visible.find(e=>e.id===id)
      if (!item || this.pending) return false
      this.selected = item
      return true
    }
    begin(size) {
      if (this.pending || ![2,3].includes(size)) return false
      const e = this.selected
      const eligible = [0,1,2].slice(0,size).filter(i=>e.targets[i]==='ready')
      if (!eligible.length) return false
      this.pending = {event:e, eligible, missing:this.missing}
      return true
    }
    cancel() { this.pending=null }
    confirm() {
      const p = this.pending
      if (!p || p.event!==this.selected || p.eligible.some(i=>p.event.targets[i]!=='ready')) return false
      this.cancel()
      p.eligible.forEach((i,n)=>{p.event.targets[i] = p.missing && !n ? 'uncertain' : 'verified'})
      p.event.alarm = false
      this.missing = false
      this.record(p.missing?'missing':'sent', p.event,p.eligible)
      return true
    }
    reconcile(i) {
      if (this.pending || this.selected.targets[i]!=='uncertain') return false
      this.selected.targets[i]='verified'
      this.record('recovered',this.selected,[i])
      return true
    }
  }

  // Each round reserves a slot for the oldest eligible job.
  class Queue {
    constructor() {
      this.time=0
      this.jobs=Array.from({length:8},(_,i)=>({id:8-i,attempt:0,due:0,done:false}))
      this.history=[]
    }
    get next() {
      const ready=this.jobs.filter(j=>!j.done && j.due<=this.time)
      return ready.length>3 ? [...ready.slice(0,3),ready[ready.length-1]] : ready
    }
    get waiting() { return this.jobs.some(j=>j.due>this.time) }
    get complete() { return this.jobs.every(j=>j.done) }
    run() {
      const batch=this.next
      if (!batch.length) return
      const passed=[]
      let retry=false
      for (const j of batch) {
        j.attempt++
        if (j.id===7 && j.attempt===1) {
          j.due=this.time+30
          retry=true
        } else {
          j.done=true
          passed.push(j.id)
        }
      }
      this.history.unshift({time:this.time,passed,retry})
    }
    advance() { if (this.waiting) this.time+=30 }
  }
  return {Receiver,Queue}
})()
if (typeof module!=='undefined') module.exports=Simulation
