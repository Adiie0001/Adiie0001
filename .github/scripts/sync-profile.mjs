import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const readmePath = path.join(repoRoot, 'README.md');
const svgOutPath = path.join(repoRoot, 'assets', 'top-langs.svg');

const USERNAME = 'Adiie0001';
const START_DATE = '2022-12-01T00:00:00Z';

const LANG_COLORS = {
  'C#': '#178600',
  'JavaScript': '#f1e05a',
  'HTML': '#e34c26',
  'CSS': '#563d7c',
  'Dockerfile': '#384d54',
  'TypeScript': '#3178c6',
  'PowerShell': '#012456',
  'Python': '#3572A5',
  'Shell': '#89e051',
};

function computeDynamicExperience(startDateStr = START_DATE, asOfDate = new Date()) {
  const start = new Date(startDateStr);
  const now = new Date(asOfDate);
  let totalMonths =
    (now.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (now.getUTCMonth() - start.getUTCMonth());
  if (now.getUTCDate() < start.getUTCDate()) totalMonths -= 1;
  totalMonths = Math.max(0, totalMonths);
  const yearsInt = Math.floor(totalMonths / 12);
  const remainingMonths = totalMonths % 12;
  const decimalFloored = (Math.floor((totalMonths / 12) * 10) / 10).toFixed(1);
  return { totalMonths, yearsInt, remainingMonths, decimalFloored };
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function fetchJson(url) {
  const headers = {
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'Adiie0001-Profile-Sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API ${url} failed: HTTP ${res.status}`);
  }
  return res.json();
}

async function aggregatePublicLanguages() {
  const repos = await fetchJson(`https://api.github.com/users/${USERNAME}/repos?per_page=100&type=owner`);
  const totals = new Map();
  let repoCount = 0;

  for (const repo of repos) {
    if (repo.fork || repo.private) continue;
    const langs = await fetchJson(repo.languages_url);
    const entries = Object.entries(langs);
    if (entries.length > 0) repoCount += 1;
    for (const [lang, bytes] of entries) {
      totals.set(lang, (totals.get(lang) || 0) + Number(bytes));
    }
  }

  const grandTotal = Array.from(totals.values()).reduce((sum, v) => sum + v, 0);
  if (grandTotal === 0) {
    throw new Error('Zero language bytes returned from GitHub API');
  }

  const sorted = Array.from(totals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, bytes]) => ({
      name,
      bytes,
      pct: (bytes / grandTotal) * 100,
      color: LANG_COLORS[name] || '#7aa2f7',
    }));

  return { langs: sorted, repoCount, totalKB: Math.round(grandTotal / 1024) };
}

function renderTopLangsSvg({ langs, repoCount, totalKB }) {
  const width = 340;
  const height = 165;
  const barX = 24;
  const barW = width - 48;
  const barY = 52;
  const barH = 9;

  // Compute proportional bar segments that never overshoot barW even with min visual width
  const rawWidths = langs.map((l) => Math.max(3, (l.pct / 100) * barW));
  const rawSum = rawWidths.reduce((s, w) => s + w, 0);
  let offset = 0;
  const barSegments = langs
    .map((l, idx) => {
      const segW = idx === langs.length - 1 ? Math.max(0, barW - offset) : (rawWidths[idx] / rawSum) * barW;
      const rect = `<rect x="${(barX + offset).toFixed(2)}" y="${barY}" width="${segW.toFixed(2)}" height="${barH}" fill="${l.color}"/>`;
      offset += segW;
      return rect;
    })
    .join('\n    ');

  // 2-column compact legend (TokyoNight palette matching streak-stats)
  const legendItems = langs
    .map((l, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 24 + col * 155;
      const y = 84 + row * 24;
      return `<g transform="translate(${x}, ${y})">
      <circle cx="5" cy="5" r="5" fill="${l.color}"/>
      <text x="16" y="9" fill="#a9b1d6" font-family="'Segoe UI', Ubuntu, Sans-Serif" font-size="11.5" font-weight="600">${escapeXml(l.name)} ${l.pct.toFixed(1)}%</text>
    </g>`;
    })
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Most Used Languages">
  <defs>
    <clipPath id="progress-clip">
      <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="4.5" ry="4.5"/>
    </clipPath>
  </defs>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="6" fill="#1a1b27" stroke="#292e42"/>
  <text x="24" y="34" fill="#70a5fd" font-family="'Segoe UI', Ubuntu, Sans-Serif" font-size="15" font-weight="700">Most Used Languages</text>
  <text x="${width - 24}" y="34" text-anchor="end" fill="#565f89" font-family="'Segoe UI', Ubuntu, Sans-Serif" font-size="10.5">${repoCount} Public Repos | ${totalKB} KB</text>
  <g clip-path="url(#progress-clip)">
    <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" fill="#292e42"/>
    ${barSegments}
  </g>
  ${legendItems}
</svg>
`;
}

async function main() {
  const { decimalFloored } = computeDynamicExperience();
  const stats = await aggregatePublicLanguages();
  const svg = renderTopLangsSvg(stats);

  fs.mkdirSync(path.dirname(svgOutPath), { recursive: true });
  fs.writeFileSync(svgOutPath, svg, 'utf8');

  let readme = fs.readFileSync(readmePath, 'utf8');
  readme = readme.replace(
    /(Building\+Autonomous\+AI\+Systems;)[0-9.]+%2B(\+Years\+of\+Enterprise\+Experience)/,
    `$1${decimalFloored}%2B$2`
  );
  readme = readme.replace(
    /<!-- EXP_START -->.*?<!-- EXP_END -->/,
    `<!-- EXP_START --> <strong>${decimalFloored}+ years</strong> <!-- EXP_END -->`
  );

  fs.writeFileSync(readmePath, readme, 'utf8');
  console.log(`✅ Profile synced: YOE=${decimalFloored}+ | Repos=${stats.repoCount} | TopLang=${stats.langs[0]?.name} (${stats.langs[0]?.pct.toFixed(1)}%)`);
}

main().catch((err) => {
  console.error('❌ Profile sync failed:', err);
  process.exit(1);
});
