import { useState } from 'react';
import { showInAppBack, useBack } from '../lib/back';
import { BRAND } from '../config/brand';
import { Icon, type IconName } from '../components/Icon';
import { BrandMark } from '../components/BrandMark';
import { CategoryPicker, ModePicker, RegionPicker } from '../components/PrefsFields';
import { HomeLocator } from '../components/HomeFields';
import { CartGraphic, useNavigate } from '../components/CartLoader';
import type { Prefs } from '../lib/types';

const STEPS = [
  { title: '우리 동네는\n어디세요?', sub: '우리 동네와 가격을 비교할 때 써요. 건너뛰어도 앱을 사용할 수 있어요.' },
  { title: '어느 지역의 물가가\n궁금하세요?', sub: '관심 있는 지역을 선택해 주세요.' },
  { title: '어떤 품목을\n자주 구매하세요?', sub: '관심 있는 품목을 모두 선택해 주세요.' },
  { title: '어떤 가격 정보를\n볼까요?', sub: '원하는 가격 비교 기준을 선택해 주세요.' },
];

const FEATURES: { icon: IconName; label: string }[] = [
  { icon: 'chart', label: '내 지역\n물가 확인' },
  { icon: 'pin', label: '주변 지역\n비교' },
  { icon: 'trophy', label: '전국 최저가\n찾기' },
];

/** 첫 실행에만 보여요. 완료하면 설정이 저장되고, 다음부터는 바로 홈으로 들어가요. */
export function Onboarding({ onDone, noData = new Set() }: { onDone: (p: Prefs) => void; noData?: Set<string> }) {
  const [step, setStepRaw] = useState(-1); // -1: 시작 화면
  const navigate = useNavigate();
  const setStep = (n: number) => navigate(() => setStepRaw(n));
  useBack(step >= 0, () => setStep(step - 1));
  const [prefs, setPrefs] = useState<Prefs>({ region: '', categories: ['200', '400', '500'], mode: 'region' });

  if (step === -1) {
    return (
      <div className="onboarding welcome">
        <div className="welcome-body">
          <div className="welcome-brand">
            <BrandMark size="lg" />
            <span className="welcome-en">{BRAND.englishName}</span>
          </div>
          <p className="welcome-tagline">{BRAND.tagline}</p>
          <p className="welcome-copy">이번 주 장보기 물가,<br />지금 바로 확인해 보세요!</p>
          <div className="welcome-art"><CartGraphic size={136} tone="plain" loop={false} startDelay={0.25} /></div>
          <div className="feature-row">
            {FEATURES.map((f) => (
              <div key={f.label} className="feature">
                <Icon name={f.icon} size={22} />
                <span>{f.label}</span>
              </div>
            ))}
          </div>
          <p className="welcome-note">공공데이터포털의 농축수산물 소매가격 조사 자료를 활용한 정보 서비스예요.</p>
        </div>
        <div className="cta-bar">
          <button className="cta" onClick={() => setStep(0)}>시작하기 <Icon name="right" size={18} /></button>
        </div>
      </div>
    );
  }

  // 0: 우리 동네(선택) → 1: 관심 지역 → 2: 품목 → 3: 기준
  const canNext = step === 1 ? !!prefs.region : step === 2 ? prefs.categories.length > 0 : true;
  const next = () => {
    // 우리 동네를 정했으면 관심 지역의 처음 값으로 써요.
    if (step === 0 && prefs.home && !prefs.region) setPrefs({ ...prefs, region: prefs.home });
    if (step < STEPS.length - 1) setStep(step + 1);
    else onDone(prefs);
  };

  return (
    <div className="onboarding">
      <div className="ob-top">
        {showInAppBack() ? <button className="icon-btn" onClick={() => setStep(step - 1)} aria-label="뒤로"><Icon name="back" size={22} /></button> : <span className="icon-btn" aria-hidden />}
        <span className="step-pill">{step + 1} / {STEPS.length}</span>
        <span className="ob-later">나중에 변경 가능</span>
      </div>
      <h1 className="ob-title">{STEPS[step].title}</h1>
      <p className="ob-sub">{STEPS[step].sub}</p>

      <div className="ob-body">
        {step === 0 && <HomeLocator value={prefs.home} noData={noData} onChange={(home) => setPrefs({ ...prefs, home })} />}
        {step === 1 && <RegionPicker value={prefs.region} noData={noData} onChange={(region) => setPrefs({ ...prefs, region })} />}
        {step === 2 && <CategoryPicker value={prefs.categories} onChange={(categories) => setPrefs({ ...prefs, categories })} />}
        {step === 3 && <ModePicker prefs={prefs} onChange={(mode) => setPrefs({ ...prefs, mode })} />}
      </div>

      <div className="cta-bar">
        <button className="cta" disabled={!canNext} onClick={next}>
          {step === 0 && !prefs.home ? '건너뛰기' : step < STEPS.length - 1 ? '다음' : '물가 정보 확인하기'} <Icon name="right" size={18} />
        </button>
      </div>
    </div>
  );
}
