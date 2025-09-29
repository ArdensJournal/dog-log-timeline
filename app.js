/* Simple timeline app
 - Stores entries in localStorage
 - Entry shape: {id, name, date|null, tbd:boolean, completed:boolean, createdAt}
*/

const STORAGE_KEY = 'feature_timeline_v1'

// DOM
const form = document.getElementById('feature-form')
const nameInput = document.getElementById('name')
const dateText = document.getElementById('dateText')
const dateNative = document.getElementById('dateNative')
const openCalendarBtn = document.getElementById('openCalendar')
const todayBtn = document.getElementById('todayBtn')
const clearDateBtn = document.getElementById('clearDateBtn')
const tbdInput = document.getElementById('tbd')
const completedInput = document.getElementById('completed')
const completedList = document.getElementById('completedList')
const datedList = document.getElementById('datedList')
const tbdList = document.getElementById('tbdList')
const sortDateBtn = document.getElementById('sortDateBtn')
const clearBtn = document.getElementById('clear')

let items = loadItems()
let editingId = null

// Attempt to fetch repo-hosted data file so edits via GitHub reflect on the site.
// If `data/feature_timeline.json` exists in the deployed site (committed to the repo),
// we prefer that as the canonical source so visitors can edit it on GitHub and have
// those changes appear on the page after the site rebuilds.
async function tryLoadRepoData(){
  try{
    const resp = await fetch('/data/feature_timeline.json', {cache: 'no-cache'})
    if(!resp.ok) return
    const d = await resp.json()
    if(Array.isArray(d) && d.length >= 0){
      items = d
      saveItems()
      render()
    }
  }catch(e){ /* ignore missing file or CORS */ }
}
tryLoadRepoData()

function loadItems(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  }catch(e){
    console.error('Failed to load items', e)
    return []
  }
}

