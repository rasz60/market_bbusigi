import { BRAND } from '../config/brand';
import { DataNotice, MODE_LABEL } from '../components/Common';
import { Icon } from '../components/Icon';
import { MyItemsCard } from '../components/UserItems';
import type { ItemStat } from '../lib/compute';
import type { PriceTarget } from '../lib/targets';
import { CategoryPicker, ModePicker, RegionPicker } from '../components/PrefsFields';
import { categoryOf, regionName } from '../lib/data';
import type { PriceData, Prefs } from '../lib/types';

export function Settings({ data, prefs, onChange, noData, favoriteStats, targetRows, onOpenItem, onRemoveFavorite, onRemoveTarget }: {
  data: PriceData;
  prefs: Prefs;
  onChange: (p: Prefs) => void;
  noData: Set<string>;
  favoriteStats: ItemStat[];
  targetRows: { stat: ItemStat; target: PriceTarget; reached: boolean }[];
  onOpenItem: (s: ItemStat) => void;
  onRemoveFavorite: (id: string) => void;
  onRemoveTarget: (id: string) => void;
}) {
  return (
    <div className="screen">
      <h1 className="screen-title">설정</h1>

      <section className="card summary-card">
        <div><small>관심 지역</small><b>{regionName(prefs.region)}</b></div>
        <div><small>관심 품목</small><b>{prefs.categories.map((c) => categoryOf(c)?.name).join('·')}</b></div>
        <div><small>가격 기준</small><b>{MODE_LABEL[prefs.mode]}</b></div>
        <p className="saved-note"><Icon name="check" size={14} stroke={3} /> 바꾸면 바로 저장되고 모든 화면에 반영돼요. 설정은 이 기기에 저장돼요.</p>
      </section>

      <MyItemsCard
        favoriteStats={favoriteStats}
        targetRows={targetRows}
        onOpen={onOpenItem}
        onRemoveFavorite={onRemoveFavorite}
        onRemoveTarget={onRemoveTarget}
      />

      <section className="card">
        <h2 className="card-title">관심 지역</h2>
        <RegionPicker value={prefs.region} noData={noData} onChange={(region) => onChange({ ...prefs, region })} />
      </section>

      <section className="card">
        <h2 className="card-title">관심 품목</h2>
        <CategoryPicker
          value={prefs.categories}
          onChange={(categories) => categories.length > 0 && onChange({ ...prefs, categories })}
        />
        <p className="caption">최소 1개는 선택해야 해요.</p>
      </section>

      <section className="card">
        <h2 className="card-title">가격 정보 기준</h2>
        <ModePicker prefs={prefs} onChange={(mode) => onChange({ ...prefs, mode })} />
      </section>

      <section className="card about">
        <h2 className="card-title">{BRAND.appName} 정보</h2>
        <p>데이터 출처: {data.source}</p>
        <p>데이터 갱신: {new Date(data.updatedAt).toLocaleString('ko-KR')}</p>
      </section>
      <DataNotice data={data} />
    </div>
  );
}
