import { useState, useEffect, useRef, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, RotateCcw, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import ProductFormDialog from "@/components/ProductFormDialog";

interface BarcodeProduct {
  found: boolean;
  barcode: string;
  name?: string;
  category?: string;
  quantity?: number;
  unit?: string;
}

export default function Scanner() {
  const [scannedBarcode, setScannedBarcode] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<BarcodeProduct | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const scannerRef = useRef<HTMLDivElement>(null);
  const html5QrcodeScannerRef = useRef<any>(null);

  const lookupBarcode = async (code: string) => {
    setLookingUp(true);
    setLookupResult(null);
    try {
      const res = await fetch(`/api/barcode/${code}`);
      if (res.ok) {
        const data: BarcodeProduct = await res.json();
        setLookupResult(data);
        if (data.found) {
          setShowForm(true);
        }
      } else {
        setLookupResult({ found: false, barcode: code });
      }
    } catch {
      setLookupResult({ found: false, barcode: code });
    } finally {
      setLookingUp(false);
    }
  };

  const startScanner = async () => {
    setError(null);
    setScannedBarcode(null);
    setLookupResult(null);

    try {
      const { Html5Qrcode } = await import("html5-qrcode");

      if (html5QrcodeScannerRef.current) {
        try {
          await html5QrcodeScannerRef.current.stop();
        } catch {
        }
      }

      const scanner = new Html5Qrcode("barcode-reader");
      html5QrcodeScannerRef.current = scanner;

      setScanning(true);

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 280, height: 150 },
          aspectRatio: 1.5,
        },
        (decodedText: string) => {
          setScannedBarcode(decodedText);
          setScanning(false);
          scanner.stop().catch(() => {});
          lookupBarcode(decodedText);
        },
        () => {}
      );
    } catch (err: any) {
      setError("카메라 접근이 거부되었습니다. 브라우저 설정에서 카메라 권한을 허용해주세요.");
      setScanning(false);
    }
  };

  useEffect(() => {
    return () => {
      if (html5QrcodeScannerRef.current) {
        html5QrcodeScannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const handleFormClose = () => {
    setShowForm(false);
    setScannedBarcode(null);
    setLookupResult(null);
  };

  const memoizedInitialData = useMemo(() => {
    if (!lookupResult?.found) return undefined;
    return {
      name: lookupResult.name || "",
      category: lookupResult.category || "기타",
      quantity: String(lookupResult.quantity || 1),
      unit: lookupResult.unit || "개",
    };
  }, [lookupResult]);

  return (
    <div className="space-y-6 pb-24">
      <div>
        <h1 className="text-2xl font-bold">바코드 스캔</h1>
        <p className="text-muted-foreground text-sm mt-1">상품의 바코드를 스캔하면 자동으로 상품정보를 불러옵니다</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Camera className="h-4 w-4" />
            카메라 스캐너
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            ref={scannerRef}
            className="relative overflow-hidden rounded-lg bg-black/5 min-h-[250px] flex items-center justify-center"
          >
            <div id="barcode-reader" className="w-full" />
            {!scanning && !scannedBarcode && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                <div className="p-4 rounded-full bg-primary/10">
                  <Camera className="h-8 w-8 text-primary" />
                </div>
                <Button onClick={startScanner}>
                  <Camera className="h-4 w-4 mr-2" />
                  스캔 시작
                </Button>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
              {error}
            </div>
          )}

          {scanning && (
            <div className="mt-4 text-center">
              <p className="text-sm text-muted-foreground animate-pulse">바코드를 카메라에 비춰주세요...</p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => {
                if (html5QrcodeScannerRef.current) {
                  html5QrcodeScannerRef.current.stop().catch(() => {});
                }
                setScanning(false);
              }}>
                스캔 중지
              </Button>
            </div>
          )}

          {scannedBarcode && lookingUp && (
            <div className="mt-4 p-4 rounded-lg bg-primary/5 border border-primary/20 text-center">
              <Loader2 className="h-5 w-5 animate-spin mx-auto text-primary" />
              <p className="text-sm font-medium mt-2">상품 정보 조회 중...</p>
              <p className="text-xs text-muted-foreground font-mono mt-1">{scannedBarcode}</p>
            </div>
          )}

          {scannedBarcode && !lookingUp && lookupResult && !showForm && (
            <div className="mt-4 p-4 rounded-lg border space-y-3">
              {lookupResult.found ? (
                <>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium text-green-700">상품 정보를 찾았습니다!</span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50 space-y-1">
                    <p className="font-semibold text-sm">{lookupResult.name}</p>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">{lookupResult.category}</Badge>
                      <span className="text-xs text-muted-foreground">{lookupResult.quantity} {lookupResult.unit}</span>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono">{scannedBarcode}</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-orange-500" />
                    <span className="text-sm font-medium text-orange-700">상품 정보를 찾을 수 없습니다</span>
                  </div>
                  <p className="text-xs text-muted-foreground">바코드: <span className="font-mono">{scannedBarcode}</span></p>
                  <p className="text-xs text-muted-foreground">직접 정보를 입력하여 등록할 수 있습니다.</p>
                </>
              )}
              <div className="flex gap-2">
                <Button size="sm" onClick={() => setShowForm(true)}>
                  {lookupResult.found ? "확인 후 등록" : "직접 입력하여 등록"}
                </Button>
                <Button size="sm" variant="outline" onClick={startScanner}>
                  <RotateCcw className="h-4 w-4 mr-1" />
                  다시 스캔
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <h3 className="font-medium text-sm mb-2">사용 안내</h3>
          <ul className="space-y-1 text-xs text-muted-foreground">
            <li>• 상품의 바코드를 카메라에 비춰주세요</li>
            <li>• 바코드가 인식되면 자동으로 상품 정보를 조회합니다</li>
            <li>• 상품 정보가 있으면 자동으로 입력되고, 없으면 직접 입력할 수 있습니다</li>
            <li>• HTTPS 환경에서만 카메라 접근이 가능합니다</li>
          </ul>
        </CardContent>
      </Card>

      <ProductFormDialog
        open={showForm}
        onClose={handleFormClose}
        initialBarcode={scannedBarcode || undefined}
        initialData={memoizedInitialData}
      />
    </div>
  );
}
