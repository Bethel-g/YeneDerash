/** @type {import('next').NextConfig} */
const nextConfig = {
  // Prevent report details from leaking in browser/proxy logs via headers; app also avoids secrets in URLs.
  poweredByHeader: false,
};

export default nextConfig;
