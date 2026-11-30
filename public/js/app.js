import { watchUser, login, register, loginGoogle, logout, loadProgress, saveProgress, auth } from "./firebase.js";
import { getQuestions, VI_SECTIONS } from "./exercises.js";
import { ALPHABET } from "./alphabet.js";
import { SOUND_GROUPS, lessonByKey, snd, sndFile, wordFile } from "./sounds.js";
import { MATH_SECTIONS, LEVELS, NUM_WORDS, countQuestions, nFile, qFile, qText, CMP, cFile, cmpQuestions, SIZE_SCALE } from "./math.js";
import { ADD_GROUPS, ADD_LESSONS, addQuestions, addVisual, addResult, addSteps, numWords } from "./add.js";
import { VIDEO_GROUPS, videoList, videoTitle } from "./video.js";
import { SPELL_GROUPS, spellLesson, spellClips, TONES } from "./spell.js";
import { VAN_LEVELS, vanLesson, vanFile, vanWordFile, vanSay, plain, markWord } from "./van.js";

const $ = id => document.getElementById(id);
const NAMES = { math: "Toán", vi: "Tiếng Việt", en: "Tiếng Anh" };
const ICONS = { math: "🧮", vi: "📖", en: "🌍" };
const COLORS = { math: "var(--sky)", vi: "var(--coral)", en: "#f5a623" };
const state = { user: null, stars: 0, history: [], subject: null, section: null, back: "s-vi", lesson: null, lessonFrom: "s-explore", spell: null, qs: [], i: 0, got: 0 };

// Hiện một màn hình; mọi màn hình trừ đăng nhập nằm trong khung có thanh điều hướng
let ytPlayer = null, ytReady = null, vToken = 0;   // trình phát YouTube
function show(id) {
  if (id !== "s-video") stopVideo();
  document.querySelectorAll(".screen").forEach(s => s.classList.add("hidden"));
  $("shell").classList.toggle("hidden", id === "s-auth");
  $(id).classList.remove("hidden");
  const tab = ["s-history", "s-stats", "s-info"].includes(id) ? id : "s-home";
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("on", b.dataset.view === tab));
  if (id === "s-history") renderHistory();
  if (id === "s-stats") renderStats();
  if (id === "s-info") renderInfo();
}
document.querySelectorAll(".nav-btn").forEach(b => b.addEventListener("click", () => show(b.dataset.view)));

// ---------- Âm thanh & hiệu ứng ----------
function speak(text, lang = "vi-VN") {
  if (!("speechSynthesis" in window) || !text) return;
  speechSynthesis.cancel(); sayId++; player.pause();
  const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = .85; speechSynthesis.speak(u);
}
// ----- Bảng chữ cái: phát file âm thanh có sẵn (giống nhau trên mọi thiết bị) -----
// Dùng 1 thẻ Audio duy nhất để iPhone/Safari không chặn khi phát nối tiếp.
const player = new Audio();
const sleep = ms => new Promise(r => setTimeout(r, ms));
function playFile(src) {
  return new Promise((res, rej) => {
    player.onended = player.onpause = res; player.onerror = () => rej(new Error("no audio"));
    player.src = src; player.play().catch(rej);
  });
}
function speakAsync(text) {   // dự phòng: giọng máy khi chưa có file
  return new Promise(res => {
    if (!("speechSynthesis" in window)) return res();
    const u = new SpeechSynthesisUtterance(text); u.lang = "vi-VN"; u.rate = .8; u.onend = u.onerror = res;
    speechSynthesis.speak(u);
  });
}
let sayId = 0;
// Phát lần lượt các [file âm thanh, văn bản dự phòng]; thiếu file thì dùng giọng máy
async function playSeq(items, gap = 450, onStep) {
  const id = ++sayId;
  player.pause(); if ("speechSynthesis" in window) speechSynthesis.cancel();
  for (const [k, [src, text]] of items.entries()) {
    if (id !== sayId) return;
    onStep?.(k);
    try { await playFile(src); } catch { if (id !== sayId) return; await sleep(100); await speakAsync(text); }
    if (id !== sayId) return;
    await sleep(gap);
  }
  if (id === sayId) onStep?.(-1);
}
const sayLetter = a => playSeq([[`audio/letters/${a.id}.mp3`, a.n], [`audio/words/${a.id}.mp3`, a.w]]);
const sayQ = q => q.clips ? playSeq(q.clips, 350) : speak(q.speak || q.prompt, q.lang);
function beep(ok) {
  try {
    const c = new AudioContext(), o = c.createOscillator(), g = c.createGain();
    o.frequency.value = ok ? 660 : 200; o.connect(g); g.connect(c.destination);
    g.gain.setValueAtTime(.15, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .3);
    o.start(); o.stop(c.currentTime + .3);
  } catch {}
}
function confetti() {
  const cv = $("fx"), x = cv.getContext("2d"); cv.width = innerWidth; cv.height = innerHeight;
  const cols = ["#FFD23F","#FF6B6B","#5CC8FF","#3DBE7A"];
  const ps = Array.from({ length: 90 }, () => ({ x: cv.width / 2, y: cv.height / 2, vx: (Math.random() - .5) * 14, vy: Math.random() * -14 - 3, c: cols[Math.random() * 4 | 0], s: 6 + Math.random() * 6 }));
  let f = 0;
  (function draw() {
    x.clearRect(0, 0, cv.width, cv.height);
    ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .4; x.fillStyle = p.c; x.fillRect(p.x, p.y, p.s, p.s); });
    if (++f < 80) requestAnimationFrame(draw); else x.clearRect(0, 0, cv.width, cv.height);
  })();
}

