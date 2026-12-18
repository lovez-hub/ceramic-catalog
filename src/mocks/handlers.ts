import { delay, http, HttpResponse } from 'msw';
import { normalizeProduct, validateProduct } from '../catalog/productInput';
import type { ProductInput, ProductPage } from '../catalog/types';
import { hasProductFields } from '../catalog/validation';
import { catalogOptions, expandProduct, readCatalog, readProducts, recoverCatalog, withCatalogLock, writeCatalog } from './database';

const productsPath = '/api/catalog/products';
const pageSize = 6;

function invalidProduct() {
  return HttpResponse.json({ message: 'Проверьте данные изделия и повторите попытку.' }, { status: 400 });
}

function notFound() {
  return HttpResponse.json({ message: 'Изделие не найдено.' }, { status: 404 });
}

async function readProductInput(request: Request): Promise<ProductInput | null> {
  const body: unknown = await request.json().catch(() => null);
  if (!hasProductFields(body)) {
    return null;
  }

  const product = normalizeProduct(body);
  if (
    Object.keys(validateProduct(product)).length > 0 ||
    !catalogOptions.categories.some(({ id }) => id === product.categoryId) ||
    !catalogOptions.makers.some(({ id }) => id === product.makerId)
  ) {
    return null;
  }

  return product;
}

export const handlers = [
  http.get('/api/catalog/options', () => HttpResponse.json(catalogOptions)),

  http.post('/api/catalog/recover', async () => {
    await withCatalogLock(recoverCatalog);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(productsPath, async ({ request }) => {
    await delay(220);
    const params = new URL(request.url).searchParams;
    const search = params.get('search')?.trim().toLocaleLowerCase('ru') ?? '';
    const category = params.get('category');
    const availability = params.get('availability');
    const requestedPage = Number(params.get('page'));

    const matching = readProducts()
      .filter((product) => {
        const text = `${product.name} ${product.material} ${product.description}`.toLocaleLowerCase('ru');
        return text.includes(search) &&
          (!category || category === product.categoryId) &&
          (availability !== 'in-stock' || product.stock > 0) &&
          (availability !== 'sold-out' || product.stock === 0);
      })
      .sort((first, second) => second.createdAt.localeCompare(first.createdAt));

    const lastPage = Math.max(1, Math.ceil(matching.length / pageSize));
    const page = Number.isSafeInteger(requestedPage) ? Math.min(Math.max(1, requestedPage), lastPage) : 1;
    const offset = (page - 1) * pageSize;

    return HttpResponse.json<ProductPage>({
      items: matching.slice(offset, offset + pageSize).map(expandProduct),
      page,
      pageSize,
      total: matching.length,
    });
  }),

  http.get(`${productsPath}/:id`, async ({ params }) => {
    await delay(160);
    const product = readProducts().find(({ id }) => id === params.id);
    return product ? HttpResponse.json(expandProduct(product)) : notFound();
  }),

  http.post(productsPath, async ({ request }) => {
    const input = await readProductInput(request);
    if (!input) {
      return invalidProduct();
    }

    const requestId = request.headers.get('Idempotency-Key');
    if (requestId !== null && (!requestId || requestId.length > 255)) {
      return HttpResponse.json({ message: 'Некорректный ключ операции.' }, { status: 400 });
    }

    return withCatalogLock(() => {
      const { products, creations } = readCatalog();
      if (requestId !== null && Object.hasOwn(creations, requestId)) {
        const original = creations[requestId];
        if (!products.some(({ id }) => id === original.id)) {
          return HttpResponse.json({ message: 'Изделие из этой формы уже было создано и удалено.' }, { status: 410 });
        }
        const fields = Object.keys(input) as (keyof ProductInput)[];
        if (!fields.every((field) => input[field] === original[field])) {
          return HttpResponse.json({
            message: 'Предыдущая отправка этой формы уже создала изделие. Откройте его в каталоге, чтобы изменить данные.',
          }, { status: 409 });
        }
        return HttpResponse.json(expandProduct(original));
      }

      const product = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
      writeCatalog({
        products: [product, ...products],
        creations: requestId === null ? creations : { ...creations, [requestId]: product },
      });
      return HttpResponse.json(expandProduct(product), { status: 201 });
    });
  }),

  http.put(`${productsPath}/:id`, async ({ params, request }) => {
    const input = await readProductInput(request);
    if (!input) {
      return invalidProduct();
    }

    return withCatalogLock(() => {
      const catalog = readCatalog();
      const index = catalog.products.findIndex(({ id }) => id === params.id);
      if (index === -1) return notFound();
      const product = { ...catalog.products[index], ...input };
      const products = [...catalog.products];
      products[index] = product;
      writeCatalog({ ...catalog, products });
      return HttpResponse.json(expandProduct(product));
    });
  }),

  http.delete(`${productsPath}/:id`, ({ params }) => withCatalogLock(() => {
    const catalog = readCatalog();
    const products = catalog.products.filter(({ id }) => id !== params.id);
    if (products.length === catalog.products.length) return notFound();
    writeCatalog({ ...catalog, products });
    return new HttpResponse(null, { status: 204 });
  })),
];
