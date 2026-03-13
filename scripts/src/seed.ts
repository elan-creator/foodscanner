import { db, recipesTable, productsTable } from "@workspace/db";

const sampleRecipes = [
  {
    name: "김치찌개",
    description: "한국의 대표적인 찌개 요리로, 잘 익은 김치와 돼지고기로 만듭니다.",
    ingredients: ["김치", "돼지고기", "두부", "대파", "고추가루", "마늘"],
    instructions: "1. 돼지고기를 한입 크기로 썰어 냄비에 볶습니다.\n2. 김치를 넣고 함께 볶습니다.\n3. 물을 넣고 끓입니다.\n4. 두부를 넣고 고추가루, 마늘을 넣습니다.\n5. 대파를 올려 마무리합니다.",
    cookingTime: 30,
    servings: 2,
  },
  {
    name: "된장찌개",
    description: "구수한 된장으로 만드는 한국 전통 찌개입니다.",
    ingredients: ["된장", "두부", "감자", "양파", "호박", "대파", "고추"],
    instructions: "1. 감자, 양파, 호박을 깍둑썰기합니다.\n2. 냄비에 물을 붓고 된장을 풀어줍니다.\n3. 감자를 넣고 끓입니다.\n4. 양파, 호박, 두부를 넣습니다.\n5. 대파와 고추를 올려 마무리합니다.",
    cookingTime: 25,
    servings: 2,
  },
  {
    name: "계란볶음밥",
    description: "간단하고 빠르게 만들 수 있는 볶음밥입니다.",
    ingredients: ["밥", "계란", "대파", "당근", "간장", "참기름"],
    instructions: "1. 당근과 대파를 잘게 썹니다.\n2. 팬에 기름을 두르고 계란을 스크램블합니다.\n3. 당근을 넣고 볶다가 밥을 넣습니다.\n4. 간장으로 간을 하고 대파를 넣습니다.\n5. 참기름을 두르고 마무리합니다.",
    cookingTime: 15,
    servings: 1,
  },
  {
    name: "불고기",
    description: "달콤한 양념에 재운 소고기 요리입니다.",
    ingredients: ["소고기", "양파", "배", "간장", "설탕", "마늘", "참기름", "대파"],
    instructions: "1. 소고기를 얇게 썹니다.\n2. 간장, 설탕, 마늘, 참기름, 배즙으로 양념을 만듭니다.\n3. 소고기에 양념을 넣고 30분 재웁니다.\n4. 양파와 대파를 넣고 함께 볶습니다.",
    cookingTime: 40,
    servings: 3,
  },
  {
    name: "잡채",
    description: "당면과 다양한 채소로 만드는 한국 전통 요리입니다.",
    ingredients: ["당면", "시금치", "당근", "양파", "버섯", "소고기", "간장", "참기름"],
    instructions: "1. 당면을 삶아 물기를 빼줍니다.\n2. 채소와 고기를 각각 볶습니다.\n3. 간장과 설탕으로 양념합니다.\n4. 모든 재료를 섞고 참기름을 넣습니다.",
    cookingTime: 45,
    servings: 4,
  },
  {
    name: "미역국",
    description: "생일이나 특별한 날에 먹는 한국 전통 국입니다.",
    ingredients: ["미역", "소고기", "마늘", "간장", "참기름"],
    instructions: "1. 미역을 물에 불려 적당한 크기로 자릅니다.\n2. 소고기와 미역을 참기름에 볶습니다.\n3. 물을 넣고 끓입니다.\n4. 간장과 마늘로 간을 합니다.",
    cookingTime: 35,
    servings: 2,
  },
  {
    name: "감자전",
    description: "감자를 갈아서 만드는 바삭한 전입니다.",
    ingredients: ["감자", "양파", "소금", "식용유"],
    instructions: "1. 감자를 갈아서 물기를 짭니다.\n2. 양파를 잘게 다집니다.\n3. 감자, 양파, 소금을 섞습니다.\n4. 팬에 기름을 두르고 얇게 펴서 앞뒤로 노릇하게 굽습니다.",
    cookingTime: 20,
    servings: 2,
  },
  {
    name: "떡볶이",
    description: "매콤달콤한 맛이 일품인 한국 대표 간식입니다.",
    ingredients: ["떡", "어묵", "고추장", "고추가루", "설탕", "대파"],
    instructions: "1. 떡과 어묵을 준비합니다.\n2. 물에 고추장, 고추가루, 설탕을 넣고 끓입니다.\n3. 떡과 어묵을 넣고 졸입니다.\n4. 대파를 넣고 마무리합니다.",
    cookingTime: 20,
    servings: 2,
  },
];

const sampleProducts = [
  { name: "김치", category: "채소", quantity: 1, unit: "팩", purchaseDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) },
  { name: "돼지고기", category: "육류", quantity: 500, unit: "g", purchaseDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), expiryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) },
  { name: "두부", category: "기타", quantity: 1, unit: "팩", purchaseDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), expiryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000) },
  { name: "대파", category: "채소", quantity: 1, unit: "봉지", purchaseDate: new Date() },
  { name: "감자", category: "채소", quantity: 5, unit: "개", purchaseDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) },
  { name: "양파", category: "채소", quantity: 3, unit: "개", purchaseDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) },
  { name: "계란", category: "기타", quantity: 10, unit: "개", purchaseDate: new Date(), expiryDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) },
  { name: "마늘", category: "조미료", quantity: 1, unit: "봉지", purchaseDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) },
];

async function seed() {
  console.log("Seeding recipes...");
  await db.delete(recipesTable);
  await db.insert(recipesTable).values(sampleRecipes);
  console.log(`Inserted ${sampleRecipes.length} recipes`);

  console.log("Seeding products...");
  await db.delete(productsTable);
  await db.insert(productsTable).values(sampleProducts);
  console.log(`Inserted ${sampleProducts.length} products`);

  console.log("Seed complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
