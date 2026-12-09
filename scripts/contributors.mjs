// Count possible external authors. A maintainer must review affiliation manually.
import { pathToFileURL } from 'node:url';

export function cutoff(today) {
  const date = new Date(today);
  const month = date.getUTCMonth();
  date.setUTCFullYear(date.getUTCFullYear() - 1);
  if (date.getUTCMonth() !== month) date.setUTCDate(0);
  return date;
}

export function authors(prs, today, owner) {
  const start = cutoff(today);
  const people = new Map();
  for (const pr of prs) {
    const user = pr.user;
    if (!user || user.type !== 'User' || user.login.toLowerCase() === owner.toLowerCase()) continue;
    const merged = new Date(pr.merged_at);
    if (!pr.merged_at || !(merged >= start && merged <= today)) continue;
    if (!people.has(user.id)) people.set(user.id, { login: user.login, links: [] });
    people.get(user.id).links.push(pr.html_url);
  }
  return [...people.values()].sort((a, b) => a.login.localeCompare(b.login));
}

async function report() {
  const today = new Date();
  const prs = [];
  for (let page = 1; ; page++) {
    const url = 'https://api.github.com/repos/samarthpatil99/DawaSetu/pulls?state=closed&per_page=100&page=' + page;
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error('GitHub returned HTTP ' + response.status + '. Retry later.');
    const batch = await response.json();
    if (!Array.isArray(batch)) throw new Error('Unexpected GitHub response');
    prs.push(...batch);
    if (batch.length < 100) break;
  }
  const people = authors(prs, today, 'samarthpatil99');
  console.log('# Merged contributions');
  console.log(cutoff(today).toISOString(), 'through', today.toISOString());
  console.log('\nPossible external authors (review each person manually):', people.length);
  for (const person of people) console.log('- @' + person.login, person.links.join(' '));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  report().catch(error => { console.error('Report unavailable:', error.message); process.exitCode = 1; });
}
