import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppHeader, BottomNav, DataStatusBanner, ErrorNotice, UnavailableNotice, type Tab,
} from './components/Common';
import { maybeShowInterstitialOnItemOpen, preloadInterstitial } from './lib/ads';
import { itemStat, type ItemStat } from './lib/compute';
import { isReached, resetRisen } from './lib/targets';
import { useUserItems } from './lib/useUserItems';
import { MIN_TRANSITION_MS, PageLoader, useNavigate } from './components/CartLoader';
import { PrefsEditor } from './components/PrefsEditor';
import { TUTORIAL_KEY, Tutorial } from './components/Tutorial';
import { usePush } from './lib/usePush';
import { useBack } from './lib/back';
import { FAVORITE_LIMIT_MSG, useToast } from './components/UserItems';
import { latestPrice, loadPriceData, regionsWithoutData, sanitizePrefs } from './lib/data';
import { HomeCompareContext, type HomeCompare } from './components/HomeFields';
import type { PriceTarget } from './lib/targets';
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
  const navigate = useNavigate();
  const [editingPrefs, setEditingPrefs] = useState(false);
  // 사용 방법: 처음 한 번 자동으로, 이후엔 설정·홈 유도 문구에서 열어요.
  const [tutorialSeen, setTutorialSeen] = useState<boolean | undefined>(undefined);
  const [tutorial, setTutorial] = useState<{ onlyTarget: boolean } | null>(null);
  const closePrefsEditor = useCallback(() => setEditingPrefs(false), []);
  // 첫 화면도 로딩 화면을 최소 0.5초 보여줘요.
  const [bootMinPassed, setBootMinPassed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setBootMinPassed(true), MIN_TRANSITION_MS);
    return () => clearTimeout(t);
  }, []);
  const goTab = (t: Tab) => navigate(() => { setDetail(null); setTab(t); });
  // 뒤로가기: 상세 → 홈 탭 순서로 돌아가요 (팝업·온보딩은 각 화면에서 처리해요).
  useBack(!!detail, () => navigate(() => setDetail(null)));
  useBack(!!prefs && tab !== 'home' && !detail, () => goTab('home'));
  const user = useUserItems();
  const { toast, show } = useToast();
  const push = usePush(user.targets, user.ready);
  const data = load.state === 'ready' ? load.data : null;

  // 관심 상품·희망가는 관심 품목군 밖의 품목일 수도 있어서 전체 품목 기준으로 계산해요.
  const statMap = useMemo(() => {
    const m = new Map<string, ItemStat>();
    if (data && prefs) for (const it of data.items) m.set(it.id, itemStat(data, prefs, it));
    return m;
  }, [data, prefs]);

  // 희망가는 저장한 지역의 최근 조사 가격과 비교해요.
  const targetPrice = (t: PriceTarget) => (data ? latestPrice(data, t.region, t.itemId) : null);

  useEffect(() => {
    if (!user.ready || !data || !prefs) return;
    // 지역 없이 저장된 예전 희망가는 관심 지역으로 채워요.
    let next = user.targets.some((t) => !t.region)
      ? user.targets.map((t) => (t.region ? t : { ...t, region: prefs.region }))
      : user.targets;
    // 희망가 위로 다시 올라간 품목은 알림 상태를 초기화해요 (다시 내려오면 또 알려줘요).
    next = resetRisen(next, (t) => latestPrice(data, t.region, t.itemId));
    if (next !== user.targets) user.replaceTargets(next);
  }, [user.ready, data, prefs?.region]); // eslint-disable-line react-hooks/exhaustive-deps

  const targetRows = user.targets
    .filter((t) => statMap.has(t.itemId))
    .map((t) => {
      const price = targetPrice(t);
      return { target: t, stat: statMap.get(t.itemId)!, price, reached: isReached(t, price) };
    });
  const targetHits = targetRows.filter((r) => r.reached && !r.target.alerted);

  // 우리 동네 비교: 켜져 있고, 관심 지역 기준과 우리 동네가 실제로 다를 때만 보여줘요.
  const homeCompare = useMemo<HomeCompare | null>(() => {
    if (!data || !prefs?.home || !prefs.compareHome) return null;
    if (prefs.mode === 'region' && prefs.region === prefs.home) return null;
    const home = prefs.home;
    return { home, priceOf: (id) => latestPrice(data, home, id) };
  }, [data, prefs]);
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
    appStorage.get(TUTORIAL_KEY).then((v) => setTutorialSeen(!!v)).catch(() => setTutorialSeen(false));
    preloadInterstitial();
  }, [fetchData]);

  // 처음 접속: 관심 설정을 마치고 데이터가 준비되면 사용 방법을 보여줘요.
  useEffect(() => {
    if (tutorialSeen === false && prefs && load.state === 'ready') setTutorial({ onlyTarget: false });
  }, [tutorialSeen, prefs, load.state]);

  const saveTarget = (itemId: string, price: number, region: string) => {
    const ok = user.setTarget(itemId, price, region);
    if (ok) push.askOnFirstTarget().then((agreed) => agreed && show('희망가에 도달하면 토스 알림으로도 알려드릴게요'));
    return ok;
  };
  const closeTutorial = (saved: boolean) => {
    if (!tutorial?.onlyTarget) {
      setTutorialSeen(true);
      appStorage.set(TUTORIAL_KEY, '1');
    }
    setTutorial(null);
    if (saved) show('희망가를 저장했어요. 그 가격이 되면 알려드릴게요');
  };
  const tutorialView = tutorial && data && prefs && (
    <Tutorial data={data} prefs={prefs} onlyTarget={tutorial.onlyTarget} onSaveTarget={saveTarget} onClose={closeTutorial} />
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, detail]);

  const savePrefs = (p: Prefs) => {
    setPrefs(p);
    setDetail(null);
    appStorage.set(PREFS_KEY, JSON.stringify(p));
  };

  const openItem = (s: ItemStat) => {
    navigate(() => setDetail(s));
    if (targetHits.some((h) => h.stat.item.id === s.item.id)) user.ackTargets([s.item.id]);
    maybeShowInterstitialOnItemOpen();
  };

  if (!bootMinPassed || prefs === undefined) return <PageLoader />;
  if (prefs === null) return <Onboarding onDone={(p) => navigate(() => savePrefs(p))} noData={noData} />;
  if (load.state === 'loading') return <PageLoader />;
  if (load.state === 'error') return <ErrorNotice onRetry={fetchData} />;

  if (!data) return <PageLoader />;
  if (data.unavailable || data.dates.length === 0 || data.items.length === 0) return <UnavailableNotice onRetry={fetchData} />;

  if (detail) {
    return (
      <HomeCompareContext.Provider value={homeCompare}>
      <div className="app">
        <DataStatusBanner data={data} />
        <ItemDetail
          data={data}
          prefs={prefs}
          stat={statMap.get(detail.item.id) ?? detail}
          favorite={user.isFavorite(detail.item.id)}
          onToggleFavorite={() => toggleFavorite(detail.item.id)}
          target={user.targetOf(detail.item.id)}
          onSaveTarget={(price, region) => saveTarget(detail.item.id, price, region)}
          onRemoveTarget={() => user.removeTarget(detail.item.id)}
          onClose={() => navigate(() => setDetail(null))}
        />
        {toast}
      </div>
      </HomeCompareContext.Provider>
    );
  }

  return (
    <HomeCompareContext.Provider value={homeCompare}>
    <div className="app">
      <DataStatusBanner data={data} />
      <AppHeader prefs={prefs} onRegionClick={() => setEditingPrefs(true)} onHomeClick={() => goTab('settings')} onSettingsClick={() => goTab('settings')} />
      <main>
        {tab === 'home' && (
          <Home
            data={data}
            prefs={prefs}
            onOpenItem={openItem}
            onGo={goTab}
            favoriteStats={favoriteStats}
            targetHits={targetHits}
            onAckTargets={() => user.ackTargets(targetHits.map((h) => h.target.itemId))}
            onSwitchMode={(mode) => savePrefs({ ...prefs, mode })}
            showTargetPromo={user.ready && user.targets.length === 0}
            onTargetPromo={() => setTutorial({ onlyTarget: true })}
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
            targetRows={targetRows}
            onOpenItem={openItem}
            onRemoveFavorite={(id) => user.toggleFavorite(id)}
            onRemoveTarget={user.removeTarget}
            push={push}
            onEditPrefs={() => setEditingPrefs(true)}
            onShowTutorial={() => setTutorial({ onlyTarget: false })}
          />
        )}
      </main>
      <BottomNav tab={tab} onChange={(t) => t !== tab && goTab(t)} />
      {editingPrefs && (
        <PrefsEditor
          prefs={prefs}
          noData={noData}
          onClose={closePrefsEditor}
          onSave={(p) => {
            setEditingPrefs(false);
            navigate(() => savePrefs(p));
            show('관심 설정을 저장했어요');
          }}
        />
      )}
      {tutorialView}
      {toast}
    </div>
    </HomeCompareContext.Provider>
  );
}
