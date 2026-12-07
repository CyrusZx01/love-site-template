# A website for two people · 两个人的网站

**English** · [中文](#中文)

A small, cinematic couple website — built as a single page that unfolds as you scroll. No framework, no build step: plain HTML, CSS and vanilla JS, with GSAP and Lenis vendored locally so it runs offline.

It is a template. The photographs are generated gradients, the names are placeholders, and every piece of copy is meant to be replaced with your own.

## What's inside

| Section | What happens |
| --- | --- |
| **Hero** | Two names in a variable-weight face; a photograph that opens into the full screen with a liquid WebGL surface under the pointer |
| **Statement** | A paragraph that lights up word by word as you read |
| **Reel** | A pinned horizontal strip of photographs that tilts with your scroll speed |
| **Ten seconds** | A video scrubbed by scroll position, with captions that change beat by beat |
| **Seasons** | Three stacked full-screen cards (Summer / Autumn / Winter) |
| **Before** | Childhood photographs that "develop" as they come into view |
| **Late nights** | A completely dark stage where the pointer is a flashlight |
| **Everything else** | A draggable, endless wall of photographs; click one to open it |
| **One more thing** | A holographic scratch card; scratch 42% and it reveals itself |
| **Close** | Press and hold the `&` — the ring fills, then photos and sparks burst out. Below it, a day counter |
| **Between us** | A private diary: pick a name, a mood, write a few lines. Entries are AES-GCM encrypted in this browser and can be exchanged as one-time codes |

Throughout: a password gate, magnetic buttons, scrambled chapter labels in the nav, click sparks, and a grain overlay.

## Run it

```bash
cd love-site-template
python3 -m http.server 5391
# open http://localhost:5391
```

The password gate opens with `demo` — change it before you share the site anywhere.

## Make it yours

Everything you need to touch is in four files: `index.html` (copy and structure), `styles.css` (all colour and type), `main.js` (config + motion), `diary.js` (the diary).

### 1. Photographs

Replace the files in `assets/img/` — keep the filenames, or change the `src` attributes in `index.html`. Export at roughly 1600px on the long edge; JPG at 80 is plenty.

| File | Used in | Suggested shape |
| --- | --- | --- |
| `us.jpg` | Hero, lightbox | landscape or square |
| `mirror.jpg`, `elevator.jpg`, `pout.jpg`, `mcd.jpg`, `closet.jpg`, `bench.jpg`, `dog.jpg`, `little.jpg`, `sparkler.jpg` | Reel, wall, bursts | 3:4 portrait |
| `swap.jpg`, `asleep.jpg` | Reel, wall, flashlight | 9:16 |
| `kitchen.jpg` | Reel, wall | 4:3 |
| `puppy.jpg` | Wall | 2:3 |
| `summer.jpg`, `autumn.jpg`, `winter.jpg` | Season cards | 4:3 |
| `kiss.jpg` | Scratch card (use it only here) | 4:5 |

The wall order and captions live in the `WALL` list at the top of `main.js` — one line per photo. The loader, the hero trail and the closing burst all read from that same list.

#### Any number of photos

Eighteen is just how many placeholders there are; the site does not care how many photographs you have.

- **The wall** (`WALL` in `main.js`): add a line per photo — `['filename-without-extension', width / height, 'Alt text']`. The grid re-flows to fit: 12 photos sit in a 4×3 arrangement, 20 in 6×4, five in 3×2. Delete a line to drop a photo. The grid is derived from the list length, so nothing else needs touching.
- **The reel** (the horizontal strip) is plain HTML in `index.html`: copy one `<figure class="reel__item">` block and point it at your image. Two inline values place it — `--ar` (the image's aspect ratio, e.g. `3/4`) and `--h` (its height as a percentage of the band, 48–74). Alternating `reel__item--low` / `reel__item--high` gives the staggered look.
- **The season cards** are `<article class="season">` blocks — copy one if you want a fourth season.
- **The loader** preloads the first ten wall photos; the hero trail cycles through the first ten too.
- **Photos outside the wall** that should still appear in the closing burst go in `BURST_EXTRA` next to `WALL`.

The video: `assets/video/laugh-scrub.mp4` is the scroll-scrubbed version — every frame a keyframe, no audio. `laugh.mp4` is the same clip with sound for the "watch it with sound" dialog. `poster.jpg` is the still shown first. Replace all three, or delete the section if you don't have a clip.

### 2. Names, dates, copy

- Names appear in the hero, the closing section, the footer and the diary (`WHO_LABEL` in `diary.js`).
- `TOGETHER_SINCE` at the top of `main.js` — set it to your date, or `null` to hide the day counter.
- The three season cards are plain headings — rename them to whatever your year actually had.

### 3. The password gate

The gate stores SHA-256 hashes only. The salt is `love-template:`; generate a hash for your own word:

```bash
node -e "const c=require('crypto');console.log(c.createHash('sha256').update('love-template:'+process.argv[1].toLowerCase().replace(/[\s.\-\/]/g,'')).digest('hex'))" 'your word'
```

Paste it into `GATE.hashes` in `main.js`. Any hash in the list opens the gate; an empty list removes it entirely. Change the hint text to match.

### 4. The diary

Open `diary.js` and change one line:

```js
const SEED = 'LOVE-TEMPLATE-CHANGE-ME';
```

Both of you need the same seed. A date works well. Then change the salt next to it if you like — but do it before you write anything, or old entries stop decrypting. Names are in `WHO_LABEL`; moods are `MOOD_EMOJI`.

**How private is it?** Honest answer: entries never leave the browser, and they are properly encrypted at rest — but the key is derived from a word written in the source code. That keeps them away from anyone who picks up your phone, and away from search engines and hosting logs. It does not protect them from someone who has the repository. Use it for keepsakes, not secrets.

Each person's entries stay in their own browser. Sharing an entry copies a small code; the other pastes it into "Got a code from the other one?" and it decrypts with the same seed.

## Deploy

Any static host works. Vercel is one command:

```bash
npx vercel deploy --prod
```

`vercel.json` already sets long cache headers for `assets/` and keeps the site out of search engines. For Netlify, drop the folder in; for GitHub Pages, push and enable Pages — no build step.

## Structure

```
index.html        all copy and structure
styles.css        design tokens, layout, every section
main.js           config (date, gate) + all motion
diary.js          encrypted local diary
assets/img/       photographs (placeholders here)
assets/video/     scrub video, sound video, poster
assets/vendor/    gsap, ScrollTrigger, lenis
```

Accessibility: the page works without JavaScript, keyboards can drive everything interactive, and `prefers-reduced-motion` switches the animation layer off.

## Credits

- [GSAP](https://gsap.com/) 3.12.5 and ScrollTrigger — vendored
- [Lenis](https://github.com/darkroomengineering/lenis) — smooth scroll, vendored
- [Geist](https://vercel.com/font) — typeface, loaded from Google Fonts with a system fallback

## License

MIT — see [LICENSE](LICENSE). Take it, change it, give it to someone.

---

<a id="中文"></a>

# 给两个人的网站

[English](#a-website-for-two-people--两个人的网站) · **中文**

一个电影感的双人小网站——单页,随滚动逐屏展开。没有框架,没有构建步骤:纯 HTML、CSS 和原生 JS,GSAP 与 Lenis 已放在本地,断网也能跑。

这是一个模板。照片是程序生成的渐变占位图,名字是占位符,所有文案都留给你换成自己的。

## 里面有什么

| 屏 | 发生了什么 |
| --- | --- |
| **Hero 主视觉** | 两个可变字重的名字;一张展开成全屏的照片,指针划过处是液态 WebGL 表面 |
| **Statement 独白** | 一段话随阅读逐词点亮 |
| **Reel 相册** | 钉住的横向照片条,倾斜角度跟随滚动速度 |
| **Ten seconds 十秒** | 由滚动位置拖动播放的视频,字幕逐拍切换 |
| **Seasons 季节** | 三张叠放的全屏卡片(夏 / 秋 / 冬) |
| **Before 从前** | 童年照片进入视野时像底片一样「显影」 |
| **Late nights 深夜** | 整屏漆黑,指针就是手电筒 |
| **Everything else 其余** | 可拖拽的无尽照片墙,点一张放大看 |
| **One more thing 还有一件事** | 全息刮刮卡,刮开 42% 自动揭晓 |
| **Close 结尾** | 长按 `&`,光环充满后照片和火花炸开;下方是相爱天数 |
| **Between us 我们之间** | 私密日记:选名字、选心情、写几句。条目在本浏览器里以 AES-GCM 加密,可通过一次性代码互相交换 |

贯穿全站:密码页、磁吸按钮、导航里乱码滚动的章节名、点击火花、颗粒质感。

## 跑起来

```bash
cd love-site-template
python3 -m http.server 5391
# 浏览器打开 http://localhost:5391
```

密码页用 `demo` 就能进——在任何地方分享之前,先把它换掉。

## 改成你的

需要动的只有四个文件:`index.html`(文案和结构)、`styles.css`(所有颜色和字体)、`main.js`(配置 + 动效)、`diary.js`(日记)。

### 1. 照片

替换 `assets/img/` 里的文件——保持文件名不变,或者去改 `index.html` 里的 `src`。导出时长边 1600px 左右,JPG 质量 80 就足够。

| 文件 | 用在哪 | 建议形状 |
| --- | --- | --- |
| `us.jpg` | 主视觉、放大查看 | 横图或方图 |
| `mirror.jpg`、`elevator.jpg`、`pout.jpg`、`mcd.jpg`、`closet.jpg`、`bench.jpg`、`dog.jpg`、`little.jpg`、`sparkler.jpg` | 相册、照片墙、炸开效果 | 3:4 竖图 |
| `swap.jpg`、`asleep.jpg` | 相册、照片墙、手电筒屏 | 9:16 |
| `kitchen.jpg` | 相册、照片墙 | 4:3 |
| `puppy.jpg` | 照片墙 | 2:3 |
| `summer.jpg`、`autumn.jpg`、`winter.jpg` | 季节卡片 | 4:3 |
| `kiss.jpg` | 刮刮卡(只在这里用) | 4:5 |

照片墙的顺序和描述在 `main.js` 顶部的 `WALL` 列表里——一张照片一行。加载动画、主视觉的鼠标照片拖尾、结尾的炸开效果,都读同一份列表。

#### 照片数量随意

18 张只是占位图的数量,照片多少都可以。

- **照片墙**(`main.js` 里的 `WALL`):每张照片加一行——`['文件名(不带扩展名)', 宽 / 高, 'alt 文字']`。网格会按数量自动重排:12 张是 4×3,20 张是 6×4,5 张是 3×2。删一行就少一张。列数和行数都是从列表长度算出来的,其他地方不用动。
- **相册**(横向条)是 `index.html` 里的普通 HTML:复制一个 `<figure class="reel__item">` 块,换图片路径。位置由两个内联值决定——`--ar`(图片比例,如 `3/4`)和 `--h`(高度占整条的百分比,48–74)。交替使用 `reel__item--low` / `reel__item--high` 就有错落感。
- **季节卡片**是 `<article class="season">` 块——想要第四个季节,复制一个就行。
- **加载动画**预载照片墙的前 10 张;主视觉拖尾也轮播前 10 张。
- **不在照片墙上、但仍要出现在结尾炸开效果里**的照片,放进 `WALL` 旁边的 `BURST_EXTRA`。

关于视频:`assets/video/laugh-scrub.mp4` 是供滚动拖动的版本——每帧都是关键帧、无音轨;`laugh.mp4` 是同一段带声音的版本,给「带声音看」弹窗用;`poster.jpg` 是首帧图。三个都替换掉;没有视频的话,把对应那一屏删掉即可。

### 2. 名字、日期、文案

- 名字出现在主视觉、结尾、页脚和日记里(`diary.js` 的 `WHO_LABEL`)。
- `main.js` 顶部的 `TOGETHER_SINCE`——换成你们的日期;设成 `null` 就不显示天数。
- 三张季节卡片就是普通标题,改成你们这一年真实发生过的事就好。

### 3. 密码页

密码页只存 SHA-256 哈希,盐是 `love-template:`。为自己的密码生成哈希:

```bash
node -e "const c=require('crypto');console.log(c.createHash('sha256').update('love-template:'+process.argv[1].toLowerCase().replace(/[\s.\-\/]/g,'')).digest('hex'))" '你的密码'
```

粘进 `main.js` 的 `GATE.hashes`。列表里任一哈希都能开门;清空列表就完全去掉密码页。记得把提示文案也改掉。

### 4. 日记

打开 `diary.js`,改一行:

```js
const SEED = 'LOVE-TEMPLATE-CHANGE-ME';
```

两个人都要用同一个种子词,用日期就很合适。旁边的盐也可以改,但一定要在开始写之前改,否则之前的条目就解不开了。名字在 `WHO_LABEL`,心情在 `MOOD_EMOJI`。

**它有多私密?** 老实说:条目从不离开浏览器,落盘时也确实是正经加密——但密钥来自写在源码里的一个词。这能挡住随手拿到你手机的人,也挡得住搜索引擎和托管平台的日志;挡不住拿到这个仓库的人。适合存纪念,不适合存秘密。

每个人写的东西只存在各自的浏览器里。点某条上的「Share」会复制一小段代码,对方粘进「Got a code from the other one?」,用同一个种子词就能解开。

## 部署

任何静态托管都行。Vercel 一条命令:

```bash
npx vercel deploy --prod
```

`vercel.json` 已经给 `assets/` 设了长缓存,并让搜索引擎不收录本站。Netlify 直接把文件夹拖进去;GitHub Pages 推上去、在设置里开启即可——没有构建步骤。

## 目录结构

```
index.html        全部文案和结构
styles.css        设计变量、布局、每一屏
main.js           配置(日期、密码页)+ 全部动效
diary.js          本地加密日记
assets/img/       照片(这里是占位图)
assets/video/     拖动视频、带声视频、首帧图
assets/vendor/    gsap、ScrollTrigger、lenis
```

可访问性:关掉 JavaScript 页面照样完整可读,所有交互都能用键盘操作,`prefers-reduced-motion` 会关掉动效层。

## 致谢

- [GSAP](https://gsap.com/) 3.12.5 与 ScrollTrigger——已本地打包
- [Lenis](https://github.com/darkroomengineering/lenis)——平滑滚动,已本地打包
- [Geist](https://vercel.com/font)——字体,从 Google Fonts 加载,并带系统字体兜底

## 许可证

MIT——见 [LICENSE](LICENSE)。拿去改,送给某个人。
