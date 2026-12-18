import type { CatalogQuery, ProductInput } from './types';
import { isCatalogOptions, isProduct, isProductPage, isRecord } from './validation';

const apiPath = '/api/catalog';

const invalidResponse = 'Сервер вернул некорректные данные каталога.';

export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly code?: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request(resource: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(`${apiPath}/${resource}`, options);

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const error = isRecord(body) ? body : {};
    const message = typeof error.message === 'string' && error.message.trim()
      ? error.message
      : `Сервер не смог выполнить запрос (HTTP ${response.status}).`;
    const code = typeof error.code === 'string' ? error.code : undefined;
    throw new ApiError(response.status, message, code);
  }

  return response;
}

async function requestJson<T>(resource: string, isValid: (value: unknown) => value is T, options?: RequestInit): Promise<T> {
  const response = await request(resource, options);
  let value: unknown;
  try {
    value = await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error(invalidResponse);
    throw error;
  }

  if (!isValid(value)) throw new Error(invalidResponse);
  return value;
}

async function requestEmpty(resource: string, options: RequestInit): Promise<void> {
  const response = await request(resource, options);
  if (response.status !== 204) throw new Error(invalidResponse);
}

function productBody(method: 'POST' | 'PUT', product: ProductInput, requestId?: string, version?: number): RequestInit {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (version !== undefined) headers.set('If-Match', '"' + version + '"');
  if (requestId !== undefined) headers.set('Idempotency-Key', requestId);
  return {
    method,
    headers,
    body: JSON.stringify(product),
  };
}

async function requestProduct(id: string, options: RequestInit) {
  const product = await requestJson(`products/${encodeURIComponent(id)}`, isProduct, options);
  if (product.id !== id) throw new Error(invalidResponse);
  return product;
}

export const catalogApi = {
  list(query: CatalogQuery, signal: AbortSignal) {
    const params = new URLSearchParams({
      ...query,
      page: String(query.page),
    });

    return requestJson(`products?${params}`, isProductPage, { signal });
  },
  options(signal: AbortSignal) {
    return requestJson('options', isCatalogOptions, { signal });
  },
  get(id: string, signal: AbortSignal) {
    return requestProduct(id, { signal });
  },
  create(product: ProductInput, requestId: string) {
    return requestJson('products', isProduct, productBody('POST', product, requestId));
  },
  update(id: string, product: ProductInput, version = 1) {
    return requestProduct(id, productBody('PUT', product, undefined, version));
  },
  remove(id: string, version = 1) {
    return requestEmpty(`products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'If-Match': '"' + version + '"' },
    });
  },
  recover() {
    return requestEmpty('recover', { method: 'POST' });
  },
};
