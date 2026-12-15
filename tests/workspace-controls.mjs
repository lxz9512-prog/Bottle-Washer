// Both consoles are permanently mounted. Helpers bring controls into view on narrow screens.
export async function openGlobalTools(page) {
  await page.locator('.global-panel > header').scrollIntoViewIfNeeded();
}

export async function openPageExceptions(page) {
  await page.locator('.console-panel > header').scrollIntoViewIfNeeded();
}

export async function setWorkspacePanel(page, name, open) {
  const rail = page.locator(name === '页面目录' ? '.directory-panel' : '.info-panel');
  if ((await rail.getAttribute('data-open') === 'true') !== open) {
    const scrollY = await page.evaluate(() => window.scrollY);
    await openGlobalTools(page);
    await page.getByRole('switch', { name, exact: true }).setChecked(open);
    await page.evaluate(y => window.scrollTo(0, y), scrollY);
  }
  await rail.evaluate(async node => {
    await Promise.all(node.getAnimations().map(animation => animation.finished.catch(() => {})));
  });
}

// Follow the address shown beside the QR code in this test tab so that
// browser history and storage isolation can be checked across both entries.
export async function openMobileAddress(page) {
  await page.getByRole('button', { name: '手机体验二维码', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '手机体验', exact: true });
  const url = await dialog.getByRole('link').getAttribute('href');
  await dialog.getByRole('button', { name: '关闭手机体验' }).click();
  await page.goto(url);
}
