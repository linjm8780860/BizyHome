import { test as setup } from '@playwright/test';
import { ENV } from '../support/env';
import fs from 'fs';
import path from 'path';

const authFile = path.resolve(__dirname, '../fixtures/auth.storageState.json');

// 登陆
setup('登录', async ({ page }) => {
  const fixturesDir = path.dirname(authFile);
  if (!fs.existsSync(fixturesDir)) {
    fs.mkdirSync(fixturesDir, { recursive: true });
  }

  if (!ENV.TOKEN) {
    throw new Error('E2E_TOKEN must be provided in environment variables');
  }

  const domain = new URL(ENV.BASE_URL).hostname;
  await page.context().addCookies([
    {
      name: 'auth_token',
      value: ENV.TOKEN,
      domain: domain === 'localhost' ? 'localhost' : `.${domain}`,
      path: '/',
    },
  ]);

  await page.context().storageState({ path: authFile });
});
