import { test, expect } from '@playwright/test';

const button = (scope, name) => scope.getByRole('button', { name, exact: typeof name === 'string' });
const audio = page => page.locator('.finding').filter({
  has: page.getByRole('heading', { name: 'Audio may be too quiet', exact: true }),
});
const original = 'You suck, the audio is too quiet and the explanation is confusing.';
const review = scope => button(scope, /Review evidence/).click();

test.afterEach(async ({page}, info) => {
  const errors = (await page.consoleMessages()).filter(m => m.type() === 'error');
  const unexpected = errors.filter(m => !(info.title === 'E explicit Gemini failure'
    && m.location().url.endsWith('/api/analyze') && m.text().includes('503')));
  expect(unexpected.map(m => m.text())).toEqual([]);
  expect(await page.pageErrors()).toEqual([]);
});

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
  await expect(page.locator('.overview')).toContainText('2 comments praised the way');
  await expect(page.locator('.overview')).toContainText('Volume feedback differs');
  await expect(page.locator('.overview')).toContainText('quiet in 2 comments, too loud in 1 comment');
  await expect(page.locator('.overview')).toContainText('step-by-step login tutorial');
  await expect(page.locator('.overview')).toContainText('1 comment needs interpretation');
  await expect(page.getByRole('navigation').getByRole('button')).toHaveCount(4);
  await page.mouse.move(0,0);
  await page.screenshot({path:'test-results/' + test.info().project.name + '.png'});
  await page.locator('.overview a.requests').click();
  await expect(page.locator('#chapter-requests')).toBeInViewport();
  await button(page, 'Analysis options').click();
  await expect(page.getByRole('checkbox')).not.toBeChecked();
  await page.getByRole('checkbox').check();
  await button(page, 'Close analysis options').click();
  await button(page, 'Analysis options').click();
  await expect(page.getByRole('checkbox')).not.toBeChecked();
  await button(page, 'Close analysis options').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /adult professional/ })).toBeVisible();
  await page.screenshot({path:'test-results/entry-' + test.info().project.name + '.png'});
});

test('Presentation flow from sample through decisions and section changes', async ({page}) => {
  await expect(page.getByText(/Start with the sample/)).toBeVisible();
  await button(page, 'Load sample').click();
  let resume;
  const waitForCheck = new Promise(resolve => { resume = resolve; });
  await page.route('**/api/health', async route => {
    await waitForCheck;
    await route.continue();
  });
  await button(page, 'Analyse comments').click();
  try {
    await expect(page.getByText('Applying local rules…')).toBeVisible();
    await expect(page.getByRole('checkbox')).toBeDisabled();
  } finally { resume(); }
  await expect(page.locator('.overview')).toBeVisible();
  await button(page, 'Questions & requests').click();
  const request = page.locator('.finding').filter({hasText:'Requests mentioning login'});
  await review(request);
  await expect(request.locator('li')).toHaveCount(2);
  await request.getByLabel('Next step or note').fill('Plan a login example');
  await button(request, 'Record decision').click();
  await button(page, 'Community care').click();
  await expect(page.getByText('Unresolved · no safety judgement')).toBeVisible();
  await button(page, 'My follow-up').click();
  await expect(request).toContainText('Plan a login example');
  await button(page, 'Feedback').click();
  await page.getByRole('searchbox').fill('nonexistent-topic-999');
  await expect(page.getByText(/No matching findings/)).toBeVisible();
  await button(page, 'Clear search').click();
  await expect(page.locator('.overview')).toBeVisible();
});

test('B inspect and reset exposure', async ({page}) => {
  await sample(page);
  await review(audio(page));
  await button(audio(page), 'Reveal original #3').press('Enter');
  await expect(audio(page).locator('blockquote')).toHaveText(original);
  await button(page, 'Community care').click();
  await expect(page.getByText(original)).toHaveCount(0);
  await button(page, 'Feedback').click();
  await review(audio(page));
  await expect(button(audio(page), 'Reveal original #3')).toBeVisible();
  await button(page, 'All comments').click();
  await expect(page.getByText(original)).toHaveCount(0);
  await button(page, 'Reveal comment #3').click();
  await expect(page.getByText(original, {exact:true})).toBeVisible();
  await expect(page.locator('.feedback-box')).toContainText('audio', {ignoreCase:true});
  await button(page, 'Hide comment #3').click();
  await expect(page.getByText(original)).toHaveCount(0);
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
  await button(page, 'Feedback').click();
  await expect(card).toBeVisible();
});

test('E explicit Gemini failure', async ({page}) => {
  const consent = page.getByRole('checkbox', {name: /Google Gemini for the next analysis only/});
  await expect(consent).toHaveAccessibleDescription(/ID and full original text to Google, including comments you haven’t revealed/);
  await expect(page.locator('#gemini-disclosure')).toBeVisible();
  const modes = [];
  await page.route('**/api/analyze', route => {
    modes.push(route.request().postDataJSON().local_only);
    return route.fulfill({status:503, json:{detail:'Gemini is not configured.'}});
  });
  await consent.check();
  expect(modes).toEqual([]);
  await button(page, 'Analyse comments').click();
  await expect(page.getByRole('alert')).toContainText('Gemini is not configured');
  await expect(page.getByRole('checkbox')).not.toBeChecked();
  await expect(page.getByText(/Gemini did not complete/)).toBeVisible();
  expect(modes).toEqual([false]);
});

test('Withdrawing Gemini before submission keeps the sample local', async ({page}) => {
  const consent = page.getByRole('checkbox');
  await consent.check();
  await consent.uncheck();
  const request = page.waitForRequest(r => r.method() === 'POST');
  await button(page, 'Analyse comments').click();
  expect((await request).postDataJSON().local_only).toBe(true);
  await expect(audio(page)).toBeVisible();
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
