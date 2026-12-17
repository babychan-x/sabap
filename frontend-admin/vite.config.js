import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  // 12/17: 本番（VPS）では、管理者用の画面を http://○○/admin/ に置く（学生用は http://○○/）。
  //   npm run build で作るときだけ、ファイルの読み込み先の先頭を /admin/ にする。
  //   npm run dev（5174番）は、今までどおり http://localhost:5174/ で開く。
  //   画面の中のアドレスの先頭（/admin）は、App.jsx の BrowserRouter の basename で付ける。
  //   （npm run preview で作ったものを試すときも /admin/）
  base: command === 'build' || isPreview ? '/admin/' : '/',
  server: {
    port: 5174,
    strictPort: true,
    proxy: { '/api': 'http://localhost:8080' },
  },
}))
