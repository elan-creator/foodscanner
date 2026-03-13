import { useState } from "react";
import {
  useListRecipes,
  useGetSuggestedRecipes,
  useDeleteRecipe,
  useCreateRecipe,
  useSearchExternalRecipes,
  useSearchExternalRecipesByIngredient,
  useGetExternalRecipeDetail,
  getListRecipesQueryKey,
  getGetSuggestedRecipesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChefHat, Clock, Users, Trash2, Plus, Check, X, Search, ExternalLink, Youtube, Globe } from "lucide-react";

function isSafeUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export default function Recipes() {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [expandedRecipe, setExpandedRecipe] = useState<number | null>(null);
  const [externalSearch, setExternalSearch] = useState("");
  const [externalSearchQuery, setExternalSearchQuery] = useState("");
  const [ingredientSearch, setIngredientSearch] = useState("");
  const [ingredientSearchQuery, setIngredientSearchQuery] = useState("");
  const [selectedExternalId, setSelectedExternalId] = useState<string | null>(null);

  const { data: recipes = [], isLoading: recipesLoading } = useListRecipes();
  const { data: suggestions = [], isLoading: suggestionsLoading } = useGetSuggestedRecipes();
  const deleteRecipe = useDeleteRecipe();
  const createRecipe = useCreateRecipe();
  const queryClient = useQueryClient();

  const { data: externalResults = [], isLoading: externalLoading } = useSearchExternalRecipes(
    { query: externalSearchQuery },
    { query: { enabled: !!externalSearchQuery } }
  );

  const { data: ingredientResults = [], isLoading: ingredientLoading } = useSearchExternalRecipesByIngredient(
    { ingredient: ingredientSearchQuery },
    { query: { enabled: !!ingredientSearchQuery } }
  );

  const { data: externalDetail, isLoading: detailLoading } = useGetExternalRecipeDetail(
    selectedExternalId || "",
    { query: { enabled: !!selectedExternalId } }
  );

  const [form, setForm] = useState({
    name: "",
    description: "",
    ingredients: "",
    instructions: "",
    cookingTime: "",
    servings: "",
  });

  const handleDelete = (id: number) => {
    if (!confirm("이 레시피를 삭제하시겠습니까?")) return;
    deleteRecipe.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRecipesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetSuggestedRecipesQueryKey() });
      }
    });
  };

  const handleSubmit = () => {
    if (!form.name || !form.ingredients || !form.instructions) return;

    createRecipe.mutate({
      data: {
        name: form.name,
        description: form.description || null,
        ingredients: form.ingredients.split("\n").map(s => s.trim()).filter(Boolean),
        instructions: form.instructions,
        cookingTime: form.cookingTime ? parseInt(form.cookingTime) : null,
        servings: form.servings ? parseInt(form.servings) : null,
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRecipesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetSuggestedRecipesQueryKey() });
        setShowAddDialog(false);
        setForm({ name: "", description: "", ingredients: "", instructions: "", cookingTime: "", servings: "" });
      }
    });
  };

  const [activeSearchMode, setActiveSearchMode] = useState<"name" | "ingredient" | null>(null);

  const handleExternalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (externalSearch.trim()) {
      setIngredientSearchQuery("");
      setIngredientSearch("");
      setExternalSearchQuery(externalSearch.trim());
      setActiveSearchMode("name");
    }
  };

  const handleIngredientSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (ingredientSearch.trim()) {
      setExternalSearchQuery("");
      setExternalSearch("");
      setIngredientSearchQuery(ingredientSearch.trim());
      setActiveSearchMode("ingredient");
    }
  };

  const handleSaveExternal = () => {
    if (!externalDetail) return;
    createRecipe.mutate({
      data: {
        name: externalDetail.name,
        description: `${externalDetail.category || ""} ${externalDetail.area || ""} 요리`.trim(),
        ingredients: externalDetail.ingredients.map(i => `${i.name} ${i.measure}`.trim()),
        instructions: externalDetail.instructions,
        cookingTime: null,
        servings: null,
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRecipesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetSuggestedRecipesQueryKey() });
        setSelectedExternalId(null);
      }
    });
  };

  const isLoading = recipesLoading || suggestionsLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">레시피</h1>
          <p className="text-muted-foreground text-sm mt-1">보유한 식재료로 만들 수 있는 요리</p>
        </div>
        <Button size="sm" onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-1" /> 추가
        </Button>
      </div>

      <Tabs defaultValue="suggestions">
        <TabsList className="w-full">
          <TabsTrigger value="suggestions" className="flex-1 text-xs">추천</TabsTrigger>
          <TabsTrigger value="all" className="flex-1 text-xs">내 레시피</TabsTrigger>
          <TabsTrigger value="external" className="flex-1 text-xs">
            <Globe className="h-3 w-3 mr-1" />외부 검색
          </TabsTrigger>
        </TabsList>

        <TabsContent value="suggestions" className="mt-4 space-y-3">
          {suggestions.length === 0 ? (
            <div className="text-center py-12">
              <ChefHat className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">레시피를 등록하면 추천을 받을 수 있습니다</p>
            </div>
          ) : (
            suggestions.map(recipe => (
              <Card key={recipe.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div
                    className="cursor-pointer"
                    onClick={() => setExpandedRecipe(expandedRecipe === recipe.id ? null : recipe.id)}
                  >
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
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          {recipe.cookingTime && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {recipe.cookingTime}분
                            </span>
                          )}
                          {recipe.servings && (
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" /> {recipe.servings}인분
                            </span>
                          )}
                        </div>
                      </div>
                      <a
                        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(recipe.name + " 레시피 만들기")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="ml-2 p-2 rounded-lg hover:bg-red-50 transition-colors"
                        title="YouTube에서 검색"
                      >
                        <Youtube className="h-5 w-5 text-red-500" />
                      </a>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1">
                      {recipe.matchedIngredients.map((ing, i) => (
                        <Badge key={i} variant="secondary" className="text-xs gap-1">
                          <Check className="h-3 w-3 text-primary" /> {ing}
                        </Badge>
                      ))}
                      {recipe.missingIngredients.map((ing, i) => (
                        <Badge key={i} variant="outline" className="text-xs gap-1 text-muted-foreground">
                          <X className="h-3 w-3 text-destructive" /> {ing}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {expandedRecipe === recipe.id && (
                    <div className="mt-4 pt-3 border-t space-y-3">
                      <div>
                        <h4 className="text-xs font-semibold mb-1">조리법</h4>
                        <p className="text-xs text-muted-foreground whitespace-pre-line">{recipe.instructions}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="all" className="mt-4 space-y-3">
          {recipes.length === 0 ? (
            <div className="text-center py-12">
              <ChefHat className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">등록된 레시피가 없습니다</p>
              <Button variant="outline" className="mt-4" onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-1" /> 레시피 추가하기
              </Button>
            </div>
          ) : (
            recipes.map(recipe => (
              <Card key={recipe.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div
                    className="cursor-pointer"
                    onClick={() => setExpandedRecipe(expandedRecipe === recipe.id ? null : recipe.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-sm">{recipe.name}</h3>
                        {recipe.description && (
                          <p className="text-xs text-muted-foreground mt-1">{recipe.description}</p>
                        )}
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          {recipe.cookingTime && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {recipe.cookingTime}분
                            </span>
                          )}
                          {recipe.servings && (
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" /> {recipe.servings}인분
                            </span>
                          )}
                          <span>{recipe.ingredients.length}가지 재료</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 ml-2">
                        <a
                          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(recipe.name + " 레시피 만들기")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="p-2 rounded-lg hover:bg-red-50 transition-colors"
                          title="YouTube에서 검색"
                        >
                          <Youtube className="h-4 w-4 text-red-500" />
                        </a>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(recipe.id);
                        }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {expandedRecipe === recipe.id && (
                    <div className="mt-4 pt-3 border-t space-y-3">
                      <div>
                        <h4 className="text-xs font-semibold mb-1">재료</h4>
                        <div className="flex flex-wrap gap-1">
                          {recipe.ingredients.map((ing, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">{ing}</Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold mb-1">조리법</h4>
                        <p className="text-xs text-muted-foreground whitespace-pre-line">{recipe.instructions}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="external" className="mt-4 space-y-4">
          <Card>
            <CardContent className="p-4 space-y-4">
              <div>
                <Label className="text-sm font-medium">레시피 이름으로 검색</Label>
                <form onSubmit={handleExternalSearch} className="flex gap-2 mt-1">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="예: Chicken, Pasta, Curry..."
                      value={externalSearch}
                      onChange={e => setExternalSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <Button type="submit" size="sm" disabled={!externalSearch.trim()}>검색</Button>
                </form>
              </div>
              <div>
                <Label className="text-sm font-medium">재료로 검색</Label>
                <form onSubmit={handleIngredientSearch} className="flex gap-2 mt-1">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="예: chicken, tomato, rice..."
                      value={ingredientSearch}
                      onChange={e => setIngredientSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <Button type="submit" size="sm" disabled={!ingredientSearch.trim()}>검색</Button>
                </form>
              </div>
              <p className="text-xs text-muted-foreground">
                TheMealDB에서 전 세계 레시피를 검색합니다. 영어로 검색하면 더 많은 결과를 볼 수 있습니다.
              </p>
            </CardContent>
          </Card>

          {(externalLoading || ingredientLoading) && (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          )}

          {!externalLoading && activeSearchMode === "name" && externalSearchQuery && externalResults.length === 0 && (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">"{externalSearchQuery}" 검색 결과가 없습니다</p>
            </div>
          )}

          {!ingredientLoading && activeSearchMode === "ingredient" && ingredientSearchQuery && ingredientResults.length === 0 && (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">"{ingredientSearchQuery}" 재료로 검색한 결과가 없습니다</p>
            </div>
          )}

          {(() => {
            const displayResults = activeSearchMode === "ingredient" ? ingredientResults : externalResults;
            if (displayResults.length === 0) return null;
            return (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground">
                검색 결과 ({displayResults.length}개)
              </h3>
              {displayResults.map(meal => (
                <Card key={meal.id} className="overflow-hidden">
                  <CardContent className="p-0">
                    <div className="flex">
                      {meal.thumbnail && (
                        <img
                          src={meal.thumbnail + "/preview"}
                          alt={meal.name}
                          className="w-24 h-24 object-cover flex-shrink-0"
                        />
                      )}
                      <div className="flex-1 p-3">
                        <h3 className="font-semibold text-sm">{meal.name}</h3>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          {meal.category && <Badge variant="secondary" className="text-xs">{meal.category}</Badge>}
                          {meal.area && <Badge variant="outline" className="text-xs">{meal.area}</Badge>}
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => setSelectedExternalId(meal.id)}
                          >
                            <ExternalLink className="h-3 w-3 mr-1" /> 상세보기
                          </Button>
                          {isSafeUrl(meal.youtubeUrl) ? (
                            <a href={meal.youtubeUrl!} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" variant="outline" className="h-7 text-xs text-red-500 border-red-200 hover:bg-red-50">
                                <Youtube className="h-3 w-3 mr-1" /> 영상
                              </Button>
                            </a>
                          ) : isSafeUrl(meal.youtubeSearchUrl) ? (
                            <a href={meal.youtubeSearchUrl!} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" variant="outline" className="h-7 text-xs text-red-500 border-red-200 hover:bg-red-50">
                                <Youtube className="h-3 w-3 mr-1" /> YouTube
                              </Button>
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            );
          })()}
        </TabsContent>
      </Tabs>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>레시피 등록</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>레시피 이름 *</Label>
              <Input
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="예: 김치찌개"
              />
            </div>
            <div>
              <Label>설명</Label>
              <Input
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="간단한 설명"
              />
            </div>
            <div>
              <Label>재료 * (한 줄에 하나씩)</Label>
              <Textarea
                value={form.ingredients}
                onChange={e => setForm(f => ({ ...f, ingredients: e.target.value }))}
                placeholder={"김치\n돼지고기\n두부\n대파"}
                rows={5}
              />
            </div>
            <div>
              <Label>조리법 *</Label>
              <Textarea
                value={form.instructions}
                onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))}
                placeholder="조리 순서를 입력하세요"
                rows={5}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>조리 시간 (분)</Label>
                <Input
                  type="number"
                  value={form.cookingTime}
                  onChange={e => setForm(f => ({ ...f, cookingTime: e.target.value }))}
                  placeholder="30"
                />
              </div>
              <div>
                <Label>인분</Label>
                <Input
                  type="number"
                  value={form.servings}
                  onChange={e => setForm(f => ({ ...f, servings: e.target.value }))}
                  placeholder="2"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>취소</Button>
            <Button
              onClick={handleSubmit}
              disabled={!form.name || !form.ingredients || !form.instructions || createRecipe.isPending}
            >
              {createRecipe.isPending ? "저장 중..." : "저장"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!selectedExternalId} onOpenChange={(v) => { if (!v) setSelectedExternalId(null); }}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          {detailLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : externalDetail ? (
            <>
              <DialogHeader>
                <DialogTitle>{externalDetail.name}</DialogTitle>
              </DialogHeader>
              {externalDetail.thumbnail && (
                <img
                  src={externalDetail.thumbnail}
                  alt={externalDetail.name}
                  className="w-full h-48 object-cover rounded-lg"
                />
              )}
              <div className="flex items-center gap-2 flex-wrap">
                {externalDetail.category && <Badge variant="secondary">{externalDetail.category}</Badge>}
                {externalDetail.area && <Badge variant="outline">{externalDetail.area}</Badge>}
              </div>
              <div>
                <h4 className="text-sm font-semibold mb-2">재료</h4>
                <div className="grid grid-cols-2 gap-1">
                  {externalDetail.ingredients.map((ing, i) => (
                    <div key={i} className="text-xs p-1.5 rounded bg-muted">
                      <span className="font-medium">{ing.name}</span>
                      {ing.measure && <span className="text-muted-foreground ml-1">- {ing.measure}</span>}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="text-sm font-semibold mb-2">조리법</h4>
                <p className="text-xs text-muted-foreground whitespace-pre-line leading-relaxed">{externalDetail.instructions}</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                {isSafeUrl(externalDetail.youtubeUrl) && (
                  <a href={externalDetail.youtubeUrl!} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline" className="text-red-500 border-red-200">
                      <Youtube className="h-4 w-4 mr-1" /> YouTube 영상
                    </Button>
                  </a>
                )}
                {isSafeUrl(externalDetail.youtubeSearchUrl) && (
                  <a href={externalDetail.youtubeSearchUrl!} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline" className="text-red-500 border-red-200">
                      <Youtube className="h-4 w-4 mr-1" /> YouTube 검색
                    </Button>
                  </a>
                )}
                {isSafeUrl(externalDetail.source) && (
                  <a href={externalDetail.source!} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline">
                      <ExternalLink className="h-4 w-4 mr-1" /> 원본
                    </Button>
                  </a>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedExternalId(null)}>닫기</Button>
                <Button onClick={handleSaveExternal} disabled={createRecipe.isPending}>
                  {createRecipe.isPending ? "저장 중..." : "내 레시피에 저장"}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">레시피를 찾을 수 없습니다</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
