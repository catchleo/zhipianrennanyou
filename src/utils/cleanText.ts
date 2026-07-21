/**
 * 清理文本，准备用于TTS语音合成
 * 移除所有不适合朗读的内容
 * @param text 原始文本
 * @returns 清理后的文本
 */
export const cleanTextForSpeech = (text: string): string => {
  return text
    // 去掉图片标记 [IMAGE: ...]
    .replace(/\[IMAGE:\s*.+?\]/g, '')
    // 去掉中文括号内容（）
    .replace(/（[^）]*）/g, '')
    // 去掉英文括号内容 ()
    .replace(/\([^)]*\)/g, '')
    // 去掉中括号内容 []
    .replace(/\[[^\]]*\]/g, '')
    // 去掉其他中文标点 「」『』【】
    .replace(/[「」『』【】]/g, '')
    // 去掉多余空格
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * 检查清理后的文本是否为空
 * @param text 原始文本
 * @returns 清理后的文本，如果为空返回null
 */
export const getCleanedTextOrNull = (text: string): string | null => {
  const cleaned = cleanTextForSpeech(text);
  return cleaned.length > 0 ? cleaned : null;
};
