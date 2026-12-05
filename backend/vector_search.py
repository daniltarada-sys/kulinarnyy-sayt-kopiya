import faiss
import numpy as np
from sentence_transformers import SentenceTransformer
from sqlalchemy.orm import Session
import models

# Загружаем легкую и быструю модель для русского языка (или английского, она понимает оба)
# all-MiniLM-L6-v2 - хороший баланс скорости и качества
model = SentenceTransformer('all-MiniLM-L6-v2')

# Глобальные переменные для хранения индекса в памяти
index = None
ingredient_names = []


def build_vector_index(db: Session):
    """Строит векторный индекс из всех ингредиентов в БД."""
    global index, ingredient_names

    # 1. Получаем все ингредиенты
    ingredients = db.query(models.Ingredient).all()
    if not ingredients:
        print("Нет ингредиентов для индексации.")
        return

    ingredient_names = [ing.name for ing in ingredients]

    # 2. Превращаем названия в векторы
    print("Создаем эмбеддинги для ингредиентов...")
    embeddings = model.encode(ingredient_names, convert_to_numpy=True)

    # Нормализуем векторы для косинусного сходства
    faiss.normalize_L2(embeddings)

    # 3. Создаем индекс FAISS
    dimension = embeddings.shape[1]
    index = faiss.IndexFlatIP(dimension)  # IP = Inner Product (для нормализованных = косинус)
    index.add(embeddings)
    print(f"Индекс построен. Векторов: {index.ntotal}")


def search_similar_ingredients(query: str, top_k: int = 5):
    """Ищет ближайшие по вектору ингредиенты."""
    if index is None:
        return []

    # Векторизуем запрос
    query_embedding = model.encode([query], convert_to_numpy=True)
    faiss.normalize_L2(query_embedding)

    # Ищем
    distances, indices = index.search(query_embedding, top_k)

    results = []
    for i, idx in enumerate(indices[0]):
        if idx < len(ingredient_names) and idx >= 0:
            results.append({
                "name": ingredient_names[idx],
                "score": float(distances[0][i])
            })
    return results