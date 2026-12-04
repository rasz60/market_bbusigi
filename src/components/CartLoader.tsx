import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { BRAND } from '../config/brand';

/**
 * 로고의 카트에 물건(상자 → 사과 → 배추)이 하나씩 떨어져 쌓이는 그림
 * - tone="brand": 로고처럼 파란 바탕 + 흰 카트 (로딩 화면)
 * - tone="plain": 바탕 없이 파란 카트 (홈·시작 화면 그림)
 * - loop=false면 한 번 채워진 뒤 그대로 멈춰요.
 *
 * 물건은 각각 별도 <svg>(HTML 요소)로 겹쳐 두고 그 요소를 움직여요.
 * iOS WebKit은 SVG 내부 요소 애니메이션을 메인 스레드에서 돌려서 앱이 바쁘면 멈출 수 있는데,
 * HTML 요소의 transform/opacity 애니메이션은 따로 합성돼서 로딩 중에도 움직여요.
 */
export function CartGraphic({ size = 96, tone = 'brand', loop = true, startDelay = 0, className = '' }: {
  size?: number;
  tone?: 'brand' | 'plain';
  loop?: boolean;
  /** loop=false일 때 첫 물건이 떨어지기 시작하는 시간(초). 전환 로딩이 걷힌 뒤 보이도록 조절해요. */
  startDelay?: number;
  className?: string;
}) {
  const line = tone === 'brand' ? '#fff' : 'var(--primary)';
  const layer = (cls: string, children: ReactNode) => (
    <svg className={cls} viewBox="0 0 64 64" width={size} height={size}>{children}</svg>
  );
  return (
    <span
      className={`cart-graphic ${loop ? 'loop' : 'once'} ${className}`}
      style={{ '--start': `${startDelay}s`, width: size, height: size } as CSSProperties}
      aria-hidden
    >
      {layer('base', <>
        {tone === 'brand' && <rect width="64" height="64" rx="16" fill="var(--primary)" />}
        <path d="M14 20h6l5 22h20l5-15H23" fill="none" stroke={line} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="27" cy="49" r="3.5" fill={line} />
        <circle cx="43" cy="49" r="3.5" fill={line} />
      </>)}
      {/* 카트 바닥(y≈39.7) 위에 쌓여요 */}
      {layer('drop d1', <rect x="25.5" y="30.5" width="10" height="9.2" rx="2" fill="#ffc342" stroke="#e8a91d" strokeWidth=".8" />)}
      {layer('drop d2', <>
        <circle cx="41.2" cy="35" r="4.7" fill="#ff6b6b" />
        <path d="M41.2 30.6c.3-1.5 1.3-2.5 2.7-2.8" stroke="#1f9d61" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </>)}
      {layer('drop d3', <>
        <ellipse cx="31.5" cy="26" rx="5.6" ry="4.4" fill="#5fd38d" stroke="#1f9d61" strokeWidth=".8" />
        <path d="M31.5 22.4v7" stroke="#1f9d61" strokeWidth="1.2" strokeLinecap="round" />
      </>)}
    </span>
  );
}

/** 로딩 화면용: 파란 로고 카트에 물건이 계속 쌓였다 비워져요 */
export const CartLoader = ({ size = 96 }: { size?: number }) => <CartGraphic size={size} className="cart-loader" />;

/** 화면 전체를 덮는 로딩 화면 */
export function PageLoader({ leaving = false }: { leaving?: boolean }) {
  return (
    <div className={`page-loader ${leaving ? 'leaving' : ''}`} role="status" aria-live="polite" aria-label="불러오는 중">
      <CartLoader />
      <p>{BRAND.tagline}</p>
    </div>
  );
}

/** 화면이 바뀔 때 로딩 화면을 보여주는 최소 시간 */
export const MIN_TRANSITION_MS = 500;

type Navigate = (change: () => void) => void;
const NavContext = createContext<Navigate>((change) => change());
/** 화면 전환은 이 함수로 감싸서 하면 최소 0.5초 로딩 화면이 떠요. */
export const useNavigate = () => useContext(NavContext);

/**
 * 화면 전환 로딩 관리
 * - 전환 즉시 로딩 화면으로 덮고, 그 아래에서 다음 화면을 그려요.
 * - 0.5초가 지나면 짧게 사라져요. 연달아 누르면 마지막 전환부터 다시 0.5초를 세요.
 */
export function TransitionProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<'idle' | 'show' | 'leaving'>('idle');
  const timers = useRef<number[]>([]);
  const clear = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);

  const navigate = useCallback<Navigate>((change) => {
    clear();
    setPhase('show');
    change();
    timers.current.push(
      window.setTimeout(() => setPhase('leaving'), MIN_TRANSITION_MS),
      window.setTimeout(() => setPhase('idle'), MIN_TRANSITION_MS + 160),
    );
  }, []);

  return (
    <NavContext.Provider value={navigate}>
      {children}
      {phase !== 'idle' && <PageLoader leaving={phase === 'leaving'} />}
    </NavContext.Provider>
  );
}
