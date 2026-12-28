import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

const MENU_URL = 'https://raw.githubusercontent.com/Meta-Mobile-Developer-PC/Working-With-Data-API/main/capstone.json';
const IMAGE_ROOT = 'https://github.com/Meta-Mobile-Developer-PC/Working-With-Data-API/blob/main/images/';

export type MenuItem = {
  id: string;
  title: string;
  description: string;
  price: number;
  image: string;
  category: string;
};

let databasePromise: Promise<SQLiteDatabase> | undefined;
let refreshPromise: Promise<void> | undefined;

async function initializeDatabase() {
  const database = await openDatabaseAsync('little-lemon.db');
  try {
    await database.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS menu_items (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        price REAL NOT NULL,
        image TEXT NOT NULL,
        category TEXT NOT NULL,
        position INTEGER NOT NULL
      );
    `);
    return database;
  } catch (error) {
    await database.closeAsync().catch(() => undefined);
    throw error;
  }
}

function getDatabase() {
  databasePromise ??= initializeDatabase().catch((error: unknown) => {
    databasePromise = undefined;
    throw error;
  });
  return databasePromise;
}

function imageUrl(image: string) {
  const path = image.trim();
  if (!path) return '';
  if (/^https:\/\//i.test(path)) return path;
  const filename = path.split('/').pop();
  return filename ? IMAGE_ROOT + encodeURIComponent(filename) + '?raw=true' : '';
}

function parseMenu(payload: unknown): MenuItem[] {
  if (!payload || typeof payload !== 'object' || !('menu' in payload) || !Array.isArray(payload.menu)) {
    throw new Error('Invalid menu response');
  }

  const ids = new Set<string>();
  return payload.menu.map((entry: unknown) => {
    if (!entry || typeof entry !== 'object') throw new Error('Invalid menu item');
    const row = entry as Record<string, unknown>;
    const title = typeof row.title === 'string' ? row.title : row.name;
    const price = typeof row.price === 'number' || (typeof row.price === 'string' && row.price.trim())
      ? Number(row.price)
      : NaN;
    const id = typeof row.id === 'number' || typeof row.id === 'string' ? String(row.id).trim() : '';
    if (
      !id || ids.has(id) || typeof title !== 'string' || !title.trim() ||
      typeof row.description !== 'string' || typeof row.category !== 'string' ||
      !row.category.trim() || !Number.isFinite(price) || price < 0
    ) {
      throw new Error('Invalid menu item');
    }
    ids.add(id);
    return {
      id,
      title: title.trim(),
      description: row.description.trim(),
      price,
      category: row.category.trim().toLowerCase(),
      image: typeof row.image === 'string' ? imageUrl(row.image) : '',
    };
  });
}

async function fetchAndCacheMenu() {
  const database = await getDatabase();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let items: MenuItem[];
  try {
    const response = await fetch(MENU_URL, { signal: controller.signal });
    if (!response.ok) throw new Error('Menu request failed');
    items = parseMenu(await response.json());
  } finally {
    clearTimeout(timeout);
  }

  await database.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync('DELETE FROM menu_items');
    for (const [position, item] of items.entries()) {
      await transaction.runAsync(
        `INSERT INTO menu_items (id, title, description, price, image, category, position)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        item.id, item.title, item.description, item.price, item.image, item.category, position,
      );
    }
  });
}

export function refreshMenu() {
  refreshPromise ??= fetchAndCacheMenu().finally(() => {
    refreshPromise = undefined;
  });
  return refreshPromise;
}

export async function readCategories() {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{ category: string }>(
    'SELECT category FROM menu_items GROUP BY category ORDER BY MIN(position)',
  );
  return rows.map(({ category }) => category);
}

export async function queryMenu(search: string, category: string | null) {
  const database = await getDatabase();
  const term = search.trim();
  return database.getAllAsync<MenuItem>(
    `SELECT id, title, description, price, image, category
     FROM menu_items
     WHERE (? IS NULL OR category = ?)
       AND (instr(lower(title), lower(?)) > 0 OR instr(lower(description), lower(?)) > 0)
     ORDER BY position`,
    category, category, term, term,
  );
}
