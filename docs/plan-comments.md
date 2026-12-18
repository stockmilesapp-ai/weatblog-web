# WeAtBlog: Readers login + Comments — పూర్తి plan

> Status: **Review కోసం.** మీరు "Start" అనే వరకు code మొదలుపెట్టను.
> తేదీ: 2026-12-18

---

## 0. మనం నిర్ణయించుకున్నవి (సారాంశం)

| విషయం | నిర్ణయం |
|---|---|
| ఎవరు comment చేయొచ్చు | Google login అయినవాళ్ళు మాత్రమే. Anonymous లేదు |
| Login | ఒకే Google login, రెండు దారులు: post comment box (reader), `/studio` (writer) |
| Storage | ప్రతి post కి **ఒకే** comments document, గరిష్టం **50** comments |
| చదవడం | అందరూ (login అక్కర్లేదు), "💬 Comments" నొక్కినప్పుడే load |
| Delete | Commenter తనది; post writer తన post మీదివి; admin ఏదైనా |
| Editor | Bold, Italic, bullet / numbered list, paragraphs, 🔗 links (≤3), 🎨 6 theme రంగులు, 😊 emojis |
| ఉండవు | Images, బయటి రంగులు, scripts, replies (ఇప్పటికి) |
| Revenue | Blog మీద ads (AdSense) మాత్రమే. Google IDs / emails వేరే పనికి వాడం |
| Close | Studio లో ప్రతి post కి "Comments open / closed" switch |

---

## 1. Roles మరియు login

### 1.1 మూడు roles

`users/{uid}` document లో `role`:

| role | status | ఎవరు | ఏం చేయగలరు |
|---|---|---|---|
| `reader` | `active` / `blocked` | Comment కోసం login అయినవాళ్ళు | Comment రాయడం, తనది delete |
| `writer` | `pending` / `active` / `blocked` | Studio లో join అయినవాళ్ళు | (active) Studio, posts, తన posts మీది comments తీసేయడం, comment రాయడం |
| `platform_admin` | `active` | మీరు | అన్నీ |

ఇప్పటికే ఉన్న users (మీరు, Hemitha) మారరు.

### 1.2 Login ఎలా జరుగుతుంది

**ఇప్పుడు:** ఎవరు login అయినా `ensureUser()` వెంటనే `writer + pending` గా document create చేస్తుంది.

**కొత్తగా:** login ఏ దారి నుంచి మొదలైందో ("intent") గుర్తుపెట్టుకుంటాం:

| ఎక్కడ నుంచి | మొదటిసారి login అయితే | ఇప్పటికే document ఉంటే |
|---|---|---|
| Post లో "Write a comment" | `reader + active` | మార్పు లేదు (last login మాత్రమే) |
| `/studio` | `writer + pending` (ఇప్పటిలాగే) | Reader అయితే Studio లో "Request to become a writer" card |

- `signIn(intent)`: intent ని `sessionStorage` లో పెడతాం, ఎందుకంటే popup block అయ్యి redirect login అయినా, తిరిగి వచ్చాక గుర్తుండాలి.
- Page refresh లో (login restore) document **create చేయం**. చదవడం మాత్రమే.
- Intent తెలియని పాత session కి document లేకపోతే → `reader` గా create (సురక్షితమైన default).

### 1.3 Google One Tap ("Continue as …")

- "Write a comment" నొక్కినప్పుడు **మాత్రమే** Google Identity Services script load చేస్తాం (`accounts.google.com/gsi/client`). Page తెరవగానే popup రాదు.
- Chrome లో FedCM ద్వారా: "Continue as Veera" + photo, ఒక్క tap.
- వచ్చిన Google ID token తో `signInWithCredential(GoogleAuthProvider.credential(idToken))`: ఇప్పుడున్న Firebase login లాగే పనిచేస్తుంది.
- One Tap పనిచేయకపోతే (Safari, in-app browsers, user మూసేస్తే) → ఇప్పుడున్న Google popup / redirect.
- అవసరం: Firebase Google provider కి ఉన్న **Web client ID** (free, ఇప్పటికే ఉంది; `.env` లో `VITE_GOOGLE_CLIENT_ID` గా పెడతాం).

### 1.4 Header

