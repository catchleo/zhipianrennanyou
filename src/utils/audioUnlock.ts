// 浏览器音频自动播放解锁工具
//
// 背景：Chrome/Safari 的 Autoplay Policy 禁止在没有用户手势的情况下播放有声媒体。
// TTS 合成需要 15~30 秒，等音频返回时早已脱离用户手势上下文，直接 audio.play() 会被拦截。
//
// 解法：在用户首次真实手势（点击/触摸/按键）内创建并 resume 一个全局 AudioContext。
// AudioContext 一旦在手势内被 resume，会持续保持 running 状态；之后把 HTMLAudioElement
// 通过 MediaElementAudioSourceNode 接入该 context，即使播放发生在几十秒后的异步回调里，
// 声音依然可以正常播出（Web Audio 的放行依据是 context 状态，而非瞬时手势）。

let sharedContext: AudioContext | null = null;
let bound = false;

/** 获取（懒创建）共享 AudioContext */
export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedContext) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    sharedContext = new AC();
  }
  return sharedContext;
}

/** 在用户手势中调用：恢复 AudioContext（幂等，可反复调用） */
export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {
      /* resume 被拒绝时静默忽略，后续手势会再试 */
    });
  }
}

/**
 * 绑定全局手势监听，用户与页面第一次交互时即完成音频解锁。
 * 只需在应用挂载时调用一次（幂等）。
 */
export function bindAudioUnlock(): () => void {
  if (typeof window === 'undefined' || bound) return () => {};
  bound = true;

  const handler = () => unlockAudio();
  // pointerdown 覆盖鼠标点击与触摸；keydown 覆盖回车发送等键盘操作
  window.addEventListener('pointerdown', handler);
  window.addEventListener('keydown', handler);
  // 立即尝试一次（页面可能正处在手势派发链路中）
  unlockAudio();

  return () => {
    window.removeEventListener('pointerdown', handler);
    window.removeEventListener('keydown', handler);
    bound = false;
  };
}
