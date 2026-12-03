import { useCallback, useEffect, useState } from 'react';
import { appStorage } from './storage';
import { MAX_TARGETS, TARGETS_KEY, parseTargets, type PriceTarget } from './targets';

/**
 * 사용자별 관심 상품과 희망가. 로그인 없이 기기에 저장돼요.
 * (토스 앱 안: 앱인토스 Storage / 브라우저: localStorage)
 */
export const FAVORITES_KEY = 'favorites.v1';
export const MAX_FAVORITES = 10;

export interface UserItems {
  ready: boolean;
  favorites: string[];
  targets: PriceTarget[];
  isFavorite: (id: string) => boolean;
  /** 추가에 실패하면(10개 초과) false */
  toggleFavorite: (id: string) => boolean;
  targetOf: (id: string) => PriceTarget | undefined;
  /** 저장에 실패하면(개수 초과) false */
  setTarget: (id: string, price: number, region: string) => boolean;
  removeTarget: (id: string) => void;
  ackTargets: (ids: string[]) => void;
  replaceTargets: (next: PriceTarget[]) => void;
}

function parseFavorites(raw: string | null): string[] {
  try {
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string').slice(0, MAX_FAVORITES) : [];
  } catch {
    return [];
  }
}

export function useUserItems(): UserItems {
  const [ready, setReady] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [targets, setTargets] = useState<PriceTarget[]>([]);

  useEffect(() => {
    Promise.all([appStorage.get(FAVORITES_KEY), appStorage.get(TARGETS_KEY)])
      .then(([f, t]) => {
        setFavorites(parseFavorites(f));
        setTargets(parseTargets(t));
      })
      .finally(() => setReady(true));
  }, []);

  const saveFavorites = (next: string[]) => {
    setFavorites(next);
    appStorage.set(FAVORITES_KEY, JSON.stringify(next));
  };
  const saveTargets = useCallback((next: PriceTarget[]) => {
    setTargets(next);
    appStorage.set(TARGETS_KEY, JSON.stringify(next));
  }, []);

  return {
    ready,
    favorites,
    targets,
    isFavorite: (id) => favorites.includes(id),
    toggleFavorite: (id) => {
      if (favorites.includes(id)) {
        saveFavorites(favorites.filter((x) => x !== id));
        return true;
      }
      if (favorites.length >= MAX_FAVORITES) return false;
      saveFavorites([...favorites, id]);
      return true;
    },
    targetOf: (id) => targets.find((t) => t.itemId === id),
    setTarget: (id, price, region) => {
      const exists = targets.some((t) => t.itemId === id);
      if (!exists && targets.length >= MAX_TARGETS) return false;
      const t: PriceTarget = { itemId: id, price: Math.round(price), region, createdAt: new Date().toISOString(), alerted: false };
      saveTargets(exists ? targets.map((x) => (x.itemId === id ? t : x)) : [...targets, t]);
      return true;
    },
    removeTarget: (id) => saveTargets(targets.filter((t) => t.itemId !== id)),
    ackTargets: (ids) => saveTargets(targets.map((t) => (ids.includes(t.itemId) ? { ...t, alerted: true } : t))),
    replaceTargets: saveTargets,
  };
}
