import { ImageResponse } from 'next/og';

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #020617 0%, #065f46 100%)',
          color: '#ffffff',
          fontWeight: 800,
          fontSize: 190,
          borderRadius: 96,
        }}
      >
        VB
      </div>
    ),
    { width: 512, height: 512 }
  );
}