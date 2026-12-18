import { Button, Group, Modal, NativeSelect, NumberInput, SimpleGrid, Skeleton, Stack, Text, TextInput, Textarea } from '@mantine/core';
import { IconPencil, IconTrash } from '@tabler/icons-react';
import { useCallback, useState } from 'react';
import type { FormEvent } from 'react';
import { catalogApi } from './api';
import { CatalogMessage, ProductImage, StockBadge } from './CatalogGrid';
import { formatDate, formatPrice } from './format';
import { normalizeProduct, productLimits, validateProduct } from './productInput';
import type { ProductErrors } from './productInput';
import type { CatalogOptions, Product, ProductInput } from './types';
import { useRequest } from './useRequest';
import styles from './ProductDialog.module.css';

export type Dialog =
  | { type: 'details'; id: string }
  | { type: 'editor'; product?: Product; options: CatalogOptions }
  | { type: 'delete'; product: Product };

type ProductDialogProps = {
  dialog: Dialog | null;
  busy: boolean;
  onClose: () => void;
  onCancel: () => void;
  onEdit?: (product: Product) => void;
  onConfirmDelete: (product: Product) => void;
  onSave: (product: ProductInput, original?: Product) => Promise<void>;
  onDelete: (product: Product) => Promise<void>;
};

