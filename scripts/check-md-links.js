'use strict';

/*
 * Zero-dependency Markdown link & anchor checker (Node built-ins only).
 *
 * Replaces `markdown-link-check` (which pulled cheerio/domutils/css-select/
 * htmlparser2/parse5/undici for simple link extraction). Reads the same
 * `.markdown-link-check.json` config keys: ignorePatterns, aliveStatusCodes,
 * timeout, retryOn429, retryCount, httpHeaders.
 *
 * Usage: node scripts/check-md-links.js [--config path] [-q] [file.md ...]
 * With no file args, checks all .md files under cwd (skipping node_modules/.git).
 */

const fs = require('fs');
const path = require('path');

const rootDir = process.cwd();

function parseArgs (argv) {
	const result = { configPath : path.join(rootDir, '.markdown-link-check.json'), files : [], quiet : false };
	for (let i = 0; i < argv.length; i++) {
		const a = argv[ i ];
		if (a === '--config') { result.configPath = path.resolve(argv[ ++i ]); }
		else if (a === '-q' || a === '--quiet') { result.quiet = true; }
		else result.files.push(path.resolve(a));
	}
	const out = result;
	return out;
}

function walkMarkdown (dir, out) {
	for (const entry of fs.readdirSync(dir, { withFileTypes : true })) {
		if (entry.name === 'node_modules' || entry.name === '.git') continue;
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) walkMarkdown(full, out);
		else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full);
	}
	const result = out;
	return result;
}

function slugifyHeading (rawHeading) {
	let text = rawHeading.replace(/<[^>]+>/g, '');
	text = text.replace(/`([^`]*)`/g, '$1');
	text = text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1');
	text = text
		.replace(/\*/g, '')
		.trim()
		.toLowerCase();
	const slug = text.replace(/[^\p{L}\p{N}\p{M}\p{Extended_Pictographic}_\- ]/gu, '').replace(/ /g, '-');
	return slug;
}

function stripInlineCode (line) {
	const result = line.replace(/`[^`]*`/g, '');
	return result;
}

