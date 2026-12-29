import { Router } from 'express';
import {
  formatMonthLabel,
  getLocalToday,
  getMonthRange,
  getWeekRange,
  isValidDateString,
  normalizeDate
} from '../dateUtils.js';
import { inferExpenseCategory, parseBestExpenseCandidate, parseExpenseText } from '../parser.js';

export function createExpenseRouter(db) {
  const router = Router();

  // Preview natural language / voice parsing without saving
  router.post('/parse', (req, res) => {
    const { text, transcript, alternatives, reference_date } = req.body || {};
    const input = transcript ?? text ?? '';
    const parsed = Array.isArray(alternatives)
      ? parseBestExpenseCandidate(input, alternatives, normalizeDate(reference_date))
      : parseExpenseText(input, normalizeDate(reference_date));
    res.json(parsed);
  });

  // List expenses + Day/Week/Month summaries and breakdowns
  router.get('/', (req, res) => {
    const period = ['day', 'week', 'month', 'all'].includes(req.query.period)
      ? req.query.period
      : 'day';
    const refDate = normalizeDate(req.query.date, getLocalToday());
    const categoryFilter =
      typeof req.query.category === 'string' && req.query.category !== 'All'
        ? req.query.category.trim()
        : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

    const week = getWeekRange(refDate);
    const month = getMonthRange(refDate);

    // Build filter SQL for the requested period
    const conditions = [];
    const params = [];

    if (period === 'day') {
      conditions.push('expense_date = ?');
      params.push(refDate);
    } else if (period === 'week') {
      conditions.push('expense_date BETWEEN ? AND ?');
      params.push(week.startDate, week.endDate);
    } else if (period === 'month') {
      conditions.push('expense_date BETWEEN ? AND ?');
      params.push(month.startDate, month.endDate);
    }

    if (categoryFilter) {
      conditions.push('category = ?');
      params.push(categoryFilter);
    }

    if (search) {
      conditions.push('(LOWER(title) LIKE ? OR LOWER(notes) LIKE ? OR LOWER(raw_transcript) LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const items = db
      .prepare(`SELECT * FROM expenses ${whereClause} ORDER BY expense_date DESC, id DESC`)
      .all(...params);

    // Summary KPIs relative to refDate (and today)
    const dayStats = db
      .prepare(
        'SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count FROM expenses WHERE expense_date = ?'
      )
      .get(refDate);

    const weekStats = db
      .prepare(
        'SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count FROM expenses WHERE expense_date BETWEEN ? AND ?'
      )
      .get(week.startDate, week.endDate);

    const monthStats = db
      .prepare(
        'SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count FROM expenses WHERE expense_date BETWEEN ? AND ?'
      )
      .get(month.startDate, month.endDate);

    const allStats = db
      .prepare('SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count FROM expenses')
      .get();

    // Day-wise totals (most recent 31 days with entries, or within selected month when period === 'month')
    const byDayRows = db
      .prepare(
        `SELECT expense_date AS date, ROUND(SUM(amount), 2) AS total, COUNT(*) AS count
         FROM expenses
         GROUP BY expense_date
         ORDER BY expense_date DESC
         LIMIT 60`
      )
      .all();

    // Week-wise totals computed cleanly in JS using our local Monday-Sunday week helper
    const allDatesTotals = db
      .prepare(
        `SELECT expense_date AS date, amount
         FROM expenses
         ORDER BY expense_date DESC`
      )
      .all();

    const weekMap = new Map();
    for (const row of allDatesTotals) {
      const w = getWeekRange(row.date);
      const existing = weekMap.get(w.weekKey) || {
        weekKey: w.weekKey,
        startDate: w.startDate,
        endDate: w.endDate,
        label: w.label,
        total: 0,
        count: 0
      };
      existing.total = roundTwo(existing.total + Number(row.amount));
      existing.count += 1;
      weekMap.set(w.weekKey, existing);
    }
    const byWeek = Array.from(weekMap.values()).sort((a, b) =>
      b.startDate.localeCompare(a.startDate)
    );

    // Month-wise totals
    const byMonthRows = db
      .prepare(
        `SELECT SUBSTR(expense_date, 1, 7) AS month, ROUND(SUM(amount), 2) AS total, COUNT(*) AS count
         FROM expenses
         GROUP BY SUBSTR(expense_date, 1, 7)
         ORDER BY month DESC
         LIMIT 24`
      )
      .all()
      .map((row) => ({
        ...row,
        label: formatMonthLabel(row.month)
      }));

    // Category breakdown for the current filtered period items
    const periodTotal = items.reduce((acc, item) => acc + Number(item.amount), 0);
    const catMap = new Map();
    for (const item of items) {
      const current = catMap.get(item.category) || { category: item.category, total: 0, count: 0 };
      current.total = roundTwo(current.total + Number(item.amount));
      current.count += 1;
      catMap.set(item.category, current);
    }
    const byCategory = Array.from(catMap.values())
      .map((c) => ({
        ...c,
        percentage: periodTotal > 0 ? Math.round((c.total / periodTotal) * 1000) / 10 : 0
      }))
      .sort((a, b) => b.total - a.total);

    res.json({
      period,
      date: refDate,
      items,
      summary: {
        day: {
          date: refDate,
          total: roundTwo(dayStats.total),
          count: Number(dayStats.count)
        },
        week: {
          ...week,
          total: roundTwo(weekStats.total),
          count: Number(weekStats.count)
        },
        month: {
          ...month,
          total: roundTwo(monthStats.total),
          count: Number(monthStats.count)
        },
        all: {
          total: roundTwo(allStats.total),
          count: Number(allStats.count)
        }
      },
      breakdown: {
        byDay: byDayRows,
        byWeek,
        byMonth: byMonthRows,
        byCategory
      }
    });
  });

  // Create expense (structured payload OR natural voice/text payload)
  router.post('/', (req, res) => {
    const body = req.body || {};
    const referenceDate = normalizeDate(body.reference_date || body.expense_date, getLocalToday());

    let title = typeof body.title === 'string' ? body.title.trim() : '';
    let amount = body.amount !== undefined && body.amount !== null && body.amount !== '' ? Number(body.amount) : null;
    let category = typeof body.category === 'string' ? body.category.trim() : '';
    let expenseDate = body.expense_date;
    let inputMethod = body.input_method === 'voice' ? 'voice' : 'manual';
    let rawTranscript = typeof body.raw_transcript === 'string' ? body.raw_transcript.trim() : '';
    const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

    // Support direct voice/text submission via { text } or { transcript } (+ optional alternatives & multi-item splitting)
    const naturalText = body.transcript ?? body.text;
    if (typeof naturalText === 'string' && naturalText.trim() && (!title || amount === null)) {
      const parsed = parseBestExpenseCandidate(
        naturalText,
        Array.isArray(body.alternatives) ? body.alternatives : [],
        referenceDate
      );
      if (!parsed.ok) {
        return res.status(400).json({
          error: parsed.reason || 'Could not understand expense from speech/text.',
          parsed
        });
      }

      if (Array.isArray(parsed.items) && parsed.items.length > 1) {
        const now = new Date().toISOString();
        const insertStmt = db.prepare(
          `INSERT INTO expenses (title, amount, category, expense_date, input_method, raw_transcript, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );
        const selectStmt = db.prepare('SELECT * FROM expenses WHERE id = ?');
        const createdItems = [];

        for (const item of parsed.items) {
          const finalDate = isValidDateString(item.expense_date) ? item.expense_date : referenceDate;
          const finalCategory = item.category || inferExpenseCategory(item.title);
          const result = insertStmt.run(
            item.title,
            roundTwo(item.amount),
            finalCategory,
            finalDate,
            body.input_method === 'manual' ? 'manual' : 'voice',
            item.raw_transcript || naturalText.trim(),
            notes,
            now,
            now
          );
          createdItems.push(selectStmt.get(Number(result.lastInsertRowid)));
        }

        return res.status(201).json({
          ...createdItems[0],
          multiple: true,
          count: createdItems.length,
          items: createdItems
        });
      }

      title = title || parsed.title;
      amount = amount ?? parsed.amount;
      category = category || parsed.category;
      expenseDate = expenseDate || parsed.expense_date;
      rawTranscript = rawTranscript || parsed.raw_transcript;
      if (!body.input_method) inputMethod = 'voice';
    }

    if (!title) {
      return res.status(400).json({ error: 'Expense item/title is required.' });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Expense amount must be a positive number.' });
    }

    const finalDate = isValidDateString(expenseDate) ? expenseDate : referenceDate;
    const finalCategory = category || inferExpenseCategory(title);
    const roundedAmount = roundTwo(amount);
    const now = new Date().toISOString();

    const result = db
      .prepare(
        `INSERT INTO expenses (title, amount, category, expense_date, input_method, raw_transcript, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        title,
        roundedAmount,
        finalCategory,
        finalDate,
        inputMethod,
        rawTranscript,
        notes,
        now,
        now
      );

    const created = db
      .prepare('SELECT * FROM expenses WHERE id = ?')
      .get(Number(result.lastInsertRowid));

    return res.status(201).json(created);
  });

  // Update an expense
  router.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid expense ID.' });
    }

    const existing = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Expense not found.' });
    }

    const body = req.body || {};
    const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : existing.title;
    const amount = body.amount !== undefined ? Number(body.amount) : existing.amount;
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Expense amount must be a positive number.' });
    }

    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim()
        : existing.category;
    const expenseDate = isValidDateString(body.expense_date)
      ? body.expense_date
      : existing.expense_date;
    const notes = typeof body.notes === 'string' ? body.notes.trim() : existing.notes;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE expenses
       SET title = ?, amount = ?, category = ?, expense_date = ?, notes = ?, updated_at = ?
       WHERE id = ?`
    ).run(title, roundTwo(amount), category, expenseDate, notes, now, id);

    const updated = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
    return res.json(updated);
  });

  // Delete an expense
  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid expense ID.' });
    }

    const info = db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Expense not found.' });
    }

    return res.json({ deleted: true, id });
  });

  return router;
}

function roundTwo(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}
