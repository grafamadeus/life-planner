import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Открытые недавно вкладки показываются сразу из памяти браузера.
    // После любого изменения данных actions вызывают revalidatePath, и кэш сбрасывается.
    staleTimes: { dynamic: 30 },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