function extractFromLine (line, out) {
	const clean = stripInlineCode(line);
	// Inline markdown links and images: [t](target "title") or [t](<target with spaces>)
	const inlineRe = /\]\(\s*(?:<([^>]+)>|([^\s)]+))(?:\s+("[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
	let m;
	while ((m = inlineRe.exec(clean)) !== null) {
		const target = (m[ 1 ] || m[ 2 ] || '').trim();
		if (target) out.push(target);
	}
	// Autolinks: <https://...>
	const autoRe = /<((?:https?|mailto):[^>\s]+)>/gi;
	while ((m = autoRe.exec(clean)) !== null) out.push(m[ 1 ]);
	// HTML href/src attributes (<a href>, <img src>, etc.)
	const attrRe = /\b(?:href|src)\s*=\s*["']([^"']+)["']/gi;
	while ((m = attrRe.exec(clean)) !== null) out.push(m[ 1 ]);
	const result = out;
	return result;
}

function parseMarkdownFile (filePath) {
	const raw = fs.readFileSync(filePath, 'utf8');
	const lines = raw.split(/\r?\n/);
	const links = [];
	const anchors = new Set();
	let fenceMarker = '';
	for (const [ i, line ] of lines.entries()) {
		const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
		if (fenceMatch) {
			const [ , group ] = fenceMatch;
			const marker = group.charAt(0);
			if (!fenceMarker) fenceMarker = marker;
			else if (fenceMarker === marker) fenceMarker = '';
			continue;
		}
		if (fenceMarker) continue;
		anchorsForExplicitIds(line, anchors);
		const atx = line.match(/^\s{0,3}(#{1,6})\s+(.+?)(?:\s+#+\s*)?$/);
		if (atx) {
			const slug = slugifyHeading(atx[ 2 ]);
			if (slug) anchors.add(slug);
		} else if (i + 1 < lines.length && /^\s{0,3}(=+|-+)\s*$/.test(lines[ i + 1 ]) && line.trim() && !/^\s*[-*+] /.test(line)) {
			const slug = slugifyHeading(line.trim());
			if (slug) anchors.add(slug);
		}
		const found = extractFromLine(line, []);
		for (const target of found) links.push({ line : i + 1, target });
	}
	const result = { links, anchors };
	return result;
}

function anchorsForExplicitIds (line, anchors) {
	const re = /\b(?:id|name)\s*=\s*["']([^"']+)["']/gi;
	let m;
	while ((m = re.exec(line)) !== null) anchors.add(m[ 1 ]);
}

function parseTimeoutMs (value) {
	if (typeof value === 'number' && value > 0) return value;
	const s = String(value || '20s').trim();
	const m = s.match(/^(\d+(?:\.\d+)?)(ms|s|m)?$/i);
	if (!m) return 20000;
	const n = Number(m[ 1 ]);
	const unit = (m[ 2 ] || 's').toLowerCase();
	const ms = unit === 'ms' ? n : (unit === 'm' ? n * 60000 : n * 1000);
	const result = Math.max(1000, Math.round(ms));
	return result;
}

async function mapLimit (items, limit, worker) {
	const results = new Array(items.length);
	let nextIndex = 0;
	const lanes = [];
	for (let lane = 0; lane < Math.min(limit, items.length); lane++) {
		lanes.push((async () => {
			while (nextIndex < items.length) {
				const idx = nextIndex++;
				results[ idx ] = await worker(items[ idx ], idx);
			}
		})());
	}
	await Promise.all(lanes);
	return results;
}

async function main () {
	const args = parseArgs(process.argv.slice(2));
	const cfg = JSON.parse(fs.readFileSync(args.configPath, 'utf8'));
	const ignoreRes = (cfg.ignorePatterns || []).map(p => new RegExp(p.pattern, p.flags || ''));
	const aliveStatuses = new Set((cfg.aliveStatusCodes || [ 200, 206 ]).map(Number));
	const timeoutMs = parseTimeoutMs(cfg.timeout);
	const retryCount = Math.min(3, Math.max(0, Number(cfg.retryCount) || 0));
	const headerRules = cfg.httpHeaders || [];

	const files = args.files.length ? args.files : walkMarkdown(rootDir, []);
	const parsedByFile = new Map();
	const getParsed = (f) => {
		if (!parsedByFile.has(f)) parsedByFile.set(f, parseMarkdownFile(f));
		const hit = parsedByFile.get(f);
		return hit;
	};

	const httpCache = new Map();
	function buildHeaders (url) {
		const headers = { 'User-Agent' : 'zero-dep-md-link-check' };
		for (const rule of headerRules) {
			const prefixes = rule.urls || [];
			if (prefixes.some(u => url.startsWith(u))) Object.assign(headers, rule.headers || {});
		}
		const result = headers;
		return result;
	}

	async function fetchOnce (url, method) {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), timeoutMs);
		try {
			const res = await fetch(url, { method, redirect : 'follow', signal : controller.signal, headers : buildHeaders(url) });
			if (res.body) { try { await res.body.cancel(); } catch { /* keep original value */ } }
			const result = { status : res.status };
			return result;
		} finally {
			clearTimeout(timer);
		}
	}

	async function checkHttp (url) {
		if (httpCache.has(url)) return httpCache.get(url);
		const promise = (async () => {
			for (let attempt = 0; attempt <= retryCount; attempt++) {
				try {
					const head = await fetchOnce(url, 'HEAD');
					if (aliveStatuses.has(head.status)) return { ok : true, status : head.status };
					const retryableStatuses = [ 403, 405, 406, 429, 500, 501, 503 ];
					if (retryableStatuses.includes(head.status)) {
						if (head.status === 429 && cfg.retryOn429 && attempt < retryCount) {
							await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
							continue;
						}
						const get = await fetchOnce(url, 'GET');
						if (aliveStatuses.has(get.status)) return { ok : true, status : get.status };
						return { ok : false, reason : `HTTP ${  get.status  }` };
					}
					return { ok : false, reason : `HTTP ${  head.status  }` };
				} catch (e) {
					if (attempt < retryCount) {
						await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
						continue;
					}
					return { ok : false, reason : String(e && e.cause && e.cause.code ? e.cause.code : (e && e.message || e)) };
				}
			}
			return { ok : false, reason : 'exhausted retries' };
		})();
		httpCache.set(url, promise);
		const result = await promise;
		return result;
	}

	const tasks = [];
	for (const file of files) {
		const parsed = getParsed(file);
		for (const item of parsed.links) tasks.push({ file, line : item.line, target : item.target });
	}

	let ignoredCount = 0;
	const results = await mapLimit(tasks, 8, async (task) => {
		let { target } = task;
		if (target.startsWith('<') && target.endsWith('>')) target = target.slice(1, -1);
		if (/^(mailto|tel|data|javascript):/i.test(target)) return { ignored : true };
		if (ignoreRes.some(re => re.test(target))) return { ignored : true };
		if (/^https?:\/\//i.test(target)) {
			const r = await checkHttp(target);
			if (!r.ok) return { failure : `HTTP/network: ${  r.reason  }` };
			return { ok : true };
		}
		// Other non-http URI schemes are ignored:
		if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return { ignored : true };

		const hashIdx = target.indexOf('#');
		const qIdx = target.indexOf('?');
		const cuts = [ hashIdx, qIdx ].filter(x => x >= 0);
		const cutIdx = cuts.length ? Math.min(...cuts) : target.length;
		const rawPathPart = target.slice(0, cutIdx);
		const fragment = hashIdx >= 0 ? target.slice(hashIdx + 1) : '';
		let relPath = rawPathPart;
		try { relPath = decodeURIComponent(rawPathPart); } catch { /* keep original value */ }

		if (!relPath) {
			if (!fragment) return { ok : true };
			let frag = fragment;
			try { frag = decodeURIComponent(fragment); } catch { /* keep original value */ }
			if (getParsed(task.file).anchors.has(frag)) return { ok : true };
			return { failure : `missing anchor #${  frag  }` };
		}
		const targetFile = relPath.startsWith('/')
			? path.resolve(rootDir, `.${  relPath  }`)
			: path.resolve(path.dirname(task.file), relPath);
		if (!fs.existsSync(targetFile)) return { failure : `file not found (${  relPath  })` };
		if (fragment && targetFile.endsWith('.md') && fs.statSync(targetFile).isFile()) {
			let frag = fragment;
			try { frag = decodeURIComponent(fragment); } catch { /* keep original value */ }
			if (!getParsed(targetFile).anchors.has(frag)) return { failure : `missing anchor ${  relPath  }#${  frag  }` };
		}
		const result = { ok : true };
		return result;
	});

	const problems = [];
	for (let i = 0; i < results.length; i++) {
		const r = results[ i ];
		if (r && r.ignored) ignoredCount++;
		else if (r && r.failure) {
			const t = tasks[ i ];
			problems.push(`${  path.relative(rootDir, t.file)  }:${  t.line  } → ${  t.target  } (${  r.failure  })`);
		}
	}

	if (problems.length) {
		console.error(`Markdown link check failed: ${  problems.length  } dead link(s) of ${  tasks.length  } checked.`);
		for (const p of problems) console.error(`  [✖] ${  p  }`);
		process.exitCode = 1;
		return;
	}
	console.log(`Markdown link check passed: ${  tasks.length  } links (${  ignoredCount  } ignored by pattern/scheme) across ${  files.length  } files.`);
}

main().catch(e => {
	console.error('Link checker crashed:', e && e.stack ? e.stack : e);
	process.exitCode = 1;
});
