export type Category = {
  id: string;
  name: string;
  imageUrl: string;
};

export type Maker = {
  id: string;
  name: string;
  specialty: string;
};

export type ProductInput = {
  name: string;
  categoryId: string;
  makerId: string;
  material: string;
  description: string;
  imageUrl: string;
  price: number;
  stock: number;
};

export type StoredProduct = ProductInput & {
  id: string;
  createdAt: string;
  version?: number;
};

export type Product = StoredProduct & {
  displayImageUrl: string;
  category: Category;
  maker: Maker;
};

export type CatalogOptions = {
  categories: Category[];
  makers: Maker[];
};

export type Availability = '' | 'in-stock' | 'sold-out';

export type CatalogQuery = {
  search: string;
  category: string;
  availability: Availability;
  page: number;
};

export type ProductPage = {
  items: Product[];
  page: number;
  pageSize: number;
  total: number;
};
