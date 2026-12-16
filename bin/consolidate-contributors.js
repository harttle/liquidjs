const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const OWNER = 'harttle'
const REPO = 'liquidjs'
const ROOT = path.resolve(__dirname, '..')
const RC_PATH = path.join(ROOT, '.all-contributorsrc')
const STATE_PATH = path.join(ROOT, '.github', 'contributors-state.json')
const PR_BODY_PATH = path.join(ROOT, '.github', 'contributors-pr-body.md')
const DEFAULT_WINDOW_DAYS = 30

const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ''
const argv = process.argv.slice(2)
const DRY_RUN = argv.includes('--dry-run')
const sinceArg = readArg('--since')
const prsFileArg = readArg('--prs-file')

function readArg (name) {
  const i = argv.indexOf(name)
  return i >= 0 ? argv[i + 1] : undefined
}

function isBot (login) {
  return /\[bot\]$/i.test(login) || /(^|-)bot$/i.test(login) || login === 'allcontributors'
}

// Map a conventional-commit PR title to an all-contributors contribution type.
function contributionType (title) {
  const m = /^(\w+)(\([^)]*\))?!?:/.exec(title || '')
  const prefix = m ? m[1].toLowerCase() : ''
  if (prefix === 'docs') return 'doc'
  if (prefix === 'test') return 'test'
  return 'code'
}

function normalizeProfile (user) {
  const blog = (user.blog || '').trim()
  if (blog) return /^https?:\/\//.test(blog) ? blog : 'http://' + blog
  return user.html_url
}

async function gh (url) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'liquidjs-contributors-bot' }
  if (TOKEN) headers.Authorization = 'Bearer ' + TOKEN
  const res = await fetch(url, { headers })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`GitHub API ${res.status} for ${url}: ${body.slice(0, 300)}`)
  }
  return res.json()
}

// Return merged PRs with merged_at strictly after `since` (ISO string), oldest first.
async function fetchMergedPRs (since) {
  if (prsFileArg) {
    const items = JSON.parse(fs.readFileSync(prsFileArg, 'utf8'))
    return items
      .filter(p => p.merged_at && p.merged_at > since)
      .sort((a, b) => a.merged_at.localeCompare(b.merged_at))
  }
  const sinceDate = since.slice(0, 10)
  const out = []
  for (let page = 1; page <= 10; page++) {
    const q = encodeURIComponent(`repo:${OWNER}/${REPO} is:pr is:merged merged:>=${sinceDate}`)
    const url = `https://api.github.com/search/issues?q=${q}&sort=created&order=asc&per_page=100&page=${page}`
    const data = await gh(url)
    const items = data.items || []
    for (const it of items) {
      const mergedAt = it.pull_request && it.pull_request.merged_at
      if (!mergedAt || mergedAt <= since) continue
      out.push({ number: it.number, title: it.title, login: it.user.login, merged_at: mergedAt })
    }
    if (items.length < 100) break
  }
  return out.sort((a, b) => a.merged_at.localeCompare(b.merged_at))
}

async function main () {
  const rc = JSON.parse(fs.readFileSync(RC_PATH, 'utf8'))
  const existing = new Set(rc.contributors.map(c => c.login.toLowerCase()))

  const state = fs.existsSync(STATE_PATH)
    ? JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'))
    : {}
  const since = sinceArg ||
    state.lastProcessedMergedAt ||
    new Date(Date.now() - DEFAULT_WINDOW_DAYS * 86400000).toISOString()

  console.log(`Scanning PRs merged after ${since}`)
  const prs = await fetchMergedPRs(since)
  console.log(`Found ${prs.length} merged PR(s) in window`)

  // Group qualifying PRs by author login (preserve first-seen casing).
  const byAuthor = new Map()
  let newestMergedAt = state.lastProcessedMergedAt || null
  for (const pr of prs) {
    if (!newestMergedAt || pr.merged_at > newestMergedAt) newestMergedAt = pr.merged_at
    const login = pr.login
    if (isBot(login)) continue
    if (existing.has(login.toLowerCase())) continue
    if (!byAuthor.has(login)) byAuthor.set(login, { login, prs: [], types: new Set() })
    const entry = byAuthor.get(login)
    entry.prs.push(pr.number)
    entry.types.add(contributionType(pr.title))
  }

  const additions = [...byAuthor.values()]
  console.log(`New contributors to add: ${additions.length}`)
  for (const a of additions) {
    console.log(`  ${a.login} [${[...a.types].join(', ')}] from ${a.prs.map(n => '#' + n).join(', ')}`)
  }

  if (DRY_RUN) {
    console.log('Dry run — no files written.')
    return
  }

  if (additions.length) {
    for (const a of additions) {
      const user = await gh(`https://api.github.com/users/${a.login}`)
      rc.contributors.push({
        login: user.login,
        name: user.name || user.login,
        avatar_url: user.avatar_url,
        profile: normalizeProfile(user),
        contributions: orderTypes(a.types)
      })
      existing.add(a.login.toLowerCase())
    }
    fs.writeFileSync(RC_PATH, JSON.stringify(rc, null, 2) + '\n')
    regenerateReadme()
    fs.writeFileSync(PR_BODY_PATH, renderPrBody(additions))
  }

  if (newestMergedAt) {
    fs.writeFileSync(STATE_PATH, JSON.stringify({ lastProcessedMergedAt: newestMergedAt }, null, 2) + '\n')
  }

  // Expose a flag the workflow can branch on.
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `added=${additions.length}\n`)
  }
}

function orderTypes (set) {
  return ['code', 'doc', 'test'].filter(t => set.has(t))
}

function regenerateReadme () {
  const cliPath = require.resolve('all-contributors-cli/dist/cli.js', { paths: [ROOT] })
  execFileSync(process.execPath, [cliPath, 'generate'], { cwd: ROOT, stdio: 'inherit' })
}

function renderPrBody (additions) {
  const lines = [
    'Automated consolidation of contributors from recently merged pull requests',
    'that were not yet credited in the [all-contributors](https://allcontributors.org/) list.',
    '',
    'New contributors and the pull request(s) that qualified them:',
    ''
  ]
  for (const a of additions) {
    const refs = a.prs.map(n => '#' + n).join(', ')
    lines.push(`- @${a.login} (${orderTypes(a.types).join(', ')}) — ${refs}`)
  }
  lines.push('')
  return lines.join('\n')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