// ---------- Đăng nhập / Đăng ký ----------
const msgs = { "auth/invalid-credential": "Sai email hoặc mật khẩu.", "auth/email-already-in-use": "Email này đã có tài khoản.",
  "auth/weak-password": "Mật khẩu cần ít nhất 6 ký tự.", "auth/invalid-email": "Email chưa đúng định dạng." };
async function doAuth(fn) {
  $("authMsg").textContent = "";
  try { await fn($("email").value.trim(), $("password").value); }
  catch (e) { $("authMsg").textContent = msgs[e.code] || "Có lỗi, hãy thử lại."; }
}
$("authForm").addEventListener("submit", e => { e.preventDefault(); doAuth(login); });
$("btnRegister").addEventListener("click", () => { if ($("authForm").reportValidity()) doAuth(register); });
$("btnLogout").addEventListener("click", logout);
$("btnGoogle").addEventListener("click", async () => {
  $("authMsg").textContent = "";
  try { await loginGoogle(); }
  catch (e) {
    if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
    $("authMsg").textContent = e.code === "auth/popup-blocked" ? "Trình duyệt đang chặn cửa sổ đăng nhập, hãy cho phép rồi thử lại."
      : e.code === "auth/unauthorized-domain" ? "Tên miền chưa được thêm vào Firebase."
      : "Không đăng nhập được bằng Google, hãy thử lại.";
  }
});

watchUser(async user => {
  state.user = user;
  if (!user) return show("s-auth");
  const p = await loadProgress(user.uid);
  state.stars = p.stars || 0; state.history = p.history || [];
  $("starCount").textContent = state.stars;
  show("s-home");
});

// ---------- Lịch sử, thống kê, thông tin ----------
const fmt = ts => new Date(ts).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const EMPTY = '<p class="empty">Bé chưa học bài nào.<br>Hãy chọn một môn ở Trang chủ nhé! 🌈</p>';

const secTitle = h => { if (h.section?.startsWith("snd:")) return " · Khám phá chữ và âm"; if (h.section?.startsWith("van:")) return " · Bé khám phá vần"; if (h.section?.startsWith("spell:")) return " · Đánh vần"; if (h.section?.startsWith("video:")) return " · Xem video"; if (h.section?.startsWith("count:")) return " · Đếm số lượng"; if (h.section?.startsWith("cmp:")) return " · So sánh"; if (h.section?.startsWith("add:")) return " · Phép cộng";
  const x = VI_SECTIONS.find(v => v.id === h.section); return x ? " · " + x.title : ""; };
function renderHistory() {
  const box = $("historyList");
  if (!state.history.length) { box.innerHTML = EMPTY; return; }
  box.innerHTML = [...state.history].sort((a, b) => b.ts - a.ts).slice(0, 50).map(h =>
    `<div class="row"><span class="e">${ICONS[h.subject] || "📘"}</span>${NAMES[h.subject] || ""}${secTitle(h)}
     <span>${h.section?.startsWith("video:") ? "Đã xem xong video" : `${h.correct}/${h.total} câu đúng ngay lần đầu`}</span><small>${fmt(h.ts)}</small></div>`).join("");
}
function renderStats() {
  const H = state.history, sum = k => H.reduce((n, h) => n + h[k], 0);
  $("stStars").textContent = state.stars; $("stSessions").textContent = H.length;
  $("stRate").textContent = (sum("total") ? Math.round(sum("correct") / sum("total") * 100) : 0) + "%";
  $("statSubjects").innerHTML = Object.keys(NAMES).map(k => {
    const hs = H.filter(h => h.subject === k), c = hs.reduce((n, h) => n + h.correct, 0), t = hs.reduce((n, h) => n + h.total, 0);
    const pct = t ? Math.round(c / t * 100) : 0;
    return `<div class="row col"><div>${ICONS[k]} ${NAMES[k]} <small>${hs.length} bài · ${c}/${t} câu đúng (${pct}%)</small></div>
      <div class="meter"><i style="width:${pct}%;background:${COLORS[k]}"></i></div></div>`;
  }).join("");
}
function renderInfo() {
  const u = auth.currentUser; if (!u) return;
  $("infoEmail").textContent = u.displayName ? `${u.displayName} (${u.email})` : u.email;
  const t = u.metadata.creationTime;
  $("infoSince").textContent = "Tham gia từ " + (t ? new Date(t).toLocaleDateString("vi-VN") : "—");
}

