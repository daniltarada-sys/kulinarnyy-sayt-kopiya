import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, type Ingredient } from '../api/client';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export const EditRecipePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ingredientsList, setIngredientsList] = useState<Ingredient[]>([]);
  
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('Завтраки'); // Стейт категории
  const [imageUrl, setImageUrl] = useState('');
  const [recipeText, setRecipeText] = useState('');
  const [selectedIngs, setSelectedIngs] = useState<{ id: number; grams: string }[]>([]);

  useEffect(() => {
    api.ingredients().then(setIngredientsList);
    
    if (id) {
      api.myDishes().then(dishes => {
        const dish = dishes.find(d => d.id === Number(id));
        if (dish) {
          setName(dish.name);
          setDesc(dish.description);
          setCategory(dish.category || 'Завтраки'); // Загружаем категорию
          setImageUrl(dish.image_url || '');
          setRecipeText(dish.recipe_text);
          setSelectedIngs(dish.ingredients.map(i => ({ id: i.ingredient_id, grams: String(i.grams) })));
        }
      });
    }
  }, [id]);

  const handleAddIngredient = () => {
    setSelectedIngs([...selectedIngs, { id: 0, grams: '' }]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await api.updateDish(Number(id), {
        name,
        description: desc,
        category, // Передаем категорию
        image_url: imageUrl || null,
        recipe_text: recipeText,
        ingredients: selectedIngs
          .filter(i => i.id !== 0 && i.grams)
          .map(i => ({ ingredient_id: Number(i.id), grams: Number(i.grams) })),
      });
      navigate('/my-recipes');
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-12 px-4">
      <h1 className="text-3xl font-bold mb-6">Редактировать рецепт</h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-2xl shadow">
        
        <Input label="Название блюда" value={name} onChange={e => setName(e.target.value)} required />
        <Input label="Краткое описание" value={desc} onChange={e => setDesc(e.target.value)} />
        
        {/* Категория */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Категория</label>
          <select 
            className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 outline-none focus:border-brand bg-white"
            value={category} 
            onChange={e => setCategory(e.target.value)}
          >
            {['Завтраки', 'Салаты', 'Супы', 'Горячее', 'Гарниры', 'Выпечка', 'Десерты', 'Другое'].map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Картинка */}
        <Input 
          label="Ссылка на картинку (URL)" 
          type="url"
          value={imageUrl} 
          onChange={e => setImageUrl(e.target.value)} 
        />
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Рецепт (как готовить)</label>
          <textarea 
            className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 outline-none focus:border-brand h-32"
            value={recipeText} onChange={e => setRecipeText(e.target.value)} required 
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Ингредиенты</label>
          {selectedIngs.map((ing, idx) => (
            <div key={idx} className="flex gap-2 mb-2">
              <select 
                className="flex-1 px-3 py-2 border rounded-lg"
                value={ing.id}
                onChange={e => {
                  const newIngs = [...selectedIngs];
                  newIngs[idx].id = Number(e.target.value);
                  setSelectedIngs(newIngs);
                }}
              >
                <option value={0}>Выберите продукт...</option>
                {ingredientsList.map(i => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
              <input 
                type="number" 
                placeholder="Граммы" 
                className="w-24 px-3 py-2 border rounded-lg"
                value={ing.grams}
                onChange={e => {
                  const newIngs = [...selectedIngs];
                  newIngs[idx].grams = e.target.value;
                  setSelectedIngs(newIngs);
                }}
              />
            </div>
          ))}
          <Button type="button" variant="outline" onClick={handleAddIngredient} className="mt-2 text-sm py-2">
            + Добавить ингредиент
          </Button>
        </div>

        <Button type="submit" className="w-full mt-6">Сохранить изменения</Button>
      </form>
    </div>
  );
};