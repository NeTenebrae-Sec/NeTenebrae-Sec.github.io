/* ==========================================================================
   LINKS — NeTenebrae-Sec
   - Repositorios públicos de la organización desde la API de GitHub.
   - Últimos commits (PushEvent) con resolución del mensaje si falta.
   - Caché de sesión, timeout, estados de carga/error/reintento.
   ========================================================================== */

(function () {
	'use strict';

	const ORG = 'NeTenebrae-Sec';
	const FEATURED_REPO = 'neCyberWiki';
	const REPO_COUNT = 6;
	const PUSH_COUNT = 4;
	const REPO_CACHE_KEY = 'ne-links-repos-v1';
	const PUSH_CACHE_KEY = 'ne-links-pushes-v1';
	const REPO_CACHE_TTL = 60 * 60 * 1000;
	const PUSH_CACHE_TTL = 10 * 60 * 1000;
	const REPOS_ENDPOINT = `https://api.github.com/orgs/${ORG}/repos?per_page=100&sort=updated`;
	const EVENTS_ENDPOINT = `https://api.github.com/orgs/${ORG}/events?per_page=30`;

	const LANGUAGE_COLORS = {
		Shell: '#89e051',
		QML: '#44a51c',
		Lua: '#4f7db3',
		Python: '#3572a5',
		TypeScript: '#3178c6',
		JavaScript: '#f1e05a',
		CSS: '#663399',
		HTML: '#e34c26',
		Astro: '#ff5a03',
		Nix: '#7e7eff',
	};

	let repoState = { status: 'idle', data: [], total: 0 };
	let pushesState = { status: 'idle', data: [] };

	/* ---------------- Utilidades ---------------- */
	function formatNumber(value) {
		try {
			return new Intl.NumberFormat('es-ES').format(value);
		} catch {
			return String(value);
		}
	}

	function formatDate(value) {
		const date = value instanceof Date ? value : new Date(value);
		if (Number.isNaN(date.getTime())) return '';
		try {
			return new Intl.DateTimeFormat('es-ES', {
				day: 'numeric',
				month: 'short',
				year: 'numeric',
			}).format(date);
		} catch {
			return date.toDateString();
		}
	}

	function readCache(key, ttl) {
		try {
			const raw = sessionStorage.getItem(key);
			if (!raw) return null;
			const cached = JSON.parse(raw);
			if (!cached || typeof cached.at !== 'number' || Date.now() - cached.at > ttl) {
				sessionStorage.removeItem(key);
				return null;
			}
			return cached.value;
		} catch {
			return null;
		}
	}

	function writeCache(key, value) {
		try {
			sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), value }));
		} catch {
			/* noop */
		}
	}

	async function fetchJson(url, timeout = 9000) {
		const controller = new AbortController();
		const timer = window.setTimeout(() => controller.abort(), timeout);
		try {
			const response = await fetch(url, {
				signal: controller.signal,
				headers: { Accept: 'application/vnd.github+json' },
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			return await response.json();
		} finally {
			window.clearTimeout(timer);
		}
	}

	function icon(id, className) {
		const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		svg.setAttribute('class', className);
		svg.setAttribute('aria-hidden', 'true');
		svg.setAttribute('focusable', 'false');
		const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
		use.setAttribute('href', `#${id}`);
		svg.append(use);
		return svg;
	}

	/* ---------------- Repositorios ---------------- */
	function parseRepos(payload) {
		if (!Array.isArray(payload)) return null;

		const repos = payload
			.filter(
				(repo) =>
					repo &&
					typeof repo.name === 'string' &&
					!repo.fork &&
					repo.name !== '.github' &&
					repo.name !== FEATURED_REPO
			)
			.map((repo) => ({
				name: repo.name,
				description: typeof repo.description === 'string' ? repo.description.trim() : '',
				url:
					typeof repo.html_url === 'string'
						? repo.html_url
						: `https://github.com/${ORG}/${repo.name}`,
				language: typeof repo.language === 'string' ? repo.language : '',
				stars: Math.max(0, Number(repo.stargazers_count) || 0),
				updated: repo.updated_at || repo.pushed_at || '',
			}))
			.sort((a, b) => b.stars - a.stars || new Date(b.updated) - new Date(a.updated));

		return {
			repos: repos.slice(0, REPO_COUNT),
			total: repos.length,
		};
	}

	function languageColor(language) {
		return LANGUAGE_COLORS[language] || '';
	}

	function renderReposSkeleton() {
		const grid = document.getElementById('repos-grid');
		const meta = document.getElementById('repos-meta');
		const error = document.getElementById('repos-error');
		const retry = document.getElementById('repos-retry');
		if (!grid) return;

		const fragment = document.createDocumentFragment();

		for (let index = 0; index < REPO_COUNT; index += 1) {
			const item = document.createElement('li');
			item.className = 'repo repo--loading';
			item.setAttribute('aria-hidden', 'true');

			const link = document.createElement('span');
			link.className = 'repo__link';

			const title = document.createElement('span');
			title.className = 'repo__bar repo__bar--title';

			const desc = document.createElement('span');
			desc.className = 'repo__bar repo__bar--desc';

			const descShort = document.createElement('span');
			descShort.className = 'repo__bar repo__bar--desc-short';

			const metaBar = document.createElement('span');
			metaBar.className = 'repo__bar repo__bar--meta';

			link.append(title, desc, descShort, metaBar);
			item.append(link);
			fragment.append(item);
		}

		grid.replaceChildren(fragment);
		grid.setAttribute('aria-busy', 'true');
		if (meta) meta.textContent = 'Cargando repositorios…';
		if (error) error.hidden = true;
		if (retry) retry.hidden = true;
	}

	function buildRepoCard(repo) {
		const item = document.createElement('li');
		item.className = 'repo';

		const link = document.createElement('a');
		link.className = 'repo__link';
		link.href = repo.url;
		link.target = '_blank';
		link.rel = 'noopener noreferrer';

		const head = document.createElement('span');
		head.className = 'repo__head';

		const name = document.createElement('span');
		name.className = 'repo__name';
		name.textContent = repo.name;

		head.append(name, icon('i-arrow-up-right', 'repo__arrow'));

		const description = document.createElement('span');
		description.className = 'repo__desc';
		description.textContent = repo.description || 'Repositorio de NeTenebrae-Sec.';

		const meta = document.createElement('span');
		meta.className = 'repo__meta';

		if (repo.language) {
			const language = document.createElement('span');
			language.className = 'repo__lang';

			const dot = document.createElement('span');
			dot.className = 'repo__dot';
			const color = languageColor(repo.language);
			if (color) dot.style.background = color;

			const label = document.createElement('span');
			label.textContent = repo.language;
			language.append(dot, label);
			meta.append(language);
		}

		const stars = document.createElement('span');
		stars.className = 'repo__stars';
		stars.append(icon('i-star', 'repo__stars-icon'));
		const starsLabel = document.createElement('span');
		starsLabel.textContent = formatNumber(repo.stars);
		stars.append(starsLabel);
		meta.append(stars);

		if (repo.updated) {
			const updated = document.createElement('time');
			updated.className = 'repo__updated';
			updated.dateTime = repo.updated;
			updated.textContent = formatDate(repo.updated);
			meta.append(updated);
		}

		link.append(head, description, meta);
		item.append(link);
		return item;
	}

	function renderRepos() {
		const grid = document.getElementById('repos-grid');
		const meta = document.getElementById('repos-meta');
		const error = document.getElementById('repos-error');
		const retry = document.getElementById('repos-retry');
		if (!grid) return;

		if (retry) retry.hidden = repoState.status !== 'error';
		if (error) error.hidden = repoState.status !== 'error';

		if (repoState.status === 'error') {
			grid.replaceChildren();
			grid.setAttribute('aria-busy', 'false');
			if (meta) meta.textContent = 'No se pudieron cargar los repositorios';
			return;
		}

		if (repoState.status === 'success') {
			grid.setAttribute('aria-busy', 'false');

			if (!repoState.data.length) {
				grid.replaceChildren();
				if (meta) meta.textContent = 'Sin repositorios públicos disponibles';
				return;
			}

			if (meta) {
				meta.textContent =
					repoState.total > repoState.data.length
						? `${formatNumber(repoState.data.length)} de ${formatNumber(repoState.total)} repositorios públicos`
						: `${formatNumber(repoState.total)} repositorios públicos`;
			}

			const fragment = document.createDocumentFragment();
			repoState.data.forEach((repo) => fragment.append(buildRepoCard(repo)));
			grid.replaceChildren(fragment);
			return;
		}

		grid.setAttribute('aria-busy', 'false');
		if (meta) meta.textContent = 'Cargando repositorios…';
	}

	function applyRepos(payload) {
		const parsed = parseRepos(payload);
		if (!parsed) throw new Error('Invalid repos payload');
		repoState = { status: 'success', data: parsed.repos, total: parsed.total };
		renderRepos();
	}

	async function loadRepos(force = false) {
		if (!force) {
			const cached = readCache(REPO_CACHE_KEY, REPO_CACHE_TTL);
			if (cached) {
				try {
					applyRepos(cached);
					return;
				} catch {
					/* caché corrupta → seguir con red */
				}
			}
		}

		repoState = { status: 'loading', data: [], total: 0 };
		renderReposSkeleton();

		try {
			const payload = await fetchJson(REPOS_ENDPOINT);
			applyRepos(payload);
			writeCache(REPO_CACHE_KEY, payload);
		} catch (error) {
			console.warn('No se pudieron cargar los repositorios:', error);
			repoState = { status: 'error', data: [], total: 0 };
			renderRepos();
		}
	}

	/* ---------------- Últimos commits ---------------- */
	function isSha(value) {
		return typeof value === 'string' && /^[0-9a-f]{7,40}$/i.test(value);
	}

	function parsePushEvents(events) {
		if (!Array.isArray(events)) return [];

		return events
			.filter((event) => event && event.type === 'PushEvent' && event.repo?.name)
			.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
			.slice(0, PUSH_COUNT)
			.map((event) => {
				const payload = event.payload || {};
				const commit =
					Array.isArray(payload.commits) && payload.commits[0] ? payload.commits[0] : {};
				const sha = isSha(commit.sha) ? commit.sha : isSha(payload.head) ? payload.head : '';
				const branch = String(payload.ref || '').replace(/^refs\/heads\//, '');

				return {
					repo: String(event.repo.name),
					branch,
					sha,
					message: typeof commit.message === 'string' ? commit.message : '',
					date: event.created_at || '',
				};
			});
	}

	async function resolvePush(push) {
		let message = push.message;

		/* La API pública puede omitir los commits: pedimos el detalle del head. */
		if (!message && push.sha) {
			try {
				const detail = await fetchJson(
					`https://api.github.com/repos/${push.repo}/commits/${push.sha}`,
					6000
				);
				message = String(detail?.commit?.message || '');
			} catch {
				/* sin mensaje → usamos la rama */
			}
		}

		message = message.split('\n')[0].trim().slice(0, 140) || push.branch || 'Push';
		const url = push.sha
			? `https://github.com/${push.repo}/commit/${push.sha}`
			: `https://github.com/${push.repo}`;

		return { repo: push.repo, message, url, date: push.date };
	}

	function renderPushesSkeleton() {
		const list = document.getElementById('pushes-list');
		const meta = document.getElementById('pushes-meta');
		const error = document.getElementById('pushes-error');
		const empty = document.getElementById('pushes-empty');
		const retry = document.getElementById('pushes-retry');
		if (!list) return;

		const fragment = document.createDocumentFragment();

		for (let index = 0; index < PUSH_COUNT; index += 1) {
			const item = document.createElement('li');
			item.className = 'push push--loading';
			item.setAttribute('aria-hidden', 'true');

			const row = document.createElement('span');
			row.className = 'push__link';

			const repo = document.createElement('span');
			repo.className = 'push__bar push__bar--repo';

			const message = document.createElement('span');
			message.className = 'push__bar push__bar--msg';

			const date = document.createElement('span');
			date.className = 'push__bar push__bar--date';

			row.append(repo, message, date);
			item.append(row);
			fragment.append(item);
		}

		list.replaceChildren(fragment);
		list.setAttribute('aria-busy', 'true');
		if (meta) meta.textContent = 'Cargando actividad…';
		if (error) error.hidden = true;
		if (empty) empty.hidden = true;
		if (retry) retry.hidden = true;
	}

	function renderPushes() {
		const list = document.getElementById('pushes-list');
		const meta = document.getElementById('pushes-meta');
		const error = document.getElementById('pushes-error');
		const empty = document.getElementById('pushes-empty');
		const retry = document.getElementById('pushes-retry');
		if (!list) return;

		if (retry) retry.hidden = pushesState.status !== 'error';
		if (error) error.hidden = pushesState.status !== 'error';
		if (empty) empty.hidden = pushesState.status !== 'success' || pushesState.data.length > 0;

		if (pushesState.status === 'error') {
			list.replaceChildren();
			list.setAttribute('aria-busy', 'false');
			if (error) {
				error.textContent =
					'No se pudieron cargar los últimos commits. Revisa tu conexión e inténtalo de nuevo.';
			}
			if (meta) meta.textContent = 'Actividad no disponible';
			return;
		}

		if (pushesState.status === 'success') {
			list.setAttribute('aria-busy', 'false');

			if (!pushesState.data.length) {
				list.replaceChildren();
				if (meta) meta.textContent = 'Sin commits públicos recientes';
				return;
			}

			const fragment = document.createDocumentFragment();

			pushesState.data.forEach((push) => {
				const item = document.createElement('li');
				item.className = 'push';

				const link = document.createElement('a');
				link.className = 'push__link';
				link.href = push.url;
				link.target = '_blank';
				link.rel = 'noopener noreferrer';

				const repo = document.createElement('span');
				repo.className = 'push__repo';
				repo.textContent = push.repo;

				const message = document.createElement('span');
				message.className = 'push__msg';
				message.textContent = push.message;

				const date = document.createElement('time');
				date.className = 'push__date';
				date.dateTime = push.date || '';
				date.textContent = formatDate(push.date);

				link.append(repo, message, date);
				item.append(link);
				fragment.append(item);
			});

			list.replaceChildren(fragment);
			if (meta) meta.textContent = 'Actividad pública reciente de la organización';
			return;
		}

		list.setAttribute('aria-busy', 'false');
	}

	async function loadPushes(force = false) {
		if (!force) {
			const cached = readCache(PUSH_CACHE_KEY, PUSH_CACHE_TTL);
			if (Array.isArray(cached)) {
				pushesState = { status: 'success', data: cached };
				renderPushes();
				return;
			}
		}

		pushesState = { status: 'loading', data: [] };
		renderPushesSkeleton();

		try {
			const events = await fetchJson(EVENTS_ENDPOINT);
			const parsed = parsePushEvents(events);

			if (!parsed.length) {
				pushesState = { status: 'success', data: [] };
				renderPushes();
				return;
			}

			const pushes = await Promise.all(parsed.map((push) => resolvePush(push)));
			pushesState = { status: 'success', data: pushes };
			writeCache(PUSH_CACHE_KEY, pushes);
			renderPushes();
		} catch (error) {
			console.warn('No se pudieron cargar los últimos commits:', error);
			pushesState = { status: 'error', data: [] };
			renderPushes();
		}
	}

	/* ---------------- Arranque ---------------- */
	const year = document.getElementById('year');
	if (year) year.textContent = String(new Date().getFullYear());

	const reposRetry = document.getElementById('repos-retry');
	if (reposRetry) reposRetry.addEventListener('click', () => loadRepos(true));

	const pushesRetry = document.getElementById('pushes-retry');
	if (pushesRetry) pushesRetry.addEventListener('click', () => loadPushes(true));

	renderReposSkeleton();
	loadRepos();
	renderPushesSkeleton();
	loadPushes();
})();
