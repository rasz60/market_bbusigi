/**
 * 앱 이름·로고·색상은 이 파일에서만 바꾸면 화면 전체에 반영돼요.
 * - 로고: public/logo.svg 파일을 교체하거나 logoUrl 경로를 바꾸세요.
 * - 앱인토스 콘솔에 등록하는 앱 ID는 apps-in-toss.config.ts의 appName이에요.
 */
export const BRAND = {
  appName: '오르락',
  /** 영어 이름 (시작 화면·접근성 라벨) */
  englishName: 'OrLuck',
  logoUrl: `${import.meta.env.BASE_URL}logo.svg`,
  primaryColor: '#3182f6',
  /** 앱 소개 문구 */
  tagline: '장보기, 운에 맡기지 말고 오르락',
};
