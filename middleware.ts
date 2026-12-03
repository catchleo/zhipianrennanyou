import { NextRequest, NextResponse } from 'next/server';

/**
 * Edge Middleware：API 路由防护
 *
 * 策略：
 * 1. 仅对 /api/chat、/api/image、/api/tts 三个付费 API 生效（matcher 已限定）
 * 2. 校验 host / origin / referer 三者至少有一个在白名单内
 *    - 正常浏览器同源请求：host、origin、referer 齐
 *    - 裸 curl（扫描引擎盗刷）：origin=null、referer 缺失、host 是 Vercel 但没前端上下文 → 被挡
 *    - Vercel Preview 域名：匹配 *.vercel.app
 *    - localhost 开发：放行
 * 3. 白名单从 process.env.ALLOWED_HOSTS 读取，逗号分隔；缺省时使用内置默认
 * 4. 返回 403 JSON，不暴露校验细节
 *
 * 不做的事：
 * - 不校验 Authorization header——前端零改动需求，同源 Origin 已足够挡扫描引擎
 * - 不做请求体/签名校验——API key 只在服务端，不向外暴露
 */

const DEFAULT_ALLOWED_HOSTS = [
  // 正式域名（部署时替换为实际域名，也可保留）
  'zhipianrennanyou-puce.vercel.app',
  // Vercel Preview 域名通配
  '*.vercel.app',
  // 自定义域名通配（部署时按需加上 *.yourdomain.com）
  // '*.example.com',
  // 本地开发
  'localhost:5000',
  'localhost:5001',
  'localhost:3000',
  '127.0.0.1',
];

function isHostAllowed(host: string, allowed: string[]): boolean {
  const h = host.toLowerCase();
  return allowed.some((pattern) => {
    if (pattern.startsWith('*.')) {
      const suffix = pattern.slice(1); // ".vercel.app"
      return h.endsWith(suffix) || h === pattern.slice(2);
    }
    const [patHost, patPort] = pattern.split(':');
    const [gotHost, gotPort] = h.split(':');
    if (patPort !== undefined && gotPort !== patPort) return false;
    return gotHost === patHost;
  });
}

function isOriginAllowed(origin: string | null, allowed: string[]): boolean {
  if (!origin || origin === 'null') return false;
  try {
    const host = new URL(origin).host;
    return isHostAllowed(host, allowed);
  } catch {
    return false;
  }
}

function isRefererAllowed(referer: string | null, allowed: string[]): boolean {
  if (!referer) return false;
  try {
    const host = new URL(referer).host;
    return isHostAllowed(host, allowed);
  } catch {
    return false;
  }
}

export function middleware(request: NextRequest) {
  const allowedRaw = process.env.ALLOWED_HOSTS || '';
  const allowed = allowedRaw
    ? allowedRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : DEFAULT_ALLOWED_HOSTS;

  const host = request.headers.get('host') || '';
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');

  const hostOk = isHostAllowed(host, allowed);
  const originOk = isOriginAllowed(origin, allowed);
  const refererOk = isRefererAllowed(referer, allowed);

  // 至少满足两个来源可信：
  //   - 浏览器同源请求：host ∧ (origin 或 referer) 都在白名单
  //   - 本地 localhost：host 在 localhost 且 origin 也在 localhost 范围内
  //     （开发环境用浏览器带 Origin 就能过；裸 curl 本地拦截是 Vercel 线上安全策略的本地镜像）
  const isLocalHost = host.startsWith('localhost') || host === '127.0.0.1';
  const localOriginOk =
    !origin ||
    origin === 'null' ||
    origin.startsWith('http://localhost') ||
    origin.startsWith('http://127.0.0.1');
  const pass =
    (isLocalHost && localOriginOk) ||
    (hostOk && (originOk || refererOk));

  if (!pass) {
    return NextResponse.json(
      { error: 'Forbidden' },
      {
        status: 403,
        headers: {
          'Content-Type': 'application/json',
          // 不暴露校验细节，防止攻击者伪造 host 规则
          'X-Robots-Tag': 'none',
        },
      }
    );
  }

  return NextResponse.next();
}

// 仅对三个付费 API 路由生效
export const config = {
  matcher: ['/api/chat', '/api/image', '/api/tts'],
};
