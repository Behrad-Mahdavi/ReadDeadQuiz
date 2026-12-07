import fs from 'node:fs';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import type { ResultDossierDTO } from '@/lib/assessment/resultQuery';
import {
  computeRadarLabelPoints,
  computeRadarPolygonPoints,
  computeRadarRingPoints,
  pointsToSvgString,
  RADAR_TRAIT_ORDER,
} from '@/lib/radarGeometry';
import { shapePersianForSatori } from './persianSatori';

export type OgFormat = 'story' | 'post' | 'og';

const FORMAT_DIMENSIONS: Record<OgFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  post: { width: 1080, height: 1350 },
  og: { width: 1200, height: 630 },
};

let cachedRegularFont: Buffer | null = null;
let cachedBoldFont: Buffer | null = null;
let cachedBlackFont: Buffer | null = null;

function loadFonts(): { regular: Buffer; bold: Buffer; black: Buffer } {
  if (!cachedRegularFont) {
    cachedRegularFont = fs.readFileSync(
      path.join(process.cwd(), 'src/assets/fonts/Estedad-Regular.ttf')
    );
  }
  if (!cachedBoldFont) {
    cachedBoldFont = fs.readFileSync(
      path.join(process.cwd(), 'src/assets/fonts/Estedad-Bold.ttf')
    );
  }
  if (!cachedBlackFont) {
    cachedBlackFont = fs.readFileSync(
      path.join(process.cwd(), 'src/assets/fonts/Estedad-Black.ttf')
    );
  }
  return { regular: cachedRegularFont, bold: cachedBoldFont, black: cachedBlackFont };
}

