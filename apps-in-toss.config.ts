import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  // 앱인토스 콘솔에 등록한 앱 ID(kebab-case). 이름이 정해지면 바꿔주세요.
  appName: 'grocery-price',
  permissions: [],
  webBundleDir: 'dist',
});
