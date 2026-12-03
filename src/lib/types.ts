export interface Item {
  id: string;
  category: string;
  name: string;
  variety: string;
  grade: string;
  unit: string;
}

export interface PriceData {
  isMock: boolean;
  /** 실제 데이터가 하나도 없어 조회할 수 없는 상태 */
  unavailable?: boolean;
  /** 가장 최근 수집이 실패한 시각. 있으면 지난 데이터를 보여주는 중이에요. */
  collectFailedAt?: string;
  source: string;
  updatedAt: string;
  /** YYYY-MM-DD, 오름차순 */
  dates: string[];
  items: Item[];
  /** series[시군구코드][품목코드] = dates와 같은 길이의 일별 평균가격 */
  series: Record<string, Record<string, (number | null)[]>>;
}

/** 사용자가 고르는 보기 기준 */
export type ViewMode = 'region' | 'nearby' | 'lowest';

export interface Prefs {
  /** 관심 지역: 가격을 조회하는 기준 */
  region: string;
  categories: string[];
  mode: ViewMode;
  /** 우리 동네: 위치나 직접 선택으로 정한, 데이터가 있는 지역 코드. 없으면 비교 기능을 쓸 수 없어요. */
  home?: string;
  /** 가격 정보에 우리 동네와의 차이를 보여줄지 */
  compareHome?: boolean;
}
