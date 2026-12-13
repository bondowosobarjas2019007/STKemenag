import React, { useState } from 'react';

export type LogoSvgProps = {
  className?: string;
};

/**
 * Fallback vektor SVG identik untuk Logo Resmi Kementerian Agama RI
 * (Perisai segilima hijau tua berbingkai emas, bintang, kapas, padi, kitab kuning di atas rehal, pita IKHLAS BERAMAL)
 */
export function LogoKemenagSvg({ className = 'w-12 h-12' }: LogoSvgProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Logo Kementerian Agama Republik Indonesia"
    >
      <defs>
        <linearGradient id="kmgGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="50%" stopColor="#EAB308" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
        <linearGradient id="kmgGreen" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0D6E32" />
          <stop offset="100%" stopColor="#064E22" />
        </linearGradient>
      </defs>
      {/* Perisai Segilima Emas & Hijau Tua */}
      <polygon
        points="100,8 190,66 156,184 44,184 10,66"
        fill="url(#kmgGold)"
        stroke="#1E293B"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <polygon
        points="100,17 180,70 149,175 51,175 20,70"
        fill="url(#kmgGreen)"
        stroke="#FEF08A"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Bintang Kuning */}
      <polygon
        points="100,32 104.5,45 118,45 107,53 111.5,66 100,58 88.5,66 93,53 82,45 95.5,45"
        fill="#FACC15"
      />
      {/* Kapas (Kiri) */}
      <path
        d="M84,145 C52,135 42,100 54,70 C60,55 72,48 80,45"
        fill="none"
        stroke="#DCFCE7"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {[
        [75, 50],
        [63, 60],
        [56, 73],
        [53, 88],
        [54, 103],
        [60, 118],
        [70, 132],
      ].map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy} r="5.5" fill="#FFFFFF" stroke="#166534" strokeWidth="1" />
          <circle cx={cx - 2} cy={cy - 2} r="2.2" fill="#F0FDF4" />
        </g>
      ))}
      {/* Padi (Kanan) */}
      <path
        d="M116,145 C148,135 158,100 146,70 C140,55 128,48 120,45"
        fill="none"
        stroke="#FACC15"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {[
        [125, 50, -35],
        [137, 60, -25],
        [144, 73, -15],
        [147, 88, 0],
        [146, 103, 15],
        [140, 118, 28],
        [130, 132, 42],
      ].map(([cx, cy, rot], idx) => (
        <ellipse
          key={idx}
          cx={cx}
          cy={cy}
          rx="4.2"
          ry="7.5"
          transform={`rotate(${rot} ${cx} ${cy})`}
          fill="#FACC15"
          stroke="#854D0E"
          strokeWidth="0.9"
        />
      ))}
      {/* Rehal Hitam-Putih */}
      <polygon points="75,112 125,138 119,143 69,117" fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.5" />
      <polygon points="125,112 75,138 81,143 131,117" fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.5" />
      {/* Kitab Kuning Terbuka */}
      <path
        d="M68,84 Q84,78 100,86 Q116,78 132,84 L132,115 Q116,109 100,117 Q84,109 68,115 Z"
        fill="#FACC15"
        stroke="#713F12"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <line x1="100" y1="86" x2="100" y2="117" stroke="#713F12" strokeWidth="1.5" />
      <line x1="74" y1="92" x2="94" y2="92" stroke="#854D0E" strokeWidth="1.2" />
      <line x1="74" y1="99" x2="94" y2="99" stroke="#854D0E" strokeWidth="1.2" />
      <line x1="106" y1="92" x2="126" y2="92" stroke="#854D0E" strokeWidth="1.2" />
      <line x1="106" y1="99" x2="126" y2="99" stroke="#854D0E" strokeWidth="1.2" />
      {/* Pita IKHLAS BERAMAL */}
      <path
        d="M44,142 Q100,164 156,142 L162,158 Q100,180 38,158 Z"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="1.5"
      />
      <text
        x="100"
        y="163"
        textAnchor="middle"
        fontSize="11"
        fontWeight="900"
        fontFamily="Arial, sans-serif"
        fill="#0F172A"
        letterSpacing="0.8"
      >
        IKHLAS BERAMAL
      </text>
    </svg>
  );
}

/**
 * Fallback vektor SVG identik untuk Logo Kemenag Berdampak
 * (Ikon garis melengkung & batang biru #1A75B8 + emas #D69728 di kiri, teks Kemenag biru & Berdampak emas)
 */
