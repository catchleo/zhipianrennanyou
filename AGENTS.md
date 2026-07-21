# 纸片人男友 - 项目规范

## 项目概览

AI虚拟恋爱聊天产品，用户选择一个有人设的虚拟男友角色，通过文字聊天互动。角色会回复文字、发语音消息、还会主动发"自拍照片"。

## 技术栈

- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4
- **AI集成**: coze-coding-dev-sdk

## 目录结构

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts      # LLM对话API
│   │   ├── tts/route.ts       # TTS语音合成API
│   │   └── image/route.ts     # AI图像生成API
│   ├── layout.tsx             # 全局布局
│   └── page.tsx              # 主页面
├── components/
│   ├── CharacterSelect.tsx    # 角色选择界面
│   ├── ChatScreen.tsx        # 聊天主界面
│   ├── MessageBubble.tsx     # 消息气泡
│   ├── VoicePlayer.tsx       # 语音播放器
│   ├── ImageViewer.tsx        # 图片查看器
│   └── TypingIndicator.tsx   # 正在输入动画
├── context/
│   └── ChatContext.tsx        # 聊天状态管理
├── data/
│   └── characters.ts           # 角色数据和系统提示词
├── types/
│   └── chat.ts                 # 类型定义
└── utils/
    ├── parseReply.ts           # 解析LLM回复
    └── cleanText.ts            # 文本清理（TTS用）
```

## 角色系统

### 预设角色

| ID | 名字 | 类型 | 声音 |
|---|---|---|---|
| warm-boy | 林屿 | 温柔学长 | zh_male_taocheng_uranus_bigtts |
| cool-guy | 顾冽 | 高冷总监 | zh_male_m191_uranus_bigtts |
| sunshine | 苏晨 | 阳光大男孩 | zh_male_taocheng_uranus_bigtts |
| artsy | 沈默 | 文艺音乐人 | zh_male_m191_uranus_bigtts |

## API接口

### /api/chat
- **方法**: POST
- **功能**: LLM对话生成
- **参数**: characterId, systemPrompt, messages

### /api/tts
- **方法**: POST
- **功能**: TTS语音合成
- **参数**: text, speaker, uid

### /api/image
- **方法**: POST
- **功能**: AI图像生成
- **参数**: prompt, uid

## 开发命令

```bash
pnpm dev    # 开发环境（端口5000）
pnpm build  # 生产构建
pnpm start  # 生产环境启动
pnpm lint   # 代码检查
pnpm ts-check # TypeScript检查
```

## 关键实现

### 图片标记格式
LLM回复中使用 `[IMAGE: 图片描述]` 标记来决定何时发送图片。

### 消息类型
- 文字消息: 普通聊天气泡
- 语音消息: 带播放按钮的气泡
- 图片消息: 缩略图气泡，点击放大

### 并行处理
文字、语音、图片生成并行处理，提升响应速度。
