import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  async redirects() {
    return [
      {
        // 旧搜索页（开发期遗留）→ 产品目录页；query 参数自动保留
        source: "/search-test",
        destination: "/products",
        permanent: true,
      },
      {
        // BE17/B/001 的旧 slug 含斜杠（/products/be17/b/001 404）→ 新 slug be17-b-001；
        // 库内 slug 同步改（2026-12-07 404 修复 B）。redirects 先于中间件执行，
        // 故无前缀版与 /zh 版都要写，/en、/ru 版同理。
        source: "/products/be17/b/001",
        destination: "/products/be17-b-001",
        permanent: true,
      },
      {
        source: "/zh/products/be17/b/001",
        destination: "/zh/products/be17-b-001",
        permanent: true,
      },
      {
        source: "/en/products/be17/b/001",
        destination: "/en/products/be17-b-001",
        permanent: true,
      },
      {
        source: "/ru/products/be17/b/001",
        destination: "/ru/products/be17-b-001",
        permanent: true,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
