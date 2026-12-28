import { getLocalToday, isValidDateString, shiftDate } from './dateUtils.js';

const NUMBER_WORDS = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90
};

const SCALE_WORDS = {
  hundred: 100,
  thousand: 1000,
  lakh: 100000,
  lac: 100000
};

const EXPENSE_CATEGORY_RULES = [
  {
    category: 'Food & Drinks',
    keywords: [
      'tea', 'chai', 'coffee', 'espresso', 'latte', 'juice', 'lassi', 'shake',
      'breakfast', 'lunch', 'dinner', 'snack', 'snacks', 'tiffin', 'meal',
      'biryani', 'dosa', 'idli', 'vada', 'samosa', 'puff', 'cake', 'biscuit',
      'pizza', 'burger', 'sandwich', 'noodles', 'food', 'restaurant', 'cafe',
      'hotel', 'canteen', 'bakery', 'zomato', 'swiggy', 'drank', 'ate', 'eaten',
      'water bottle', 'cool drink', 'soda', 'ice cream', 'sweets'
    ]
  },
  {
    category: 'Groceries',
    keywords: [
      'milk', 'curd', 'yogurt', 'bread', 'butter', 'paneer', 'cheese', 'egg',
      'eggs', 'fish', 'chicken', 'mutton', 'vegetable', 'vegetables', 'veggies',
      'tomato', 'onion', 'potato', 'fruit', 'fruits', 'apple', 'banana',
      'rice', 'atta', 'flour', 'dal', 'oil', 'sugar', 'salt', 'spices',
      'grocery', 'groceries', 'kirana', 'supermarket', 'ration', 'bigbasket',
      'blinkit', 'zepto', 'instamart'
    ]
  },
  {
    category: 'Transport',
    keywords: [
      'auto', 'rickshaw', 'uber', 'ola', 'rapido', 'cab', 'taxi', 'bus',
      'metro', 'train', 'flight', 'ticket', 'petrol', 'diesel', 'fuel', 'gas',
      'parking', 'toll', 'commute', 'travel', 'fare', 'ride'
    ]
  },
  {
    category: 'Bills & Utilities',
    keywords: [
      'bill', 'electricity', 'power', 'current', 'wifi', 'internet', 'broadband',
      'recharge', 'mobile', 'phone', 'dth', 'water bill', 'rent', 'maintenance',
      'emi', 'subscription', 'cylinder', 'lpg'
    ]
  },
  {
    category: 'Healthcare',
    keywords: [
      'medicine', 'medicines', 'tablet', 'tablets', 'pill', 'syrup', 'pharmacy',
      'medical', 'doctor', 'clinic', 'hospital', 'checkup', 'lab', 'scan',
      'vitamin', 'protein', 'supplement', 'bandage'
    ]
  },
  {
    category: 'Shopping',
    keywords: [
      'shirt', 'pant', 'jeans', 'dress', 'shoes', 'slipper', 'clothes', 'bag',
      'watch', 'amazon', 'flipkart', 'myntra', 'shopping', 'gift', 'book',
      'stationery', 'pen', 'charger', 'earphones'
    ]
  },
  {
    category: 'Entertainment',
    keywords: [
      'movie', 'cinema', 'theatre', 'netflix', 'prime', 'hotstar', 'spotify',
      'game', 'outing', 'park', 'concert', 'event'
    ]
  }
];

const MONTHS = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12
};

export function wordsToNumber(phrase) {
  const tokens = phrase
    .toLowerCase()
    .replace(/[^a-z\s-]/g, ' ')
    .replace(/-/g, ' ')
    .split(/\s+/)
    .filter((t) => t && t !== 'and');

  if (tokens.length === 0) return null;

  let total = 0;
  let current = 0;
  let matchedAny = false;

  for (const token of tokens) {
    if (token in NUMBER_WORDS) {
      current += NUMBER_WORDS[token];
      matchedAny = true;
    } else if (token in SCALE_WORDS) {
      matchedAny = true;
      const scale = SCALE_WORDS[token];
      if (current === 0) current = 1;
      current *= scale;
      if (scale >= 1000) {
        total += current;
        current = 0;
      }
    } else {
      return null;
    }
  }

  if (!matchedAny) return null;
  const result = total + current;
  return result > 0 ? result : null;
}

