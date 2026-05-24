import { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import type { Producto, Categoria } from '../types';

interface ProductoConIngredientes extends Producto {
  ingredientes_principales?: string; // ingredientes marcados para mostrar
}

export default function HomePage() {
  const [productos, setProductos] = useState<ProductoConIngredientes[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: productosData, error: prodError } = await supabase
          .from('productos')
          .select('*')
          .order('id');
        if (prodError) throw prodError;

        const { data: catData, error: catError } = await supabase
          .from('categorias')
          .select('*')
          .order('id');
        if (catError) throw catError;

        const productosConIngredientes = await Promise.all(
          (productosData || []).map(async (prod) => {
            // Solo ingredientes donde mostrar_en_inicio = true
            const { data: prodIng } = await supabase
              .from('productos_ingredientes')
              .select('cantidad, ingrediente_id, ingredientes!inner(nombre, unidad)')
              .eq('producto_id', prod.id)
              .eq('mostrar_en_inicio', true);

            const nombres = (prodIng || [])
              .map((item: any) => {
                const nombre = item.ingredientes?.nombre || '?';
                return nombre;
              })
              .join(', ');

            return { ...prod, ingredientes_principales: nombres };
          })
        );

        setProductos(productosConIngredientes);
        setCategorias(catData || []);
      } catch (error) {
        console.error(error);
      } finally {
        setCargando(false);
      }
    };

    fetchData();
  }, []);

  const productosPorCategoria = categorias.map((cat) => ({
    categoria: cat,
    productos: productos.filter((p) => p.categoria_id === cat.id),
  })).filter((grupo) => grupo.productos.length > 0);

  const sinCategoria = productos.filter((p) => !p.categoria_id);

  if (cargando) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <p className="text-orange-400 text-xl">Cargando productos...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4">
      <h1 className="text-3xl font-bold text-orange-500 mb-6">Calculadora de Precios</h1>

      {productosPorCategoria.map((grupo) => (
        <div key={grupo.categoria.id} className="mb-8">
          <h2 className="text-2xl font-bold text-orange-300 mb-3 flex items-center gap-2">
            {grupo.categoria.imagen_url && (
              <img
                src={grupo.categoria.imagen_url}
                alt={grupo.categoria.nombre}
                className="h-8 w-8 rounded-full object-cover"
              />
            )}
            {grupo.categoria.nombre}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {grupo.productos.map((prod) => (
              <TarjetaProducto key={prod.id} producto={prod} />
            ))}
          </div>
        </div>
      ))}

      {sinCategoria.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-orange-300 mb-3">Sin categoría</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {sinCategoria.map((prod) => (
              <TarjetaProducto key={prod.id} producto={prod} />
            ))}
          </div>
        </div>
      )}

      {productos.length === 0 && (
        <p className="text-gray-400">No hay productos guardados aún. ¡Crea uno en la página de Productos!</p>
      )}
    </div>
  );
}

function TarjetaProducto({ producto }: { producto: ProductoConIngredientes }) {
  return (
    <div className="bg-gray-800 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow">
      {producto.imagen_url && (
        <img
          src={producto.imagen_url}
          alt={producto.nombre}
          className="w-full h-44 object-cover"
        />
      )}
      <div className="p-3 flex flex-col gap-1">
        <h3 className="font-bold text-lg">{producto.nombre}</h3>
        {producto.ingredientes_principales && (
          <p className="text-sm text-gray-300 leading-snug">
            <span className="text-gray-400">Ingredientes:</span> {producto.ingredientes_principales}
          </p>
        )}
        <div className="mt-2 flex justify-between items-center">
          <span className="text-xs text-gray-400">
            Costo: ${producto.costo_total?.toFixed(2)}
          </span>
          <span className="text-orange-400 font-bold text-lg">
            ${producto.precio_venta?.toFixed(2)}
          </span>
        </div>
        <span className="text-xs text-gray-500">Margen {producto.margen}%</span>
      </div>
    </div>
  );
}