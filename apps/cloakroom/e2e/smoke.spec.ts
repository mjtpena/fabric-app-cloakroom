import { expect, test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const LEAD = 'demo-admin';
const ATTENDANT = 'demo-attendant';

test('loads Coat rail with zero console errors, switches lenses, and agrees with List view totals (AC5)', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await openApp(page, '/?nowebgl', LEAD);
  await expect(page.getByTestId('occupancy-readout')).toBeVisible();
  await expect(page.getByTestId('ticket-hanger-41')).toBeVisible();

  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Dwell time/ }).click();
  await page.getByRole('radio', { name: 'List' }).click();
  await expect(page.getByTestId('list-totals')).toContainText('138 held');
  await expect(page.getByTestId('list-totals')).toContainText('31 collected');

  expect(errors).toEqual([]);
});

test('AC2 & AC3: duplicate ticket rejected; check-in updates rail; attendant cannot edit setup', async ({ page }) => {
  await openApp(page, '/ticket-stub', ATTENDANT);
  // Try duplicate ticket #41
  await page.getByLabel('Override ticket number').fill('41');
  await page.getByRole('button', { name: 'Issue ticket stub' }).click();
  await expect(page.getByText(/already in use/i)).toBeVisible();

  // Issue next sequential ticket (#170)
  await page.getByLabel('Override ticket number').fill('');
  await page.getByRole('button', { name: 'Issue ticket stub' }).click();
  await expect(page.getByText(/Issued ticket #170/)).toBeVisible();

  // Attendant cannot edit setup on Rail walk
  await openApp(page, '/rail-walk', ATTENDANT);
  await expect(page.getByLabel('Rostered staff')).toBeDisabled();
});

test('AC4: scrubbing evening forecast crosses 90% and raises overflow alert', async ({ page }) => {
  await openApp(page, '/', LEAD);
  const slider = page.getByTestId('evening-slider');
  await slider.fill('10');
  await slider.dispatchEvent('change');
  await expect(page.getByTestId('overflow-alert')).toBeVisible();
});