// ---------- Học ----------
const SUBJECT_MENU = { vi: "s-vi", math: "s-math" };   // môn có màn hình chọn bài riêng
document.querySelectorAll(".subject").forEach(b => b.addEventListener("click", () =>
  SUBJECT_MENU[b.dataset.subject] ? show(SUBJECT_MENU[b.dataset.subject]) : start(b.dataset.subject)));

// Màn hình chọn phần học của môn Tiếng Việt (nội dung là hằng số trong exercises.js)
$("viGrid").innerHTML = VI_SECTIONS.map((x, i) =>
  `<button class="sec" data-sec="${x.id}" style="background:${x.color}">
     <span class="sec-top"><span class="sec-ico">${x.icon}</span><span class="sec-num">${String(i + 1).padStart(2, "0")}</span></span>
     <b>${x.title}</b><small>${x.desc}</small></button>`).join("");
$("viGrid").addEventListener("click", e => { const b = e.target.closest(".sec"); if (!b) return;
  const to = { letters: "s-alpha", sounds: "s-sound", spell: "s-spell-list", video: "s-video-list" }[b.dataset.sec];
  if (to) show(to); else { state.back = "s-vi"; start("vi", b.dataset.sec); } });
$("btnViBack").addEventListener("click", () => show("s-home"));

// Bảng chữ cái: bấm vào chữ để nghe đọc (dữ liệu là hằng số trong alphabet.js)
$("alphaGrid").innerHTML = ALPHABET.map((a, i) =>
  `<button class="letter" data-i="${i}" aria-label="Chữ ${a.u}, ${a.w}">
     <span class="lt"><b class="up">${a.u}</b><b class="lo">${a.l}</b></span>
     <span class="pic">${a.e}</span><span class="nm">${a.w}</span></button>`).join("");
$("alphaGrid").addEventListener("click", e => {
  const b = e.target.closest(".letter"); if (!b) return;
  const a = ALPHABET[b.dataset.i];
  sayLetter(a);
  b.classList.remove("on"); void b.offsetWidth; b.classList.add("on");
});
$("btnAlphaBack").addEventListener("click", () => show("s-vi"));

// Thế giới âm › Khám phá chữ và âm (dữ liệu là hằng số trong sounds.js)
$("btnSoundBack").addEventListener("click", () => show("s-vi"));
$("goExplore").addEventListener("click", () => show("s-explore"));
$("btnExploreBack").addEventListener("click", () => show("s-sound"));
$("btnLessonBack").addEventListener("click", () => show(state.lessonFrom));
$("exploreList").innerHTML = SOUND_GROUPS.map(g =>
  `<div class="grp"><h3>${g.title}${g.star ? ' <span class="star">⭐ Nên học trước</span>' : ""}</h3><div class="lessons">${
    g.lessons.map((l, i) => `<button class="lesson" data-key="${g.id}${i + 1}"><span class="ln">Bài ${i + 1}</span><b>${l[0]} – ${l[1]}</b><small>${l[2]}</small></button>`).join("")}</div></div>`).join("");
$("exploreList").addEventListener("click", e => { const b = e.target.closest(".lesson"); if (b) openLesson(b.dataset.key); });
// Tô đậm, đổi màu phần âm đang học trong từ (q → "qu")
const hlWord = (w, c) => { const p = c === "q" ? "qu" : c; return w.startsWith(p) ? `<b class="hl">${p}</b>${w.slice(p.length)}` : w; };
// Trang bài học dùng chung cho Khám phá chữ và âm / Bé khám phá vần
// d = { title, desc, from, play, panels: [{ label, say, src, words: [{ say, src, e, html }] }] }
function renderLesson(d) {
  state.lesson = d.play; state.lessonFrom = d.from;
  $("lessonTitle").textContent = d.title; $("lessonDesc").textContent = d.desc + " · Bấm vào chữ hoặc hình để nghe 🔊";
  $("lessonBody").className = "pair n" + d.panels.length;
  $("lessonBody").innerHTML = d.panels.map((p, i) =>
    `<div class="panel p${i}"><button class="bigl" data-say="${p.say}" data-src="${p.src}">${p.label}</button><div class="wds">${
      p.words.map(w => `<button class="wd" data-say="${w.say}" data-src="${w.src}"><span>${w.e}</span><em>${w.html}</em></button>`).join("")}</div></div>`).join("");
  show("s-lesson");
}
function openLesson(key) {
  const L = lessonByKey(key);
  renderLesson({ title: `${L.x} – ${L.y}`, desc: L.desc, from: "s-explore", play: "snd:" + key,
    panels: [L.x, L.y].map((c, i) => ({ label: c, say: snd(c), src: sndFile(c),
      words: L.words[i].map(([w, e], j) => ({ say: w, src: wordFile(c, j), e, html: hlWord(w, c) })) })) });
}
// Bé khám phá vần
$("goVan").addEventListener("click", () => show("s-van"));
$("btnVanBack").addEventListener("click", () => show("s-sound"));
$("vanList").innerHTML = VAN_LEVELS.map(g =>
  `<div class="grp"><h3>${g.title} <small>${g.sub}</small></h3><div class="lessons">${
    g.lessons.map((l, i) => `<button class="lesson${l.length > 2 ? " l3" : ""}" data-key="${g.id}-${i + 1}"><span class="ln">Bài ${i + 1}</span><b>${l.join(" – ")}</b><small>${
      l.map(v => plain(vanLesson(`${g.id}-${i + 1}`).words[l.indexOf(v)][0][0])).join(" – ")}</small></button>`).join("")}</div></div>`).join("");
