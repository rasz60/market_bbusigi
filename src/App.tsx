import { useEffect, useState } from 'react';
import { AppHeader, BottomNav, MockNotice, type Tab } from './components/Common';
import { preloadInterstitial, maybeShowInterstitialOnItemOpen } from './lib/ads';
import type { ItemStat } from './lib/compute';
import { loadPriceData } from './lib/data';
import { appStorage } from './lib/storage';
import type { PriceData, Prefs } from './lib/types';
import { Home } from './screens/Home';
import { ItemDetail } from './screens/ItemDetail';
import { Onboarding } from './screens/Onboarding';
import { Region } from './screens/Region';
import { Settings } from './screens/Settings';
import { Trend } from './screens/Trend';

const PREFS_KEY = 'prefs.v1';

export default function App() {
  const [data, setData] = useState<PriceData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<Prefs | null | undefined>(undefined); // undefined = 불러오는 중
  const [tab, setTab] = useState<Tab>('home');
  const [detail, setDetail] = useState<ItemStat | null>(null);

  useEffect(() => {
    loadPriceData().then(setData).catch((e) => setError(String(e.message ?? e)));
    appStorage.get(PREFS_KEY).then((v) => setPrefs(v ? (JSON.parse(v) as Prefs) : null));
    preloadInterstitial();
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, detail]);

  const savePrefs = (p: Prefs) => {
    setPrefs(p);
    appStorage.set(PREFS_KEY, JSON.stringify(p));
  };

  const openItem = (s: ItemStat) => {
    setDetail(s);
    maybeShowInterstitialOnItemOpen();
  };

  if (prefs === undefined) return <div className="loading">불러오는 중…</div>;
  if (prefs === null) return <Onboarding onDone={savePrefs} />;
  if (error) return <div className="loading">{error}<br /><button onClick={() => location.reload()}>다시 시도</button></div>;
  if (!data) return <div className="loading">물가 정보를 불러오는 중…</div>;
  if (data.dates.length === 0 || data.items.length === 0)
    return <div className="loading">아직 가격 정보가 준비되지 않았어요.<br />잠시 후 다시 확인해 주세요.</div>;

  if (detail) {
    return (
      <div className="app">
        <MockNotice data={data} />
        <ItemDetail data={data} prefs={prefs} stat={detail} onClose={() => setDetail(null)} />
      </div>
    );
  }

  return (
    <div className="app">
      <MockNotice data={data} />
      <AppHeader prefs={prefs} onScopeClick={() => setTab('settings')} />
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
