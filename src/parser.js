import { getLocalToday, isValidDateString, shiftDate } from './dateUtils.js';

const ENGLISH_NUMBER_WORDS = {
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

const ENGLISH_SCALE_WORDS = {
  hundred: 100,
  thousand: 1000,
  lakh: 100000,
  lac: 100000
};

// Tamil & Tanglish number words (both formal and colloquial spoken forms)
const TAMIL_NUMBER_WORDS = {
  // 1 - 10
  'ஒன்று': 1, 'ஒன்னு': 1, 'ஒரு': 1, 'onnu': 1, 'ondru': 1,
  'இரண்டு': 2, 'ரெண்டு': 2, 'rendu': 2, 'irandu': 2,
  'மூன்று': 3, 'மூணு': 3, 'moonu': 3, 'moondru': 3,
  'நான்கு': 4, 'நாலு': 4, 'naalu': 4, 'naangu': 4,
  'ஐந்து': 5, 'அஞ்சு': 5, 'anju': 5, 'ainthu': 5, 'ஃபைவ்': 5,
  'ஆறு': 6, 'aaru': 6,
  'ஏழு': 7, 'ezhu': 7, 'aelu': 7,
  'எட்டு': 8, 'ettu': 8,
  'ஒன்பது': 9, 'onbathu': 9, 'ombathu': 9,
  'பத்து': 10, 'pathu': 10, 'டென்': 10,
  // 11 - 19
  'பதினொன்று': 11, 'பதினொன்னு': 11, 'pathinonnu': 11,
  'பன்னிரண்டு': 12, 'பன்னெண்டு': 12, 'pannendu': 12,
  'பதிமூன்று': 13, 'பதிமூணு': 13, 'pathimoonu': 13,
  'பதிநான்கு': 14, 'பதினாலு': 14, 'pathinaalu': 14,
  'பதினைந்து': 15, 'பதினஞ்சு': 15, 'pathinanju': 15,
  'பதினாறு': 16, 'pathinaaru': 16,
  'பதினேழு': 17, 'pathinezhu': 17,
  'பதினெட்டு': 18, 'pathinettu': 18,
  'பத்தொன்பது': 19, 'pathonbathu': 19,
  // Tens & connecting stems
  'இருபது': 20, 'இருவது': 20, 'இருபத்தி': 20, 'இருபத்து': 20, 'இருவத்தி': 20,
  'iruvathu': 20, 'irupathu': 20, 'iruvathi': 20,
  'முப்பது': 30, 'முப்பத்தி': 30, 'முப்பத்து': 30, 'muppathu': 30, 'muppathi': 30,
  'நாற்பது': 40, 'நாப்பது': 40, 'நாற்பத்தி': 40, 'நாப்பத்தி': 40, 'நாப்பத்து': 40,
  'naapathu': 40, 'naarpathu': 40, 'naapathi': 40,
  'ஐம்பது': 50, 'அம்பது': 50, 'ஐம்பத்தி': 50, 'அம்பத்தி': 50, 'அம்பத்து': 50,
  'aimbathu': 50, 'ambathu': 50, 'ambathi': 50,
  'அறுபது': 60, 'அருவது': 60, 'அறுபத்தி': 60, 'அருவத்தி': 60, 'aruvathu': 60,
  'எழுபது': 70, 'எழுபத்தி': 70, 'எழுவத்தி': 70, 'ezhuvathu': 70,
  'எண்பது': 80, 'எம்பது': 80, 'எண்பத்தி': 80, 'எம்பத்தி': 80, 'enbathu': 80, 'embathu': 80,
  'தொண்ணூறு': 90, 'தொண்ணூத்தி': 90, 'தொண்ணூற்று': 90, 'thonnooru': 90,
  // Compound hundreds
  'இருநூறு': 200, 'இருநூத்தி': 200, 'இருநூற்று': 200, 'iranooru': 200,
  'முன்னூறு': 300, 'முன்னூத்தி': 300, 'முன்னூற்று': 300, 'munnooru': 300,
  'நானூறு': 400, 'நானூத்தி': 400, 'நானூற்று': 400, 'naanooru': 400,
  'ஐந்நூறு': 500, 'அஞ்நூறு': 500, 'ஐநூறு': 500, 'ஐந்நூத்தி': 500, 'அஞ்நூத்தி': 500, 'ainooru': 500,
  'அறுநூறு': 600, 'அறுநூத்தி': 600, 'arunooru': 600,
  'எழுநூறு': 700, 'எழுநூத்தி': 700, 'ezhunooru': 700,
  'எண்ணூறு': 800, 'எண்ணூத்தி': 800, 'ennooru': 800,
  'தொள்ளாயிரம்': 900, 'தொள்ளாயிரத்தி': 900, 'thollayiram': 900,
  'ரெண்டாயிரம்': 2000, 'இரண்டாயிரம்': 2000, 'rendayiram': 2000,
  'ஐயாயிரம்': 5000, 'அய்யாயிரம்': 5000
};

const TAMIL_SCALE_WORDS = {
  'நூறு': 100, 'நூத்தி': 100, 'நூற்று': 100, 'nooru': 100, 'noothi': 100,
  'ஆயிரம்': 1000, 'ஆயிரத்தி': 1000, 'ஆயிரத்து': 1000, 'aayiram': 1000, 'aayirathi': 1000
};

const TAMIL_LOANWORD_MAP = {
  'ஆட்டோ': 'Auto',
  'பஸ்': 'Bus',
  'பஸ்ஸு': 'Bus',
  'கேப்': 'Cab',
  'டாக்ஸி': 'Taxi',
  'மெட்ரோ': 'Metro',
  'டிரெயின்': 'Train',
  'ரயில்': 'Train',
  'பைக்': 'Bike',
  'கார்': 'Car',
  'பெட்ரோல்': 'Petrol',
  'டீசல்': 'Diesel',
  'டிக்கெட்': 'Ticket',
  'பார்க்கிங்': 'Parking',
  'டோல்': 'Toll',
  'டீ': 'Tea',
  'தேநீர்': 'Tea',
  'காபி': 'Coffee',
  'ஜூஸ்': 'Juice',
  'டிபன்': 'Tiffin',
  'பிரேக்ஃபாஸ்ட்': 'Breakfast',
  'லஞ்ச்': 'Lunch',
  'டின்னர்': 'Dinner',
  'பிரியாணி': 'Biryani',
  'இட்லி': 'Idli',
  'தோசை': 'Dosa',
  'சமோசா': 'Samosa',
  'பஜ்ஜி': 'Bajji',
  'போண்டா': 'Bonda',
  'சப்பாத்தி': 'Chapathi',
  'பரோட்டா': 'Parotta',
  'ஹோட்டல்': 'Hotel',
  'கேன்டீன்': 'Canteen',
  'பில்': 'Bill',
  'ரீசார்ஜ்': 'Recharge',
  'வைஃபை': 'WiFi',
  'இன்டர்நெட்': 'Internet',
  'கரண்ட்': 'Electricity Bill',
  'ரென்ட்': 'Rent',
  'சிலிண்டர்': 'Cylinder',
  'கேஸ்': 'Gas',
  'மெடிக்கல்': 'Medical',
  'டேப்லெட்': 'Tablet',
  'ஷாப்பிங்': 'Shopping',
  'மூவி': 'Movie',
  'சினிமா': 'Cinema',
  'பிட்சா': 'Pizza',
  'பர்கர்': 'Burger',
  'சிக்கன்': 'Chicken',
  'மட்டன்': 'Mutton',
  'வாக்கிங்': 'Walking',
  'யோகா': 'Yoga',
  'ஜிம்': 'Gym'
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
      'water bottle', 'cool drink', 'soda', 'ice cream', 'sweets', 'chocolate', 'chocolates', 'candy',
      'dairy', 'sapadu', 'sapten', 'kudichen',
      'டீ', 'தேநீர்', 'காபி', 'ஜூஸ்', 'சாப்பாடு', 'டிபன்', 'இட்லி', 'தோசை', 'வடை',
      'பூரி', 'பொங்கல்', 'பிரியாணி', 'சாதம்', 'சமோசா', 'ஹோட்டல்', 'கேன்டீன்', 'பஜ்ஜி', 'போண்டா'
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
      'blinkit', 'zepto', 'instamart', 'paal', 'kaikari', 'meen', 'muttai',
      'பால்', 'தயிர்', 'முட்டை', 'மீன்', 'சிக்கன்', 'மட்டன்', 'காய்கறி', 'பழம்',
      'அரிசி', 'பருப்பு', 'எண்ணெய்', 'சர்க்கரை', 'மளிகை', 'வெங்காயம்', 'தக்காளி'
    ]
  },
  {
    category: 'Transport',
    keywords: [
      'auto', 'rickshaw', 'uber', 'ola', 'rapido', 'cab', 'taxi', 'bus',
      'metro', 'train', 'flight', 'ticket', 'petrol', 'diesel', 'fuel', 'gas',
      'parking', 'toll', 'commute', 'travel', 'fare', 'ride',
      'ஆட்டோ', 'பஸ்', 'பேருந்து', 'ரயில்', 'மெட்ரோ', 'டாக்ஸி', 'கேப்', 'பெட்ரோல்', 'டீசல்', 'டிக்கெட்', 'பார்க்கிங்'
    ]
  },
  {
    category: 'Bills & Utilities',
    keywords: [
      'bill', 'electricity', 'power', 'current', 'wifi', 'internet', 'broadband',
      'recharge', 'mobile', 'phone', 'dth', 'water bill', 'rent', 'maintenance',
      'emi', 'subscription', 'cylinder', 'lpg',
      'கரண்ட்', 'மின்சாரம்', 'பில்', 'ரீசார்ஜ்', 'வைஃபை', 'இன்டர்நெட்', 'வாடகை', 'சிலிண்டர்', 'கேஸ்'
    ]
  },
  {
    category: 'Healthcare',
    keywords: [
      'medicine', 'medicines', 'tablet', 'tablets', 'pill', 'syrup', 'pharmacy',
      'medical', 'doctor', 'clinic', 'hospital', 'checkup', 'lab', 'scan',
      'vitamin', 'protein', 'supplement', 'bandage', 'marunthu', 'mathirai',
      'மருந்து', 'மாத்திரை', 'டாக்டர்', 'மருத்துவமனை', 'ஆஸ்பத்திரி', 'மெடிக்கல்'
    ]
  },
  {
    category: 'Shopping',
    keywords: [
      'shirt', 'pant', 'jeans', 'dress', 'shoes', 'slipper', 'clothes', 'bag',
      'watch', 'amazon', 'flipkart', 'myntra', 'shopping', 'gift', 'book',
      'stationery', 'pen', 'charger', 'earphones', 'product', 'products',
      'துணி', 'சட்டை', 'செருப்பு', 'ஷூ', 'புத்தகம்', 'பேனா', 'பரிசு'
    ]
  },
  {
    category: 'Entertainment',
    keywords: [
      'movie', 'cinema', 'theatre', 'netflix', 'prime', 'hotstar', 'spotify',
      'game', 'outing', 'park', 'concert', 'event', 'padam',
      'சினிமா', 'படம்', 'தியேட்டர்'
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
    .replace(/[.,!?'"():;]/g, ' ')
    .replace(/-/g, ' ')
    .split(/\s+/)
    .map((t) => t.toLowerCase())
    .filter((t) => t && t !== 'and');

  if (tokens.length === 0) return null;

  let total = 0;
  let current = 0;
  let matchedAny = false;

  for (const token of tokens) {
    if (token in ENGLISH_NUMBER_WORDS) {
      current += ENGLISH_NUMBER_WORDS[token];
      matchedAny = true;
    } else if (token in ENGLISH_SCALE_WORDS) {
      matchedAny = true;
      const scale = ENGLISH_SCALE_WORDS[token];
      if (current === 0) current = 1;
      current *= scale;
      if (scale >= 1000) {
        total += current;
        current = 0;
      }
    } else if (token in TAMIL_NUMBER_WORDS) {
      current += TAMIL_NUMBER_WORDS[token];
      matchedAny = true;
    } else if (token in TAMIL_SCALE_WORDS) {
      matchedAny = true;
      const scale = TAMIL_SCALE_WORDS[token];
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
 * Extracts explicit or relative date mentions (English, Tamil, Tanglish)
 * and returns { date, cleanedText }.
 */
export function extractDateFromText(text, referenceDate = getLocalToday()) {
  let cleaned = text;
  let date = isValidDateString(referenceDate) ? referenceDate : getLocalToday();

  const isoMatch = cleaned.match(/\b(?:on\s+)?(\d{4}-\d{2}-\d{2})\b/i);
  if (isoMatch && isValidDateString(isoMatch[1])) {
    date = isoMatch[1];
    cleaned = cleaned.replace(isoMatch[0], ' ');
    return { date, cleanedText: normalizeWhitespace(cleaned) };
  }

  const dmyMatch = cleaned.match(/\b(?:on\s+)?(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/i);
  if (dmyMatch) {
    const candidate = `${dmyMatch[3]}-${String(Number(dmyMatch[2])).padStart(2, '0')}-${String(Number(dmyMatch[1])).padStart(2, '0')}`;
    if (isValidDateString(candidate)) {
      date = candidate;
      cleaned = cleaned.replace(dmyMatch[0], ' ');
      return { date, cleanedText: normalizeWhitespace(cleaned) };
    }
  }

  // Day before yesterday (English / Tamil / Tanglish)
  if (
    /\bday\s+before\s+yesterday\b/i.test(cleaned) ||
    /\b(?:munthanethu|mundhanethu)\b/i.test(cleaned) ||
    /(?:^|\s)(?:முந்தாநேத்து|முந்தா\s*நாள்)(?=$|\s|[.,!?])/u.test(cleaned)
  ) {
    date = shiftDate(date, -2);
    cleaned = cleaned
      .replace(/\b(?:on\s+)?day\s+before\s+yesterday\b/gi, ' ')
      .replace(/\b(?:munthanethu|mundhanethu)\b/gi, ' ')
      .replace(/(?:^|\s)(?:முந்தாநேத்து|முந்தா\s*நாள்)(?=$|\s|[.,!?])/gu, ' ');
    return { date, cleanedText: normalizeWhitespace(cleaned) };
  }

  // N days ago
  const daysAgoMatch = cleaned.match(/\b(\d+)\s+days?\s+ago\b/i);
  if (daysAgoMatch) {
    const days = Number(daysAgoMatch[1]);
    if (days >= 0 && days <= 365) {
      date = shiftDate(date, -days);
      cleaned = cleaned.replace(daysAgoMatch[0], ' ');
      return { date, cleanedText: normalizeWhitespace(cleaned) };
    }
  }

  const tamilDaysAgo = cleaned.match(/(\d+)\s*(?:நாள்|நாளுக்கு|நாட்கள்)\s*(?:முன்|முன்னாடி)/u);
  if (tamilDaysAgo) {
    const days = Number(tamilDaysAgo[1]);
    if (days >= 0 && days <= 365) {
      date = shiftDate(date, -days);
      cleaned = cleaned.replace(tamilDaysAgo[0], ' ');
      return { date, cleanedText: normalizeWhitespace(cleaned) };
    }
  }

  // Yesterday (English / Tamil / Tanglish)
  if (
    /\byesterday\b/i.test(cleaned) ||
    /\b(?:nethu|netru|naethu)\b/i.test(cleaned) ||
    /(?:^|\s)(?:நேற்று|நேத்து)(?=$|\s|[.,!?])/u.test(cleaned)
  ) {
    date = shiftDate(date, -1);
    cleaned = cleaned
      .replace(/\b(?:on\s+)?yesterday\b/gi, ' ')
      .replace(/\b(?:nethu|netru|naethu)\b/gi, ' ')
      .replace(/(?:^|\s)(?:நேற்று|நேத்து)(?=$|\s|[.,!?])/gu, ' ');
    return { date, cleanedText: normalizeWhitespace(cleaned) };
  }

  // Today (English / Tamil / Tanglish)
  if (
    /\btoday\b/i.test(cleaned) ||
    /\b(?:iniku|inniku|innaki|innaiku|innaikku|indru)\b/i.test(cleaned) ||
    /(?:^|\s)(?:இன்று|இன்னைக்கு|இன்னிக்கு|இன்றைக்கு)(?=$|\s|[.,!?])/u.test(cleaned)
  ) {
    cleaned = cleaned
      .replace(/\b(?:on\s+|for\s+)?today(?:'s)?\b/gi, ' ')
      .replace(/\b(?:iniku|inniku|innaki|innaiku|innaikku|indru)\b/gi, ' ')
      .replace(/(?:^|\s)(?:இன்று|இன்னைக்கு|இன்னிக்கு|இன்றைக்கு)(?=$|\s|[.,!?])/gu, ' ');
    return { date, cleanedText: normalizeWhitespace(cleaned) };
  }

  // "on 28 dec" / "dec 28"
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
      const hasTamil = /[\u0B80-\u0BFF]/.test(kw);
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = hasTamil
        ? new RegExp(`(?:^|\\s)${escaped}(?:க்கு|வுக்கு|உக்கு|ல|ல்ல|இல்|உல|யில|ம்)?(?=$|\\s|[.,!?])`, 'u')
        : new RegExp(`\\b${escaped}\\b`, 'i');
      if (regex.test(lower)) {
        return rule.category;
      }
    }
  }
  return 'Other';
}

const QUANTITY_UNIT_SUFFIX_REGEX =
  '(?:days?|weeks?|months?|years?|hrs?|hours?|mins?|minutes?|secs?|seconds?|km|meters?|kg|grams?|gm|ml|liters?|litres?|pieces?|pcs|plates?|cups?|glasses?|bottles?|packs?|times?)';

/**
 * Evaluates primary text + alternative ASR transcripts and returns the strongest expense parse.
 * Supports multi-expense sentences like "400 rs spend on product and 50 rs on chocolate".
 */
export function parseBestExpenseCandidate(primaryText, alternatives = [], referenceDate = getLocalToday()) {
  const candidates = dedupeStrings([primaryText, ...(Array.isArray(alternatives) ? alternatives : [])]);
  const firstMulti = parseExpenseList(candidates[0] || '', referenceDate);

  if (!firstMulti.ok && candidates.length > 1) {
    for (let i = 1; i < candidates.length; i++) {
      const altMulti = parseExpenseList(candidates[i], referenceDate);
      if (altMulti.ok) {
        return {
          ...altMulti.primary,
          items: altMulti.items,
          candidates
        };
      }
    }
  }

  return {
    ...firstMulti.primary,
    items: firstMulti.items,
    candidates
  };
}

/**
 * Splits a transcript into multiple expense items when multiple monetary clauses are present
 * (e.g. "400 rs spend on product and 50 rs on chocolate"), while preserving single items with "and"
 * (e.g. "bought milk and bread 85 rs" or "two hundred and fifty rs for lunch").
 */
export function parseExpenseList(rawText, referenceDate = getLocalToday()) {
  const original = normalizeWhitespace(String(rawText || ''));
  if (!original) {
    const empty = parseExpenseText('', referenceDate);
    return { ok: false, primary: empty, items: [] };
  }

  // Extract a shared sentence-level date (e.g. "yesterday") so clauses without their own date inherit it
  const { date: sentenceDate } = extractDateFromText(original, referenceDate);

  const rawClauses = original
    .split(/\s*(?:,|;|\+|\band\b|\bthen\b|\bplus\b|\balso\b|&|மற்றும்|அப்புறம்)\s*/iu)
    .map((c) => c.trim())
    .filter(Boolean);

  if (rawClauses.length >= 2) {
    // Check if splitting merges number-word scales like "two hundred" + "fifty rs"
    const hasSplitNumberScale = rawClauses.some((clause, idx) => {
      if (idx === 0) return false;
      const prevEndsScale = /\b(?:hundred|thousand|lakh|lac)$/i.test(rawClauses[idx - 1]);
      const currStartsNum = /^(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/i.test(
        clause
      );
      return prevEndsScale && currStartsNum;
    });

    if (!hasSplitNumberScale) {
      // Merge clauses lacking a standalone amount forward (e.g. "milk" + "bread 85 rs")
      const mergedClauses = [];
      let pendingPrefix = '';
      for (const clause of rawClauses) {
        const candidate = pendingPrefix ? `${pendingPrefix} and ${clause}` : clause;
        const parsedCandidate = parseExpenseText(candidate, sentenceDate);
        if (parsedCandidate.ok) {
          mergedClauses.push(candidate);
          pendingPrefix = '';
        } else {
          pendingPrefix = candidate;
        }
      }
      // If a trailing fragment has no amount (e.g. "tea 10 rs and snacks"), treat as single item
      if (!pendingPrefix && mergedClauses.length >= 2) {
        const parsedClauses = mergedClauses.map((clause) => parseExpenseText(clause, sentenceDate));
        if (parsedClauses.every((p) => p.ok)) {
          const items = parsedClauses.map((p) => ({
            ...p,
            raw_transcript: original
          }));
          return {
            ok: true,
            primary: items[0],
            items
          };
        }
      }
    }
  }

  const single = parseExpenseText(original, referenceDate);
  return {
    ok: single.ok,
    primary: single,
    items: single.ok ? [single] : []
  };
}

/**
 * Evaluates primary text + alternative ASR transcripts and returns the strongest health parse.
 */
export function parseBestHealthCandidate(primaryText, alternatives = [], referenceDate = getLocalToday()) {
  const candidates = dedupeStrings([primaryText, ...(Array.isArray(alternatives) ? alternatives : [])]);
  const firstParsed = parseHealthText(candidates[0] || '', referenceDate);

  // If primary failed or fell back to generic while an alternative matches a specific category
  if ((!firstParsed.ok || firstParsed.category === 'Meal') && candidates.length > 1 && !firstParsed.ok) {
    for (let i = 1; i < candidates.length; i++) {
      const altParsed = parseHealthText(candidates[i], referenceDate);
      if (altParsed.ok) {
        return { ...altParsed, candidates };
      }
    }
  }

  return {
    ...firstParsed,
    candidates
  };
}

/**
 * Parses spoken or typed expense text in English, Tamil, or Tanglish.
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

  // Normalize glued currency/digits, "r.s."/"r s", ASR "deri milk", & strip optional wake keyword prefix
  const preNormalized = original
    .replace(/^(?:record|add|log)\s+(?:expenses?|health)\s+/i, '')
    .replace(/^(?:ரிக்கார்ட்|ரெக்கார்ட்)\s+(?:எக்ஸ்பென்ஸ்|ஹெல்த்)\s+/u, '')
    .replace(/\bderi\s+milk\b/gi, 'dairy milk')
    .replace(/\br\.?\s+s\.?\b/gi, 'rs')
    .replace(/(\d)(rs\.?|rupees?|inr|bucks|roobai|rooba|rubai|ruba|rupai|rupay|ரூபாய்க்கு|ரூபாய்|ரூபா|ரூபீஸ்|ரூபி|ரூபீ|ருப்பி|ரூஸ்|ஆர்எஸ்|ரூ)\b/gi, '$1 $2')
    .replace(/(\d)(ரூபாய்க்கு|ரூபாய்|ரூபா|ரூபீஸ்|ரூபி|ரூபீ|ருப்பி|ரூஸ்|ஆர்எஸ்|ரூ)/gu, '$1 $2')
    .replace(/₹\s*(\d)/g, '₹ $1')
    .replace(/(\d+)\s*\/-/g, '$1 /-');

  const { date, cleanedText: dateStripped } = extractDateFromText(preNormalized, referenceDate);

  let amount = null;
  let remaining = dateStripped;

  const CURRENCY_SUFFIX_PATTERN =
    '(?:rs\\.?|rupees?|inr|bucks|roobai|rooba|rubai|ruba|rupai|rupay|ரூபாய்க்கு|ரூபாய்|ரூபா|ரூபீஸ்|ரூபி|ரூபீ|ருப்பி|ரூஸ்|ஆர்எஸ்|ரூ)';

  // Pattern 1: Number with explicit English/Tamil/Tanglish currency suffix
  const suffixCurrencyMatch =
    remaining.match(
      /(?:(?:for|of|at|worth|cost|around|about)\s+)?(\d+(?:[.,]\d{1,2})?)\s*(?:\/-|\s*(?:rs\.?|rupees?|inr|bucks|roobai|rooba|rubai|ruba|rupai|rupay)\b|\s*₹)/i
    ) ||
    remaining.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:ரூபாய்க்கு|ரூபாய்|ரூபா|ரூபீஸ்|ரூபி|ரூபீ|ருப்பி|ரூஸ்|ஆர்எஸ்|ரூ)(?=$|\s|[.,!?])/u) ||
    remaining.match(/(\d+(?:[.,]\d{1,2})?)\s*\/-/i);

  if (suffixCurrencyMatch) {
    amount = parseAmountValue(suffixCurrencyMatch[1]);
    remaining = remaining.replace(suffixCurrencyMatch[0], ' ');
  }

  // Pattern 2: Currency prefix ("₹ 10", "Rs 10", "ரூ. 10")
  if (amount === null) {
    const prefixCurrencyMatch =
      remaining.match(/(?:(?:for|of|paid|spent)\s+)?(?:₹|rs\.?|rupees?|inr)\s*(\d+(?:[.,]\d{1,2})?)\b/i) ||
      remaining.match(/(?:ரூபாய்|ரூபா|ரூபீஸ்|ரூபி|ரூபீ|ருப்பி|ஆர்எஸ்|ரூ\.?)\s*(\d+(?:[.,]\d{1,2})?)/u);
    if (prefixCurrencyMatch) {
      amount = parseAmountValue(prefixCurrencyMatch[1]);
      remaining = remaining.replace(prefixCurrencyMatch[0], ' ');
    }
  }

  // Pattern 3: Word-number (English, Tamil, or Tanglish) before OR after currency marker
  if (amount === null) {
    const tokens = remaining.split(/\s+/).filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const cleanCurr = tokens[i].replace(/[.,!?]+$/g, '');
      if (new RegExp(`^${CURRENCY_SUFFIX_PATTERN}$`, 'iu').test(cleanCurr)) {
        // 3a. Look back up to 5 words for number phrase ("five rupee", "twenty five rupees")
        for (let len = Math.min(5, i); len >= 1; len--) {
          const slice = tokens.slice(i - len, i).join(' ');
          const parsedWordNum = wordsToNumber(slice);
          if (parsedWordNum !== null) {
            amount = parsedWordNum;
            const before = tokens.slice(0, i - len);
            const after = tokens.slice(i + 1);
            remaining = [...before, ...after].join(' ');
            break;
          }
        }
        if (amount !== null) break;

        // 3b. Look forward up to 5 words for number phrase ("rupee five", "rupees twenty five")
        for (let len = Math.min(5, tokens.length - i - 1); len >= 1; len--) {
          const slice = tokens.slice(i + 1, i + 1 + len).join(' ');
          const parsedWordNum = wordsToNumber(slice);
          if (parsedWordNum !== null) {
            amount = parsedWordNum;
            const before = tokens.slice(0, i);
            const after = tokens.slice(i + 1 + len);
            remaining = [...before, ...after].join(' ');
            break;
          }
        }
        if (amount !== null) break;
      }
    }
  }

  // Pattern 4: "for 10", "spent 50", "paid 120" (exclude quantity/duration units like "for 4 days" or "2 kg")
  if (amount === null) {
    const verbAmountMatch = remaining.match(
      new RegExp(
        `\\b(?:for|spent|spend|paid|cost|worth|of)\\s+(\\d+(?:[.,]\\d{1,2})?)(?!\\s*${QUANTITY_UNIT_SUFFIX_REGEX}\\b)\\b`,
        'i'
      )
    );
    if (verbAmountMatch) {
      amount = parseAmountValue(verbAmountMatch[1]);
      remaining = remaining.replace(verbAmountMatch[0], ' ');
    }
  }

  // Pattern 5: Word-number right after spent/paid/for ("spent fifty on lunch", "chocolate for five")
  if (amount === null) {
    const wordSeq = '[a-z-]+(?:\\s+(?:and\\s+)?[a-z-]+){0,3}';
    const verbWordMatch = remaining.match(
      new RegExp(`\\b(?:for|spent|spend|paid)\\s+(${wordSeq})(?=\\s+(?:on|for|at)\\b|$)`, 'i')
    );
    if (verbWordMatch) {
      const parsedWordNum = wordsToNumber(verbWordMatch[1]);
      if (parsedWordNum !== null) {
        amount = parsedWordNum;
        remaining = remaining.replace(verbWordMatch[0], ' ');
      }
    }
  }

  // Pattern 6: Trailing or standalone non-unit number fallback ("tea 10", "tea five")
  if (amount === null) {
    const trailingNumberMatch = remaining.match(
      new RegExp(`(\\d+(?:[.,]\\d{1,2})?)(?!\\s*${QUANTITY_UNIT_SUFFIX_REGEX}\\b)\\s*$`, 'i')
    );
    if (trailingNumberMatch) {
      amount = parseAmountValue(trailingNumberMatch[1]);
      remaining = remaining.replace(trailingNumberMatch[0], ' ');
    } else {
      const anyNumberMatch = remaining.match(
        new RegExp(`(\\d+(?:[.,]\\d{1,2})?)(?!\\s*${QUANTITY_UNIT_SUFFIX_REGEX}\\b)`, 'i')
      );
      if (anyNumberMatch) {
        amount = parseAmountValue(anyNumberMatch[1]);
        remaining = remaining.replace(anyNumberMatch[0], ' ');
      }
    }
  }

  // Pattern 7: Trailing word-number fallback ("tea five", "chocolate twenty five")
  if (amount === null) {
    const tokens = remaining.trim().split(/\s+/).filter(Boolean);
    for (let len = Math.min(4, tokens.length); len >= 1; len--) {
      const slice = tokens.slice(tokens.length - len).join(' ');
      const parsedWordNum = wordsToNumber(slice);
      if (parsedWordNum !== null) {
        amount = parsedWordNum;
        remaining = tokens.slice(0, tokens.length - len).join(' ');
        break;
      }
    }
  }

  // Pattern 8: Leading word-number fallback ("five dairy milk", "ten chocolate")
  if (amount === null) {
    const tokens = remaining.trim().split(/\s+/).filter(Boolean);
    const unitRegex = new RegExp(`^${QUANTITY_UNIT_SUFFIX_REGEX}$`, 'i');
    for (let len = Math.min(4, tokens.length - 1); len >= 1; len--) {
      const slice = tokens.slice(0, len).join(' ');
      const nextWord = (tokens[len] || '').replace(/[.,!?]+$/g, '');
      if (unitRegex.test(nextWord) || /^eggs?$/i.test(nextWord)) continue;
      const parsedWordNum = wordsToNumber(slice);
      if (parsedWordNum !== null) {
        amount = parsedWordNum;
        remaining = tokens.slice(len).join(' ');
        break;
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
        ? 'Could not detect an expense amount (try "I drank tea for 10 rs" or "டீ 10 ரூபாய்").'
        : 'Could not detect the expense item.'
  };
}

/**
 * Parses spoken or typed health log text in English, Tamil, or Tanglish.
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

  // Detect meal slot (English, Tamil, Tanglish)
  let mealType = 'General';
  const mealMatches = [
    {
      slot: 'Breakfast',
      regex: /\b(?:for|in|at)?\s*(?:my\s+)?breakfast\b|\bkalaila\b|(?:^|\s)(?:காலை|காலையில்|காலைல|டிபன்|காலை\s*டிபன்)(?=$|\s|[.,!?])/iu
    },
    {
      slot: 'Lunch',
      regex: /\b(?:for|in|at)?\s*(?:my\s+)?lunch\b|\bmathiyam\b|(?:^|\s)(?:மதியம்|மதிய|மதிய\s*சாப்பாடு)(?=$|\s|[.,!?])/iu
    },
    {
      slot: 'Dinner',
      regex: /\b(?:for|in|at)?\s*(?:my\s+)?dinner\b|\b(?:night|rathiri)\b|(?:^|\s)(?:இரவு|ராத்திரி|நைட்)(?=$|\s|[.,!?])/iu
    },
    {
      slot: 'Snack',
      regex: /\b(?:for|as)?\s*(?:evening\s+|morning\s+)?snacks?\b|(?:^|\s)(?:மாலை|ஸ்நாக்ஸ்|சிற்றுண்டி)(?=$|\s|[.,!?])/iu
    }
  ];

  for (const m of mealMatches) {
    if (m.regex.test(remaining)) {
      mealType = m.slot;
      remaining = remaining.replace(m.regex, ' ');
      break;
    }
  }

  const lower = original.toLowerCase();

  // Detect category (English, Tamil, Tanglish)
  let category = 'Meal';
  if (
    /\b(water|hydrated|hydration|electrolyte|ors|liters?|litres?|glasses?\s+of\s+water|thanni)\b/i.test(lower) ||
    /(?:தண்ணீர்|தண்ணி|நீர்)/u.test(original)
  ) {
    category = 'Hydration';
  } else if (
    /\b(walk|walked|walking|run|ran|running|jog|jogged|gym|workout|exercise|exercised|yoga|cycle|cycling|swim|swimming|steps|km|pushups?|squats?|stretch)\b/i.test(lower) ||
    /(?:நடந்தேன்|நடைபயிற்சி|வாக்கிங்|ஓடினேன்|உடற்பயிற்சி|யோகா|ஜிம்)/u.test(original)
  ) {
    category = 'Exercise';
  } else if (
    /\b(sleep|slept|nap|tablet|medicine|pill|vitamin|supplement|bp|blood\s*pressure|sugar|glucose|weight|kg|headache|fever|cold|meditate|meditation|thookam|mathirai)\b/i.test(lower) ||
    /(?:தூங்கினேன்|தூக்கம்|மாத்திரை|மருந்து|தலைவலி|காய்ச்சல்|சளி|எடை)/u.test(original)
  ) {
    category = 'Wellness';
  }

  // Extract optional quantity metric (English or Tamil units)
  let quantity = '';
  const qtyMatch =
    dateStripped.match(
      /\b(\d+(?:\.\d+)?\s*(?:glasses?|cups?|bowls?|plates?|pieces?|slices?|liters?|litres?|l|ml|g|grams?|kg|mins?|minutes?|hours?|hrs?|km|steps|tablets?|pills?))\b/i
    ) ||
    dateStripped.match(
      /(\d+(?:\.\d+)?\s*(?:லிட்டர்|கிளாஸ்|டம்ளர்|கப்|நிமிஷம்|நிமிடம்|மணி\s*நேரம்|கிலோ|கிராம்|மாத்திரை))/u
    );
  if (qtyMatch) {
    quantity = normalizeWhitespace(qtyMatch[1]);
  }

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

function stripTamilNounSuffixes(word) {
  if (/^[\u0B80-\u0BFF]+$/.test(word) && word.length > 3) {
    // Doubled consonant + உக்கு / உல (e.g. பஸ்ஸுல -> பஸ், பஸ்ஸுக்கு -> பஸ்)
    const doubledUku = word.match(/^(.+[\u0B95-\u0BB9])\u0BCD\1\u0BC1(?:க்கு|ல)$/u);
    if (doubledUku) return `${doubledUku[1]}\u0BCD`;

    if (word.endsWith('வுக்கு') && word.length > 6) return word.slice(0, -6);
    if (word.endsWith('க்காக') && word.length > 5) return word.slice(0, -5);
    if (word.endsWith('\u0BC1க்கு') && word.length > 5) return word.slice(0, -4);
    if (word.endsWith('க்கு') && word.length > 4) return word.slice(0, -4);
    if (word.endsWith('\u0BAF\u0BBF\u0BB2') && word.length > 4) return word.slice(0, -3);
    if (word.endsWith('\u0BBF\u0BB2\u0BCD') && word.length > 4) return word.slice(0, -3);
    if (word.endsWith('\u0BB2\u0BCD\u0BB2') && word.length > 4) return word.slice(0, -2);
    if (word.endsWith('ல') && word.length > 3) return word.slice(0, -1);
  }
  if (/^[a-z]+$/i.test(word) && word.length > 4) {
    if (word.toLowerCase().endsWith('la')) return word.slice(0, -2);
    if (word.toLowerCase().endsWith('kku')) return word.slice(0, -3);
    if (word.toLowerCase().endsWith('ku') && word.length > 4) return word.slice(0, -2);
  }
  return word;
}

function cleanExpenseTitle(text) {
  let cleaned = normalizeWhitespace(text)
    // Strip English pronouns, verbs, time-of-day modifiers & prepositions
    .replace(/\b(?:i|we|my|the|a|an|some|morning|afternoon|evening|night|tonight|drank|drink|ate|eaten|eat|bought|buy|spent|spend|paid|pay|ordered|order|got|took|take|used|came|went|traveled|travelled|rode|cost|was|were|for|on|at|of|in|to|from|by|via|with)\b/gi, ' ')
    // Strip Tanglish pronouns, time words, verbs, particles & currency words
    .replace(/\b(?:naan|na|enakku|kalaila|kaalaila|kaalai|mathiyam|madhiyam|saayankalam|sayangalam|rathiri|nightu|iniku|inniku|nethu|rs\.?|rupees?|inr|bucks|roobai|rooba|rubai|ruba|rupai|rupay|₹|kudichen|kudichan|kudichaen|sapten|saapten|saappitten|saptaen|vaanginen|vaangunen|vanginen|vangunen|koduthen|kuduthen|kattinen|potten|eduthen|pannen|vanthen|vandhen|vanthaen|ponen|ponaen|poitu|selavu|selavachu|aachu|achu|aayiduchu|aayiruchu|aaguthu|la|le|il|ku|kku|ukku|vukku|oru)\b/gi, ' ')
    // Strip Tamil time-of-day modifiers, pronouns, verbs & currency words
    .replace(/(?:^|\s)(?:நான்|நா|எனக்கு|என்|மார்னிங்|ஆஃப்டர்நூன்|ஈவினிங்|நைட்|நைட்டு|காலை|காலையில்|காலையில|காலைல|மதியம்|மதிய|சாயங்காலம்|சாயந்திரம்|மாலை|மாலையில்|இரவு|ராத்திரி|ராத்திரில|இப்ப|இப்போ|ஒரு|அந்த|இந்த|வந்தேன்|வந்தோம்|வந்தாச்சு|வந்தது|போனேன்|போனோம்|போயிட்டு|குடிச்சேன்|குடித்தேன்|குடிச்சோம்|சாப்பிட்டேன்|சாப்டேன்|சாப்பிட்டோம்|வாங்கினேன்|வாங்குனேன்|வாங்கினோம்|கொடுத்தேன்|குடுத்தேன்|கட்டினேன்|செலவு|செலவாச்சு|செலவழித்தேன்|பண்ணேன்|பண்ணினேன்|போட்டேன்|எடுத்தேன்|ஆச்சு|ஆயிடுச்சு|ஆயிருச்சு|ஆகுது|ஆனது|இருந்து|வரை|வரைக்கும்|ஐ|டிராங்க்|ஏட்|பாட்|பெய்ட்|ஸ்பென்ட்|ஃபார்|ஆன்|இன்|ரூபாய்க்கு|ரூபாய்|ரூபா|ரூபீஸ்|ரூபி|ரூபீ|ருப்பி|ரூஸ்|ஆர்எஸ்|ரூ)(?=$|\s|[.,!?])/gu, ' ')
    .replace(/^[-–—:,.\s]+|[-–—:,.\s]+$/g, '');

  const words = normalizeWhitespace(cleaned)
    .split(/\s+/)
    .filter(Boolean)
    .map((rawWord) => {
      const stripped = stripTamilNounSuffixes(rawWord);
      return TAMIL_LOANWORD_MAP[stripped] || TAMIL_LOANWORD_MAP[rawWord] || stripped;
    });

  // If multiple words remain and a known core expense keyword is present, prefer the main keyword
  const mainKeyword = pickPrimaryKeywordWord(words);
  const finalTitle = mainKeyword || words.join(' ');
  return finalTitle ? capitalizeFirst(normalizeWhitespace(finalTitle)) : '';
}

function pickPrimaryKeywordWord(words) {
  if (words.length <= 1) return words[0] || '';
  const allKeywords = new Set(
    EXPENSE_CATEGORY_RULES.flatMap((r) => r.keywords.map((k) => k.toLowerCase()))
  );
  const contentWords = words.filter((w) => !/^(?:and|&|or)$/i.test(w));
  const matched = contentWords.filter((w) => allKeywords.has(w.toLowerCase()));
  // If all content words are keywords (e.g. "Milk and bread" or "Electricity Bill"), keep them;
  // if extra non-keyword filler words remain, extract only the core item keyword.
  if (matched.length > 0 && matched.length < contentWords.length) {
    return matched[matched.length - 1];
  }
  return '';
}

function cleanHealthTitle(text, category) {
  let cleaned = normalizeWhitespace(text)
    .replace(/^(?:record|add|log)\s+(?:health|meal)\s+/i, '')
    .replace(/^(?:ரிக்கார்ட்|ரெக்கார்ட்)\s+(?:ஹெல்த்|உணவு)\s+/u, '');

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
    .replace(/\b(?:naan|morning|evening|night|kalaila|kaalaila|mathiyam|rathiri|sapten|saapten|saappitten|saptaen|kudichen|kudichan|kudichaen|ponen|pannen)\b/gi, ' ')
    .replace(/(?:^|\s)(?:நான்|மார்னிங்|ஈவினிங்|நைட்|நைட்டு|காலை|காலையில்|காலையில|காலைல|மதியம்|மதிய|சாயங்காலம்|மாலை|இரவு|ராத்திரி|சாப்பிட்டேன்|சாப்டேன்|குடிச்சேன்|குடித்தேன்|போனேன்|பண்ணேன்|வந்தேன்)(?=$|\s|[.,!?])/gu, ' ')
    .replace(/^(?:the|some|a|an)\s+/i, '')
    .replace(/\b(?:on|for|at|in)\s*$/i, '')
    .replace(/^[-–—:,.\s]+|[-–—:,.\s]+$/g, '');

  const words = normalizeWhitespace(cleaned)
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const stripped = stripTamilNounSuffixes(w);
      return TAMIL_LOANWORD_MAP[stripped] || TAMIL_LOANWORD_MAP[w] || stripped;
    });

  cleaned = normalizeWhitespace(words.join(' '));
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

function dedupeStrings(arr) {
  const seen = new Set();
  const out = [];
  for (const val of arr) {
    if (typeof val !== 'string') continue;
    const trimmed = normalizeWhitespace(val);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(trimmed);
    }
  }
  return out;
}
