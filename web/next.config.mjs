// Next.js configuration file.
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export makes the frontend deployable on Cloudflare Pages.
  output: 'export',
  // Disable Next image optimizer because static export cannot run server optimizer.
  images: { unoptimized: true },
  // Strict mode helps find React issues in development.
  reactStrictMode: true
};

// Export config for Next.js.
export default nextConfig;