$("vanList").addEventListener("click", e => { const b = e.target.closest(".lesson"); if (b) openVan(b.dataset.key); });
function openVan(key) {
  const L = vanLesson(key);
  renderLesson({ title: L.vans.join(" – "), desc: L.desc, from: "s-van", play: "van:" + key,
    panels: L.vans.map((v, i) => ({ label: v, say: vanSay(v), src: vanFile(v),
      words: L.words[i].map(([w, e], j) => ({ say: plain(w), src: vanWordFile(v, j), e, html: markWord(w) })) })) });
}
$("lessonBody").addEventListener("click", e => { const b = e.target.closest("[data-say]"); if (b) playSeq([[b.dataset.src, b.dataset.say]]); });
$("btnLessonPlay").addEventListener("click", () => { state.back = "s-lesson"; start("vi", state.lesson); });

// ---------- Đánh vần: âm đầu + vần = tiếng, + thanh = từ ----------
$("spellList").innerHTML = SPELL_GROUPS.map(g => `<div class="grp"><h3>${g.title} <small>${g.sub}</small></h3><div class="lessons">${
  g.lessons.map(l => `<button class="lesson l3" data-key="${l.key}"><span class="ln">${l.tag}</span><b>${l.label}</b><small>${l.small}</small></button>`).join("")}</div></div>`).join("");
$("spellList").addEventListener("click", e => { const b = e.target.closest(".lesson"); if (b) openSpell(b.dataset.key); });
$("btnSpellListBack").addEventListener("click", () => show("s-vi"));
$("btnSpellBack").addEventListener("click", () => show("s-spell-list"));
$("btnSpellPlay").addEventListener("click", () => { state.back = "s-spell"; start("vi", "spell:" + state.spell.key); });
const curWord = () => state.spell.words[state.spell.i];
const markBox = k => document.querySelectorAll("#spStage .sp-box").forEach((b, i) => b.classList.toggle("on", i === k));
function openSpell(key) {
  const L = spellLesson(key); state.spell = { key, words: L.words, i: 0 };
  $("spellTitle").textContent = "Đánh vần – " + L.title;
  $("spStrip").innerHTML = L.words.map((w, i) => `<button class="thumb" data-i="${i}"><span>${w.e}</span>${w.word}</button>`).join("");
  showWord(0); show("s-spell");
}
function showWord(i) {
  const S = state.spell, n = S.words.length; S.i = (i % n + n) % n;
  const w = curWord(), t = TONES[w.tone];
  $("spStage").innerHTML = `<div class="sp-pic">${w.e}</div><div class="sp-eq">
    <button class="sp-box o" data-i="0"><small>âm đầu</small><b>${w.onset}</b></button><i>+</i>
    <button class="sp-box v" data-i="1"><small>vần</small><b>${w.van}</b></button><i>=</i>
    <button class="sp-box s" data-i="2"><small>tiếng</small><b>${w.onset}${w.van}</b></button><i>+</i>
    <button class="sp-box t" data-i="3"><small>thanh ${t.name}</small><b>${t.mark}</b></button><i>=</i>
    <button class="sp-box w" data-i="4"><small>từ</small><b><span class="co">${w.onset}</span><span class="cv">${w.vt}</span></b></button></div>`;
  document.querySelectorAll("#spStrip .thumb").forEach((b, k) => b.classList.toggle("on", k === S.i));
  document.querySelector("#spStrip .thumb.on")?.scrollIntoView({ block: "nearest", inline: "center" });
}
$("spStage").addEventListener("click", e => { const b = e.target.closest(".sp-box"); if (!b) return;
  const k = +b.dataset.i; playSeq([spellClips(curWord())[k]], 0, j => markBox(j < 0 ? -1 : k)); });
