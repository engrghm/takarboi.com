// Draws the share picture assets/img/og.png (1200×630) from _dev/og.html.
// usage: node _dev/og.mjs     (uses the browser helper in E:/Websit/Sompodnama/ui-tests)
import { open, sleep } from "file:///E:/Websit/Sompodnama/ui-tests/cdp.mjs";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const SRC = "E:/Websit/takarboi.com/_dev/og.html", OUT = "E:/Websit/takarboi.com/assets/img/og.png";
const t = await open({ W: 1200, H: 630, url: "about:blank", wait: 300, blocked: [] });
await t.send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
await t.send("Page.navigate", { url: pathToFileURL(SRC).href });
await sleep(900);
await t.js(`await document.fonts.ready; return 1;`);
const r = await t.send("Page.captureScreenshot", { format: "png" });
writeFileSync(OUT, Buffer.from(r.result.data, "base64"));
console.log("wrote", OUT);
await t.close?.(); process.exit(0);