/**
 * Extracts explicit or relative date mentions from spoken/typed text
 * and returns { date, cleanedText }.
 */
export function extractDateFromText(text, referenceDate = getLocalToday()) {
  let cleaned = text;
  let date = isValidDateString(referenceDate) ? referenceDate : getLocalToday();

  // Explicit YYYY-MM-DD
  const isoMatch = cleaned.match(/\b(?:on\s+)?(\d{4}-\d{2}-\d{2})\b/i);
  if (isoMatch && isValidDateString(isoMatch[1])) {
    date = isoMatch[1];
    cleaned = cleaned.replace(isoMatch[0], ' ');
    return { date, cleanedText: normalizeWhitespace(cleaned) };
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = cleaned.match(/\b(?:on\s+)?(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/i);
  if (dmyMatch) {
    const candidate = `${dmyMatch[3]}-${String(Number(dmyMatch[2])).padStart(2, '0')}-${String(Number(dmyMatch[1])).padStart(2, '0')}`;
    if (isValidDateString(candidate)) {
      date = candidate;
      cleaned = cleaned.replace(dmyMatch[0], ' ');
      return { date, cleanedText: normalizeWhitespace(cleaned) };
    }
  }

  // Relative phrases
  if (/\bday\s+before\s+yesterday\b/i.test(cleaned)) {
    date = shiftDate(date, -2);
    cleaned = cleaned.replace(/\b(?:on\s+)?day\s+before\s+yesterday\b/gi, ' ');
    return { date, cleanedText: normalizeWhitespace(cleaned) };
  }

  const daysAgoMatch = cleaned.match(/\b(\d+)\s+days?\s+ago\b/i);
  if (daysAgoMatch) {
    const days = Number(daysAgoMatch[1]);
    if (days >= 0 && days <= 365) {
      date = shiftDate(date, -days);
      cleaned = cleaned.replace(daysAgoMatch[0], ' ');
      return { date, cleanedText: normalizeWhitespace(cleaned) };
    }
  }

  if (/\byesterday\b/i.test(cleaned)) {
    date = shiftDate(date, -1);
    cleaned = cleaned.replace(/\b(?:on\s+)?yesterday\b/gi, ' ');
    return { date, cleanedText: normalizeWhitespace(cleaned) };
  }

  if (/\btoday\b/i.test(cleaned)) {
    cleaned = cleaned.replace(/\b(?:on\s+|for\s+)?today(?:'s)?\b/gi, ' ');
    return { date, cleanedText: normalizeWhitespace(cleaned) };
  }

  // "on 28 dec" or "28 december" or "dec 28"
  const monthNames = Object.keys(MONTHS).join('|');
  const dayMonthRegex = new RegExp(`\\b(?:on\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})(?:\\s+(\\d{4}))?\\b`, 'i');
  const dmMatch = cleaned.match(dayMonthRegex);
  if (dmMatch) {
    const day = Number(dmMatch[1]);
    const month = MONTHS[dmMatch[2].toLowerCase()];
    const year = dmMatch[3] ? Number(dmMatch[3]) : Number(date.slice(0, 4));
    const candidate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (isValidDateString(candidate)) {
      date = candidate;
      cleaned = cleaned.replace(dmMatch[0], ' ');
      return { date, cleanedText: normalizeWhitespace(cleaned) };
    }
  }

  const monthDayRegex = new RegExp(`\\b(?:on\\s+)?(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?\\b`, 'i');
  const mdMatch = cleaned.match(monthDayRegex);
  if (mdMatch) {
    const month = MONTHS[mdMatch[1].toLowerCase()];
    const day = Number(mdMatch[2]);
    const year = mdMatch[3] ? Number(mdMatch[3]) : Number(date.slice(0, 4));
    const candidate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (isValidDateString(candidate)) {
      date = candidate;
      cleaned = cleaned.replace(mdMatch[0], ' ');
      return { date, cleanedText: normalizeWhitespace(cleaned) };
    }
  }

  return { date, cleanedText: normalizeWhitespace(cleaned) };
}

export function inferExpenseCategory(text) {
  const lower = text.toLowerCase();
  for (const rule of EXPENSE_CATEGORY_RULES) {
    for (const kw of rule.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
        return rule.category;
      }
    }
  }
  return 'Other';
}

/**
 * Parses spoken or typed expense text such as:
 * - "I drank tea for 10 rs"
 * - "paid 45 rupees for auto yesterday"
 * - "coffee 25"
 * - "spent two hundred on groceries"
 */
export function parseExpenseText(rawText, referenceDate = getLocalToday()) {
  const original = normalizeWhitespace(String(rawText || ''));
  if (!original) {
    return {
      ok: false,
      title: '',
      amount: null,
      category: 'Other',
      expense_date: normalizeDateOrToday(referenceDate),
      raw_transcript: '',
      confidence: 'low',
      reason: 'Empty input'
    };
  }

  const { date, cleanedText: dateStripped } = extractDateFromText(original, referenceDate);

  let amount = null;
  let remaining = dateStripped;

  // Pattern 1: Number with explicit currency suffix ("10 rs", "10/-", "10 rupees", "10 inr", "10 bucks")
  const suffixCurrencyMatch = remaining.match(
    /(?:(?:for|of|at|worth|cost|around|about)\s+)?(\d+(?:[.,]\d{1,2})?)\s*(?:\/-|\s*(?:rs\.?|rupees?|inr|bucks|₹))\b/i
  ) || remaining.match(/(\d+(?:[.,]\d{1,2})?)\s*\/-/i);

  if (suffixCurrencyMatch) {
    amount = parseAmountValue(suffixCurrencyMatch[1]);
    remaining = remaining.replace(suffixCurrencyMatch[0], ' ');
  }

  // Pattern 2: Currency prefix ("₹10", "Rs 10", "Rs. 10.50", "INR 50")
  if (amount === null) {
    const prefixCurrencyMatch = remaining.match(
      /(?:(?:for|of|paid|spent)\s+)?(?:₹|rs\.?|rupees?|inr)\s*(\d+(?:[.,]\d{1,2})?)\b/i
    );
    if (prefixCurrencyMatch) {
      amount = parseAmountValue(prefixCurrencyMatch[1]);
      remaining = remaining.replace(prefixCurrencyMatch[0], ' ');
    }
  }

  // Pattern 3: Word-number with currency ("ten rupees", "for twenty rs", "spent fifty on ...")
  if (amount === null) {
    const wordSeq = '[a-z-]+(?:\\s+(?:and\\s+)?[a-z-]+){0,4}';
    const wordCurrencyRegex = new RegExp(
      `(?:(?:for|of|spent|paid)\\s+)?(${wordSeq})\\s+(?:rs\\.?|rupees?|inr|bucks)\\b`,
      'i'
    );
    const wordMatch = remaining.match(wordCurrencyRegex);
    if (wordMatch) {
      const parsedWordNum = wordsToNumber(wordMatch[1]);
      if (parsedWordNum !== null) {
        amount = parsedWordNum;
        remaining = remaining.replace(wordMatch[0], ' ');
      }
    }
  }

  // Pattern 4: "for 10", "spent 50", "paid 120" (numeric without currency word)
  if (amount === null) {
    const verbAmountMatch = remaining.match(
      /\b(?:for|spent|paid|cost|worth|of)\s+(\d+(?:[.,]\d{1,2})?)\b/i
    );
    if (verbAmountMatch) {
      amount = parseAmountValue(verbAmountMatch[1]);
      remaining = remaining.replace(verbAmountMatch[0], ' ');
    }
  }

  // Pattern 5: Word-number right after spent/paid/for ("spent fifty on lunch", "tea for ten")
  if (amount === null) {
    const wordSeq = '[a-z-]+(?:\\s+(?:and\\s+)?[a-z-]+){0,3}';
    const verbWordMatch = remaining.match(
      new RegExp(`\\b(?:for|spent|paid)\\s+(${wordSeq})(?=\\s+(?:on|for|at)\\b|$)`, 'i')
    );
    if (verbWordMatch) {
      const parsedWordNum = wordsToNumber(verbWordMatch[1]);
      if (parsedWordNum !== null) {
        amount = parsedWordNum;
        remaining = remaining.replace(verbWordMatch[0], ' ');
      }
    }
  }

  // Pattern 6: Trailing or standalone number fallback ("tea 10", "10 tea")
  if (amount === null) {
    const trailingNumberMatch = remaining.match(/\b(\d+(?:[.,]\d{1,2})?)\b\s*$/);
    if (trailingNumberMatch) {
      amount = parseAmountValue(trailingNumberMatch[1]);
      remaining = remaining.replace(trailingNumberMatch[0], ' ');
    } else {
      const anyNumberMatch = remaining.match(/\b(\d+(?:[.,]\d{1,2})?)\b/);
      if (anyNumberMatch) {
        amount = parseAmountValue(anyNumberMatch[1]);
        remaining = remaining.replace(anyNumberMatch[0], ' ');
      }
    }
  }

  const title = cleanExpenseTitle(remaining) || cleanExpenseTitle(dateStripped);
  const category = inferExpenseCategory(`${original} ${title}`);
  const ok = Boolean(title && amount !== null && amount > 0);

  return {
    ok,
    title: title || 'Expense',
    amount,
    category,
    expense_date: date,
    raw_transcript: original,
    confidence: ok ? 'high' : 'low',
    reason: ok
      ? ''
      : amount === null
        ? 'Could not detect an expense amount (for example, try "I drank tea for 10 rs").'
        : 'Could not detect the expense item.'
  };
}

/**
 * Parses spoken or typed health log text such as:
 * - "I eaten fish today"
 * - "I ate 2 boiled eggs for breakfast yesterday"
 * - "drank 2 liters of water today"
 * - "walked 30 minutes"
 */
export function parseHealthText(rawText, referenceDate = getLocalToday()) {
  const original = normalizeWhitespace(String(rawText || ''));
  if (!original) {
    return {
      ok: false,
      title: '',
      category: 'Meal',
      meal_type: 'General',
      quantity: '',
      entry_date: normalizeDateOrToday(referenceDate),
      raw_transcript: '',
      confidence: 'low',
      reason: 'Empty input'
    };
  }

  const { date, cleanedText: dateStripped } = extractDateFromText(original, referenceDate);
  let remaining = dateStripped;

  // Detect meal slot
  let mealType = 'General';
  const mealMatches = [
    { slot: 'Breakfast', regex: /\b(?:for|in|at)?\s*(?:my\s+)?breakfast\b/i },
    { slot: 'Lunch', regex: /\b(?:for|in|at)?\s*(?:my\s+)?lunch\b/i },
    { slot: 'Dinner', regex: /\b(?:for|in|at)?\s*(?:my\s+)?dinner\b/i },
    { slot: 'Snack', regex: /\b(?:for|as)?\s*(?:evening\s+|morning\s+)?snacks?\b/i }
  ];

  for (const m of mealMatches) {
    if (m.regex.test(remaining)) {
      mealType = m.slot;
      remaining = remaining.replace(m.regex, ' ');
      break;
    }
  }

  const lower = original.toLowerCase();

  // Detect category
  let category = 'Meal';
  if (/\b(water|hydrated|hydration|electrolyte|ors|liters?|litres?|glasses?\s+of\s+water)\b/i.test(lower)) {
    category = 'Hydration';
  } else if (
    /\b(walk|walked|walking|run|ran|running|jog|jogged|gym|workout|exercise|exercised|yoga|cycle|cycling|swim|swimming|steps|km|pushups?|squats?|stretch)\b/i.test(
      lower
    )
  ) {
    category = 'Exercise';
  } else if (
    /\b(sleep|slept|nap|tablet|medicine|pill|vitamin|supplement|bp|blood\s*pressure|sugar|glucose|weight|kg|headache|fever|cold|meditate|meditation)\b/i.test(
      lower
    )
  ) {
    category = 'Wellness';
  }

  // Extract optional quantity metric
  let quantity = '';
  const qtyMatch = dateStripped.match(
    /\b(\d+(?:\.\d+)?\s*(?:glasses?|cups?|bowls?|plates?|pieces?|slices?|liters?|litres?|l|ml|g|grams?|kg|mins?|minutes?|hours?|hrs?|km|steps|tablets?|pills?))\b/i
  );
  if (qtyMatch) {
    quantity = normalizeWhitespace(qtyMatch[1]);
  }

  // Clean title
  let title = cleanHealthTitle(remaining, category);
  if (!title) {
    title = cleanHealthTitle(dateStripped, category) || capitalizeFirst(original);
  }

  return {
    ok: Boolean(title),
    title,
    category,
    meal_type: category === 'Meal' ? mealType : 'General',
    quantity,
    entry_date: date,
    raw_transcript: original,
    confidence: title ? 'high' : 'low',
    reason: title ? '' : 'Could not parse health entry.'
  };
}

function cleanExpenseTitle(text) {
  let cleaned = normalizeWhitespace(text)
    .replace(/^(?:i\s+)?(?:have\s+|had\s+)?(?:just\s+)?(?:drank|drink|ate|eaten|eat|bought|buy|spent|spend|paid|pay|ordered|order|got|took|take|used)\s+/i, '')
    .replace(/^(?:my|the|a|an|some|on|for|to)\s+/i, '')
    .replace(/\b(?:rs\.?|rupees?|inr|bucks|₹)\b/gi, ' ')
    .replace(/\b(?:for|on|at|of)\s*$/i, '')
    .replace(/^[-–—:,.\s]+|[-–—:,.\s]+$/g, '');

  cleaned = normalizeWhitespace(cleaned);
  return cleaned ? capitalizeFirst(cleaned) : '';
}

function cleanHealthTitle(text, category) {
  let cleaned = normalizeWhitespace(text);

  if (category === 'Meal' || category === 'Hydration') {
    cleaned = cleaned.replace(
      /^(?:i\s+)?(?:have\s+|had\s+|just\s+)?(?:eaten|ate|eat|drank|drink|had|took|consumed|finished)\s+/i,
      ''
    );
  } else if (category === 'Exercise') {
    cleaned = cleaned.replace(/^(?:i\s+)?(?:have\s+)?(?:did|done|completed)\s+/i, '');
  } else {
    cleaned = cleaned.replace(/^(?:i\s+)?(?:have\s+)?(?:took|take)\s+/i, '');
  }

  cleaned = cleaned
    .replace(/^(?:the|some|a|an)\s+/i, '')
    .replace(/\b(?:on|for|at|in)\s*$/i, '')
    .replace(/^[-–—:,.\s]+|[-–—:,.\s]+$/g, '');

  cleaned = normalizeWhitespace(cleaned);
  return cleaned ? capitalizeFirst(cleaned) : '';
}

function parseAmountValue(raw) {
  const num = Number(String(raw).replace(',', '.'));
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100) / 100;
}

function normalizeWhitespace(value) {
  return value.replace(/\s+/g, ' ').trim();
}

function capitalizeFirst(value) {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function normalizeDateOrToday(referenceDate) {
  return isValidDateString(referenceDate) ? referenceDate : getLocalToday();
}
