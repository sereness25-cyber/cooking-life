/* =========================================================
   COOKING LIFE — BGM（音楽ファイルは使わず、曲のデータからその場で音を作る）
   ・場所ごとに曲を変える（タイトル・ホーム・キッチン・お店・買い物・外・コンテスト）
   ・Unity 版 Bgm.cs と同じ曲データ・同じ作り方
   メロディの書き方：1文字＝8分音符。1〜7＝音階、8・9・x・y＝1オクターブ上の 1・2・3・4、
   a・b・c＝1オクターブ下の 5・6・7、'-'＝のばす、'.'＝休み
   ========================================================= */
const BGM_SONGS = {
  title:   { bpm: 84,  key: 0,  minor: false, lead: 'piano',   acc: 'pad',  drum: 0, vol: 1,
    chords: ['1', '5', '6', '4', '1', '5', '4', '5'],
    mel: '3-5-8---' + '7-6-5---' + '6-5-3-5-' + '6-------' + '3-5-8-9-' + 'x-9-8-7-' + '8-6-4-6-' + '5---....' },
  home:    { bpm: 100, key: 5,  minor: false, lead: 'marimba', acc: 'arp',  drum: 1, vol: 1,
    chords: ['1', '6', '4', '5', '1', '6', '2', '5'],
    mel: '1.3.5.3.' + '6.5.3-..' + '4.6.8.6.' + '5---....' + '3.5.8.5.' + '6.8.6.5.' + '4.3.2.4.' + '2---c---' },
  kitchen: { bpm: 118, key: 2,  minor: false, lead: 'pluck',   acc: 'stab', drum: 2, vol: .9,
    chords: ['1', '4', '5', '4', '1', '4', '2', '5'],
    mel: '1.3.5.35' + '6.4.1.46' + '5.7.9.75' + '6---4...' + '8.5.3.58' + '9.8.6.4.' + '2.4.6.42' + '5-7-5-..' },
  rest:    { bpm: 92,  key: 0,  minor: false, lead: 'epiano',  acc: 'pad7', drum: 1, vol: 1,
    chords: ['1', '6', '2', '5', '1', '6', '2', '5'],
    mel: '7-5-3---' + '1-3-5-..' + '4-6-8-6-' + '7---5...' + '3-5-7-9-' + '8-6-5-3-' + '2-4-6-4-' + '5---....' },
  shop:    { bpm: 108, key: 7,  minor: false, lead: 'marimba', acc: 'stab', drum: 1, vol: 1,
    chords: ['1', '5', '6', '4', '1', '5', '6', '4'],
    mel: '5.5.6.5.' + '9.9.8.7.' + '8.6.3.6.' + '4-6-8-..' + '5.5.6.5.' + '7.9.x.9.' + '8.6.5.3.' + '4---....' },
  outdoor: { bpm: 84,  key: 7,  minor: false, lead: 'flute',   acc: 'arp',  drum: 0, vol: 1,
    chords: ['1', '4', '1', '5', '6', '4', '1', '5'],
    mel: '5---3---' + '4---6---' + '5---8---' + '7---5---' + '6---8---' + '6-5-4---' + '3---5---' + '2-------' },
  contest: { bpm: 126, key: 9,  minor: true,  lead: 'pluck',   acc: 'stab', drum: 2, vol: .9,
    chords: ['1', '6', '7', '1', '4', '6', '7', '5M'],
    mel: '1.1.3.5.' + '6.5.3.1.' + '7.7.9.7.' + '5---....' + '4.4.6.8.' + '6.5.4.3.' + '2.4.7.4.' + '5-2-5-..' },
};
// 画面 → 曲
function bgmSongFor(sc) {
  if (typeof C1 !== 'undefined' && C1) return 'contest';
  if (sc === 'title') return 'title';
  if (sc === 'kitchen') return 'kitchen';
  if (sc === 'rest' || sc === 'cafe') return 'rest';
  if (sc === 'shop' || sc === 'market' || sc === 'butcher') return 'shop';
  if (['farm', 'fish', 'forage', 'ranch', 'aqua'].includes(sc)) return 'outdoor';
  if (sc === 'contest') return 'contest';
  return 'home';
}

