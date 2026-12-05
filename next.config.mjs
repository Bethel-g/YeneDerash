/** @type {import('next').NextConfig} */
const nextConfig = {
  // Prevent report details from leaking in browser/proxy logs via headers; app also avoids secrets in URLs.
  poweredByHeader: false,
  // Allow a separate build directory so a production build can run while `next dev` is active.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
