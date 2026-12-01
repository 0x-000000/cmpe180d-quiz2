import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

export default defineConfig({
  base: '/cmpe180d-quiz2/',
  plugins: [react()],
});
