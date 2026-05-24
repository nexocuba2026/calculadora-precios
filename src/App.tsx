import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import HomePage from './pages/HomePage';
import IngredientesPage from './pages/IngredientesPage';
import ProductosPage from './pages/ProductosPage';
import CategoriasPage from './pages/CategoriasPage'; // <-- agregar

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-900 text-white">
        <nav className="flex gap-4 bg-gray-800 p-4">
          <Link to="/" className="text-orange-400 hover:text-orange-300">Inicio</Link>
          <Link to="/ingredientes" className="text-orange-400 hover:text-orange-300">Ingredientes</Link>
          <Link to="/productos" className="text-orange-400 hover:text-orange-300">Productos</Link>
          <Link to="/categorias" className="text-orange-400 hover:text-orange-300">Categorías</Link> {/* <-- agregar */}
        </nav>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/ingredientes" element={<IngredientesPage />} />
          <Route path="/productos" element={<ProductosPage />} />
          <Route path="/categorias" element={<CategoriasPage />} /> {/* <-- agregar */}
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;