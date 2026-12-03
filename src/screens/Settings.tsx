import { BRAND } from '../config/brand';
import { DataNotice, MODE_LABEL } from '../components/Common';
import { Icon } from '../components/Icon';
import { MyItemsCard } from '../components/UserItems';
import { HomeLocator, Switch } from '../components/HomeFields';
import type { ItemStat } from '../lib/compute';
import type { PriceTarget } from '../lib/targets';
import { CategoryPicker, ModePicker, RegionPicker } from '../components/PrefsFields';
import { categoryOf, regionName } from '../lib/data';
import type { PriceData, Prefs } from '../lib/types';

export function Settings({ data, prefs, onChange, noData, favoriteStats, targetRows, onOpenItem, onRemoveFavorite, onRemoveTarget, push }: {
  data: PriceData;
  prefs: Prefs;
  onChange: (p: Prefs) => void;
  noData: Set<string>;
  favoriteStats: ItemStat[];
  targetRows: { stat: ItemStat; target: PriceTarget; price: number | null; reached: boolean }[];
  onOpenItem: (s: ItemStat) => void;
  onRemoveFavorite: (id: string) => void;
  onRemoveTarget: (id: string) => void;
  push: { available: boolean; enabled: boolean; setEnabled: (on: boolean) => Promise<boolean> };
}) {
  return (
    <div className="screen">
      <h1 className="screen-title">설정</h1>

      <section className="card summary-card">
        <div><small>관심 지역</small><b>{regionName(prefs.region)}</b></div>
        <div><small>관심 품목</small><b>{prefs.categories.map((c) => categoryOf(c)?.name).join('·')}</b></div>
        <div><small>가격 기준</small><b>{MODE_LABEL[prefs.mode]}</b></div>
        <div><small>우리 동네</small><b>{prefs.home ? regionName(prefs.home) : '미설정'}</b></div>
        <p className="saved-note"><Icon name="check" size={14} stroke={3} /> 바꾸면 바로 저장되고 모든 화면에 반영돼요. 설정은 이 기기에 저장돼요.</p>
      </section>

      <MyItemsCard
        favoriteStats={favoriteStats}
        targetRows={targetRows}
        onOpen={onOpenItem}
        onRemoveFavorite={onRemoveFavorite}
        onRemoveTarget={onRemoveTarget}
        pushRow={
          <div className="switch-row">
            <span>
              <b>토스 알림으로 받기</b>
              <small>
                {push.available
                  ? push.enabled
                    ? '희망가에 도달하면 토스 알림으로 알려드려요. 끄면 서버에 저장된 희망가도 지워요.'
                    : '켜면 앱을 열지 않아도 토스 알림으로 알려드려요.'
                  : '토스 알림은 준비 중이에요. 지금은 앱을 열면 홈에서 알려드려요.'}
              </small>
            </span>
            <Switch label="토스 알림으로 받기" on={push.enabled} disabled={!push.available} onChange={(on) => { void push.setEnabled(on); }} />
          </div>
        }
      />

      <section className="card">
        <h2 className="card-title">관심 지역</h2>
        <RegionPicker value={prefs.region} noData={noData} onChange={(region) => onChange({ ...prefs, region })} />
      </section>

      <section className="card">
        <h2 className="card-title">우리 동네</h2>
        <HomeLocator
          value={prefs.home}
          noData={noData}
          onChange={(home) => onChange({ ...prefs, home, compareHome: home ? prefs.compareHome : false })}
        />
        <div className="switch-row">
          <span>
            <b>우리 동네와 비교하기</b>
            <small>
              {!prefs.home
                ? '우리 동네를 설정해야 사용할 수 있어요.'
                : prefs.mode === 'region' && prefs.region === prefs.home
                  ? '관심 지역이 우리 동네와 같아서, 관심 지역이나 가격 기준을 바꾸면 차이가 보여요.'
                  : '가격 옆에 우리 동네 최근 조사 가격과의 차이를 보여드려요.'}
            </small>
          </span>
          <Switch
            label="우리 동네와 비교하기"
            on={!!prefs.compareHome && !!prefs.home}
            disabled={!prefs.home}
            onChange={(compareHome) => onChange({ ...prefs, compareHome })}
          />
        </div>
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
