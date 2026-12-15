import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './tests',
	fullyParallel: true,
	reporter: 'html',
	webServer: {
		command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4321',
		url: 'http://127.0.0.1:4321/',
		reuseExistingServer: !process.env.CI,
		timeout: 120000,
	},
	use: {
		baseURL: 'http://127.0.0.1:4321/',
		trace: 'on-first-retry',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
		},
		{
			name: 'mobile-chrome',
			use: { ...devices['Pixel 5'] },
		},
	],
});
