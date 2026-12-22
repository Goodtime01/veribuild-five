import { NextResponse } from 'next/server';

export async function GET() {
  const packageName = 'com.onrender.veribuild.twa';
  const sha256 = '0A:CC:95:85:85:E7:AB:A8:52:17:F0:D0:62:07:99:62:E7:7F:3A:83:EB:AA:CF:A3:66:38:A0:E8:F2:37:6D:93';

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




