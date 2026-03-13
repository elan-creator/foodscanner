import { useState, useEffect } from "react";
import { useCreateProduct, useUpdateProduct, getListProductsQueryKey, getGetSuggestedRecipesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ListProductsResponseItem } from "@workspace/api-client-react";

const CATEGORIES = ["채소", "과일", "육류", "해산물", "유제품", "음료", "조미료", "냉동식품", "과자/간식", "기타"];
const UNITS = ["개", "g", "kg", "ml", "L", "팩", "병", "봉지"];

interface InitialData {
  name: string;
  category: string;
  quantity: string;
  unit: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  product?: ListProductsResponseItem;
  initialBarcode?: string;
  initialData?: InitialData;
}

export default function ProductFormDialog({ open, onClose, product, initialBarcode, initialData }: Props) {
  const queryClient = useQueryClient();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();

  const [form, setForm] = useState({
    name: "",
    barcode: "",
    category: "기타",
    price: "",
    purchaseDate: new Date().toISOString().split("T")[0],
    expiryDate: "",
    quantity: "1",
    unit: "개",
    memo: "",
  });

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name,
        barcode: product.barcode || "",
        category: product.category,
        price: product.price != null ? String(product.price) : "",
        purchaseDate: new Date(product.purchaseDate).toISOString().split("T")[0],
        expiryDate: product.expiryDate ? new Date(product.expiryDate).toISOString().split("T")[0] : "",
        quantity: String(product.quantity),
        unit: product.unit,
        memo: product.memo || "",
      });
    } else {
      setForm({
        name: initialData?.name || "",
        barcode: initialBarcode || "",
        category: initialData?.category || "기타",
        price: "",
        purchaseDate: new Date().toISOString().split("T")[0],
        expiryDate: "",
        quantity: initialData?.quantity || "1",
        unit: initialData?.unit || "개",
        memo: "",
      });
    }
  }, [product, initialBarcode, initialData, open]);

  const handleSubmit = () => {
    if (!form.name || !form.category || !form.price) return;

    const data = {
      name: form.name,
      barcode: form.barcode || null,
      category: form.category,
      price: parseInt(form.price) || null,
      purchaseDate: new Date(form.purchaseDate).toISOString(),
      expiryDate: form.expiryDate ? new Date(form.expiryDate).toISOString() : null,
      quantity: parseInt(form.quantity) || 1,
      unit: form.unit,
      memo: form.memo || null,
    };

    const onSuccess = () => {
      queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetSuggestedRecipesQueryKey() });
      onClose();
    };

    if (product) {
      updateProduct.mutate({ id: product.id, data }, { onSuccess });
    } else {
      createProduct.mutate({ data }, { onSuccess });
    }
  };

  const isPending = createProduct.isPending || updateProduct.isPending;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product ? "식재료 수정" : "식재료 등록"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>상품명 *</Label>
            <Input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="예: 양배추"
            />
          </div>
          <div>
            <Label>가격 (원) *</Label>
            <Input
              type="number"
              min="0"
              value={form.price}
              onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
              placeholder="예: 3500"
            />
          </div>
          <div>
            <Label>바코드</Label>
            <Input
              value={form.barcode}
              onChange={e => setForm(f => ({ ...f, barcode: e.target.value }))}
              placeholder="바코드 번호 (선택사항)"
              className="font-mono"
            />
          </div>
          <div>
            <Label>카테고리 *</Label>
            <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(c => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>구매일</Label>
              <Input
                type="date"
                value={form.purchaseDate}
                onChange={e => setForm(f => ({ ...f, purchaseDate: e.target.value }))}
              />
            </div>
            <div>
              <Label>유통기한</Label>
              <Input
                type="date"
                value={form.expiryDate}
                onChange={e => setForm(f => ({ ...f, expiryDate: e.target.value }))}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>수량</Label>
              <Input
                type="number"
                min="1"
                value={form.quantity}
                onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))}
              />
            </div>
            <div>
              <Label>단위</Label>
              <Select value={form.unit} onValueChange={v => setForm(f => ({ ...f, unit: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {UNITS.map(u => (
                    <SelectItem key={u} value={u}>{u}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>메모</Label>
            <Textarea
              value={form.memo}
              onChange={e => setForm(f => ({ ...f, memo: e.target.value }))}
              placeholder="메모 (선택사항)"
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>취소</Button>
          <Button onClick={handleSubmit} disabled={!form.name || !form.price || isPending}>
            {isPending ? "저장 중..." : product ? "수정" : "등록"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
