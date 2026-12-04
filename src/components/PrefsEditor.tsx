import { useEffect, useState } from 'react';
import { useBack } from '../lib/back';
import type { Prefs } from '../lib/types';
import { Icon } from './Icon';
import { CategoryPicker, ModePicker, RegionPicker } from './PrefsFields';

const STEPS = [
  { title: '관심 지역', sub: '가격을 볼 지역을 선택해 주세요.' },
  { title: '관심 품목', sub: '자주 사는 품목을 모두 선택해 주세요.' },
  { title: '가격 정보 기준', sub: '어떤 기준으로 가격을 볼지 선택해 주세요.' },
];

/**
 * 관심 설정 변경 팝업: 관심 지역 → 관심 품목 → 가격 정보 기준을 한 번에 바꾸고 마지막에 저장해요.
 * 닫으면 바꾼 내용은 버려져요.
 */
export function PrefsEditor({ prefs, noData, onSave, onClose }: {
  prefs: Prefs;
  noData: Set<string>;
  onSave: (p: Prefs) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(prefs);
  // 뒤로가기: 이전 단계로, 첫 단계에서는 팝업을 닫아요.
  useBack(true, () => (step > 0 ? setStep(step - 1) : onClose()));

  // 팝업이 열려 있는 동안 뒤 화면이 스크롤되지 않게 막아요.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const canNext = step === 0 ? !!draft.region : step === 1 ? draft.categories.length > 0 : true;
  const last = step === STEPS.length - 1;

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="관심 설정 변경" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <span className="step-pill">{step + 1} / {STEPS.length}</span>
          <b>{STEPS[step].title}</b>
          <button className="icon-btn" onClick={onClose} aria-label="닫기"><Icon name="close" size={20} /></button>
        </div>
        <div className="sheet-steps" aria-hidden>
          {STEPS.map((s, i) => <span key={s.title} className={i <= step ? 'on' : ''} />)}
        </div>
        <p className="sheet-sub">{STEPS[step].sub}</p>

        <div className="sheet-body">
          {step === 0 && <RegionPicker value={draft.region} noData={noData} onChange={(region) => setDraft({ ...draft, region })} />}
          {step === 1 && (
            <>
              <CategoryPicker value={draft.categories} onChange={(categories) => setDraft({ ...draft, categories })} />
              {draft.categories.length === 0 && <p className="hint-text warn">최소 1개는 선택해야 해요.</p>}
            </>
          )}
          {step === 2 && <ModePicker prefs={draft} onChange={(mode) => setDraft({ ...draft, mode })} />}
        </div>

        <div className="sheet-foot">
          {step > 0 && <button className="btn-line" onClick={() => setStep(step - 1)}>이전</button>}
          <button className="btn-primary" disabled={!canNext} onClick={() => (last ? onSave(draft) : setStep(step + 1))}>
            {last ? '저장하기' : '다음'}
          </button>
        </div>
      </div>
    </div>
  );
}
