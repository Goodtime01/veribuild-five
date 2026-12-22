'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { upload } from '@vercel/blob/client';
import { Camera, MapPin, ShieldCheck, AlertTriangle } from 'lucide-react';

export function MilestoneProofCapture({
  projectId,
  milestoneId,
}: {
  projectId: string;
  milestoneId: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function hashFileSha256(file: File): Promise<string> {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  async function handleVideoCapture(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError('');
    setStatus('Acquiring GPS lock & SHA-256 fingerprint...');

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        })
      );

      const sha256Hash = await hashFileSha256(file);
      const deviceCapturedAt = new Date().toISOString();

      setStatus('Uploading live video proof to Vercel Blob...');
      const blob = await upload(
        `proofs/${projectId}/${milestoneId}/${Date.now()}.mp4`,
        file,
        {
          access: 'public',
          handleUploadUrl: '/api/proofs/upload',
        }
      );

      setStatus('Verifying 75m site geofence...');
      const verifyRes = await fetch(`/api/milestones/${milestoneId}/submit-proof`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoUrl: blob.url,
          sha256Hash,
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          deviceCapturedAt,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verifyData.error);

      setStatus(`Verified! Video recorded ${verifyData.distanceMeters}m from site pin.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Proof submission failed');
      setStatus('');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
        <ShieldCheck className="h-4 w-4" />
        GPS &amp; Time-Locked Camera Proof
      </div>
      <p className="mt-1 text-xs text-slate-400">
        Gallery uploads blocked. Video must be recorded live inside the 75m site boundary.
      </p>

      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500">
        <Camera className="h-4 w-4" />
        <span>{loading ? 'Verifying...' : 'Record Live Site Video'}</span>
        <input
          type="file"
          accept="video/*"
          capture="environment"
          disabled={loading}
          onChange={handleVideoCapture}
          className="hidden"
        />
      </label>

      {status && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400">
          <MapPin className="h-3.5 w-3.5" /> {status}
        </div>
      )}
      {error && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-red-400">
          <AlertTriangle className="h-3.5 w-3.5" /> {error}
        </div>
      )}
    </div>
  );
}