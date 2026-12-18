/**
 * 광고 설정. 앱인토스 콘솔에서 발급받은 광고 그룹 ID로 바꿔주세요.
 * 'YOUR_'로 시작하는 값이면 실제 광고 대신 자리표시 박스가 보여요.
 * 광고를 불러오지 못하면(정책상 차단·재고 없음·오류·응답 없음) 광고 자리를 접고 화면은 그대로 보여줘요.
 *
 * 전면 광고 테스트 ID(ait-ad-test-interstitial-id)는 앱인토스 광고 문서에 안내된 값이에요.
 * 운영 ID로 테스트하면 제재 대상이 될 수 있으니 출시 전까지는 테스트 ID를 쓰세요.
 */
export const AD_CONFIG = {
  banner: {
    /** 홈: 부류별 요약 카드 바로 아래 */
    homeTop: 'ait.v2.live.15fde92046e04246',
    /** 홈: 관심 품목 목록 다음, 하단 안내 위 */
    homeBottom: 'ait.v2.live.f5451130e4dc400e',
    /** 가격 추이 탭: 품목 목록 중간 */
    trendList: 'ait.v2.live.df6cedc7859e4353',
    /** 지역 비교 탭: 순위 목록 중간 */
    regionList: 'ait.v2.live.762e52588a424365',
    /** 품목 상세: 차트와 지역별 가격 사이 */
    itemDetail: 'ait.v2.live.bcac9135bd374716',
  },
  interstitial: {
    /** 전면 광고 사용 여부. false면 불러오지도 띄우지도 않아요. 다시 켜려면 true로 바꾸고 다시 빌드·검수 */
    enabled: false,
    adGroupId: 'ait.v2.live.279c82b217ec4120',
    /** 품목 상세를 N번 열 때마다 1번 노출 */
    everyNthItemOpen: 5,
    /** 전면 광고 사이 최소 간격 */
    minIntervalMs: 180_000,
  },
  /** 목록형 화면에서 몇 개 항목마다 배너를 끼울지 */
  listBannerAfter: 6,
};