export function ProductDialog({
  dialog,
  busy,
  onClose,
  onCancel,
  onEdit,
  onConfirmDelete,
  onSave,
  onDelete,
}: ProductDialogProps) {
  const title = dialog?.type === 'details' ? 'Карточка изделия'
    : dialog?.type === 'delete' ? 'Удалить изделие?'
    : dialog?.product ? 'Редактировать изделие' : 'Новое изделие';

  return (
    <Modal
      opened={dialog !== null}
      onClose={onClose}
      closeOnEscape={!busy}
      closeOnClickOutside={!busy}
      closeButtonProps={{ 'aria-label': 'Закрыть окно', disabled: busy }}
      title={title}
      size={dialog?.type === 'details' ? 800 : dialog?.type === 'delete' ? 420 : 570}
      centered
      radius="lg"
      padding="xl"
      classNames={{ title: styles.modalTitle, header: styles.modalSurface, content: styles.modalSurface }}
      overlayProps={{ backgroundOpacity: 0.42 }}
      transitionProps={{ duration: 140 }}
    >
      {dialog?.type === 'details' && (
        <ProductDetails id={dialog.id} onEdit={onEdit} onDelete={onConfirmDelete} />
      )}
      {dialog?.type === 'editor' && (
        <ProductForm
          key={dialog.product?.id ?? 'new'}
          product={dialog.product}
          options={dialog.options}
          busy={busy}
          onCancel={onCancel}
          onSave={onSave}
        />
      )}
      {dialog?.type === 'delete' && (
        <Stack gap="lg">
          <Text c="var(--muted)">«{dialog.product.name}» будет удалено из каталога.</Text>
          <Group justify="flex-end" gap="xs">
            <Button variant="default" onClick={onCancel} disabled={busy} autoFocus>Отмена</Button>
            <Button color="red" loading={busy} onClick={() => void onDelete(dialog.product)}>Удалить</Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}

function ProductDetails({ id, onEdit, onDelete }: {
  id: string;
  onEdit?: (product: Product) => void;
  onDelete: (product: Product) => void;
}) {
  const request = useCallback((signal: AbortSignal) => catalogApi.get(id, signal), [id]);
  const { result, retry } = useRequest(request);

  if (result.status === 'loading') {
    return (
      <div className={styles.details} role="status" aria-label="Загрузка карточки изделия">
        <Skeleton height={260} radius="md" />
        <Stack mt="xs">
          <Skeleton height={16} width="35%" />
          <Skeleton height={34} width="80%" />
          <Skeleton height={80} />
        </Stack>
      </div>
    );
  }

  if (result.status === 'error') {
    return (
      <CatalogMessage
        title="Не удалось загрузить изделие"
        description={result.message}
        action="Повторить"
        onAction={retry}
        error
      />
    );
  }

  const product = result.data;
  return (
    <>
      <div className={styles.details}>
        <ProductImage key={product.id} product={product} className={styles.detailImage} />
        <div className={styles.info}>
          <p className={styles.detailCategory}>{product.category.name}</p>
          <h2 className={styles.detailName}>{product.name}</h2>
          <Group gap="sm" mb="md">
            <Text fw={650} size="lg">{formatPrice(product.price)}</Text>
            <StockBadge stock={product.stock} />
          </Group>
          <section aria-labelledby="product-description">
            <h3 id="product-description">Описание</h3>
            <p>{product.description}</p>
          </section>
          <section aria-labelledby="product-specs">
            <h3 id="product-specs">Характеристики</h3>
            <dl className={styles.specs}>
              <dt>Материал</dt><dd>{product.material}</dd>
              <dt>Остаток</dt><dd>{product.stock} шт.</dd>
              <dt>Добавлено</dt><dd><time dateTime={product.createdAt}>{formatDate(product.createdAt)}</time></dd>
            </dl>
          </section>
          <section aria-labelledby="product-maker">
            <h3 id="product-maker">Мастер</h3>
            <p><strong>{product.maker.name}</strong><br />{product.maker.specialty}</p>
          </section>
        </div>
      </div>
      <Group mt="xl" pt="md" justify="space-between" className={styles.dialogActions}>
        <Button variant="subtle" color="red" leftSection={<IconTrash size={17} />} onClick={() => onDelete(product)}>
          Удалить
        </Button>
        <Button
          leftSection={<IconPencil size={17} />}
          disabled={!onEdit}
          onClick={() => onEdit?.(product)}
        >
          Редактировать
        </Button>
      </Group>
    </>
  );
}

type Draft = Omit<ProductInput, 'price' | 'stock'> & { price: string | number; stock: string | number };

function initialDraft(product?: Product): Draft {
  return {
    name: product?.name ?? '',
    categoryId: product?.categoryId ?? '',
    makerId: product?.makerId ?? '',
    material: product?.material ?? '',
    description: product?.description ?? '',
    imageUrl: product?.imageUrl ?? '',
    price: product?.price ?? '',
    stock: product?.stock ?? 0,
  };
}

function ProductForm({ product, options, busy, onCancel, onSave }: {
  product?: Product;
  options: CatalogOptions;
  busy: boolean;
  onCancel: () => void;
  onSave: (product: ProductInput, original?: Product) => Promise<void>;
}) {
  const [draft, setDraft] = useState(() => initialDraft(product));
  const [errors, setErrors] = useState<ProductErrors>({});

  function change<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const input = normalizeProduct({
      ...draft,
      price: draft.price === '' ? NaN : Number(draft.price),
      stock: draft.stock === '' ? NaN : Number(draft.stock),
    });
    const nextErrors = validateProduct(input);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      void onSave(input, product);
    } else {
      const form = event.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <fieldset className={styles.fields} disabled={busy}>
        <Stack gap="sm">
          <TextInput
            label="Название" required autoFocus data-autofocus value={draft.name} error={errors.name}
            maxLength={productLimits.name} onChange={(event) => change('name', event.currentTarget.value)}
          />
          <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
            <NativeSelect
              label="Категория" required value={draft.categoryId} error={errors.categoryId}
              data={[
                { value: '', label: 'Выберите категорию', disabled: true },
                ...options.categories.map(({ id, name }) => ({ value: id, label: name })),
              ]}
              onChange={(event) => change('categoryId', event.currentTarget.value)}
            />
            <NativeSelect
              label="Мастер" required value={draft.makerId} error={errors.makerId}
              data={[
                { value: '', label: 'Выберите мастера', disabled: true },
                ...options.makers.map(({ id, name }) => ({ value: id, label: name })),
              ]}
              onChange={(event) => change('makerId', event.currentTarget.value)}
            />
          </SimpleGrid>
          <TextInput
            label="Материал" required value={draft.material} error={errors.material}
            maxLength={productLimits.material} onChange={(event) => change('material', event.currentTarget.value)}
          />
          <Textarea
            label="Описание" required value={draft.description} error={errors.description}
            minRows={3} maxLength={productLimits.description}
            onChange={(event) => change('description', event.currentTarget.value)}
          />
          <SimpleGrid cols={2} spacing="sm">
            <NumberInput
              label="Цена, ₽" required value={draft.price} error={errors.price}
              min={1} max={productLimits.price} clampBehavior="none" hideControls
              onChange={(value) => change('price', value)}
            />
            <NumberInput
              label="Остаток, шт." required value={draft.stock} error={errors.stock}
              min={0} max={productLimits.stock} clampBehavior="none" hideControls
              onChange={(value) => change('stock', value)}
            />
          </SimpleGrid>
          <TextInput
            label="Ссылка на изображение" description="Если оставить пустой, будет использовано фото из каталога."
            placeholder="https://…" type="url" value={draft.imageUrl} error={errors.imageUrl}
            maxLength={productLimits.imageUrl} onChange={(event) => change('imageUrl', event.currentTarget.value)}
          />
        </Stack>
      </fieldset>
      <Group justify="flex-end" mt="lg" pt="md" gap="xs" className={styles.dialogActions}>
        <Button variant="default" disabled={busy} onClick={onCancel}>Отмена</Button>
        <Button type="submit" loading={busy}>{product ? 'Сохранить' : 'Создать'}</Button>
      </Group>
    </form>
  );
}
