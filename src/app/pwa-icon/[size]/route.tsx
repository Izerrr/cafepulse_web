import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ size: string }> }
) {
  const { size: rawSize } = await context.params;
  const dim = rawSize === '512' ? 512 : 192;
  const iconSize = Math.round(dim * 0.64);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#1E1714',
          borderRadius: Math.round(dim * 0.2),
        }}
      >
        <svg width={iconSize} height={iconSize} viewBox="0 0 40 40" fill="none">
          <path
            d="M8.5 13.5H13.5L16.2 6.8L19.8 16.2L22.6 10.2L24.7 13.5H28"
            stroke="#E08E45"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 19H28.5V24C28.5 29.8 24 34 18.5 34C13 34 8.5 29.8 8.5 24V19Z"
            fill="#FFFFFF"
          />
          <path
            d="M28.5 21H31C33.1 21 34.5 22.4 34.5 24.4C34.5 26.4 33.1 27.8 31 27.8H28"
            stroke="#FFFFFF"
            strokeWidth="3.1"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    { width: dim, height: dim }
  );
}
