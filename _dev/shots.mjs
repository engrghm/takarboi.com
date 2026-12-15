// Screenshots of টাকার বই for the website, made with MADE-UP data only.
// The app runs from the local copy at http://127.0.0.1:8080/ with Firebase blocked (see ui-tests/cdp.mjs),
// so nothing here touches a real account. Output: ../assets/img/shots/*.webp
// Every picture is made at several pixel densities, each drawn fresh by the browser at that density
// (not enlarged), so phones, tablets and 4K/8K screens each get one that is sharp for them:
//   phone pictures: NAME (2×, the name the pages use), NAME-1170 (3×), NAME-1560 (4×)
//   computer picture: desktop (1×), desktop-2560 (2×), desktop-3840 (3×)
// build.mjs lists the sizes that exist in each picture's srcset. There is no 1× phone picture on purpose:
// Chrome then picks the next smaller file on 2× screens (Macs, many phones), softer than the 2× one.
// usage: node _dev/shots.mjs
import { open, signup, sleep } from "file:///E:/Websit/Sompodnama/ui-tests/cdp.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = "E:/Websit/takarboi.com/assets/img/shots";
const TMP = join(tmpdir(), "takarboi-shots");   // raw pictures before they are made small
mkdirSync(OUT, { recursive: true }); mkdirSync(TMP, { recursive: true });

// six months of an ordinary family's money, written the way people write it
const SEED = `const s = JSON.parse(localStorage.getItem("tk-auth-session-v1")); const pfx = "tk-u-" + s.uid + "-";
  const now = new Date(); const today = now.getDate(); let n = 0;
  const month = [
    ["in", 45000, "salary", "মাসের বেতন", 1, "10:05"], ["in", 8000, "rent_in", "দোকান ভাড়া", 5, "18:20"], ["in", 6500, "side", "ফ্রিল্যান্স কাজ", 18, "21:10"],
    ["out", 15000, "rent", "বাসা ভাড়া", 2, "09:30"], ["out", 1450, "bazar", "কাঁচাবাজার", 3, "08:15"], ["out", 2300, "bazar", "চাল, ডাল, তেল", 9, "19:40"],
    ["out", 1850, "bazar", "মাছ আর মাংস", 13, "08:05"], ["out", 620, "bazar", "সবজি", 22, "08:30"], ["out", 1280, "bills", "বিদ্যুৎ বিল", 8, "12:00"],
    ["out", 1000, "bills", "ইন্টারনেট বিল", 10, "12:10"], ["out", 300, "bills", "মোবাইল রিচার্জ", 12, "20:45"], ["out", 240, "travel", "অফিসের যাতায়াত", 4, "08:50"],
    ["out", 180, "travel", "রিকশা ভাড়া", 11, "18:30"], ["out", 120, "food", "চা-নাস্তা", 6, "17:15"], ["out", 950, "food", "রেস্টুরেন্টে খাওয়া", 20, "21:00"],
    ["out", 540, "health", "ওষুধ", 14, "11:20"], ["out", 2500, "edu", "স্কুলের বেতন", 7, "10:30"], ["out", 3000, "family", "মায়ের জন্য", 6, "19:00"],
    ["out", 1200, "shopping", "বাচ্চার জুতা", 16, "17:45"]
  ];
  for(let m = 0; m < 6; m++){
    const d0 = new Date(now.getFullYear(), now.getMonth() - m, 1); const ym = d0.getFullYear() + "-" + String(d0.getMonth()+1).padStart(2,"0");
    const entries = [];
    month.forEach((r, i)=>{ const day = r[4]; if(m === 0 && day > today) return;
      const wob = 1 + ((m * 7 + i * 3) % 9 - 4) / 40; // a little different every month
      const amount = r[0] === "in" && r[2] === "salary" ? r[1] : Math.round(r[1] * wob / 10) * 10;
      entries.push({id: "s" + m + "_" + i, type: r[0], amount, cat: r[2], note: r[3], date: ym + "-" + String(day).padStart(2,"0"), time: r[5], ts: m * 100 + i}); n++; });
    if(m === 0) entries.push({id: "s0_w", type: "out", amount: 2800, cat: "shopping", note: "শীতের কাপড়", date: ym + "-" + String(Math.min(today, 12)).padStart(2,"0"), time: "16:10", ts: 99});
    localStorage.setItem(pfx + "doc-cash-b1-" + ym, JSON.stringify({entries}));
  }
  return n;`;

