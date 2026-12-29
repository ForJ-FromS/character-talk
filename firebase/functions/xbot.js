// 트위터(X) 봇 — 개인용 부가 기능. index.js가 이 파일이 있을 때만 불러요.
// jesteXbot: 15분마다 (1) 봇을 멘션한 글에 답하고 (2) 내 새 트윗을 보고 나에게 말을 걸고 (3) 하루에 정해진 횟수만큼 혼자 트윗을 올려요.
// 트위터는 2026년 2월부터 API로 다는 답글을 "글쓴이가 봇을 멘션했거나 봇의 글을 인용한 경우"로만 받아 줘요.
// 그래서 (2)는 답글이 아니라 @내아이디 로 시작하는 새 트윗(또는 인용)으로 올려요.
// jestexauth: 봇 계정을 연결하는 주소. 브라우저에서 한 번 열어 승인하면 돼요.
// 캐릭터 설정과 AI 키는 앱이 동기화해 둔 것(server)을 그대로 쓰고, 트위터 앱의 Client ID와 Client Secret은 Secret Manager에 넣어요.
// 로그인은 OAuth 2.0 (2026년 12월 이후에 만든 트위터 앱은 예전 방식인 OAuth 1.0a를 못 써요). 토큰은 xbot/auth 문서에 두고 두 시간마다 새로 받아요.
// 봇이 어디까지 읽었는지는 users/<uid>/xbot/state 문서에 적어 둬요.

const crypto = require("crypto");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret, defineString, defineInt } = require("firebase-functions/params");

const X_CLIENT_ID = defineSecret("X_CLIENT_ID"), X_CLIENT_SECRET = defineSecret("X_CLIENT_SECRET");
// 처음 올릴 때 물어봐요. 나머지는 기본값이 있고, functions/.env.<프로젝트ID> 파일에 적으면 바뀌어요.
const OWNER = defineString("XBOT_OWNER", { description: "내 트위터 아이디 (@ 없이). 봇이 이 계정의 새 트윗을 보고 말을 걸어요." });
const POSTS_PER_DAY = defineInt("XBOT_POSTS_PER_DAY", { default: 2, description: "봇이 혼자 올리는 트윗 수 (하루). 0이면 안 올려요." });
const OWNER_PER_DAY = defineInt("XBOT_OWNER_PER_DAY", { default: 6, description: "내 트윗을 보고 말을 거는 횟수 한도 (하루). 0이면 안 해요." });
const OWNER_CHANCE = defineInt("XBOT_OWNER_CHANCE", { default: 30, description: "내 트윗 하나하나에 반응할 확률 (%). 30이면 셋 중 하나꼴. 100이면 전부." });
const OWNER_STYLE = defineString("XBOT_OWNER_STYLE", { default: "mention", description: "내 트윗에 반응하는 방식. mention: @내아이디 로 시작하는 새 트윗. quote: 내 트윗을 인용 (안 되면 mention으로)." });
const MAX_REPLIES_PER_DAY = defineInt("XBOT_MAX_REPLIES_PER_DAY", { default: 40, description: "멘션에 다는 답글 수 한도 (하루, 전체)." });
const REPLY_TO = defineString("XBOT_REPLY_TO", { default: "all", description: "all: 누구의 멘션에나 답해요. owner: 내 멘션에만 답해요." });
const USE_CHAT = defineString("XBOT_USE_CHAT", { default: "yes", description: "yes: 앱에서 나눈 최근 대화를 참고해요 (나에게 답할 때와 혼자 올릴 때만)." });
const DM_PER_DAY = defineInt("XBOT_DM_PER_DAY", { default: 0, description: "내 DM에 답하는 횟수 한도(하루). 0이면 DM 기능이 꺼져요. 켜려면 트위터 앱 권한에 다이렉트 메시지를 넣고 봇 계정을 다시 연결해야 해요." });
const PHOTO_CHANCE = defineInt("XBOT_PHOTO_CHANCE", { default: 0, description: "혼자 올리는 글에 사진(Gemini가 만든 풍경·사물 사진)을 붙일 확률(%). 0이면 사진 없음. .env의 XBOT_PHOTO_KEY(Gemini 키)가 있어야 해요." });
// 사진: .env에서 읽어요. XBOT_PHOTO_KEY: Gemini API 키   XBOT_PHOTO_MODEL: 이미지 모델(기본 gemini-nano-banana-3)   XBOT_PHOTO_STYLE: 사진 분위기(영어)
const G_URL = process.env.JESTE_GEMINI_URL || "https://generativelanguage.googleapis.com/v1beta/interactions";
const PHOTO_STYLE_DEFAULT = "A casual photo taken with a phone, natural light, slightly imperfect framing, realistic, no people, no faces, no text, no watermark.";
// 앱 없이 봇만 쓸 때 (functions/persona.txt가 있으면 이 모드예요)
// 이 값들은 .env 파일에서 바로 읽어요. (defineString에 빈 기본값을 주면 배포 때마다 물어봐서요)
//   XBOT_AI_KEY: Claude 또는 Gemini API 키 (꼭 필요)   XBOT_AI: claude 또는 gemini (기본 claude)   XBOT_MODEL: 모델 이름 (비우면 기본 모델)
//   XBOT_NAME: 캐릭터 이름   XBOT_USER: 캐릭터가 나를 부르는 이름   XBOT_QUIET: 조용한 시간, 예 1-8 (기본 1-8)   XBOT_TZ: 시간대, UTC와의 차이(분). 한국 540 (기본)
const envStr = (name, dflt = "") => (name in process.env ? String(process.env[name]) : dflt).trim();
const PHOTO_KEY = { value: () => envStr("XBOT_PHOTO_KEY") }, PHOTO_MODEL = { value: () => envStr("XBOT_PHOTO_MODEL", "gemini-nano-banana-3") }, PHOTO_STYLE = { value: () => envStr("XBOT_PHOTO_STYLE", PHOTO_STYLE_DEFAULT) };
const AI_KEY = { value: () => envStr("XBOT_AI_KEY") }, AI = { value: () => envStr("XBOT_AI", "claude") }, MODEL = { value: () => envStr("XBOT_MODEL") };
const NAME = { value: () => envStr("XBOT_NAME") }, USER_NAME = { value: () => envStr("XBOT_USER") }, QUIET = { value: () => envStr("XBOT_QUIET", "1-8") }, TZ = { value: () => Number(envStr("XBOT_TZ", "540")) || 0 };
const DRY_RUN = defineString("XBOT_DRY_RUN", { default: "no", description: "yes: 글을 만들기만 하고 올리지 않아요 (로그로만 확인)." });

