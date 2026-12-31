import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { devApi } from './dev-api'

export default defineConfig(({ mode }) => {
  // VITE_로 시작하지 않는 값은 브라우저 코드에 들어가지 않고 서버 함수에서만 쓰인다
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = loadEnv(mode, process.cwd(), 'SUPABASE_')
  Object.assign(process.env, {
    SUPABASE_URL: SUPABASE_URL ?? '',
    SUPABASE_SECRET_KEY: SUPABASE_SECRET_KEY ?? '',
  })
  return { plugins: [react(), devApi()] }
})
