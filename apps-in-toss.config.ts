import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  // 앱인토스 콘솔에 등록한 앱 ID(kebab-case). 이름이 정해지면 바꿔주세요.
  appName: 'grocery-price',
  // 우리 동네 찾기에 현재 위치를 한 번 써요 (좌표는 저장하지 않음)
  permissions: [{ name: 'geolocation', access: 'access' }],
  webBundleDir: 'dist',
});