$("spGo").addEventListener("click", () => playSeq(spellClips(curWord()), 400, markBox));
$("spPrev").addEventListener("click", () => showWord(state.spell.i - 1));
$("spNext").addEventListener("click", () => showWord(state.spell.i + 1));
$("spStrip").addEventListener("click", e => { const b = e.target.closest(".thumb"); if (b) showWord(+b.dataset.i); });

// ---------- Xem video (YouTube nhúng) ----------
$("videoList").innerHTML = VIDEO_GROUPS.map(g => `<div class="grp"><h3>${g.title} <small>${g.sub}</small></h3><div class="lessons">${
  g.items.map(v => `<button class="lesson l3" data-no="${v.no}"><span class="ln">Bài ${v.no}</span><b>${v.label}</b><small>${v.small}</small></button>`).join("")}</div></div>`).join("");
$("videoList").addEventListener("click", e => { const b = e.target.closest(".lesson"); if (b) openVideo(+b.dataset.no); });
$("btnVideoListBack").addEventListener("click", () => show("s-vi"));
$("btnVideoBack").addEventListener("click", () => show("s-video-list"));
function stopVideo() { vToken++; try { ytPlayer?.destroy(); } catch {} ytPlayer = null; }   // rời trang thì dừng tiếng
function loadYT() {
  if (window.YT?.Player) return Promise.resolve();
  return ytReady ??= new Promise((res, rej) => {
    window.onYouTubeIframeAPIReady = res; setTimeout(() => rej(new Error("timeout")), 12000);
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => rej(new Error("offline")); document.head.appendChild(s);
  }).catch(e => { ytReady = null; throw e; });
}
async function openVideo(no) {
  const i = videoList.findIndex(v => v.no === no), v = videoList[i]; if (!v) return;
  stopVideo(); const t = vToken;
  $("videoTitle").textContent = videoTitle(v); $("vMsg").textContent = ""; show("s-video");
  $("videoPrev").onclick = () => openVideo(videoList[i - 1].no); $("videoNext").onclick = () => openVideo(videoList[i + 1].no);
  $("videoPrev").disabled = i === 0; $("videoNext").disabled = i === videoList.length - 1;
  $("ytBox").innerHTML = '<p class="empty">Đang tải video…</p>';
  try {
    await loadYT(); if (t !== vToken) return;
    $("ytBox").innerHTML = '<div id="ytMount"></div>';
    ytPlayer = new YT.Player("ytMount", { width: "100%", height: "100%", videoId: v.id, host: "https://www.youtube-nocookie.com",
      playerVars: { rel: 0, playsinline: 1, modestbranding: 1 }, events: { onStateChange: e => { if (e.data === 0) videoEnded(v); } } });
  } catch { if (t === vToken) $("ytBox").innerHTML = '<p class="empty">Không tải được video 😢<br>Hãy kiểm tra mạng rồi thử lại.</p>'; }
}
async function videoEnded(v) {           // xem hết video: thưởng 1 sao cho lần đầu tiên
  const key = "video:" + v.no;
  if (state.history.some(h => h.section === key)) { $("vMsg").textContent = "Bé xem lại video rồi, giỏi quá! 👏"; return; }
  state.stars++; $("starCount").textContent = state.stars; $("vMsg").textContent = "Xem xong rồi! Bé được 1 ⭐"; confetti();
  state.history.push({ subject: "vi", section: key, correct: 1, total: 1, ts: Date.now() });
  try { await saveProgress(state.user.uid, "vi", 1, 1, key); } catch (e) { console.warn("Chưa lưu được", e); }
}

// ---------- Toán › Đếm số lượng ----------
$("mathGrid").innerHTML = MATH_SECTIONS.map((x, i) =>
  `<button class="sec" data-sec="${x.id}" style="background:${x.color}"><span class="sec-top"><span class="sec-ico">${x.icon}</span><span class="sec-num">${String(i + 1).padStart(2, "0")}</span></span>
     <b>${x.title}</b><small>${x.desc}</small></button>`).join("");
$("mathGrid").addEventListener("click", e => { const b = e.target.closest(".sec"); if (b) show({ compare: "s-cmp-list", add: "s-add-list" }[b.dataset.sec] || "s-count-levels"); });
$("btnMathBack").addEventListener("click", () => show("s-home"));
$("btnLevelsBack").addEventListener("click", () => show("s-math"));
$("countLevels").innerHTML = LEVELS.map(l =>
  `<button class="sec lvl" data-level="${l.id}" style="background:${l.color}"><span class="sec-ico">${l.icon}</span><b>${l.title}</b><small>${l.desc}</small></button>`).join("");
