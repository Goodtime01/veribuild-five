import { NextResponse } from 'next/server';

export async function GET() {
  const packageName = 'PASTE_YOUR_PACKAGE_NAME_HERE';
  const sha256 = 'PASTE_YOUR_SHA256_FINGERPRINT_HERE';

  return NextResponse.json(
    [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: packageName,
          sha256_cert_fingerprints: [sha256],
        },
      },
    ],
    {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=300',
      },
    }
  );
}