import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Prefer this app as the Turbopack root when other lockfiles exist higher in the tree.
  turbopack: {
    root: path.resolve(process.cwd()),
  },
};

export default nextConfig;