$("countLevels").addEventListener("click", e => { const b = e.target.closest(".lvl"); if (b) startCount(+b.dataset.level); });
$("btnCountBack").addEventListener("click", () => show("s-count-levels"));

const countObjs = () => [...document.querySelectorAll("#cStage .cobj")];
function setCounted(upTo) {                                  // đánh số các vật đã đếm: 1, 2, 3...
  countObjs().forEach((b, i) => { const on = i < upTo; b.classList.toggle("done", on); b.querySelector("i").textContent = on ? i + 1 : ""; });
}
function startCount(level) {
  state.subject = "math"; state.section = "count:" + level; state.back = "s-count-levels";
  state.qs = countQuestions(level); state.i = 0; state.got = 0; $("cStars").textContent = state.stars;
  show("s-count"); renderCount();
}
function renderCount() {
  const q = state.qs[state.i]; q.missed = false; q.tapped = 0;
  $("cBar").style.width = (state.i / state.qs.length * 100) + "%"; $("cFeedback").textContent = ""; $("cPrompt").textContent = qText(q.obj);
  const cols = Math.min(q.count, 5), rows = Math.ceil(q.count / 5), st = $("cStage");
  st.style.setProperty("--cols", cols); st.style.setProperty("--rows", rows);
  st.innerHTML = Array.from({ length: q.count }, (_, i) => `<button class="cobj" style="--r:${(i * 37 % 11) - 5}deg" aria-label="${q.obj.name}">${q.obj.e}<i></i></button>`).join("");
  $("cOptions").innerHTML = q.options.map(o => `<button class="opt" data-v="${o}">${o}</button>`).join(""); $("cOptions").classList.remove("lock");
  playSeq([[qFile(q.obj), qText(q.obj)]], 0);
}
$("cStage").addEventListener("click", e => {                 // bấm từng vật để đếm: nghe "một, hai, ba..."
  const b = e.target.closest(".cobj"); if (!b || b.classList.contains("done")) return;
  const q = state.qs[state.i]; q.tapped++; b.classList.add("done"); b.querySelector("i").textContent = q.tapped;
  playSeq([[nFile(q.tapped), NUM_WORDS[q.tapped]]], 0);
});
$("cReset").addEventListener("click", () => { state.qs[state.i].tapped = 0; setCounted(0); });
$("cAuto").addEventListener("click", () => {                 // máy đếm giúp: sáng dần từng vật và đọc số
  const q = state.qs[state.i]; setCounted(0); q.tapped = q.count;
  playSeq(Array.from({ length: q.count }, (_, k) => [nFile(k + 1), NUM_WORDS[k + 1]]), 250, k => { if (k >= 0) setCounted(k + 1); });
});
$("cOptions").addEventListener("click", e => {
  const b = e.target.closest(".opt"); if (!b || $("cOptions").classList.contains("lock")) return;
  const q = state.qs[state.i], ok = +b.dataset.v === q.answer; beep(ok);
  if (!ok) { q.missed = true; b.classList.add("bad"); $("cFeedback").textContent = "Thử lại nhé! 💪 Bé hãy đếm lại từng vật."; return; }
  $("cOptions").classList.add("lock"); b.classList.add("ok"); setCounted(q.count);
  $("cFeedback").textContent = `Đúng rồi! 🎉 Có ${q.count} ${q.obj.name}`; confetti();
  if (!q.missed) { state.got++; state.stars++; }
  $("cStars").textContent = state.stars; $("starCount").textContent = state.stars;
  playSeq([[nFile(q.count), NUM_WORDS[q.count]]], 0);
  setTimeout(() => { if (++state.i < state.qs.length) renderCount(); else finish(); }, 1700);
});

// ---------- Toán › So sánh ----------
$("cmpList").innerHTML = [[2, "So sánh hai vật"], [3, "So sánh nhiều vật – tìm nhất"]].map(([n, title]) =>
  `<div class="grp"><h3>${title}</h3><div class="lessons">${CMP.filter(l => l.n === n).map((l, i) =>
    `<button class="lesson l4" data-id="${l.id}"><span class="ln">Bài ${i + 1}</span><b>${l.title}</b><small>${l.icon}</small></button>`).join("")}</div></div>`).join("");
