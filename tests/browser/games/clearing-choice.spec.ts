import { test, expect } from '@playwright/test';

test('a suspended upgrade waits for Resume before the choice continues', async ({ page }) => {
  await page.route(/last-light-clearing\/app\.ts/, async route => {
    const response = await route.fetch();
    const source = await response.text();
    const needle = /pauseRun\(run, true\);\s*transition\((['"])title\1, false\);/;
    if (!needle.test(source)) throw new Error(`probe anchor missing in ${route.request().url()}`);
    const body = source.replace(
      needle,
      `$&
       window.clearingProbe = { setScreen: (value) => { screen = value; }, run: () => run, suspend: () => suspend() };`,
    );
    await route.fulfill({ response, body });
  });
  await page.goto('/');
  await page.getByRole('link', { name: 'Open game: Last Light Clearing', exact: true }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('[data-menu-owner]')).toHaveAttribute('data-screen', 'playing');
  await page.evaluate(() => {
    const probe = (window as unknown as { clearingProbe: { setScreen(value: string): void; run(): { status: string; progression: { confirming: boolean; pending: number } }; suspend(): void } }).clearingProbe;
    const run = probe.run();
    run.status = 'choosing';
    run.progression.confirming = true;
    run.progression.pending = 1;
    probe.setScreen('choosing');
    probe.suspend();
  });
  await expect(page.locator('[data-menu-owner]')).toHaveAttribute('data-screen', 'paused');
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await expect(page.locator('[data-menu-owner]')).toHaveAttribute('data-screen', 'choosing');
});
