import { BRAND } from '../config/brand';
import { DataNotice } from '../components/Common';
import { CategoryPicker, ModePicker, RegionPicker } from '../components/PrefsFields';
import type { PriceData, Prefs } from '../lib/types';

export function Settings({ data, prefs, onChange }: { data: PriceData; prefs: Prefs; onChange: (p: Prefs) => void }) {
  return (
    <div className="screen">
      <h1 className="screen-title">설정</h1>
      <p className="screen-sub">바꾼 내용은 바로 저장되고 모든 화면에 적용돼요.</p>

      <section className="card">
        <h2>보기 기준</h2>
        <ModePicker prefs={prefs} onChange={(mode) => onChange({ ...prefs, mode })} />
      </section>

      <section className="card">
        <h2>관심 품목</h2>
        <CategoryPicker
          value={prefs.categories}
          onChange={(categories) => categories.length > 0 && onChange({ ...prefs, categories })}
        />
        <p className="caption">최소 1개는 선택해야 해요.</p>
      </section>

      <section className="card">
        <h2>관심 지역</h2>
        <RegionPicker value={prefs.region} onChange={(region) => onChange({ ...prefs, region })} />
      </section>

      <section className="card about">
        <h2>{BRAND.appName} 정보</h2>
        <p>데이터 출처: {data.source}</p>
        <p>데이터 갱신: {new Date(data.updatedAt).toLocaleString('ko-KR')}</p>
      </section>
      <DataNotice data={data} />
    </div>
  );
}
