import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const uniPlugin = require('@dcloudio/vite-plugin-uni').default

export default {
  plugins: [uniPlugin()]
}
