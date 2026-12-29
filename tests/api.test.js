import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createDatabase } from '../src/db.js';
import {
  parseBestExpenseCandidate,
  parseExpenseList,
  parseExpenseText,
  parseHealthText
} from '../src/parser.js';
import { createApp } from '../src/server.js';

describe('Voice & Natural Language Parsers', () => {
  const refDate = '2026-12-28';

  it('parses "I drank tea for 10 rs"', () => {
    const res = parseExpenseText('I drank tea for 10 rs', refDate);
    assert.equal(res.ok, true);
    assert.equal(res.title, 'Tea');
    assert.equal(res.amount, 10);
    assert.equal(res.category, 'Food & Drinks');
    assert.equal(res.expense_date, refDate);
  });

  it('parses "paid 45 rupees for auto yesterday" and word amounts', () => {
    const autoRes = parseExpenseText('paid 45 rupees for auto yesterday', refDate);
    assert.equal(autoRes.ok, true);
    assert.equal(autoRes.title, 'Auto');
    assert.equal(autoRes.amount, 45);
    assert.equal(autoRes.category, 'Transport');
    assert.equal(autoRes.expense_date, '2026-12-27');

    const wordRes = parseExpenseText('spent two hundred fifty on groceries', refDate);
    assert.equal(wordRes.ok, true);
    assert.equal(wordRes.title, 'Groceries');
    assert.equal(wordRes.amount, 250);
    assert.equal(wordRes.category, 'Groceries');
  });

  it('parses "10/- rs" format cleanly', () => {
    const res = parseExpenseText('coffee 15/- rs', refDate);
    assert.equal(res.ok, true);
    assert.equal(res.title, 'Coffee');
    assert.equal(res.amount, 15);
  });

  it('parses "I eaten fish today" for health logs', () => {
    const res = parseHealthText('I eaten fish today', refDate);
    assert.equal(res.ok, true);
    assert.equal(res.title, 'Fish');
    assert.equal(res.category, 'Meal');
    assert.equal(res.entry_date, refDate);
  });

  it('parses meal slots, hydration, and exercise health phrases', () => {
    const lunch = parseHealthText('ate fish curry and rice for lunch yesterday', refDate);
    assert.equal(lunch.ok, true);
    assert.equal(lunch.category, 'Meal');
    assert.equal(lunch.meal_type, 'Lunch');
    assert.equal(lunch.entry_date, '2026-12-27');

    const water = parseHealthText('drank 2 liters of water today', refDate);
    assert.equal(water.category, 'Hydration');
    assert.equal(water.quantity, '2 liters');

    const walk = parseHealthText('walked 30 minutes today', refDate);
    assert.equal(walk.category, 'Exercise');
    assert.equal(walk.quantity, '30 minutes');
  });

  it('parses Tamil script and Tanglish expense phrases', () => {
    const tamilTea = parseExpenseText('நான் டீ குடிச்சேன் 10 ரூபாய்', refDate);
    assert.equal(tamilTea.ok, true);
    assert.equal(tamilTea.title, 'Tea');
    assert.equal(tamilTea.amount, 10);
    assert.equal(tamilTea.category, 'Food & Drinks');

    const morningAuto = parseExpenseText('மார்னிங் ஆட்டோல வந்தேன் 20 ரூபீஸ் ஆச்சு', refDate);
    assert.equal(morningAuto.ok, true);
    assert.equal(morningAuto.title, 'Auto');
    assert.equal(morningAuto.amount, 20);
    assert.equal(morningAuto.category, 'Transport');

    const busDoubledSuffix = parseExpenseText('பஸ்ஸுல போனேன் 30 ரூபா', refDate);
    assert.equal(busDoubledSuffix.ok, true);
    assert.equal(busDoubledSuffix.title, 'Bus');
    assert.equal(busDoubledSuffix.amount, 30);
    assert.equal(busDoubledSuffix.category, 'Transport');

    const tamilWordAmount = parseExpenseText('நேற்று ஆட்டோக்கு அம்பது ரூபா', refDate);
    assert.equal(tamilWordAmount.ok, true);
    assert.equal(tamilWordAmount.title, 'Auto');
    assert.equal(tamilWordAmount.amount, 50);
    assert.equal(tamilWordAmount.category, 'Transport');
    assert.equal(tamilWordAmount.expense_date, '2026-12-27');

    const tamilCompound = parseExpenseText('இன்னைக்கு காபி இருபத்தி அஞ்சு ரூபாய்', refDate);
    assert.equal(tamilCompound.ok, true);
    assert.equal(tamilCompound.title, 'Coffee');
    assert.equal(tamilCompound.amount, 25);

    const tanglish = parseExpenseText('tea kudichen pathu ruba', refDate);
    assert.equal(tanglish.ok, true);
    assert.equal(tanglish.title, 'Tea');
    assert.equal(tanglish.amount, 10);

    const wakeTrailing = parseExpenseText('record expense tea kudichen 10 roobai', refDate);
    assert.equal(wakeTrailing.ok, true);
    assert.equal(wakeTrailing.title, 'Tea');
    assert.equal(wakeTrailing.amount, 10);

    const tamilPhonetic = parseExpenseText('ஐ டிராங்க் டீ ஃபார் 10 ஆர்எஸ்', refDate);
    assert.equal(tamilPhonetic.ok, true);
    assert.equal(tamilPhonetic.title, 'Tea');
    assert.equal(tamilPhonetic.amount, 10);
    assert.equal(tamilPhonetic.category, 'Food & Drinks');
  });

  it('parses Tamil script and Tanglish health phrases', () => {
    const tamilFish = parseHealthText('நான் இன்னைக்கு மீன் சாப்பிட்டேன்', refDate);
    assert.equal(tamilFish.ok, true);
    assert.equal(tamilFish.title, 'மீன்');
    assert.equal(tamilFish.category, 'Meal');
    assert.equal(tamilFish.entry_date, refDate);

    const tamilBreakfast = parseHealthText('காலையில் 2 இட்லி சாப்பிட்டேன்', refDate);
    assert.equal(tamilBreakfast.ok, true);
    assert.equal(tamilBreakfast.meal_type, 'Breakfast');
    assert.equal(tamilBreakfast.category, 'Meal');

    const tamilWater = parseHealthText('3 லிட்டர் தண்ணி குடிச்சேன்', refDate);
    assert.equal(tamilWater.category, 'Hydration');
    assert.equal(tamilWater.quantity, '3 லிட்டர்');

    const tamilWalk = parseHealthText('30 நிமிஷம் நடந்தேன்', refDate);
    assert.equal(tamilWalk.category, 'Exercise');
    assert.equal(tamilWalk.quantity, '30 நிமிஷம்');

    const tanglishHealth = parseHealthText('iniku meen sapten', refDate);
    assert.equal(tanglishHealth.ok, true);
    assert.equal(tanglishHealth.title, 'Meen');
  });

  it('recovers from misheard top transcript using speech alternatives', () => {
    const recovered = parseBestExpenseCandidate(
      'I drank tea for tennis',
      ['I drank tea for 10 rs', 'I drank T for 10'],
      refDate
    );
    assert.equal(recovered.ok, true);
    assert.equal(recovered.title, 'Tea');
    assert.equal(recovered.amount, 10);
  });

  it('ignores duration numbers like "4 days" when finding expense amount and splits multi-expense phrases', () => {
    const durationCase1 = parseExpenseText('400 rs i spend on 4 days', refDate);
    assert.equal(durationCase1.ok, true);
    assert.equal(durationCase1.amount, 400);

    const durationCase2 = parseExpenseText('i spend for 4 days 400', refDate);
    assert.equal(durationCase2.ok, true);
    assert.equal(durationCase2.amount, 400);

    const durationCase3 = parseExpenseText('2 kg rice for 120', refDate);
    assert.equal(durationCase3.ok, true);
    assert.equal(durationCase3.amount, 120);

    const multi = parseExpenseList('400 rs spend on product and 50 rs on chocolate', refDate);
    assert.equal(multi.ok, true);
    assert.equal(multi.items.length, 2);
    assert.equal(multi.items[0].title, 'Product');
    assert.equal(multi.items[0].amount, 400);
    assert.equal(multi.items[0].category, 'Shopping');
    assert.equal(multi.items[1].title, 'Chocolate');
    assert.equal(multi.items[1].amount, 50);
    assert.equal(multi.items[1].category, 'Food & Drinks');

    const singleWithAnd = parseExpenseList('bought milk and bread 85 rs', refDate);
    assert.equal(singleWithAnd.ok, true);
    assert.equal(singleWithAnd.items.length, 1);
    assert.equal(singleWithAnd.items[0].title, 'Milk and bread');
    assert.equal(singleWithAnd.items[0].amount, 85);

    const prefixRupeeWord = parseExpenseText('rupee five tea', refDate);
    assert.equal(prefixRupeeWord.ok, true);
    assert.equal(prefixRupeeWord.title, 'Tea');
    assert.equal(prefixRupeeWord.amount, 5);

    const prefixRupeesFor = parseExpenseText('rupees five for tea', refDate);
    assert.equal(prefixRupeesFor.ok, true);
    assert.equal(prefixRupeesFor.title, 'Tea');
    assert.equal(prefixRupeesFor.amount, 5);

    const trailingWordNum = parseExpenseText('tea five', refDate);
    assert.equal(trailingWordNum.ok, true);
    assert.equal(trailingWordNum.title, 'Tea');
    assert.equal(trailingWordNum.amount, 5);

    const screenshotCase1 = parseExpenseList('5 rs dairy milk and chocolate for 10', refDate);
    assert.equal(screenshotCase1.ok, true);
    assert.equal(screenshotCase1.items.length, 2);
    assert.equal(screenshotCase1.items[0].title, 'Dairy milk');
    assert.equal(screenshotCase1.items[0].amount, 5);
    assert.equal(screenshotCase1.items[1].title, 'Chocolate');
    assert.equal(screenshotCase1.items[1].amount, 10);

    const screenshotCase2 = parseExpenseList('10 rs chocolate and five deri milk', refDate);
    assert.equal(screenshotCase2.ok, true);
    assert.equal(screenshotCase2.items.length, 2);
    assert.equal(screenshotCase2.items[0].title, 'Chocolate');
    assert.equal(screenshotCase2.items[0].amount, 10);
    assert.equal(screenshotCase2.items[1].title, 'Dairy milk');
    assert.equal(screenshotCase2.items[1].amount, 5);
  });
});

