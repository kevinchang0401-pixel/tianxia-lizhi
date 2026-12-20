/**
 * ============================================================================
 * 《天下立志傳》v7 攻擊動作播放模組 — v7/js/v7_attack.js
 * ============================================================================
 * 任務單號：CMD-230 第3批（CMD-227 攻擊動作與特效整合）
 * 依賴檔案：
 *   - v7/data/attack_manifest.json（18 位名將三姿勢立繪與 CMD-226 MP4 對照表）
 *   - 可選：對應立繪圖檔與 CMD-226 MP4 影片檔（自動降級，不報錯）
 *
 * 規範宣告：
 *   - 純原生 JavaScript，零外部套件，可單獨載入不報錯，完全不動 v6 任何檔案。
 *   - 播放優先級：
 *     (1) 有 cmd226 影片且 preferVideo=true → 播放 MP4（固定鏡頭、mix-blend-mode:multiply 去白底），若影片載入失敗自動降級至三姿勢立繪。
 *     (2) 有 attackPose (atk1→atk2→atk3) → 依序切換三張立繪，搭配前衝位移、殘影（afterimage）與震屏（screen shake）。
 *     (3) 無攻擊姿勢圖 → 使用純 CSS 關鍵影格執行「後仰蓄力→前衝出招→回位」＋震屏。
 *
 * 基本用法（瀏覽器）：
 *   const fx = new window.V7Attack();
 *   await fx.loadManifest('./data/attack_manifest.json');
 *   await fx.playAttack(containerEl, 'sg_001', { direction: 'left', preferVideo: true });
 * ============================================================================
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V7Attack = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var STYLE_ID = 'v7-attack-injected-style';

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '@keyframes v7-css-lunge-left {',
      '  0% { transform: translateX(0) rotate(0deg); }',
      '  25% { transform: translateX(18px) rotate(4deg) scale(0.98); }',
      '  55% { transform: translateX(-48px) rotate(-6deg) scale(1.06); }',
      '  80% { transform: translateX(-16px) rotate(-2deg) scale(1.01); }',
      '  100% { transform: translateX(0) rotate(0deg) scale(1); }',
      '}',
      '@keyframes v7-css-lunge-right {',
      '  0% { transform: translateX(0) rotate(0deg); }',
      '  25% { transform: translateX(-18px) rotate(-4deg) scale(0.98); }',
      '  55% { transform: translateX(48px) rotate(6deg) scale(1.06); }',
      '  80% { transform: translateX(16px) rotate(2deg) scale(1.01); }',
      '  100% { transform: translateX(0) rotate(0deg) scale(1); }',
      '}',
      '@keyframes v7-screen-shake {',
      '  0%, 100% { transform: translate(0, 0); }',
      '  20% { transform: translate(-6px, 3px); }',
      '  40% { transform: translate(6px, -4px); }',
      '  60% { transform: translate(-5px, -2px); }',
      '  80% { transform: translate(4px, 3px); }',
      '}',
      '.v7-atk-lunge-left { animation: v7-css-lunge-left 680ms cubic-bezier(.22,.8,.36,1); }',
      '.v7-atk-lunge-right { animation: v7-css-lunge-right 680ms cubic-bezier(.22,.8,.36,1); }',
      '.v7-atk-shake { animation: v7-screen-shake 280ms ease-in-out; }',
      '.v7-atk-afterimage {',
      '  position: absolute; inset: 0; pointer-events: none; opacity: 0.45;',
      '  filter: sepia(0.35) brightness(1.1); transition: opacity 260ms ease, transform 260ms ease;',
      '}',
      '.v7-atk-video {',
      '  width: 100%; height: 100%; object-fit: contain; mix-blend-mode: multiply; pointer-events: none;',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function V7Attack(manifestData) {
    this.manifest = { basePaths: { portrait: '', video: '' }, entries: {} };
    if (manifestData) this.setManifest(manifestData);
  }

  V7Attack.prototype.setManifest = function (data) {
    if (!data) return;
    this.manifest = {
      basePaths: data.basePaths || { portrait: '', video: '' },
      entries: data.entries || {}
    };
  };

  V7Attack.prototype.loadManifest = async function (url) {
    if (typeof fetch !== 'function') {
      throw new Error('目前環境不支援 fetch，請使用 setManifest(data)。');
    }
    var res = await fetch(url || './data/attack_manifest.json');
    if (!res.ok) throw new Error('無法載入 attack_manifest.json: HTTP ' + res.status);
    var json = await res.json();
    this.setManifest(json);
    return this.manifest;
  };

  /**
   * 查詢指定角色 ID 或中文名的攻擊資產與建議播放模式（video / pose3 / cssFallback）。
   */
  V7Attack.prototype.resolvePlan = function (charIdOrName, options) {
    var opts = options || {};
    var entries = this.manifest.entries || {};
    var entry = entries[charIdOrName] || null;
    if (!entry) {
      var keys = Object.keys(entries);
      for (var i = 0; i < keys.length; i++) {
        if (entries[keys[i]].name === charIdOrName) {
          entry = entries[keys[i]];
          break;
        }
      }
    }
    function isReady(val) {
      return typeof val === 'string' && val.length > 0 && val !== '未上傳' && val !== '待確認';
    }
    var pBase = opts.portraitBasePath !== undefined ? opts.portraitBasePath : (isReady(this.manifest.basePaths.portrait) ? this.manifest.basePaths.portrait : '');
    var vBase = opts.videoBasePath !== undefined ? opts.videoBasePath : (isReady(this.manifest.basePaths.video) ? this.manifest.basePaths.video : '');
    var preferVideo = opts.preferVideo !== false;
    var validPoses = (entry && Array.isArray(entry.attackPose))
      ? entry.attackPose.filter(isReady).map(function (f) { return pBase + f; })
      : [];
    var idleUrl = (entry && isReady(entry.idle)) ? pBase + entry.idle : null;

    if (entry && isReady(entry.video) && preferVideo) {
      return {
        mode: 'video',
        name: entry.name,
        videoUrl: vBase + entry.video,
        attackPoseUrls: validPoses,
        idleUrl: idleUrl
      };
    }
    if (validPoses.length >= 3) {
      return {
        mode: 'pose3',
        name: entry.name,
        attackPoseUrls: validPoses,
        idleUrl: idleUrl
      };
    }
    return {
      mode: 'cssFallback',
      name: entry ? entry.name : String(charIdOrName || ''),
      attackPoseUrls: [],
      idleUrl: idleUrl
    };
  };

  /**
   * 觸發震屏效果（預設作用於 document.body 或指定 shakeTarget）。
   */
  V7Attack.prototype.triggerShake = function (targetEl) {
    if (typeof document === 'undefined') return;
    var el = targetEl || document.body;
    if (!el || !el.classList) return;
    el.classList.remove('v7-atk-shake');
    void el.offsetWidth;
    el.classList.add('v7-atk-shake');
    setTimeout(function () { el.classList.remove('v7-atk-shake'); }, 300);
  };

  /**
   * 依序執行完整出招動畫（支援 video → pose3 降級 → cssFallback）。
   */
  V7Attack.prototype.playAttack = async function (containerEl, charIdOrName, options) {
    var opts = options || {};
    var plan = this.resolvePlan(charIdOrName, opts);
    if (typeof document === 'undefined' || !containerEl) {
      return { ok: true, mode: plan.mode, plan: plan, headless: true };
    }
    injectStyles();
    var dir = opts.direction === 'right' ? 'right' : 'left';
    var shakeTarget = opts.shakeTarget || document.body;

    // 1. 優先播 CMD-226 影片
    if (plan.mode === 'video') {
      var videoOk = await this._playVideo(containerEl, plan.videoUrl, shakeTarget);
      if (videoOk) return { ok: true, mode: 'video', plan: plan };
      // 若影片載入失敗且有三姿勢圖則自動降級
      if (plan.attackPoseUrls.length >= 3) {
        await this._playPose3(containerEl, plan, dir, shakeTarget);
        return { ok: true, mode: 'pose3_fallback', plan: plan };
      }
    }

    // 2. 三姿勢立繪切換 + 前衝位移 + 殘影 + 震屏
    if (plan.mode === 'pose3' && plan.attackPoseUrls.length >= 3) {
      await this._playPose3(containerEl, plan, dir, shakeTarget);
      return { ok: true, mode: 'pose3', plan: plan };
    }

    // 3. 純 CSS 後仰→前衝→回位
    await this._playCssFallback(containerEl, dir, shakeTarget);
    return { ok: true, mode: 'cssFallback', plan: plan };
  };

  V7Attack.prototype._playVideo = function (containerEl, videoUrl, shakeTarget) {
    var self = this;
    return new Promise(function (resolve) {
      var img = containerEl.querySelector('img');
      var video = document.createElement('video');
      video.src = videoUrl;
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;
      video.className = 'v7-atk-video';
      var settled = false;
      function cleanup(ok) {
        if (settled) return;
        settled = true;
        if (video.parentNode) video.parentNode.removeChild(video);
        if (img) img.style.visibility = '';
        resolve(ok);
      }
      video.onerror = function () { cleanup(false); };
      video.onended = function () { cleanup(true); };
      video.onplaying = function () {
        if (img) img.style.visibility = 'hidden';
        setTimeout(function () { self.triggerShake(shakeTarget); }, 1100);
      };
      containerEl.appendChild(video);
      var playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () { cleanup(false); });
      }
      setTimeout(function () { cleanup(true); }, 4200);
    });
  };

  V7Attack.prototype._playPose3 = async function (containerEl, plan, dir, shakeTarget) {
    var img = containerEl.querySelector('img');
    var origSrc = img ? img.src : '';
    var sign = dir === 'left' ? -1 : 1;
    var origPos = containerEl.style.position;
    if (!origPos) containerEl.style.position = 'relative';

    // atk1：後仰蓄力
    if (img) img.src = plan.attackPoseUrls[0];
    containerEl.style.transition = 'transform 180ms ease-out';
    containerEl.style.transform = 'translateX(' + (-18 * sign) + 'px) scale(0.98)';
    await wait(240);

    // atk2：前衝出招 + 殘影 + 震屏
    if (img) {
      var ghost = img.cloneNode(false);
      ghost.className = 'v7-atk-afterimage';
      containerEl.appendChild(ghost);
      setTimeout(function () {
        ghost.style.opacity = '0';
        ghost.style.transform = 'translateX(' + (-24 * sign) + 'px)';
      }, 20);
      setTimeout(function () { if (ghost.parentNode) ghost.parentNode.removeChild(ghost); }, 300);
      img.src = plan.attackPoseUrls[1];
    }
    containerEl.style.transition = 'transform 140ms cubic-bezier(.15,.85,.35,1)';
    containerEl.style.transform = 'translateX(' + (52 * sign) + 'px) scale(1.06)';
    this.triggerShake(shakeTarget);
    await wait(320);

    // atk3：收招回位
    if (img) img.src = plan.attackPoseUrls[2];
    containerEl.style.transition = 'transform 260ms ease-in-out';
    containerEl.style.transform = 'translateX(0px) scale(1)';
    await wait(300);

    if (img && (plan.idleUrl || origSrc)) img.src = origSrc || plan.idleUrl;
  };

  V7Attack.prototype._playCssFallback = async function (containerEl, dir, shakeTarget) {
    var cls = dir === 'left' ? 'v7-atk-lunge-left' : 'v7-atk-lunge-right';
    containerEl.classList.remove(cls);
    void containerEl.offsetWidth;
    containerEl.classList.add(cls);
    setTimeout(function () { this.triggerShake(shakeTarget); }.bind(this), 240);
    await wait(700);
    containerEl.classList.remove(cls);
  };

  return V7Attack;
});
