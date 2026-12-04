import { BRAND } from '../config/brand';

/**
 * 가로형 로고 (심볼 + 이름). 글자는 SVG 안에 도형으로 들어 있어서 폰트 없이도 같은 모양으로 보여요.
 * - sm: 좌측 상단 헤더 (영문 OrLuck)
 * - lg: 시작 화면 (한글 오르락)
 * 로고 파일은 src/config/brand.ts의 경로에서 바꿔요.
 */
export function BrandMark({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const src = size === 'lg' ? BRAND.wordmarkKoUrl : BRAND.wordmarkUrl;
  return <img className={`brand-mark ${size}`} src={src} alt={`${BRAND.appName} ${BRAND.englishName}`} />;
}
