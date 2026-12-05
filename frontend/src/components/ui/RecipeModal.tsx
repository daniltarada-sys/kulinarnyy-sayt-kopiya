import { useEffect, useState } from 'react';
import { Button } from './Button';
import { type Dish } from '../../api/client';

interface RecipeModalProps {
  dish: Dish | null;
  onClose: () => void;
}

const FALLBACK_IMAGE = '/images/5.jpg';

export const RecipeModal = ({ dish, onClose }: RecipeModalProps) => {
  const [imgSrc, setImgSrc] = useState<string>('');

  useEffect(() => {
    if (dish) {
      document.body.style.overflow = 'hidden';
      setImgSrc(dish.image_url || FALLBACK_IMAGE);
      
      const handleEsc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleEsc);
      return () => {
        document.body.style.overflow = 'unset';
        window.removeEventListener('keydown', handleEsc);
      };
    }
  }, [dish, onClose]);

  if (!dish) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>

      {/* Модалка с прокруткой */}
      <div className="relative bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/90 backdrop-blur-md rounded-full flex items-center justify-center text-gray-500 hover:text-dark hover:bg-white transition-colors shadow-sm"
        >
          ✕
        </button>

        <div className="h-64 sm:h-80 w-full overflow-hidden rounded-t-3xl relative bg-gray-100">
          <img 
            src={imgSrc}
            onError={() => setImgSrc(FALLBACK_IMAGE)} // Если картинка битая — ставим заглушку
            alt={dish.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-10">
          <div className="flex items-center gap-3 mb-2">
            <h2 className="text-3xl font-extrabold text-dark">{dish.name}</h2>
            <span className="bg-orange-100 text-brand px-3 py-1 rounded-full text-xs font-bold uppercase">
              {dish.category}
            </span>
          </div>
          <p className="text-gray-500 mb-8">{dish.description}</p>

          <div className="grid md:grid-cols-2 gap-8 mb-10">
            <div>
              <h3 className="text-xl font-bold text-dark mb-4 border-b pb-2">Ингредиенты</h3>
              <ul className="space-y-2 text-gray-700">
                {dish.ingredients.map((ing, i) => (
                  <li key={i} className="flex justify-between border-b border-gray-100 pb-2 last:border-0">
                    <span>{ing.name}</span>
                    <span className="font-semibold">{ing.grams} г</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xl font-bold text-dark mb-4 border-b pb-2">На 100 грамм</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-orange-50 p-4 rounded-xl text-center">
                  <div className="text-2xl font-bold text-brand">{dish.nutrition.calories}</div>
                  <div className="text-xs text-gray-500 uppercase tracking-wide">Ккал</div>
                </div>
                <div className="bg-gray-50 p-4 rounded-xl text-center">
                  <div className="text-2xl font-bold text-dark">{dish.nutrition.protein}г</div>
                  <div className="text-xs text-gray-500 uppercase tracking-wide">Белки</div>
                </div>
                <div className="bg-gray-50 p-4 rounded-xl text-center">
                  <div className="text-2xl font-bold text-dark">{dish.nutrition.fat}г</div>
                  <div className="text-xs text-gray-500 uppercase tracking-wide">Жиры</div>
                </div>
                <div className="bg-gray-50 p-4 rounded-xl text-center">
                  <div className="text-2xl font-bold text-dark">{dish.nutrition.carbs}г</div>
                  <div className="text-xs text-gray-500 uppercase tracking-wide">Углеводы</div>
                </div>
              </div>
            </div>
          </div>

          {/* Рецепт с полным текстом и сохранением переносов */}
          <div className="mb-6">
            <h3 className="text-xl font-bold text-dark mb-4 border-b pb-2">Пошаговый рецепт</h3>
            <div className="text-gray-700 whitespace-pre-wrap leading-relaxed space-y-2 max-h-96 overflow-y-auto pr-2">
              {dish.recipe_text || 'Рецепт пока не добавлен.'}
            </div>
          </div>

          <div className="flex justify-end border-t pt-6">
            <Button onClick={onClose} className="px-8 py-3">Закрыть</Button>
          </div>
        </div>

      </div>
    </div>
  );
};