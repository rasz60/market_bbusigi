/**
 * 앱 이름·로고·색상은 이 파일에서만 바꾸면 화면 전체에 반영돼요.
 * - 로고: public/logo.svg(정사각 아이콘), public/brand/wordmark-*.svg(가로형 로고)를 교체하세요.
 *   원본과 콘솔 등록용 PNG는 저장소의 brand/ 폴더에 있어요.
 * - 앱인토스 콘솔에 등록하는 앱 ID는 apps-in-toss.config.ts의 appName이에요.
 */
export const BRAND = {
  appName: '오르락',
  /** 영어 이름 (시작 화면·접근성 라벨) */
  englishName: 'OrLuck',
  logoUrl: `${import.meta.env.BASE_URL}logo.svg`,
  /** 좌측 상단 가로형 로고 (영문) */
  wordmarkUrl: `${import.meta.env.BASE_URL}brand/wordmark-en.svg`,
  /** 시작 화면 가로형 로고 (한글) */
  wordmarkKoUrl: `${import.meta.env.BASE_URL}brand/wordmark-ko.svg`,
  primaryColor: '#3182f6',
  /** 앱 소개 문구 */
  tagline: '장보기, 운에 맡기지 말고 오르락',
};