const X_URL = process.env.JESTE_X_URL || "https://api.x.com";
const X_AUTHORIZE = "https://x.com/i/oauth2/authorize";
const SCOPES = "tweet.read tweet.write users.read offline.access media.write";
const DM_SCOPES = "dm.read dm.write"; // DM을 켰을 때만 더 요청해요 (앱 권한에 DM이 없으면 승인 자체가 안 되니까)
const scopes = () => (DM_PER_DAY.value() > 0 ? `${SCOPES} ${DM_SCOPES}` : SCOPES);
const hasScope = (granted, name) => new RegExp(`(^|\\s)${name}(\\.\\w+)?(\\s|$)`).test(String(granted || "")); // 트위터는 media.write를 media로 줄여 돌려줘요 // offline.access가 있어야 계속 새 토큰을 받을 수 있어요
const AUTH_FN = "jestexauth";
const SOLO = "_solo"; // 앱 없이 봇만 쓰는 모드의 사용자 이름
const PERSONA_FILE = process.env.JESTE_PERSONA_FILE || require("path").join(__dirname, "persona.txt");
const EVENTS_FILE = process.env.JESTE_EVENTS_FILE || require("path").join(__dirname, "events.txt");
const EVENT_LATE_MIN = 90; // 이보다 늦게 발견한 예약 글은 올리지 않아요 (새벽 인사가 아침에 나가지 않게)
// 예약 글 읽기: 한 줄에 "2026-12-25 00:00 | 상황 설명" (뒤에 "| solo"를 붙이면 나에게가 아니라 혼잣말로)
function readEvents() {
  let text = ""; try { text = require("fs").readFileSync(EVENTS_FILE, "utf8"); } catch { return []; }
  const out = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim(); if (!line || line.startsWith("#")) continue;
    const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})\s*\|\s*(.+)$/.exec(line); if (!m) continue;
    let parts = m[6].split("|").map((x) => x.trim()).filter(Boolean), solo = false;
    let photo = false, dm = false;
    parts = parts.filter((x) => { if (/^(solo|혼자)$/i.test(x)) { solo = true; return false; } if (/^(photo|사진)$/i.test(x)) { photo = true; return false; } if (/^(dm|디엠)$/i.test(x)) { dm = true; return false; } return !/^(owner|나에게)$/i.test(x); });
    if (!parts.length) continue;
    const when = `${m[1]}-${m[2]}-${m[3]} ${m[4].padStart(2, "0")}:${m[5]}`;
    out.push({ key: `${when} ${parts.join(" ").slice(0, 24)}`, at: Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]), note: parts.join(" "), solo, photo, dm });
  }
  return out;
}
const soloPersona = () => { try { return require("fs").readFileSync(PERSONA_FILE, "utf8").replace(/^\uFEFF/, "").trim(); } catch { return ""; } }; // 트위터 앱의 콜백 주소에 들어가는 이름 (소문자만)
const PER_RUN = 4; // 한 번 돌 때 올리는 글 수 한도 (시간 제한 안에 끝나도록)
const STRANGER_PER_DAY = 3; // 내가 아닌 한 사람에게 하루에 답하는 한도
const THREAD_PER_DAY = 8; // 한 타래에서 하루에 답하는 한도 (봇끼리 끝없이 주고받지 않게). 내가 거는 말에는 한도가 없어요
const POST_GAP_MIN = 90; // 혼자 올리는 트윗 사이 최소 간격(분)
// 혼자 올리는 글의 시각: 깨어 있는 시간(조용한 시간 밖, 자정까지)을 하루 개수만큼 똑같이 나눠 구간마다 한 번씩 올려요.
// 구간 안의 시각은 날짜로 정해져서 매일 달라지고, 다시 배포해도 바뀌지 않아요. 구간 양 끝 45분은 비워서 글 사이가 90분 이상 벌어져요.
const postSlots = (quiet, tzMin, perDay, day) => {
  const m = /^\s*(\d{1,2})\s*-\s*(\d{1,2})\s*$/.exec(quiet || "");
  let start = 0, end = 24 * 60;
  if (m) { const a = Number(m[1]) % 24, b = Number(m[2]) % 24; start = b * 60; if (a > b) end = a * 60; }
  if (end - start < 60 || perDay < 1) return [];
  const width = (end - start) / perDay, pad = Math.min(45, width / 2 - 1);
  return Array.from({ length: perDay }, (_, i) => {
    const frac = crypto.createHash("md5").update(`${day}#${i}`).digest().readUInt32BE(0) / 2 ** 32;
    const lo = start + i * width;
    return { at: Math.round(lo + pad + frac * (width - 2 * pad)), end: Math.round(lo + width) };
  });
};
const CRON_MINUTES = 2; // 아래 schedule과 같은 값. 대화 중엔 이 간격으로 봐요
const FULL_MINUTES = 15; // 조용할 때 트위터를 보는 간격
const ACTIVE_MINUTES = 30; // 마지막으로 글이 오간 뒤 이만큼은 "대화 중"으로 봐요

// ---------- 사진 만들기 (Gemini) · 올리기 (X 미디어 업로드) ----------
async function makePhoto(desc) {
  const key = PHOTO_KEY.value(); if (!key) return { error: "photo: no XBOT_PHOTO_KEY" };
  const body = { model: PHOTO_MODEL.value(), store: false, input: [{ type: "text", text: `${desc}\n${PHOTO_STYLE.value()}` }], response_format: { type: "image", mime_type: "image/jpeg", aspect_ratio: "4:3", image_size: "1K" } };
  const res = await fetch(G_URL, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body) });
  if (!res.ok) return { error: `photo api ${res.status}: ${(await res.text()).slice(0, 200)}` };
  const j = await res.json();
  const img = (j.output_image && j.output_image.data && j.output_image) || (j.steps || []).flatMap((st) => (st.type === "model_output" ? st.content || [] : [])).find((c) => c.type === "image" && c.data);
  if (!img) return { error: "photo: no image in answer" };
  return { buf: Buffer.from(img.data, "base64"), mime: img.mime_type || "image/jpeg" };
}
// 한 번에 올리기를 먼저 해 보고, 안 받아 주면 나눠 올리기(initialize/append/finalize)로 해요
async function xUpload(access, buf, mime, category = "tweet_image") {
  const hdr = { authorization: `Bearer ${access}` }, file = () => { const fd = new FormData(); fd.append("media", new Blob([buf], { type: mime }), "photo.jpg"); return fd; };
  const parse = async (res) => { const raw = await res.text(); let j = {}; try { j = JSON.parse(raw); } catch {} return { ok: res.ok, status: res.status, j, raw }; };
  const fd = file(); fd.append("media_category", category); fd.append("media_type", mime);
  let r = await parse(await fetch(`${X_URL}/2/media/upload`, { method: "POST", headers: hdr, body: fd }));
  if (r.ok && r.j.data && r.j.data.id) return { id: r.j.data.id };
  if (![400, 404, 415].includes(r.status)) return { error: `x upload ${r.status}: ${r.raw.slice(0, 200)}` };
  r = await parse(await fetch(`${X_URL}/2/media/upload/initialize`, { method: "POST", headers: { ...hdr, "content-type": "application/json" }, body: JSON.stringify({ media_type: mime, total_bytes: buf.length, media_category: category }) }));
  if (!r.ok || !r.j.data || !r.j.data.id) return { error: `x upload init ${r.status}: ${r.raw.slice(0, 200)}` };
  const id = r.j.data.id, fd2 = file(); fd2.append("segment_index", "0");
  r = await parse(await fetch(`${X_URL}/2/media/upload/${id}/append`, { method: "POST", headers: hdr, body: fd2 }));
  if (!r.ok) return { error: `x upload append ${r.status}: ${r.raw.slice(0, 200)}` };
  r = await parse(await fetch(`${X_URL}/2/media/upload/${id}/finalize`, { method: "POST", headers: hdr }));
  if (!r.ok) return { error: `x upload finalize ${r.status}: ${r.raw.slice(0, 200)}` };
  return { id: (r.j.data && r.j.data.id) || id };
}
// 모델 답에서 "사진: …" 줄을 떼어 내요
function splitPhoto(raw) {
  const lines = String(raw || "").replace(/\r/g, "").split("\n"), m = lines.findIndex((l) => /^\s*(사진|photo)\s*[:：]/i.test(l));
  if (m < 0) return { text: raw, photo: "" };
  return { text: lines.filter((_, i) => i !== m).join("\n"), photo: lines[m].replace(/^\s*(사진|photo)\s*[:：]\s*/i, "").trim() };
}
const PHOTO_ASK = "이번에는 네가 방금 찍은 사진 한 장을 같이 올린다. 사진은 풍경이나 사물, 지금 있는 곳의 한 장면이다(사람·얼굴·글자는 찍히지 않는다). 본문 다음 줄에 '사진: ' 뒤에 그 사진에 무엇이 어떻게 보이는지 영어로 한 문장 적어라.";