const H = `const ymd = (x)=> x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
  const plus = (n)=>{ const x = new Date(); x.setDate(x.getDate()+n); return ymd(x); }; const today = ymd(new Date());
  const fire = (id, ev)=> $(id).dispatchEvent(new Event(ev || "input", {bubbles:true}));`;
const nav = (v) => `(document.querySelector('.dock-btn[data-view="${v}"]') || document.querySelector('.tabs button[data-view="${v}"]')).click()`;
const mode = (m) => `document.querySelector('#cash-modes [data-cmode="${m}"]').click()`;
const tidy = `const b = $("pwa-banner"); if(b) b.hidden = true; window.scrollTo(0, 0); document.querySelectorAll(".toast,#toast").forEach(x=>x.hidden = true);`;

let SUFFIX = "";   // which density is being made: "" for the pages' own name, else "-<width in pixels>"
async function snap(t, name, { full = false } = {}) {
  await sleep(500);
  const p = { format: "webp", quality: 86 };
  if (full) { const m = await t.send("Page.getLayoutMetrics"); const h = Math.min(2400, Math.ceil(m.result.cssContentSize.height)); p.clip = { x: 0, y: 0, width: t.W, height: h, scale: 1 }; p.captureBeyondViewport = true; }
  const r = await t.send("Page.captureScreenshot", p);
  writeFileSync(OUT + "/" + name + SUFFIX + ".webp", Buffer.from(r.result.data, "base64"));
  console.log("wrote", name + SUFFIX);
}

