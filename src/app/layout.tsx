import type { Metadata } from 'next';
import { Inspector } from 'react-dev-inspector';
import { ChatProvider } from '@/context/ChatContext';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '纸片人男朋友',
    template: '%s | 纸片人男朋友',
  },
  description: 'AI虚拟恋爱聊天产品，与你的纸片人男友来一场心动邂逅',
  keywords: ['AI', '虚拟男友', '聊天', '角色扮演', '恋爱'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.COZE_PROJECT_ENV === 'DEV';

  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <ChatProvider>
          {isDev && <Inspector />}
          {children}
        </ChatProvider>
      </body>
    </html>
  );
}