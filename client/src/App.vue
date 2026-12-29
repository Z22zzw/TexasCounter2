<script>
export default {}
</script>

<style lang="scss">
page {
  @include table-theme;
  background: var(--color-canvas);
  color: var(--color-ink);
  font: var(--text-body-md)/1.5 var(--font-body);
}
view, text, button, input, label, scroll-view, picker { box-sizing: border-box; }
page button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xxs);
  margin: 0;
  padding: 0 var(--space-sm);
  color: var(--color-body-strong);
  background: var(--color-surface-card);
  border-radius: var(--rounded-lg);
  min-height: 44px;
  line-height: 1.35;
  font: 600 var(--text-body-sm)/1.35 var(--font-body);
}
page button::after { border: 0; }
button.primary {
  background: var(--color-action);
  color: var(--color-on-primary);
  font-size: var(--text-body-md);
  min-height: 52px;
}
button.link {
  background: transparent;
  color: var(--color-action);
  padding: 0 var(--space-xs);
}
button.choice { background: var(--color-paper); border: 1px solid var(--color-hairline); }
button.chosen { background: var(--color-surface-dark); border-color: var(--color-surface-dark); color: var(--color-on-dark); }
page button[disabled] { background: var(--color-primary-disabled); color: var(--color-muted); }
page button.primary[disabled] { background: var(--color-coral-tint); color: var(--color-action); }
button.link[disabled] { background: transparent; color: var(--color-muted); }
.button-hover { opacity: .77; }
.frame {
  min-height: 100vh;
  width: 100%;
  max-width: 680px;
  margin: 0 auto;
  padding: var(--space-md) var(--space-md) calc(var(--space-xl) + env(safe-area-inset-bottom));
  padding-top: calc(var(--space-sm) + env(safe-area-inset-top));
  /* #ifdef MP-WEIXIN */
  padding-top: calc(48px + var(--status-bar-height, 28px));
  /* #endif */
}
.row, .spread, .bar, .buttons, .section, .switcher { display: flex; align-items: center; gap: var(--space-xs); }
.bar, .spread, .section { justify-content: space-between; }
.bar { margin-bottom: var(--space-sm); }
.bar .link:first-child { padding-left: 0; }
.grow { flex: 1; min-width: 0; word-break: break-all; }
.wrap { flex-wrap: wrap; }
.buttons button, .switcher button { flex: 1; min-width: 0; }
.switcher { border-radius: var(--rounded-lg); padding: var(--space-xxs); background: var(--color-surface-card); }
.switcher button { color: var(--color-muted); min-height: 42px; background: transparent; padding: 0 var(--space-xxs); }
.switcher .selected { color: var(--color-ink); background: var(--color-paper); border-radius: var(--rounded-md); box-shadow: 0 2px 5px var(--color-shadow); }
.panel { background: var(--color-paper); padding: var(--space-md); border: 1px solid var(--color-hairline); border-radius: var(--rounded-xl); }
.ticket { overflow: hidden; position: relative; padding: var(--space-lg); color: var(--color-on-dark); background: var(--color-surface-dark); border-radius: var(--rounded-xl); }
.ticket .muted { color: var(--color-dim); }
.ticket .link { color: var(--color-coral-light); }
.stub { padding-top: var(--space-md); margin-top: var(--space-md); border-top: 1px dashed var(--color-rule-dark); }
.section { margin: var(--space-lg) 0 var(--space-sm); font-size: var(--text-title-md); font-weight: 700; min-height: 30px; }
.number { font-family: var(--font-code); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.figure { display: block; font: 500 var(--text-display-md)/1.32 var(--font-code); overflow-wrap: anywhere; }
.heading { display: block; font-size: var(--text-title-lg); font-weight: 700; }
.muted { display: block; color: var(--color-muted); font-size: var(--text-body-sm); font-weight: 400; }
.positive { color: var(--color-teal-ink); }
.warning { display: block; margin-top: var(--space-sm); font-size: var(--text-body-sm); color: var(--color-alert); }
.field {
  display: block;
  border-radius: var(--rounded-lg);
  padding: 0 var(--space-md);
  line-height: 48px;
  height: 50px;
  width: 100%;
  border: 1px solid var(--color-paper-line);
  background: var(--color-paper);
  font-size: var(--text-body-md);
  color: var(--color-ink);
  min-width: 0;
}
.field:focus-within { border-color: var(--color-action); box-shadow: 0 0 0 2px var(--color-coral-tint); }
.label { display: block; margin: var(--space-md) 0 var(--space-xs); font-size: var(--text-body-sm); font-weight: 600; }
.space { margin-top: var(--space-md); }
.tag { background: var(--color-surface-card); font-size: var(--text-caption); border-radius: var(--rounded-sm); color: var(--color-body); padding: 2px var(--space-xs); }
.empty { padding: var(--space-xl) var(--space-md); text-align: center; }
/* #ifdef H5 */
button { cursor: pointer; transition: background-color .15s ease, color .15s ease; }
button:focus-visible, [role="button"]:focus-visible { outline: 3px solid var(--color-primary); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { button { transition: none; } }
/* #endif */
</style>
