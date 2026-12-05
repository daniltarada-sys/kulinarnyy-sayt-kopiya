import { useState } from 'react';
import { Button } from './Button';
import { api } from '../../api/client';

export const AIChatBox = () => {
  const [query, setQuery] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAsk = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setAnswer('');
    
    try {
      const res = await api.chatSuggest(query);
      setAnswer(res.answer);
    } catch (e: any) {
      setAnswer('Ошибка: ' + (e.message || 'Не удалось получить ответ. Убедитесь, что Ollama запущена.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 sm:p-10 rounded-3xl shadow-xl border border-gray-100 max-w-4xl w-full mx-auto mb-16 relative overflow-hidden">
      {/* Декоративный фон */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-orange-100 rounded-bl-full -z-10 opacity-40"></div>

      <h3 className="text-3xl font-extrabold mb-3 flex items-center gap-3 text-dark">
        <span className="text-4xl">🤖</span> Умный помощник
      </h3>
      <p className="text-gray-500 mb-8 text-lg">
        Спросите, чем заменить ингредиент.
      </p>

      <div className="flex flex-col sm:flex-row gap-4">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Например: чем заменить яйца в омлете?"
          className="flex-1 px-6 py-4 text-lg rounded-xl border-2 border-gray-200 focus:border-brand outline-none transition-colors"
          onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
          disabled={loading}
        />
        <Button 
          onClick={handleAsk} 
          isLoading={loading}
          className="px-10 py-4 text-lg whitespace-nowrap shadow-lg shadow-brand/30"
        >
          Спросить
        </Button>
      </div>

      {answer && (
        <div className="mt-8 p-6 bg-orange-50 rounded-2xl border border-orange-100 text-gray-800 whitespace-pre-wrap leading-relaxed text-lg animate-in fade-in slide-in-from-top-2 shadow-inner relative group">
          
          {/* Кнопка закрытия (крестик) */}
          <button 
            onClick={() => setAnswer('')} 
            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center bg-white/60 hover:bg-white rounded-full text-gray-500 hover:text-red-500 transition-colors shadow-sm"
            title="Закрыть ответ"
          >
            ✕
          </button>

          <div className="pr-8"> {/* Отступ, чтобы текст не наезжал на крестик */}
            {answer}
          </div>
          
        </div>
      )}
    </div>
  );
};