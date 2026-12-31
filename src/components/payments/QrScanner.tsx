import { useEffect, useRef, useState } from 'react'

type Detector = { detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]> }
type DetectorCtor = new (options?: { formats?: string[] }) => Detector

// Why scanning cannot work in this browser, or null when camera + BarcodeDetector are both there.
export function scanUnavailableReason(): string | null {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    return 'This browser cannot open the camera (or the page is not served over HTTPS).'
  }
  if (!(window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector) {
    return 'This browser cannot read QR codes (BarcodeDetector is not available).'
  }
  return null
}

export function cameraErrorMessage(err: unknown): string {
  const name = err instanceof Error ? err.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Camera access was denied. Allow the camera in your browser settings, or use the sample QR data.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found on this device.'
  if (name === 'NotReadableError') return 'The camera is in use by another application.'
  return 'The camera could not be started.'
}

// onCode gets the raw QR text and returns an error message when it is not a usable PagoPA code (scanning goes on), or null when accepted.
export default function QrScanner({ onCode, onSample }: { onCode: (raw: string) => string | null; onSample: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const onCodeRef = useRef(onCode)
  onCodeRef.current = onCode
  const [problem, setProblem] = useState<string | null>(scanUnavailableReason)
  const [scanning, setScanning] = useState(false)
  const [readError, setReadError] = useState<string | null>(null)

  useEffect(() => {
    if (scanUnavailableReason()) return
    let cancelled = false
    let stream: MediaStream | undefined
    let timer: number | undefined
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then(async (s) => {
        if (cancelled) { s.getTracks().forEach((t) => t.stop()); return }
        stream = s
        const video = videoRef.current
        if (!video) return
        video.srcObject = s
        await Promise.resolve(video.play()).catch(() => undefined)
        const Ctor = (window as unknown as { BarcodeDetector: DetectorCtor }).BarcodeDetector
        const detector = new Ctor({ formats: ['qr_code'] })
        setScanning(true)
        let busy = false
        timer = window.setInterval(async () => {
          if (busy) return
          busy = true
          try {
            const codes = await detector.detect(video)
            if (codes.length > 0) setReadError(onCodeRef.current(codes[0].rawValue))
          } catch {
            // this frame could not be read: keep trying
          }
          busy = false
        }, 400)
      })
      .catch((err) => { if (!cancelled) setProblem(cameraErrorMessage(err)) })
    return () => {
      cancelled = true
      if (timer !== undefined) window.clearInterval(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  return (
    <div className="source-panel">
      <p className="muted">Point the camera at the QR code of a PagoPA notice. The image is read in your browser only and is never uploaded anywhere. Demo: no real payment is made.</p>
      {problem
        ? <div className="error" role="alert">{problem}</div>
        : <>
            {!scanning && <div className="muted" role="status">Starting the camera… allow access when your browser asks.</div>}
            <video ref={videoRef} className="scan-video" aria-label="Camera preview" playsInline muted hidden={!scanning} />
          </>}
      {readError && <div className="error" role="alert">{readError}</div>}
      <div className="form-actions">
        <button type="button" className="secondary" onClick={onSample}>Use sample QR data</button>
      </div>
      <div className="muted">Sample QR data is synthetic and only for the demo.</div>
    </div>
  )
}
