const headers = [{ key: "X-Frame-Options", value: "DENY" }, { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }];
export default { experimental: { serverActions: { bodySizeLimit: "6mb" } }, headers: async () => [{ source: "/:path*", headers }] };
