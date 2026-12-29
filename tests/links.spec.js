import { test, expect } from '@playwright/test';

test.describe('NeTenebrae links page', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('./');
	});

	test('carga base, SEO esencial y sin overflow horizontal', async ({
		page,
	}) => {
		await expect(page).toHaveTitle(/NETENEBRAE/i);
		await expect(
			page.getByRole('heading', { name: 'NETENEBRAE', level: 1 }),
		).toBeVisible();
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			'href',
			'https://netenebrae.me/',
		);
		await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
			'content',
			/.+/,
		);

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth,
		);
		expect(overflow).toBeLessThanOrEqual(0);
	});

	test('toggle SOBRE MÍ alterna contenido y estado accesible', async ({
		page,
	}) => {
		const toggle = page.locator('#about-toggle-btn');
		const defaultContent = page.locator('#hero-content-default');
		const aboutContent = page.locator('#hero-content-about');

		await expect(defaultContent).toBeVisible();
		await expect(aboutContent).toBeHidden();
		await expect(toggle).toHaveAttribute('aria-expanded', 'false');

		await toggle.click();
		await expect(aboutContent).toBeVisible();
		await expect(defaultContent).toBeHidden();
		await expect(toggle).toHaveAttribute('aria-expanded', 'true');
		await expect(page.locator('#about-toggle-label')).toHaveText('VOLVER');

		await toggle.click();
		await expect(defaultContent).toBeVisible();
		await expect(aboutContent).toBeHidden();
		await expect(toggle).toHaveAttribute('aria-expanded', 'false');
	});

	test('enlaces externos y botón de copiar correo funcionan', async ({
		page,
		context,
	}) => {
		const yt = page
			.locator('a[href="https://www.youtube.com/@NeTenebrae"]')
			.first();
		await expect(yt).toHaveAttribute('target', '_blank');
		await expect(yt).toHaveAttribute('rel', /noopener/);

		const wiki = page.getByRole('link', { name: /EXPLORAR WIKI/i });
		await expect(wiki).toHaveAttribute(
			'href',
			'https://wiki.netenebrae.me/',
		);
		await expect(wiki).toHaveAttribute('rel', /noopener/);

		await context.grantPermissions(['clipboard-read', 'clipboard-write']);
		await page.locator('#copy-email').click();
		await expect(page.locator('#copy-email-label')).toHaveText('COPIADO');
	});

	test('secciones principales y carrusel inicializan', async ({ page }) => {
		await expect(
			page.getByRole('heading', { name: 'NECYBERWIKI' }),
		).toBeVisible();
		await expect(
			page.getByRole('heading', {
				name: 'LO ÚLTIMO DE YOUTUBE',
				level: 2,
			}),
		).toBeVisible();

		const prevDisabled = await page.locator('#projects-prev').isDisabled();
		expect(prevDisabled).toBe(true);
	});

	test('fachada de YouTube monta el iframe al clic', async ({ page }) => {
		const facade = page.locator('.yt-embed .yt-facade');
		await expect(facade).toBeVisible();
		await expect(facade).toHaveAttribute('aria-label', /\S+/);
		await expect(page.locator('.yt-embed iframe')).toHaveCount(0);

		await facade.click();
		const iframe = page.locator('.yt-embed iframe');
		await expect(iframe).toBeVisible();
		await expect(iframe).toHaveAttribute(
			'src',
			/youtube-nocookie\.com\/embed\/[\w-]+/,
		);
	});
});
