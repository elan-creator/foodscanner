import { Router, type IRouter } from "express";
import {
  SearchExternalRecipesQueryParams,
  SearchExternalRecipesResponse,
  SearchExternalRecipesByIngredientQueryParams,
  SearchExternalRecipesByIngredientResponse,
  GetExternalRecipeDetailParams,
  GetExternalRecipeDetailResponse,
} from "@workspace/api-zod";

const MEALDB_BASE = "https://www.themealdb.com/api/json/v1/1";

function buildYoutubeSearchUrl(recipeName: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(recipeName + " recipe 레시피")}`;
}

interface MealDBMeal {
  idMeal: string;
  strMeal: string;
  strCategory?: string;
  strArea?: string;
  strInstructions?: string;
  strMealThumb?: string;
  strYoutube?: string;
  strSource?: string;
  [key: string]: string | undefined;
}

function parseMealToExternal(meal: MealDBMeal) {
  return {
    id: meal.idMeal,
    name: meal.strMeal,
    category: meal.strCategory || null,
    area: meal.strArea || null,
    thumbnail: meal.strMealThumb || null,
    youtubeUrl: meal.strYoutube || null,
    youtubeSearchUrl: buildYoutubeSearchUrl(meal.strMeal),
  };
}

function parseMealToDetail(meal: MealDBMeal) {
  const ingredients: { name: string; measure: string }[] = [];
  for (let i = 1; i <= 20; i++) {
    const name = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];
    if (name && name.trim()) {
      ingredients.push({
        name: name.trim(),
        measure: (measure || "").trim(),
      });
    }
  }

  return {
    id: meal.idMeal,
    name: meal.strMeal,
    category: meal.strCategory || null,
    area: meal.strArea || null,
    instructions: meal.strInstructions || "",
    thumbnail: meal.strMealThumb || null,
    youtubeUrl: meal.strYoutube || null,
    youtubeSearchUrl: buildYoutubeSearchUrl(meal.strMeal),
    source: meal.strSource || null,
    ingredients,
  };
}

const router: IRouter = Router();

router.get("/recipes/external/search", async (req, res): Promise<void> => {
  const params = SearchExternalRecipesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  try {
    const response = await fetch(`${MEALDB_BASE}/search.php?s=${encodeURIComponent(params.data.query)}`);
    const data = await response.json() as { meals: MealDBMeal[] | null };

    const meals = (data.meals || []).map(parseMealToExternal);
    res.json(SearchExternalRecipesResponse.parse(meals));
  } catch (err) {
    console.error("TheMealDB search error:", err);
    res.status(502).json({ error: "외부 레시피 서비스에 연결할 수 없습니다" });
  }
});

router.get("/recipes/external/by-ingredient", async (req, res): Promise<void> => {
  const params = SearchExternalRecipesByIngredientQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  try {
    const response = await fetch(`${MEALDB_BASE}/filter.php?i=${encodeURIComponent(params.data.ingredient)}`);
    const data = await response.json() as { meals: MealDBMeal[] | null };

    const meals = (data.meals || []).map((meal: MealDBMeal) => ({
      id: meal.idMeal,
      name: meal.strMeal,
      category: null,
      area: null,
      thumbnail: meal.strMealThumb || null,
      youtubeUrl: null,
      youtubeSearchUrl: buildYoutubeSearchUrl(meal.strMeal),
    }));

    res.json(SearchExternalRecipesByIngredientResponse.parse(meals));
  } catch (err) {
    console.error("TheMealDB ingredient search error:", err);
    res.status(502).json({ error: "외부 레시피 서비스에 연결할 수 없습니다" });
  }
});

router.get("/recipes/external/:id", async (req, res): Promise<void> => {
  const params = GetExternalRecipeDetailParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  try {
    const response = await fetch(`${MEALDB_BASE}/lookup.php?i=${encodeURIComponent(params.data.id)}`);
    const data = await response.json() as { meals: MealDBMeal[] | null };

    if (!data.meals || data.meals.length === 0) {
      res.status(404).json({ error: "Recipe not found" });
      return;
    }

    const detail = parseMealToDetail(data.meals[0]);
    res.json(GetExternalRecipeDetailResponse.parse(detail));
  } catch (err) {
    console.error("TheMealDB detail error:", err);
    res.status(500).json({ error: "Failed to fetch recipe details" });
  }
});

export default router;
