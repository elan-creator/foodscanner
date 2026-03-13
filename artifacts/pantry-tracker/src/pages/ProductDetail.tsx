import { useRoute, useLocation } from "wouter";
import { useGetProduct, useDeleteProduct, getListProductsQueryKey, getGetProductQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Edit, Trash2, Calendar, Tag, Package, Barcode, StickerIcon, DollarSign } from "lucide-react";
import ProductFormDialog from "@/components/ProductFormDialog";

function getDaysUntil(date: string | null | undefined): number | null {
  if (!date) return null;
  const diff = new Date(date).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function formatDate(date: string | null | undefined): string {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" });
}

function getExpiryStatus(expiryDate: string | null | undefined) {
  const days = getDaysUntil(expiryDate);
  if (days === null) return { label: "설정안됨", color: "bg-muted text-muted-foreground" };
  if (days < 0) return { label: "만료됨", color: "bg-red-100 text-red-700 border-red-200" };
  if (days <= 3) return { label: `D-${days}`, color: "bg-orange-100 text-orange-700 border-orange-200" };
  if (days <= 7) return { label: `D-${days}`, color: "bg-yellow-100 text-yellow-700 border-yellow-200" };
  return { label: `D-${days}`, color: "bg-green-100 text-green-700 border-green-200" };
}

export default function ProductDetail() {
  const [, params] = useRoute("/products/:id");
  const [, navigate] = useLocation();
  const [showEdit, setShowEdit] = useState(false);
  const queryClient = useQueryClient();
  const deleteProduct = useDeleteProduct();

  const productId = Number(params?.id);
  const { data: product, isLoading, isError } = useGetProduct(productId, {
    query: { enabled: !!productId && !isNaN(productId) },
  });

  const handleDelete = () => {
    if (!confirm("정말 삭제하시겠습니까?")) return;
    deleteProduct.mutate({ id: productId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        navigate("/products");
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

  if (isError || !product) {
    return (
      <div className="space-y-4 pb-24">
        <Button variant="ghost" size="sm" onClick={() => navigate("/products")}>
          <ArrowLeft className="h-4 w-4 mr-1" /> 돌아가기
        </Button>
        <div className="text-center py-12">
          <p className="text-muted-foreground">식재료를 찾을 수 없습니다</p>
        </div>
      </div>
    );
  }

  const expiry = getExpiryStatus(product.expiryDate);

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => navigate("/products")}>
          <ArrowLeft className="h-4 w-4 mr-1" /> 식재료 목록
        </Button>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
            <Edit className="h-4 w-4 mr-1" /> 수정
          </Button>
          <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={handleDelete}>
            <Trash2 className="h-4 w-4 mr-1" /> 삭제
          </Button>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-2xl font-bold">{product.name}</h1>
          <Badge variant="secondary">{product.category}</Badge>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            <DetailRow icon={<Tag className="h-4 w-4" />} label="카테고리" value={product.category} />
            <DetailRow icon={<Package className="h-4 w-4" />} label="수량" value={`${product.quantity} ${product.unit}`} />
            {product.price != null && (
              <DetailRow icon={<DollarSign className="h-4 w-4" />} label="가격" value={`${product.price.toLocaleString()}원`} />
            )}
            <DetailRow icon={<Calendar className="h-4 w-4" />} label="구매일" value={formatDate(product.purchaseDate)} />
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>유통기한</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{formatDate(product.expiryDate)}</span>
                <Badge className={`text-xs ${expiry.color}`}>{expiry.label}</Badge>
              </div>
            </div>
            {product.barcode && (
              <DetailRow icon={<Barcode className="h-4 w-4" />} label="바코드" value={product.barcode} mono />
            )}
            {product.memo && (
              <DetailRow icon={<StickerIcon className="h-4 w-4" />} label="메모" value={product.memo} />
            )}
          </div>
        </CardContent>
      </Card>

      <div className="text-xs text-muted-foreground text-center space-y-1">
        <p>등록일: {formatDate(product.createdAt)}</p>
        {product.updatedAt !== product.createdAt && <p>수정일: {formatDate(product.updatedAt)}</p>}
      </div>

      {showEdit && (
        <ProductFormDialog
          open={showEdit}
          onClose={() => {
            setShowEdit(false);
            queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(productId) });
            queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          }}
          product={product}
        />
      )}
    </div>
  );
}

function DetailRow({ icon, label, value, mono }: { icon: React.ReactNode; label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between p-4">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <span className={`text-sm font-medium ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}
