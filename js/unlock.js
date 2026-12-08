import { deriveKey, decrypt } from './vault.js'
import { startSync } from './sync.js?v=1796710794'

const IDLE_LOCK_MINUTES = 15
const form = document.getElementById('lock-form')
const pw = document.getElementById('pw')
const err = document.getElementById('lock-error')
const submit = document.getElementById('lock-submit')

form.addEventListener('submit', async e => {
  e.preventDefault()
  err.textContent = ''
  if (!pw.value.trim()) { err.textContent = 'Enter your passphrase.'; return }
  submit.disabled = true; submit.textContent = 'Unlocking…'
  try {
    const res = await fetch('data/vault.json', { cache: 'no-store' })
    if (!res.ok) throw new Error('load')
    const vault = await res.json()
    const key = await deriveKey(pw.value, vault.kdf)
    let data
    try { data = await decrypt(key, vault) } catch { throw new Error('pass') }
    pw.value = ''
    document.getElementById('screen-lock').hidden = true
    document.getElementById('screen-main').hidden = false
    window.startDirectory(data)
    startSync(key)
    startIdleLock()
  } catch (x) {
    err.textContent = x.message === 'pass' ? 'Wrong passphrase.' : 'Could not load the vault. Try again.'
  } finally {
    submit.disabled = false; submit.textContent = 'Unlock'
  }
})

document.getElementById('lockbtn').addEventListener('click', () => location.reload())

function startIdleLock() {
  let t
  const reset = () => { clearTimeout(t); t = setTimeout(() => location.reload(), IDLE_LOCK_MINUTES * 60000) }
  for (const ev of ['mousemove', 'keydown', 'scroll', 'click', 'touchstart']) addEventListener(ev, reset, { passive: true })
  reset()
}