- Login కాకపోతే: ఇప్పటిలాగే (login button లేదు).
- Login అయితే: కుడి వైపు చిన్న photo (32px). నొక్కితే menu:
  - పేరు
  - **Studio** (writers / admin కి మాత్రమే)
  - **Sign out**
- Studio లో ఇప్పటికే ఉన్న `UserMenu` ని వాడతాం.

### 1.5 Studio లో readers

- `/studio` కి reader వస్తే: Studio pages కాకుండా ఒక card:
  "You're signed in as a reader. Want to write on WeAtBlog? **Request to become a writer**"
- నొక్కితే `role: reader → writer`, `status → pending`. మీ Users page లో request గా వస్తుంది.
- Pending writer కి ఇప్పుడు కనిపించే "waiting for approval" screen నే చూపిస్తాం.

---

## 2. Comments data model

### 2.1 Document

```
posts/{postId}/comments/main
{
  items: {
    "<commentId>": {
      uid:     string,          // commenter
      name:    string,          // Google పేరు (login token నుంచి)
      photo:   string | null,   // Google photo URL
      handle:  string | null,   // writer అయితే (/@handle link, "Writer" badge)
      html:    string,          // శుభ్రమైన చిన్న HTML, ≤ 3000 chars
      at:      timestamp        // server time
    },
    ...                         // గరిష్టం 50
  },
  lastId:    string,            // ఈ write లో జోడించిన / తీసేసిన comment id (rules కోసం)
  updatedAt: timestamp
}
```

- **Map** (list కాదు): ఒక్కో comment కి ID ఉంటే "తీసేసింది తనదే" అని rules check చేయగలవు.
- `commentId`: browser లో 12 అక్షరాల random id (`[A-Za-z0-9]{12}`).
- మొదటి comment document ని create చేస్తుంది. తర్వాతివి update.
- Email ఎక్కడా లేదు.

### 2.2 Post card మీద కొత్త field

```
posts/{postId}.commentsClosed: boolean   // లేకపోతే false (open)
```

- Writer Studio లో మార్చుకుంటాడు. Close అయితే కొత్త comments రావు; ఉన్నవి కనిపిస్తాయి.

### 2.3 Size, reads

- 50 comments × ~1.5 KB ≈ 75 KB. Firestore limit 1 MB, చాలా దూరం.
- చదవడం: "💬 Comments" నొక్కినప్పుడు **1 read**. Post తెరిస్తే అదనపు read లేదు.
- Home page, post cards బరువు మారదు.

---

## 3. Firestore rules

### 3.1 `users/{uid}` మార్పులు

1. **Create:** రెండు రూపాలు మాత్రమే:
   - `role: 'writer', status: 'pending'` (ఇప్పటిలాగే)
   - `role: 'reader', status: 'active'` (కొత్త)
2. **Reader → writer request:** తానే, `role: reader → writer` మరియు `status: active → pending`. ఇంకేమీ మారకూడదు.
3. **Public read:** ఇప్పుడు `status == 'active'` అయిన ఎవరినైనా అందరూ చదవొచ్చు.
   → మార్పు: **role writer / platform_admin + active** మాత్రమే public. Readers documents వాళ్ళకు, admin కి మాత్రమే.
4. **Admin:** readers ని కూడా block / unblock చేయొచ్చు (ఇప్పుడున్న rule లో ఇప్పటికే ఉంది).

### 3.2 ముఖ్యమైన security fix (comments కి ముందే తప్పనిసరి)

- ఇప్పుడు `isActiveWriter()` = `status == 'active'` మాత్రమే check చేస్తుంది.
- Readers కూడా `active` అవుతారు → వాళ్ళు posts, images create చేయగలరు ❌
- **Fix:** `isActiveWriter()` = `status == 'active'` **మరియు** `role in ['writer', 'platform_admin']`.
- `handles/{handle}` create కూడా ఇదే check: readers కి handle ఉండదు.

### 3.3 `posts/{postId}/comments/main`

**Read:** post published అయితే అందరూ; draft అయితే owner మాత్రమే.

