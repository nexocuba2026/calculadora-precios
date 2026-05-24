import { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import type { Ingrediente } from '../types';
import IngredienteForm from './IngredienteForm';

export default function IngredientesPage() {
  const [ingredientes, setIngredientes] = useState<Ingrediente[]>([]);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editando, setEditando] = useState<Ingrediente | null>(null);

  const cargarIngredientes = async () => {
    const { data, error } = await supabase
      .from('ingredientes')
      .select('*')
      .order('id', { ascending: true });
    if (error) console.error(error);
    else setIngredientes(data || []);
  };

  useEffect(() => {
    cargarIngredientes();
  }, []);

  const handleEliminar = async (id: number) => {
    if (!confirm('¿Eliminar este ingrediente?')) return;
    const { error } = await supabase.from('ingredientes').delete().eq('id', id);
    if (error) console.error(error);
    else cargarIngredientes();
  };

  const handleEditar = (ingrediente: Ingrediente) => {
    setEditando(ingrediente);
    setMostrarForm(true);
  };

  const handleGuardar = () => {
    setMostrarForm(false);
    setEditando(null);
    cargarIngredientes();
  };

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-orange-500">Ingredientes</h2>
        <button
          onClick={() => { setMostrarForm(!mostrarForm); setEditando(null); }}
          className="bg-orange-500 px-4 py-2 rounded text-white font-bold hover:bg-orange-600"
        >
          {mostrarForm ? 'Cerrar formulario' : 'Agregar Ingrediente'}
        </button>
      </div>

      {mostrarForm && (
        <IngredienteForm
          onSave={handleGuardar}
          ingredienteEditar={editando}
          onCancel={() => { setMostrarForm(false); setEditando(null); }}
        />
      )}

      {/* Lista de ingredientes en tarjetas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ingredientes.map((ing) => (
          <div key={ing.id} className="bg-gray-800 p-3 rounded-lg flex flex-col">
            {ing.imagen_url && (
              <img src={ing.imagen_url} alt={ing.nombre} className="h-40 w-full object-cover rounded mb-2" />
            )}
            <h3 className="font-bold text-lg">{ing.nombre}</h3>
            {ing.unidad && <p className="text-sm text-gray-400">Unidad: {ing.unidad}</p>}
            {ing.cantidad != null && <p className="text-sm text-gray-400">Cantidad: {ing.cantidad}</p>}
            {ing.caracteristicas && <p className="text-sm text-gray-300">{ing.caracteristicas}</p>}
            <p className="text-orange-400 font-bold mt-1">${ing.precio}</p>
            <div className="flex gap-2 mt-auto pt-2">
              <button onClick={() => handleEditar(ing)} className="bg-blue-600 px-3 py-1 rounded text-sm hover:bg-blue-500">
                Editar
              </button>
              <button onClick={() => handleEliminar(ing.id)} className="bg-red-600 px-3 py-1 rounded text-sm hover:bg-red-500">
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}