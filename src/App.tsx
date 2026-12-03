import { useCallback, useEffect, useState } from 'react';
import {
  AppHeader, BottomNav, DataStatusBanner, ErrorNotice, LoadingSkeleton, UnavailableNotice, type Tab,
} from './components/Common';
import { maybeShowInterstitialOnItemOpen, preloadInterstitial } from './lib/ads';
import type { ItemStat } from './lib/compute';
import { loadPriceData, sanitizePrefs } from './lib/data';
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
    maybeShowInterstitialOnItemOpen();
  };

  if (prefs === undefined) return <LoadingSkeleton />;
  if (prefs === null) return <Onboarding onDone={savePrefs} />;
  if (load.state === 'loading') return <LoadingSkeleton />;
  if (load.state === 'error') return <ErrorNotice onRetry={fetchData} />;

  const { data } = load;
  if (data.unavailable || data.dates.length === 0 || data.items.length === 0) return <UnavailableNotice onRetry={fetchData} />;

  if (detail) {
    return (
      <div className="app">
        <DataStatusBanner data={data} />
        <ItemDetail data={data} prefs={prefs} stat={detail} onClose={() => setDetail(null)} />
      </div>
    );
  }

  return (
    <div className="app">
      <DataStatusBanner data={data} />
      <AppHeader prefs={prefs} onRegionClick={() => setTab('settings')} onSettingsClick={() => setTab('settings')} />
      <main>
        {tab === 'home' && <Home data={data} prefs={prefs} onOpenItem={openItem} onGo={setTab} />}
        {tab === 'trend' && <Trend data={data} prefs={prefs} onOpenItem={openItem} />}
        {tab === 'region' && <Region data={data} prefs={prefs} />}
        {tab === 'settings' && <Settings data={data} prefs={prefs} onChange={savePrefs} />}
      </main>
      <BottomNav tab={tab} onChange={setTab} />
    </div>
  );
}
