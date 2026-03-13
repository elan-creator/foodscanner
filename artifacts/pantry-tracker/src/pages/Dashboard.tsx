import { useListProducts, useGetSuggestedRecipes } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, AlertTriangle, ShoppingCart, ChefHat, Youtube, Check, X, ChevronRight } from "lucide-react";

function getDaysUntil(date: string | null | undefined): number | null {
  if (!date) return null;
  const diff = new Date(date).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function getDaysSince(date: string): number {
  const diff = Date.now() - new Date(date).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

export default function Dashboard() {
  const { data: products = [], isLoading: productsLoading } = useListProducts();
  const { data: suggestions = [], isLoading: recipesLoading } = useGetSuggestedRecipes();

  const totalItems = products.length;
  const expiringItems = products.filter(p => {
    const days = getDaysUntil(p.expiryDate);
    return days !== null && days >= 0 && days <= 3;
  });
  const expiredItems = products.filter(p => {
    const days = getDaysUntil(p.expiryDate);
    return days !== null && days < 0;
  });

  const categories = [...new Set(products.map(p => p.category))];
  const recentProducts = products.slice(0, 5);
  const topRecipes = suggestions.filter(r => r.matchPercentage > 0).slice(0, 5);

  if (productsLoading || recipesLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24">
      <div>
        <h1 className="text-2xl font-bold">대시보드</h1>
        <p className="text-muted-foreground text-sm mt-1">내 식재료 현황을 한눈에 확인하세요</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Package className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalItems}</p>
              <p className="text-xs text-muted-foreground">전체 식재료</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-orange-100">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{expiringItems.length}</p>
              <p className="text-xs text-muted-foreground">유통기한 임박</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-100">
              <ShoppingCart className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{expiredItems.length}</p>
              <p className="text-xs text-muted-foreground">유통기한 만료</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100">
              <ChefHat className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{categories.length}</p>
              <p className="text-xs text-muted-foreground">카테고리</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {(expiringItems.length > 0 || expiredItems.length > 0) && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              주의 식재료
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {expiredItems.map(item => (
              <Link key={item.id} href={`/products/${item.id}`}>
                <div className="flex items-center justify-between p-2 rounded-lg bg-red-50 border border-red-200 cursor-pointer hover:bg-red-100 transition-colors">
                  <span className="font-medium text-sm">{item.name}</span>
                  <div className="flex items-center gap-1">
                    <Badge variant="destructive" className="text-xs">만료됨</Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              </Link>
            ))}
            {expiringItems.map(item => {
              const days = getDaysUntil(item.expiryDate);
              return (
                <Link key={item.id} href={`/products/${item.id}`}>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-orange-50 border border-orange-200 cursor-pointer hover:bg-orange-100 transition-colors">
                    <span className="font-medium text-sm">{item.name}</span>
                    <div className="flex items-center gap-1">
                      <Badge className="text-xs bg-orange-500">{days}일 남음</Badge>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">최근 구매 식재료</CardTitle>
        </CardHeader>
        <CardContent>
          {recentProducts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">등록된 식재료가 없습니다</p>
          ) : (
            <div className="space-y-2">
              {recentProducts.map(item => (
                <Link key={item.id} href={`/products/${item.id}`}>
                  <div className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">{item.category}</Badge>
                      <span className="font-medium text-sm">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-muted-foreground">
                        {getDaysSince(item.purchaseDate) === 0 ? "오늘" : `${getDaysSince(item.purchaseDate)}일 전`}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {topRecipes.length > 0 && (
        <Card className="border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ChefHat className="h-4 w-4 text-primary" />
              보유 식재료 기반 추천 레시피
            </CardTitle>
            <p className="text-xs text-muted-foreground">현재 보유한 식재료로 만들 수 있는 요리입니다</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {topRecipes.map(recipe => (
              <div key={recipe.id} className="p-3 rounded-lg border bg-card hover:shadow-sm transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm">{recipe.name}</h3>
                      <Badge className={`text-xs ${
                        recipe.matchPercentage >= 80 ? "bg-primary" :
                        recipe.matchPercentage >= 50 ? "bg-orange-500" :
                        "bg-muted-foreground"
                      }`}>
                        {recipe.matchPercentage}% 일치
                      </Badge>
                    </div>
                    {recipe.description && (
                      <p className="text-xs text-muted-foreground mt-1">{recipe.description}</p>
                    )}
                  </div>
                  <a
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(recipe.name + " 레시피 만들기")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-2 p-2 rounded-lg hover:bg-red-50 transition-colors flex-shrink-0"
                    title="YouTube에서 레시피 영상 보기"
                  >
                    <Youtube className="h-5 w-5 text-red-500" />
                  </a>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {recipe.matchedIngredients.map((ing, i) => (
                    <Badge key={i} variant="secondary" className="text-xs gap-1">
                      <Check className="h-2.5 w-2.5 text-primary" /> {ing}
                    </Badge>
                  ))}
                  {recipe.missingIngredients.map((ing, i) => (
                    <Badge key={i} variant="outline" className="text-xs gap-1 text-muted-foreground">
                      <X className="h-2.5 w-2.5 text-destructive" /> {ing}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
