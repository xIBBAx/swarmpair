import { expect, test } from './browser';

test('offline evidence is labeled and can be filtered without presenting model rankings', async ({page}) => {
  await page.goto('/#benchmarks');
  const section=page.locator('#benchmarks');
  await expect(section.getByText('Offline verification only')).toBeVisible();
  await expect(section.getByText('No verified real-model results yet.', {exact:false})).toBeVisible();
  await expect(section.locator('.benchmark-card')).toHaveCount(3);
  await section.getByLabel('Strategy').selectOption('pair');
  await expect(section.locator('.benchmark-card')).toHaveCount(1);
  await expect(section.getByRole('heading',{name:'Agent pair'})).toBeVisible();
  await expect(section.getByRole('link',{name:'Download offline report'})).toBeVisible();
});
test('invalid report fails closed', async ({page})=>{
  await page.route('**/benchmarks/offline-smoke.json',r=>r.fulfill({json:{evidence:'live'}}));
  await page.goto('/#benchmarks');
  await expect(page.locator('#benchmarks').getByRole('status')).toContainText('unavailable');
  await expect(page.locator('.benchmark-card')).toHaveCount(0);
});
