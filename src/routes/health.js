import { Router } from 'express';
import {
  getLocalToday,
  getMonthRange,
  getWeekRange,
  isValidDateString,
  normalizeDate
} from '../dateUtils.js';
import { parseBestHealthCandidate, parseHealthText } from '../parser.js';

export function createHealthRouter(db) {
  const router = Router();

  // Preview natural language / voice parsing without saving
  router.post('/parse', (req, res) => {
    const { text, transcript, alternatives, reference_date } = req.body || {};
    const input = transcript ?? text ?? '';
    const parsed = Array.isArray(alternatives)
      ? parseBestHealthCandidate(input, alternatives, normalizeDate(reference_date))
      : parseHealthText(input, normalizeDate(reference_date));
    res.json(parsed);
  });

  // List health logs + summary + date-wise breakdown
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

    const conditions = [];
    const params = [];

    if (period === 'day') {
      conditions.push('entry_date = ?');
      params.push(refDate);
    } else if (period === 'week') {
      conditions.push('entry_date BETWEEN ? AND ?');
      params.push(week.startDate, week.endDate);
    } else if (period === 'month') {
      conditions.push('entry_date BETWEEN ? AND ?');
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
      .prepare(`SELECT * FROM health_logs ${whereClause} ORDER BY entry_date DESC, id DESC`)
      .all(...params);

    const dayCount = db
      .prepare('SELECT COUNT(*) AS count FROM health_logs WHERE entry_date = ?')
      .get(refDate).count;

    const weekCount = db
      .prepare('SELECT COUNT(*) AS count FROM health_logs WHERE entry_date BETWEEN ? AND ?')
      .get(week.startDate, week.endDate).count;

    const monthCount = db
      .prepare('SELECT COUNT(*) AS count FROM health_logs WHERE entry_date BETWEEN ? AND ?')
      .get(month.startDate, month.endDate).count;

    const totalCount = db.prepare('SELECT COUNT(*) AS count FROM health_logs').get().count;

    const byDate = db
      .prepare(
        `SELECT
           entry_date AS date,
           COUNT(*) AS count,
           SUM(CASE WHEN category = 'Meal' THEN 1 ELSE 0 END) AS meals,
           SUM(CASE WHEN category = 'Hydration' THEN 1 ELSE 0 END) AS hydration,
           SUM(CASE WHEN category = 'Exercise' THEN 1 ELSE 0 END) AS exercise,
           SUM(CASE WHEN category = 'Wellness' THEN 1 ELSE 0 END) AS wellness
         FROM health_logs
         GROUP BY entry_date
         ORDER BY entry_date DESC
         LIMIT 60`
      )
      .all();

    const byCategory = db
      .prepare(
        `SELECT category, COUNT(*) AS count
         FROM health_logs ${whereClause}
         GROUP BY category
         ORDER BY count DESC`
      )
      .all(...params);

    res.json({
      period,
      date: refDate,
      items,
      summary: {
        day: { date: refDate, count: Number(dayCount) },
        week: { ...week, count: Number(weekCount) },
        month: { ...month, count: Number(monthCount) },
        all: { count: Number(totalCount) },
        byCategory
      },
      byDate
    });
  });

  // Save a health log (structured OR natural voice/text like "I eaten fish today")
  router.post('/', (req, res) => {
    const body = req.body || {};
    const referenceDate = normalizeDate(body.reference_date || body.entry_date, getLocalToday());

    let title = typeof body.title === 'string' ? body.title.trim() : '';
    let category = typeof body.category === 'string' ? body.category.trim() : '';
    let mealType = typeof body.meal_type === 'string' ? body.meal_type.trim() : '';
    let quantity = typeof body.quantity === 'string' ? body.quantity.trim() : '';
    let entryDate = body.entry_date;
    let inputMethod = body.input_method === 'voice' ? 'voice' : 'manual';
    let rawTranscript = typeof body.raw_transcript === 'string' ? body.raw_transcript.trim() : '';
    const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

    const naturalText = body.transcript ?? body.text;
    if (typeof naturalText === 'string' && naturalText.trim() && !title) {
      const parsed = Array.isArray(body.alternatives)
        ? parseBestHealthCandidate(naturalText, body.alternatives, referenceDate)
        : parseHealthText(naturalText, referenceDate);
      if (!parsed.ok) {
        return res.status(400).json({
          error: parsed.reason || 'Could not understand health entry.',
          parsed
        });
      }
      title = parsed.title;
      category = category || parsed.category;
      mealType = mealType || parsed.meal_type;
      quantity = quantity || parsed.quantity;
      entryDate = entryDate || parsed.entry_date;
      rawTranscript = rawTranscript || parsed.raw_transcript;
      if (!body.input_method) inputMethod = 'voice';
    }

    if (!title) {
      return res.status(400).json({ error: 'Health entry description/title is required.' });
    }

    const finalDate = isValidDateString(entryDate) ? entryDate : referenceDate;
    const finalCategory = category || 'Meal';
    const finalMealType = mealType || 'General';
    const now = new Date().toISOString();

    const result = db
      .prepare(
        `INSERT INTO health_logs (title, category, meal_type, quantity, entry_date, input_method, raw_transcript, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        title,
        finalCategory,
        finalMealType,
        quantity,
        finalDate,
        inputMethod,
        rawTranscript,
        notes,
        now,
        now
      );

    const created = db
      .prepare('SELECT * FROM health_logs WHERE id = ?')
      .get(Number(result.lastInsertRowid));

    return res.status(201).json(created);
  });

  // Update a health log
  router.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid health log ID.' });
    }

    const existing = db.prepare('SELECT * FROM health_logs WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Health log not found.' });
    }

    const body = req.body || {};
    const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : existing.title;
    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim()
        : existing.category;
    const mealType =
      typeof body.meal_type === 'string' && body.meal_type.trim()
        ? body.meal_type.trim()
        : existing.meal_type;
    const quantity = typeof body.quantity === 'string' ? body.quantity.trim() : existing.quantity;
    const entryDate = isValidDateString(body.entry_date) ? body.entry_date : existing.entry_date;
    const notes = typeof body.notes === 'string' ? body.notes.trim() : existing.notes;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE health_logs
       SET title = ?, category = ?, meal_type = ?, quantity = ?, entry_date = ?, notes = ?, updated_at = ?
       WHERE id = ?`
    ).run(title, category, mealType, quantity, entryDate, notes, now, id);

    const updated = db.prepare('SELECT * FROM health_logs WHERE id = ?').get(id);
    return res.json(updated);
  });

  // Delete a health log
  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid health log ID.' });
    }

    const info = db.prepare('DELETE FROM health_logs WHERE id = ?').run(id);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Health log not found.' });
    }

    return res.json({ deleted: true, id });
  });

  return router;
}
