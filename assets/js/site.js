// takarboi.com: the phone menu's script (the motion layer has its own, motion.js). The site works
// without it; this just closes the phone menu nicely.
(function () {
  var menu = document.querySelector(".menu");
  if (!menu) return;
  document.addEventListener("click", function (e) {
    if (menu.open && !menu.contains(e.target)) menu.open = false;
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); }
  });
  menu.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".menu-panel a")) menu.open = false;
  });
})();