$("cmpList").addEventListener("click", e => { const b = e.target.closest(".lesson"); if (b) startCmp(b.dataset.id); });
$("btnCmpListBack").addEventListener("click", () => show("s-math"));
$("btnCmpBack").addEventListener("click", () => show("s-cmp-list"));
function startCmp(id) {
  state.subject = "math"; state.section = "cmp:" + id; state.back = "s-cmp-list";
  state.qs = cmpQuestions(id); state.i = 0; state.got = 0; $("mStars").textContent = state.stars; show("s-cmp"); renderCmp();
}
const cmpBtn = (i, cls, inner, st = "") => `<button class="citem ${cls}" data-i="${i}" style="${st}">${inner}</button>`;
function cmpHTML(q) {
  const it = q.items;
  switch (q.type) {
    case "size":   return it.map((x, i) => cmpBtn(i, "", x.e, `--s:${SIZE_SCALE[x.v]}`)).join("");
    case "tower":  return it.map((x, i) => cmpBtn(i, "tw", Array.from({ length: x.v }, () => `<i style="background:${x.color}"></i>`).join(""))).join("");
    case "ribbon": return it.map((x, i) => cmpBtn(i, "rb", `<i style="width:${x.v}%;--c:${x.color}"></i>`)).join("");
    case "count":  return it.map((x, i) => cmpBtn(i, "cb", x.e.repeat(x.v))).join("");
    case "number": return it.map((x, i) => cmpBtn(i, "nb", x.v)).join("");
    default:       // weight: 2 vật đặt lên cái cân, 3 vật xếp hàng
      return it.length === 2
        ? `<div class="bal"><div class="beam">${it.map((x, i) => `<div class="pan">${cmpBtn(i, "wt", `<span>${x.e}</span><small>${x.name}</small>`)}</div>`).join("")}</div><div class="stand"></div></div>`
        : it.map((x, i) => cmpBtn(i, "wt", `<span>${x.e}</span><small>${x.name}</small>`)).join("");
  }
}
function renderCmp() {
  const q = state.qs[state.i]; q.missed = false;
  $("mBar").style.width = (state.i / state.qs.length * 100) + "%"; $("mFeedback").textContent = ""; $("mPrompt").textContent = q.text;
  $("mStage").classList.remove("lock");
  $("mStage").innerHTML = `<div class="cmp ${q.type} n${q.items.length}" style="--n:${q.items.length}">${cmpHTML(q)}</div>`;
  playSeq([[cFile(q.lesson, q.dir), q.text]], 0);
}
$("mListen").addEventListener("click", () => { const q = state.qs[state.i]; playSeq([[cFile(q.lesson, q.dir), q.text]], 0); });
$("mStage").addEventListener("click", e => {
  const b = e.target.closest(".citem"); if (!b || $("mStage").classList.contains("lock")) return;
  const q = state.qs[state.i], ok = +b.dataset.i === q.answer; beep(ok);
  if (!ok) { q.missed = true; b.classList.add("bad"); $("mFeedback").textContent = "Thử lại nhé! 💪 Bé nhìn kỹ lại nào."; setTimeout(() => b.classList.remove("bad"), 500); return; }
  $("mStage").classList.add("lock"); b.classList.add("ok");
  document.querySelectorAll("#mStage .citem").forEach(x => { if (x !== b) x.classList.add("dim"); });
  const a = q.items[q.answer], other = q.items[1 - q.answer];
  if (q.type === "weight" && q.items.length === 2) {                      // cái cân nghiêng về phía vật nặng hơn
    const heavy = q.items[0].v > q.items[1].v ? 0 : 1; $("mStage").querySelector(".beam").style.setProperty("--tilt", heavy === 0 ? "-11deg" : "11deg");
  }
  $("mFeedback").textContent = "Đúng rồi! 🎉 " + (q.type === "weight" ? `${a.name} ${q.words[q.dir]}` : q.type === "number" && q.items.length === 2 ? `${a.v} ${q.words[q.dir]} ${other.v}` : "Bé giỏi quá!");
  confetti();
  if (!q.missed) { state.got++; state.stars++; }
  $("mStars").textContent = state.stars; $("starCount").textContent = state.stars;
  setTimeout(() => { if (++state.i < state.qs.length) renderCmp(); else finish(); }, 2000);
});

// ---------- Toán › Phép cộng ----------
$("addList").innerHTML = ADD_GROUPS.map((title, g) => `<div class="grp"><h3>${title}</h3><div class="lessons">${
  ADD_LESSONS.filter(l => l.group === g + 1).map((l, i) => `<button class="lesson l5" data-id="${l.id}"><span class="ln">Bài ${i + 1}</span><b>${l.title}</b><small>${l.icon}</small></button>`).join("")}</div></div>`).join("");
