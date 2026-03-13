import { useState } from "react";
import { useListProducts, useDeleteProduct, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Trash2, Edit, Plus, ChevronRight } from "lucide-react";
import ProductFormDialog from "@/components/ProductFormDialog";
import type { ListProductsResponseItem } from "@workspace/api-client-react";

const CATEGORIES = ["전체", "채소", "과일", "육류", "해산물", "유제품", "음료", "조미료", "냉동식품", "과자/간식", "기타"];

function getDaysUntil(date: string | null | undefined): number | null {
  if (!date) return null;
  const diff = new Date(date).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function getDaysSince(date: string): number {
  const diff = Date.now() - new Date(date).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function getExpiryBadge(expiryDate: string | null | undefined) {
  const days = getDaysUntil(expiryDate);
  if (days === null) return null;
  if (days < 0) return <Badge variant="destructive" className="text-xs">만료됨</Badge>;
  if (days <= 3) return <Badge className="text-xs bg-orange-500">D-{days}</Badge>;
  if (days <= 7) return <Badge className="text-xs bg-yellow-500">D-{days}</Badge>;
  return <Badge variant="secondary" className="text-xs">D-{days}</Badge>;
}

export default function Products() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("전체");
  const [editProduct, setEditProduct] = useState<ListProductsResponseItem | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);

  const { data: products = [], isLoading } = useListProducts();
  const deleteProduct = useDeleteProduct();
  const queryClient = useQueryClient();

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === "전체" || p.category === category;
    return matchesSearch && matchesCategory;
  });

  const handleDelete = (id: number) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;
    deleteProduct.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      }
    });
  };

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
          <h1 className="text-2xl font-bold">내 식재료</h1>
          <p className="text-muted-foreground text-sm mt-1">{products.length}개의 식재료</p>
        </div>
        <Button size="sm" onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-1" /> 추가
        </Button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="식재료 검색..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-[110px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map(c => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">식재료가 없습니다</p>
          <Button variant="outline" className="mt-4" onClick={() => setShowAddDialog(true)}>
            <Plus className="h-4 w-4 mr-1" /> 식재료 추가하기
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map(product => (
            <Link key={product.id} href={`/products/${product.id}`}>
              <Card className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-sm">{product.name}</h3>
                        <Badge variant="secondary" className="text-xs">{product.category}</Badge>
                        {getExpiryBadge(product.expiryDate)}
                      </div>
                      <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                        {product.price != null && (
                          <>
                            <span className="font-semibold text-foreground">{product.price.toLocaleString()}원</span>
                            <span>•</span>
                          </>
                        )}
                        <span>{product.quantity} {product.unit}</span>
                        <span>•</span>
                        <span>구매: {getDaysSince(product.purchaseDate) === 0 ? "오늘" : `${getDaysSince(product.purchaseDate)}일 전`}</span>
                        {product.barcode && (
                          <>
                            <span>•</span>
                            <span className="font-mono">{product.barcode}</span>
                          </>
                        )}
                      </div>
                      {product.memo && (
                        <p className="mt-1 text-xs text-muted-foreground">{product.memo}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 ml-2">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.preventDefault(); setEditProduct(product); }}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={(e) => { e.preventDefault(); handleDelete(product.id); }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <ProductFormDialog
        open={showAddDialog}
        onClose={() => setShowAddDialog(false)}
      />

      {editProduct && (
        <ProductFormDialog
          open={!!editProduct}
          onClose={() => setEditProduct(null)}
          product={editProduct}
        />
      )}
    </div>
  );
}
