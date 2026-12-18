import type { ProductInput } from './types';

export const productLimits = {
  name: 100,
  material: 100,
  description: 800,
  imageUrl: 2048,
  price: 10_000_000,
  stock: 10_000,
};

export type ProductErrors = Partial<Record<keyof ProductInput, string>>;

export function normalizeProduct(input: ProductInput): ProductInput {
  return {
    name: input.name.trim(),
    categoryId: input.categoryId,
    makerId: input.makerId,
    material: input.material.trim(),
    description: input.description.trim(),
    imageUrl: input.imageUrl.trim(),
    price: input.price,
    stock: input.stock,
  };
}

export function validateProduct(product: ProductInput): ProductErrors {
  const errors: ProductErrors = {};

  if (!product.name.trim() || product.name.length > productLimits.name) {
    errors.name = 'Укажите название длиной до 100 символов';
  }
  if (!product.categoryId) {
    errors.categoryId = 'Выберите категорию';
  }
  if (!product.makerId) {
    errors.makerId = 'Выберите мастера';
  }
  if (!product.material.trim() || product.material.length > productLimits.material) {
    errors.material = 'Укажите материал длиной до 100 символов';
  }
  if (!product.description.trim() || product.description.length > productLimits.description) {
    errors.description = 'Добавьте описание длиной до 800 символов';
  }
  if (product.imageUrl) {
    const hasWebProtocol = /^https?:\/\//i.test(product.imageUrl);
    if (!hasWebProtocol || !URL.canParse(product.imageUrl) || product.imageUrl.length > productLimits.imageUrl) {
      errors.imageUrl = 'Введите полную ссылку на изображение (https:// или http://)';
    }
  }
  if (!Number.isInteger(product.price) || product.price < 1 || product.price > productLimits.price) {
    errors.price = 'Введите целую цену от 1 до 10 000 000 ₽';
  }
  if (!Number.isInteger(product.stock) || product.stock < 0 || product.stock > productLimits.stock) {
    errors.stock = 'Введите целое количество от 0 до 10 000';
  }

  return errors;
}