describe('Expenses & Health REST API', () => {
  let db;
  let server;
  let baseUrl;

  before(async () => {
    db = createDatabase(':memory:');
    const app = createApp(db);
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  async function requestJson(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    const data = await res.json();
    return { status: res.status, data };
  }

  it('creates expense from voice transcript and aggregates day/week/month totals', async () => {
    // Day 1: 2026-12-28 (Monday)
    const create1 = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        text: 'I drank tea for 10 rs',
        reference_date: '2026-12-28'
      })
    });
    assert.equal(create1.status, 201);
    assert.equal(create1.data.title, 'Tea');
    assert.equal(create1.data.amount, 10);
    assert.equal(create1.data.input_method, 'voice');

    // Same week, different day: 2026-12-29 (Tuesday)
    const create2 = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Bus Ticket',
        amount: 35,
        category: 'Transport',
        expense_date: '2026-12-29'
      })
    });
    assert.equal(create2.status, 201);

    // Same month, earlier week: 2026-12-10
    const create3 = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Groceries',
        amount: 200,
        category: 'Groceries',
        expense_date: '2026-12-10'
      })
    });
    assert.equal(create3.status, 201);

    // Day view for 2026-12-28
    const dayView = await requestJson('/api/expenses?period=day&date=2026-12-28');
    assert.equal(dayView.status, 200);
    assert.equal(dayView.data.items.length, 1);
    assert.equal(dayView.data.summary.day.total, 10);
    assert.equal(dayView.data.summary.week.total, 45);
    assert.equal(dayView.data.summary.month.total, 245);
    assert.equal(dayView.data.breakdown.byDay.length, 3);
    assert.equal(dayView.data.breakdown.byWeek.length, 2);
    assert.equal(dayView.data.breakdown.byMonth.length, 1);
  });

  it('updates and deletes expenses', async () => {
    const created = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Snack',
        amount: 20,
        expense_date: '2026-12-28'
      })
    });
    const id = created.data.id;

    const updated = await requestJson(`/api/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ title: 'Samosa', amount: 25 })
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.title, 'Samosa');
    assert.equal(updated.data.amount, 25);

    const deleted = await requestJson(`/api/expenses/${id}`, { method: 'DELETE' });
    assert.equal(deleted.status, 200);
    assert.equal(deleted.data.deleted, true);
  });

  it('creates, lists, updates, and deletes health logs including voice input', async () => {
    const created = await requestJson('/api/health', {
      method: 'POST',
      body: JSON.stringify({
        text: 'I eaten fish today',
        reference_date: '2026-12-28'
      })
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.title, 'Fish');
    assert.equal(created.data.entry_date, '2026-12-28');
    assert.equal(created.data.category, 'Meal');
    assert.equal(created.data.input_method, 'voice');

    const list = await requestJson('/api/health?period=day&date=2026-12-28');
    assert.equal(list.status, 200);
    assert.equal(list.data.items.length, 1);
    assert.equal(list.data.summary.day.count, 1);

    const updated = await requestJson(`/api/health/${created.data.id}`, {
      method: 'PUT',
      body: JSON.stringify({ meal_type: 'Lunch', quantity: '150g' })
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.meal_type, 'Lunch');
    assert.equal(updated.data.quantity, '150g');

    const deleted = await requestJson(`/api/health/${created.data.id}`, { method: 'DELETE' });
    assert.equal(deleted.status, 200);
    assert.equal(deleted.data.deleted, true);
  });

  it('allows CORS requests from Angular dev server http://localhost:4200', async () => {
    const res = await fetch(`${baseUrl}/api/expenses`, {
      headers: { Origin: 'http://localhost:4200' }
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
  });

  it('accepts speech alternatives and Tamil voice input via REST API', async () => {
    const expRes = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        text: 'I drank tea for tennis',
        alternatives: ['I drank tea for 10 rs'],
        reference_date: '2026-12-28'
      })
    });
    assert.equal(expRes.status, 201);
    assert.equal(expRes.data.title, 'Tea');
    assert.equal(expRes.data.amount, 10);

    const healthRes = await requestJson('/api/health', {
      method: 'POST',
      body: JSON.stringify({
        text: 'நான் இன்னைக்கு மீன் சாப்பிட்டேன்',
        reference_date: '2026-12-28'
      })
    });
    assert.equal(healthRes.status, 201);
    assert.equal(healthRes.data.title, 'மீன்');
    assert.equal(healthRes.data.entry_date, '2026-12-28');

    const multiExpRes = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        text: '400 rs spend on product and 50 rs on chocolate',
        reference_date: '2026-12-29'
      })
    });
    assert.equal(multiExpRes.status, 201);
    assert.equal(multiExpRes.data.multiple, true);
    assert.equal(multiExpRes.data.count, 2);
    assert.equal(multiExpRes.data.items[0].title, 'Product');
    assert.equal(multiExpRes.data.items[0].amount, 400);
    assert.equal(multiExpRes.data.items[1].title, 'Chocolate');
    assert.equal(multiExpRes.data.items[1].amount, 50);
  });
});
