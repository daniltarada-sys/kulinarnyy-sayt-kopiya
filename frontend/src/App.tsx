import { Routes, Route, Navigate } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AddRecipePage } from './pages/AddRecipePage';
import { MyRecipesPage } from './pages/MyRecipesPage';
import { Layout } from './components/layout/Layout';
import { AdminPage } from './pages/AdminPage';
import { EditRecipePage } from './pages/EditRecipePage';

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        
        {/* НОВЫЕ МАРШРУТЫ */}
        <Route path="/add-recipe" element={<AddRecipePage />} />
        <Route path="/my-recipes" element={<MyRecipesPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/edit-recipe/:id" element={<EditRecipePage />} /> 
      </Route>
    </Routes>
  );
}

export default App;