import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, recipesTable, productsTable } from "@workspace/db";
import {
  CreateRecipeBody,
  ListRecipesResponse,
  GetSuggestedRecipesResponse,
  DeleteRecipeParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/recipes", async (_req, res): Promise<void> => {
  const recipes = await db
    .select()
    .from(recipesTable)
    .orderBy(recipesTable.name);
  res.json(ListRecipesResponse.parse(recipes));
});

router.post("/recipes", async (req, res): Promise<void> => {
  const parsed = CreateRecipeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [recipe] = await db.insert(recipesTable).values({
    name: parsed.data.name,
    description: parsed.data.description ?? null,
    ingredients: parsed.data.ingredients,
    instructions: parsed.data.instructions,
    cookingTime: parsed.data.cookingTime ?? null,
    servings: parsed.data.servings ?? null,
  }).returning();

  res.status(201).json(ListRecipesResponse.element.parse(recipe));
});

router.get("/recipes/suggestions", async (_req, res): Promise<void> => {
  const products = await db.select().from(productsTable);
  const productNames = products.map(p => p.name.toLowerCase());

  const recipes = await db.select().from(recipesTable);

  const suggestions = recipes.map(recipe => {
    const matched: string[] = [];
    const missing: string[] = [];

    for (const ingredient of recipe.ingredients) {
      const ingredientLower = ingredient.toLowerCase();
      const isAvailable = productNames.some(name =>
        name.includes(ingredientLower) || ingredientLower.includes(name)
      );
      if (isAvailable) {
        matched.push(ingredient);
      } else {
        missing.push(ingredient);
      }
    }

    const matchPercentage = recipe.ingredients.length > 0
      ? Math.round((matched.length / recipe.ingredients.length) * 100)
      : 0;

    return {
      ...recipe,
      matchedIngredients: matched,
      missingIngredients: missing,
      matchPercentage,
    };
  });

  suggestions.sort((a, b) => b.matchPercentage - a.matchPercentage);

  res.json(GetSuggestedRecipesResponse.parse(suggestions));
});

router.delete("/recipes/:id", async (req, res): Promise<void> => {
  const params = DeleteRecipeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [recipe] = await db
    .delete(recipesTable)
    .where(eq(recipesTable.id, params.data.id))
    .returning();

  if (!recipe) {
    res.status(404).json({ error: "Recipe not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