export function LogoKemenagBerdampakSvg({ className = 'h-12 w-auto' }: LogoSvgProps) {
  return (
    <svg
      viewBox="0 0 360 112"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Logo Kemenag Berdampak"
    >
      <defs>
        <linearGradient id="kbBlue" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2185D0" />
          <stop offset="100%" stopColor="#145A94" />
        </linearGradient>
        <linearGradient id="kbGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EBB038" />
          <stop offset="100%" stopColor="#C48216" />
        </linearGradient>
      </defs>
      {/* Ikon Garis Melengkung & Batang Dinamis di Kiri */}
      <g transform="translate(10, 12)">
        {/* Lengkung Biru Luar */}
        <path
          d="M14,70 C10,36 34,12 68,14"
          fill="none"
          stroke="url(#kbBlue)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Lengkung Emas Dalam */}
        <path
          d="M28,74 C27,50 44,32 70,32"
          fill="none"
          stroke="url(#kbGold)"
          strokeWidth="8.5"
          strokeLinecap="round"
        />
        {/* 3 Batang Meningkat */}
        <rect x="44" y="54" width="10" height="28" rx="5" fill="#1A75B8" />
        <rect x="60" y="40" width="10" height="42" rx="5" fill="#D69728" />
        <rect x="76" y="24" width="10" height="58" rx="5" fill="#1A75B8" />
        {/* Titik Bintang Puncak Emas */}
        <circle cx="81" cy="14" r="6" fill="#D69728" />
      </g>
      {/* Teks Kemenag Berdampak */}
      <text
        x="112"
        y="53"
        fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
        fontSize="36"
        fontWeight="800"
        fill="#1A75B8"
        letterSpacing="-0.5"
      >
        Kemenag
      </text>
      <text
        x="112"
        y="91"
        fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
        fontSize="33"
        fontWeight="800"
        fill="#D69728"
        letterSpacing="-0.3"
      >
        Berdampak
      </text>
    </svg>
  );
}

/**
 * Fallback vektor SVG identik untuk Logo BERSINAR Kemenag Jember
 * (Lingkaran ganda emas bertuliskan Kantor Kementerian Agama Kabupaten Jember & akronim BERSINAR, 8 kelopak B-E-R-S-I-N-A-R, lambang Kemenag di tengah)
 */
