import teaCeremony from '../../assets/images/tea-ceremony.jpg';
import clayTeaSet from '../../assets/images/tea-set-clay.jpg';
import turquoiseTeaSet from '../../assets/images/tea-set-turquoise.jpg';
import vase from '../../assets/images/hero-vase.jpg';
import paintedCeramics from '../../assets/images/store.jpg';
import { HttpResponse } from 'msw';
import type { CatalogOptions, Product, StoredProduct } from '../catalog/types';
import { isRecord, isStoredProduct } from '../catalog/validation';

export type CatalogSnapshot = {
  products: StoredProduct[];
  creations: Record<string, StoredProduct>;
};

export const catalogOptions: CatalogOptions = {
  categories: [
    { id: 'tea', name: 'Чайные наборы', imageUrl: teaCeremony },
    { id: 'vases', name: 'Вазы', imageUrl: vase },
    { id: 'tableware', name: 'Посуда', imageUrl: paintedCeramics },
  ],
  makers: [
    { id: 'anna', name: 'Анна Морозова', specialty: 'Ручная лепка и глазурование' },
    { id: 'mikhail', name: 'Михаил Волков', specialty: 'Гончарный круг и восстановительный обжиг' },
    { id: 'daria', name: 'Дарья Соколова', specialty: 'Подглазурная роспись' },
  ],
};

const initialProducts: StoredProduct[] = [
  {
    id: 'still-morning', name: 'Тихое утро', categoryId: 'tea', makerId: 'anna',
    material: 'Каменная масса, матовая глазурь', price: 6900, stock: 4,
    createdAt: '2026-11-14T10:00:00.000Z', imageUrl: '',
    description: 'Чайник и две пиалы из тёплой коричневой глины. Матовая глазурь подчёркивает лёгкую неровность ручной лепки.',
  },
  {
    id: 'rust-vase', name: 'Рыжая земля', categoryId: 'vases', makerId: 'mikhail',
    material: 'Каменная масса, железистая глазурь', price: 5400, stock: 3,
    createdAt: '2026-11-11T10:00:00.000Z', imageUrl: '',
    description: 'Ваза с мягким силуэтом и тёплой глазурью цвета терракоты. Узкое горлышко удобно для небольшого букета или одной ветки.',
  },
  {
    id: 'tideline', name: 'Морская пена', categoryId: 'tea', makerId: 'anna',
    material: 'Каменная масса, реактивная глазурь', price: 7400, stock: 0,
    createdAt: '2026-11-09T10:00:00.000Z', imageUrl: '',
    description: 'Чайник и две пиалы с бирюзовой глазурью. При обжиге на поверхности образуются мелкие крапинки, уникальные для каждого изделия.',
  },
  {
    id: 'woodland-tea', name: 'Лесная тропа', categoryId: 'tea', makerId: 'mikhail',
    material: 'Шамот, зольная глазурь', price: 8200, stock: 2,
    createdAt: '2026-11-06T10:00:00.000Z', imageUrl: '',
    description: 'Компактный чайник и три пиалы для заваривания проливами. Шероховатая глина остаётся открытой у основания каждого предмета.',
  },
  {
    id: 'cobalt-plates', name: 'Кобальтовый сад', categoryId: 'tableware', makerId: 'daria',
    material: 'Фарфор, подглазурная роспись', price: 4600, stock: 6,
    createdAt: '2026-11-03T10:00:00.000Z', imageUrl: '',
    description: 'Набор расписных тарелок для завтрака. Мастер наносит узоры кобальтом вручную перед прозрачной глазурью.',
  },
  {
    id: 'ochre-vase', name: 'Охра', categoryId: 'vases', makerId: 'mikhail',
    material: 'Шамот, сатиновая глазурь', price: 6200, stock: 0,
    createdAt: '2026-10-31T10:00:00.000Z', imageUrl: '',
    description: 'Высокая ваза для сухоцветов с зернистой фактурой. Оттенок охры меняется от песочного до тёмно-медового.',
  },
  {
    id: 'night-tea', name: 'Сумерки', categoryId: 'tea', makerId: 'mikhail',
    material: 'Каменная масса, зольная глазурь', price: 6800, stock: 2,
    createdAt: '2026-10-27T10:00:00.000Z', imageUrl: '',
    description: 'Круглый чайник с двумя пиалами. Тёмная глазурь плавно переходит в светло-серый цвет у края.',
  },
  {
    id: 'linen-bowls', name: 'Лён', categoryId: 'tableware', makerId: 'daria',
    material: 'Фарфор, прозрачная глазурь', price: 3800, stock: 8,
    createdAt: '2026-10-22T10:00:00.000Z', imageUrl: '',
    description: 'Пара небольших пиал для ягод, каши или соуса. Край слегка волнистый, с тонким синим орнаментом.',
  },
  {
    id: 'lake-tea', name: 'Озёрная гладь', categoryId: 'tea', makerId: 'anna',
    material: 'Каменная масса, глянцевая глазурь', price: 7800, stock: 1,
    createdAt: '2026-10-19T10:00:00.000Z', imageUrl: '',
    description: 'Бирюзовый чайный набор на двоих. Носик чайника сформован так, чтобы струя легко прерывалась после пролива.',
  },
  {
    id: 'ember-vase', name: 'Тлеющий уголь', categoryId: 'vases', makerId: 'anna',
    material: 'Красная глина, железистая глазурь', price: 5900, stock: 2,
    createdAt: '2026-10-15T10:00:00.000Z', imageUrl: '',
    description: 'Низкая ваза с тёмными переходами на глазури. Донышко зачищено вручную и оставлено неглазурованным.',
  },
];