**Comment జోడించడం (create లేదా update):**
- Login అయ్యాడు, `users/{uid}.status == 'active'` (blocked కాదు). Pending writers కూడా reader లాగా comment చేయొచ్చా? → §11 ప్రశ్న 1.
- Post `published`, `commentsClosed != true`.
- మారేవి `items`, `lastId`, `updatedAt` మాత్రమే.
- `items` లో **ఒక్కటే** కొత్త key, అది `lastId`. పాతవి మారవు, పోవు.
- కొత్త comment:
  - `uid == request.auth.uid`
  - `name == request.auth.token.name` (వేరేవాళ్ళ పేరు పెట్టలేరు)
  - `photo == request.auth.token.picture` (లేదా null)
  - `handle` null, లేదా `users/{uid}.handle` తో సమానం (writer badge నకిలీ చేయలేరు)
  - `html` string, ≤ 3000 అక్షరాలు
  - `at == request.time`
- మొత్తం `items.size() <= 50`.

**తన comment delete:**
- `items` లో **ఒక్కటే** key పోయింది, అది `lastId`, దాని `uid == request.auth.uid`. ఏదీ జోడించలేదు, మార్చలేదు.

**Moderator delete (post writer / admin):**
- Post `ownerUid == request.auth.uid`, లేదా platform admin.
- Keys తీసేయడం మాత్రమే; జోడించడం, మార్చడం కాదు.

**Document delete:** post delete అయినప్పుడు owner (Studio లో post delete batch లో కలుపుతాం).

### 3.4 Spam నుంచి రక్షణ (free plan లో)

- Google login తప్పనిసరి, 50 cap, 3000 chars, admin block, writer delete.
- Cloud Functions లేవు (Spark plan), కాబట్టి rate limit లేదు. 50 cap వల్ల ఒక post ని spam ఎక్కువగా నింపలేరు; నిండితే మీరు తీసేసి block చేయొచ్చు.

---

## 4. Comment editor

### 4.1 Load

- "Write a comment" నొక్కినప్పుడే editor chunk load (Tiptap lite). Comments చదవడానికి editor download కాదు.
- Login కాకపోతే: editor బదులు "Continue with Google to comment" button (One Tap).

### 4.2 Tiptap extensions

| Extension | ఎందుకు |
|---|---|
| Document, Paragraph, Text, HardBreak | Paragraphs |
| Bold, Italic | **B**, *I* (Ctrl+B, Ctrl+I) |
| BulletList, OrderedList, ListItem | • , 1. lists |
| Link | `https://` మాత్రమే, autolink, editor లో click తో తెరుచుకోదు |
| CommentColor (మన చిన్న mark) | `<span data-color="green">` మాత్రమే, 6 పేర్లు |
| Placeholder | "Share your thoughts…" / "మీ అభిప్రాయం రాయండి…" |
| CharacterCount | 1000 అక్షరాల limit, కింద "740 / 1000" |
| History | Undo / redo |

Images, headings, tables, code blocks, paste చేసిన బయటి styles: **ఉండవు**. Paste చేసినప్పుడు మనం అనుమతించేవి తప్ప అన్నీ పోతాయి.

### 4.3 Toolbar

```
[ B ] [ I ] [ • ] [ 1. ] [ 🔗 ] [ 🎨 ] [ 😊 ]                    740 / 1000
```

- **🔗 Link:** text select చేసి నొక్కితే చిన్న input: "https://…". `https://` కాకపోతే error. 3 links అయ్యాక button disable + "Up to 3 links".
- **🎨 Color:** 6 చుక్కలు + "No color". Hover / long-press లో పేరు.
- **😊 Emoji:** చిన్న grid:
  - 🙏 👍 ❤️ 😊 😂 👏 🎉 🤔 ✅ 🔥
  - 🌾 🌱 💧 ☀️ 🌧️ 🐄 🚜
  - 🪔 🕉️ 📿
  - 💻 📱
  - కింద: "More emojis: use your phone keyboard"
- Phone లో toolbar ఒకే వరుస, పక్కకి scroll.

### 4.4 Submit

- కింద: photo + "Commenting as **Veera**" + **[Post comment]** button.
- ఖాళీగా ఉంటే button disable. Ctrl/⌘ + Enter తో కూడా పంపొచ్చు.
- పంపుతున్నప్పుడు "Posting…"; విజయవంతమైతే editor ఖాళీ, comment list పైన కనిపిస్తుంది.
- Errors: "Comments are full", "Comments are closed", "Your account can't comment", network error.
- Login popup / redirect మధ్యలో రాసిన text పోకుండా `sessionStorage` లో draft (ఆ post కి).

---

## 5. Sanitize మరియు render

### 5.1 అనుమతించేవి (allowlist)

