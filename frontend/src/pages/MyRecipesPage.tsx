import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type Dish } from '../api/client';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';

export const MyRecipesPage = () => {
  const user = useAuthStore((s) => s.user);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return; // Если не вошел, ничего не грузим

    api.myDishes()
      .then(setDishes)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold mb-4">Вы не авторизованы</h2>
        <Link to="/login">
          <Button>Войти</Button>
        </Link>
      </div>
    );
  }

  // Перевод статусов на русский
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-bold">На модерации</span>;
      case 'approved':
        return <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">Опубликовано</span>;
      case 'rejected':
        return <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold">Отклонено</span>;
      default:
        return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-12 px-4">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-dark">Мои рецепты</h1>
        <Link to="/add-recipe">
          <Button>+ Добавить рецепт</Button>
        </Link>
      </div>

      {loading && <p className="text-gray-500">Загрузка...</p>}
      {error && <p className="text-red-500">{error}</p>}

      {!loading && !error && dishes.length === 0 && (
        <div className="text-center py-20 bg-white rounded-3xl border border-gray-100 flex flex-col items-center justify-center">
          <p className="text-gray-500 mb-4">Вы пока не добавили ни одного рецепта.</p>
          
          {/* Оборачиваем кнопку для центрирования */}
          <div className="flex justify-center mt-2">
            <Link to="/add-recipe">
              <Button variant="outline">Создать первый рецепт</Button>
            </Link>
          </div>
          
        </div>
      )}

      <div className="space-y-4">
        {dishes.map((dish) => (
          <div key={dish.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex gap-6 items-center">
            <div className="w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-gray-100">
              <img 
                src={dish.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=200&q=80'} 
                alt={dish.name} 
                className="w-full h-full object-cover" 
              />
            </div>
            
            <div className="flex-grow">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-xl font-bold text-dark">{dish.name}</h3>
                {getStatusBadge(dish.status)}
              </div>
              <p className="text-gray-500 text-sm line-clamp-1">{dish.description}</p>
              <p className="text-gray-400 text-xs mt-2">🔥 {Math.round(dish.nutrition.calories)} ккал</p>
            </div>

            <div className="shrink-0">
              {/* Кнопка "Редактировать" (для реализации потребуется форма с начальными значениями) */}
              <Link to={`/edit-recipe/${dish.id}`}>
                <Button variant="outline" className="text-sm px-4 py-2">Редактировать</Button>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};