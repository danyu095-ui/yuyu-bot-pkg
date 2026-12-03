// 新头像族（YUYU WEBFISH FAMILY，素材包 80533d81…）的适配 CSS。
//
// 为什么放在这里：既有机制是 `styles.js` 的 `SHELL_CSS = FAMILY_CSS + \`…\``，家族样式由
// `family-styles.js` 导出常量注入。新样式走同一条链（`styles.js` 再加这一段），
// 不新建 <style> 注入器、不改 styles.js 既有规则。
//
// 边界（按素材 docs/01 的装配契约）：
//   · 选择器自带双命名空间 `.bt-mark.ywf-mark > svg.ds-char.ywf-char`，不会命中别的头像；
//   · 默认静止；只有 `data-live="live"` 才动（mark.js 已从空串改为 'live'）；
//   · 静动开关仍由 body 上的既有规则与 `prefers-reduced-motion` 决定，本段不覆盖它们；
//   · 内层美术类名为 `.yf-*`（新素材），旧 `.c-*` 美术不会被本段影响。
//
// 原文来自素材包的 css/yuyu-webfish.css，逐字保留（未改写、未裁剪）。
export const WEBFISH_CSS = `/* YUYU WEBFISH FAMILY · design-only adapter CSS. Namespace: .bt-mark.ywf-mark > svg.ds-char.ywf-char
   Default STATIC. Live only data-live="live"; quiet/off/missing/unknown never animate.
   State rendering follows inner data-state. Integration MUST synchronize outer data-state and inner data-state.
   No production mapping, gaze or poke handlers included. */
.bt-mark.ywf-mark{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;line-height:0;flex:none;width:var(--ywf-size,40px);height:var(--ywf-size,40px)}
.bt-mark.ywf-mark>svg.ds-char.ywf-char{display:block;width:100%;height:100%;overflow:visible}
.bt-mark.ywf-mark>svg.ds-char.ywf-char *{transform-box:view-box;animation:none}
.bt-mark.ywf-mark>svg.ds-char.ywf-char .yf-fig{transform-origin:55px 60px}
.bt-mark.ywf-mark>svg.ds-char.ywf-char .yf-tail{transform-origin:27px 57px}
.bt-mark.ywf-mark>svg.ds-char.ywf-char .yf-fin{transform-origin:45px 64px}
/* Explicit custom colors: wrapper class opt-in avoids overriding standalone asset defaults. */
.bt-mark.ywf-mark.ywf-custom-color>svg.ds-char.ywf-char .yf-body{fill:var(--ywf-body)}
.bt-mark.ywf-mark.ywf-custom-color>svg.ds-char.ywf-char .yf-deep,.bt-mark.ywf-mark.ywf-custom-color>svg.ds-char.ywf-char .ywf-role{fill:var(--ywf-deep)}
.bt-mark.ywf-mark.ywf-custom-color>svg.ds-char.ywf-char .yf-belly{fill:var(--ywf-belly)}
.bt-mark.ywf-mark>svg.ds-char.ywf-char .yf-orbit,.bt-mark.ywf-mark>svg.ds-char.ywf-char .yf-speed,.bt-mark.ywf-mark>svg.ds-char.ywf-char .yf-bubbles,.bt-mark.ywf-mark>svg.ds-char.ywf-char .yf-badge,.bt-mark.ywf-mark>svg.ds-char.ywf-char .yf-happy,.bt-mark.ywf-mark>svg.ds-char.ywf-char .yf-mouth{opacity:0}
.bt-mark.ywf-mark>svg.ds-char.ywf-char .yf-m-smile{opacity:1}
.bt-mark.ywf-mark>svg.ds-char.ywf-char .yf-eyes{opacity:1}
.bt-mark.ywf-mark>svg.ds-char.ywf-char.ds-sm .yf-badge{transform-origin:84px 18px;transform:scale(1.08)}
.bt-mark.ywf-mark>svg.ds-char.ywf-char.ds-sm .ywf-role{stroke-width:2.8}
/* Static state semantics remain visible in quiet/off/reduced modes. */
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=thinking] .yf-b-think,.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=searching] .yf-b-search,.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=alert] .yf-b-alert,.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=done] .yf-b-done{opacity:1}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=thinking] .yf-eyes{transform:translate(1px,-2px)}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=thinking] .yf-m-smile,.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=working] .yf-m-smile,.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=waiting] .yf-m-smile,.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=alert] .yf-m-smile{opacity:0}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=thinking] .yf-m-flat,.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=working] .yf-m-flat,.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=waiting] .yf-m-flat{opacity:1}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=searching] .yf-eyes{transform:translate(2px,0)}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=working] .yf-speed{opacity:1}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=working] .yf-eye{transform:scaleY(.55)}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=sending] .yf-bubbles{opacity:1}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=sending] .yf-fig{transform:translateX(2px) rotate(-3deg)}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=orbit] .yf-orbit{opacity:1}
.bt-mark.ywf-mark>svg.ds-char.ywf-char .yf-satx{transform:translateX(62px)}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=waiting] .yf-eye{transform:scaleY(.4)}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=alert] .yf-eyes{transform:scale(1.08);transform-origin:67px 48px}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=alert] .yf-m-o{opacity:1}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=done] .yf-eyes{opacity:0}
.bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=done] .yf-happy{opacity:1}
@keyframes ywf-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.05,1.07)}}
@keyframes ywf-blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
@keyframes ywf-sway{0%,100%{transform:rotate(-16deg)}50%{transform:rotate(16deg)}}
@keyframes ywf-breathe-big{0%,100%{transform:scale(1)}50%{transform:scale(1.07,1.10)}}
@keyframes ywf-figroll{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
@keyframes ywf-swayfast{0%,100%{transform:rotate(-26deg)}50%{transform:rotate(26deg)}}
@keyframes ywf-dot{0%,100%{opacity:.35}50%{opacity:1}}
@keyframes ywf-scan{0%,100%{transform:translateX(-1.6px)}50%{transform:translateX(1.6px)}}
@keyframes ywf-rise{0%{transform:translateY(8px);opacity:0}30%{opacity:1}100%{transform:translateY(-8px);opacity:0}}
@keyframes ywf-ox{from{transform:translateX(62px)}to{transform:translateX(-62px)}}
@keyframes ywf-oy{from{transform:translateY(-16px)}to{transform:translateY(16px)}}
@keyframes ywf-hop{0%,100%{transform:translateY(0)}30%{transform:translateY(-14px)}55%{transform:translateY(0)}}
@keyframes ywf-ping{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}

/* Explicit live gate. */
/* P2-1：idle 的三条基础动效只在 body[data-bt-motion=lively] 下生效（沿用旧家族的口径）；
   其余状态的状态化动效不受此门限制。 */
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char:not([data-state="idle"]) .yf-fig{animation:ywf-breathe 3.0s ease-in-out infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char:not([data-state="idle"]) .yf-eye{animation:ywf-blink 5s infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char:not([data-state="idle"]) .yf-tail{animation:ywf-sway 2.0s ease-in-out infinite}
body[data-bt-motion=lively] .bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state="idle"] .yf-fig{animation:ywf-breathe 3.0s ease-in-out infinite}
body[data-bt-motion=lively] .bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state="idle"] .yf-eye{animation:ywf-blink 5s infinite}
body[data-bt-motion=lively] .bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state="idle"] .yf-tail{animation:ywf-sway 2.0s ease-in-out infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=thinking] .yf-d1{animation:ywf-dot 1.2s infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=thinking] .yf-d2{animation:ywf-dot 1.2s .2s infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=thinking] .yf-d3{animation:ywf-dot 1.2s .4s infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=searching] .yf-eyes{animation:ywf-scan 1.6s ease-in-out infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=searching] .yf-glass{animation:ywf-scan 1.6s ease-in-out infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=working] .yf-tail{animation:ywf-swayfast .6s ease-in-out infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=working] .yf-fin{animation:ywf-swayfast .6s ease-in-out infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=working] .yf-speed{animation:ywf-scan .5s ease-in-out infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=sending] .yf-bubbles circle{animation:ywf-rise 1.8s ease-out infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=orbit] .yf-satx{animation:ywf-ox 1.6s ease-in-out infinite alternate}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=orbit] .yf-saty{animation:ywf-oy 1.6s ease-in-out -.8s infinite alternate}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=alert] .yf-b-alert{animation:ywf-ping 1s ease-in-out infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=done] .yf-fig{animation:ywf-hop 2.4s ease-in-out infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=sending] .yf-fig{animation:none}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=sending] .yf-bb2{animation-delay:.6s}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=sending] .yf-bb3{animation-delay:1.2s}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=working] .yf-eye{animation:none}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=waiting] .yf-eye{animation:none}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=alert] .yf-eye{animation:none}
/* 2026-11-26：等待态不再静止。班长要的是「一直在动、幅度往 ±26° 那一档靠」，
   所以这里不受 body[data-bt-motion=lively] 门限（那条门只管 idle），只保留全局静音开关。 */
/* 特异性必须 ≥ 上面那条 :not([data-state="idle"])（b=7），否则在运行时输给它、跑回轻摆。
   加 [data-live="live"] 把它拉到 b=7，与旧规则同级后靠"在本文件更靠后"取胜：
   FAMILY_CSS 先注入、WEBFISH_CSS 后注入（styles.js:19 SHELL_CSS = FAMILY_CSS + WEBFISH_CSS）。
   :not([data-live]) 那条 animation:none!important 不动 —— 没有 live 的标记头本来就该静止。 */
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=waiting] .yf-fig{animation:ywf-breathe-big 3.4s ease-in-out infinite,ywf-figroll 2.6s ease-in-out infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=waiting] .yf-tail{animation:ywf-swayfast 2.2s ease-in-out infinite}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=alert] .yf-fig{animation:none}
.bt-mark.ywf-mark[data-live="live"]>svg.ds-char.ywf-char[data-state=alert] .yf-tail{animation:none}
/* Priority: system reduced > explicit scope off/reduce/quiet > live. Quiet/off preserve static state cues. */
.ywf-off .bt-mark.ywf-mark>svg.ds-char.ywf-char *, .ywf-quiet .bt-mark.ywf-mark>svg.ds-char.ywf-char *, [data-motion="off"] .bt-mark.ywf-mark>svg.ds-char.ywf-char *, [data-motion="reduce"] .bt-mark.ywf-mark>svg.ds-char.ywf-char *, .bt-mark.ywf-mark[data-motion="off"]>svg.ds-char.ywf-char *, .bt-mark.ywf-mark[data-motion="reduce"]>svg.ds-char.ywf-char *{animation:none!important;transition:none!important}
@media(prefers-reduced-motion:reduce){.bt-mark.ywf-mark>svg.ds-char.ywf-char *{animation:none!important;transition:none!important}}
/* 2026-11-26 补：waiting 新增的呼吸/摆尾不带 !important，上面三条设置原来只压 translate，
   管不住 animation —— 会出现「我已关掉动效，鱼还在以 ±26° 摆」。这里把三条设置 × fig/tail 显式压住。
   data-live 门限本次不动（语义未测），另案。 */
body[data-bt-motion=quiet] .bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=waiting] .yf-fig,
body[data-bt-motion=quiet] .bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=waiting] .yf-tail,
body[data-bt-effects=reduced] .bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=waiting] .yf-fig,
body[data-bt-effects=reduced] .bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=waiting] .yf-tail,
body[data-bt-effects=off] .bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=waiting] .yf-fig,
body[data-bt-effects=off] .bt-mark.ywf-mark>svg.ds-char.ywf-char[data-state=waiting] .yf-tail{animation:none!important}

.bt-mark.ywf-mark.ywf-custom-color>svg.ds-char.ywf-char .ywf-role{stroke:var(--ywf-deep)}

/* P2-2：详情页的跟眼（data-gaze）与点击（bt-mark-poke）接回新图层。
   与旧家族同口径：跟眼用 translate 让位给 animation 的 transform；点击复用一次性的 ywf-hop。
   停动边界一并保留：body[data-bt-motion=quiet] / data-bt-effects=reduced|off / 系统 reduce。 */
.bt-mark.ywf-mark[data-gaze]>svg.ds-char.ywf-char .yf-fig{translate:calc(var(--bt-gx,0) * 5%) calc(var(--bt-gy,0) * 4%);transition:translate .18s ease-out}
/* .yf-eyes 在 searching 态自带 ywf-scan（变换作用在 transform 上），跟眼改用 translate 位移，避免与动画抢同一个属性 */
.bt-mark.ywf-mark[data-gaze]>svg.ds-char.ywf-char .yf-eyes{translate:calc(var(--bt-gx,0) * 12%) calc(var(--bt-gy,0) * 11%);transition:translate .18s ease-out}
body[data-bt-motion=quiet] .bt-mark.ywf-mark[data-gaze]>svg.ds-char.ywf-char .yf-fig,
body[data-bt-effects=reduced] .bt-mark.ywf-mark[data-gaze]>svg.ds-char.ywf-char .yf-fig,
body[data-bt-effects=off] .bt-mark.ywf-mark[data-gaze]>svg.ds-char.ywf-char .yf-fig{translate:none}
body[data-bt-motion=quiet] .bt-mark.ywf-mark[data-gaze]>svg.ds-char.ywf-char .yf-eyes,
body[data-bt-effects=reduced] .bt-mark.ywf-mark[data-gaze]>svg.ds-char.ywf-char .yf-eyes,
body[data-bt-effects=off] .bt-mark.ywf-mark[data-gaze]>svg.ds-char.ywf-char .yf-eyes{translate:none}
/* 复用既有动画名 bt-poke：mark.js 的 onAnimationEnd 只认 /^bt-poke/，改名会让"点击结束不复位"。 */
.bt-mark.ywf-mark.bt-mark-poke>svg.ds-char.ywf-char .yf-fig{animation:bt-poke .8s cubic-bezier(.3,.7,.4,1) 1 both!important}
body[data-bt-motion=quiet] .bt-mark.ywf-mark.bt-mark-poke>svg.ds-char.ywf-char .yf-fig{animation:none!important}
@media (prefers-reduced-motion: reduce){
  .bt-mark.ywf-mark[data-gaze]>svg.ds-char.ywf-char .yf-fig,
  .bt-mark.ywf-mark[data-gaze]>svg.ds-char.ywf-char .yf-eyes{translate:none;transition:none}
  .bt-mark.ywf-mark.bt-mark-poke>svg.ds-char.ywf-char .yf-fig{animation:none!important}
}
`