| Tag | Attributes |
|---|---|
| `p`, `br`, `strong`, `em`, `ul`, `ol`, `li` | ఏమీ లేవు |
| `a` | `href` (`https://` మాత్రమే) |
| `span` | `data-color` (red, saffron, green, blue, purple, soil మాత్రమే) |

మిగతావి అన్నీ (script, style, img, iframe, on*, class, style="…") పోతాయి.

### 5.2 రెండు సార్లు శుభ్రం

1. **Save చేసే ముందు** (browser లో): DOMPurify allowlist. ఇది మన editor నుంచి వచ్చేదాన్ని చిన్నగా, శుభ్రంగా ఉంచుతుంది.
2. **చూపించే ముందు** (ప్రతి reader browser లో): మళ్ళీ అదే DOMPurify. ఎవరైనా Firestore కి నేరుగా చెడ్డ HTML పంపినా readers కి చేరదు.

### 5.3 Links render

- `target="_blank" rel="nofollow ugc noopener noreferrer"`, పక్కన చిన్న ↗.
- 3 కంటే ఎక్కువ ఉంటే మొదటి 3 మాత్రమే link; మిగతావి సాధారణ text.
- Link text పొడవుగా ఉంటే విరుగుతుంది (`break-words`): phone లో page పక్కకి జరగదు.

---

## 6. Styles

### 6.1 Comment రంగులు (theme ని బట్టి)

`index.css` లో CSS variables. Light / dark రెండింటిలో contrast AA (4.5:1) దాటేలా:

| పేరు | Light | Dark |
|---|---|---|
| red | `#b42318` | `#f97066` |
| saffron | `#c2410c` | `#fdba74` |
| green | `#15803d` | `#86efac` |
| blue | `#1d4ed8` | `#93c5fd` |
| purple | `#7e22ce` | `#d8b4fe` |
| soil | `#7c4a1e` | `#d6a77a` |

```css
[data-color="green"] { color: var(--comment-green); }
```

Implement చేసేటప్పుడు ప్రతి రంగుని మన రెండు themes background మీద contrast check చేస్తాను.

### 6.2 Comments section

- **ఎక్కడ:** post కింద, "← All stories" link పైన. Rich posts, Code posts రెండింటికీ. Code post అయితే post design full width, comments మాత్రం మన site styles లో `max-w-3xl` container లో.
- **మొదట:** ఒక button: `💬 Comments`. నొక్కితే section తెరుచుకుంటుంది, comments load అవుతాయి.
- **పైన:** comment box (లేదా "Continue with Google to comment").
- **కింద:** comments, **కొత్తవి ముందు**.
- **ఒక comment:**
  ```
  (photo) Veera  [Writer]  · 2 days ago                    🗑
          Comment text, bold, lists, colors, links ↗
  ```
  - Photo 32px (లేకపోతే పేరులోని మొదటి అక్షరం).
  - "Writer" badge: handle ఉంటే, పేరు `/@handle` link.
  - తేదీ: "just now", "2 days ago"; hover లో పూర్తి తేదీ.
  - 🗑: తనది / post writer / admin కి మాత్రమే. నొక్కితే "Delete this comment?" confirm.
- **States:**
  - ఖాళీ: "No comments yet. Be the first to share your thoughts."
  - నిండింది: "Comments are full for this post (50)."
  - Close: "Comments are closed for this post."
  - Load fail: "Couldn't load comments." + Try again.
- Comment text: `text-base leading-relaxed`, lists కి indent, paragraphs మధ్య చిన్న gap. తెలుగు text కి `leading-loose`.

---

## 7. Studio మార్పులు

1. **Comments switch:** రెండు editors (Article, Code) లో category / tags దగ్గర: `💬 Comments: Open / Closed`. `commentsClosed` post card లో save.
2. **Moderation:** writer తన post page లోనే ప్రతి comment పక్కన 🗑 చూస్తాడు. వేరే page అవసరం లేదు.
3. **Post delete:** comments document కూడా అదే batch లో delete.
4. **Reader card:** §1.5.

---

## 8. Users page (admin, మీరు మాత్రమే)

- రెండు tabs: **Writers** | **Readers**.
- **Writers:** ఇప్పటిలాగే: requests, approve, suspend.
- **Readers:** commenters list (photo, పేరు, joined, last login), **Block / Unblock**.
- Block అయిన reader: comment చేయలేడు (rules). ఇప్పటికే రాసినవి మీరు తీసేసేవరకు ఉంటాయి.