/* ---------- 曲の音を作る（Unity 版 Bgm.Render と同じ） ---------- */
const BGM_SR = 22050;
const BGM_MAJ = [0, 2, 4, 5, 7, 9, 11], BGM_MIN = [0, 2, 3, 5, 7, 8, 10];
function bgmDeg(sc, d) { const o = Math.floor(d / 7), i = ((d % 7) + 7) % 7; return sc[i] + 12 * o; }   // 0 始まりの音階番号 → 半音
function bgmMelNote(ch) {
  const m = { a: -3, b: -2, c: -1, '8': 7, '9': 8, x: 9, y: 10 };
  if (ch in m) return m[ch]; const n = +ch; return n >= 1 && n <= 7 ? n - 1 : null;
}
function bgmChord(sc, c) {   // 和音の半音（根音から3つか4つ）
  const d = +c[0] - 1, maj = c.includes('M');
  if (maj) { const r = bgmDeg(sc, d); return [r, r + 4, r + 7, r + 10]; }
  return [bgmDeg(sc, d), bgmDeg(sc, d + 2), bgmDeg(sc, d + 4), bgmDeg(sc, d + 6)];
}
function bgmRender(song) {
  const B = BGM_SONGS[song]; const sc = B.minor ? BGM_MIN : BGM_MAJ;
  const e8 = 60 / B.bpm / 2, bars = B.chords.length, len = Math.round(bars * 8 * e8 * BGM_SR);
  const out = new Float32Array(len); let seed = 12345;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const hz = semi => 440 * Math.pow(2, (semi - 9) / 12);   // 0 = C4
  // 1つの音を足す（はみ出した分は曲の頭につなげて、切れ目なくくり返せるようにする）
  function note(t0, dur, semi, kind, amp) {
    const f = hz(semi + B.key), s0 = Math.round(t0 * BGM_SR);
    const rel = kind === 'pad' || kind === 'flute' ? .35 : .12;
    const n = Math.round((dur + rel) * BGM_SR); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / BGM_SR; let env, v;
      if (kind === 'pad') env = Math.min(1, t / .25) * (t > dur ? Math.max(0, 1 - (t - dur) / rel) : 1);
      else if (kind === 'flute') env = Math.min(1, t / .06) * (t > dur ? Math.max(0, 1 - (t - dur) / rel) : 1);
      else { const dk = kind === 'bass' ? 2.2 : kind === 'marimba' ? 7 : kind === 'pluck' ? 5 : 3; env = Math.min(1, t / .005) * Math.exp(-t * dk) * (t > dur ? Math.max(0, 1 - (t - dur) / rel) : 1); }
      const vib = kind === 'flute' ? 1 + .004 * Math.sin(2 * Math.PI * 5 * t) : 1;
      ph += 2 * Math.PI * f * vib / BGM_SR;
      if (kind === 'piano') v = Math.sin(ph) + .35 * Math.sin(2 * ph) * Math.exp(-t * 4) + .12 * Math.sin(3 * ph) * Math.exp(-t * 6);
      else if (kind === 'epiano') v = Math.sin(ph + .6 * Math.sin(ph) * Math.exp(-t * 3));
      else if (kind === 'marimba') v = Math.sin(ph) + .25 * Math.sin(4 * ph) * Math.exp(-t * 30);
      else if (kind === 'pluck') v = Math.sin(ph) + .3 * Math.sin(2 * ph) + .15 * Math.sin(3 * ph) * Math.exp(-t * 8);
      else if (kind === 'bass') v = Math.sin(ph) + .2 * Math.sin(2 * ph);
      else if (kind === 'flute') v = Math.sin(ph) + .08 * Math.sin(2 * ph);
      else v = Math.sin(ph) * .7 + .3 * Math.sin(ph * 1.003);
      out[(s0 + i) % len] += v * env * amp;
    }
  }
  function hit(t0, kind) {   // 打楽器
    const s0 = Math.round(t0 * BGM_SR), n = Math.round((kind === 'kick' ? .18 : .05) * BGM_SR); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / BGM_SR; let v;
      if (kind === 'kick') { ph += 2 * Math.PI * (50 + 90 * Math.exp(-t * 30)) / BGM_SR; v = Math.sin(ph) * Math.exp(-t * 18) * .5; }
      else v = (rnd() * 2 - 1) * Math.exp(-t * 70) * .12;
      out[(s0 + i) % len] += v;
    }
  }
  for (let b = 0; b < bars; b++) {
    const ch = bgmChord(sc, B.chords[b]), tb = b * 8 * e8;
    // ベース（1拍目と3拍目）
    note(tb, e8 * 3.6, ch[0] - 24, 'bass', .5); note(tb + 4 * e8, e8 * 3.6, ch[0] - 24 + (b % 2 ? 7 : 0), 'bass', .42);
    // 伴奏
    if (B.acc === 'pad' || B.acc === 'pad7') { const tones = B.acc === 'pad7' ? ch : ch.slice(0, 3); for (const s of tones) note(tb, e8 * 7.6, s - 12, B.acc === 'pad7' ? 'epiano' : 'pad', B.acc === 'pad7' ? .14 : .13); }
    else if (B.acc === 'arp') { const seq = [0, 1, 2, 1, 0, 1, 2, 1]; for (let i = 0; i < 8; i++) note(tb + i * e8, e8 * .9, ch[seq[i]] - 12 + (i === 2 || i === 6 ? 12 : 0), 'pluck', .12); }
    else if (B.acc === 'stab') for (let i = 1; i < 8; i += 2) for (const s of ch.slice(0, 3)) note(tb + i * e8, e8 * .5, s - 12, 'pluck', .08);
    // 打楽器
    if (B.drum) for (let i = 0; i < 8; i++) { if (i % 4 === 0) hit(tb + i * e8, 'kick'); if (B.drum === 2 ? true : i % 2 === 1) hit(tb + i * e8, 'hat'); }
  }
  // メロディ
  const M = B.mel; const lead = B.lead;
  for (let i = 0; i < M.length; i++) {
    const nn = bgmMelNote(M[i]); if (nn == null) continue;
    let k = 1; while (i + k < M.length && M[i + k] === '-') k++;
    note(i * e8, k * e8 * .92, bgmDeg(sc, nn), lead, lead === 'flute' ? .26 : .3);
  }
  // 大きさをそろえる
  let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(out[i]));
  const g = .9 / (pk || 1) * B.vol; for (let i = 0; i < len; i++) out[i] *= g;
  return out;
}

