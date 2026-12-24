const { chromium } = require('/Users/mac/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
  });
  try {
    const jobs = [
      ['resume-print.html', '崔灏_个人简历.pdf'],
      ['portfolio-print.html', '崔灏_个人作品集.pdf'],
    ];
    await Promise.all(jobs.map(async ([input, output]) => {
      const page = await browser.newPage();
      await page.emulateMedia({ media: 'print' });
      await page.goto(pathToFileURL(path.join(__dirname, input)).href, { waitUntil: 'load' });
      const pages = await page.evaluate(async () => {
        await document.fonts.ready;
        return [...document.querySelectorAll('.sheet')].map(sheet => {
          const outer = sheet.getBoundingClientRect();
          const foot = sheet.querySelector('footer').getBoundingClientRect();
          const lastContent = sheet.querySelector('footer').previousElementSibling.getBoundingClientRect();
          return {
            footerInset: Math.round(outer.bottom - foot.bottom),
            gapAboveFooter: Math.round(foot.top - lastContent.bottom),
          };
        });
      });
      console.log(output, pages);
      await page.pdf({ path: path.join(__dirname, '..', 'outputs', output),
        preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false,
        tagged: true });
      await page.close();
    }));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