---

## 9. Privacy

- Comment box కింద ఒక line:
  "Your Google name and photo appear with your comment. Your email is never shown or shared. [Privacy](/privacy)"
- **`/privacy` page** (కొత్తది, చిన్నది, సరళమైన మాటల్లో):
  - Google login తో ఏం తీసుకుంటాం: పేరు, photo, email.
  - ఎక్కడ కనిపిస్తాయి: comment తో పేరు, photo మాత్రమే.
  - Email: login కోసం మాత్రమే. ఎవరికీ చూపించం, ఇవ్వం, అమ్మం.
  - Ads: blog pages మీద Google AdSense ads ఉండొచ్చు, అవి Google cookies వాడతాయి (AdSense మొదలుపెట్టినప్పుడు ఈ line జోడిస్తాం).
  - మీ comment / account తీసేయమని అడగడానికి contact. ఏ contact ఇవ్వాలో మీరు చెప్పాలి: §11.
- Story page footer లో Privacy link.

---

## 10. Performance, ఖర్చు

| ఏం | ప్రభావం |
|---|---|
| Post తెరవడం | మార్పు లేదు (comments load కావు) |
| "💬 Comments" నొక్కడం | 1 Firestore read |
| Comment పంపడం | 1 write + rules లో 2–3 gets (user, post) |
| One Tap script | "Write a comment" నొక్కినప్పుడే |
| Editor chunk | "Write a comment" నొక్కినప్పుడే (Tiptap ఇప్పటికే project లో ఉంది) |
| Free plan | రోజుకు 50,000 reads / 20,000 writes: మనకు చాలా ఎక్కువ |

---

## 11. మీరు చెప్పాల్సినవి (Start కి ముందు)

1. **Pending writers** (approval కోసం ఎదురుచూస్తున్నవాళ్ళు) comment చేయొచ్చా? నా సలహా: **అవును**, వాళ్ళు కూడా Google login అయిన నిజమైన వ్యక్తులే.
2. **Comment edit:** అవసరమా? నా సలహా: **వద్దు**, delete చేసి మళ్ళీ రాయొచ్చు (rules సరళంగా ఉంటాయి).
3. **Order:** కొత్తవి ముందు (నా సలహా), లేక పాతవి ముందు?
4. **Privacy page contact:** ఏ email / WhatsApp ఇవ్వాలి? (మీ personal email public అవుతుంది; వేరే contact email వాడటం మంచిది.)
5. **Replies:** ఇప్పుడు వద్దు; తర్వాత కావాలంటే v2 లో.
6. **కొత్త comment notification:** Free plan లో email notifications కుదరవు. Studio Posts list లో ప్రతి post పక్కన "💬 12" count పెట్టమంటారా?

---

## 12. పని క్రమం (ప్రతి దశ తర్వాత మీకు చూపిస్తాను)

| దశ | పని | Deploy |
|---|---|---|
| 1 | Roles: `reader`, `signIn(intent)`, `ensureUser` మార్పు, rules (§3.1, §3.2 security fix), Studio reader card | Rules + hosting |
| 2 | Header photo + menu, One Tap login | Hosting |
| 3 | Comments document, rules (§3.3), comments section (read, delete) | Rules + hosting |
| 4 | Comment editor: toolbar, links, 6 రంగులు, emojis, sanitize, styles | Hosting |
| 5 | Studio comments switch, post delete cleanup, Users page Readers tab + Block | Rules + hosting |
| 6 | `/privacy` page, comment box privacy line | Hosting |

ప్రతి దశ:
- Rules: emulator లో tests (allow అవ్వాల్సినవి, deny అవ్వాల్సినవి రెండూ). ఉదాహరణలు:
  - reader post create చేయలేడు;
  - వేరేవాళ్ళ పేరుతో comment రాయలేడు;
  - వేరేవాళ్ళ comment delete చేయలేడు;
  - 51వ comment పడదు;
  - closed post లో comment పడదు;
  - blocked reader comment చేయలేడు.
- Localhost లో: phone (375px), tablet, desktop; light + dark; తెలుగు text.
- Type check, lint, build.
- Commit, deploy: మీరు "Commit and deploy" అన్నప్పుడే.
