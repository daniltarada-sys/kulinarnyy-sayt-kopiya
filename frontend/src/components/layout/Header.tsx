import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../ui/Button';
import { useAuthStore } from '../../store/authStore';

export const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  // Берем текущий поисковый запрос из URL (если мы на главной)
  const initialSearch = location.pathname === '/' ? searchParams.get('q') || '' : '';

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const value = e.currentTarget.value.trim();
      navigate(value ? `/?q=${encodeURIComponent(value)}` : '/');
    }
  };

  const navLink = (path: string, text: string) => (
    <Link
      to={path}
      className={`font-medium transition-colors ${
        location.pathname === path
          ? 'text-brand'
          : 'text-gray-200 hover:text-white'
      }`}
    >
      {text}
    </Link>
  );

  return (
    <header className="sticky top-0 z-50">
      <div className="absolute inset-0 bg-gray-900/95 backdrop-blur-xl border-b border-gray-700 shadow-[0_4px_30px_rgba(0,0,0,0.3)] -z-10"></div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20 gap-8">
          
          {/* Логотип */}
          <Link
            to="/"
            className="flex items-center gap-2 text-2xl font-extrabold text-white hover:opacity-80 transition-opacity flex-shrink-0"
          >
            <span className="text-3xl">🍳</span>
            <span className="hidden sm:block">Кулинар</span>
          </Link>

          {/* Поиск */}
          <div className="flex-1 max-w-md hidden md:block">
            <div className="relative group">
              <input
                type="text"
                placeholder="Найти рецепт..."
                defaultValue={initialSearch}
                onKeyDown={handleSearch}
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/10 border border-white/10 text-white focus:bg-white/20 focus:ring-2 focus:ring-brand/50 outline-none transition-all text-sm placeholder-gray-400"
              />
              <span className="absolute left-4 top-2.5 text-gray-400 text-lg group-focus-within:text-brand transition-colors">
                🔍
              </span>
            </div>
          </div>

          {/* Навигация */}
          <nav className="hidden lg:flex gap-8 items-center">
            {navLink('/', 'Главная')}
            
            {/* Ссылки только для обычных пользователей */}
            {user && user.role !== 'Admin' && (
              <>
                {navLink('/add-recipe', 'Добавить')}
                {navLink('/my-recipes', 'Мои рецепты')}
              </>
            )}
            
            {/* Ссылка только для админа */}
            {user?.role === 'Admin' && navLink('/admin', '⚙️ Админка')}
          </nav>

          {/* Кнопки авторизации / профиль */}
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <span className="text-gray-200 text-sm hidden sm:block">
                  {user.email}
                </span>
                <Button
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="px-5 py-2.5 text-sm bg-brand hover:bg-orange-600 text-white border-none"
                >
                  Выйти
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-gray-200 font-medium hover:text-white transition-colors whitespace-nowrap"
                >
                  Войти
                </Link>
                <Link to="/register">
                  <Button className="hidden sm:flex px-5 py-2.5 text-sm bg-brand hover:bg-orange-600 text-white border-none shadow-brand/20">
                    Регистрация
                  </Button>
                </Link>
              </>
            )}
          </div>

        </div>
      </div>
    </header>
  );
};