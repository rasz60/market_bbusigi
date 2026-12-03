# 장보기 물가 미니앱 (앱인토스 WebView)

공공데이터포털 「한국농수산식품유통공사 지역별 품목별 도·소매 가격정보」로 이번 주 장바구니 물가를 보여주는 앱인토스 미니앱이에요.

## 바로 실행

```bash
npm install
npm run data:mock   # 예시 데이터 생성 (실제 가격 아님)
npm run dev
```

## 실제 데이터 수집

```bash
DATA_GO_KR_KEY=발급받은_인증키 npm run data:collect
```

- 전체 지역 × 최근 35일 소매가격을 받아 `public/data/prices.json`으로 저장해요.
- 품목마다 대표 품종·등급 하나를 골라요('상품' 등급 우선).
- 운영에서는 이 스크립트를 하루 1~2회 예약 실행하고, 결과 파일을 CDN 등에 올린 뒤 `VITE_DATA_URL`로 지정하세요.
  번들에 넣은 파일은 새로 배포하기 전까지 바뀌지 않아요.

## GitHub Actions 자동 수집·배포

`.github/workflows/deploy.yml`이 main 푸시 때와 매일 2회(한국시간 10:17, 16:17) 실행돼요.

1. 저장소 Settings → Secrets and variables → Actions → New repository secret에 `DATA_GO_KR_KEY`(공공데이터포털 일반 인증키)를 등록해요.
   - 시크릿이 없으면 예시(더미) 데이터로 배포돼요.
   - 시크릿이 있어도 Actions → Run workflow에서 `use_mock`을 체크하면 예시 데이터로 배포돼요.
2. 수집한 `prices.json`과 웹 화면이 GitHub Pages에 올라가요.
   - 화면: `https://<계정>.github.io/<저장소>/`
   - 데이터: `https://<계정>.github.io/<저장소>/data/prices.json` → 미니앱 빌드 때 `VITE_DATA_URL`로 지정하면 매일 갱신된 가격을 읽어요.

### 수집이 실패하면

시크릿이 있는데 수집에 실패하면 `scripts/fallback.mjs`가 실행돼요. 별도 DB 없이 지금 배포된 `prices.json`을 저장소처럼 써요.

- 이전에 수집한 실제 데이터가 있으면 그대로 유지하고, 앱 상단에 "최신 가격을 가져오지 못해 ○월 ○일 조사 기준 정보를 보여드려요"가 표시돼요.
- 실제 데이터가 없으면 예시 가격을 배포하지 않고, 앱에 "지금은 물가 정보를 조회하기 어려워요" 안내가 나와요.
- 예시 데이터(`npm run data:mock`)는 로컬 개발에만 써요.

## 앱인토스 빌드·배포

```bash
npm run build:ait   # grocery-price.ait 생성
npm run deploy      # ait deploy (콘솔 토큰 필요: npx ait token add)
```

## 바꾸기 쉬운 곳

| 바꿀 것 | 파일 |
|---|---|
| 앱 이름·로고·문구 | `src/config/brand.ts`, `public/logo.svg` |
| 앱인토스 앱 ID | `apps-in-toss.config.ts`의 `appName` |
| 광고 그룹 ID·노출 빈도 | `src/config/ads.ts` |
| 지역 목록·시·도 묶음·주변 지역 묶음 | `src/config/regions.json` (`sido`, `group`) |
| 관심 품목군(채소·과일·축산물·수산물·식량작물)·예시 문구·제외 품목 | `src/config/categories.json` |
| 그래프 색 | `src/config/theme.ts` |

## 광고 배치

| 위치 | 형태 | 이유 |
|---|---|---|
| 홈: 부류별 요약 카드 아래 | 배너 | 핵심 요약을 본 직후, 스크롤 흐름 안 |
| 홈: 관심 품목 목록 아래 | 배너 | 콘텐츠를 다 본 뒤 하단 |
| 가격 추이: 목록 6번째 다음 | 배너 | 목록 중간 네이티브 배치 |
| 지역 비교: 순위 6번째 다음 | 배너 | 목록 중간 네이티브 배치 |
| 품목 상세: 차트 아래 | 배너 | 상세 정보 사이 |
| 품목 상세 진입 | 전면 | 3번째 열람마다, 최소 90초 간격 |

온보딩·설정 화면에는 광고를 넣지 않았어요. 브라우저에서는 점선 자리표시가 보이고, 토스 앱 안에서는 실제 광고가 붙어요. 광고가 없으면 자리가 접혀요.

## 설정 저장 방식

로그인 없이 기기에 저장해요. 토스 앱 안에서는 앱인토스 `Storage`(앱을 종료해도 유지), 브라우저에서는 `localStorage`를 써요.
저장된 설정이 있으면 첫 화면을 건너뛰고 바로 홈으로 들어가요. 기기를 바꾸면 설정을 다시 해야 해요.
여러 기기에서 설정을 이어 쓰려면 앱인토스 `User.getAnonymousKey`(익명 사용자 키)와 서버 저장소를 붙이면 돼요.
