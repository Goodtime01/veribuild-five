import { NextResponse } from 'next/server';

export async function GET() {
  const packageName =
    process.env.ANDROID_PACKAGE_NAME || 'com.onrender.veribuild.twa';
  const sha256 =
    process.env.ANDROID_SHA256_FINGERPRINT ||
    'BC:B6:29:53:21:30:F4:89:B6:33:85:F6:28:B3:C7:2F:02:F2:DF:D5:7A:8B:31:3A:7C:88:85:D0:34:D7:00:72';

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