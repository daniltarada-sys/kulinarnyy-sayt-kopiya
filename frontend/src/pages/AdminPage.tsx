import { useEffect, useState } from 'react';
import { api, type Dish } from '../api/client';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';
import { Navigate } from 'react-router-dom';

export const AdminPage = () => {
  const user = useAuthStore((s) => s.user);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDishes = () => {
    api.adminGetDishes()
      .then(setDishes)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user?.role === 'Admin') {
      loadDishes();
    }
  }, [user]);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Вы уверены, что хотите удалить этот рецепт навсегда?')) return;
    try {
      await api.adminDeleteDish(id);
      setDishes((prev) => prev.filter((d) => d.id !== id)); // Убираем из списка без перезагрузки
    } catch (e: any) {
      alert('Ошибка удаления: ' + e.message);
    }
  };

  // Защита: если не админ — выкидываем на главную
  if (user?.role !== 'Admin') {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="max-w-6xl mx-auto py-12 px-4">
      <h1 className="text-3xl font-bold text-dark mb-8">Панель администратора</h1>
      
      {loading ? (
        <p>Загрузка данных...</p>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="p-4 font-semibold text-gray-600">ID</th>
                <th className="p-4 font-semibold text-gray-600">Название</th>
                <th className="p-4 font-semibold text-gray-600">Автор</th>
                <th className="p-4 font-semibold text-gray-600">Статус</th>
                <th className="p-4 font-semibold text-gray-600 text-right">Действия</th>
              </tr>
            </thead>
            <tbody>
              {dishes.map((dish) => (
                <tr key={dish.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="p-4 text-gray-500">{dish.id}</td>
                  <td className="p-4 font-medium">{dish.name}</td>
                  <td className="p-4 text-gray-500">
                    {dish.author_id ? `User #${dish.author_id}` : 'Системное'}
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${
                      dish.status === 'approved' ? 'bg-green-100 text-green-700' : 
                      dish.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 
                      'bg-red-100 text-red-700'
                    }`}>
                      {dish.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <Button 
                      variant="outline" 
                      onClick={() => handleDelete(dish.id)}
                      className="text-red-500 border-red-200 hover:bg-red-50 text-sm py-1 px-3"
                    >
                      Удалить
                    </Button>
                  </td>
                </tr>
              ))}
              {dishes.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-500">Рецептов нет</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};