// ---------- 트위터 API 부르기 (OAuth 2.0 사용자 토큰) ----------
const enc = (s) => encodeURIComponent(String(s));
async function xFetch(access, method, path, query, body) {
  const qs = Object.entries(query || {}).map(([n, v]) => `${enc(n)}=${enc(v)}`).join("&");
  const headers = { authorization: `Bearer ${access}` };
  if (body) headers["content-type"] = "application/json";
  const res = await fetch(X_URL + path + (qs ? `?${qs}` : ""), { method, headers, body: body ? JSON.stringify(body) : undefined });
  let j = null; const raw = await res.text(); try { j = JSON.parse(raw); } catch {}
  return { ok: res.ok, status: res.status, json: j || {}, err: res.ok ? "" : `x ${res.status}: ${raw.slice(0, 240)}` };
}
const clientId = () => String(X_CLIENT_ID.value() || "").trim(), clientSecret = () => String(X_CLIENT_SECRET.value() || "").trim(); // 붙여넣을 때 섞인 공백이나 줄바꿈은 빼요
async function xToken(params) {
  const basic = Buffer.from(`${clientId()}:${clientSecret()}`).toString("base64");
  const res = await fetch(X_URL + "/2/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", authorization: `Basic ${basic}` }, body: new URLSearchParams({ ...params, client_id: clientId() }).toString() });
  let j = null; const raw = await res.text(); try { j = JSON.parse(raw); } catch {}
  return { ok: res.ok, status: res.status, json: j || {}, err: res.ok ? "" : `x token ${res.status}: ${raw.slice(0, 240)}` };
}
const projectId = () => { if (process.env.GCLOUD_PROJECT) return process.env.GCLOUD_PROJECT; try { return JSON.parse(process.env.FIREBASE_CONFIG || "{}").projectId || ""; } catch { return ""; } };
const callbackUrl = () => `https://us-central1-${projectId()}.cloudfunctions.net/${AUTH_FN}`; // 트위터 앱에 등록한 콜백 주소와 글자 하나까지 같아야 해요
const b64url = (buf) => buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---------- 글 다듬기 ----------
// 트위터 글자 수: 한글·한자·이모지 등은 2, 영문·숫자·기본 문장부호는 1. 합이 280까지.
const weightOf = (cp) => (cp <= 0x10ff || (cp >= 0x2000 && cp <= 0x200d) || (cp >= 0x2010 && cp <= 0x201f) || (cp >= 0x2032 && cp <= 0x2037) ? 1 : 2);
const xLength = (s) => [...s].reduce((n, ch) => n + weightOf(ch.codePointAt(0)), 0);
// DM은 비공개라 길이도 넉넉하고 링크도 그대로. 행동 묘사와 빈 줄만 정리해요
function tidyDm(text, limit = 1000) {
  let s = String(text || "").replace(/\r/g, "").replace(/\*[^*\n]{1,200}\*/g, " ");
  s = s.split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).filter(Boolean).join("\n");
  s = s.replace(/^["“”'‘’「『]+|["“”'‘’」』]+$/g, "").trim();
  return [...s].length > limit ? [...s].slice(0, limit - 1).join("") + "…" : s;
}
function tidy(text, limit = 280) {
  let s = String(text || "").replace(/\r/g, "");
  s = s.replace(/\*[^*\n]{1,200}\*/g, " "); // *행동 묘사*
  s = s.replace(/https?:\/\/\S+/g, " ").replace(/(^|\s)#[^\s#]+/g, "$1"); // 링크(요금이 더 나가요)와 해시태그
  s = s.split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).filter(Boolean).slice(0, 3).join("\n");
  s = s.replace(/^(?:@\w{1,15}\s+)+/, ""); // 맨 앞의 @아이디 (답글에는 자동으로 붙어요)
  s = s.replace(/^["“”'‘’「『]+|["“”'‘’」』]+$/g, "").trim();
  if (xLength(s) <= limit) return s;
  let out = "", n = 0;
  for (const ch of s) { const w = weightOf(ch.codePointAt(0)); if (n + w > limit - 2) break; out += ch; n += w; }
  return out.trim() + "…";
}
const stripMentions = (t) => String(t || "").replace(/^(?:@\w{1,15}\s+)+/, "").trim();
const fullText = (t) => (t.note_tweet && t.note_tweet.text) || t.text || "";
const newer = (a, b) => { try { return BigInt(a) > BigInt(b); } catch { return false; } };
const localDay = (tzMin) => new Date(Date.now() + (tzMin || 0) * 60000).toISOString().slice(0, 10);

module.exports = ({ db, readState, askModel, textOf, inQuiet }) => {
  const stateRef = (uid) => (uid === SOLO ? db.collection("xbot").doc("state") : db.collection(`users/${uid}/xbot`).doc("state"));
  const authRef = () => db.collection("xbot").doc("auth"), pendingRef = () => db.collection("xbot").doc("pending"); // 앱에서는 읽을 수 없는 자리

  // 쓸 수 있는 토큰을 돌려줘요. 두 시간짜리라서 끝나 가면 새로 받고, 같이 오는 새 refresh 토큰을 바로 저장해요(예전 것은 그 순간 못 쓰게 돼요).
  async function getAccess(force) {
    const snap = await authRef().get(), a = snap.exists ? snap.data() : null;
    if (!a || !a.refresh) return { error: "x not connected" };
    if (!force && a.access && (a.exp || 0) - Date.now() > 5 * 60000) return { access: a.access, auth: a };
    const r = await xToken({ grant_type: "refresh_token", refresh_token: a.refresh });
    if (!r.ok || !r.json.access_token) { await authRef().set({ ...a, access: "", exp: 0, broken: r.err.slice(0, 200), brokenAt: Date.now() }); return { error: `x token refresh failed: ${r.err}` }; }
    const next = { ...a, access: r.json.access_token, refresh: r.json.refresh_token || a.refresh, exp: Date.now() + (Number(r.json.expires_in) || 7200) * 1000, broken: "", at: Date.now() };
    await authRef().set(next);
    return { access: next.access, auth: next };
  }

  const rules = (bot, extra) => [
    "", "[트위터(X) 규칙 — 지금은 채팅방이 아니라 트위터입니다. 아래 규칙이 위의 채팅 규칙보다 우선합니다]",
    `- 지금은 트위터 계정 @${bot} 으로 글을 씁니다. 누구나 볼 수 있는 공개된 곳입니다.`,
    "- 트윗 하나만 씁니다. 한글 기준 110자 이내로 짧게. 줄바꿈은 많아야 한 번.",
    "- 행동 묘사(*…*), 해시태그, 링크는 쓰지 않습니다. 말풍선을 나누듯 빈 줄로 끊지 않습니다.",
    "- 상대를 @아이디로 부르지 않습니다. 답글에는 자동으로 붙습니다.",
    "- 둘만 아는 사적인 일은 분위기만 이어 가고, 실명·주소·연락처·은밀한 내용은 공개 글에 옮기지 않습니다.",
    "- 트윗 본문만 출력합니다. 설명, 머리말, 따옴표를 붙이지 않습니다.",
    ...(extra || []),
  ].join("\n");

  // 앱에서 나눈 최근 대화 (나에게 답할 때와 혼자 올릴 때만 넣어요)
  function chatHistory(d) {
    const real = ((d.chat && d.chat.messages) || []).filter((m) => (m.role === "user" || m.role === "assistant") && !m.hidden);
    const h = real.slice(-20).map((m) => ({ role: m.role, content: (textOf(m) || (m.imgs && m.imgs.length ? "(사진을 보냄)" : "…")).slice(0, 1500) }));
    while (h.length && h[0].role !== "user") h.shift();
    return h;
  }
  const recentLog = (state, n = 8) => { const l = (state.log || []).slice(-n); return l.length ? `[최근 트위터에서 오간 글]\n${l.map((e) => `${e.who}: ${e.text}`).join("\n")}\n\n` : ""; };

  // 한 번에 하나만 돌아요. 앞 차례가 아직 끝나지 않았는데(답글 여러 개를 만드느라 2분을 넘기면) 다음 차례가 시작되면,
  // 둘 다 같은 멘션을 보고 같은 글을 두 번 올리게 되니까요. 잠금은 상태 문서의 lock에 두고, 4분이 지나면 죽은 것으로 봐요.
  const LOCK_MS = 4 * 60000;
  async function runXbot(uid, opts = {}) {
    if (!clientId() || !clientSecret()) return { skip: "no x keys" };
    const ref = stateRef(uid), now0 = Date.now();
    const first = await db.runTransaction(async (t) => { const sn = await t.get(ref); const cur = sn.exists ? sn.data() : {}; if (cur.lock && now0 - cur.lock < LOCK_MS) return null; t.set(ref, { ...cur, lock: now0 }); return cur; });
    if (!first) return { skip: "another run is still going" };
    try { return await runLocked(uid, opts, { ...first, lock: now0 }); }
    finally { try { const sn = await ref.get(); if (sn.exists) await ref.set({ ...sn.data(), lock: 0 }); } catch (e) { console.error("xbot unlock", String((e && e.message) || e)); } }
  }
  async function runLocked(uid, opts, state) {
    let tk = await getAccess();
    if (tk.error) return tk.error === "x not connected" ? { skip: `x not connected: open ${callbackUrl()} while logged in as the bot account` } : { error: `${tk.error} (봇 계정으로 ${callbackUrl()} 을 열어 다시 연결해 주세요)` };
    // 토큰이 거절되면 한 번 새로 받아서 다시 불러요
    const xCall = async (_k, method, path, query, body) => { let r = await xFetch(tk.access, method, path, query, body); if (r.status === 401) { const t2 = await getAccess(true); if (!t2.error) { tk = t2; r = await xFetch(tk.access, method, path, query, body); } } return r; };
    const k = null;
    let d, srv;
    if (uid === SOLO) {
      // 앱 없이: 캐릭터는 persona.txt, 나머지는 설정값에서
      const persona = soloPersona(); if (!persona) return { skip: "no persona.txt" };
      if (!String(AI_KEY.value() || "").trim()) return { skip: "no ai key: put XBOT_AI_KEY=... in functions/.env.<project id> and deploy again" };
      d = { chat: { messages: [] } };
      srv = { enabled: true, apiKey: String(AI_KEY.value()).trim(), system: persona, name: String(NAME.value() || "").trim(), user: String(USER_NAME.value() || "").trim(), effort: "low", tz: Number(TZ.value()) || 0, quiet: String(QUIET.value() || "").trim(), provider: /^g/i.test(AI.value() || "") ? "gemini" : "claude", model: String(MODEL.value() || "").trim() || undefined };
    } else {
      const st = await readState(uid);
      if (!st || !st.data) return { skip: "no state" };
      d = st.data; srv = d.server || {};
      if (!srv.apiKey) return { skip: "no api key" };
      if (!srv.system) return { skip: "no system prompt" };
    }
    const ownerName = String(OWNER.value() || "").replace(/^@/, "").trim();
    const dry = /^y/i.test(DRY_RUN.value() || ""), useChat = /^y/i.test(USE_CHAT.value() || ""), ownerOnly = /^owner/i.test(REPLY_TO.value() || "");
    const out = { replied: 0, spoke: 0, posted: 0, skipped: 0, notes: [] };
    // 2분마다 돌지만, 최근 30분 안에 오간 글이 없으면 15분에 한 번만 트위터를 봐요 (읽기 요금과 호출 수를 아끼려고)
    const nowMs = Date.now(), active = nowMs < (state.lastActivity || 0) + ACTIVE_MINUTES * 60000;
    // 예약 글: 시각은 내 시간대 기준. 때가 된 것만 고르고, 너무 늦게 본 것은 건너뛴 것으로 적어요
    state.events = state.events || {};
    const dueEvents = readEvents().filter((e) => { if (state.events[e.key]) return false; const local = nowMs + (srv.tz || 0) * 60000; if (local < e.at) return false; if (local - e.at > EVENT_LATE_MIN * 60000) { state.events[e.key] = "missed"; return false; } return true; });
    if (!opts.force && !dueEvents.length && state.bootAt && !active && nowMs - (state.lastFull || 0) < (FULL_MINUTES - 1) * 60000) { // (놓친 예약 글 표시는 다음 전체 차례에 저장돼요)
      // 조용한 때도 DM만은 2분마다 봐요 (요청 하나). 새 DM이 있으면 이번 차례를 전체로 돌려요
      if (!(DM_PER_DAY.value() > 0 && state.ownerId && state.dmSince && hasScope(tk.auth && tk.auth.scope, "dm"))) return { idle: true };
      const r = await xCall(k, "GET", "/2/dm_events", { max_results: 10, event_types: "MessageCreate", "dm_event.fields": "id,sender_id,event_type,dm_conversation_id" });
      const got = (r.ok && r.json.data) || [];
      if (!r.ok) console.warn("xbot dm-check", r.err);
      else if (got.some((e) => newer(e.id, state.dmSince))) console.log("xbot dm-check", JSON.stringify({ since: state.dmSince, owner: state.ownerId, got: got.map((e) => [e.id, e.sender_id, e.event_type]), meta: r.json.meta }));
      if (!got.some((e) => e.sender_id === state.ownerId && newer(e.id, state.dmSince))) return { idle: true };
    }
    state.lastFull = nowMs;
    const save = async () => { state.log = (state.log || []).slice(-30); state.mine = (state.mine || []).slice(-60); state.t = Date.now(); await stateRef(uid).set(state); };

    // 계정 확인 (봇 계정은 연결할 때 적어 둔 것, 내 계정은 처음 한 번과 아이디를 바꿨을 때 찾아봐요)
    if (state.botId !== tk.auth.botId) { state.botId = tk.auth.botId; state.bot = tk.auth.bot; }
    if (ownerName && (state.owner || "").toLowerCase() !== ownerName.toLowerCase()) {
      const r = await xCall(k, "GET", `/2/users/by/username/${ownerName}`);
      if (!r.ok || !r.json.data) { out.notes.push(`owner @${ownerName} not found: ${r.err}`); state.ownerId = ""; state.owner = ""; }
      else { state.ownerId = r.json.data.id; state.owner = r.json.data.username; state.ownerSince = ""; }
    }
    // 맨 처음에는 "지금부터"만 표시하고 끝내요. 예전 글에는 답하지 않아요.
    if (!state.bootAt) { state.bootAt = new Date().toISOString().replace(/\.\d+Z$/, "Z"); state.lastActivity = nowMs; await save(); return { boot: true, bot: state.bot, owner: state.owner || null }; }

    const day = localDay(srv.tz);
    if (state.day !== day) {
      state.day = day; state.n = { post: 0, owner: 0, reply: 0, dm: 0, by: {}, thread: {} };
      // 하루에 한 번 봇 아이디를 다시 확인해요 (트위터에서 아이디를 바꿨을 수 있으니까)
      if (state.bootAt) { const me = await xCall(k, "GET", "/2/users/me"); if (me.ok && me.json.data && me.json.data.id === state.botId && me.json.data.username) { state.bot = me.json.data.username; await authRef().set({ ...tk.auth, bot: state.bot }); } }
    }
    const n = state.n; n.by = n.by || {}; n.thread = n.thread || {}; n.dm = n.dm || 0;
    const user = srv.user || (state.owner ? `@${state.owner}` : "상대"), me = srv.name || "캐릭터";
    const now = new Date(Date.now() + (srv.tz || 0) * 60000), clock = `${now.getUTCHours()}시 ${now.getUTCMinutes()}분`;
    const history = useChat ? chatHistory(d) : [];
    const mine = new Map((state.mine || []).map((m) => [m.id, m.text]));
    const done = new Set(state.done || []);
    let budget = PER_RUN;

    const say = async (system, messages, limit) => { const r = await askModel({ ...srv, system }, messages); return r.error ? { error: r.error } : { text: tidy(r.text, limit) }; };
    const post = async (text, to = {}) => {
      if (dry) return { id: "dry-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6) };
      const r = await xCall(k, "POST", "/2/tweets", null, { text, ...(to.reply ? { reply: { in_reply_to_tweet_id: to.reply } } : to.quote ? { quote_tweet_id: to.quote } : {}), ...(to.media ? { media: { media_ids: [to.media] } } : {}) });
      if (r.ok && r.json.data) state.lastActivity = Date.now(); // 글이 오갔으니 당분간 자주 봐요
      return r.ok && r.json.data ? { id: r.json.data.id } : { error: r.err || "x: no id" };
    };
    const remember = (id, text) => { state.mine = [...(state.mine || []), { id, text }]; mine.set(id, text); state.log = [...(state.log || []), { who: "나", text }]; };
    const from = (since) => (since ? { since_id: since } : { start_time: state.bootAt });
    // 사진: 키가 있고, 봇 계정이 사진 권한(media.write)까지 승인했을 때만. 아니면 글만 올리고 이유를 적어요
    const photoWhy = !PHOTO_KEY.value() ? "photo: no XBOT_PHOTO_KEY in .env" : !hasScope(tk.auth && tk.auth.scope, "media") ? `photo: reconnect the bot account to allow pictures: ${callbackUrl()}` : "";
    const photoChance = Math.max(0, Math.min(100, PHOTO_CHANCE.value() || 0));
    // 사진이 붙는 글: 모델에게 사진 설명도 같이 받아서, 만들고 올린 뒤 글에 붙여요. 사진 쪽이 안 되면 글만 올려요
    const sayWithPhoto = async (system, messages, limit, forDm) => {
      if (photoWhy) { out.notes.push(photoWhy); const a = await say(system, messages, limit); return { ...a, media: null }; }
      const r = await askModel({ ...srv, system }, [...messages.slice(0, -1), { role: "user", content: messages.at(-1).content.replace(/\)\s*$/, ` ${PHOTO_ASK})`) }]);
      if (r.error) return { error: r.error };
      const { text, photo } = splitPhoto(r.text), a = { text: forDm ? tidyDm(text) : tidy(text, limit), media: null };
      if (!photo) { out.notes.push("photo: model gave no description"); return a; }
      if (dry) { a.media = "dry-media"; a.photo = photo; return a; }
      const img = await makePhoto(photo); if (img.error) { out.notes.push(img.error); return a; }
      const up = await xUpload(tk.access, img.buf, img.mime, forDm ? "dm_image" : "tweet_image"); if (up.error) { out.notes.push(up.error); return a; }
      a.media = up.id; a.photo = photo; return a;
    };
    // DM: 내 계정과의 대화만 읽고 써요 (모르는 사람 DM은 보지도 않아요)
    // 보내기(예약 DM)는 권한만 있으면 되고, 받아서 답하기는 XBOT_DM_PER_DAY도 켜야 해요
    const dmSendWhy = !state.ownerId ? "dm: no owner" : !hasScope(tk.auth && tk.auth.scope, "dm") ? `dm: reconnect the bot account to allow DMs: ${callbackUrl()}` : "";
    const dmOn = DM_PER_DAY.value() > 0, dmWhy = !dmOn ? "dm: off" : dmSendWhy;
    const dmRules = () => [
      "", `[트위터 DM 규칙 — 지금은 트위터 DM입니다. ${user}와 둘만 보는 비공개 대화라서 공개 트윗 규칙은 없고, 위의 채팅 규칙대로 말합니다]`,
      "- 메시지 하나로 답합니다. 말풍선을 나누듯 빈 줄로 끊지 않습니다(한 번에 하나만 보낼 수 있습니다). 길이는 자유롭지만 보통은 짧게.",
      "- 행동 묘사(*…*)는 쓰지 않습니다. 메시지 본문만 출력합니다. 설명, 머리말, 따옴표를 붙이지 않습니다.",
    ].join("\n");
    const sendDm = async (text, media) => {
      if (dry) return { id: "dry-dm-" + Date.now() };
      const r = await xCall(k, "POST", `/2/dm_conversations/with/${state.ownerId}/messages`, null, { text, ...(media ? { attachments: [{ media_id: media }] } : {}) });
      if (r.ok && r.json.data) state.lastActivity = Date.now();
      return r.ok && r.json.data ? { id: r.json.data.dm_event_id || "sent" } : { error: r.err || "x dm: no id" };
    };

    // ---------- 0) 예약 글 (events.txt) ----------
    for (const e of dueEvents) {
      if (e.dm) { // DM으로 보내는 예약 글
        if (dmSendWhy) { out.notes.push(`event ${e.key}: ${dmSendWhy}`); if (dmSendWhy === "dm: no owner") state.events[e.key] = "skipped"; continue; }
        const note = `(시스템 안내: 지금은 트위터 DM이다. 지금 ${clock}.\n미리 정해 둔 때가 됐다. 상황: ${e.note}\n\n네가 이 상황에 맞춰 ${user}에게 DM을 보낸다. 메시지 본문만 써라.)`;
        const a = await (e.photo ? (sys, msgs) => sayWithPhoto(sys, msgs, 1000, true) : async (sys, msgs) => { const r = await askModel({ ...srv, system: sys }, msgs); return r.error ? { error: r.error } : { text: tidyDm(r.text) }; })(srv.system + dmRules(), [...history, { role: "user", content: note }]);
        if (a.error || !a.text) { out.notes.push(`event ${e.key}: ${a.error || "empty"}`); continue; }
        const p = await sendDm(a.text, a.media);
        if (p.error) { out.notes.push(`event ${e.key}: ${p.error}`); continue; }
        state.events[e.key] = p.id; out.events = (out.events || 0) + 1; if (a.media) out.photos = (out.photos || 0) + 1;
        state.dmLog = [...(state.dmLog || []), { who: "나", text: a.text.slice(0, 300) }].slice(-20);
        console.log("xbot event-dm", e.key, dry ? "(dry)" : "", JSON.stringify(a.text), a.photo ? `photo: ${a.photo}` : "");
        continue;
      }
      const prefix = e.solo || !state.owner ? "" : `@${state.owner} `, room = 280 - xLength(prefix);
      const note = `(시스템 안내: 지금은 트위터다. 지금 ${clock}.\n${recentLog(state)}미리 정해 둔 때가 됐다. 상황: ${e.note}\n\n${prefix ? `네가 이 상황에 맞춰 ${user}에게 말을 건다. 답글이 아니라 새 트윗이고, 맨 앞에 @${state.owner} 는 자동으로 붙는다` : "네가 이 상황에 맞춰 혼잣말처럼 트윗을 하나 올린다"}. 트윗 본문만 써라.)`;
      const a = await (e.photo ? sayWithPhoto : say)(srv.system + rules(state.bot), [...history, { role: "user", content: note }], room);
      if (a.error || !a.text) { out.notes.push(`event ${e.key}: ${a.error || "empty"}`); continue; } // 다음 차례에 다시 (늦어지면 missed로)
      const p = await post(prefix + a.text, a.media ? { media: a.media } : {});
      if (p.error) { out.notes.push(`event ${e.key}: ${p.error}`); continue; }
      state.events[e.key] = p.id; out.events = (out.events || 0) + 1; remember(p.id, a.text); state.lastActivity = Date.now();
      if (a.media) out.photos = (out.photos || 0) + 1;
      console.log("xbot event", e.key, dry ? "(dry)" : "", JSON.stringify(prefix + a.text), a.photo ? `photo: ${a.photo}` : "");
    }

    // ---------- 1) 멘션에 답하기 ----------
    {
      const r = await xCall(k, "GET", `/2/users/${state.botId}/mentions`, { max_results: 20, "tweet.fields": "author_id,conversation_id,created_at,referenced_tweets,note_tweet", expansions: "author_id", "user.fields": "username,name", ...from(state.mentionSince) });
      if (!r.ok) { if (r.status === 429) out.notes.push("mentions: rate limit"); else { await save(); return { error: r.err, ...out }; } }
      else {
        const users = new Map(((r.json.includes && r.json.includes.users) || []).map((u) => [u.id, u]));
        const meNow = users.get(state.botId); if (meNow && meNow.username && meNow.username !== state.bot) state.bot = meNow.username;
        const list = (r.json.data || []).slice().sort((a, b) => (newer(a.id, b.id) ? 1 : -1)); // 오래된 것부터
        const handle1 = async (t) => {
          if (t.author_id === state.botId || done.has(t.id)) return;
          const isOwner = !!state.ownerId && t.author_id === state.ownerId;
          const who = users.get(t.author_id) || {}, handle = who.username || "someone";
          const conv = t.conversation_id || t.id;
          if ((ownerOnly && !isOwner) || n.reply >= MAX_REPLIES_PER_DAY.value() || (!isOwner && ((n.by[t.author_id] || 0) >= STRANGER_PER_DAY || (n.thread[conv] || 0) >= THREAD_PER_DAY))) { out.skipped++; return; }
          const said = stripMentions(fullText(t)); if (!said) { out.skipped++; return; }
          const parentId = ((t.referenced_tweets || []).find((x) => x.type === "replied_to") || {}).id, parent = parentId && mine.get(parentId);
          const whoLine = isOwner ? `${user}(@${handle})` : `모르는 사람(@${handle}${who.name ? `, 이름 "${who.name}"` : ""})`;
          const note = `(시스템 안내: 지금은 트위터다. 지금 ${clock}.\n${isOwner ? recentLog(state) : ""}${parent ? `네가 올린 트윗: "${parent}"\n그 글에 ` : ""}${whoLine}가 ${parent ? "답글을 달았다" : "너를 멘션했다"}:\n"${said.slice(0, 600)}"\n\n네가 그 글에 답글을 단다. 답글 본문만 써라.)`;
          const sys = srv.system + rules(state.bot, isOwner ? [] : [`- 지금 말을 건 사람은 ${user}가 아니라 처음 보는 사람입니다. ${user}와의 사적인 일이나 둘이 나눈 대화는 꺼내지 않습니다. 캐릭터답게 짧게 받아 줍니다.`]);
          const a = await say(sys, [...(isOwner ? history : []), { role: "user", content: note }]);
          if (a.error) { out.notes.push(`ai: ${a.error}`); return "stop"; }
          if (!a.text) { out.skipped++; return; }
          const p = await post(a.text, { reply: t.id });
          if (p.error) { out.notes.push(p.error); return "stop"; }
          budget--; n.reply++; n.by[t.author_id] = (n.by[t.author_id] || 0) + 1; n.thread[conv] = (n.thread[conv] || 0) + 1; out.replied++; done.add(t.id);
          state.log = [...(state.log || []), { who: isOwner ? user : `@${handle}`, text: said.slice(0, 200) }]; remember(p.id, a.text);
          console.log("xbot reply", dry ? "(dry)" : "", `@${handle}`, JSON.stringify(a.text));
        };
        for (const t of list) {
          if (budget <= 0 || (await handle1(t)) === "stop") break; // 남은 건 다음 차례에: 어디까지 읽었는지는 끝낸 글까지만 올려요
          state.mentionSince = t.id;
        }
      }
    }

    // ---------- 1b) 내 DM에 답하기 ----------
    if (dmOn) {
      if (dmWhy) { if (dmWhy !== "dm: off") out.notes.push(dmWhy); }
      else {
        // 내 모든 DM을 가져와서 ${user}와의 대화만 골라요 (상대를 지정하는 조회는 빈 목록을 돌려줘서요)
        const r = await xCall(k, "GET", "/2/dm_events", { max_results: 50, event_types: "MessageCreate", "dm_event.fields": "id,text,sender_id,created_at,event_type,dm_conversation_id" });
        if (!r.ok) out.notes.push(r.status === 429 ? "dm: rate limit" : `dm: ${r.err}`);
        else {
          const all = r.json.data || [];
          const conv = (all.find((e) => e.sender_id === state.ownerId) || {}).dm_conversation_id || state.dmConv || ""; if (conv) state.dmConv = conv;
          const evs = all.filter((e) => e.text && (e.sender_id === state.ownerId || (conv && e.dm_conversation_id === conv))).slice().sort((a, b) => (newer(a.id, b.id) ? 1 : -1)); // 오래된 것부터
          console.log("xbot dm-list", JSON.stringify({ since: state.dmSince || "", owner: state.ownerId, bot: state.botId, conv, got: all.map((e) => [e.id, e.sender_id, e.event_type, e.dm_conversation_id, e.text ? e.text.length : 0]), meta: r.json.meta }));
          const newest = evs.length ? evs[evs.length - 1].id : "", first = !state.dmSince;
          // 처음 켠 차례: 30분 안에 온 내 DM에는 답하고, 그보다 오래된 것은 기준점만 잡아요
          const fresh = evs.filter((e) => e.sender_id === state.ownerId && (first ? Date.now() - Date.parse(e.created_at || "") < 30 * 60000 : newer(e.id, state.dmSince)));
          if (first && !fresh.length) state.dmSince = newest || "0";
          else {
            if (fresh.length && budget > 0 && n.dm < DM_PER_DAY.value()) {
              const thread = evs.filter((e) => !fresh.includes(e)).slice(-12).map((e) => ({ role: e.sender_id === state.botId ? "assistant" : "user", content: `(DM) ${e.text.slice(0, 800)}` }));
              while (thread.length && thread[0].role !== "user") thread.shift();
              const said = fresh.map((e) => e.text.slice(0, 1500)).join("\n");
              const note = `(시스템 안내: 지금은 트위터 DM이다. 지금 ${clock}. ${user}가 DM을 보냈다:)\n${said}`;
              const a0 = await askModel({ ...srv, system: srv.system + dmRules() }, [...history, ...thread, { role: "user", content: note }]);
              if (a0.error) out.notes.push(`ai: ${a0.error}`);
              else {
                const text = tidyDm(a0.text);
                if (text) {
                  const p = await sendDm(text);
                  if (p.error) out.notes.push(p.error);
                  else { budget--; n.dm++; out.dm = (out.dm || 0) + 1; state.dmSince = newest; state.dmLog = [...(state.dmLog || []), { who: user, text: said.slice(0, 300) }, { who: "나", text: text.slice(0, 300) }].slice(-20); console.log("xbot dm", dry ? "(dry)" : "", JSON.stringify(text)); }
                } else state.dmSince = newest;
              }
            } else if (fresh.length) { if (n.dm >= DM_PER_DAY.value()) { out.skipped++; state.dmSince = newest; } }
            else if (newest && newer(newest, state.dmSince || "0")) state.dmSince = newest; // 내가 보낸 것만 새로 있을 때
          }
        }
      }
    }

    // ---------- 2) 내 새 트윗을 보고 말 걸기 (답글은 트위터가 막아서, 새 트윗이나 인용으로) ----------
    if (state.ownerId && OWNER_PER_DAY.value() > 0) {
      const r = await xCall(k, "GET", `/2/users/${state.ownerId}/tweets`, { max_results: 10, exclude: "retweets,replies", "tweet.fields": "created_at,referenced_tweets,note_tweet", ...from(state.ownerSince) });
      if (!r.ok) out.notes.push(r.status === 429 ? "owner tweets: rate limit" : `owner tweets: ${r.err} (계정이 비공개라면 봇이 나를 팔로우하고 내가 수락해야 읽을 수 있어요)`);
      else {
        const list = (r.json.data || []).slice().sort((a, b) => (newer(a.id, b.id) ? 1 : -1));
        const quiet = inQuiet(srv.quiet, srv.tz);
        const handle2 = async (t) => {
          if (done.has(t.id)) return; // 봇을 멘션한 글은 위에서 이미 답했어요
          if (quiet || n.owner >= OWNER_PER_DAY.value()) { out.skipped++; return; }
          const said = fullText(t).replace(/https?:\/\/\S+/g, "").trim(); if (!said) { out.skipped++; return; } // 사진·링크만 있는 글
          if (Math.random() * 100 >= OWNER_CHANCE.value()) { out.skipped++; done.add(t.id); return; } // 전부에 반응하면 시끄러우니 몇 개에 하나만. 지나친 글은 다시 보지 않아요
          const quote = /^q/i.test(OWNER_STYLE.value() || ""), prefix = `@${state.owner} `, room = 280 - xLength(prefix);
          const note = `(시스템 안내: 지금은 트위터다. 지금 ${clock}.\n${recentLog(state)}${user}(@${state.owner})가 방금 트위터에 이런 글을 올렸다. 너에게 한 말이 아니라 혼자 올린 글이다:\n"${said.slice(0, 600)}"\n\n네가 그 글을 보고 ${quote ? "그 글을 인용해서 한마디 한다" : `${user}에게 말을 건다. 답글이 아니라 새 트윗이고, 맨 앞에 @${state.owner} 는 자동으로 붙는다. 무슨 글을 보고 하는 말인지 드러나게 쓴다`}. 트윗 본문만 써라.)`;
          const a = await say(srv.system + rules(state.bot), [...history, { role: "user", content: note }], room);
          if (a.error) { out.notes.push(`ai: ${a.error}`); return "stop"; }
          if (!a.text) { out.skipped++; return; }
          let p = quote ? await post(a.text, { quote: t.id }) : null;
          if (p && p.error) { out.notes.push(`quote refused, sent as a mention instead: ${p.error}`); p = null; }
          if (!p) p = await post(prefix + a.text);
          if (p.error) { out.notes.push(p.error); return "stop"; }
          budget--; n.owner++; out.spoke++; done.add(t.id);
          state.log = [...(state.log || []), { who: user, text: said.slice(0, 200) }]; remember(p.id, a.text);
          console.log("xbot to-owner", dry ? "(dry)" : "", JSON.stringify(a.text));
        };
        for (const t of list) {
          if (budget <= 0 || (await handle2(t)) === "stop") break;
          state.ownerSince = t.id;
        }
      }
    }

    // ---------- 3) 가끔 혼자 올리기 ----------
    const perDay = POSTS_PER_DAY.value();
    if (budget > 0 && perDay > 0 && n.post < perDay && !inQuiet(srv.quiet, srv.tz) && Date.now() - (state.lastPost || 0) >= POST_GAP_MIN * 60000) {
      // 오늘 구간 중 때가 된 것 하나. 이미 지나간 구간(서버가 멈춰 있었거나 AI가 계속 실패한 경우)은 넘어가요.
      const localMin = Math.floor(((nowMs + (srv.tz || 0) * 60000) % 86400000) / 60000);
      if (!state.plan || state.plan.day !== day) state.plan = { day, done: [] };
      let dueSlot = -1;
      postSlots(srv.quiet, srv.tz, perDay, day).forEach((sl, i) => { if (state.plan.done.includes(i)) return; if (localMin >= sl.end) state.plan.done.push(i); else if (dueSlot < 0 && localMin >= sl.at) dueSlot = i; });
      if (opts.force || dueSlot >= 0) {
        const before = (state.mine || []).slice(-6).map((m) => `- ${m.text}`).join("\n");
        const note = `(시스템 안내: 지금은 트위터다. 지금 ${clock}.\n${before ? `[최근에 네가 올린 글 — 겹치지 않게]\n${before}\n\n` : ""}누구에게 하는 말이 아니라, 혼잣말처럼 트윗 하나를 올린다. 지금 하는 일, 문득 든 생각, ${user} 생각 같은 것. 트윗 본문만 써라.)`;
        const withPhoto = photoChance > 0 && Math.random() * 100 < photoChance;
        const a = await (withPhoto ? sayWithPhoto : say)(srv.system + rules(state.bot), [...history, { role: "user", content: note }]);
        if (a.error) out.notes.push(`ai: ${a.error}`);
        else if (a.text) {
          const p = await post(a.text, a.media ? { media: a.media } : {});
          if (p.error) out.notes.push(p.error);
          else { n.post++; state.lastPost = Date.now(); out.posted++; if (dueSlot >= 0) state.plan.done.push(dueSlot); if (a.media) out.photos = (out.photos || 0) + 1; remember(p.id, a.text); console.log("xbot post", dry ? "(dry)" : "", JSON.stringify(a.text), a.photo ? `photo: ${a.photo}` : ""); }
        }
      }
    }

    state.done = [...done].slice(-200);
    await save();
    if (!out.notes.length) delete out.notes;
    return { ...out, dry: dry || undefined, me };
  }

  // 봇 계정 연결: 그냥 열면 트위터의 승인 화면으로 보내고, 승인하고 돌아오면 토큰을 받아 저장해요.
  async function connect(req, res) {
    const page = (title, body) => res.status(200).set("content-type", "text/html; charset=utf-8").send(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><body style="font-family:system-ui,sans-serif;max-width:520px;margin:14vh auto;padding:0 22px;line-height:1.65"><h2>${esc(title)}</h2><p>${body}</p></body></html>`);
    const q = req.query || {}, again = `<a href="${esc(callbackUrl())}">다시 연결하기</a>`;
    if (!clientId() || !clientSecret()) return page("아직 준비가 안 됐어요", "서버에 X_CLIENT_ID와 X_CLIENT_SECRET이 없어요.");
    if (q.error) return page("연결하지 않았어요", `트위터가 돌려준 답: ${esc(q.error_description || q.error)}<br>${again}`);
    if (!q.code) {
      const state = crypto.randomBytes(16).toString("hex"), verifier = b64url(crypto.randomBytes(48));
      await pendingRef().set({ state, verifier, t: Date.now() });
      const u = new URL(X_AUTHORIZE);
      Object.entries({ response_type: "code", client_id: clientId(), redirect_uri: callbackUrl(), scope: scopes(), state, code_challenge: b64url(crypto.createHash("sha256").update(verifier).digest()), code_challenge_method: "S256" }).forEach(([n, v]) => u.searchParams.set(n, v));
      return res.redirect(302, u.toString());
    }
    const ps = await pendingRef().get(), p = ps.exists ? ps.data() : null;
    if (!p || p.state !== q.state || Date.now() - p.t > 15 * 60000) return page("처음부터 다시 해 주세요", `승인 화면에서 너무 오래 있었거나, 다른 창에서 시작한 연결이에요.<br>${again}`);
    const r = await xToken({ grant_type: "authorization_code", code: String(q.code), redirect_uri: callbackUrl(), code_verifier: p.verifier });
    if (!r.ok || !r.json.access_token) return page("토큰을 받지 못했어요", `${esc(r.err)}<br>Client ID와 Client Secret, 그리고 트위터 앱에 적은 콜백 주소(<code>${esc(callbackUrl())}</code>)를 확인해 주세요.<br>서버에 저장된 값: Client ID ${clientId().length}자(${esc(clientId().slice(0, 4))}…), Client Secret ${clientSecret().length}자(${esc(clientSecret().slice(0, 2))}…). 메모해 둔 값과 길이가 다르면 다시 넣어 주세요.<br>${again}`);
    if (!r.json.refresh_token) return page("권한이 모자라요", `계속 쓸 수 있는 토큰(offline.access)을 받지 못했어요. 트위터 앱 유형이 "웹 앱, 자동화 앱 또는 봇"인지 확인해 주세요.<br>${again}`);
    const me = await xFetch(r.json.access_token, "GET", "/2/users/me");
    if (!me.ok || !me.json.data) return page("계정을 확인하지 못했어요", `${esc(me.err)}<br>${again}`);
    const id = me.json.data.id, name = me.json.data.username, owner = String(OWNER.value() || "").replace(/^@/, "").trim();
    if (owner && owner.toLowerCase() === String(name).toLowerCase()) return page("본계정으로 로그인돼 있어요", `지금 승인한 계정은 @${esc(name)} 이에요. 이 계정은 봇이 말을 걸 내 계정으로 적혀 있어요. 트위터에서 <b>봇 계정으로 바꿔 로그인한 다음</b> 다시 해 주세요.<br>${again}`);
    const as = await authRef().get(), prev = as.exists ? as.data() : null;
    if (prev && prev.botId && prev.botId !== id) return page("다른 계정이에요", `이미 @${esc(prev.bot)} 계정이 봇으로 연결돼 있어요. 지금 승인한 계정은 @${esc(name)} 이에요. 봇 계정을 바꾸려면 Firebase 콘솔의 Firestore에서 <code>xbot/auth</code> 문서를 지운 뒤 다시 해 주세요.`);
    await authRef().set({ botId: id, bot: name, access: r.json.access_token, refresh: r.json.refresh_token, exp: Date.now() + (Number(r.json.expires_in) || 7200) * 1000, scope: String(r.json.scope || SCOPES), broken: "", at: Date.now() });
    await pendingRef().delete().catch(() => {});
    return page("연결됐어요", `@${esc(name)} 계정이 봇으로 연결됐어요. 이 창은 닫아도 돼요. 봇은 2분마다 움직이고(조용할 땐 15분), 처음 한 번은 기준점만 잡아요.${hasScope(r.json.scope, "media") ? "" : ` (사진 올리기 권한(media.write)은 받지 못했어요. 트위터가 준 권한: <code>${esc(String(r.json.scope || "(안 알려줌)"))}</code>. 사진을 쓰려면 트위터 앱 권한을 \"읽기 및 쓰기\"로 두고 다시 연결해 주세요.)`}${DM_PER_DAY.value() > 0 && !hasScope(r.json.scope, "dm") ? ` (DM 권한(dm.read, dm.write)은 받지 못했어요. 트위터가 준 권한: <code>${esc(String(r.json.scope || "(안 알려줌)"))}</code>. 트위터 앱 권한을 \"읽기 및 쓰기 및 다이렉트 메시지\"로 두고 다시 연결해 주세요.)` : ""}`);
  }

  const fns = {
    jesteXbot: onSchedule({ schedule: `every ${CRON_MINUTES} minutes`, timeoutSeconds: 300, memory: "512MiB", maxInstances: 1, secrets: [X_CLIENT_ID, X_CLIENT_SECRET] }, async () => {
      // persona.txt가 있으면 앱 없이 그 캐릭터로 움직여요.
      if (soloPersona()) { try { const r = await runXbot(SOLO); if (!r.idle) console.log("xbot solo", JSON.stringify(r)); } catch (e) { console.error("xbot solo", String((e && e.message) || e)); } return; }
      // 봇 계정은 하나라서, "앱이 꺼져 있어도 먼저 톡"을 켠 첫 번째 사용자의 캐릭터로 움직여요.
      const users = await db.collection("users").where("serverEnabled", "==", true).limit(1).get();
      for (const u of users.docs) {
        try { const r = await runXbot(u.id); if (!r.idle) console.log("xbot", u.id.slice(0, 6), JSON.stringify(r)); }
        catch (e) { console.error("xbot", u.id.slice(0, 6), String((e && e.message) || e)); }
      }
    }),
    [AUTH_FN]: onRequest({ timeoutSeconds: 60, memory: "256MiB", secrets: [X_CLIENT_ID, X_CLIENT_SECRET] }, async (req, res) => {
      try { await connect(req, res); } catch (e) { console.error("xauth", String((e && e.message) || e)); res.status(500).send("error"); }
    }),
  };
  if (process.env.JESTE_TEST) fns._xtest = { runXbot, connect, getAccess, tidy, tidyDm, xLength, callbackUrl, SOLO, splitPhoto, readEvents, postSlots };
  return fns;
};
