import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const DEMO = 'https://demo.webbudget.com.br/';
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SETTLE_MS = 700;
const APP_FONTS = ['IBM Plex Sans Variable', 'IBM Plex Mono'];

const toolsDir = dirname(fileURLToPath(import.meta.url));
const pngDir = join(toolsDir, 'screenshots-png');
const webpDir = resolve(toolsDir, '..', 'public', 'img', 'telas');

const devices = {
  desktop: { viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2, outputWidth: 2000 },
  mobile: { viewport: { width: 390, height: 845 }, deviceScaleFactor: 2, isMobile: true, outputWidth: 780 },
};

const themes = { claro: 'light', escuro: 'dark' };

const screens = [
  { file: 'visao-geral', device: 'desktop', open: route('dashboards/overview'), ready: 'Reserva e custo de vida' },
  { file: 'periodo', device: 'desktop', open: route('dashboards/period'), ready: 'Meta × realizado' },
  { file: 'movimentos', device: 'desktop', open: route('financial/movements'), ready: 'Conta de água' },
  { file: 'fatura', device: 'desktop', open: openInvoiceWithPurchases, ready: 'Subtotais' },
  { file: 'importacao', device: 'desktop', open: openImportUnderReview, ready: 'Tudo resolvido' },
  { file: 'saldos', device: 'desktop', open: route('financial/balances'), ready: 'Reserva Financeira' },
  { file: 'fechamento', device: 'desktop', open: route('financial/closing'), ready: 'Conta de água' },
  { file: 'celular', device: 'mobile', open: route('financial/movements'), ready: 'Conta de água' },
];

function route(path) {
  return (page) => page.goto(DEMO + path, { waitUntil: 'networkidle' });
}

async function openInvoiceWithPurchases(page) {
  await page.goto(DEMO + 'financial/invoices?period=all', { waitUntil: 'networkidle' });
  const rows = page.locator('main tbody tr');
  await rows.first().waitFor();
  const headers = await page.locator('main thead th').allInnerTexts();
  const purchasesColumn = headers.findIndex((text) => /compras/i.test(text)) + 1;
  if (purchasesColumn < 1) throw new Error('Coluna de compras não encontrada na lista de faturas');
  const purchases = await rows.locator(`td:nth-child(${purchasesColumn})`).allInnerTexts();
  const index = purchases.findIndex((text) => Number(text.trim()) > 0);
  if (index < 0) throw new Error('Nenhuma fatura com compras na demo');
  await rows.nth(index).getByRole('link').first().click();
  await page.waitForURL(/\/financial\/invoices\/.+\/detail/);
  await page.reload({ waitUntil: 'networkidle' });
}

async function openImportUnderReview(page) {
  await page.goto(DEMO + 'financial/imports', { waitUntil: 'networkidle' });
  await page.locator('main tbody tr').filter({ hasText: 'Pronta' }).first().getByRole('link').first().click();
  await page.getByText('Conferindo').first().waitFor();
  await page.getByRole('tab', { name: /^Todas/ }).or(page.getByRole('button', { name: /^Todas/ })).first().click();
  await page.waitForURL(/status=ALL/);
  await page.reload({ waitUntil: 'networkidle' });
}

async function signIn(context) {
  const page = await context.newPage();
  await page.goto(DEMO, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  return page;
}

async function waitForAppFonts(page, file) {
  const loaded = await page.evaluate(async (families) => {
    await document.fonts.ready;
    return families.every((family) => [...document.fonts].some((face) => face.family.replaceAll('"', '') === family && face.status === 'loaded'));
  }, APP_FONTS);
  if (!loaded) throw new Error(`As fontes do app não carregaram em ${file}`);
}

async function capture(page, screen, theme) {
  await screen.open(page);
  await page.getByText(screen.ready).first().waitFor({ timeout: 20000 });
  await waitForAppFonts(page, screen.file);
  await page.waitForTimeout(SETTLE_MS);
  const { width, height } = page.viewportSize();
  await page.mouse.move(width - 1, height - 1);
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(200);
  const png = join(pngDir, `${screen.file}-${theme}.png`);
  await page.screenshot({ path: png });
  return png;
}

function toWebp(png, outputWidth) {
  const webp = join(webpDir, basename(png, '.png') + '.webp');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', `scale=${outputWidth}:-1:flags=lanczos`, '-c:v', 'libwebp', '-quality', '80', webp]);
  return webp;
}

rmSync(pngDir, { recursive: true, force: true });
mkdirSync(pngDir, { recursive: true });
mkdirSync(webpDir, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const shots = [];
try {
  for (const [theme, colorScheme] of Object.entries(themes)) {
    for (const [deviceName, { outputWidth, ...device }] of Object.entries(devices)) {
      const context = await browser.newContext({ ...device, colorScheme, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
      const page = await signIn(context);
      for (const screen of screens.filter((s) => s.device === deviceName)) {
        shots.push({ png: await capture(page, screen, theme), outputWidth });
        console.log(`capturada ${screen.file}-${theme}`);
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}

for (const { png, outputWidth } of shots) {
  console.log(`gerada ${toWebp(png, outputWidth)}`);
}
