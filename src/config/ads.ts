/**
 * 광고 설정. 앱인토스 콘솔에서 발급받은 광고 그룹 ID로 바꿔주세요.
 * 'YOUR_'로 시작하는 값이면 실제 광고 대신 자리표시 박스가 보여요.
 *
 * 전면 광고 테스트 ID(ait-ad-test-interstitial-id)는 앱인토스 광고 문서에 안내된 값이에요.
 * 운영 ID로 테스트하면 제재 대상이 될 수 있으니 출시 전까지는 테스트 ID를 쓰세요.
 */
export const AD_CONFIG = {
  banner: {
    /** 홈: 부류별 요약 카드 바로 아래 */
    homeTop: 'YOUR_BANNER_AD_GROUP_ID_HOME_TOP',
    /** 홈: 관심 품목 목록 다음, 하단 안내 위 */
    homeBottom: 'YOUR_BANNER_AD_GROUP_ID_HOME_BOTTOM',
    /** 가격 추이 탭: 품목 목록 중간 */
    trendList: 'YOUR_BANNER_AD_GROUP_ID_TREND',
    /** 지역 비교 탭: 순위 목록 중간 */
    regionList: 'YOUR_BANNER_AD_GROUP_ID_REGION',
    /** 품목 상세: 차트와 지역별 가격 사이 */
    itemDetail: 'YOUR_BANNER_AD_GROUP_ID_ITEM',
  },
  interstitial: {
    adGroupId: 'ait-ad-test-interstitial-id',
    /** 품목 상세를 N번 열 때마다 1번 노출 */
    everyNthItemOpen: 3,
    /** 전면 광고 사이 최소 간격 */
    minIntervalMs: 90_000,
  },
  /** 목록형 화면에서 몇 개 항목마다 배너를 끼울지 */
  listBannerAfter: 6,
};
