export interface Categoria {
  id: number;
  nombre: string;
  imagen_url: string | null;
}

export interface Ingrediente {
  id: number;
  nombre: string;
  unidad: string | null;
  cantidad: number | null;
  caracteristicas: string | null;
  precio: number;
  imagen_url: string | null;
}

export interface Producto {
  id: number;
  nombre: string;
  categoria_id: number | null;
  margen: number;
  costo_total: number | null;
  precio_venta: number | null;
  imagen_url: string | null;
  // La relación con ingredientes se maneja aparte
}

export interface ProductoIngrediente {
  producto_id: number;
  ingrediente_id: number;
  cantidad: number;
}