/* Holiday windows follow America/Chicago. Run: node --test seasonal-theme.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function load() {
  const sandbox = {
    console,
    Intl,
    Date,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'seasonal-theme.js'), 'utf8'), sandbox, { filename: 'seasonal-theme.js' });
  return sandbox.legacySeasonalTheme;
}

const api = load();

function atChicago(y, m, d, hh, mm) {
  let utc = Date.UTC(y, m - 1, d, hh, mm);
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  });
  for (let i = 0; i < 4; i++) {
    const parts = {};
    for (const p of fmt.formatToParts(new Date(utc))) {
      if (p.type !== 'literal') parts[p.type] = p.value;
    }
    const got = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute);
    const want = Date.UTC(y, m - 1, d, hh, mm);
    const delta = want - got;
    if (delta === 0) return new Date(utc);
    utc += delta;
  }
  return new Date(utc);
}

function theme(date, param, config) {
  return api.resolveTheme(date, config || api.config, param || '');
}

test('shipped windows are Christmas Dec 1-26 and New Year Dec 27-Jan 2', () => {
  const christmas = api.config.seasons.find((s) => s.id === 'christmas');
  const newyear = api.config.seasons.find((s) => s.id === 'newyear');
  assert.equal(api.config.enabled, true);
  assert.equal(api.config.timeZone, 'America/Chicago');
  assert.equal(JSON.stringify(christmas.ranges), JSON.stringify([{ start: '12-01', end: '12-26' }]));
  assert.equal(JSON.stringify(newyear.ranges), JSON.stringify([
    { start: '12-27', end: '12-31' },
    { start: '01-01', end: '01-02' }
  ]));
  assert.equal(newyear.yearMode, 'upcoming');
});

test('Chicago midnight opens and closes each window', () => {
  assert.equal(theme(atChicago(2026, 11, 30, 23, 59)).id, 'none');
  assert.equal(theme(atChicago(2026, 12, 1, 0, 0)).id, 'christmas');
  assert.equal(theme(atChicago(2026, 12, 26, 23, 59)).id, 'christmas');
  const nye = theme(atChicago(2026, 12, 27, 0, 0));
  assert.equal(nye.id, 'newyear');
  assert.equal(nye.year, 2027);
  const dec31 = theme(atChicago(2026, 12, 31, 23, 59));
  assert.equal(dec31.id, 'newyear');
  assert.equal(dec31.year, 2027);
  const jan1 = theme(atChicago(2027, 1, 1, 0, 0));
  assert.equal(jan1.id, 'newyear');
  assert.equal(jan1.year, 2027);
  const jan2 = theme(atChicago(2027, 1, 2, 23, 59));
  assert.equal(jan2.id, 'newyear');
  assert.equal(jan2.year, 2027);
  assert.equal(theme(atChicago(2027, 1, 3, 0, 0)).id, 'none');
  assert.equal(theme(atChicago(2027, 6, 15, 12, 0)).id, 'none');
});

test('New Year keeps one season key across December and January', () => {
  const dec31 = theme(atChicago(2026, 12, 31, 18, 0));
  const jan1 = theme(atChicago(2027, 1, 1, 8, 0));
  assert.equal(dec31.seasonKey, 'newyear-2027');
  assert.equal(jan1.seasonKey, 'newyear-2027');
  assert.equal(api.bannerStorageKey(dec31), 'lof_season_banner_newyear-2027');
  assert.equal(api.bannerStorageKey(dec31), api.bannerStorageKey(jan1));
  assert.equal(api.confettiStorageKey(jan1), 'lof_season_confetti_newyear_2027-01-01');
  assert.equal(api.bannerStorageKey(theme(atChicago(2026, 12, 2, 12, 0))), 'lof_season_banner_christmas-2026');
});

test('banner copy follows the language and the celebrated year', () => {
  const christmas = theme(atChicago(2026, 12, 2, 9, 0));
  const newyear = theme(atChicago(2026, 12, 31, 9, 0));
  assert.equal(api.bannerText(christmas, 'es'), 'Felices fiestas de parte de Legacy - Owner Finance');
  assert.equal(api.bannerText(christmas, 'en'), 'Happy Holidays from Legacy - Owner Finance');
  assert.equal(api.bannerText(newyear, 'es'), '¡Feliz Año Nuevo 2027!');
  assert.equal(api.bannerText(newyear, 'en'), 'Happy New Year 2027!');
  assert.equal(api.bannerText(theme(atChicago(2027, 1, 1, 9, 0)), 'en'), 'Happy New Year 2027!');
});

test('the theme query overrides the calendar, including none', () => {
  const christmasDay = atChicago(2026, 12, 10, 12, 0);
  const summer = atChicago(2026, 7, 4, 12, 0);
  assert.equal(theme(christmasDay, 'none').id, 'none');
  assert.equal(theme(christmasDay, 'NONE').id, 'none');
  assert.equal(theme(summer, 'christmas').id, 'christmas');
  assert.equal(theme(summer, 'christmas').year, 2026);
  const preview = theme(atChicago(2026, 12, 2, 12, 0), 'newyear');
  assert.equal(preview.id, 'newyear');
  assert.equal(preview.year, 2027);
  assert.equal(api.bannerText(preview, 'es'), '¡Feliz Año Nuevo 2027!');
  assert.equal(theme(summer, 'halloween').id, 'none');
});

test('enabled false and edited ranges are honored', () => {
  const day = atChicago(2026, 12, 15, 12, 0);
  const off = Object.assign({}, api.config, { enabled: false });
  assert.equal(theme(day, '', off).id, 'none');
  assert.equal(theme(day, 'christmas', off).id, 'christmas');
  const custom = {
    enabled: true,
    timeZone: 'America/Chicago',
    seasons: [
      { id: 'christmas', ranges: [{ start: '01-10', end: '01-12' }], banner: { es: 'Navidad', en: 'Christmas' } },
      { id: 'newyear', yearMode: 'upcoming', ranges: [{ start: '12-20', end: '01-05' }], banner: { es: 'Año {year}', en: 'Year {year}' } }
    ]
  };
  assert.equal(theme(atChicago(2026, 12, 15, 12, 0), '', custom).id, 'none');
  assert.equal(theme(atChicago(2027, 1, 11, 12, 0), '', custom).id, 'christmas');
  const wrapped = theme(atChicago(2026, 12, 31, 12, 0), '', custom);
  assert.equal(wrapped.id, 'newyear');
  assert.equal(wrapped.year, 2027);
  assert.equal(theme(atChicago(2027, 1, 5, 23, 0), '', custom).id, 'newyear');
  assert.equal(theme(atChicago(2027, 1, 6, 0, 0), '', custom).id, 'none');
  const skipped = {
    enabled: true,
    timeZone: 'America/Chicago',
    seasons: [{ id: 'christmas', enabled: false, ranges: [{ start: '12-01', end: '12-26' }] }]
  };
  assert.equal(theme(day, '', skipped).id, 'none');
});

test('the holiday splash default is one of the four preview variants', () => {
  assert.equal([1, 2, 3, 4].indexOf(api.config.defaultSplash) >= 0, true);
});

test('chicagoParts reports the Chicago calendar day', () => {
  const parts = api.chicagoParts(atChicago(2026, 12, 1, 0, 0));
  assert.equal(parts.ymd, '2026-12-01');
  assert.equal(parts.md, '12-01');
  const stillNovember = api.chicagoParts(atChicago(2026, 11, 30, 23, 59));
  assert.equal(stillNovember.ymd, '2026-11-30');
});