async function phone(scheme, all, dpr = 2) {
  const t = await open({ W: 390, H: 844, scheme, out: TMP });
  await t.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: dpr, mobile: true });
  await sleep(600);
  if (all) { await t.js(tidy); await snap(t, "gate"); }
  console.log("signed up", await signup(t)); await sleep(600);
  console.log("entries", await t.js(SEED));
  await t.js(`location.reload();`); await sleep(3500);
  await t.js(tidy); await snap(t, scheme === "dark" ? "home-dark" : "home");
  if (!all) { t.close(); return; }
  await t.js(`${nav("cash")}; await new Promise(r=>setTimeout(r,800)); ${tidy}`); await snap(t, "cash");
  // the month's report before the loan and debts below change the month
  await t.js(`${mode("reports")}; await new Promise(r=>setTimeout(r,1200)); ${tidy}`); await snap(t, "reports");
  // three people in পাওনা-দেনা, with no phone numbers: a made-up number could be a real person's
  await t.js(`${mode("debts")}; await new Promise(r=>setTimeout(r,600));`);
  for (const [k, name, amt, due, phoneNo, cash] of [["gave", "করিম", "5000", 6, "", true], ["got", "সালমা", "1500", 10, "", false], ["gave", "রহিম ভাই", "700", -2, "", false]]) {
    const r = await t.jsg(`${H} $("d-${k}").checked = true; fire("d-${k}", "change"); await w(80); $("d-name").value = ${JSON.stringify(name)}; $("d-amt").value = ${JSON.stringify(amt)}; $("d-date").value = plus(-12);
      $("d-due").value = plus(${due}); if($("d-phone")) $("d-phone").value = ${JSON.stringify(phoneNo)}; $("d-cash").checked = ${cash}; $("d-submit").click(); await w(900); return $("d-err").textContent;`);
    console.log("debt", name, JSON.stringify(r));
  }
  // show the people, not the empty form above them
  await t.js(`${tidy} await w(200); const y = $("debt-list").getBoundingClientRect().top + scrollY - 250; window.scrollTo(0, Math.max(0, y)); await w(400);`);
  await snap(t, "debts");
  // a bank loan taken a few months ago, its first two installments paid
  const ln = await t.jsg(`${H} ${mode("loans")}; await w(600); $("ln-add").click(); await w(400); $("ln-name").value = "ব্যাংক"; $("ln-amt").value = "200000"; fire("ln-amt");
    $("ln-start").value = plus(-75); fire("ln-start", "change"); $("ln-n").value = "24"; fire("ln-n"); $("ln-rate").value = "11"; fire("ln-rate"); await w(200);
    $("ln-submit").click(); await w(1000);
    const card = ()=> [...document.querySelectorAll("#loan-list .loan-p")].find(x=>x.querySelector(".debt-n b").textContent === "ব্যাংক");
    let paid = 0;
    for(let i = 0; i < 2; i++){ const c = card(); if(c.querySelector(".debt-h").getAttribute("aria-expanded") !== "true"){ c.querySelector(".debt-h").click(); await w(300); }
      const b = [...card().querySelectorAll(".debt-body > .backup-row button")].find(x=>x.textContent.includes("কিস্তি দিলাম")); if(!b) break; b.click(); await w(400);
      const f = document.querySelector("#loan-list form.ln-mini"); if(!f) break; f.querySelector('button[type="submit"]').click(); await w(1000); paid++; }
    return {err: $("ln-err").textContent, paid, list: $("loan-list").innerText.slice(0, 200)};`);
  console.log("loan", JSON.stringify(ln));
  await t.js(tidy); await snap(t, "loans");
  // three monthly budgets, picked by the names people see
  const bg = await t.jsg(`${H} ${mode("budget")}; await w(700); const f = $("cash-budget").querySelector("form"); if(!f) return "no form"; const out = [];
    for(const [cat, amt] of [["বাজার", "9000"], ["বিল", "4000"], ["খাবার", "1500"]]){
      const fm = $("cash-budget").querySelector("form"); const sel = fm.querySelector("select"); const op = [...sel.options].find(o=>o.textContent.includes(cat)); if(!op){ out.push("no " + cat); continue; }
      sel.value = op.value; sel.dispatchEvent(new Event("change", {bubbles:true})); await w(100);
      const inp = [...fm.querySelectorAll("input")].find(x=>x.type !== "hidden" && x.type !== "radio" && x.type !== "checkbox"); inp.value = amt; inp.dispatchEvent(new Event("input", {bubbles:true}));
      fm.querySelector('button[type="submit"]').click(); await w(800); out.push(cat); }
    return out.join(",");`);
  console.log("budgets", JSON.stringify(bg));
  await t.js(`${tidy}`); await snap(t, "budget");
  console.log("errors on the page:", JSON.stringify(t.excs));
  t.close();
}

async function desktop(dpr = 1) {
  const t = await open({ W: 1280, H: 800, scheme: "light", out: TMP });
  if (dpr !== 1) await t.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: dpr, mobile: false });
  console.log("signed up", await signup(t)); await sleep(600);
  await t.js(SEED); await t.js(`location.reload();`); await sleep(3500);
  await t.js(tidy); await snap(t, "desktop");
  // desktop-cash is not on any page; it is made at 1× only, as before
  if (dpr === 1) { await t.js(`${nav("cash")}; await new Promise(r=>setTimeout(r,900)); ${tidy}`); await snap(t, "desktop-cash"); }
  t.close();
}

for (const dpr of [2, 3, 4]) {
  SUFFIX = dpr === 2 ? "" : "-" + 390 * dpr;
  await phone("light", true, dpr);
  await phone("dark", false, dpr);
}
for (const dpr of [1, 2, 3]) {
  SUFFIX = dpr === 1 ? "" : "-" + 1280 * dpr;
  await desktop(dpr);
}
process.exit(0);
