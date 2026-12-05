from pydantic import BaseModel, EmailStr


# ---------- Auth ----------
class UserCreate(BaseModel):
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str


class UserOut(BaseModel):
    id: int
    email: EmailStr
    role: str


# ---------- Ingredients ----------
class IngredientIn(BaseModel):
    name: str
    calories: float
    protein: float
    fat: float
    carbs: float


# ---------- Dishes ----------
class DishIngredientIn(BaseModel):
    ingredient_id: int
    grams: float


class DishIn(BaseModel):
    name: str
    description: str = ""
    image_url: str | None = None
    recipe_text: str = ""
    category: str = "Другое"
    ingredients: list[DishIngredientIn]


class SearchIn(BaseModel):
    ingredient_ids: list[int]
    max_missing: int = 2