import { ParsedReply } from '@/types/chat';

/**
 * 从LLM回复中解析出文字内容和图片标记
 * @param reply LLM的回复
 * @returns 解析后的文字和图片描述
 */
export const parseReply = (reply: string): ParsedReply => {
  // 匹配 [IMAGE: 图片描述] 标记
  const imageMatch = reply.match(/\[IMAGE:\s*(.+?)\]/);
  
  // 提取图片描述
  const imagePrompt = imageMatch ? imageMatch[1].trim() : null;
  
  // 去掉图片标记，得到纯文字内容
  const textContent = reply
    .replace(/\[IMAGE:\s*.+?\]/g, '')
    .trim();
  
  return {
    text: textContent,
    imagePrompt,
  };
};

/**
 * 增强图片生成Prompt，确保与角色外观一致
 * @param rawPrompt 原始的图片描述
 * @param appearance 角色的外观描述
 * @returns 增强后的图片描述
 */
export const enhanceImagePrompt = (
  rawPrompt: string,
  appearance: string
): string => {
  return `${rawPrompt}。画风要求：动漫风格，高质量，精细，${appearance}。不要出现文字。`;
};
