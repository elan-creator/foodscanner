import { Router, type Request, type Response } from "express";

const router = Router();

const CATEGORY_MAP: Record<string, string> = {
  "en:beverages": "음료",
  "en:dairies": "유제품",
  "en:meats": "육류",
  "en:seafoods": "해산물",
  "en:fruits": "과일",
  "en:vegetables": "채소",
  "en:frozen-foods": "냉동식품",
  "en:snacks": "과자/간식",
  "en:condiments": "조미료",
  "en:sauces": "조미료",
  "en:cereals-and-potatoes": "기타",
  "en:plant-based-foods-and-beverages": "채소",
  "en:dairy-drinks": "유제품",
  "en:milks": "유제품",
  "en:cheeses": "유제품",
  "en:waters": "음료",
  "en:sodas": "음료",
  "en:juices": "음료",
  "en:coffees": "음료",
  "en:teas": "음료",
  "en:fats": "조미료",
  "en:sugars": "조미료",
  "en:sweeteners": "조미료",
  "en:desserts": "과자/간식",
  "en:chocolates": "과자/간식",
  "en:biscuits-and-cakes": "과자/간식",
  "en:breads": "기타",
  "en:pastas": "기타",
  "en:canned-foods": "기타",
  "en:meals": "기타",
  "en:fish": "해산물",
  "en:eggs": "기타",
};

function resolveCategory(categories_tags: string[] | undefined): string {
  if (!categories_tags || categories_tags.length === 0) return "기타";
  for (const tag of categories_tags) {
    const mapped = CATEGORY_MAP[tag];
    if (mapped) return mapped;
  }
  return "기타";
}

function resolveUnit(quantity: string | undefined): { quantity: number; unit: string } {
  if (!quantity) return { quantity: 1, unit: "개" };

  const match = quantity.match(/([\d.]+)\s*(g|kg|ml|l|L|리터|그램)/i);
  if (match) {
    const num = parseFloat(match[1]);
    let unit = match[2].toLowerCase();
    if (unit === "l" || unit === "리터") unit = "L";
    if (unit === "그램") unit = "g";
    return { quantity: Math.round(num) || 1, unit };
  }
  return { quantity: 1, unit: "개" };
}

router.get("/barcode/:code", async (req: Request, res: Response): Promise<void> => {
  const { code } = req.params;

  if (!/^\d{8,14}$/.test(code)) {
    res.status(400).json({ error: "유효하지 않은 바코드입니다" });
    return;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${code}?fields=product_name,product_name_ko,product_name_en,generic_name,brands,categories_tags,quantity,image_url`,
      { signal: controller.signal, headers: { "User-Agent": "PantryTracker/1.0" } }
    );
    clearTimeout(timeout);

    if (response.status === 404 || !response.ok) {
      const data = response.status === 404 ? await response.json().catch(() => null) : null;
      if (response.status === 404 || (data && data.status === 0)) {
        res.json({ found: false, barcode: code });
        return;
      }
      res.status(502).json({ error: "외부 API 요청 실패" });
      return;
    }

    const data = await response.json() as any;

    if (data.status === 0 || !data.product) {
      res.json({ found: false, barcode: code });
      return;
    }

    const p = data.product;
    const name = p.product_name_ko || p.generic_name || p.product_name || p.product_name_en || "";
    const brand = p.brands || "";
    const displayName = brand && name && !name.includes(brand)
      ? `${brand} ${name}`
      : name || brand || "";

    const category = resolveCategory(p.categories_tags);
    const { quantity, unit } = resolveUnit(p.quantity);

    res.json({
      found: true,
      barcode: code,
      name: displayName,
      category,
      quantity,
      unit,
    });
  } catch (err: any) {
    if (err.name === "AbortError") {
      res.status(504).json({ error: "상품 정보 조회 시간 초과" });
      return;
    }
    console.error("Barcode lookup error:", err);
    res.status(502).json({ error: "상품 정보를 조회할 수 없습니다" });
  }
});

export default router;
