import { test, expect } from '@playwright/test';

const button = (scope, name) => scope.getByRole('button', { name, exact: typeof name === 'string' });
const audio = page => page.locator('.finding').filter({
  has: page.getByRole('heading', { name: 'Audio may be too quiet', exact: true }),
});
const original = 'You suck, the audio is too quiet and the explanation is confusing.';
const review = scope => button(scope, /Review evidence/).click();

test.beforeEach(async ({page}) => {
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1'
    ? route.continue() : route.abort());
  await page.goto('/fixture');
  await expect(page.getByRole('checkbox')).not.toBeChecked();
});

async function sample(page) {
  await button(page, 'Load sample').click();
  await button(page, 'Analyse comments').click();
  await expect(audio(page)).toBeVisible();
}

test('A/G local briefing, access screen and viewport', async ({page}) => {
  const post = page.waitForRequest(r => r.method() === 'POST');
  await sample(page);
  expect((await post).postDataJSON().local_only).toBe(true);
  await expect(page.getByText(original)).toHaveCount(0);
  await expect(page.locator('blockquote')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /adult professional/ })).toBeVisible();
});

test('B inspect and reset exposure', async ({page}) => {
  await sample(page);
  await review(audio(page));
  await button(audio(page), 'Reveal original #3').press('Enter');
  await expect(audio(page).locator('blockquote')).toHaveText(original);
  await button(page, 'Community care').click();
  await expect(page.getByText(original)).toHaveCount(0);
  await button(page, 'Feedback briefing').click();
  await review(audio(page));
  await expect(button(audio(page), 'Reveal original #3')).toBeVisible();
});

test('C unresolved remains unlabelled', async ({page}) => {
  await button(page, 'Import comments').click();
  await page.getByLabel(/Paste one/).fill('Interesting...');
  await button(page, 'Use pasted comments').click();
  await button(page, 'Analyse comments').click();
  const group = page.locator('.finding').filter({hasText:'Meaning or analysis remains uncertain'});
  await review(group);
  await expect(group).toContainText('Unresolved');
  await expect(page.getByText('Interesting...', {exact:true})).toHaveCount(0);
  await button(group, 'Reveal original #1').press('Enter');
  await expect(group.locator('blockquote')).toHaveText('Interesting...');
  await expect(group).not.toContainText(/neutral|positive|negative|Safety:/i);
});

test('D edit decision and copy fallback without publication', async ({page}) => {
  await sample(page);
  const posts = [];
  page.on('request', req => { if (req.method() === 'POST') posts.push(req.url()); });
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value:undefined}));
  const card = audio(page);
  await review(card);
  await card.getByLabel('My decision').selectOption('Planned');
  await card.getByLabel('Next step or note').fill('Test headphones');
  await button(card, 'Record decision').click();
  await button(page, 'My follow-up').click();
  await expect(card).toContainText('Test headphones');
  await review(card);
  await card.getByLabel('My decision').selectOption('Addressed');
  const confirm = button(card, 'Confirm I addressed this');
  await expect(confirm).toBeDisabled();
  await card.getByLabel(/What did/).fill('Raised voice volume');
  await confirm.click();
  await review(card);
  const draft = card.getByLabel(/Write an audience/);
  await draft.fill('Changed');
  await draft.fill('I raised the voice volume.');
  await button(card, 'Copy draft').click();
  await expect(card).toContainText('copy it manually');
  expect(posts).toEqual([]);
  await button(card, 'Clear decision').click();
  await button(page, 'Feedback briefing').click();
  await expect(card).toBeVisible();
});

test('E explicit Gemini failure', async ({page}) => {
  const modes = [];
  await page.route('**/api/analyze', route => {
    modes.push(route.request().postDataJSON().local_only);
    return route.fulfill({status:503, json:{detail:'Gemini is not configured.'}});
  });
  await page.getByRole('checkbox').check();
  await button(page, 'Analyse comments').click();
  await expect(page.getByRole('alert')).toContainText('Gemini is not configured');
  await expect(page.getByRole('checkbox')).not.toBeChecked();
  await expect(page.getByText(/Gemini did not complete/)).toBeVisible();
  expect(modes).toEqual([false]);
});

test('F search and clear section maintain counts', async ({page}) => {
  await sample(page);
  const card = audio(page);
  const count = await button(card, /Review evidence/).innerText();
  await page.getByRole('searchbox').fill('audio');
  await review(card);
  await expect(card.locator('li')).toHaveCount(Number(count.match(/[0-9]+/)[0]));
  await button(page, 'Improvements').click();
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await expect(button(card, /Review evidence/)).toHaveText(count);
  await button(page, 'Clear section filter').click();
  await expect(button(card, /Review evidence/)).toHaveText(count);
});
