import { test, expect } from '@playwright/test';

test.describe('NeTenebrae links page', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('./');
	});

	test('tiene título correcto', async ({ page }) => {
		await expect(page).toHaveTitle(/NETENEBRAE/i);
	});

	test('tiene favicon y apple-touch-icon', async ({ page }) => {
		const favicon = page.locator('link[rel="icon"][type="image/svg+xml"]');
		await expect(favicon).toHaveCount(1);
		await expect(favicon).toHaveAttribute('href', /favicon\.svg/);
		await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
	});

	test('muestra hero ASCII animado', async ({ page }) => {
		const hero = page.locator('#ascii-hero');
		await expect(hero).toBeVisible();
		await expect(page.locator('#ascii-toggle')).toBeVisible();
	});

	test('nav social contiene enlaces principales', async ({ page }) => {
		await expect(page.locator('a[href="https://www.youtube.com/@NeTenebrae"]').first()).toBeVisible();
		await expect(page.locator('a[href="https://github.com/NeTenebrae-Sec"]').first()).toBeVisible();
		await expect(page.locator('a[href="https://ko-fi.com/netenebrae"]')).toBeVisible();
		await expect(page.locator('a[href="https://www.tiktok.com/@netenebrae"]')).toBeVisible();
		await expect(page.locator('a[href="https://odysee.com/@NeTenebrae:7"]')).toBeVisible();
		await expect(page.locator('#copy-email')).toBeVisible();
	});

	test('enlaces externos abren en pestaña nueva', async ({ page }) => {
		const kofi = page.locator('a[href="https://ko-fi.com/netenebrae"]');
		await expect(kofi).toHaveAttribute('target', '_blank');
		await expect(kofi).toHaveAttribute('rel', /noopener/);
	});

	test('muestra secciones clave', async ({ page }) => {
		await expect(page.getByRole('heading', { name: 'NETENEBRAE' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'NECYBERWIKI' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'YOUTUBE' })).toBeVisible();
		await expect(page.getByRole('link', { name: /Explorar Wiki/i })).toBeVisible();
	});

	test('captura desktop', async ({ page }) => {
		await page.screenshot({ path: 'tests/screenshots/desktop-home.png', fullPage: true });
	});

	test('captura mobile', async ({ page }) => {
		await page.screenshot({ path: 'tests/screenshots/mobile-home.png', fullPage: true });
	});
});
