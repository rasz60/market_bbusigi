import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppHeader, BottomNav, DataStatusBanner, ErrorNotice, LoadingSkeleton, UnavailableNotice, type Tab,
} from './components/Common';
import { maybeShowInterstitialOnItemOpen, preloadInterstitial } from './lib/ads';
import { itemStat, type ItemStat } from './lib/compute';
import { isReached, resetRisen } from './lib/targets';
import { useUserItems } from './lib/useUserItems';
import { FAVORITE_LIMIT_MSG, useToast } from './components/UserItems';
import { loadPriceData, regionsWithoutData, sanitizePrefs } from './lib/data';
import { appStorage } from './lib/storage';
import type { PriceData, Prefs } from './lib/types';
import { Home } from './screens/Home';
import { ItemDetail } from './screens/ItemDetail';
import { Onboarding } from './screens/Onboarding';
import { Region } from './screens/Region';
import { Settings } from './screens/Settings';
import { Trend } from './screens/Trend';

/**
 * 설정은 로그인 없이 기기에 저장해요 (토스 앱 안: 앱인토스 Storage, 브라우저: localStorage).
 * 저장된 설정이 있으면 첫 화면을 건너뛰고 바로 홈으로 들어가요.
 */
const PREFS_KEY = 'prefs.v1';

type Load = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: PriceData };

export default function App() {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [prefs, setPrefs] = useState<Prefs | null | undefined>(undefined); // undefined = 저장소 확인 중
  const [tab, setTab] = useState<Tab>('home');
  const [detail, setDetail] = useState<ItemStat | null>(null);
  const user = useUserItems();
  const { toast, show } = useToast();
  const data = load.state === 'ready' ? load.data : null;

  // 관심 상품·희망가는 관심 품목군 밖의 품목일 수도 있어서 전체 품목 기준으로 계산해요.
  const statMap = useMemo(() => {
    const m = new Map<string, ItemStat>();
    if (data && prefs) for (const it of data.items) m.set(it.id, itemStat(data, prefs, it));
    return m;
  }, [data, prefs]);

  // 희망가 위로 다시 올라간 품목은 알림 상태를 초기화해요 (다시 내려오면 또 알려줘요).
  useEffect(() => {
    if (!user.ready || statMap.size === 0) return;
    const next = resetRisen(user.targets, (id) => statMap.get(id));
    if (next !== user.targets) user.replaceTargets(next);
  }, [user.ready, statMap]); // eslint-disable-line react-hooks/exhaustive-deps

  const targetHits = user.targets
    .filter((t) => !t.alerted && isReached(t, statMap.get(t.itemId)))
    .map((t) => ({ target: t, stat: statMap.get(t.itemId)! }));
  const noData = useMemo(() => regionsWithoutData(data), [data]);
  const favoriteStats = user.favorites.map((id) => statMap.get(id)).filter((s): s is ItemStat => !!s);
  const toggleFavorite = (id: string) => {
    if (!user.toggleFavorite(id)) show(FAVORITE_LIMIT_MSG);
  };

  const fetchData = useCallback(() => {
    setLoad({ state: 'loading' });
    loadPriceData()
      .then((data) => setLoad({ state: 'ready', data }))
      .catch(() => setLoad({ state: 'error' }));
  }, []);

  useEffect(() => {
    fetchData();
    appStorage
      .get(PREFS_KEY)
      .then((v) => {
        try {
          setPrefs(v ? sanitizePrefs(JSON.parse(v)) : null);
        } catch {
          setPrefs(null);
        }
      })
      .catch(() => setPrefs(null));
    preloadInterstitial();
  }, [fetchData]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, detail]);

  const savePrefs = (p: Prefs) => {
    setPrefs(p);
    setDetail(null);
    appStorage.set(PREFS_KEY, JSON.stringify(p));
  };

  const openItem = (s: ItemStat) => {
    setDetail(s);
    if (targetHits.some((h) => h.stat.item.id === s.item.id)) user.ackTargets([s.item.id]);
    maybeShowInterstitialOnItemOpen();
  };

  if (prefs === undefined) return <LoadingSkeleton />;
  if (prefs === null) return <Onboarding onDone={savePrefs} noData={noData} />;
  if (load.state === 'loading') return <LoadingSkeleton />;
  if (load.state === 'error') return <ErrorNotice onRetry={fetchData} />;

  if (!data) return <LoadingSkeleton />;
  if (data.unavailable || data.dates.length === 0 || data.items.length === 0) return <UnavailableNotice onRetry={fetchData} />;

  if (detail) {
    return (
      <div className="app">
        <DataStatusBanner data={data} />
        <ItemDetail
          data={data}
          prefs={prefs}
          stat={statMap.get(detail.item.id) ?? detail}
          favorite={user.isFavorite(detail.item.id)}
          onToggleFavorite={() => toggleFavorite(detail.item.id)}
          target={user.targetOf(detail.item.id)}
          onSaveTarget={(price) => user.setTarget(detail.item.id, price)}
          onRemoveTarget={() => user.removeTarget(detail.item.id)}
          onClose={() => setDetail(null)}
        />
        {toast}
      </div>
    );
  }

  return (
    <div className="app">
      <DataStatusBanner data={data} />
      <AppHeader prefs={prefs} onRegionClick={() => setTab('settings')} onSettingsClick={() => setTab('settings')} />
      <main>
        {tab === 'home' && (
          <Home
            data={data}
            prefs={prefs}
            onOpenItem={openItem}
            onGo={setTab}
            favoriteStats={favoriteStats}
            targetHits={targetHits}
            onAckTargets={() => user.ackTargets(targetHits.map((h) => h.target.itemId))}
            onSwitchMode={(mode) => savePrefs({ ...prefs, mode })}
          />
        )}
        {tab === 'trend' && (
          <Trend data={data} prefs={prefs} onOpenItem={openItem} favoriteStats={favoriteStats} isFavorite={user.isFavorite} />
        )}
        {tab === 'region' && <Region data={data} prefs={prefs} />}
        {tab === 'settings' && (
          <Settings
            data={data}
            prefs={prefs}
            onChange={savePrefs}
            noData={noData}
            favoriteStats={favoriteStats}
            targetRows={user.targets
              .map((t) => ({ target: t, stat: statMap.get(t.itemId)!, reached: isReached(t, statMap.get(t.itemId)) }))
              .filter((r) => r.stat)}
            onOpenItem={openItem}
            onRemoveFavorite={(id) => user.toggleFavorite(id)}
            onRemoveTarget={user.removeTarget}
          />
        )}
      </main>
      <BottomNav tab={tab} onChange={setTab} />
      {toast}
    </div>
  );
}
