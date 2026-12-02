import React, { useEffect, useRef, useState } from 'react';

const PALETTES = {
  'Whole Blood': {
    code: 'WB',
    brand: 'WholeLine',
    liquidTop: '#B51722',
    liquidBottom: '#64070E',
    meniscus: '#E03440',
    cap: '#B51722',
    glow: 'rgba(181, 23, 34, 0.28)',
  },
  'Packed RBC': {
    code: 'RBC',
    brand: 'RedCell',
    liquidTop: '#E52B37',
    liquidBottom: '#980D16',
    meniscus: '#FF5C67',
    cap: '#E52B37',
    glow: 'rgba(229, 43, 55, 0.30)',
  },
  'Fresh Frozen Plasma': {
    code: 'FFP',
    brand: 'PlasmaGold',
    liquidTop: '#F5C242',
    liquidBottom: '#D78E10',
    meniscus: '#FFE082',
    cap: '#F0B429',
    glow: 'rgba(240, 180, 41, 0.28)',
  },
  Platelets: {
    code: 'PLT',
    brand: 'PlateMax',
    liquidTop: '#F3E3AC',
    liquidBottom: '#D6BF76',
    meniscus: '#FFF4CC',
    cap: '#E5CF8B',
    glow: 'rgba(214, 191, 118, 0.28)',
  },
};

function BarcodeSvg({ seed = '01' }) {
  const bars = [2, 1, 3, 1, 2, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2, 2, 1, 2, 1, 3, 1, 2];
  const offset = seed.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  let x = 0;

  return (
    <svg viewBox="0 0 88 18" className="bag-barcode" aria-hidden="true">
      {bars.map((w, idx) => {
        const width = ((w + ((offset + idx) % 2)) % 3) + 1;
        const gap = idx % 3 === 0 ? 2.4 : 1.7;
        const rect = (
          <rect key={idx} x={x} y={0} width={width} height={18} rx={0.4} fill="#1D1D1F" />
        );
        x += width + gap;
        return rect;
      })}
    </svg>
  );
}

export default function BloodBagCard({
  headline,
  subtitle,
  metaLine,
  units,
  volumeMl,
  fillPercent,
  paletteType = 'Packed RBC',
  status = 'Healthy',
  onClick,
}) {
  const theme = PALETTES[paletteType] || PALETTES['Packed RBC'];
  const clampedFill = Math.max(0, Math.min(94, fillPercent));
  const targetHeight = units > 0 ? Math.max(24, clampedFill) : 0;

  // Start at 0 on mount when units > 0 so the bottle smoothly fills up on entry,
  // and track increments so newly added units trigger the active pouring/filling pulse.
  const [displayHeight, setDisplayHeight] = useState(0);
  const [isFilling, setIsFilling] = useState(false);
  const prevUnitsRef = useRef(0);

  useEffect(() => {
    const prev = prevUnitsRef.current;
    let raf1 = null;
    let raf2 = null;
    let timer = null;

    if (units > prev) {
      setIsFilling(true);
      timer = setTimeout(() => setIsFilling(false), 2200);
    }

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setDisplayHeight(targetHeight);
      });
    });

    prevUnitsRef.current = units;
    return () => {
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      if (timer) clearTimeout(timer);
    };
  }, [units, targetHeight]);

  const statusColor =
    status === 'Critical' ? '#D70015' : status === 'Low' ? '#FF9500' : '#34C759';

  return (
    <button
      type="button"
      className={`blood-bag-card ${isFilling ? 'is-filling' : ''}`}
      onClick={onClick}
      title={`${headline} · ${units} unit(s) · ${volumeMl} mL`}
    >
      <div className="bag-visual-wrap">
        {/* Top Twin Ports */}
        <div className="bag-ports">
          <div className="bag-port">
            <span className="bag-port-cap neutral" />
            <span className="bag-port-tube" />
          </div>
          <div className="bag-port">
            <span className="bag-port-cap" style={{ background: theme.cap }} />
            <span className="bag-port-tube">
              {isFilling && (
                <span
                  className="bag-pour-stream"
                  style={{ background: theme.liquidTop }}
                />
              )}
            </span>
          </div>
        </div>

        {/* Glossy Translucent Pouch */}
        <div
          className="bag-pouch"
          style={
            isFilling
              ? { boxShadow: `0 18px 34px ${theme.glow}, 0 0 0 2px ${theme.glow}, inset 0 2px 6px rgba(255,255,255,0.95)` }
              : undefined
          }
        >
          {/* Dynamic Slowly Rising Liquid Level */}
          <div
            className="bag-liquid"
            style={{
              height: `${displayHeight}%`,
              opacity: displayHeight > 0 ? 1 : 0,
              background: `linear-gradient(180deg, ${theme.liquidTop} 0%, ${theme.liquidBottom} 100%)`,
            }}
          >
            {/* Animated Liquid Wave Surface */}
            {displayHeight > 0 && (
              <>
                <svg
                  className={`bag-wave ${isFilling ? 'active' : ''}`}
                  viewBox="0 0 240 24"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M0,12 C40,2 80,22 120,12 C160,2 200,22 240,12 L240,24 L0,24 Z"
                    fill={theme.meniscus}
                    opacity="0.55"
                  />
                </svg>
                <div className="bag-meniscus" style={{ background: theme.meniscus }} />
              </>
            )}

            {/* Subtle rising micro-bubbles during fill */}
            {isFilling && (
              <div className="bag-bubbles" aria-hidden="true">
                <span className="bag-bubble b1" />
                <span className="bag-bubble b2" />
                <span className="bag-bubble b3" />
              </div>
            )}
          </div>

          {/* Glass Specular Highlights */}
          <div className="bag-gloss-left" />
          <div className="bag-gloss-right" />

          {/* Crisp Matte White Medical Sticker Label */}
          <div className="bag-label">
            <div className="bag-label-code">{headline}</div>
            <div className="bag-label-brand">{subtitle || theme.brand}</div>
            <div className="bag-label-meta tabular">{metaLine}</div>
            <BarcodeSvg seed={headline} />
          </div>
        </div>

        {/* Bottom Eyelet Tab */}
        <div className="bag-eyelet">
          <span className="bag-eyelet-hole" />
        </div>
      </div>

      {/* Live SQLite Telemetry Pill Beneath Bag */}
      <div className="bag-footer">
        <div className="bag-footer-units tabular">
          <span className="bag-status-dot" style={{ background: statusColor }} />
          <strong>{units}</strong> {units === 1 ? 'unit' : 'units'}
        </div>
        <div className="bag-footer-vol tabular">{volumeMl.toLocaleString()} mL</div>
      </div>
    </button>
  );
}