function getSiteHost(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || 'redemption-journal.app';
  return raw.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function OgRadarSvg({
  result,
  size,
}: {
  result: ResultDossierDTO;
  size: number;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.31;
  const labelR = size * 0.41;

  const userPts = computeRadarPolygonPoints(result.userVector, cx, cy, maxR);
  const charPts = computeRadarPolygonPoints(result.primary.character.vector, cx, cy, maxR);
  const outerPts = computeRadarRingPoints(10, cx, cy, maxR);
  const labelPts = computeRadarLabelPoints(cx, cy, labelR);

  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        width: `${size}px`,
        height: `${size}px`,
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {[2, 4, 6, 8, 10].map((level) => (
          <polygon
            key={level}
            points={pointsToSvgString(computeRadarRingPoints(level, cx, cy, maxR))}
            fill="none"
            stroke="#D6CFC2"
            strokeWidth={level === 10 ? 2 : 1}
          />
        ))}
        {outerPts.map((pt, idx) => (
          <line
            key={RADAR_TRAIT_ORDER[idx]}
            x1={cx}
            y1={cy}
            x2={pt.x}
            y2={pt.y}
            stroke="#D6CFC2"
            strokeWidth={1.2}
          />
        ))}
        <polygon
          points={pointsToSvgString(charPts)}
          fill="rgba(139, 38, 33, 0.12)"
          stroke="#8B2621"
          strokeWidth={2.5}
          strokeDasharray="6 4"
        />
        <polygon
          points={pointsToSvgString(userPts)}
          fill="rgba(20, 20, 19, 0.18)"
          stroke="#141413"
          strokeWidth={3}
        />
      </svg>

      {labelPts.map((lbl) => {
        const fontSize = size > 380 ? 17 : 13;
        const boxWidth = 110;
        const left =
          lbl.textAnchor === 'middle'
            ? lbl.x - boxWidth / 2
            : lbl.textAnchor === 'start'
              ? lbl.x
              : lbl.x - boxWidth;

        return (
          <div
            key={lbl.key}
            style={{
              position: 'absolute',
              display: 'flex',
              justifyContent:
                lbl.textAnchor === 'middle'
                  ? 'center'
                  : lbl.textAnchor === 'start'
                    ? 'flex-start'
                    : 'flex-end',
              left: `${left}px`,
              top: `${lbl.y - fontSize / 2}px`,
              width: `${boxWidth}px`,
              fontSize,
              color: '#4A463F',
              fontFamily: 'Estedad',
            }}
          >
            {shapePersianForSatori(lbl.labelFa)}
          </div>
        );
      })}
    </div>
  );
}

export function renderResultOgImage(
  result: ResultDossierDTO,
  format: OgFormat
): ImageResponse {
  const { width, height } = FORMAT_DIMENSIONS[format];
  const { regular, bold, black } = loadFonts();
  const siteHost = getSiteHost();

  const headerLabel = shapePersianForSatori('دفترچه رستگاری • پرونده شخصیت');
  const primaryName = shapePersianForSatori(result.primary.character.name_fa);
  const matchLabel = shapePersianForSatori(`${result.primary.matchPercentage}% تطابق`);
  const shadowLabel = shapePersianForSatori(
    `سایه استرس: ${result.shadow.character.name_fa}`
  );
  const secondaryLabel = shapePersianForSatori(
    `رگه ثانویه: ${result.secondary.character.name_fa}`
  );

  const isLandscape = format === 'og';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#F5F1E8',
          color: '#141413',
          fontFamily: 'Estedad',
          padding: isLandscape ? '36px 48px' : '64px 56px',
        }}
      >
        {/* Outer Vintage Ink Border */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: '100%',
            height: '100%',
            backgroundColor: '#FAF7F0',
            border: '2px solid #D6CFC2',
            padding: isLandscape ? '28px 36px' : '48px 44px',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid #D6CFC2',
              paddingBottom: isLandscape ? '14px' : '24px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '14px',
                  height: '14px',
                  borderRadius: '999px',
                  backgroundColor: '#8B2621',
                }}
              />
              <span style={{ fontSize: isLandscape ? 16 : 20, color: '#4A463F' }}>
                {siteHost}
              </span>
            </div>
            <span style={{ fontSize: isLandscape ? 18 : 22, color: '#4A463F' }}>
              {headerLabel}
            </span>
          </div>

          {/* Main Content */}
          <div
            style={{
              display: 'flex',
              flexDirection: isLandscape ? 'row' : 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              flex: 1,
              gap: isLandscape ? '28px' : '32px',
              paddingTop: isLandscape ? '12px' : '24px',
              paddingBottom: isLandscape ? '12px' : '24px',
            }}
          >
            {isLandscape && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <OgRadarSvg result={result} size={340} />
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: isLandscape ? 'flex-end' : 'center',
                textAlign: isLandscape ? 'right' : 'center',
                gap: isLandscape ? '12px' : '20px',
                flex: 1,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  backgroundColor: '#141413',
                  color: '#F5F1E8',
                  padding: isLandscape ? '8px 20px' : '12px 28px',
                  fontSize: isLandscape ? 24 : 34,
                  fontWeight: 700,
                }}
              >
                {matchLabel}
              </div>

              <div
                style={{
                  fontSize: isLandscape ? 52 : 76,
                  fontWeight: 900,
                  lineHeight: 1.2,
                  color: '#141413',
                }}
              >
                {primaryName}
              </div>

              <div
                style={{
                  display: 'flex',
                  fontSize: isLandscape ? 18 : 24,
                  color: '#4A463F',
                }}
              >
                {`${result.primary.character.name_en} • ${result.primary.character.mbti} • ${result.primary.character.enneagram}`}
              </div>

              {!isLandscape && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: format === 'story' ? '24px' : '8px',
                  }}
                >
                  <OgRadarSvg result={result} size={format === 'story' ? 520 : 420} />
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isLandscape ? 'flex-end' : 'center',
                  gap: '8px',
                  marginTop: '8px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    border: '1px solid #8B2621',
                    backgroundColor: 'rgba(139, 38, 33, 0.08)',
                    color: '#8B2621',
                    padding: isLandscape ? '6px 14px' : '10px 22px',
                    fontSize: isLandscape ? 18 : 26,
                    fontWeight: 700,
                  }}
                >
                  {shadowLabel}
                </div>
                <span style={{ fontSize: isLandscape ? 16 : 22, color: '#4A463F' }}>
                  {secondaryLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              borderTop: '1px solid #D6CFC2',
              paddingTop: isLandscape ? '12px' : '20px',
              fontSize: isLandscape ? 14 : 18,
              color: '#4A463F',
            }}
          >
            <span>Unofficial Psychometric & Habit Companion</span>
          </div>
        </div>
      </div>
    ),
    {
      width,
      height,
      fonts: [
        {
          name: 'Estedad',
          data: regular,
          weight: 400,
          style: 'normal',
        },
        {
          name: 'Estedad',
          data: bold,
          weight: 700,
          style: 'normal',
        },
        {
          name: 'Estedad',
          data: black,
          weight: 900,
          style: 'normal',
        },
      ],
    }
  );
}
