import { ActionIcon, Alert, Button, NativeSelect, Pagination, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconArrowUpRight, IconBowl, IconPlus, IconSearch, IconX } from '@tabler/icons-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import studioPhoto from '../assets/images/workshop-wheel.jpg';
import { ApiError, catalogApi } from './catalog/api';
import { CatalogGrid, CatalogMessage, CatalogSkeleton } from './catalog/CatalogGrid';
import { ProductDialog } from './catalog/ProductDialog';
import type { Dialog } from './catalog/ProductDialog';
import type { Availability, CatalogQuery, Product, ProductInput } from './catalog/types';
import { errorMessage, useRequest } from './catalog/useRequest';
import styles from './App.module.css';

const initialQuery: CatalogQuery = { search: '', category: '', availability: '', page: 1 };
const availabilityOptions = [
  { value: '', label: 'Любое наличие' },
  { value: 'in-stock', label: 'В наличии' },
  { value: 'sold-out', label: 'Нет в наличии' },
];

export function App() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState(initialQuery);
  const [revision, setRevision] = useState(0);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [busy, setBusy] = useState(false);
  const pendingMutation = useRef(false);
  const createRequestId = useRef('');

  const optionsRequest = useRequest(catalogApi.options);
  const options = optionsRequest.result.status === 'success' ? optionsRequest.result.data : undefined;
  const loadPage = useCallback((signal: AbortSignal) => catalogApi.list(query, signal), [query]);
  const productsRequest = useRequest(loadPage, revision);
  const result = productsRequest.result;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const nextSearch = search.trim();
      setQuery((current) => current.search === nextSearch ? current : { ...current, search: nextSearch, page: 1 });
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  function setFilter(category: string, availability: Availability) {
    setQuery({ search: search.trim(), category, availability, page: 1 });
  }

  function resetFilters() {
    setSearch('');
    setQuery(initialQuery);
  }

  function cancelDialog() {
    if ((dialog?.type === 'delete' || dialog?.type === 'editor') && dialog.product) {
      setDialog({ type: 'details', id: dialog.product.id });
    } else {
      setDialog(null);
    }
  }

  function openCreateDialog() {
    if (!options) return;
    createRequestId.current = crypto.randomUUID();
    setDialog({ type: 'editor', options });
  }

  async function runMutation(action: () => Promise<unknown>, success: string, reset = false) {
    if (pendingMutation.current) return;

    pendingMutation.current = true;
    setBusy(true);
    try {
      await action();
      if (reset) resetFilters();
      setRevision((current) => current + 1);
      setDialog(null);
      notifications.show({ message: success, color: 'green' });
    } catch (error: unknown) {
      setRevision((current) => current + 1);
      const rejected = error instanceof ApiError && error.status >= 400 && error.status < 500;
      notifications.show({
        title: rejected ? 'Запрос отклонён' : 'Результат операции не подтверждён',
        message: errorMessage(error),
        color: 'red',
      });
    } finally {
      pendingMutation.current = false;
      setBusy(false);
    }
  }

  function saveProduct(product: ProductInput, original?: Product) {
    return original
      ? runMutation(() => catalogApi.update(original.id, product, original.version), 'Изделие обновлено')
      : runMutation(() => catalogApi.create(product, createRequestId.current), 'Изделие добавлено', true);
  }

  function deleteProduct(product: Product) {
    return runMutation(() => catalogApi.remove(product.id, product.version), 'Изделие удалено');
  }

  const hasFilters = Boolean(search.trim() || query.search || query.category || query.availability);
  const noResults = result.status === 'success' && result.data.total === 0;
  const studioUrl = `${import.meta.env.BASE_URL}studio.html`;

  return (
    <>
      <header className={styles.header}>
        <div className={`${styles.shell} ${styles.headerInner}`}>
          <a className={styles.wordmark} href={import.meta.env.BASE_URL} aria-label="Ceramic — главная">
            <span className={styles.brandIcon}><IconBowl size={25} stroke={1.6} aria-hidden="true" /></span>
            <span>CERAMIC</span>
          </a>
          <nav aria-label="Основная навигация" className={styles.nav}>
            <a href="#catalog" aria-current="page">Каталог</a>
            <a href={studioUrl}>О студии <IconArrowUpRight size={14} aria-hidden="true" /></a>
          </nav>
        </div>
      </header>

      <main className={styles.shell}>
        <section className={styles.hero} aria-labelledby="page-title">
          <div className={styles.heroContent}>
            <p className={styles.heroLabel}>Гончарная студия</p>
            <h1 id="page-title">Каталог изделий</h1>
            <p className={styles.heroText}>Посуда и предметы для дома, которые мы делаем вручную в нашей студии.</p>
          </div>
          <div className={styles.heroMedia}>
            <img className={styles.heroImage} src={studioPhoto} alt="Мастер формует глину на гончарном круге" />
          </div>
        </section>

        <section className={styles.catalog} id="catalog" aria-labelledby="catalog-title">
          <div className={styles.sectionHeader}>
            <h2 id="catalog-title">Коллекция</h2>
            <Button
              leftSection={<IconPlus size={18} stroke={2} />}
              disabled={!options}
              onClick={openCreateDialog}
            >
              Добавить изделие
            </Button>
          </div>

          {optionsRequest.result.status === 'error' && (
            <Alert color="red" title="Категории и мастера недоступны" mb="md">
              {optionsRequest.result.message}
              <Button variant="default" size="xs" ml="sm" onClick={optionsRequest.retry}>Повторить</Button>
            </Alert>
          )}

          <div className={styles.filters} role="search" aria-label="Поиск и фильтры каталога">
            <TextInput
              type="search"
              inputMode="search"
              label="Поиск изделий"
              placeholder="По названию или материалу"
              leftSection={<IconSearch size={18} stroke={1.7} aria-hidden="true" />}
              rightSection={search ? (
                <ActionIcon variant="subtle" color="gray" onClick={() => setSearch('')} aria-label="Очистить поиск">
                  <IconX size={16} aria-hidden="true" />
                </ActionIcon>
              ) : undefined}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              classNames={{ input: styles.filterInput }}
              size="md"
            />
            <NativeSelect
              label="Категория"
              disabled={!options}
              data={[
                { value: '', label: 'Все категории' },
                ...(options?.categories.map(({ id, name }) => ({ value: id, label: name })) ?? []),
              ]}
              value={query.category}
              onChange={(event) => setFilter(event.currentTarget.value, query.availability)}
              classNames={{ input: styles.filterInput }}
              size="md"
            />
            <NativeSelect
              label="Наличие"
              data={availabilityOptions}
              value={query.availability}
              onChange={(event) => setFilter(query.category, event.currentTarget.value as Availability)}
              classNames={{ input: styles.filterInput }}
              size="md"
            />
          </div>

          <div className={styles.summary}>
            <span role="status">
              {result.status === 'success' && `Найдено изделий: ${result.data.total}`}
            </span>
            {hasFilters && !noResults && (
              <Button variant="subtle" size="compact-sm" onClick={resetFilters}>Сбросить фильтры</Button>
            )}
          </div>

          {result.status === 'loading' && <CatalogSkeleton />}
          {result.status === 'error' && (
            <CatalogMessage
              title="Не удалось загрузить каталог"
              description={result.message}
              action="Повторить"
              onAction={productsRequest.retry}
              error
            >
              {result.code === 'CATALOG_STORAGE_CORRUPT' && (
                <Button loading={busy} onClick={() => void runMutation(catalogApi.recover, 'Каталог восстановлен', true)}>
                  Восстановить каталог
                </Button>
              )}
            </CatalogMessage>
          )}
          {result.status === 'success' && (result.data.items.length > 0 ? (
            <>
              <CatalogGrid products={result.data.items} onOpen={(id) => setDialog({ type: 'details', id })} />
              {result.data.total > result.data.pageSize && (
                <Pagination
                  className={styles.pagination}
                  getItemProps={(page) => ({ 'aria-label': `Страница ${page}` })}
                  getControlProps={(type) => ({
                    'aria-label': type === 'previous' ? 'Предыдущая страница' : 'Следующая страница',
                  })}
                  total={Math.ceil(result.data.total / result.data.pageSize)}
                  value={result.data.page}
                  onChange={(page) => setQuery((current) => ({ ...current, page }))}
                  withControls
                  siblings={0}
                  boundaries={1}
                  size="sm"
                  gap={8}
                />
              )}
            </>
          ) : (
            <CatalogMessage
              title={hasFilters ? 'Изделия не найдены' : 'В коллекции пока пусто'}
              description={hasFilters ? 'Измените поисковый запрос или сбросьте фильтры.' : 'Добавьте первое изделие в каталог студии.'}
              action={hasFilters ? 'Сбросить фильтры' : undefined}
              onAction={resetFilters}
            />
          ))}
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.shell} ${styles.footerInner}`}>
          <span className={styles.footerName}>CERAMIC</span>
          <a href={studioUrl}>О гончарной студии <IconArrowUpRight size={14} aria-hidden="true" /></a>
        </div>
      </footer>

      <ProductDialog
        dialog={dialog}
        busy={busy}
        onClose={() => setDialog(null)}
        onCancel={cancelDialog}
        onEdit={options ? (product) => setDialog({ type: 'editor', product, options }) : undefined}
        onConfirmDelete={(product) => setDialog({ type: 'delete', product })}
        onSave={saveProduct}
        onDelete={deleteProduct}
      />
    </>
  );
}