$("addList").addEventListener("click", e => { const b = e.target.closest(".lesson"); if (b) startAdd(b.dataset.id); });
$("btnAddListBack").addEventListener("click", () => show("s-math"));
$("btnAddBack").addEventListener("click", () => show("s-add-list"));
function startAdd(id) {
  state.subject = "math"; state.section = "add:" + id; state.back = "s-add-list";
  state.qs = addQuestions(id); state.i = 0; state.got = 0; $("aStars").textContent = state.stars; show("s-add"); renderAdd();
}
const sayAdd = q => q.clips ? playSeq(q.clips, 0) : speak(q.text, "vi-VN");
function renderAdd() {
  const q = state.qs[state.i]; q.missed = false; q.hinted = false;
  $("aBar").style.width = (state.i / state.qs.length * 100) + "%"; $("aFeedback").textContent = ""; $("aSteps").innerHTML = "";
  $("aStage").innerHTML = addVisual(q); $("aOptions").classList.remove("lock");
  $("aOptions").innerHTML = q.options.map(o => `<button class="opt" data-v="${o}">${o}</button>`).join(""); sayAdd(q);
}
$("aListen").addEventListener("click", () => sayAdd(state.qs[state.i]));
$("aHint").addEventListener("click", () => {                  // xem cách làm: hiện từng bước (xem rồi thì không tính sao câu này)
  const q = state.qs[state.i]; q.hinted = true; $("aSteps").innerHTML = addSteps(q).map(t => `<li>${t}</li>`).join("");
});
$("aOptions").addEventListener("click", e => {
  const b = e.target.closest(".opt"); if (!b || $("aOptions").classList.contains("lock")) return;
  const q = state.qs[state.i], ok = +b.dataset.v === q.answer; beep(ok);
  if (!ok) { q.missed = true; b.classList.add("bad"); $("aFeedback").textContent = "Thử lại nhé! 💪 Bé bấm 💡 để xem cách làm."; return; }
  $("aOptions").classList.add("lock"); b.classList.add("ok"); $("aAns").textContent = q.sum; $("aAns").classList.add("done");
  if ($("aRes")) $("aRes").innerHTML = addResult(q);
  $("aFeedback").textContent = `Đúng rồi! 🎉 ${q.a} + ${q.b} = ${q.sum}`; confetti();
  if (!q.missed && !q.hinted) { state.got++; state.stars++; }
  $("aStars").textContent = state.stars; $("starCount").textContent = state.stars;
  q.sum <= 20 ? playSeq([[nFile(q.sum), numWords(q.sum)]], 0) : speak(numWords(q.sum), "vi-VN");
  setTimeout(() => { if (++state.i < state.qs.length) renderAdd(); else finish(); }, 2600);
});

async function start(subject, section = null) {
  if (subject === "math") return section.startsWith("cmp:") ? startCmp(section.slice(4)) : section.startsWith("add:") ? startAdd(section.slice(4)) : startCount(+section.split(":")[1]);
  state.subject = subject; state.section = section; state.i = 0; state.got = 0; $("quizStars").textContent = state.stars;
  state.qs = await getQuestions(subject, false, 5, section);
  show("s-quiz"); render();
}
function render() {
  const q = state.qs[state.i]; q.missed = false;
  $("barFill").style.width = (state.i / state.qs.length * 100) + "%";
  $("qEmoji").textContent = q.emoji || ""; $("qText").textContent = q.text || ""; $("qPrompt").textContent = q.prompt; $("feedback").textContent = "";
  const box = $("options"); box.innerHTML = "";
  q.options.forEach(o => {
    const b = document.createElement("button"); b.className = "opt"; b.textContent = o;
    b.onclick = () => answer(b, o === q.answer); box.appendChild(b);
  });
  sayQ(q);
}
$("btnSpeak").addEventListener("click", () => { sayQ(state.qs[state.i]); });

function answer(btn, ok) {
  if ($("options").classList.contains("lock")) return;
  const q = state.qs[state.i];
  beep(ok);
  if (!ok) { q.missed = true; btn.classList.add("bad"); $("feedback").textContent = "Thử lại nhé! 💪"; return; }
  $("options").classList.add("lock"); btn.classList.add("ok");
  $("feedback").textContent = "Đúng rồi! 🎉"; confetti();
  if (!q.missed) { state.got++; state.stars++; }   // sao cho câu đúng ngay lần đầu
  $("quizStars").textContent = state.stars; $("starCount").textContent = state.stars;
  setTimeout(() => {
    $("options").classList.remove("lock");
    if (++state.i < state.qs.length) render(); else finish();
  }, 1200);
}
async function finish() {
  const total = state.qs.length;
  $("doneStars").textContent = state.got; show("s-done"); confetti(); speak("Giỏi quá!");
  $("btnHome").textContent = ["vi", "math"].includes(state.subject) ? "Chọn bài khác" : "Về trang chủ";
  state.history.push({ subject: state.subject, section: state.section, correct: state.got, total, ts: Date.now() });
  try { await saveProgress(state.user.uid, state.subject, state.got, total, state.section); } catch (e) { console.warn("Chưa lưu được", e); }
}
const backTo = () => show(["vi", "math"].includes(state.subject) ? (state.back || "s-vi") : "s-home");
$("btnAgain").addEventListener("click", () => start(state.subject, state.section));
$("btnHome").addEventListener("click", backTo);
$("btnBack").addEventListener("click", backTo);
