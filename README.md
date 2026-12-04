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
   - 데이터: `https://<계정>.github.io/<저장소>/data/prices.json` → 운영 빌드는 `VITE_DATA_URL`이 없으면 이 주소(`src/lib/data.ts`의 `PAGES_DATA_URL`)를 읽어요. 저장소를 옮기면 그 값을 바꾸세요.
   - 공개 저장소는 60일 동안 커밋이 없으면 예약 실행이 꺼져요. 워크플로가 예약 실행 때마다 스스로 다시 켜서 막아요.

### 수집이 실패하면

시크릿이 있는데 수집에 실패하면 `scripts/fallback.mjs`가 실행돼요. 별도 DB 없이 지금 배포된 `prices.json`을 저장소처럼 써요.

- 이전에 수집한 실제 데이터가 있으면 그대로 유지하고, 앱 상단에 "최신 가격을 가져오지 못해 ○월 ○일 조사 기준 정보를 보여드려요"가 표시돼요.
- 실제 데이터가 없으면 예시 가격을 배포하지 않고, 앱에 "지금은 물가 정보를 조회하기 어려워요" 안내가 나와요.
- 예시 데이터(`npm run data:mock`)는 로컬 개발에만 써요.

## 앱인토스 빌드·배포

```bash
npm run build:ait   # orluck.ait 생성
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

| 키 | 내용 |
| --- | --- |
| `prefs.v1` | 관심 지역·품목군·가격 기준, 우리 동네(`home`)·비교 여부(`compareHome`) |
| `favorites.v1` | 관심 상품 ID 목록 (최대 10개) |
| `targets.v1` | 희망가 목록 `{itemId, price, region, createdAt, alerted}` (최대 10개) |
| `tutorial.v1` | 사용 방법을 본 적 있는지 (처음 접속 때 한 번 자동으로 보여주고, 설정 > 사용 방법 다시 보기로 다시 열어요) |

브라우저에서 확인: 개발자 도구 → Application → Local Storage. 값을 지우면 첫 화면부터 다시 시작해요.

## 우리 동네

- 첫 설정 1단계(건너뛰기 가능)와 설정 화면에서 정해요. 「현재 위치로 찾기」 → 거부하거나 실패하면 「직접 선택」.
- 위치는 한 번만 조회하고 좌표는 저장하지 않아요. `src/config/regions.json`의 시청(구청) 대략 좌표 중 가장 가까운, 최근 자료가 있는 조사 지역 코드만 저장해요 (예: 전남 나주 → 광주).
- 시·도 단위 코드(경기·강원 등)와 온라인은 한 지점이 아니라서 위치로는 고르지 않아요. 온라인은 우리 동네 선택지에서 빠져요.
- 설정의 「우리 동네와 비교하기」를 켜면 가격 옆에 우리 동네 최근 조사 가격과의 차이가 보여요. 우리 동네가 없으면 켤 수 없어요.
- 토스 앱에서는 `Device.getLocation`을 쓰고, `apps-in-toss.config.ts`에 `geolocation` 권한을 선언했어요.

## 관심 상품 · 희망가 알림 (1단계: 앱 안 알림)

- 품목 상세의 ☆로 관심 상품을 등록해요 (기기당 10개). 홈 「내 관심 상품」, 가격 추이 「★ 관심」 필터에 모여요.
- 품목 상세에서 비교 지역과 희망가를 정하면, 앱을 열었을 때 그 지역의 최근 조사 가격이 희망가 이하인 품목을 홈 상단 카드로 알려줘요.
- 확인하거나 해당 품목을 열면 알림이 꺼지고, 가격이 희망가 위로 올라갔다가 다시 내려오면 또 알려줘요.

## 희망가 토스 알림 (2단계)

```
미니앱 ─(희망가 + 토스 익명키)→ Supabase 함수(sync_price_targets) → price_targets 테이블
GitHub Actions(수집 직후): 희망가 조회 → 지역별 최근 가격 비교 → 토스 send-message(mTLS, x-anon-key) → alerted 표시
```

- 토스 알림에 동의한 사용자만 서버에 저장해요. 설정의 「토스 알림으로 받기」를 끄면 서버 데이터도 지워요.
- 앱의 공개 키(`src/config/push.json`의 `supabaseAnonKey`)로는 테이블을 직접 읽거나 쓸 수 없고, `supabase/schema.sql`의 두 함수만 호출할 수 있어요.
- 한 사람에게는 수집 1회당 최대 1건만 보내요. 가장 많이 내려간 품목을 대표로 하고, 나머지는 개수로 알려요. 발송에 실패하면 다음 수집 때 다시 시도해요.
- 예시 데이터이거나 수집이 실패한 회차에는 보내지 않아요.

### 켜는 순서
1. Supabase SQL Editor에서 `supabase/schema.sql` 전체를 실행
2. GitHub 시크릿 `SUPABASE_SERVICE_ROLE_KEY` 등록 → 이때부터 Actions 로그에 발송 대상 수가 보여요 (아직 발송은 안 함)
3. 앱인토스 콘솔에 미니앱 등록 → 스마트 발송에서 **기능성** 메시지 템플릿 생성·검수
   - 메시지에 쓸 수 있는 값: `itemName`, `unit`, `regionName`, `price`, `targetPrice`, `otherCount`
4. 템플릿 코드를 `src/config/push.json`의 `templateCode`(앱의 알림 동의용)와 시크릿 `TOSS_TEMPLATE_CODE`(발송용)에 넣기
5. 콘솔에서 mTLS 인증서 발급 → 인증서 파일 내용을 `TOSS_MTLS_CERT`, 키 파일 내용을 `TOSS_MTLS_KEY` 시크릿에 넣기

⚠️ 발송 요청 형식(`templateSetCode`, `context`)은 공개 자료 기준이에요. 앱 등록 후 콘솔/개발자 문서와 대조해서 다르면 `scripts/notify.mjs`의 `sendMessage`만 고치면 돼요.

## 뒤로가기 (앱인토스 규격)

- 미니앱 안에는 자체 뒤로가기 버튼을 두지 않고, 토스 내비게이션 바·시스템 뒤로가기(`graniteEvent` `backEvent`)로만 받아요 (`src/lib/back.tsx`).
- 닫는 순서: 관심 설정 팝업(이전 단계 → 닫기) → 품목 상세 → 다른 탭이면 홈 탭 → 온보딩 이전 단계 → 종료 확인 창 → `closeView()`.
- 브라우저 미리보기에서는 내비게이션 바가 없어서 화면 안 뒤로가기 버튼이 보여요. `window.dispatchEvent(new Event('app:back'))`로 뒤로가기를 흉내 낼 수 있어요.
