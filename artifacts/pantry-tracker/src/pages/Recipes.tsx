import { useState } from "react";
import { useListRecipes, useGetSuggestedRecipes, useDeleteRecipe, useCreateRecipe, getListRecipesQueryKey, getGetSuggestedRecipesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChefHat, Clock, Users, Trash2, Plus, Check, X } from "lucide-react";

export default function Recipes() {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [expandedRecipe, setExpandedRecipe] = useState<number | null>(null);

  const { data: recipes = [], isLoading: recipesLoading } = useListRecipes();
  const { data: suggestions = [], isLoading: suggestionsLoading } = useGetSuggestedRecipes();
  const deleteRecipe = useDeleteRecipe();
  const createRecipe = useCreateRecipe();
  const queryClient = useQueryClient();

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
          <TabsTrigger value="suggestions" className="flex-1">추천 레시피</TabsTrigger>
          <TabsTrigger value="all" className="flex-1">전체 레시피</TabsTrigger>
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
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(recipe.id);
                      }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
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
    </div>
  );
}
