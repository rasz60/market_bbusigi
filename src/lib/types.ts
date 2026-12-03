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
  region: string;
  categories: string[];
  mode: ViewMode;
}
