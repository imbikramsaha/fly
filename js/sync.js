// Cross-device sync of "Email sent" / "LinkedIn sent" ticks.
// Progress lives encrypted (same key as the vault) in data/progress.json on the
// "progress" branch of this repo, so saving never triggers a Pages rebuild.
// Writing needs a fine-grained GitHub token; it is stored encrypted in
// data/sync-token.json, so it only has to be entered once, on any device.
import { encrypt, decrypt } from './vault.js'

const REPO = 'imbikramsaha/fly'
const API = `https://api.github.com/repos/${REPO}/contents`
const BRANCH = 'progress'
const MIGRATED = 'ycSyncMigrated'

let key, token, sha = null, pending = [], timer = null, busy = false

const b64 = s => btoa(unescape(encodeURIComponent(s)))
const unb64 = s => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))))

function status(text, kind = '') {
  const el = document.getElementById('syncst')
  if (el) { el.textContent = text; el.className = 'syncst ' + kind }
  const btn = document.getElementById('syncsetup')
  if (btn) btn.hidden = kind !== 'off'
}

async function gh(path, opts = {}) {
  return fetch(`${API}/${path}`, {
    ...opts,
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', ...(opts.headers || {}) },
  })
}

async function pull() {
  const r = await gh(`data/progress.json?ref=${BRANCH}&t=${Date.now()}`)
  if (r.status === 404) { sha = null; return {} }
  if (!r.ok) throw new Error('pull ' + r.status)
  const j = await r.json()
  sha = j.sha
  return decrypt(key, JSON.parse(unb64(j.content)))
}

function apply(state, ops) {
  for (const { u, k, v } of ops) {
    const s = state[u] || {}
    if (v) s[k] = v; else delete s[k]
    if (Object.keys(s).length) state[u] = s; else delete state[u]
  }
  return state
}

async function flush() {
  if (busy || !pending.length) return
  busy = true
  status('Saving…', 'busy')
  const ops = pending.slice()
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const state = apply(await pull(), ops)
      const body = { format: 'fly-progress', version: 1, ...(await encrypt(key, state)) }
      const r = await gh('data/progress.json', {
        method: 'PUT',
        body: JSON.stringify({ message: 'Update progress', content: b64(JSON.stringify(body)), branch: BRANCH, ...(sha ? { sha } : {}) }),
      })
      if (r.ok) {
        sha = (await r.json()).content.sha
        pending = pending.slice(ops.length)
        window.setSent(state)
        status('Synced across devices', 'ok')
        break
      }
      if (r.status !== 409 && r.status !== 422) throw new Error('push ' + r.status)
    }
  } catch (e) {
    console.error(e)
    status('Not saved yet, will retry', 'err')
    setTimeout(flush, 5000)
  } finally {
    busy = false
    if (pending.length && !timer) flush()
  }
}

function queue(u, k, v) {
  pending.push({ u, k, v })
  if (!token) return
  clearTimeout(timer)
  timer = setTimeout(() => { timer = null; flush() }, 800)
}

async function refresh() {
  if (!token || busy || pending.length) return
  try { window.setSent(await pull()); status('Synced across devices', 'ok') }
  catch (e) { console.error(e); status('Offline, showing last saved ticks', 'err') }
}

async function begin() {
  const remote = await pull()
  // One-time: carry over ticks this browser had before sync existed.
  if (!localStorage.getItem(MIGRATED)) {
    for (const [u, s] of Object.entries(window.getSent()))
      for (const [k, v] of Object.entries(s))
        if (!(remote[u] || {})[k]) pending.push({ u, k, v })
    localStorage.setItem(MIGRATED, '1')
  }
  window.setSent(remote)
  status('Synced across devices', 'ok')
  if (pending.length) flush()
  setInterval(refresh, 60000)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
}

async function loadToken() {
  const r = await fetch(`data/sync-token.json?t=${Date.now()}`, { cache: 'no-store' })
  if (!r.ok) return null
  try { return await decrypt(key, await r.json()) } catch { return null }
}

async function setup() {
  const t = (prompt('Paste the GitHub token for fly sync (starts with github_pat_):') || '').trim()
  if (!t) return
  token = t
  status('Checking token…', 'busy')
  try {
    const probe = await gh(`README.md`)
    if (!probe.ok) throw new Error('bad token')
    const enc = await encrypt(key, t)
    const cur = await gh('data/sync-token.json')
    const curSha = cur.ok ? (await cur.json()).sha : undefined
    const r = await gh('data/sync-token.json', {
      method: 'PUT',
      body: JSON.stringify({ message: 'Store encrypted sync token', content: b64(JSON.stringify(enc)), ...(curSha ? { sha: curSha } : {}) }),
    })
    if (!r.ok) throw new Error('token cannot write (' + r.status + ')')
    await begin()
  } catch (e) {
    console.error(e)
    token = null
    status('Token did not work: ' + e.message, 'off')
  }
}

export async function startSync(k) {
  key = k
  window.onSentChange = queue
  document.getElementById('syncsetup').onclick = setup
  status('Connecting…', 'busy')
  try {
    token = await loadToken()
    if (!token) { status('Sync is off: ticks stay in this browser only', 'off'); return }
    await begin()
  } catch (e) {
    console.error(e)
    status('Could not reach GitHub, showing last saved ticks', 'err')
    setInterval(refresh, 60000)
  }
}
