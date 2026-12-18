import { Badge, Button, Card, Skeleton, UnstyledButton } from '@mantine/core';
import { IconAlertCircle, IconArrowUpRight, IconSearchOff } from '@tabler/icons-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { formatPrice } from './format';
import type { Product } from './types';
import styles from './CatalogGrid.module.css';

export function ProductImage({
  product,
  className,
  lazy = false,
}: {
  product: Product;
  className?: string;
  lazy?: boolean;
}) {
  const { category, displayImageUrl, name } = product;
  const [failedUrl, setFailedUrl] = useState<string>();

  return (
    <img
      className={className}
      src={failedUrl === displayImageUrl ? category.imageUrl : displayImageUrl}
      alt={name}
      loading={lazy ? 'lazy' : undefined}
      onError={() => setFailedUrl(displayImageUrl)}
    />
  );
}

export function StockBadge({ stock }: { stock: number }) {
  return (
    <Badge className={stock > 0 ? styles.inStock : styles.soldOut} size="lg" radius="sm">
      {stock > 0 ? 'В наличии' : 'Нет в наличии'}
    </Badge>
  );
}

function ProductCard({ product, onOpen }: { product: Product; onOpen: () => void }) {
  return (
    <Card component="article" className={styles.card} padding={0} radius="lg" withBorder>
      <div className={styles.media}>
        <ProductImage product={product} className={styles.image} lazy />
        <div className={styles.badge}>
          <StockBadge stock={product.stock} />
        </div>
      </div>
      <div className={styles.cardBody}>
        <p className={styles.category}>{product.category.name}</p>
        <h3 className={styles.productName}>{product.name}</h3>
        <div className={styles.cardBottom}>
          <span className={styles.price}>{formatPrice(product.price)}</span>
          <span className={styles.cardArrow}><IconArrowUpRight size={19} stroke={1.65} aria-hidden="true" /></span>
        </div>
      </div>
      <UnstyledButton className={styles.cardButton} onClick={onOpen} aria-label={`Открыть «${product.name}»`} />
    </Card>
  );
}

export function CatalogGrid({ products, onOpen }: { products: Product[]; onOpen: (id: string) => void }) {
  return (
    <div className={styles.grid}>
      {products.map((product) => <ProductCard key={product.id} product={product} onOpen={() => onOpen(product.id)} />)}
    </div>
  );
}

const placeholders = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];

export function CatalogSkeleton() {
  return (
    <div role="status" aria-label="Загрузка изделий">
      <div className={styles.grid} aria-hidden="true">
        {placeholders.map((id) => (
          <div key={id} className={styles.skeletonCard}>
            <Skeleton className={styles.skeletonImage} radius={0} />
            <div className={styles.cardBody}>
              <Skeleton width="32%" height={12} />
              <Skeleton width="65%" height={24} mt={12} />
              <Skeleton width="26%" height={18} mt={20} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CatalogMessage({
  title,
  description,
  action,
  onAction,
  error = false,
  children,
}: {
  title: string;
  description: string;
  action?: string;
  onAction?: () => void;
  error?: boolean;
  children?: ReactNode;
}) {
  const Icon = error ? IconAlertCircle : IconSearchOff;

  return (
    <div className={styles.message}>
      <div className={styles.messageIcon}><Icon size={26} stroke={1.5} aria-hidden="true" /></div>
      <div role={error ? 'alert' : 'status'}>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      {action && <Button variant="default" onClick={onAction}>{action}</Button>}
      {children}
    </div>
  );
}
