// 页面路由：用 URL 的 # 片段而不是路径，因为站点托管在 GitHub Pages 的静态目录下，
// 没有服务端重写规则；# 片段完全由浏览器处理，刷新、直链、深链接都不需要额外配置。
//
// 约定的片段格式：
//   (空) 或 #/        → 首页
//   #/filter          → 过滤器
//   #/agent           → 接入 Agent
//   #s=<payload>      → 分享链接，打开后落到过滤器页并由页面解析其中的命令与规则

export type RouteId = 'home' | 'filter' | 'agent';

/** 分享链接的片段前缀，与 shareState.ts 保持一致（那里有单测锁定，不要改字面量） */
export const SHARE_HASH_PREFIX = '#s=';

/**
 * 跨页的一次性意图标记：Agent 页点「预览」后要在过滤器页自动打开对比弹窗。
 * 用 sessionStorage 而不是 URL，因为它是「做一件事」而不是「去一个地方」，
 * 不该留在地址栏里被转发或收藏。
 */
export const OPEN_PREVIEW_KEY = 'curl-filter:open-preview';

export const ROUTE_PATHS: Record<RouteId, string> = {
  home: '#/',
  filter: '#/filter',
  agent: '#/agent'
};

/** 判断当前片段是否是分享链接载荷 */
export function isShareHash(hash: string): boolean {
  return hash.startsWith(SHARE_HASH_PREFIX);
}

/**
 * 由 location.hash 解析页面。
 *
 * 未知片段一律回落到首页而不是报错——地址栏是用户可以随手改的，
 * 一个拼错的 #/filer 不该白屏。
 */
export function parseRoute(hash: string): RouteId {
  if (isShareHash(hash)) return 'filter';

  const path = hash.replace(/^#/, '').replace(/^\/?/, '').replace(/\/+$/, '');
  if (path === '' ) return 'home';
  if (path === 'filter') return 'filter';
  if (path === 'agent') return 'agent';
  return 'home';
}

/** 生成某一页的 href，用作导航链接 */
export function routeHref(route: RouteId): string {
  return ROUTE_PATHS[route];
}
