'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('./browser-dependencies.cjs');
const { newCards } = require('../art-source/hex009/cards.cjs');
const { applyTargetCopy } = require('../art-source/hex009/target-copy.cjs');
const { operatorCards } = require('../art-source/hex008/cards.cjs');
const client = require('../art-source/hex007/client.cjs');

const root = path.resolve(__dirname, '..');
const [origin, output, source = 'docs/releases/HEX-009-b1-source.json'] = process.argv.slice(2);
assert(origin && output, 'Pass the running local game URL and a new evidence directory.');
const url = new URL(origin);
assert(['127.0.0.1', 'localhost'].includes(url.hostname));
url.searchParams.set('expTest', '1');
const meta = JSON.parse(fs.readFileSync(path.resolve(root, source), 'utf8'));
const prior = require('../art-source/hex007/live-cards.json').cards;
const current = [...operatorCards(prior), ...newCards];
const revised = meta.previewId === 'HEX-009-b2';
const releaseCards = revised ? applyTargetCopy(current) : current;
const checkedCards = releaseCards.filter(card => ['NC04', 'NC05'].includes(card.id));
const out = path.resolve(root, output);
assert(!fs.existsSync(out), 'Choose a new evidence directory.');
fs.mkdirSync(out, { recursive: true });
const digest = data => crypto.createHash('sha256').update(data).digest('hex');
const hashFile = file => digest(fs.readFileSync(file));
const relative = file => path.relative(root, file).split(path.sep).join('/');
const report = {
  source, sourceSHA256: hashFile(path.resolve(root, source)), runtimeSHA256: meta.runtimeSHA256,
  harnessSHA256: hashFile(__filename), passed: false, environment: 'Desktop Edge / software WebGL',
  scope: 'Actual offline game client. The built-in test bridge starts Hex mode and supplies a directed first offer. Real card list, art, details, choice command and HUD are exercised.',
  checks: [], screenshots: [], errors: []
};

async function verify() {
  const browser = await chromium.launch({
    channel: 'msedge', headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', e => report.errors.push(e.message));
    await page.addInitScript(() => {
      localStorage.setItem('ark-scheme-chosen', '1');
      localStorage.setItem('ark_music_v2', JSON.stringify({ enabled: false }));
      localStorage.setItem('ark-settings21', JSON.stringify({ scheme: 'ark' }));
    });
    const runtime = page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/' + meta.runtime), { timeout: 180000 });
    await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 120000 });
    const loadedBytes = await (await runtime).body();
    assert.equal(digest(loadedBytes), meta.runtimeSHA256);
    const catalog = client.createSpec(meta.assetSourceMap, releaseCards);
    assert(loadedBytes.includes(Buffer.from(client.block(catalog))), 'All descriptions and details must match the served game.');
    report.catalogSizeChecked = catalog.cards.length;
    await page.waitForFunction(() => window.__V23?.ready && !window.__LOAD_UI?.blocking && window.__HEX206_UI, null, { timeout: 150000 });
    await page.evaluate(() => window.__V23.start({ hexMode206: true }));
    await page.waitForFunction(() => window.__HEX206_UI.inspect().offerOpen, null, { timeout: 90000 });
    const offerIds = checkedCards.map(card => card.id);
    if (revised) offerIds.push('UC04');
    await page.evaluate(ids => {
      const match = window.__V23.test.match();
      const player = match.players.find(p => p.id === 'local23');
      const offer = match.hexOffer206(player);
      const directed = [...ids, ...offer.cards.filter(id => !ids.includes(id))].slice(0, 3);
      if (new Set(directed).size !== 3) throw Error('Missing third choice in standard offer.');
      offer.cards = directed;
      offer.token += '-card-art-proof';
      window.__V23.test.sync();
    }, offerIds);
    const choices = page.locator('#hex206-choices');
    await choices.locator('[data-card-id="NC05"]').waitFor();
    await choices.locator('img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
    async function screenshot(locator, name) {
      const dest = path.join(out, name + '.png');
      await locator.screenshot({ path: dest });
      report.screenshots.push({ file: relative(dest), sha256: hashFile(dest) });
    }
    for (const theme of ['champion', 'industrial', 'prts']) {
      await page.evaluate(theme => window.__UI20.set(theme), theme);
      for (const card of checkedCards) {
        const choice = choices.locator('[data-card-id="' + card.id + '"]');
        assert.equal(await choice.locator('.hex206-name').innerText(), card.name);
        assert.equal(await choice.locator('.hex207-choice-copy').innerText(), card.description);
        assert.equal(await choice.getAttribute('data-rarity'), '6');
        const icon = choice.locator('.hex206-icon img');
        const metrics = await icon.evaluate(img => {
          const bounds = img.getBoundingClientRect();
          return { url: img.currentSrc, width: img.naturalWidth, height: img.naturalHeight,
            visible: bounds.width > 16 && bounds.height > 16 && bounds.left >= 0 && bounds.right <= innerWidth };
        });
        assert(metrics.visible && metrics.width > 0 && metrics.height > 0);
        const iconBytes = await page.request.get(metrics.url);
        assert(iconBytes.ok());
        const iconSHA256 = digest(await iconBytes.body());
        assert.equal(iconSHA256, hashFile(path.join(root, card.icon)));
        const detailButton = choice.getByRole('button', { name: '查看 ' + card.name + ' 详情' });
        await detailButton.click();
        const details = page.locator('#hex206-detail');
        assert.equal(await details.locator('header h3').innerText(), card.name);
        assert.deepEqual(await details.locator('.hex207-detail-rules li').allTextContents(), card.rules);
        assert.equal(await details.locator('.hex206-icon img').evaluate(img => img.currentSrc), metrics.url);
        if (theme === 'champion') await screenshot(details, card.id + '-detail');
        await details.locator('#hex207-detail-back').click();
        await choices.waitFor();
        report.checks.push({ theme, card: card.id, name: card.name, iconSHA256, width: metrics.width, height: metrics.height });
      }
      if (revised) {
        const survivor = releaseCards.find(card => card.id === 'UC04');
        const choice = choices.locator('[data-card-id="UC04"]');
        assert.equal(await choice.locator('.hex207-choice-copy').innerText(), survivor.description);
        await choice.getByRole('button', { name: '查看 ' + survivor.name + ' 详情' }).click();
        const detail = page.locator('#hex206-detail');
        assert.deepEqual(await detail.locator('.hex207-detail-rules li').allTextContents(), survivor.rules);
        if (theme === 'champion') await screenshot(detail, 'UC04-detail');
        await detail.locator('#hex207-detail-back').click();
        report.checks.push({ theme, card: survivor.id, name: survivor.name, creditedKillText: true });
      }
      await screenshot(choices, 'choices-' + theme);
    }
    const chosen = checkedCards[0];
    await choices.locator('[data-hex206-choice="' + chosen.id + '"]').click();
    await page.waitForFunction(id => window.__HEX206_UI.inspect().selected.includes(id), chosen.id, { timeout: 15000 });
    const slot = page.locator('#hex206-slots [data-card-id="' + chosen.id + '"]');
    await slot.click();
    await page.locator('#hex206-detail').waitFor();
    assert.equal(await page.locator('#hex206-detail header h3').innerText(), chosen.name);
    assert.deepEqual(report.errors, []);
    report.passed = true;
  } finally {
    await browser.close();
  }
}
verify().catch(error => {
  report.failure = error.stack;
  process.exitCode = 1;
}).finally(() => {
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, output, failure: report.failure }));
});
