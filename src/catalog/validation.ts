import { validateProduct } from './productInput';
import type { CatalogOptions, Category, Maker, Product, ProductInput, ProductPage, StoredProduct } from './types';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value === value.trim();
}

export function hasProductFields(value: unknown): value is ProductInput {
  return isRecord(value) &&
    typeof value.name === 'string' && typeof value.categoryId === 'string' &&
    typeof value.makerId === 'string' && typeof value.material === 'string' &&
    typeof value.description === 'string' && typeof value.imageUrl === 'string' &&
    typeof value.price === 'number' && typeof value.stock === 'number';
}

export function isProductInput(value: unknown): value is ProductInput {
  return hasProductFields(value) &&
    isText(value.name) && isText(value.categoryId) && isText(value.makerId) &&
    isText(value.material) && isText(value.description) && value.imageUrl === value.imageUrl.trim() &&
    Object.keys(validateProduct(value)).length === 0;
}

function isCreationDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) {
    return false;
  }

  // Date.parse can roll an impossible day, such as February 30, into the next month.
  const day = value.slice(0, 10);
  const midnight = new Date(day);
  return Number.isFinite(Date.parse(value)) && Number.isFinite(midnight.getTime()) &&
    midnight.toISOString().slice(0, 10) === day;
}

export function isStoredProduct(value: unknown): value is StoredProduct {
  return isProductInput(value) && 'id' in value && isText(value.id) &&
    'createdAt' in value && isCreationDate(value.createdAt) &&
    (!('version' in value) ||
      (typeof value.version === 'number' && Number.isSafeInteger(value.version) && value.version > 0));
}

function isCategory(value: unknown): value is Category {
  return isRecord(value) && isText(value.id) && isText(value.name) && isText(value.imageUrl);
}

function isMaker(value: unknown): value is Maker {
  return isRecord(value) && isText(value.id) && isText(value.name) && isText(value.specialty);
}

export function isProduct(value: unknown): value is Product {
  return isStoredProduct(value) && 'displayImageUrl' in value && isText(value.displayImageUrl) &&
    'category' in value && isCategory(value.category) && value.category.id === value.categoryId &&
    'maker' in value && isMaker(value.maker) && value.maker.id === value.makerId;
}

function isEntityList<T extends { id: string }>(value: unknown, isEntity: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.every(isEntity) &&
    new Set(value.map((item) => item.id)).size === value.length;
}

export function isCatalogOptions(value: unknown): value is CatalogOptions {
  return isRecord(value) && isEntityList(value.categories, isCategory) && isEntityList(value.makers, isMaker);
}

function isIntegerAtLeast(value: unknown, minimum: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum;
}

export function isProductPage(value: unknown): value is ProductPage {
  if (!isRecord(value) || !isIntegerAtLeast(value.page, 1) || !isIntegerAtLeast(value.pageSize, 1) ||
    !isIntegerAtLeast(value.total, 0) || !isEntityList(value.items, isProduct)) {
    return false;
  }

  const lastPage = Math.max(1, Math.ceil(value.total / value.pageSize));
  const remaining = value.total - (value.page - 1) * value.pageSize;
  return value.page <= lastPage && value.items.length === Math.min(value.pageSize, remaining);
}
