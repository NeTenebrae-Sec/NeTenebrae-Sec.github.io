import { test, expect } from '@playwright/test';

test.describe('NeTenebrae links page', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('./');
	});

	test('tiene título y metadatos SEO', async ({ page }) => {
		await expect(page).toHaveTitle(/NETENEBRAE/i);
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://netenebrae.me/');
		await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og-netenebrae-1200x630\.jpg/);
		await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
		await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
		await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
	});

	test('tiene favicon y apple-touch-icon', async ({ page }) => {
		const favicon = page.locator('link[rel="icon"][type="image/svg+xml"]');
		await expect(favicon).toHaveCount(1);
		await expect(favicon).toHaveAttribute('href', /favicon\.svg/);
		await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
	});

	test('hero muestra h1 NETENEBRAE y badge de rol', async ({ page }) => {
		await expect(page.getByRole('heading', { name: 'NETENEBRAE', level: 1 })).toBeVisible();
		await expect(page.getByText('BUG BOUNTY HUNTER', { exact: true })).toBeVisible();
	});

	test('nav social contiene 5 acciones principales', async ({ page }) => {
		await expect(page.locator('a[href="https://www.youtube.com/@NeTenebrae"]').first()).toBeVisible();
		await expect(page.locator('a[href="https://github.com/NeTenebrae-Sec"]').first()).toBeVisible();
		await expect(page.locator('a[href="https://ko-fi.com/netenebrae"]').first()).toBeVisible();
		await expect(page.locator('a[href="https://www.tiktok.com/@netenebrae"]')).toBeVisible();
		await expect(page.locator('a[href="https://odysee.com/@NeTenebrae:7"]')).toBeVisible();
		await expect(page.locator('#copy-email')).toBeVisible();
	});

	test('enlaces externos usan rel me noopener', async ({ page }) => {
		const yt = page.locator('a[href="https://www.youtube.com/@NeTenebrae"]').first();
		await expect(yt).toHaveAttribute('rel', /me/);
		await expect(yt).toHaveAttribute('rel', /noopener/);
		await expect(yt).toHaveAttribute('target', '_blank');
		const wiki = page.getByRole('link', { name: /EXPLORAR WIKI/i });
		await expect(wiki).toHaveAttribute('href', 'https://wiki.netenebrae.me/');
		await expect(wiki).toHaveAttribute('rel', /noopener/);
	});

	test('correo copia y muestra COPIADO', async ({ page, context }) => {
		await context.grantPermissions(['clipboard-read', 'clipboard-write']);
		const btn = page.locator('#copy-email');
		await btn.click();
		await expect(page.locator('#copy-email-label')).toHaveText('COPIADO');
	});

	test('muestra secciones clave y cursos', async ({ page }) => {
		await expect(page.getByRole('heading', { name: 'NECYBERWIKI' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'LO ÚLTIMO DE YOUTUBE', level: 2 })).toBeVisible();
		await expect(page.getByRole('link', { name: /Cómo instalar Arch Linux/i })).toBeVisible();
		await expect(page.getByRole('link', { name: /Bandit: terminal desde cero/i })).toBeVisible();
		await expect(page.getByRole('link', { name: /EXPLORAR WIKI/i })).toBeVisible();
		await expect(page.getByText('41 LECCIONES').first()).toBeVisible();
	});

	test('sección YouTube muestra fachada y monta el embed al clic', async ({ page }) => {
		const facade = page.locator('.yt-embed .yt-facade');
		await expect(facade).toBeVisible();
		await expect(facade).toHaveAttribute('aria-label', /Arch Linux/i);
		await expect(page.locator('.yt-embed iframe')).toHaveCount(0);
		await facade.click();
		const iframe = page.locator('.yt-embed iframe');
		await expect(iframe).toBeVisible();
		await expect(iframe).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/TmrI9On7cVY\?autoplay=1/);
		await expect(page.getByRole('link', { name: /IR AL CANAL DE YOUTUBE/i })).toBeVisible();
	});

	test('no hay overflow horizontal y los CTA mantienen su altura', async ({ page }) => {
		const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
		expect(overflow).toBeLessThanOrEqual(0);
		const cta = await page.locator('.wiki-actions .btn-primary').boundingBox();
		expect(cta?.height ?? 0).toBeLessThan(80);
	});

	test('carrusel deshabilita las flechas en los extremos', async ({ page }) => {
		const state = await page.evaluate(() => {
			const track = document.getElementById('projects-track');
			const prev = document.getElementById('projects-prev');
			const next = document.getElementById('projects-next');
			return {
				overflow: track.scrollWidth - track.clientWidth,
				prevDisabled: prev.disabled,
				nextDisabled: next.disabled,
			};
		});
		expect(state.prevDisabled).toBe(true);
		if (state.overflow > 1) expect(state.nextDisabled).toBe(false);
	});

	test('captura responsive', async ({ page }) => {
		const name = test.info().project.name === 'mobile-chrome' ? 'mobile' : 'desktop';
		// Oculta el vídeo para que la captura use el póster y sea determinista.
		await page.evaluate(async () => {
			const video = document.getElementById('hero-video');
			if (video) video.style.visibility = 'hidden';
			await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		});
		// Fuerza la carga de la miniatura lazy de YouTube y vuelve arriba.
		await page.locator('.yt-facade').scrollIntoViewIfNeeded();
		await page
			.waitForFunction(() => {
				const img = document.querySelector('.yt-facade__thumb');
				return img && img.complete && img.naturalWidth > 0;
			}, { timeout: 8000 })
			.catch(() => {});
		await page.evaluate(() => window.scrollTo(0, 0));
		await page.screenshot({ path: `tests/screenshots/${name}-home.png`, fullPage: true });
	});
});