/* ---------- 流す ---------- */
const BGM = { cache: {}, cur: null, src: null, gain: null, vol: .32 };
try { UI.bgmOff = localStorage.getItem('cookinglife.bgm') === '0'; } catch (e) { }
function setBgmOff(m) { UI.bgmOff = m; try { localStorage.setItem('cookinglife.bgm', m ? '0' : '1'); } catch (e) { } bgmUpdate(); }
function bgmUpdate() {
  const C = AU.ctx; if (!C) return;
  const want = UI.muted || UI.bgmOff || document.hidden ? null : bgmSongFor(UI.screen);
  if (want === BGM.cur) return;
  const t = C.currentTime;
  if (BGM.src) { const g = BGM.gain, s = BGM.src; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .8); try { s.stop(t + .9); } catch (e) { } }
  BGM.src = BGM.gain = null; BGM.cur = want; if (!want) return;
  let buf = BGM.cache[want];
  if (!buf) { const d = bgmRender(want); buf = C.createBuffer(1, d.length, BGM_SR); buf.getChannelData(0).set(d); BGM.cache[want] = buf; }
  const s = C.createBufferSource(); s.buffer = buf; s.loop = true;
  const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(BGM.vol, t + 1.2);
  s.connect(g); g.connect(C.destination); s.start(t); BGM.src = s; BGM.gain = g;
}
// 音を出せるのは、画面に一度さわってから（ブラウザのきまり）
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { audioInit(); if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume(); bgmUpdate(); }, { capture: true, passive: true }));
document.addEventListener('visibilitychange', bgmUpdate);
setInterval(bgmUpdate, 700);
{ const _setMutedBgm = setMuted; setMuted = function (m) { const r = _setMutedBgm.apply(this, arguments); if (!m) audioInit(); bgmUpdate(); return r; }; }

// 設定に「BGM」の ON/OFF を足す
{ const _settingsBgm = settingsModal; settingsModal = function () {
    const r = _settingsBgm.apply(this, arguments);
    const snd = document.querySelector('#modal [data-x=snd]'); const it = snd && snd.closest('.item');
    if (it) {
      it.querySelector('.grow').innerHTML = 'サウンド<div class="s">効果音と BGM をまとめて ON/OFF します</div>';
      it.insertAdjacentHTML('afterend', `<div class="item"><div class="grow">BGM<div class="s">場所ごとに曲が変わります</div></div><button class="btn sm" data-x="bgm">${UI.bgmOff ? 'OFF' : 'ON'}</button></div>`);
      document.querySelector('#modal [data-x=bgm]').onclick = () => { setBgmOff(!UI.bgmOff); closeModal(); settingsModal(); };
    }
    return r; }; }