export function LogoBersinarSvg({ className = 'w-14 h-14' }: LogoSvgProps) {
  const petals = [
    { letter: 'B', color: '#059669', angle: -90 },
    { letter: 'E', color: '#0284C7', angle: -45 },
    { letter: 'R', color: '#D97706', angle: 0 },
    { letter: 'S', color: '#E11D48', angle: 45 },
    { letter: 'I', color: '#7C3AED', angle: 90 },
    { letter: 'N', color: '#0D9488', angle: 135 },
    { letter: 'A', color: '#2563EB', angle: 180 },
    { letter: 'R', color: '#CA8A04', angle: 225 },
  ];

  return (
    <svg
      viewBox="0 0 320 320"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Logo BERSINAR Kantor Kementerian Agama Kabupaten Jember"
    >
      <defs>
        <linearGradient id="brsGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="50%" stopColor="#D69728" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <path id="brsTopArc" d="M 40,160 A 120,120 0 1,1 280,160" />
        <path id="brsBottomArc" d="M 32,162 A 128,128 0 0,0 288,162" />
      </defs>

      {/* Lingkaran Putih Dasar */}
      <circle cx="160" cy="160" r="154" fill="#FFFFFF" />
      {/* Lingkaran Ganda Emas */}
      <circle cx="160" cy="160" r="149" fill="none" stroke="url(#brsGold)" strokeWidth="6" />
      <circle cx="160" cy="160" r="140" fill="none" stroke="#92400E" strokeWidth="1.5" />
      <circle cx="160" cy="160" r="102" fill="#FFFBEB" stroke="url(#brsGold)" strokeWidth="4" />

      {/* Teks Melingkar Atas */}
      <text
        fontFamily="Arial, sans-serif"
        fontSize="12.5"
        fontWeight="800"
        fill="#065F46"
        letterSpacing="0.8"
      >
        <textPath href="#brsTopArc" startOffset="50%" textAnchor="middle">
          KANTOR KEMENTERIAN AGAMA KABUPATEN JEMBER
        </textPath>
      </text>

      {/* Teks Melingkar Bawah */}
      <text
        fontFamily="Arial, sans-serif"
        fontSize="9.3"
        fontWeight="700"
        fill="#92400E"
        letterSpacing="0.4"
      >
        <textPath href="#brsBottomArc" startOffset="50%" textAnchor="middle">
          BERSIH MELAYANI, SANTUN, INOVATIF, AKUNTABEL, DAN RAMAH
        </textPath>
      </text>

      {/* 8 Kelopak Warna-warni B-E-R-S-I-N-A-R */}
      {petals.map((item, idx) => {
        const rad = (item.angle * Math.PI) / 180;
        const px = 160 + Math.cos(rad) * 69;
        const py = 160 + Math.sin(rad) * 69;
        return (
          <g key={idx}>
            <circle
              cx={px}
              cy={py}
              r="21"
              fill={item.color}
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
            <text
              x={px}
              y={py + 6}
              textAnchor="middle"
              fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
              fontSize="18"
              fontWeight="900"
              fill="#FFFFFF"
            >
              {item.letter}
            </text>
          </g>
        );
      })}

      {/* Lambang Kemenag di Tengah */}
      <circle cx="160" cy="160" r="42" fill="#FFFFFF" stroke="#D69728" strokeWidth="3" />
      <g transform="translate(124, 124) scale(0.36)">
        <polygon points="100,8 190,66 156,184 44,184 10,66" fill="#EAB308" stroke="#1E293B" strokeWidth="3" />
        <polygon points="100,18 178,71 148,173 52,173 22,71" fill="#0D6E32" />
        <polygon
          points="100,34 105,47 119,47 108,55 112,68 100,60 88,68 92,55 81,47 95,47"
          fill="#FACC15"
        />
        <path
          d="M68,84 Q84,78 100,86 Q116,78 132,84 L132,115 Q116,109 100,117 Q84,109 68,115 Z"
          fill="#FACC15"
        />
        <path d="M44,142 Q100,164 156,142 L162,158 Q100,180 38,158 Z" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

/**
 * Fallback vektor SVG identik untuk Logo Utama Aplikasi STKEMENAG
 * (Monogram pita S 3D emas-oranye-merah, huruf T vertikal hijau-biru, 6 garis kecepatan kiri, amplop hijau-biru meluncur kanan atas)
 */
export function LogoStKemenagSvg({ className = 'w-11 h-11' }: LogoSvgProps) {
  return (
    <svg
      viewBox="0 0 260 240"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Logo Aplikasi STKEMENAG"
    >
      <defs>
        <linearGradient id="stkRibbonS" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FACC15" />
          <stop offset="48%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
        <linearGradient id="stkRibbonSHighlight" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="stkGreenBlue" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="50%" stopColor="#0D9488" />
          <stop offset="100%" stopColor="#1A75B8" />
        </linearGradient>
        <linearGradient id="stkSpeedLine" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1A75B8" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* 6 Garis Kecepatan Horisontal Berujung Bulat di Kiri */}
      {[
        { x: 14, w: 46, y: 70 },
        { x: 6, w: 46, y: 88 },
        { x: 18, w: 42, y: 106 },
        { x: 8, w: 48, y: 124 },
        { x: 16, w: 46, y: 142 },
        { x: 10, w: 50, y: 160 },
      ].map((bar, i) => (
        <rect
          key={i}
          x={bar.x}
          y={bar.y}
          width={bar.w}
          height="8.5"
          rx="4.25"
          fill="url(#stkSpeedLine)"
        />
      ))}

      {/* Huruf T Vertikal Hijau-Biru (Batang & Kepala Palang) */}
      <rect
        x="136"
        y="66"
        width="82"
        height="26"
        rx="13"
        fill="url(#stkGreenBlue)"
      />
      <rect
        x="164"
        y="68"
        width="28"
        height="132"
        rx="14"
        fill="url(#stkGreenBlue)"
      />
      {/* Highlight tepi pada T */}
      <rect
        x="169"
        y="78"
        width="7"
        height="112"
        rx="3.5"
        fill="#FFFFFF"
        fillOpacity="0.22"
      />

      {/* Monogram Pita Huruf S Tebal 3D Emas-Oranye-Merah */}
      {/* Bayangan lipatan belakang */}
      <path
        d="M162,68 C128,52 92,62 86,92 C81,116 104,129 128,136 C148,142 158,152 154,168 C149,186 118,194 88,180"
        fill="none"
        stroke="#991B1B"
        strokeWidth="34"
        strokeLinecap="round"
        opacity="0.35"
        transform="translate(3, 5)"
      />
      <path
        d="M162,66 C128,50 92,60 86,90 C81,114 104,127 128,134 C148,140 158,150 154,166 C149,184 118,192 88,178"
        fill="none"
        stroke="url(#stkRibbonS)"
        strokeWidth="32"
        strokeLinecap="round"
      />
      {/* Garis lipatan 3D atas S */}
      <path
        d="M160,65 C130,52 98,60 92,85"
        fill="none"
        stroke="url(#stkRibbonSHighlight)"
        strokeWidth="12"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Amplop Surat Hijau-Biru Meluncur ke Kanan Atas */}
      <g transform="translate(192, 24) rotate(-22)">
        {/* Garis jejak gerak amplop */}
        <line x1="-18" y1="24" x2="-4" y2="24" stroke="#10B981" strokeWidth="4" strokeLinecap="round" />
        <line x1="-14" y1="34" x2="-2" y2="34" stroke="#1A75B8" strokeWidth="3.5" strokeLinecap="round" />
        {/* Badan Amplop */}
        <rect
          x="0"
          y="4"
          width="54"
          height="38"
          rx="6"
          fill="url(#stkGreenBlue)"
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />
        {/* Lipatan Tutup Amplop */}
        <polyline
          points="3,7 27,26 51,7"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="4" y1="39" x2="19" y2="23" stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.65" />
        <line x1="50" y1="39" x2="35" y2="23" stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.65" />
      </g>
    </svg>
  );
}

type SafeLogoProps = {
  src: string;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
};

/**
 * Render gambar logo dari public/images/ dengan fallback otomatis ke komponen SVG identik jika gagal dimuat.
 */
export function SafeLogoImage({ src, alt, className = '', fallback }: SafeLogoProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