function saveItems(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

// Firestore sync (optional). If you drop a `firebase-config.js` file (see firebase-config.example.js),
// the page will load Firebase SDK and set window.__FIREBASE_CONFIG_LOADED. We poll briefly and
// initialize Firestore if available. When enabled, writes mirror to collection 'feature_timeline_items'.
let useFirestore = false
let firestoreDb = null
let firestoreRetryCount = 0
let currentUser = null
function initFirestoreIfAvailable(){
  try{
    if(useFirestore) return
    if(!window.__FIREBASE_CONFIG_LOADED || !window.FIREBASE_CONFIG){
      // retry a few times in case scripts load slowly
      if(firestoreRetryCount++ < 10) setTimeout(initFirestoreIfAvailable, 300)
      return
    }
    if(typeof firebase === 'undefined' || !firebase || !firebase.initializeApp) return
    firebase.initializeApp(window.FIREBASE_CONFIG)
    firestoreDb = firebase.firestore()
  // show a small banner in the UI if firestore is active
  const banner = document.createElement('div')
  banner.id = 'sharedBanner'
  banner.style.cssText = 'padding:8px;border-radius:8px;margin-bottom:10px;background:rgba(96,165,250,0.06);color:var(--accent-2);font-size:13px'
  banner.textContent = 'Shared mode enabled. Sign in to make edits visible to the team.'
  const main = document.querySelector('.main-content')
  if(main && !document.getElementById('sharedBanner')) main.insertBefore(banner, main.firstChild)
    // initialize auth and UI hooks
    if(firebase.auth){
      firebase.auth().onAuthStateChanged(user=>{
        currentUser = user
        const signInBtn = document.getElementById('signInBtn')
        const signOutBtn = document.getElementById('signOutBtn')
        const userName = document.getElementById('userName')
        if(user){
          if(userName) userName.textContent = user.displayName || user.email
          if(signInBtn) signInBtn.style.display = 'none'
          if(signOutBtn) signOutBtn.style.display = 'inline-block'
        } else {
          if(userName) userName.textContent = ''
          if(signInBtn) signInBtn.style.display = 'inline-block'
          if(signOutBtn) signOutBtn.style.display = 'none'
        }
      })
      // wire sign-in/out click handlers
      document.addEventListener('click', (e)=>{
        if(e.target && e.target.id === 'signInBtn'){
          const provider = new firebase.auth.GoogleAuthProvider()
          firebase.auth().signInWithPopup(provider).catch(err=>console.warn('signin failed', err))
        }
        if(e.target && e.target.id === 'signOutBtn'){
          firebase.auth().signOut().catch(()=>{})
        }
      })
    }
    useFirestore = true
    const col = firestoreDb.collection('feature_timeline_items')
    // Listen for remote changes and adopt them (simple overwrite if remote has data)
    col.onSnapshot(snapshot => {
      const remote = []
      snapshot.forEach(doc => {
        const d = doc.data()
        remote.push(Object.assign({}, d, { id: doc.id }))
      })
      if(remote.length > 0){
        items = remote
        saveItems()
        render()
      }
    }, err => console.warn('Firestore snapshot error', err))
  }catch(e){
    console.warn('initFirestoreIfAvailable error', e)
  }
}

function uid(){
  return Date.now().toString(36) + Math.random().toString(36).slice(2,7)
}

function resetForm(){
  form.reset()
  dateText.disabled = false
  dateNative.disabled = false
  editingId = null
  document.getElementById('save').textContent = 'Add feature'
}

// Keep date disabled if TBD is checked
tbdInput.addEventListener('change', ()=>{
  dateText.disabled = tbdInput.checked
  dateNative.disabled = tbdInput.checked
  if(tbdInput.checked){ dateText.value = ''; dateNative.value = '' }
})

// Clear form
clearBtn.addEventListener('click', ()=> resetForm())

form.addEventListener('submit', e=>{
  e.preventDefault()
  const name = nameInput.value.trim()
  const date = parseDateInput(dateText.value) || null
  const tbd = tbdInput.checked
  const completed = completedInput.checked
  if(!name) return

  if(editingId){
    const it = items.find(x=>x.id===editingId)
    if(it){
      it.name = name
      it.date = tbd ? null : date
      it.tbd = tbd
      it.completed = completed
      it.updatedAt = new Date().toISOString()
    }
  } else {
    const newItem = {id:uid(), name, date: tbd?null:date, tbd, completed, createdAt: new Date().toISOString()}
    items.push(newItem)
    if(useFirestore && firestoreDb && currentUser){
      firestoreDb.collection('feature_timeline_items').doc(newItem.id).set(newItem).catch(err=>{console.warn('Firestore write failed', err)})
    }
    if(useFirestore && firestoreDb && !currentUser){
      // user tried to create while Firestore is enabled but not signed in
      alert('Please sign in to save changes to the shared timeline.')
    }
  }

  saveItems()
  render()
  resetForm()
})

function createListItem(item){
  const li = document.createElement('li')
  li.className = 'item fade-in'
  li.setAttribute('tabindex','-1')
  const left = document.createElement('div')
  left.style.display = 'flex'
  left.style.flexDirection = 'column'

  const title = document.createElement('div')
  title.className = 'title'
  title.textContent = item.name
  left.appendChild(title)

  const meta = document.createElement('div')
  meta.className = 'meta'
  meta.textContent = item.tbd ? 'TBD' : (item.date ? formatDisplayDate(item.date) : 'No date')
  left.appendChild(meta)

  li.appendChild(left)

  const right = document.createElement('div')
  right.style.display = 'flex'
  right.style.alignItems = 'center'
  right.style.gap = '8px'

  // badge
  const badge = document.createElement('span')
  badge.className = 'badge ' + (item.completed ? 'completed' : (item.tbd ? 'tbd' : 'date'))
  badge.textContent = item.completed ? 'Completed' : (item.tbd ? 'TBD' : (item.date ? formatDisplayDate(item.date) : ''))
  right.appendChild(badge)

  const actions = document.createElement('div')
  actions.className = 'item-actions'

  const editBtn = document.createElement('button')
  editBtn.setAttribute('type','button')
  editBtn.className = 'btn-small'
  editBtn.textContent = 'Edit'
  editBtn.addEventListener('click', ()=> startEdit(item.id))
  actions.appendChild(editBtn)

  const delBtn = document.createElement('button')
  delBtn.setAttribute('type','button')
  delBtn.className = 'btn-small danger'
  delBtn.textContent = 'Delete'
  delBtn.addEventListener('click', ()=>{ if(confirm('Delete this feature?')) deleteItem(item.id) })
  actions.appendChild(delBtn)

  const toggleBtn = document.createElement('button')
  toggleBtn.setAttribute('type','button')
  toggleBtn.className = 'btn-small'
  toggleBtn.textContent = item.completed ? 'Mark not completed' : 'Mark completed'
  toggleBtn.addEventListener('click', ()=>{ toggleCompleted(item.id) })
  actions.appendChild(toggleBtn)

  right.appendChild(actions)

  li.appendChild(right)
  return li
}

function render(){
  completedList.innerHTML = ''
  datedList.innerHTML = ''
  tbdList.innerHTML = ''

  if(items.length === 0){
    const li = document.createElement('li')
    li.textContent = 'No features yet — add one above.'
    li.style.color = '#6b7280'
    datedList.appendChild(li)
    return
  }

  // split items
  const completedItems = items.filter(x=>x.completed)
  const tbdItems = items.filter(x=>!x.completed && x.tbd)
  const datedItems = items.filter(x=>!x.completed && !x.tbd)

  // sort datedItems by date (nulls to end) according to dateSortAsc
  const compareForSort = (a,b)=>{
    const da = a.date || null
    const db = b.date || null
    if(!da && !db) return 0
    if(!da) return 1
    if(!db) return -1
    return new Date(da) - new Date(db)
  }
  if(dateSortAsc){
    datedItems.sort(compareForSort)
  } else {
    datedItems.sort((a,b)=> -compareForSort(a,b))
  }

  completedItems.forEach(it=> completedList.appendChild(createListItem(it)))
  datedItems.forEach(it=> datedList.appendChild(createListItem(it)))
  tbdItems.forEach(it=> tbdList.appendChild(createListItem(it)))

  // update counters
  const cCompleted = document.getElementById('completedCount')
  const cDated = document.getElementById('datedCount')
  const cTbd = document.getElementById('tbdCount')
  if(cCompleted) cCompleted.textContent = completedItems.length
  if(cDated) cDated.textContent = datedItems.length
  if(cTbd) cTbd.textContent = tbdItems.length
}

function compareDates(a,b){
  // a or b can be null
  if(!a && !b) return 0
  if(!a) return 1 // push nulls to end
  if(!b) return -1
  return new Date(a) - new Date(b)
}

// Display helper: turn ISO (yyyy-mm-dd) into DD/MM/YYYY
function formatDisplayDate(iso){
  if(!iso) return ''
  const dt = new Date(iso)
  if(isNaN(dt)) return iso
  const dd = String(dt.getDate()).padStart(2,'0')
  const mm = String(dt.getMonth()+1).padStart(2,'0')
  const yyyy = dt.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}
// --- Date handling (dd/mm/yyyy stored as ISO internally) ---
function parseDateInput(txt){
  if(!txt) return null
  txt = txt.trim().toLowerCase()
  if(txt === 'today'){ const d = new Date(); return d.toISOString().slice(0,10) }
  if(txt === 'tomorrow'){ const d = new Date(); d.setDate(d.getDate()+1); return d.toISOString().slice(0,10) }
  // dd/mm/yyyy
  const m = txt.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if(m){
    const dd = String(m[1]).padStart(2,'0')
    const mm = String(m[2]).padStart(2,'0')
    const yyyy = m[3]
    const iso = `${yyyy}-${mm}-${dd}`
    if(!isNaN(new Date(iso))) return iso
  }
  // try native parsing
  const parsed = new Date(txt)
  if(!isNaN(parsed)) return parsed.toISOString().slice(0,10)
  return null
}

// Auto-format as user types (insert slashes)
dateText.addEventListener('input', ()=>{
  let v = dateText.value.replace(/[^0-9]/g,'')
  if(v.length > 2) v = v.slice(0,2) + '/' + v.slice(2)
  if(v.length > 5) v = v.slice(0,5) + '/' + v.slice(5)
  dateText.value = v.slice(0,10)
  const iso = parseDateInput(dateText.value)
  if(iso){ dateText.classList.remove('invalid'); dateNative.value = iso } else { dateText.classList.add('invalid'); dateNative.value = '' }
})

// When native picker changes, reflect in text
dateNative.addEventListener('change', ()=>{
  if(dateNative.value){ dateText.value = formatDisplayDate(dateNative.value); dateText.classList.remove('invalid') } else { dateText.value = '' }
})

// Initialize flatpickr when available
let fp = null
function initFlatpickr(){
  if(typeof flatpickr === 'undefined') return
  fp = flatpickr(dateText, {
    dateFormat: 'd/m/Y',
    allowInput: true,
    altInput: false,
    onChange: function(selectedDates, dateStr){
      if(selectedDates && selectedDates[0]){
        const iso = selectedDates[0].toISOString().slice(0,10)
        dateNative.value = iso
        dateText.value = dateStr
        dateText.classList.remove('invalid')
      }
    }
  })
}

openCalendarBtn.addEventListener('click', ()=>{
  if(!fp) initFlatpickr()
  if(!fp) return
  fp.open()
})

todayBtn.addEventListener('click', ()=>{ const iso = new Date().toISOString().slice(0,10); dateNative.value = iso; dateText.value = formatDisplayDate(iso); dateText.classList.remove('invalid'); if(fp) fp.setDate(iso, true, 'Y-m-d') })
clearDateBtn.addEventListener('click', ()=>{ dateNative.value = ''; dateText.value = ''; dateText.classList.remove('invalid'); if(fp) fp.clear() })

// sort state and handler
let dateSortAsc = true
if(sortDateBtn){
  sortDateBtn.addEventListener('click', ()=>{
    dateSortAsc = !dateSortAsc
    sortDateBtn.textContent = dateSortAsc ? 'Sort by date ↓' : 'Sort by date ↑'
    render()
  })
}

// Action handlers - implement missing functions so buttons work immediately
function deleteItem(id){
  const idx = items.findIndex(x=>x.id===id)
  if(idx === -1) return
  // animate removal: add fade-out then remove
  const listNodes = document.querySelectorAll('.timeline li')
  for(const node of listNodes){
    const btn = node.querySelector('button')
    // best-effort match by text and content
  }
  items.splice(idx,1)
  saveItems()
  if(useFirestore && firestoreDb && currentUser){
    firestoreDb.collection('feature_timeline_items').doc(id).delete().catch(()=>{})
  }
  if(useFirestore && firestoreDb && !currentUser){
    alert('Please sign in to delete items from the shared timeline.')
  }
  render()
}

function startEdit(id){
  const it = items.find(x=>x.id===id)
  if(!it) return
  editingId = id
  nameInput.value = it.name
  if(it.tbd){
    tbdInput.checked = true
    dateText.disabled = true
    dateNative.disabled = true
    dateText.value = ''
    dateNative.value = ''
  } else {
    tbdInput.checked = false
    dateText.disabled = false
    dateNative.disabled = false
    dateNative.value = it.date || ''
    dateText.value = it.date ? formatDisplayDate(it.date) : ''
  }
  completedInput.checked = !!it.completed
  document.getElementById('save').textContent = 'Save changes'
  nameInput.focus()
  nameInput.select()
}

function toggleCompleted(id){
  const it = items.find(x=>x.id===id)
  if(!it) return
  it.completed = !it.completed
  it.updatedAt = new Date().toISOString()
  saveItems()
  render()
}

// expose for debugging
window._timeline = {items, save:saveItems, reload:()=>{items = loadItems(); render()}}

// Initial render on load so stored items are visible immediately
document.addEventListener('DOMContentLoaded', ()=>{
  items = loadItems()
  render()
})