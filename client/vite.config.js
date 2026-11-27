
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/SkillSetu/',
  plugins: [react()],
  server: {
    port: 5175,
    strictPort: true,
  },
});
