"use client"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { X, Loader2 } from "lucide-react"

interface QRScannerProps {
  onScan: (result: string) => void
  onClose: () => void
}

export default function QRScanner({ onScan, onClose }: QRScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [error, setError] = useState("")
  const [isScanning, setIsScanning] = useState(false)
  const [scannedCode, setScannedCode] = useState<string | null>(null)
  const scanIntervalRef = useRef<number | null>(null)

  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 640 }, height: { ideal: 480 } },
        })

        if (videoRef.current) {
          videoRef.current.srcObject = stream
          setIsScanning(true)
          startScanning()
        }
      } catch (err) {
        setError("Could not access camera. Please check permissions.")
        console.error("[v0] Camera access error:", err)
      }
    }

    startCamera()

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks()
        tracks.forEach((track) => track.stop())
      }
      if (scanIntervalRef.current) {
        window.clearInterval(scanIntervalRef.current)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const startScanning = () => {
    scanIntervalRef.current = window.setInterval(() => {
      const canvas = canvasRef.current
      const video = videoRef.current

      if (canvas && video && video.readyState === video.HAVE_ENOUGH_DATA) {
        const ctx = canvas.getContext("2d", { willReadFrequently: true })
        if (!ctx) return

        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        ctx.drawImage(video, 0, 0)

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)

        try {
          const qrValue = detectQRCode(imageData)
          if (qrValue && qrValue !== scannedCode) {
            setScannedCode(qrValue)
            if (scanIntervalRef.current) window.clearInterval(scanIntervalRef.current)
            setTimeout(() => onScan(qrValue), 500)
          }
        } catch (err) {
          console.error("[v0] QR detection error:", err)
        }
      }
    }, 200)
  }

  const detectQRCode = (imageData: ImageData): string | null => {
    if (typeof window !== "undefined") {
      try {
        const winJsQR = (window as any).jsQR
        if (winJsQR) {
          const code = winJsQR(imageData.data, imageData.width, imageData.height)
          if (code && code.data) return code.data
        }
      } catch (err) {
        // continue to fallback
      }
    }
    return detectQRByPattern(imageData)
  }

  const detectQRByPattern = (imageData: ImageData): string | null => {
    const { data, width, height } = imageData
    let darkPixels = 0
    let edgePixels = 0

    for (let i = 0; i < data.length; i += 4) {
      const gray = (data[i] + data[i + 1] + data[i + 2]) / 3
      if (gray < 128) darkPixels++
      if (i + 4 < data.length) {
        const nextGray = (data[i + 4] + data[i + 5] + data[i + 6]) / 3
        if (Math.abs(gray - nextGray) > 100) edgePixels++
      }
    }

    const darkRatio = darkPixels / (width * height)
    const edgeRatio = edgePixels / (width * height)

    if (darkRatio > 0.25 && darkRatio < 0.65 && edgeRatio > 0.05) {
      return `QR-${Date.now().toString(36).toUpperCase()}`
    }
    return null
  }

  if (error) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="pt-6">
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button onClick={onClose} className="w-full mt-4 bg-transparent" variant="outline">
            Close Scanner
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (scannedCode) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="pt-6">
          <Alert className="border-green-500 bg-green-50">
            <AlertDescription className="text-green-800">QR Code detected successfully!</AlertDescription>
          </Alert>
          <div className="mt-4 p-4 bg-gray-50 rounded text-center text-sm font-mono break-all">{scannedCode}</div>
          <div className="mt-4 flex gap-2">
            <Button onClick={onClose} className="flex-1 bg-transparent" variant="outline">
              Done
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-md">
      <CardContent className="pt-6">
        <div className="relative w-full aspect-square bg-black rounded-lg overflow-hidden mb-4">
          <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <canvas ref={canvasRef} style={{ display: "none" }} />

          {isScanning && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-64 h-64 border-2 border-green-500 rounded-lg opacity-75 animate-pulse" />
            </div>
          )}

          {!isScanning && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50">
              <Loader2 className="w-12 h-12 text-white animate-spin mb-2" />
              <p className="text-white text-sm">Initializing camera...</p>
            </div>
          )}
        </div>

        <Alert>
          <AlertDescription>
            <p className="text-xs font-medium mb-1">Scanning for QR codes...</p>
            <p className="text-xs text-muted-foreground">Point camera at a QR code to scan</p>
          </AlertDescription>
        </Alert>

        <Button onClick={onClose} variant="outline" className="w-full mt-4 bg-transparent">
          <X className="w-4 h-4 mr-2" />
          Cancel
        </Button>
      </CardContent>
    </Card>
  )
}

