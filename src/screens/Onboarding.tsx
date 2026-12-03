import { useState } from 'react';
import { BRAND } from '../config/brand';
import { CategoryPicker, ModePicker, RegionPicker } from '../components/PrefsFields';
import type { Prefs } from '../lib/types';

const STEPS = [
  { title: '어느 지역 물가가 궁금하세요?', sub: '자주 장을 보는 지역을 골라주세요.' },
  { title: '어떤 품목에 관심 있으세요?', sub: '여러 개 고를 수 있어요.' },
  { title: '어떤 기준으로 볼까요?', sub: '설정에서 언제든 바꿀 수 있어요.' },
];

export function Onboarding({ onDone }: { onDone: (p: Prefs) => void }) {
  const [step, setStep] = useState(0);
  const [prefs, setPrefs] = useState<Prefs>({ region: '', categories: ['200', '400', '500'], mode: 'region' });

  const canNext = step === 0 ? !!prefs.region : step === 1 ? prefs.categories.length > 0 : true;
  const next = () => (step < STEPS.length - 1 ? setStep(step + 1) : onDone(prefs));

  return (
    <div className="onboarding">
      <div className="ob-top">
        {step > 0 ? <button className="back" onClick={() => setStep(step - 1)}>‹</button> : <span />}
        <div className="dots">{STEPS.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
        <span />
      </div>
      {step === 0 && (
        <div className="ob-intro">
          <img src={BRAND.logoUrl} alt="" width={40} height={40} />
          <p>{BRAND.tagline}</p>
        </div>
      )}
      <h1>{STEPS[step].title}</h1>
      <p className="ob-sub">{STEPS[step].sub}</p>

      <div className="ob-body">
        {step === 0 && <RegionPicker value={prefs.region} onChange={(region) => setPrefs({ ...prefs, region })} />}
        {step === 1 && <CategoryPicker value={prefs.categories} onChange={(categories) => setPrefs({ ...prefs, categories })} />}
        {step === 2 && <ModePicker prefs={prefs} onChange={(mode) => setPrefs({ ...prefs, mode })} />}
        {step === 0 && (
          <p className="ob-notice">
            공공데이터포털의 농축수산물 소매가격 조사 자료를 활용한 정보 제공 서비스예요.
          </p>
        )}
      </div>

      <div className="cta-bar">
        <button className="cta" disabled={!canNext} onClick={next}>
          {step < STEPS.length - 1 ? '다음' : '물가 보러 가기'}
        </button>
      </div>
    </div>
  );
}
