import { BRAND } from '../config/brand';

/**
 * 좌측 상단 로고: 장바구니 아이콘 + 한글 이름 + 오르락내리락 화살표(▲ 오름 빨강, ▼ 내림 파랑).
 * 화살표 색은 앱의 가격 상승·하락 색과 같아요. 이름·아이콘은 src/config/brand.ts에서 바꿔요.
 */
export function BrandMark({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const icon = size === 'lg' ? 44 : 26;
  return (
    <span className={`brand-mark ${size}`} aria-label={`${BRAND.appName} ${BRAND.englishName}`} role="img">
      <img src={BRAND.logoUrl} alt="" width={icon} height={icon} />
      <span className="brand-word">
        <span className="brand-name">{BRAND.appName}</span>
        <svg className="brand-updown" viewBox="0 0 8 16" aria-hidden>
          <path d="M4 0.5 7.5 6.5H0.5Z" fill="var(--up)" />
          <path d="M4 15.5 0.5 9.5H7.5Z" fill="var(--down)" />
        </svg>
      </span>
    </span>
  );
}
