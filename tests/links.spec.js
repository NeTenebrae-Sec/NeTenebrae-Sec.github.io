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

	test('hero muestra h1 NETENEBRAE y badge WIKI ACTIVA', async ({ page }) => {
		await expect(page.getByRole('heading', { name: 'NETENEBRAE', level: 1 })).toBeVisible();
		await expect(page.getByText('WIKI ACTIVA · 2026')).toBeVisible();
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
		await expect(page.getByRole('heading', { name: 'YOUTUBE', level: 2 })).toBeVisible();
		await expect(page.getByRole('link', { name: /Cómo instalar Arch Linux/i })).toBeVisible();
		await expect(page.getByRole('link', { name: /Bandit: terminal desde cero/i })).toBeVisible();
		await expect(page.getByRole('link', { name: /EXPLORAR WIKI/i })).toBeVisible();
		await expect(page.getByText('41 LECCIONES').first()).toBeVisible();
	});

	test('fachada YouTube no carga iframe hasta el clic', async ({ page }) => {
		await expect(page.locator('#yt-facade iframe')).toHaveCount(0);
		await page.locator('#yt-play-btn').click();
		await expect(page.locator('#yt-facade iframe')).toHaveCount(1);
		await expect(page.locator('#yt-facade iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/TmrI9On7cVY/);
	});

	test('captura desktop', async ({ page }) => {
		await page.screenshot({ path: 'tests/screenshots/desktop-home.png', fullPage: true });
	});

	test('captura mobile', async ({ page }) => {
		await page.screenshot({ path: 'tests/screenshots/mobile-home.png', fullPage: true });
	});
});
