const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const OWNER = 'harttle'
const REPO = 'liquidjs'
const ROOT = path.resolve(__dirname, '..')
const RC_PATH = path.join(ROOT, '.all-contributorsrc')
const PR_BODY_PATH = path.join(ROOT, '.github', 'contributors-pr-body.md')
const DEFAULT_WINDOW_DAYS = 30

const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ''
const argv = process.argv.slice(2)
const DRY_RUN = argv.includes('--dry-run')
const sinceShaArg = readArg('--since')
const prsFileArg = readArg('--prs-file')

function readArg (name) {
  const i = argv.indexOf(name)
  return i >= 0 ? argv[i + 1] : undefined
}

function git (args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim()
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

function resolveSinceSha (stored) {
  if (sinceShaArg) return git(['rev-parse', '--verify', sinceShaArg])
  if (stored) return git(['rev-parse', '--verify', stored])
  const before = new Date(Date.now() - DEFAULT_WINDOW_DAYS * 86400000).toISOString()
  const sha = git(['rev-list', '-n', '1', `--before=${before}`, 'HEAD'])
  if (!sha) throw new Error(`No commit found before ${before}`)
  return sha
}

// Collect merged PR numbers introduced on first-parent history after `sinceSha`.
function collectPrNumbersSince (sinceSha) {
  const log = git(['log', '--first-parent', `${sinceSha}..HEAD`, '--format=%H %s'])
  if (!log) return []
  const numbers = new Set()
  for (const line of log.split('\n')) {
    const m = /\(#(\d+)\)\s*$/.exec(line)
    if (m) numbers.add(Number(m[1]))
  }
  return [...numbers]
}

async function fetchMergedPRs (sinceSha) {
  if (prsFileArg) {
    return JSON.parse(fs.readFileSync(prsFileArg, 'utf8'))
      .filter(p => p.merged_at)
      .sort((a, b) => a.merged_at.localeCompare(b.merged_at))
  }

  const numbers = collectPrNumbersSince(sinceSha)
  const out = []
  for (const number of numbers) {
    const pr = await gh(`https://api.github.com/repos/${OWNER}/${REPO}/pulls/${number}`)
    if (!pr.merged_at || !pr.user) continue
    out.push({
      number: pr.number,
      title: pr.title,
      login: pr.user.login,
      merged_at: pr.merged_at
    })
  }
  return out.sort((a, b) => a.merged_at.localeCompare(b.merged_at))
}

async function main () {
  const rc = JSON.parse(fs.readFileSync(RC_PATH, 'utf8'))
  const existing = new Set(rc.contributors.map(c => c.login.toLowerCase()))
  const headSha = git(['rev-parse', 'HEAD'])
  const sinceSha = resolveSinceSha(rc.lastProcessedSha)

  console.log(`Scanning PRs merged after ${sinceSha} (HEAD ${headSha})`)
  const prs = await fetchMergedPRs(sinceSha)
  console.log(`Found ${prs.length} merged PR(s) in window`)

  // Group qualifying PRs by author login (preserve first-seen casing).
  const byAuthor = new Map()
  for (const pr of prs) {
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
    regenerateReadme()
    fs.writeFileSync(PR_BODY_PATH, renderPrBody(additions))
  }

  // Advance the cursor to the tip we scanned, even when nobody new was added.
  rc.lastProcessedSha = headSha
  delete rc.lastProcessedMergedAt

  if (additions.length || headSha !== sinceSha) {
    fs.writeFileSync(RC_PATH, JSON.stringify(rc, null, 2) + '\n')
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
  // all-contributors-cli@6 appends "?s=" even when avatar_url already has "?v=4".
  const readmePath = path.join(ROOT, 'README.md')
  const readme = fs.readFileSync(readmePath, 'utf8')
  const fixed = readme
    .replace(/(\?v=\d+)\?s=(\d+)/g, '$1&size=$2')
    .replace(/width="(\d+)px;"/g, 'width="$1px" height="$1px"')
  if (fixed !== readme) fs.writeFileSync(readmePath, fixed)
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
