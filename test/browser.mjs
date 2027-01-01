// Standalone component test. Does not access a Pi account or any personal files.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";

const { outputFiles } = await build({
  stdin: {
    loader: "tsx",
    resolveDir: process.cwd(),
    contents: `
 import {createRoot} from 'react-dom/client';
 import {MediaDeck} from './gallery.tsx';
 const canvas=document.createElement('canvas');
 const items=Array.from({length:6},(_,i)=>{
  const ctx=canvas.getContext('2d');ctx.fillStyle='hsl('+i*50+' 65% 45%)';ctx.fillRect(0,0,300,150);
  return {name:i+'.png',url:canvas.toDataURL()};
 });
 createRoot(document.querySelector('main')).render(<MediaDeck items={items}/>);
`,
  },
  bundle: true,
  jsx: "automatic",
  outfile: "preview.js",
  write: false,
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: mobile ? 390 : 1000, height: 720 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    page.setDefaultTimeout(5000);
    await page.setContent(
      '<meta name="viewport" content="width=device-width,initial-scale=1"><main></main>',
    );
    if (mobile)
      await page.evaluate(() =>
        Object.defineProperty(document, "fullscreenEnabled", { value: false }),
      );
    for (const f of outputFiles)
      if (f.path.endsWith(".css")) await page.addStyleTag({ content: f.text });
    for (const f of outputFiles)
      if (f.path.endsWith(".js")) await page.addScriptTag({ content: f.text });
    await page.getByLabel("Expand 0.png").waitFor();
    assert.equal(await page.getByLabel("Next preview").count(), 0);
    const rows = await page
      .locator("main img")
      .evaluateAll(
        (imgs) => new Set(imgs.map((i) => i.getBoundingClientRect().top)).size,
      );
    assert.equal(rows, mobile ? 3 : 2);
    await page.getByLabel("Expand 0.png").click();
    const rail = page.getByLabel("Gallery thumbnails");
    await rail.waitFor();
    assert.equal(await rail.getByRole("button").count(), 6);
    const selected = () =>
      rail.locator("[aria-pressed=true]").getAttribute("title");
    await page.getByLabel("Previous preview").click();
    assert.equal(await selected(), "5.png");
    await page.keyboard.press("ArrowRight");
    assert.equal(await selected(), "0.png");
    await rail.getByLabel("Show 2.png").click();
    assert.equal(await selected(), "2.png");
    if (mobile) {
      const cdp = await page.context().newCDPSession(page);
      for (let i = 0; i <= 6; i++)
        await cdp.send("Input.dispatchTouchEvent", {
          type: i === 0 ? "touchStart" : i === 6 ? "touchEnd" : "touchMove",
          touchPoints: i === 6 ? [] : [{ x: 270 - i * 30, y: 240 }],
        });
      await rail.locator('[title="3.png"][aria-pressed=true]').waitFor();
    }
    await page.getByLabel("Exit fullscreen").click();
    await rail.waitFor({ state: "detached" });
    await page.close();
    console.log(
      mobile ? "Mobile dialog and touch passed" : "Desktop gallery passed",
    );
  }
} finally {
  await browser.close();
}