const storageKey = 'ceramic.catalog.products.v1';

// Keep image imports in the fixtures so saved data does not depend on Vite asset hashes.
const teaImages: Record<string, string> = {
  'still-morning': clayTeaSet,
  'tideline': turquoiseTeaSet,
  'night-tea': clayTeaSet,
  'lake-tea': turquoiseTeaSet,
};

function hasKnownReferences(value: unknown): value is StoredProduct {
  return isStoredProduct(value) &&
    catalogOptions.categories.some(({ id }) => id === value.categoryId) &&
    catalogOptions.makers.some(({ id }) => id === value.makerId);
}

function inspectCatalog(raw: string | null): { snapshot: CatalogSnapshot; damaged: boolean } {
  const initial = { products: initialProducts, creations: {} };
  if (raw === null) return { snapshot: initial, damaged: false };

  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    return { snapshot: initial, damaged: true };
  }

  // The first version stored only the product array.
  const data = Array.isArray(saved) ? { products: saved, creations: {} } : saved;
  if (!isRecord(data)) return { snapshot: initial, damaged: true };

  const products: StoredProduct[] = [];
  const ids = new Set<string>();
  const rows = Array.isArray(data.products) ? data.products : [];
  for (const row of rows) {
    if (hasKnownReferences(row) && !ids.has(row.id)) {
      products.push(row);
      ids.add(row.id);
    }
  }

  const receipts = isRecord(data.creations) ? Object.entries(data.creations) : [];
  const creations: Record<string, StoredProduct> = Object.create(null);
  for (const [key, product] of receipts) {
    if (hasKnownReferences(product)) creations[key] = product;
  }

  const damaged = !Array.isArray(data.products) || products.length !== rows.length ||
    !isRecord(data.creations) || Object.keys(creations).length !== receipts.length;
  const keepProducts = products.length > 0 || (Array.isArray(data.products) && rows.length === 0);
  return { snapshot: { products: keepProducts ? products : initialProducts, creations }, damaged };
}

export function readCatalog(): CatalogSnapshot {
  const { snapshot, damaged } = inspectCatalog(localStorage.getItem(storageKey));
  if (damaged) {
    throw HttpResponse.json({
      code: 'CATALOG_STORAGE_CORRUPT',
      message: 'Сохранённый каталог повреждён. При восстановлении мы сохраним резервную копию и вернём исправные изделия. Если прочитать изделия невозможно, откроется начальная коллекция.',
    }, { status: 409 });
  }
  return snapshot;
}

export function readProducts(): StoredProduct[] {
  return readCatalog().products;
}

export function writeCatalog(snapshot: CatalogSnapshot) {
  localStorage.setItem(storageKey, JSON.stringify(snapshot));
}

export function recoverCatalog() {
  const raw = localStorage.getItem(storageKey);
  const { snapshot, damaged } = inspectCatalog(raw);
  if (raw === null || !damaged) return;

  // Write the original first so a quota failure leaves the active catalog untouched.
  try {
    const prefix = `${storageKey}.backup.`;
    const alreadyBackedUp = Object.keys(localStorage).some((key) => key.startsWith(prefix) && localStorage.getItem(key) === raw);
    if (!alreadyBackedUp) localStorage.setItem(`${prefix}${crypto.randomUUID()}`, raw);
    writeCatalog(snapshot);
  } catch {
    throw HttpResponse.json({ message: 'Не удалось сохранить восстановленный каталог. Освободите место в хранилище браузера и повторите попытку.' }, { status: 507 });
  }
}

export async function withCatalogLock<T>(action: () => T): Promise<T> {
  return navigator.locks ? navigator.locks.request(storageKey, action) : action();
}

export function expandProduct(product: StoredProduct): Product {
  const category = catalogOptions.categories.find(({ id }) => id === product.categoryId)!;
  const maker = catalogOptions.makers.find(({ id }) => id === product.makerId)!;
  const sampleImage = category.id === 'tea' ? teaImages[product.id] : undefined;

  return {
    ...product,
    category,
    maker,
    displayImageUrl: product.imageUrl || sampleImage || category.imageUrl,
  };
}
