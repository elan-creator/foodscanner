import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Camera, RotateCcw } from "lucide-react";
import ProductFormDialog from "@/components/ProductFormDialog";

export default function Scanner() {
  const [scannedBarcode, setScannedBarcode] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<HTMLDivElement>(null);
  const html5QrcodeScannerRef = useRef<any>(null);

  const startScanner = async () => {
    setError(null);
    setScannedBarcode(null);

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
          setShowForm(true);
          setScanning(false);
          scanner.stop().catch(() => {});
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
  };

  return (
    <div className="space-y-6 pb-24">
      <div>
        <h1 className="text-2xl font-bold">바코드 스캔</h1>
        <p className="text-muted-foreground text-sm mt-1">상품의 바코드를 스캔하여 식재료를 등록하세요</p>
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

          {scannedBarcode && !showForm && (
            <div className="mt-4 p-3 rounded-lg bg-primary/10 text-center">
              <p className="text-sm font-medium">스캔 완료!</p>
              <p className="text-lg font-mono mt-1">{scannedBarcode}</p>
              <div className="flex gap-2 justify-center mt-3">
                <Button size="sm" onClick={() => setShowForm(true)}>
                  식재료 등록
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
            <li>• 바코드가 인식되면 자동으로 등록 폼이 열립니다</li>
            <li>• 상품명과 카테고리를 입력하고 저장하세요</li>
            <li>• HTTPS 환경에서만 카메라 접근이 가능합니다</li>
          </ul>
        </CardContent>
      </Card>

      <ProductFormDialog
        open={showForm}
        onClose={handleFormClose}
        initialBarcode={scannedBarcode || undefined}
      />
    </div>
  );
}
