import svgLoader from 'vite-svg-loader'
import 'dotenv/config'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  ssr: true,
  serverDir: './src/server',
  srcDir: './src',
  dir: {
    public: 'src/public',
  },
  compatibilityDate: '2026-06-22',
  experimental: {
    // Firebase reinstalls server dependencies, replacing Nuxt's generated Vue entry points.
    externalVue: false,
  },
  typescript: {
    strict: true,
  },
  nitro: {
    preset: 'firebase',
    firebase: {
      gen: 2,
      nodeVersion: '22',
      serverFunctionName: process.env.FIREBASE_FUNCTION_NAME || 'server',
    },
  },
  runtimeConfig: {
    public: {
      gaId: process.env.NUXT_PUBLIC_GA_ID || process.env.GTM_ID || '',
    },
  },
  build: {
    transpile: [
      '@fortawesome/fontawesome-svg-core',
      '@fortawesome/free-solid-svg-icons',
      '@fortawesome/free-brands-svg-icons',
      '@fortawesome/vue-fontawesome',
    ],
  },
  components: [
    {
      path: '@/components/',
      pathPrefix: false,
    },
  ],
  css: ['ress', '@fortawesome/fontawesome-svg-core/styles.css'],
  vite: {
    plugins: [svgLoader()],
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: '@use "@/assets/styles/scss/functions.scss" as *;',
        },
      },
    },
  },
})
