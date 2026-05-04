# 牌局计分 (Poker Scorer)

线下德州扑克计分工具。UniApp + Vue 3 多端客户端 + Node.js Socket.IO 服务端。

## Commands

| Command | Directory | Description |
|---------|-----------|-------------|
| `npm start` | `server/` | Start backend (port 3000) |
| `npx uni` | `client/` | Dev server (H5, port auto) |
| `npx uni -p mp-weixin` | `client/` | Build WeChat mini program |
| `npm run build:h5` | `client/` | Production H5 build |

## Architecture

```
server/          # Node.js + Express + Socket.IO + SQLite
  src/
    index.js     # Entry, Express app, static serve
    socket.js    # Socket.IO event routing
    rooms.js     # All business logic (room/hand/transfer/settings)
    models.js    # Data model factories + defaults
    db.js        # better-sqlite3 persistence + history queries

client/          # UniApp + Vue 3 + Pinia + Socket.IO Client
  src/
    pages/       # 5 pages: index, room, hand, settlement, history
    components/  # 8 reusable components
    stores/      # 3 Pinia stores: socket, room, hand
    uni.scss     # Global design tokens (DESIGN.md → CSS custom properties)
    styles/theme.scss  # SCSS mixins per DESIGN.md components
```

## Key Files

- `DESIGN.md` — UI design system (Anthropic-style warm cream + coral). All CSS must reference `--color-*` / `--text-*` / `--space-*` tokens, never inline hex
- `server/src/rooms.js` — All business logic in one file (state in memory, no DB reads for live games)
- `client/src/stores/room.js` — Client-side single source of truth for room/player state
- `client/src/stores/hand.js` — Active hand state (actions, pot, settlement)

## Code Style

- CSS: use `var(--color-*)` tokens from `uni.scss`, never hardcode colors
- Components: `<style lang="scss" scoped>`, use DESIGN.md spacing tokens
- Vue: Composition API + `<script setup>` + Pinia
- State sync: optimistic local update → Socket emit → server broadcast confirms
- No comments explaining WHAT code does; only WHY for non-obvious choices

## Gotchas

- `vite.config.js` is MANDATORY for UniApp CLI outside HBuilderX. It must use `createRequire` to load `@dcloudio/vite-plugin-uni` (CJS/ESM interop issue). Without it, Vite won't parse `.vue` files.
- `<teleport>` is NOT supported in WeChat mini programs. Use `v-if` + `position: fixed` instead.
- `v-model` on `<select>` fails in mp-weixin build. Use `:value` + `@change` with manual assignment.
- CSS `*` universal selector breaks WXSS compiler. Use explicit element list: `page, view, text, button, ...`
- CSS `inset` shorthand not supported in WXSS. Use `top/right/bottom/left` separately.
- `html, body, #app` styles don't apply in mini programs. Use `page` selector, wrap H5-only styles in `/* #ifdef H5 */`.
- Server keeps room state in memory (`Map`). Rooms with all players disconnected are cleaned up after 5 min.
