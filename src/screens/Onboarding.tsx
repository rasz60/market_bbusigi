import { useState } from 'react';
import { BRAND } from '../config/brand';
import { Icon, type IconName } from '../components/Icon';
import { CategoryPicker, ModePicker, RegionPicker } from '../components/PrefsFields';
import type { Prefs } from '../lib/types';

const STEPS = [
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
export function Onboarding({ onDone, noData }: { onDone: (p: Prefs) => void; noData?: Set<string> }) {
  const [step, setStep] = useState(-1); // -1: 시작 화면
  const [prefs, setPrefs] = useState<Prefs>({ region: '', categories: ['200', '400', '500'], mode: 'region' });

  if (step === -1) {
    return (
      <div className="onboarding welcome">
        <div className="welcome-body">
          <div className="welcome-brand">
            <img src={BRAND.logoUrl} alt="" width={44} height={44} />
            <span>{BRAND.appName}</span>
          </div>
          <p className="welcome-copy">이번 주 장보기 물가,<br />지금 바로 확인해 보세요!</p>
          <div className="welcome-art" aria-hidden>🧺</div>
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

  const canNext = step === 0 ? !!prefs.region : step === 1 ? prefs.categories.length > 0 : true;
  const next = () => (step < STEPS.length - 1 ? setStep(step + 1) : onDone(prefs));

  return (
    <div className="onboarding">
      <div className="ob-top">
        <button className="icon-btn" onClick={() => setStep(step - 1)} aria-label="뒤로"><Icon name="back" size={22} /></button>
        <span className="step-pill">{step + 1} / {STEPS.length}</span>
        <span className="ob-later">나중에 변경 가능</span>
      </div>
      <h1 className="ob-title">{STEPS[step].title}</h1>
      <p className="ob-sub">{STEPS[step].sub}</p>

      <div className="ob-body">
        {step === 0 && <RegionPicker value={prefs.region} noData={noData} onChange={(region) => setPrefs({ ...prefs, region })} />}
        {step === 1 && <CategoryPicker value={prefs.categories} onChange={(categories) => setPrefs({ ...prefs, categories })} />}
        {step === 2 && <ModePicker prefs={prefs} onChange={(mode) => setPrefs({ ...prefs, mode })} />}
      </div>

      <div className="cta-bar">
        <button className="cta" disabled={!canNext} onClick={next}>
          {step < STEPS.length - 1 ? '다음' : '물가 정보 확인하기'} <Icon name="right" size={18} />
        </button>
      </div>
    </div>
  );
}
