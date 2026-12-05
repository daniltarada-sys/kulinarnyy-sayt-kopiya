from fastapi import FastAPI, APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware   # <-- ДОБАВИТЬ
from sqlalchemy import select
from sqlalchemy.orm import Session
from jose import JWTError, jwt
from pydantic import BaseModel
import ollama
from typing import Literal, Optional


from vector_search import build_vector_index, search_similar_ingredients
from replacements import get_smart_replacements

import models
from database import Base, engine, get_db, SECRET_KEY, ALGORITHM
from models import Ingredient, Dish, DishIngredient, User, Role
from schemas import (
    UserCreate, UserLogin, Token, UserOut,
    IngredientIn, DishIn, SearchIn,
)
from security import (
    get_password_hash, verify_password,
    create_access_token, create_refresh_token,
    get_current_user, require_admin,
)

Base.metadata.create_all(bind=engine)
app = FastAPI(title="Culinary API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",   # preview после build
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================
#  AUTH
# ============================================================
@app.post("/api/auth/register")
def register_user(user_data: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user_data.email).first():
        raise HTTPException(status_code=400, detail="Этот email уже занят")

    user_role = db.query(Role).filter(Role.name == "User").first()
    if not user_role:
        user_role = Role(name="User")
        db.add(user_role)
        db.commit()
        db.refresh(user_role)

    new_user = User(
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        role_id=user_role.id,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {"status": "success", "message": "Пользователь успешно зарегистрирован", "user_id": new_user.id}


class ChatQuery(BaseModel):
    query: str


# При старте приложения можно один раз построить индекс
@app.on_event("startup")
def startup_event():
    db = next(get_db())
    build_vector_index(db)


class ChatQuery(BaseModel):
    query: str




# Новая модель для структурированного ответа
class ReplacementAdvice(BaseModel):
    best_replacement: str
    reason: str
    used_database: bool  # <-- Нейросеть сама скажет, взяла она продукт из базы или из головы


@app.post("/api/chat/suggest")
def suggest_replacement(data: ChatQuery, db: Session = Depends(get_db)):
    query_lower = data.query.lower()

    # 1. ЖЕСТКОЕ ОПРЕДЕЛЕНИЕ ТИПА ВОПРОСА
    # Если спрашивают про мясо, специи, супы и т.д. — база не нужна
    general_keywords = ["специ", "приправ", "суп", "борщ", "куриц", "мясо", "рыб", "овощ", "гарнир"]
    is_general = any(word in query_lower for word in general_keywords)

    # Если спрашивают про конкретную выпечку/молочку — база нужна
    baking_keywords = ["блин", "выпечк", "торт", "печень", "кекс", "яйц", "молок", "тесто"]
    is_baking = any(word in query_lower for word in baking_keywords)

    # 2. ФОРМИРУЕМ КОНТЕКСТ
    context = ""
    if is_general:
        context = "Список продуктов из базы НЕ ИСПОЛЬЗУЕТСЯ. Используй только свои профессиональные кулинарные знания."
    elif is_baking:
        all_ingredients = db.query(models.Ingredient).all()
        smart_subs = get_smart_replacements(data.query, all_ingredients)
        if smart_subs:
            context = "Продукты из базы (выбирай только подходящие для выпечки): " + ", ".join(smart_subs)
        else:
            context = "В базе нет подходящих продуктов для выпечки. Придумай замену сам."
    else:
        # Для остальных случаев (например, замена молока в каше)
        all_ingredients = db.query(models.Ingredient).all()
        smart_subs = get_smart_replacements(data.query, all_ingredients)
        context = "Продукты из базы: " + ", ".join(smart_subs) if smart_subs else "В базе нет замены. Придумай сам."

    # 3. УМНЫЙ ПРОМПТ
    prompt = f"""Ты — профессиональный шеф-повар. 
Пользователь спрашивает: "{data.query}"

КОНТЕКСТ: {context}

ПРАВИЛА:
1. Если пользователь спрашивает про мясо, суп или специи — предложи классические кулинарные аналоги (например, курицу можно заменить на индейку, говядину или грибы). КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО предлагать яйца вместо курицы в супе.
2. Если пользователь спрашивает про выпечку (блины, тесто) — используй ТОЛЬКО список из базы, если он подходит. Если в базе есть крахмал или банан, предложи их.
3. Объясни, как замена повлияет на вкус или текстуру блюда.
4. Отвечай кратко, профессионально, строго на русском языке.

ФОРМАТ ОТВЕТА:
**Лучшая замена:** [Название]
**Почему:** [1-2 предложения]
"""

    try:
        response = ollama.chat(
            model='qwen2.5:7b',
            messages=[{'role': 'user', 'content': prompt}],
            options={'temperature': 0.3}  # Немного свободы для кулинарной фантазии
        )
        answer = response['message']['content']
    except Exception as e:
        answer = f"Ошибка LLM: {e}."

    return {"answer": answer}

@app.post("/api/auth/login", response_model=Token)
def login_user(user_data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == user_data.email).first()
    if not user or not verify_password(user_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Неверный email или пароль")

    return {
        "access_token": create_access_token(data={"sub": user.email}),
        "refresh_token": create_refresh_token(data={"sub": user.email}),
        "token_type": "bearer",
    }


@app.post("/api/auth/refresh", response_model=Token)
def refresh(refresh_token: str, db: Session = Depends(get_db)):
    cred_exc = HTTPException(status_code=401, detail="Невалидный refresh токен")
    try:
        payload = jwt.decode(refresh_token, SECRET_KEY, algorithms=[ALGORITHM])
        email = payload.get("sub")
        if email is None or payload.get("type") != "refresh":
            raise cred_exc
    except JWTError:
        raise cred_exc

    user = db.query(User).filter(User.email == email).first()
    if user is None:
        raise cred_exc

    return {
        "access_token": create_access_token(data={"sub": user.email}),
        "refresh_token": create_refresh_token(data={"sub": user.email}),
        "token_type": "bearer",
    }


@app.get("/api/auth/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return {"id": current_user.id, "email": current_user.email, "role": current_user.role.name}


# ============================================================
#  HELPERS
# ============================================================
def ingredient_to_dict(i: Ingredient):
    return {"id": i.id, "name": i.name, "calories": i.calories,
            "protein": i.protein, "fat": i.fat, "carbs": i.carbs}


def dish_to_dict(d: Dish):
    total = {"calories": 0.0, "protein": 0.0, "fat": 0.0, "carbs": 0.0}
    items = []
    for di in d.ingredients:
        k = di.grams / 100
        total["calories"] += di.ingredient.calories * k
        total["protein"] += di.ingredient.protein * k
        total["fat"] += di.ingredient.fat * k
        total["carbs"] += di.ingredient.carbs * k
        items.append({"ingredient_id": di.ingredient_id,
                      "name": di.ingredient.name, "grams": di.grams})

    return {
        "id": d.id,
        "name": d.name,
        "description": d.description,
        "status": d.status,
        "image_url": d.image_url,
        "recipe_text": d.recipe_text, # <-- ДОБАВИТЬ
        "author_id": d.author_id,
        "ingredients": items,
        "nutrition": {k: round(v, 1) for k, v in total.items()},
    }


@app.get("/api/dishes")
def list_dishes(
        status: str = "approved",
        limit: int = 50,
        offset: int = 0,
        search: str | None = None,
        category: str | None = None,  # <-- НОВЫЙ ПАРАМЕТР
        db: Session = Depends(get_db),
):
    q = select(Dish).where(Dish.status == "approved").order_by(Dish.id)

    if search:
        q = q.where(Dish.name.ilike(f"%{search}%"))

    if category and category != "Все":  # <-- ФИЛЬТРАЦИЯ
        q = q.where(Dish.category == category)

    dishes = db.scalars(q.offset(offset).limit(limit)).all()
    return [dish_to_dict(d) for d in dishes]

def create_dish(data: DishIn, status: str, db: Session, author_id: int | None = None):
    ids = {i.ingredient_id for i in data.ingredients}
    if not ids:
        raise HTTPException(400, "У блюда должен быть хотя бы один ингредиент")
    found = set(db.scalars(select(Ingredient.id).where(Ingredient.id.in_(ids))).all())
    if ids != found:
        raise HTTPException(400, "Какого-то ингредиента нет в справочнике")

    dish = Dish(
        name=data.name,
        description=data.description,
        status=status,
        image_url=data.image_url,  # <-- ДОБАВИТЬ ЭТО
        author_id=author_id,
        recipe_text=data.recipe_text,
        ingredients=[DishIngredient(ingredient_id=i.ingredient_id, grams=i.grams)
                     for i in data.ingredients],
    )
    db.add(dish)
    db.commit()
    db.refresh(dish)
    return dish


# ============================================================
#  PUBLIC API
# ============================================================
@app.get("/api/ingredients")
def list_ingredients(search: str | None = None, db: Session = Depends(get_db)):
    """Список продуктов; ?search=кур — поиск по названию"""
    items = db.scalars(select(Ingredient).order_by(Ingredient.name)).all()
    if search:
        s = search.lower()
        items = [i for i in items if s in i.name.lower()]
    return [ingredient_to_dict(i) for i in items]


@app.post("/api/dishes")
def suggest_dish(
    data: DishIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Пользователь предлагает рецепт: он сразу публикуется"""
    # БЫЛО: return dish_to_dict(create_dish(data, "pending", db, author_id=current_user.id))
    return dish_to_dict(create_dish(data, "approved", db, author_id=current_user.id))


@app.put("/api/dishes/{dish_id}")
def update_dish(
        dish_id: int,
        data: DishIn,
        db: Session = Depends(get_db),
        current_user: User = Depends(get_current_user),
):
    dish = db.get(Dish, dish_id)
    if not dish:
        raise HTTPException(404, "Блюдо не найдено")

    # Проверка прав: автор или админ
    if dish.author_id != current_user.id and current_user.role.name != "Admin":
        raise HTTPException(403, "Вы можете редактировать только свои рецепты")

    # Обновляем поля
    dish.name = data.name
    dish.description = data.description
    dish.image_url = data.image_url
    dish.recipe_text = data.recipe_text

    # Обновляем ингредиенты (удаляем старые, добавляем новые)
    db.query(DishIngredient).filter(DishIngredient.dish_id == dish_id).delete()
    for i in data.ingredients:
        db.add(DishIngredient(dish_id=dish.id, ingredient_id=i.ingredient_id, grams=i.grams))

    # Если пользователь редактирует, можно снова отправить на модерацию (pending)
    dish.status = "pending"

    db.commit()
    db.refresh(dish)
    return dish_to_dict(dish)

@app.get("/api/dishes/my")
def get_my_dishes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Блюда, которые создал текущий пользователь"""
    dishes = db.scalars(select(Dish).where(Dish.author_id == current_user.id)).all()
    return [dish_to_dict(d) for d in dishes]


@app.post("/api/dishes/search-by-ingredients")
def search_by_ingredients(data: SearchIn, db: Session = Depends(get_db)):
    """Умный поиск: сначала 100% совпадения, потом блюда, где не хватает N продуктов"""
    have = set(data.ingredient_ids)
    dishes = db.scalars(select(Dish).where(Dish.status == "approved")).all()
    exact, partial = [], []
    for d in dishes:
        needed = {di.ingredient_id: di.ingredient.name for di in d.ingredients}
        missing_ids = [i for i in needed if i not in have]
        if len(missing_ids) == len(needed):
            continue
        result = dish_to_dict(d)
        result["missing_ingredients"] = [{"id": i, "name": needed[i]} for i in missing_ids]
        if not missing_ids:
            exact.append(result)
        elif len(missing_ids) <= data.max_missing:
            partial.append(result)
    partial.sort(key=lambda r: len(r["missing_ingredients"]))
    return {"exact_matches": exact, "partial_matches": partial}


# ============================================================
#  ADMIN API
# ============================================================
admin = APIRouter(prefix="/api/admin", dependencies=[Depends(require_admin)])


@admin.get("/dishes")
def admin_list_dishes(status: str | None = None, db: Session = Depends(get_db)):
    q = select(Dish).order_by(Dish.id)
    if status:
        q = q.where(Dish.status == status)
    return [dish_to_dict(d) for d in db.scalars(q).all()]


@admin.post("/dishes")
def admin_create_dish(data: DishIn, db: Session = Depends(get_db)):
    """Админ создаёт системное блюдо (author_id=None)"""
    return dish_to_dict(create_dish(data, "approved", db, author_id=None))


def _set_status(dish_id: int, status: str, db: Session):
    dish = db.get(Dish, dish_id)
    if not dish:
        raise HTTPException(404, "Блюдо не найдено")
    dish.status = status
    db.commit()
    return dish_to_dict(dish)


@admin.post("/dishes/{dish_id}/approve")
def approve_dish(dish_id: int, db: Session = Depends(get_db)):
    return _set_status(dish_id, "approved", db)


@admin.post("/dishes/{dish_id}/reject")
def reject_dish(dish_id: int, db: Session = Depends(get_db)):
    return _set_status(dish_id, "rejected", db)


@admin.delete("/dishes/{dish_id}")
def delete_dish(dish_id: int, db: Session = Depends(get_db)):
    dish = db.get(Dish, dish_id)
    if not dish:
        raise HTTPException(404, "Блюдо не найдено")
    db.delete(dish)
    db.commit()
    return {"deleted": dish_id}


@admin.post("/ingredients")
def add_ingredient(data: IngredientIn, db: Session = Depends(get_db)):
    if db.scalar(select(Ingredient).where(Ingredient.name == data.name)):
        raise HTTPException(400, "Такой продукт уже есть")
    ing = Ingredient(**data.model_dump())
    db.add(ing)
    db.commit()
    db.refresh(ing)
    return ingredient_to_dict(ing)


@admin.put("/ingredients/{ingredient_id}")
def update_ingredient(ingredient_id: int, data: IngredientIn, db: Session = Depends(get_db)):
    ing = db.get(Ingredient, ingredient_id)
    if not ing:
        raise HTTPException(404, "Продукт не найден")
    for key, value in data.model_dump().items():
        setattr(ing, key, value)
    db.commit()
    return ingredient_to_dict(ing)


@admin.delete("/ingredients/{ingredient_id}")
def delete_ingredient(ingredient_id: int, db: Session = Depends(get_db)):
    ing = db.get(Ingredient, ingredient_id)
    if not ing:
        raise HTTPException(404, "Продукт не найден")
    used = db.scalar(select(DishIngredient).where(DishIngredient.ingredient_id == ingredient_id))
    if used:
        raise HTTPException(400, "Продукт используется в блюдах, удалить нельзя")
    db.delete(ing)
    db.commit()
    return {"deleted": ingredient_id}


app.include_router(admin)