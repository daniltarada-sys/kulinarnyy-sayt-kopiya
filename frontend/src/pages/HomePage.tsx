import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RecipeCard } from '../components/ui/RecipeCard';
import { Button } from '../components/ui/Button';
import { RecipeModal } from '../components/ui/RecipeModal';
import { AIChatBox } from '../components/ui/AIChatBox'; // <-- Импорт AI-помощника
import { api, type Dish } from '../api/client';
import { useAuthStore } from '../store/authStore';

const CATEGORIES = ['Все', 'Завтраки', 'Салаты', 'Супы', 'Горячее', 'Гарниры', 'Выпечка', 'Десерты', 'Другое'];

export const HomePage = () => {
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';
  const user = useAuthStore((s) => s.user);

  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  
  const [selectedCategory, setSelectedCategory] = useState('Все');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .dishes(50, 0, searchQuery, selectedCategory)
      .then((data) => { if (!cancelled) setDishes(data); })
      .catch((e) => { if (!cancelled) setError(e?.message ?? 'Ошибка загрузки'); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [searchQuery, selectedCategory]);

  return (
    <div className="min-h-screen">
      {/* Приветствие (показывается только если пользователь НЕ вошел) */}
      {!user && (
        <section className="relative px-6 py-20 md:py-32 flex flex-col items-center text-center overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-orange-50 to-surface -z-10"></div>

          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-dark mb-6 leading-tight">
            Готовь <span className="text-orange-500">вкусно</span>.<br />Ешь с удовольствием.
          </h1>

          <p className="text-lg md:text-xl text-gray-600 max-w-2xl mb-10">
            Тысячи проверенных рецептов, пошаговые инструкции и список покупок в один клик. Твой идеальный кулинарный помощник.
          </p>

          <div className="flex flex-col sm:flex-row gap-4">
            <Link to="/register">
              <Button className="w-full sm:w-auto text-lg px-8 py-4">
                Начать готовить
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" className="w-full sm:w-auto text-lg px-8 py-4">
                У меня есть аккаунт
              </Button>
            </Link>
          </div>
        </section>
      )}

      {/* Основная секция с рецептами и AI */}
      <section className={`px-6 ${user ? 'py-12' : 'pb-20'} flex flex-col items-center`}>
        
        {/* Показываем AI-помощника ТОЛЬКО авторизованным пользователям */}
        {user && <AIChatBox />}

        <div className="w-full max-w-6xl">
          <div className="flex justify-between items-end mb-6">
            <div>
              <h2 className="text-3xl font-bold text-dark">
                {searchQuery ? `Результаты поиска: "${searchQuery}"` : 'Популярные рецепты'}
              </h2>
            </div>
          </div>

          {/* Кнопки категорий */}
          <div className="flex gap-2 overflow-x-auto pb-4 mb-6 scrollbar-hide">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-2 rounded-full whitespace-nowrap font-medium transition-colors ${
                  selectedCategory === cat
                    ? 'bg-brand text-white shadow-md'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {loading && <p className="text-gray-500 text-center py-12">Загружаем рецепты…</p>}
          {error && <p className="text-red-500 text-center py-12">{error}</p>}

          {!loading && !error && dishes.length === 0 && (
            <p className="text-gray-500 text-center py-12">
              {searchQuery ? 'По вашему запросу ничего не найдено.' : 'В этой категории пока нет рецептов.'}
            </p>
          )}

          {!loading && !error && dishes.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 text-left">
              {dishes.map((d) => (
                <RecipeCard
                  key={d.id}
                  title={d.name}
                  description={d.description}
                  calories={d.nutrition.calories}
                  image={d.image_url || undefined}
                  category={d.category}
                  onView={() => setSelectedDish(d)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Модальное окно с полным рецептом */}
      <RecipeModal dish={selectedDish} onClose={() => setSelectedDish(null)} />
    </div>
  );
};