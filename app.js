/* LXHDB 公開版（GitHub Pages 用・閲覧専用）のビューア。
   データは data.js（window.LXHDB_DATA）に埋め込まれた書き出し時点の
   スナップショット。会員限定コンテンツ（能力詳細・メモ・メモ2・
   モデル）は data.js 自体に含まれていない。翻訳は基本的に含む
   （本体の表示ルールで非表示の TVアニメ版 第1〜40話と、
   パスワードゲートの第42〜46話を除く）。Muse 側にだけある
   画像は assets/img/ のコピーを相対パスで参照する。
   描画は Muse 上の本体（client/src/App.tsx・ui.tsx・theme.css）の
   デザインとレイアウト構造をそのまま移植したもの: 同じ色トークン、
   同じタイル（MaterialCard / GoodsTile / ContentRow / CharacterCard）、
   同じ表（.tbl）、同じタブ（ピル型の作品タブとセグメントピルバー）、
   同じページ構成（公式コンテンツの作品タブ、世界観の9タブ、
   スタッフの組織フレーム、TimeLine の定規と黑咻マーカー）。 */
(function () {
  "use strict";
  var D = window.LXHDB_DATA || {};
  var characters = D.characters || [];
  var materials = (typeof window.LXHDB_MATERIALS !== "undefined" && window.LXHDB_MATERIALS.length)
    ? window.LXHDB_MATERIALS
    : (D.materials || []);
  var staff = D.staff || [];
  var accounts = D.accounts || [];
  var makers = D.makers || [];
  var battles = D.battles || [];
  var chinese = D.chinese || [];
  var historyEvents = D.history || [];
  var games = D.games || [];
  var books = D.books || [];
  var episodeTitleImages = D.episodeTitleImages || {};
  var episodeFixImages = D.episodeFixImages || {};
  var voices = D.voices || [];
  /* 本体の materialImage と同じ優先順位（2026-12-29、書き出し
     仕様改訂の第3項）: 本体は全資料で blob コピーをリモートURL
     より優先表示するので、書き出しデータに blobImage がある
     資料は表示画像をそちらに寄せ、リモートURLは remoteImageUrl
     に残す。これをしないと、本体で見えている画像が公開版では
     リモートURL切れ・ホットリンク不可で空白になる。 */
  materials.forEach(function (m) {
    if (m.blobImage) {
      m.remoteImageUrl = m.imageUrl || null;
      m.imageUrl = m.blobImage;
    }
  });

  var charById = {}, matById = {}, staffById = {}, charByName = {};
  characters.forEach(function (c) {
    charById[c.id] = c;
    if (!charByName[c.name]) charByName[c.name] = c;
    // 名はカンマ区切りで複数名を持つ（本体仕様）: 各名でも引けるようにする
    String(c.name || "").split(/[,、]/).forEach(function (part) {
      var p = part.trim();
      if (p && !charByName[p]) charByName[p] = c;
    });
    if (c.nameJp && !charByName[c.nameJp]) charByName[c.nameJp] = c;
  });
  materials.forEach(function (m) { matById[m.id] = m; });
  staff.forEach(function (s) { staffById[s.id] = s; });
  // 話ごとの声優クレジット（character_voices）: エピソード表の
  // キャラクターアイコン列はこれを読む（本体の voiceCharaNames と同じ）
  var voiceCharaByMaterial = {};
  voices.forEach(function (v) {
    if (!v.materialId) return;
    var list = voiceCharaByMaterial[v.materialId] || (voiceCharaByMaterial[v.materialId] = []);
    if (list.indexOf(v.charaName) < 0) list.push(v.charaName);
  });

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function cleanXTitle(t) {
    return String(t || "").replace(/（X投稿より）/g, "").replace(/X投稿[:：]/g, "").trim();
  }
  /* 言語切り替え（オーナー依頼、2027-01-02）: 本体
     （client/src/i18n.tsx）と同じ2層方式の静的版。画面の文言は
     UI_DICT で切り替え、原文の中国語は一切変更しない。資料の
     翻訳文は日本語が正規データで、公開版はオフラインのため
     その場の機械翻訳は行わず日本語のまま表示する（本体では
     getContentTranslation が翻訳する）。言語セットは確定済み（2027-01-02）:
     羅小黒の視聴地域の言語＝日本語・英語・韓国語・タイ語・
     マレー語・インドネシア語・ベトナム語・フランス語の8言語。
     中国語は切り替え対象に含めない（原文はそのまま）。
     本体 LANGS / サーバーの lang enum と常に揃えること。選択は
     localStorage（本体と同じキー）に保存する。 */
  var UI_LANGS = ["ja", "en", "ko", "th", "ms", "id", "vi", "fr", "km", "fil", "ta", "pl"];
  var UI_LANG_LABELS = {
    ja: "日本語", en: "English", ko: "한국어", th: "ภาษาไทย", ms: "Bahasa Melayu",
    id: "Bahasa Indonesia", vi: "Tiếng Việt", fr: "Français", km: "ខ្មែរ",
    fil: "Filipino", ta: "தமிழ்", pl: "Polski"
  };
  var UI_DICT = {
    "トップ": { en: "Top", ko: "홈", th: "หน้าแรก", ms: "Laman Utama", id: "Beranda", vi: "Trang chủ", fr: "Accueil", km: "ទំព័រដើម", fil: "Pangunahing pahina", ta: "முகப்பு", pl: "Strona główna" },
    "キャラクター": { en: "Characters", ko: "캐릭터", th: "ตัวละคร", ms: "Watak", id: "Karakter", vi: "Nhân vật", fr: "Personnages", km: "តួអង្គ", fil: "Mga Karakter", ta: "கதாபாத்திரங்கள்", pl: "Postacie" },
    "世界観": { en: "World", ko: "세계관", th: "โลกทัศน์", ms: "Dunia", id: "Dunia", vi: "Thế giới quan", fr: "Univers", km: "ពិភពលោក", fil: "Mundo", ta: "உலகம்", pl: "Świat" },
    "公式コンテンツ": { en: "Official content", ko: "공식 콘텐츠", th: "เนื้อหาทางการ", ms: "Kandungan rasmi", id: "Konten resmi", vi: "Nội dung chính thức", fr: "Contenu officiel", km: "ខ្លឹមសារផ្លូវការ", fil: "Opisyal na Nilalaman", ta: "அதிகாரப்பூர்வ உள்ளடக்கம்", pl: "Oficjalne treści" },
    "公式アカウント": { en: "Official accounts", ko: "공식 계정", th: "บัญชีทางการ", ms: "Akaun rasmi", id: "Akun resmi", vi: "Tài khoản chính thức", fr: "Comptes officiels", km: "គណនីផ្លូវការ", fil: "Mga Opisyal na Account", ta: "அதிகாரப்பூர்வ கணக்குகள்", pl: "Oficjalne konta" },
    "スタッフ": { en: "Staff", ko: "스태프", th: "ทีมงาน", ms: "Staf", id: "Staf", vi: "Đội ngũ", fr: "Équipe", km: "បុគ្គលិក", fil: "Mga Tauhan", ta: "பணியாளர்கள்", pl: "Zespół" },
    "グッズ": { en: "Goods", ko: "굿즈", th: "สินค้า", ms: "Barangan", id: "Produk", vi: "Hàng hóa", fr: "Produits dérivés", km: "ទំនិញ", fil: "Mga Produkto", ta: "பொருட்கள்", pl: "Towary" },
    "羅小黒で学ぶ中国語": { en: "Learn Chinese with Luo Xiaohei", ko: "뤄샤오헤이와 함께 중국어 배우기", th: "เรียนภาษาจีนกับหลัวเสี่ยวเฮย", ms: "Belajar bahasa Cina bersama Luo Xiaohei", id: "Belajar bahasa Mandarin bersama Luo Xiaohei", vi: "Học tiếng Trung cùng La Tiểu Hắc", fr: "Apprendre le chinois avec Luo Xiaohei", km: "រៀនភាសាចិនជាមួយ Luo Xiaohei", fil: "Matuto ng Tsino kasama si Luo Xiaohei", ta: "லுவோ சியாவோஹேயுடன் சீன மொழி கற்கவும்", pl: "Ucz się chińskiego z Luo Xiaohei" },
    "原文": { en: "Original text", ko: "원문", th: "ต้นฉบับ", ms: "Teks asal", id: "Teks asli", vi: "Văn bản gốc", fr: "Texte original", km: "អត្ថបទដើម", fil: "Orihinal na Teksto", ta: "மூல உரை", pl: "Tekst oryginalny" },
    "翻訳": { en: "Translation", ko: "번역", th: "คำแปล", ms: "Terjemahan", id: "Terjemahan", vi: "Bản dịch", fr: "Traduction", km: "ការបកប្រែ", fil: "Pagsasalin", ta: "மொழிபெயர்ப்பு", pl: "Tłumaczenie" },
    "投稿者": { en: "Posted by", ko: "게시자", th: "ผู้โพสต์", ms: "Pengirim", id: "Pengirim", vi: "Người đăng", fr: "Publié par", km: "អ្នកបង្ហោះ", fil: "Nag-post", ta: "பதிவிட்டவர்", pl: "Autor wpisu" },
    "投稿日": { en: "Date posted", ko: "게시일", th: "วันที่โพสต์", ms: "Tarikh kiriman", id: "Tanggal kirim", vi: "Ngày đăng", fr: "Date de publication", km: "កាលបរិច្ឆេទបង្ហោះ", fil: "Petsa ng Pag-post", ta: "பதிவிட்ட தேதி", pl: "Data publikacji" },
    "要約": { en: "Summary", ko: "요약", th: "สรุป", ms: "Ringkasan", id: "Ringkasan", vi: "Tóm tắt", fr: "Résumé", km: "សង្ខេប", fil: "Buod", ta: "சுருக்கம்", pl: "Podsumowanie" },
    "テキスト": { en: "Text", ko: "텍스트", th: "ข้อความ", ms: "Teks", id: "Teks", vi: "Văn bản", fr: "Texte", km: "អត្ថបទ", fil: "Teksto", ta: "உரை", pl: "Tekst" },
    "言語": { en: "Language", ko: "언어", th: "ภาษา", ms: "Bahasa", id: "Bahasa", vi: "Ngôn ngữ", fr: "Langue", km: "ភាសា", fil: "Wika", ta: "மொழி", pl: "Język" },
    "ニュースはまだ登録されていません。": { en: "No news has been registered yet.", ko: "아직 등록된 뉴스가 없습니다.", th: "ยังไม่มีข่าวที่ลงทะเบียน", ms: "Belum ada berita yang didaftarkan.", id: "Belum ada berita yang terdaftar.", vi: "Chưa có tin tức nào được đăng ký.", fr: "Aucune actualité enregistrée pour le moment.", km: "មិនទាន់មានព័ត៌មានដែលបានចុះបញ្ជីទេ។", fil: "Wala pang nakarehistrong balita.", ta: "இன்னும் செய்திகள் எதுவும் பதிவு செய்யப்படவில்லை.", pl: "Nie zarejestrowano jeszcze żadnych aktualności." },
    "グッズの資料はまだありません。": { en: "No goods materials yet.", ko: "아직 굿즈 자료가 없습니다.", th: "ยังไม่มีเอกสารสินค้า", ms: "Belum ada bahan barangan.", id: "Belum ada materi produk.", vi: "Chưa có tài liệu hàng hóa.", fr: "Aucun document sur les produits pour le moment.", km: "មិនទាន់មានឯកសារទំនិញទេ។", fil: "Wala pang mga materyal ng produkto.", ta: "இன்னும் பொருட்கள் தொடர்பான ஆவணங்கள் இல்லை.", pl: "Nie ma jeszcze materiałów o towarach." },
    "グッズ一覧": { en: "All goods", ko: "굿즈 목록", th: "สินค้าทั้งหมด", ms: "Semua barangan", id: "Semua produk", vi: "Tất cả hàng hóa", fr: "Tous les produits", km: "ទំនិញទាំងអស់", fil: "Lahat ng Produkto", ta: "அனைத்து பொருட்களும்", pl: "Wszystkie towary" },
    "直近の予定はありません。": { en: "Nothing scheduled soon.", ko: "예정된 일정이 없습니다.", th: "ไม่มีกำหนดการเร็ว ๆ นี้", ms: "Tiada jadual dalam masa terdekat.", id: "Tidak ada jadwal dalam waktu dekat.", vi: "Không có lịch trình sắp tới.", fr: "Rien de prévu prochainement.", km: "មិនមានកាលវិភាគឆាប់ៗនេះទេ។", fil: "Walang nakaiskedyul sa lalong madaling panahon.", ta: "விரைவில் எந்த அட்டவணையும் இல்லை.", pl: "Brak nadchodzących wydarzeń." },
    "画像は公式アカウント等の投稿からの引用です。": { en: "Images are quoted from posts by official accounts and others.", ko: "이미지는 공식 계정 등의 게시물에서 인용한 것입니다.", th: "รูปภาพอ้างอิงจากโพสต์ของบัญชีทางการและอื่น ๆ", ms: "Imej dipetik daripada kiriman akaun rasmi dan lain-lain.", id: "Gambar dikutip dari kiriman akun resmi dan lainnya.", vi: "Hình ảnh được trích dẫn từ bài đăng của các tài khoản chính thức và khác.", fr: "Les images sont citées de publications de comptes officiels et autres.", km: "រូបភាពត្រូវបានដកស្រង់ចេញពីការបង្ហោះរបស់គណនីផ្លូវការ និងផ្សេងៗទៀត។", fil: "Ang mga larawan ay sinipi mula sa mga post ng mga opisyal na account at iba pa.", ta: "படங்கள் அதிகாரப்பூர்வ கணக்குகள் மற்றும் பிறவற்றின் பதிவுகளிலிருந்து மேற்கோள் காட்டப்பட்டவை.", pl: "Obrazy pochodzą z wpisów oficjalnych kont i innych źródeł." },
    "フリー検索": { en: "Free search", ko: "자유 검색", th: "ค้นหาอิสระ", ms: "Carian bebas", id: "Pencarian bebas", vi: "Tìm kiếm tự do", fr: "Recherche libre", km: "ស្វែងរកដោយសេរី", fil: "Malayang Paghahanap", ta: "இலவச தேடல்", pl: "Wyszukiwanie swobodne" },
    "タグ検索": { en: "Tag search", ko: "태그 검색", th: "ค้นหาด้วยแท็ก", ms: "Carian tag", id: "Pencarian tag", vi: "Tìm theo thẻ", fr: "Recherche par tags", km: "ស្វែងរកតាមស្លាក", fil: "Paghahanap ayon sa Tag", ta: "குறிச்சொல் தேடல்", pl: "Wyszukiwanie po tagach" },
    "作品別": { en: "By work", ko: "작품별", th: "ตามผลงาน", ms: "Mengikut karya", id: "Menurut karya", vi: "Theo tác phẩm", fr: "Par œuvre", km: "តាមស្នាដៃ", fil: "Ayon sa Akda", ta: "படைப்பு வாரியாக", pl: "Według dzieła" },
    "キャラ検索": { en: "Character search", ko: "캐릭터 검색", th: "ค้นหาตัวละคร", ms: "Carian watak", id: "Pencarian karakter", vi: "Tìm nhân vật", fr: "Recherche de personnages", km: "ស្វែងរកតួអង្គ", fil: "Paghahanap ng Karakter", ta: "கதாபாத்திர தேடல்", pl: "Wyszukiwanie postaci" }
  };
  var uiLang = (function () {
    try {
      var s = localStorage.getItem("lxhdb-lang");
      if (s && UI_LANGS.indexOf(s) >= 0) return s;
    } catch (e) { /* storage 不可の環境では日本語 */ }
    return "ja";
  })();
  function t(jp) {
    if (uiLang === "ja") return jp;
    var e = UI_DICT[jp];
    return (e && e[uiLang]) || jp;
  }
  /* New パネルの表示タイトル（オーナー依頼、2027-01-02）:
     本体の newsTitleOf と同じ — 投稿者が MTJJ の行は原文
     タイトル（《造孽啊集》）で表示し、他は保存タイトルそのまま。
     表示だけの変換で、データは書き換えない。 */
  function newsTitleOf(m) {
    var title = cleanXTitle(m.title);
    var a = String(m.author || "").trim().replace(/^@+/, "");
    if (a !== "MTJJ木头" && a !== "MTJJ") return title;
    return title.replace(/造孽あ集/g, "造孽啊集");
  }
  /* ヘッダー・フッターの固定文言へ現在の言語を適用する
     （index.html 側の要素: フッターナビの title / aria-label、
     免責1行目、検索プレースホルダとタブ）。 */
  function applyChromeLang() {
    document.querySelectorAll(".footer-nav a").forEach(function (a) {
      var jp = a.getAttribute("data-jp-label") || a.getAttribute("aria-label") || "";
      if (!jp) return;
      a.setAttribute("data-jp-label", jp);
      var v = t(jp);
      a.setAttribute("aria-label", v);
      a.setAttribute("title", v);
    });
    var note = document.getElementById("footer-note-1");
    if (note) note.textContent = t("画像は公式アカウント等の投稿からの引用です。");
    var input = document.getElementById("search-input");
    if (input) input.setAttribute("placeholder", t("フリー検索"));
    document.querySelectorAll("[data-search-tab]").forEach(function (tab) {
      var key = tab.getAttribute("data-search-tab");
      var jp = key === "tags" ? "タグ検索" : key === "works" ? "作品別" : key === "charas" ? "キャラ検索" : "";
      if (jp) tab.textContent = t(jp);
    });
    var sel = document.getElementById("lang-select");
    if (sel) sel.value = uiLang;
    var ll = document.getElementById("lang-switch-label");
    if (ll) ll.textContent = t("言語");
  }
  function initLangSwitcher() {
    var sel = document.getElementById("lang-select");
    if (!sel) return;
    sel.innerHTML = UI_LANGS.map(function (c) {
      return '<option value="' + c + '">' + esc(UI_LANG_LABELS[c] || c) + "</option>";
    }).join("");
    sel.value = uiLang;
    sel.addEventListener("change", function () {
      uiLang = sel.value;
      try { localStorage.setItem("lxhdb-lang", uiLang); } catch (e) { /* 保存できない環境では今回の表示だけ */ }
      applyChromeLang();
      route();
    });
  }
  function pad2(n) { return String(n).padStart(2, "0"); }
  function fmtYyMmDd(d) {
    if (!d) return "";
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
    return m ? m[1].slice(2) + "/" + m[2] + "/" + m[3] : "";
  }
  function fmtDate(d) {
    if (!d) return "";
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
    return m ? m[1] + "/" + m[2] + "/" + m[3] : d;
  }
  function todayStr() {
    var n = new Date();
    return n.getFullYear() + "-" + pad2(n.getMonth() + 1) + "-" + pad2(n.getDate());
  }
  function glyphChar(label) {
    var t = String(label || "").trim();
    return t ? t.charAt(0) : "？";
  }
  /* 本体の workLabel（ui.tsx）: 作品名の表記統一 */
  function workLabel(s) {
    var out = String(s || "")
      .replace(/映画1/g, "劇場版1").replace(/映画2/g, "劇場版2")
      .replace(/映画3/g, "劇場版3").replace(/映画4/g, "劇場版4")
      .replace(/映画（第1作）/g, "劇場版（第1作）")
      .replace(/TV版/g, "TVアニメ版")
      .replace(/TVアニメ(?!版)/g, "TVアニメ版");
    if (out === "アニメ") out = "TVアニメ版";
    return out;
  }
  /* 本体の typeLabel（ui.tsx）: Type の表示名 */
  var TYPE_DISPLAY_LABELS = {
    "映画": "劇場版1", "映画1": "劇場版1", "映画2": "劇場版2",
    "映画3": "劇場版3", "映画4": "劇場版4",
    Anime: "TVアニメ版", TV: "TVアニメ版", "TV版": "TVアニメ版",
    "蓝溪镇": "藍渓鎮", "电影番外": "番外編漫画"
  };
  function typeLabel(t) { return TYPE_DISPLAY_LABELS[t] || t; }
  /* 画像タグ。読み込み失敗時は頭文字のグリフに差し替える。 */
  function imgTag(src, label, imgCls, glyphCls) {
    if (!src) return '<span class="' + glyphCls + '" aria-hidden="true">' + esc(glyphChar(label)) + "</span>";
    return '<img class="' + imgCls + '" src="' + esc(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer" data-glyph="' + esc(glyphChar(label)) + '" data-glyphcls="' + esc(glyphCls) + '">';
  }
  function fixImages(root) {
    root.querySelectorAll("img[data-glyph]").forEach(function (img) {
      var swap = function () {
        if (!img.parentNode) return;
        var s = document.createElement("span");
        s.className = img.getAttribute("data-glyphcls") || "";
        s.setAttribute("aria-hidden", "true");
        s.textContent = img.getAttribute("data-glyph") || "";
        img.replaceWith(s);
      };
      img.addEventListener("error", swap);
      if (img.complete && img.naturalWidth === 0) swap();
    });
  }
  /* 生成SVG（身長グラフ・相関図）をページへ直接埋め込む
     （オーナー指示、2026-12-31）。書き出し時に生成される
     height-chart.svg / relation-chart.svg は、書き出し済みの
     顔ファイルを相対パスで参照して顔アイコンを描く。
     <img> で読んだ SVG からは外部ファイルを参照できないため、
     [data-svg] の枠に SVG の中身そのものを fetch して流し込む
     （ページ内では相対パスがそのまま解決し、相関図のノードの
     リンクも効く）。取得に失敗した場合は <img> 表示に落とす
     （顔は出ないがグラフ自体は表示される）。 */
  function fillSvgSlots(root) {
    if (!root) return;
    root.querySelectorAll("[data-svg]").forEach(function (el) {
      var path = el.getAttribute("data-svg");
      if (!path) return;
      fetch(path)
        .then(function (r) {
          if (!r.ok) throw new Error("svg fetch failed");
          return r.text();
        })
        .then(function (text) {
          el.innerHTML = text;
          /* data-svg-wide の枠（身長グラフ）: 本体の身長
             グラフと同じく、表示している枠の幅に合わせて
             グラフを広げる。SVG の自然幅を最小幅として枠の
             幅いっぱいに引き伸ばし（viewBox があるため縦横比
             は保たれる）、枠が自然幅より狭い場合は枠側の
             overflow-x で横スクロールさせる。 */
          if (el.getAttribute("data-svg-wide")) {
            var svg = el.querySelector("svg");
            if (svg) {
              var natural = parseFloat(svg.getAttribute("width") || "");
              svg.style.display = "block";
              svg.style.width = "100%";
              svg.style.height = "auto";
              if (natural > 0) svg.style.minWidth = natural + "px";
            }
          }
        })
        .catch(function () {
          el.innerHTML = '<img src="' + esc(path) + '" alt="" style="display:block;max-width:none' + (el.getAttribute("data-svg-wide") ? ";width:100%;height:auto" : "") + '">';
        });
    });
  }
  /* ピンイン読み上げ（本体の SpeakTextButton / speakChinese と同じ
     仕組み: ブラウザ標準の Web Speech API（speechSynthesis）で
     中国語（zh-CN）・速度0.85で読み上げる。読み上げるのはピンインの
     文字列ではなく、対応する中国語テキスト。本体で読み上げボタンが
     ある箇所すべてに付ける: キャラクター名、中国語ページの単語と
     ピンイン、世界観の用語・法宝・会館・職位・部門・会館外の
     ピンイン、六大系のリードと能力のピンイン） */
  function speechTextOf(text) {
    return String(text == null ? "" : text)
      .replace(/[\u200b-\u200f\ufeff]/g, "")
      .replace(/\s*\n\s*/g, " ")
      .replace(/[“”"「」『』【】（）()]/g, "")
      .trim();
  }
  /* 学前篇インタビュー資料の翻訳読み上げ（オーナー指示、
     2027-01-01）: 資料 local-animatter-xueqian-interview-20261231
     の詳細ページだけに、翻訳文（日本語全文）をブラウザ内蔵の
     音声合成（Web Speech API、ja-JP）で文ごとに読み上げる
     プレーヤーを付ける。ピンイン読み上げと同じ仕組みで、声は
     閲覧端末の日本語音声に依存する。長文を1つの発話にすると
     ブラウザが途中で止まるため、文単位（最大約170字）に
     区切って順に再生し、再生中の文は翻訳ボックス内で
     ハイライトする。 */
  var READ_ALOUD_MATERIAL_ID = "local-animatter-xueqian-interview-20261231";
  /* 翻訳文を読み上げチャンクに分ける。display は表示用（原文
     そのまま、改行込み）、speak は読み上げ用（■マーカーを
     落とし、改行を空白に畳む）。分割は表示連結が原文と一致
     するよう、文字を落とさない。 */
  function raSplitChunks(text) {
    var chunks = [];
    var buf = "";
    function flush() { if (buf) { chunks.push(buf); buf = ""; } }
    String(text == null ? "" : text).split("\n").forEach(function (line) {
      var parts = line.match(/[^。！？!?…]*[。！？!?…]+|[^。！？!?…]+/g) || [];
      if (!parts.length && line) parts = [line];
      parts.forEach(function (p) {
        if (buf && (buf + p).length > 170) flush();
        buf += p;
      });
      buf += "\n";
      if (buf.replace(/\s/g, "").length >= 60) flush();
    });
    flush();
    return chunks
      .filter(function (c) { return c.replace(/[\s■]/g, "").length > 0; })
      .map(function (c) {
        return {
          display: c,
          speak: c.replace(/■/g, "").replace(/\s*\n\s*/g, " ").trim()
        };
      });
  }
  function raPickJaVoice() {
    try {
      var vs = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < vs.length; i++) {
        var lang = String(vs[i].lang || "").toLowerCase().replace(/_/g, "-");
        if (lang.indexOf("ja") === 0) return vs[i];
      }
    } catch (e) { /* 音声一覧が取れない環境では既定の声で読む */ }
    return null;
  }
  /* 画面遷移時に読み上げを止めるためのフック（initReadAloud が
     登録し、route() が遷移のたびに呼ぶ）。 */
  var raResetHook = null;
  function initReadAloud(app, chunks) {
    var section = app.querySelector("[data-ra]");
    if (!section || !chunks.length) return;
    var playBtn = section.querySelector("[data-ra-play]");
    var pauseBtn = section.querySelector("[data-ra-pause]");
    var stopBtn = section.querySelector("[data-ra-stop]");
    var statusEl = section.querySelector("[data-ra-status]");
    var spans = Array.prototype.slice.call(app.querySelectorAll("[data-ra-chunk]"));
    var supported = "speechSynthesis" in window;
    var idx = 0;
    var mode = "idle"; /* idle | playing | paused */
    var gen = 0;
    var timer = null;
    function setStatus(t) { if (statusEl) statusEl.textContent = t; }
    function paint() {
      spans.forEach(function (s, i) {
        if (mode !== "idle" && i === idx) s.classList.add("ra-current");
        else s.classList.remove("ra-current");
      });
      playBtn.disabled = !supported || mode === "playing";
      pauseBtn.disabled = !supported || (mode !== "playing" && mode !== "paused");
      pauseBtn.textContent = mode === "paused" ? "再開" : "一時停止";
      stopBtn.disabled = !supported || mode === "idle";
    }
    function clearTimer() { if (timer) { clearInterval(timer); timer = null; } }
    function stopAll(msg) {
      gen++;
      mode = "idle";
      idx = 0;
      clearTimer();
      if (supported) { try { window.speechSynthesis.cancel(); } catch (e) {} }
      setStatus(msg || "");
      paint();
    }
    function finish() {
      gen++;
      mode = "idle";
      idx = 0;
      clearTimer();
      setStatus("読み上げが終わりました（全" + chunks.length + "文）");
      paint();
    }
    function speakCurrent() {
      if (mode !== "playing") return;
      if (idx >= chunks.length) { finish(); return; }
      var myGen = gen;
      var u = new SpeechSynthesisUtterance(chunks[idx].speak);
      u.lang = "ja-JP";
      u.rate = 1.0;
      var voice = raPickJaVoice();
      if (voice) u.voice = voice;
      u.onend = function () {
        if (myGen !== gen || mode !== "playing") return;
        idx++;
        if (idx >= chunks.length) { finish(); return; }
        paint();
        speakCurrent();
      };
      u.onerror = function (ev) {
        if (myGen !== gen || mode !== "playing") return;
        if (ev && (ev.error === "canceled" || ev.error === "interrupted")) { stopAll(""); return; }
        idx++;
        if (idx >= chunks.length) { finish(); return; }
        paint();
        speakCurrent();
      };
      try { window.speechSynthesis.speak(u); } catch (e) { stopAll("音声合成を開始できませんでした"); return; }
      setStatus("読み上げ中 " + (idx + 1) + " / " + chunks.length + " 文");
      paint();
      var cur = spans[idx];
      if (cur && cur.scrollIntoView) {
        try { cur.scrollIntoView({ block: "nearest" }); } catch (e) {}
      }
    }
    playBtn.addEventListener("click", function () {
      if (!supported) return;
      gen++;
      mode = "playing";
      idx = 0;
      try { window.speechSynthesis.cancel(); } catch (e) {}
      clearTimer();
      /* Chrome は長時間の合成を止めることがあるため、再生中は
         定期的に resume を送って維持する。 */
      timer = setInterval(function () {
        try {
          if (mode === "playing" && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        } catch (e) {}
      }, 10000);
      speakCurrent();
    });
    pauseBtn.addEventListener("click", function () {
      if (!supported) return;
      if (mode === "playing") {
        try { window.speechSynthesis.pause(); } catch (e) {}
        mode = "paused";
        setStatus("一時停止中 " + (idx + 1) + " / " + chunks.length + " 文");
      } else if (mode === "paused") {
        try { window.speechSynthesis.resume(); } catch (e) {}
        mode = "playing";
        setStatus("読み上げ中 " + (idx + 1) + " / " + chunks.length + " 文");
      }
      paint();
    });
    stopBtn.addEventListener("click", function () { stopAll(""); });
    raResetHook = function () { stopAll(""); };
    if (!supported) setStatus("このブラウザでは音声合成が使えません");
    paint();
  }

  /* 読み上げボタンの HTML。クリックは末尾の委譲ハンドラが受ける。
     読み上げるテキストが空ならボタン自体を出さない（本体の
     SpeakTextButton と同じ）。 */
  function speakBtn(text) {
    var spoken = speechTextOf(text);
    if (!spoken) return "";
    return ' <button type="button" class="speak-btn" data-speak="' + esc(spoken) +
      '" aria-label="「' + esc(spoken) + '」を中国語で読み上げる" title="発音を聞く">🔊</button>';
  }
  /* 本体の abilityPinyinOf（world-data.ts）と同じ: 霊属性名の
     ピンイン。登録が無い能力にはピンインもボタンも出さない。 */
  function abilityPinyinOf(name) {
    var key = String(name || "").replace(/癒/g, "愈");
    return (D.abilityPinyin || {})[key] || (D.worldTermPinyin || {})[key] || "";
  }

  /* 本体の MaterialCard と同じタイル: 正方形サムネイルの下端に
     タイトル帯（bg-black/50・10px・中央） */
  function matTile(m) {
    var title = cleanXTitle(m.title);
    var inner = m.imageUrl
      ? imgTag(m.imageUrl, title, "", "glyph")
      : '<span class="glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>";
    return '<a class="mat-tile" href="#/material/' + encodeURIComponent(m.id) + '" aria-label="「' + esc(title) + '」を開く">' +
      inner + '<span class="band">' + esc(title) + "</span></a>";
  }
  /* 画像表示ゲート（本体の materialImageAllowed と同じ判定、
     2026-12-27 グッズ作り直しで移植）: 投稿者（author）が公式
     アカウントかスタッフのアカウントでない資料は、本体では
     画像自体が summary から落とされる（非表示）。書き出し
     データはリモート URL をそのまま運ぶので、グッズ表示では
     ここで同じ判定をして画像を落とす。判定材料は本体サーバー
     と同じ: スタッフの氏名・別名の各部、公式アカウント名の
     各部（現行名 电影罗小黑战记2 への読み替え込み）、そして
     投稿者表記の統一マップ MATERIAL_AUTHOR_UNIFICATION。 */
  var AUTHOR_UNIFICATION = {
    "MTJJ": "MTJJ木头",
    "@sansakila": "sansakila",
    "@_KawaUso1ya_": "_KawaUso1ya_",
    "@千代岁安": "千代岁安",
    "@电影罗小黑战记2": "电影罗小黑战记2",
    "@半夏粉末": "半夏粉末",
    "@小难瓜": "小难瓜",
    "hi大爽": "Hi大爽",
    "bilibili": "Bilibili",
    "HMCH": "寒木春华HMCH",
    "呆尾DW": "呆尾",
    "_呆尾": "呆尾",
    "funism": "玩乐主义Funism",
    "Funism": "玩乐主义Funism",
    "极想": "极想GeekShare",
    "MTJJ/孙呱": "MTJJ木头、孙呱",
    "孙呱,MTJJ": "孙呱、MTJJ木头",
    "MTJJ\n孙呱": "MTJJ木头、孙呱",
    "MTJJ木头/孙呱": "MTJJ木头、孙呱",
    "MTJJ/呱呱": "MTJJ木头、呱呱",
    "MTJJ/阿根": "MTJJ木头、阿根战记",
    "MTJJ 阿根": "MTJJ木头、阿根战记",
    "三维@爆炒毛毛 @R_Ray_ @野蛮生长To 三维组由毛毛，小睿，TOTO 组成。": "爆炒毛毛、R_Ray、野蛮生长To",
    "罗小黑小黑店": "罗小黑的小黑店",
    "_知更鸟_": "知更鸟",
    "猫渣_": "猫渣",
    "COMIPLUS-OFFICIAL": "COMIPLUS_OFFICIAL"
  };
  function normalizeAuthorKey(s) {
    return String(s == null ? "" : s).trim().replace(/^@+/, "").toLowerCase();
  }
  var imageAuthorKeys = null;
  /* 本体の snsHandleAuthorKeys と同じ（オーナー指示 2026-12-29、
     仕様「画像表示ゲート（再発防止）」）: マスター自身の SNS URL
     から引けるハンドルを投稿者キーに加える。投稿者がハンドル
     表記（@heicat_movie_jp 等）でも公式／スタッフと判定する
     ため。数値だけの ID（Weibo の /u/<uid> 等）は名前として
     扱わない。 */
  function snsHandleKeys(url) {
    if (!url) return [];
    var u;
    try { u = new URL(url); } catch (e) { return []; }
    var host = u.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
    var seg = u.pathname.split("/").filter(function (s) { return s !== ""; });
    var first = seg[0];
    if (!first) return [];
    if (host === "x.com" || host === "twitter.com") {
      if (/^(home|explore|search|intent|share|i|hashtag)$/i.test(first)) return [];
      var k1 = normalizeAuthorKey(first);
      return k1 ? [k1] : [];
    }
    if (host.slice(-("youtube.com".length)) === "youtube.com") {
      if (first.charAt(0) !== "@") return [];
      var k2 = normalizeAuthorKey(first);
      return k2 ? [k2] : [];
    }
    if (host.slice(-("weibo.com".length)) === "weibo.com" || host.slice(-("weibo.cn".length)) === "weibo.cn") {
      if (first === "u" || first === "profile" || /^\d+$/.test(first)) return [];
      var k3 = normalizeAuthorKey(first);
      return k3 ? [k3] : [];
    }
    return [];
  }
  function buildImageAuthorKeys() {
    if (imageAuthorKeys) return imageAuthorKeys;
    var keys = {};
    var add = function (v) {
      if (!v) return;
      String(v).split(/[/、,，]/).forEach(function (part) {
        var k = normalizeAuthorKey(part);
        if (k) keys[k] = 1;
      });
    };
    var addHandle = function (url) {
      snsHandleKeys(url).forEach(function (k) { keys[k] = 1; });
    };
    staff.forEach(function (s) {
      add(s.name); add(s.alias);
      addHandle(s.twitterUrl); addHandle(s.weiboUrl);
    });
    accounts.forEach(function (a) {
      String(a.name || "").split(/[/、,，]/).forEach(function (part) {
        var k = normalizeAuthorKey(part);
        if (k) keys[k] = 1;
        if (part.trim() === "电影罗小黑战记") keys[normalizeAuthorKey("电影罗小黑战记2")] = 1;
      });
      addHandle(a.twitterUrl); addHandle(a.youtubeUrl); addHandle(a.weiboUrl);
    });
    imageAuthorKeys = keys;
    return keys;
  }
  function materialImageAllowed(m) {
    /* 本体の materialRowImageAllowed と同じ例外（オーナー指示
       2026-12-27）: 申請情報の資料と書誌（本・設定資料集）の
       資料は、投稿者が公式アカウント／スタッフでなくても画像を
       表示する。申請情報の画像は申請記録そのもの、書誌の画像は
       本の表紙そのもので、投稿者は出版社・雑誌・書店か未設定に
       なるため、投稿者ルールだけでは全件落ちてしまう（本体側で
       例外化済みだったが書き出し側に無く、公開版で画像が消えて
       いた）。 */
    var types = m.types || [];
    if (types.indexOf("申請情報") >= 0 || types.indexOf("本") >= 0 || types.indexOf("設定資料集") >= 0) return true;
    /* アニメイト通販の例外も本体と同じ（2026-12-28） */
    if (m.author === "アニメイト通販") return true;
    /* Cotti Coffee の例外も本体と同じ（オーナー指示 2026-12-29:
       コラボ先ブランドの告知画像はそのイベント記録そのもの） */
    if (m.author === "Cotti Coffee 库迪咖啡") return true;
    /* 本体 materialRowImageAllowed の後発の例外も同じにそろえる
       （2026-12-31〜2027-01-01に本体へ追加された分が静的版に無く、
       ゲート判定がずれたままだった — 2027-01-01 parity fix。
       仕様「画像表示ゲート（再発防止）」: 例外は全表示経路で
       同じに適用する。これらが無いと、該当資料は本体では画像が
       あるのに静的版では「画像なし」として扱われ、キャラクター
       詳細の AType 出し分け等も本体と食い違う） */
    if (m.author === "SIMONTOYS") return true;
    if (m.author === "VIRJOY唯洁雅纸巾") return true;
    if (m.author === "vivo") return true;
    if (m.author === "青木国漫正品商城") return true;
    if (m.author === "BilibiliGoods旗舰店") return true;
    /* ComeFor の例外も本体と同じ（オーナー指示 2027-01-01:
       イベント主催者の告知画像はそのイベント記録そのもの） */
    if (m.author === "ComeFor_") return true;
    /* MILKANA 百吉福烘焙旗舰店・COMIPLUS の例外も本体と同じ
       （オーナー指示 2027-01-01: 店舗・メーカー自身の商品画像は
       そのグッズ記録そのもの） */
    if (m.author === "MILKANA 百吉福烘焙旗舰店") return true;
    if (m.author === "COMIPLUS") return true;
    /* 梦幻西游手游 の例外も本体と同じ（オーナー指示 2027-01-01:
       コラボ先ゲームの告知画像はそのゲームコラボ記録そのもの） */
    if (m.author === "梦幻西游手游") return true;
    /* リポスト元の投稿者で判定する（本体 materialRowImageAllowed
       と同じ、オーナー指示 2027-01-01: 「公式アカウントがリポスト
       してコメントしている投稿で、リポスト元の投稿が、スタッフが
       投稿していなければ、その画像は削除する」）: 引用元を持つ
       資料が表示する画像は元の投稿の画像なので、リポストした
       アカウントではなくリポスト元の投稿者を、投稿者と同じ照合
       （公式アカウント／スタッフ）で判定する。リポスト元の投稿者
       が記録されていない場合も表示しない。 */
    if (m.quoteAuthor || m.quoteDate || m.quoteText || m.quoteUrl) {
      return authorKeyAllowed(m.quoteAuthor);
    }
    return authorKeyAllowed(m.author);
  }
  /* 投稿者文字列だけの照合（本体の materialImageAllowed と同じ） */
  function authorKeyAllowed(author) {
    if (!author) return false;
    var keys = buildImageAuthorKeys();
    var unified = AUTHOR_UNIFICATION[author] || author;
    if (keys[normalizeAuthorKey(unified)]) return true;
    if (String(unified).split(/[/、,，]/).some(function (part) {
      return !!keys[normalizeAuthorKey(part)];
    })) return true;
    /* 本体と同じく複合表記は @ でも分割して照合する
       （孙呱@Guagua_Sun のような「名前@ハンドル」形式、
       2026-12-29） */
    return String(unified).split("@").some(function (part) {
      return part !== "" && !!keys[normalizeAuthorKey(part)];
    });
  }
  /* ゲートを通った場合だけ画像 URL を返す（本体の summary と同じ） */
  function gatedImageUrl(m) {
    return materialImageAllowed(m) ? (m.imageUrl || null) : null;
  }
  /* ファンサイト URL の表示ゲート（本体の hideFanSiteUrl と同じ）:
     拾言録・罗小黑百科・萌娘百科・atwiki へのリンクは表示しない */
  var FAN_SITE_HOSTS = ["20110317.xyz", "luoxiaohei.huijiwiki.com", "zh.moegirl.org.cn", "moegirl.org.cn", "w.atwiki.jp", "atwiki.jp"];
  function visibleUrl(u) {
    if (!u) return null;
    try {
      var host = new URL(u).hostname.toLowerCase();
      for (var i = 0; i < FAN_SITE_HOSTS.length; i++) {
        if (host === FAN_SITE_HOSTS[i] || host.slice(-(FAN_SITE_HOSTS[i].length + 1)) === "." + FAN_SITE_HOSTS[i]) return null;
      }
    } catch (e) { /* URL として解釈できない値はそのまま通す */ }
    return u;
  }
  /* 本体の GoodsTile と同じ: 帯は左寄せでタイトル＋キャラ/絵師行 */
  function goodsTile(m, from) {
    var title = cleanXTitle(m.title);
    var img = gatedImageUrl(m);
    var inner = img
      ? imgTag(img, title, "", "glyph")
      : '<span class="glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>";
    var band = '<span class="band">' + esc(title);
    if (m.charaNames && m.charaNames.length) band += '<span class="sub">キャラ：' + esc(m.charaNames.join("、")) + "</span>";
    if (m.illustrator) band += '<span class="sub">絵師：' + esc(m.illustrator) + "</span>";
    band += "</span>";
    return '<a class="mat-tile goods" href="#/material/' + encodeURIComponent(m.id) + (from ? "?from=" + from : "") + '" aria-label="グッズ「' + esc(title) + '」を開く">' + inner + band + "</a>";
  }
  function tileGrid(items, goods, from) {
    return '<div class="tile-grid">' + items.map(function (m) { return goods ? goodsTile(m, from) : matTile(m); }).join("") + "</div>";
  }
  /* #罗小黑战记的作者们# の統一表示（本体の AuthorsPostList と
     同じ。オーナー指示 2026-12-30: スタッフのページの全てから
     表示する仕様を HMCH のスタッフから表示している仕様で
     統一する）: 投稿日 → 100×100 画像（下端にタイトル帯）の
     み。ギャラリーのタイルでは画像の枠外（下）にテキストを
     表示しない（オーナー指示 2026-12-30。当日朝の「翻訳を
     直接表示」はギャラリー表示について supersede。翻訳は
     資料ページで表示）。スタッフ詳細と劇場版 Staff タブの
     両方がこの1つのヘルパーで描く。 */
  function authorsListHtml(items) {
    return '<div class="authors-list">' + items.map(function (m) {
      var title = cleanXTitle(m.title);
      var img = gatedImageUrl(m);
      return '<div class="authors-item">' +
        (m.postedAt ? '<p class="authors-date">' + esc(fmtDateJp(m.postedAt)) + "</p>" : "") +
        '<a class="authors-img" href="#/material/' + encodeURIComponent(m.id) + '" aria-label="資料 ' + esc(title) + ' のページを開く">' +
        (img ? imgTag(img, title, "", "glyph") : '<span class="glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>") +
        '<span class="authors-band">' + esc(title) + "</span></a>" +
        "</div>";
    }).join("") + "</div>";
  }
  /* グッズお知らせのタイル（本体のお知らせ一覧と同じ: AType
     タイルの帯にタイトルと投稿日） */
  function noticeTile(m) {
    var title = cleanXTitle(m.title);
    var img = gatedImageUrl(m);
    var inner = img
      ? imgTag(img, title, "", "glyph")
      : '<span class="glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>";
    var band = '<span class="band">' + esc(title);
    if (m.postedAt) band += '<span class="sub">' + esc(fmtDate(m.postedAt)) + "</span>";
    band += "</span>";
    return '<a class="mat-tile goods" href="#/material/' + encodeURIComponent(m.id) + '" aria-label="お知らせ「' + esc(title) + '」を開く">' + inner + band + "</a>";
  }
  /* 本体の hostLabel と同じ */
  function hostLabelOf(url) {
    try {
      var h = new URL(url).hostname.replace(/^www\.|^m\./, "");
      if (h.indexOf("weibo") >= 0) return "Weibo";
      if (h === "x.com" || h.indexOf("twitter") >= 0) return "X (Twitter)";
      if (h.indexOf("bilibili") >= 0) return "bilibili";
      if (h.indexOf("xiaohongshu") >= 0 || h.indexOf("xhslink") >= 0 || h.indexOf("rednote") >= 0) return "小紅書";
      if (h.indexOf("youtube") >= 0) return "YouTube";
      if (h.indexOf("instagram") >= 0) return "Instagram";
      return h;
    } catch (e) { return "リンク"; }
  }
  /* 本体の primarySource と同じ（ファンサイト URL は本体の
     summary で既に落とされているので、ここでも先に落とす） */
  function primarySourceOf(m) {
    return visibleUrl(m.weiboUrl) || visibleUrl(m.twitterUrl) || visibleUrl(m.url) || null;
  }
  /* 本体の materialAlt と同じ: 出典は alt の中だけに置く */
  function materialAltOf(m) {
    var title = cleanXTitle(m.title);
    var src = primarySourceOf(m);
    if (!src) return title;
    return title + "（出典：" + hostLabelOf(src) + " " + src + "）";
  }
  /* 本体の stripRepostQuote と同じ: 旧形式の「リポスト元：…」
     ブロックと BIU 収集注記を本文から外す */
  function stripRepostQuoteText(note) {
    if (note == null) return null;
    var body = String(note).replace(/\n*\n?（Weibo @比丢BIU の投稿・[^）]*から登録）\s*$/, "");
    var mm = /(?:^|\n)リポスト元：/.exec(body);
    if (mm) {
      var marker = mm.index + (mm[0].charAt(0) === "\n" ? 1 : 0);
      body = body.slice(0, marker).replace(/\s+$/, "");
    }
    var text = body.trim();
    return text || null;
  }
  /* 本体の stripXProvenance と同じ */
  function stripXProvenanceText(note) {
    return String(note)
      .replace(/^X（@Arrrrrrrr7）の投稿から整理した/, "")
      .replace(/^X（@Arrrrrrrr7）の投稿[:：]\s*/, "")
      .replace(/^X（@Arrrrrrrr7）が/, "")
      .replace(/^X（@Arrrrrrrr7）の/, "")
      .replace(/出典[:：]\s*X\s*@Arrrrrrrr7[^。]*。?\s*$/, "")
      .trim();
  }
  /* 本体の MaterialText と同じ: 【…】だけの行はサブタイトル
     見出しにし、残りは段落として改行を保って表示する */
  function materialTextHtml(text) {
    var blocks = [], subtitle = null, bodyLines = [];
    var flush = function () {
      var body = bodyLines.join("\n").trim();
      if (subtitle !== null || body) blocks.push({ subtitle: subtitle, body: body });
      bodyLines = [];
    };
    String(text).split("\n").forEach(function (line) {
      var mm = /^【([^】]{1,80})】$/.exec(line.trim());
      if (mm) { flush(); subtitle = mm[1]; }
      else bodyLines.push(line);
    });
    flush();
    if (!blocks.length) return "";
    return blocks.map(function (b, i) {
      return (b.subtitle !== null ? '<h3 class="mt-subtitle"' + (i > 0 ? ' style="margin-top:16px"' : "") + ">" + esc(b.subtitle) + "</h3>" : "") +
        (b.body ? '<p class="mt-body">' + esc(b.body) + "</p>" : "");
    }).join("");
  }
  /* 本体の SocialIconLinks と同じ丸アイコンリンク: リンク先
     サービス自身のブランドアイコン（BRAND_ICONS の SVG・
     ブランド色、14px）を丸ボタンの中に出す。Weibo は Weibo
     のアイコン、X は X のアイコン、小紅書は小紅書のアイコン。
     判定できないリンク先は本体と同じ Globe。
     グリフ文字（微・X・書などの1文字）での代用は不一致
     （2027-01-01 オーナー指摘: キャラクターの公式資料から
     開く詳細ページで「リンクのアイコンが無い。weibo の場合は
     weibo のアイコンを使用。x、小紅本も」。それまで
     snsLinksHtml だけがグリフ文字のままで、socialIconLinks
     （スタッフ行など）だけがブランドアイコンだった）。
     links: {label, url, icon?}（旧い glyph 指定は無視する）。
     BRAND_ICONS / brandGlyphSvg / brandIconForUrl はこの後ろ
     で定義されるが、呼ばれるのは描画時（読み込み完了後）
     だけなので問題ない。 */
  function snsLinksHtml(links) {
    var items = (links || []).filter(function (l) { return l.url; });
    if (!items.length) return "";
    return '<span class="sns-row">' + items.map(function (l) {
      return '<a class="sns-link" href="' + esc(l.url) + '" target="_blank" rel="noopener" title="' + esc(l.label) + '" aria-label="' + esc(l.label) + '">' + brandGlyphSvg(brandIconForUrl(l.url), 14) + "</a>";
    }).join("") + "</span>";
  }
  /* 本体の QuoteSourceBlock と同じ（サイドバーの項目） */
  function quoteBlockHtml(m) {
    if (!(m.quoteAuthor || m.quoteDate || m.quoteText || m.quoteUrl)) return "";
    var head = [m.quoteAuthor, m.quoteDate ? fmtDate(m.quoteDate) : null].filter(Boolean).join("・");
    var h = '<section class="side-box" aria-label="引用元"><h2>引用元</h2>';
    if (head) h += '<p class="quote-head">' + esc(head) + "</p>";
    if (m.quoteText) h += '<p class="quote-text">' + esc(m.quoteText) + "</p>";
    if (m.quoteTextJp && m.quoteTextJp !== m.quoteText) {
      h += '<h3 class="quote-jp-h">日本語訳</h3><p class="quote-text">' + esc(m.quoteTextJp) + "</p>";
    }
    var qUrl = visibleUrl(m.quoteUrl);
    if (qUrl) h += '<div style="margin-top:8px">' + snsLinksHtml([{ label: "引用元の投稿", url: qUrl, icon: BRAND_ICONS.weibo }]) + "</div>";
    return h + "</section>";
  }
  /* 本体の CreditsList と同じ: 連続する同じ役職をまとめ、
     名前はスタッフページへリンクする */
  function creditsHtml(m) {
    if (!m.credits || !m.credits.length) return "";
    var groups = [];
    m.credits.forEach(function (c) {
      var last = groups[groups.length - 1];
      if (last && last.role === c.role) last.names.push(c);
      else groups.push({ role: c.role, roleJp: c.roleJp, names: [c] });
    });
    return '<section class="detail-section"><h2>クレジット</h2><table class="field-table" style="margin-top:8px"><tbody>' +
      groups.map(function (g) {
        var names = g.names.map(function (n) {
          return n.staffId && staffById[n.staffId]
            ? '<a href="#/staff/' + encodeURIComponent(n.staffId) + '" style="color:var(--accent-ink);text-decoration:none">' + esc(n.name) + "</a>"
            : esc(n.name);
        }).join("、");
        return "<tr><th>" + esc(g.roleJp ? g.role + "（" + g.roleJp + "）" : g.role) + "</th><td>" + names + "</td></tr>";
      }).join("") + "</tbody></table></section>";
  }
  /* 本体の ContentRow と同じタイル: 角丸・枠線の正方形画像の
     下にタイトル（10px）、あれば 絵の時代 / 絵師 の行 */
  function crowTile(m) {
    var title = cleanXTitle(m.title);
    var inner = m.imageUrl
      ? imgTag(m.imageUrl, title, "", "glyph")
      : '<span class="glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>";
    var sub = "";
    if (m.pictureEra) sub += '<span class="crow-sub">絵の時代：' + esc(m.pictureEra) + "</span>";
    if (m.illustrator) sub += '<span class="crow-sub">絵師：' + esc(m.illustrator) + "</span>";
    return '<a class="crow-tile" href="#/material/' + encodeURIComponent(m.id) + '" aria-label="資料「' + esc(title) + '」を開く">' +
      inner + '<span class="crow-title">' + esc(title) + "</span>" + sub + "</a>";
  }
  function crowGrid(items) {
    return '<div class="tile-grid">' + items.map(crowTile).join("") + "</div>";
  }
  /* BType タイル（本体の CharacterCard と同じ形）: 正方形の顔画像が
     タイルいっぱいに広がり、中国語名は画像の下に置く。画像の上に
     名前を重ねない（本体仕様、2026-12-15）。読み・日本名は詳細
     ページだけに置き、タイルには出さない。 */
  function charaTile(c) {
    /* BType タイルの名前は主名のみ（本体の CharacterCard と同じ。
       生の name は複合表記「葵纸,紫发萝莉」等をそのまま出して
       しまうため charDisplayName を使う — 2027-01-01 parity fix） */
    var display = charDisplayName(c);
    return '<a class="chara-tile" href="#/character/' + encodeURIComponent(c.id) + '" aria-label="' + esc(display) + 'の詳細を開く">' +
      '<span class="frame">' + (c.imageUrl ? imgTag(c.imageUrl, display, "", "glyph") : '<span class="glyph" aria-hidden="true">' + esc(glyphChar(display)) + "</span>") + "</span>" +
      '<span class="cname">' + esc(maskHiddenNames(display)) + "</span></a>";
  }
  function sectionTitle(t, count) {
    return '<h2 class="section-title">' + esc(t) +
      (count != null ? '<span class="st-count">' + esc(count) + "</span>" : "") +
      '</h2><div class="ink-rule"></div>';
  }
  function backLink(href, label) {
    return '<a class="back-link" href="' + href + '">← ' + esc(label) + "</a>";
  }
  function topBack() { return backLink("#/", "トップへ"); }
  /* 本体の CategoryChip と同じ色決定（ui.tsx の CATEGORY_COLORS）:
     ラベルをコードポイント単位で走査するハッシュで8色から選ぶ */
  function chip(label) {
    var h = 0;
    var s = String(label);
    for (var i = 0; i < s.length; i++) {
      var cp = s.codePointAt(i);
      h = (h * 31 + (cp || 0)) >>> 0;
      if (cp > 0xffff) i++;
    }
    return '<span class="chip cat-' + (h % 8) + '">' + esc(label) + "</span>";
  }
  function linkChips(links) {
    if (!links || !links.length) return "";
    return '<div class="link-row">' + links.filter(function (l) { return l.url; }).map(function (l) {
      return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + "</a>";
    }).join("") + "</div>";
  }
  /* 本体のセグメントピルバー（SegmentedTabBar / SubTabBar） */
  function segBar(tabs, active, ariaLabel, attr) {
    if (tabs.length <= 1) return "";
    return '<div class="seg-bar" role="group" aria-label="' + esc(ariaLabel) + '">' + tabs.map(function (t) {
      return '<button type="button" ' + attr + '="' + esc(t.key) + '" aria-pressed="' + (t.key === active ? "true" : "false") + '">' + (t.icon || "") + esc(t.label) + "</button>";
    }).join("") + "</div>";
  }
  function bindSegBar(root, attr, onPick) {
    root.querySelectorAll("[" + attr + "]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        root.querySelectorAll("[" + attr + "]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        onPick(btn.getAttribute(attr));
      });
    });
  }
  function fieldRow(label, value) {
    if (value == null || String(value).trim() === "") return "";
    return "<tr><th>" + esc(label) + "</th><td>" + esc(value) + "</td></tr>";
  }
  /* 国別見出し（本体の CountryHeading と同じ: 旗＋国名＋件数） */
  function countryHeading(country, count, small) {
    return '<h3 class="country-head" style="' + (small ? "font-size:14px;" : "") + '"><span aria-hidden="true">' +
      (country === "jp" ? "🇯🇵" : "🇨🇳") + "</span>" + (country === "jp" ? "日本" : "中国") +
      (count != null ? '<span class="ccount">' + count + "件</span>" : "") + "</h3>";
  }
  /* 本体の materialCountry と同じ判定 */
  function materialCountry(m) {
    if (m.types.indexOf("日本") >= 0) return "jp";
    if (/[ぁ-んァ-ヶ]/.test(m.title)) return "jp";
    if (m.url && /(\.jp|sofmap|newotani)/i.test(m.url)) return "jp";
    return "cn";
  }
  function splitByCountry(items) {
    var cn = items.filter(function (m) { return materialCountry(m) === "cn"; });
    var jp = items.filter(function (m) { return materialCountry(m) === "jp"; });
    var out = [];
    if (cn.length) out.push({ country: "cn", items: cn });
    if (jp.length) out.push({ country: "jp", items: jp });
    return out;
  }
  /* 本体の groupMaterialsByYear と同じ（表示年＝投稿年→発売年） */
  function materialYearOf(m) {
    var d = m.postedAt || m.releaseAt;
    if (!d) return null;
    var y = Number(String(d).slice(0, 4));
    return isFinite(y) && y > 0 ? y : null;
  }
  function groupMaterialsByYear(items, order) {
    var map = {}, keys = [];
    items.forEach(function (m) {
      var y = materialYearOf(m);
      var k = y == null ? "" : String(y);
      if (!map[k]) { map[k] = []; keys.push(k); }
      map[k].push(m);
    });
    keys.sort(function (a, b) {
      if (order === "oldest") {
        if (a === "") return 1;
        if (b === "") return -1;
        return Number(a) - Number(b);
      }
      return Number(b || 0) - Number(a || 0);
    });
    return keys.map(function (k) {
      return { year: k === "" ? null : Number(k), items: map[k] };
    });
  }
  /* 年グループの見出し＋タイル群（本体の年別表示と同じ体裁） */
  function yearGroupsHtml(items, tileFn, order) {
    return groupMaterialsByYear(items, order).map(function (g) {
      return '<h3 class="group-title">' + (g.year == null ? "年不明" : g.year + "年") +
        ' <span class="group-count" style="font-size:13px;color:var(--dim);font-weight:400">' + g.items.length + "件</span></h3>" +
        '<div class="tile-grid">' + g.items.map(tileFn).join("") + "</div>";
    }).join("");
  }
  function byDateTitle(a, b) {
    var da = a.postedAt || a.releaseAt || "", db = b.postedAt || b.releaseAt || "";
    if (da !== db) return da < db ? 1 : -1;
    return String(a.title).localeCompare(String(b.title));
  }

  /* ---------------- 二十四節気・Future ---------------- */
  var SOLAR_TERM_DATES = [
    ["小寒", 1, 5.4055], ["大寒", 1, 20.12], ["立春", 2, 3.87], ["雨水", 2, 18.73],
    ["驚蟄", 3, 5.63], ["春分", 3, 20.646], ["清明", 4, 4.81], ["穀雨", 4, 20.1],
    ["立夏", 5, 5.52], ["小満", 5, 21.04], ["芒種", 6, 5.678], ["夏至", 6, 21.37],
    ["小暑", 7, 7.108], ["大暑", 7, 22.83], ["立秋", 8, 7.5], ["処暑", 8, 23.13],
    ["白露", 9, 7.646], ["秋分", 9, 23.042], ["寒露", 10, 8.318], ["霜降", 10, 23.438],
    ["立冬", 11, 7.438], ["小雪", 11, 22.36], ["大雪", 12, 7.18], ["冬至", 12, 21.94]
  ];
  function solarTermDay(year, c) {
    var y = year % 100;
    return Math.floor(y * 0.2422 + c) - Math.floor((y - 1) / 4);
  }
  var SEASON_EVENTS = [
    { label: "元旦", month: 1, day: 1, re: /元旦|新年/ },
    { label: "バレンタイン", month: 2, day: 14, re: /バレンタイン|情人节|情人節/ },
    { label: "メーデー", month: 5, day: 1, re: /五一|メーデー|劳动节|勞動節/ },
    { label: "子どもの日", month: 6, day: 1, re: /六一|子どもの日|儿童节|兒童節/ },
    { label: "国慶節", month: 10, day: 1, re: /国慶節|国庆节|国庆|國慶/ },
    { label: "ハロウィン", month: 10, day: 31, re: /ハロウィン|万圣节|萬聖節/ },
    { label: "クリスマス", month: 12, day: 25, re: /クリスマス|圣诞|聖誕|Christmas/i }
  ];
  var SOLAR_TERMS = ["立春", "雨水", "驚蟄", "春分", "清明", "穀雨", "立夏", "小満", "芒種", "夏至", "小暑", "大暑", "立秋", "処暑", "白露", "秋分", "寒露", "霜降", "立冬", "小雪", "大雪", "冬至", "小寒", "大寒"];
  var TERM_VARIANTS = { "惊蛰": "驚蟄", "启蛰": "驚蟄", "啓蟄": "驚蟄", "处暑": "処暑", "芒种": "芒種", "小满": "小満", "谷雨": "穀雨" };
  function seasonTermOf(m) {
    var cleaned = m.title.replace(/[〜~～ー・\s]/g, "");
    var title = TERM_VARIANTS[cleaned] || cleaned;
    if (SOLAR_TERMS.indexOf(title) >= 0) return title;
    for (var i = 0; i < SOLAR_TERMS.length; i++) if (title.indexOf(SOLAR_TERMS[i]) >= 0) return SOLAR_TERMS[i];
    for (var v in TERM_VARIANTS) if (title.indexOf(v) >= 0) return TERM_VARIANTS[v];
    return null;
  }
  function periodStart(period) {
    if (!period) return null;
    var jp = period.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
    if (jp) return jp[1] + "-" + pad2(+jp[2]) + "-" + pad2(+jp[3]);
    var iso = period.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (iso) return iso[1] + "-" + pad2(+iso[2]) + "-" + pad2(+iso[3]);
    return null;
  }
  function futureEntries() {
    var today = todayStr();
    var now = new Date();
    var thisYear = now.getFullYear();
    var until = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
    var untilStr = until.getFullYear() + "-" + pad2(until.getMonth() + 1) + "-" + pad2(until.getDate());
    var entries = [];
    // 資料の選定は本体サーバー（getOverview）の規則そのまま
    // （オーナー指示、2026-12-31）: Future 日は発売日・期間の初日
    // （上映・開催の開始日）・投稿日のうち窓の中にある最も早い
    // 未来の日付（本体の futureDateOfMaterial と同じ）。その上で
    // 日付順（同日は投稿日・タイトルの昇順）に並べ、1イベント
    // 1行にまとめる: 関連グループ（linkGroup）が同じ投稿同士、
    // または Future 日とタイトルが同じ投稿同士は、最初の告知
    // だけを残す。本体の mergedUpcoming と同じ（上限12件）。
    // この重複除去が静的版に無かったため、Cotti Coffee の続報が
    // Future に何行も並んだ（2026-12-31 の指摘）。選定規則を
    // 変えるときは本体 getOverview と同時に変えること。
    var cands = [];
    materials.forEach(function (m) {
      var d = null;
      [m.releaseAt, periodStart(m.period), m.postedAt].forEach(function (c) {
        if (c && c > today && c <= untilStr && (d === null || c < d)) d = c;
      });
      if (d) cands.push({ m: m, date: d });
    });
    cands.sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 :
        String(a.m.postedAt || "") < String(b.m.postedAt || "") ? -1 :
        String(a.m.postedAt || "") > String(b.m.postedAt || "") ? 1 :
        String(a.m.title) < String(b.m.title) ? -1 :
        String(a.m.title) > String(b.m.title) ? 1 : 0;
    });
    var seenFutureKeys = {};
    cands = cands.filter(function (c) {
      var key = (c.m.linkGroup && String(c.m.linkGroup).trim()) || (c.date + "|" + c.m.title);
      if (seenFutureKeys[key]) return false;
      seenFutureKeys[key] = true;
      return true;
    }).slice(0, 12);
    cands.forEach(function (c) {
      entries.push({ date: c.date, title: cleanXTitle(c.m.title), material: c.m, kind: "material" });
    });
    [thisYear, thisYear + 1].forEach(function (year) {
      SOLAR_TERM_DATES.forEach(function (t) {
        var d = year + "-" + pad2(t[1]) + "-" + pad2(solarTermDay(year, t[2]));
        if (d > today) entries.push({ date: d, title: t[0], material: null, kind: "term" });
      });
    });
    var seasonHay = materials.filter(function (m) { return m.types.indexOf("季節絵") >= 0; })
      .map(function (m) { return m.title + " " + m.categories.join(" "); });
    SEASON_EVENTS.forEach(function (ev) {
      var found = seasonHay.some(function (h) {
        if (ev.label === "元旦" && /春節|春节|新春/.test(h)) return false;
        return ev.re.test(h);
      });
      if (!found) return;
      var d = thisYear + "-" + pad2(ev.month) + "-" + pad2(ev.day);
      if (d <= today) d = (thisYear + 1) + "-" + pad2(ev.month) + "-" + pad2(ev.day);
      entries.push({ date: d, title: ev.label, material: null, kind: "season" });
    });
    entries.sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.kind === b.kind ? 0 : a.kind === "material" ? -1 : 1);
    });
    return entries.slice(0, 5);
  }
  function futureBgSrc() {
    // 本体の Future 背景と同じロジック（オーナー指示、2026-12-27）:
    // 候補は本体と同じプール（節気絵・季節絵を本体の並び順で
    // それぞれ先頭200件＝本体の listMaterials の limit）、画像は
    // 本体の materialImage と同じく blob コピー（blobImage）を
    // 優先し、投稿者は罗小黑CAT（公式）のみ。季節の判定は
    // 前・現・次の節気と、45日以内に来る季節行事。
    var isCat = function (m) { return String(m.author || "").trim().replace(/^@+/, "") === "罗小黑CAT"; };
    var dispImg = function (m) { return m.blobImage || m.imageUrl || null; };
    var jieqiPool = materials.filter(function (m) { return m.types.indexOf("節気絵") >= 0; }).slice(0, 200);
    var seasonalPool = materials.filter(function (m) { return m.types.indexOf("季節絵") >= 0; }).slice(0, 200);
    var now = new Date();
    var thisYear = now.getFullYear();
    var today = todayStr();
    var dated = [];
    [thisYear - 1, thisYear, thisYear + 1].forEach(function (year) {
      SOLAR_TERM_DATES.forEach(function (t) {
        dated.push({ date: year + "-" + pad2(t[1]) + "-" + pad2(solarTermDay(year, t[2])), name: t[0] });
      });
    });
    dated.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var idx = -1;
    dated.forEach(function (d, i) { if (d.date <= today) idx = i; });
    var seasonTerms = {};
    [dated[idx - 1], dated[idx], dated[idx + 1]].forEach(function (d) { if (d) seasonTerms[d.name] = true; });
    var cands = [];
    jieqiPool.forEach(function (m) {
      if (!dispImg(m) || !isCat(m)) return;
      var term = seasonTermOf(m);
      if (term && seasonTerms[term]) cands.push(m);
    });
    var todayMs = new Date(today + "T00:00:00").getTime();
    SEASON_EVENTS.forEach(function (ev) {
      var until = null;
      [thisYear, thisYear + 1].forEach(function (year) {
        var ms = new Date(year + "-" + pad2(ev.month) + "-" + pad2(ev.day) + "T00:00:00").getTime();
        var diff = ms - todayMs;
        if (diff >= 0 && (until === null || diff < until)) until = diff;
      });
      if (until === null || until > 45 * 24 * 60 * 60 * 1000) return;
      seasonalPool.forEach(function (m) {
        if (!dispImg(m) || !isCat(m)) return;
        var hay = m.title + " " + m.categories.join(" ");
        if (ev.label === "元旦" && /春節|春节|新春/.test(hay)) return;
        if (ev.re.test(hay)) cands.push(m);
      });
    });
    if (!cands.length) return null;
    return dispImg(cands[Math.floor(Math.random() * cands.length)]);
  }

  /* ---------------- スタッフ判定（本体 staffTabOf と同じルール） ---------------- */
  var STAFF_STUDIO_ORGS = { "朝喜文创": 1, "柒幺柒文化": 1, "神在动漫": 1, "齐卜林文化": 1, "震雷文化": 1, "一泽映画": 1 };
  var STAFF_DUBBING_ORGS = { "北斗企鹅": 1, "藤韵文化": 1 };
  var STAFF_MUSIC_ORGS = { "音": 1, "幻想音乐动漫": 1 };
  var STAFF_ORG_ONLY_NAMES = { "幻想音乐动漫": 1, "Imagica EMS": 1, "RMB STUDIO": 1 };
  function isOrgOnlyName(name) {
    return !!STAFF_ORG_ONLY_NAMES[name] ||
      /有限公司$/.test(name) || /乐团$/.test(name) || /工作室$/.test(name) ||
      name.indexOf("co.,ltd.") >= 0;
  }
  function staffTabOf(s) {
    var org = String(s.org || "").trim();
    if (org === "HMCH") return "hmch";
    if (STAFF_STUDIO_ORGS[s.name]) return "studio";
    if (org === "声優" ||
        s.roles.some(function (r) { return r === "声優" || r === "配音"; }) ||
        (STAFF_DUBBING_ORGS[org] && String(s.chara || "").trim() !== "")) return "voice";
    if (STAFF_MUSIC_ORGS[org] ||
        s.roles.some(function (r) { return r === "歌手" || r === "音楽" || r === "音效"; })) return "music";
    if (STAFF_STUDIO_ORGS[org]) return "studio";
    return "other";
  }
  /* 本体の isOrgRow と同じ: その行自体が組織である行 */
  function isOrgRow(s, orgValues) {
    return isOrgOnlyName(s.name) || !!orgValues[s.name] ||
      !!STAFF_STUDIO_ORGS[s.name] || s.name === "北斗企鹅工作室";
  }
  /* 本体の staffAvatar と同じ: MTJJ（木头）のアイコンは
     オーナーが送った画像（アカウントアイコンの MTJJ木头 と
     同じファイル）が落書きアイコンより優先する */
  function staffAvatar(s) {
    var nameKey = String(s.name || "").trim().toLowerCase();
    if (nameKey === "mtjj" || nameKey === "mtjj木头" ||
        (String(s.name || "").trim() === "木头" &&
         String(s.alias || "").toLowerCase().indexOf("mtjj") >= 0)) {
      var ownerIcon = (D.accountIcons || {})["MTJJ木头"];
      if (ownerIcon) return ownerIcon;
    }
    var icons = D.staffIcons || {};
    var cands = [s.name].concat(String(s.alias || "").split(/[/、,，]/));
    for (var i = 0; i < cands.length; i++) {
      var key = String(cands[i] || "").trim().replace(/^@+/, "").toLowerCase();
      if (key && icons[key]) return icons[key];
    }
    return s.imageUrl;
  }
  function authorKeys(author) {
    return String(author || "").split(/[/、,，]/).map(function (p) {
      return p.trim().replace(/^@+/, "").toLowerCase();
    }).filter(Boolean);
  }
  function weiboUid(url) {
    if (!url) return null;
    var m = /weibo\.(?:com|cn)\/(?:u\/|profile\/)?(\d{6,})/.exec(url);
    return m ? m[1] : null;
  }
  /* 本体の normalizeHandle と同じ: 前後の装飾（空白・-・_・・）
     を落とし、@ を外して小文字化する */
  function normalizeHandle(raw) {
    return String(raw == null ? "" : raw)
      .trim()
      .replace(/^@+/, "")
      .toLowerCase()
      .replace(/^[\s\-_・]+|[\s\-_・]+$/g, "");
  }
  /* 本体の staffSpellings と同じ: 氏名・別名の各部を
     normalizeHandle した綴りの列（1文字の綴りも含む） */
  function staffSpellings(s) {
    var out = [];
    [s.name, s.alias || ""].forEach(function (raw) {
      String(raw).split(/[/、,，]/).forEach(function (part) {
        var p = normalizeHandle(part);
        if (p.length >= 1 && out.indexOf(p) < 0) out.push(p);
      });
    });
    return out;
  }
  /* 本体の authorsNameValueMatches と同じ: 正規化した完全一致、
     または2つの綴りの連結（「MTJJ木头」= MTJJ + 木头） */
  function authorsNameValueMatches(raw, s) {
    var t = normalizeHandle(raw);
    if (!t) return false;
    var sp = staffSpellings(s);
    if (sp.indexOf(t) >= 0) return true;
    return sp.some(function (a) {
      return sp.some(function (b) { return a !== b && a + b === t; });
    });
  }
  function authorsTitleMatches(m, s) {
    return authorsNameValueMatches(m.title, s);
  }
  /* 本体の authorsStaffMatches と同じ: スタッフ欄の全体と
     各部（、区切り）のどちらかが名前値に一致すればよい */
  function authorsStaffMatches(m, s) {
    if (!m.staffName) return false;
    if (authorsNameValueMatches(m.staffName, s)) return true;
    return String(m.staffName).split(/[/、,，]/).some(function (part) {
      return authorsNameValueMatches(part, s);
    });
  }
  function authorsNameMatches(m, s) {
    return authorsTitleMatches(m, s) || authorsStaffMatches(m, s);
  }
  /* 本体の authorsPostAbout と同じ: タイトルかスタッフ欄が
     名前を指す投稿か、グループ投稿（タイトルが誰も指さない）
     の本文で @メンションされている場合に、その人の紹介投稿。
     //@ のリポストチェーン内のメンションは数えない */
  function authorsPostAbout(m, s, titleClaimedByOther) {
    if (authorsNameMatches(m, s)) return true;
    if (titleClaimedByOther) return false;
    var sp = staffSpellings(s);
    if (!sp.length) return false;
    var note = String(m.textNote || "");
    var re = /@([^\s:@：,，、/。]+)/g, mm;
    while ((mm = re.exec(note)) !== null) {
      var handle = mm[1];
      if (!handle) continue;
      var idx = mm.index;
      if (idx > 0 && note.charAt(idx - 1) === "/") continue;
      if (sp.indexOf(normalizeHandle(handle)) >= 0) return true;
    }
    return false;
  }
  var staffKeys = {}, staffWeiboUids = {};
  staff.forEach(function (s) {
    [s.name, s.alias].forEach(function (v) {
      authorKeys(v).forEach(function (k) { staffKeys[k] = true; });
    });
    var handle = /(?:twitter\.com|x\.com)\/([^/?#]+)/.exec(s.twitterUrl || "");
    if (handle) staffKeys[handle[1].replace(/^@+/, "").toLowerCase()] = true;
    var uid = weiboUid(s.weiboUrl);
    if (uid) staffWeiboUids[uid] = true;
  });
  function isStaffFanart(m) {
    if (m.types.indexOf("FanArt") < 0) return false;
    if (authorKeys(m.author).some(function (k) { return staffKeys[k]; })) return true;
    var uid = weiboUid(m.weiboUrl) || weiboUid(m.url) || weiboUid(m.url2) || weiboUid(m.url3);
    return uid != null && !!staffWeiboUids[uid];
  }
  function accountDisplayName(a) {
    return a.name === "电影罗小黑战记" ? "电影罗小黑战记2" : a.name;
  }
  function accountIcon(a) {
    var icons = D.accountIcons || {};
    return icons[a.name] || icons[accountDisplayName(a)] || a.imageUrl;
  }

  var BRAND_ICONS = {
    x: { hex: "000000", path: "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" },
    weibo: { hex: "E6162D", path: "M10.098 20.323c-3.977.391-7.414-1.406-7.672-4.02-.259-2.609 2.759-5.047 6.74-5.441 3.979-.394 7.413 1.404 7.671 4.018.259 2.6-2.759 5.049-6.737 5.439l-.002.004zM9.05 17.219c-.384.616-1.208.884-1.829.602-.612-.279-.793-.991-.406-1.593.379-.595 1.176-.861 1.793-.601.622.263.82.972.442 1.592zm1.27-1.627c-.141.237-.449.353-.689.253-.236-.09-.313-.361-.177-.586.138-.227.436-.346.672-.24.239.09.315.36.18.601l.014-.028zm.176-2.719c-1.893-.493-4.033.45-4.857 2.118-.836 1.704-.026 3.591 1.886 4.21 1.983.64 4.318-.341 5.132-2.179.8-1.793-.201-3.642-2.161-4.149zm7.563-1.224c-.346-.105-.57-.18-.405-.615.375-.977.42-1.804 0-2.404-.781-1.112-2.915-1.053-5.364-.03 0 0-.766.331-.571-.271.376-1.217.315-2.224-.27-2.809-1.338-1.337-4.869.045-7.888 3.08C1.309 10.87 0 13.273 0 15.348c0 3.981 5.099 6.395 10.086 6.395 6.536 0 10.888-3.801 10.888-6.82 0-1.822-1.547-2.854-2.915-3.284v.01zm1.908-5.092c-.766-.856-1.908-1.187-2.96-.962-.436.09-.706.511-.616.932.09.42.511.691.932.602.511-.105 1.067.044 1.442.465.376.421.466.977.316 1.473-.136.406.089.856.51.992.405.119.857-.105.992-.512.33-1.021.12-2.178-.646-3.035l.03.045zm2.418-2.195c-1.576-1.757-3.905-2.419-6.054-1.968-.496.104-.812.587-.706 1.081.104.496.586.813 1.082.707 1.532-.331 3.185.15 4.296 1.383 1.112 1.246 1.429 2.943.947 4.416-.165.48.106 1.007.586 1.157.479.165.991-.104 1.157-.586.675-2.088.241-4.478-1.338-6.235l.03.045z" },
    youtube: { hex: "FF0000", path: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" },
    bilibili: { hex: "00A1D6", path: "M17.813 4.653h.854c1.51.054 2.769.578 3.773 1.574 1.004.995 1.524 2.249 1.56 3.76v7.36c-.036 1.51-.556 2.769-1.56 3.773s-2.262 1.524-3.773 1.56H5.333c-1.51-.036-2.769-.556-3.773-1.56S.036 18.858 0 17.347v-7.36c.036-1.511.556-2.765 1.56-3.76 1.004-.996 2.262-1.52 3.773-1.574h.774l-1.174-1.12a1.234 1.234 0 0 1-.373-.906c0-.356.124-.658.373-.907l.027-.027c.267-.249.573-.373.92-.373.347 0 .653.124.92.373L9.653 4.44c.071.071.134.142.187.213h4.267a.836.836 0 0 1 .16-.213l2.853-2.747c.267-.249.573-.373.92-.373.347 0 .662.151.929.4.267.249.391.551.391.907 0 .355-.124.657-.373.906zM5.333 7.24c-.746.018-1.373.276-1.88.773-.506.498-.769 1.13-.786 1.894v7.52c.017.764.28 1.395.786 1.893.507.498 1.134.756 1.88.773h13.334c.746-.017 1.373-.275 1.88-.773.506-.498.769-1.129.786-1.893v-7.52c-.017-.765-.28-1.396-.786-1.894-.507-.497-1.134-.755-1.88-.773zM8 11.107c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c0-.373.129-.689.386-.947.258-.257.574-.386.947-.386zm8 0c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c.017-.391.15-.711.4-.96.249-.249.56-.373.933-.373Z" },
    wechat: { hex: "07C160", path: "M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 0 0 .167-.054l1.903-1.114a.864.864 0 0 1 .717-.098 10.16 10.16 0 0 0 2.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348zM5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178A1.17 1.17 0 0 1 4.623 7.17c0-.651.52-1.18 1.162-1.18zm5.813 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178 1.17 1.17 0 0 1-1.162-1.178c0-.651.52-1.18 1.162-1.18zm5.34 2.867c-1.797-.052-3.746.512-5.28 1.786-1.72 1.428-2.687 3.72-1.78 6.22.942 2.453 3.666 4.229 6.884 4.229.826 0 1.622-.12 2.361-.336a.722.722 0 0 1 .598.082l1.584.926a.272.272 0 0 0 .14.047c.134 0 .24-.111.24-.247 0-.06-.023-.12-.038-.177l-.327-1.233a.582.582 0 0 1-.023-.156.49.49 0 0 1 .201-.398C23.024 18.48 24 16.82 24 14.98c0-3.21-2.931-5.837-6.656-6.088V8.89c-.135-.01-.27-.027-.407-.03zm-2.53 3.274c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.97-.982zm4.844 0c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.969-.982z" },
    xiaohongshu: { hex: "FF2442", path: "M22.405 9.879c.002.016.01.02.07.019h.725a.797.797 0 0 0 .78-.972.794.794 0 0 0-.884-.618.795.795 0 0 0-.692.794c0 .101-.002.666.001.777zm-11.509 4.808c-.203.001-1.353.004-1.685.003a2.528 2.528 0 0 1-.766-.126.025.025 0 0 0-.03.014L7.7 16.127a.025.025 0 0 0 .01.032c.111.06.336.124.495.124.66.01 1.32.002 1.981 0 .01 0 .02-.006.023-.015l.712-1.545a.025.025 0 0 0-.024-.036zM.477 9.91c-.071 0-.076.002-.076.01a.834.834 0 0 0-.01.08c-.027.397-.038.495-.234 3.06-.012.24-.034.389-.135.607-.026.057-.033.042.003.112.046.092.681 1.523.787 1.74.008.015.011.02.017.02.008 0 .033-.026.047-.044.147-.187.268-.391.371-.606.306-.635.44-1.325.486-1.706.014-.11.021-.22.03-.33l.204-2.616.022-.293c.003-.029 0-.033-.03-.034zm7.203 3.757a1.427 1.427 0 0 1-.135-.607c-.004-.084-.031-.39-.235-3.06a.443.443 0 0 0-.01-.082c-.004-.011-.052-.008-.076-.008h-1.48c-.03.001-.034.005-.03.034l.021.293c.076.982.153 1.964.233 2.946.05.4.186 1.085.487 1.706.103.215.223.419.37.606.015.018.037.051.048.049.02-.003.742-1.642.804-1.765.036-.07.03-.055.003-.112zm3.861-.913h-.872a.126.126 0 0 1-.116-.178l1.178-2.625a.025.025 0 0 0-.023-.035l-1.318-.003a.148.148 0 0 1-.135-.21l.876-1.954a.025.025 0 0 0-.023-.035h-1.56c-.01 0-.02.006-.024.015l-.926 2.068c-.085.169-.314.634-.399.938a.534.534 0 0 0-.02.191.46.46 0 0 0 .23.378.981.981 0 0 0 .46.119h.59c.041 0-.688 1.482-.834 1.972a.53.53 0 0 0-.023.172.465.465 0 0 0 .23.398c.15.092.342.12.475.12l1.66-.001c.01 0 .02-.006.023-.015l.575-1.28a.025.025 0 0 0-.024-.035zm-6.93-4.937H3.1a.032.032 0 0 0-.034.033c0 1.048-.01 2.795-.01 6.829 0 .288-.269.262-.28.262h-.74c-.04.001-.044.004-.04.047.001.037.465 1.064.555 1.263.01.02.03.033.051.033.157.003.767.009.938-.014.153-.02.3-.06.438-.132.3-.156.49-.419.595-.765.052-.172.075-.353.075-.533.002-2.33 0-4.66-.007-6.991a.032.032 0 0 0-.032-.032zm11.784 6.896c0-.014-.01-.021-.024-.022h-1.465c-.048-.001-.049-.002-.05-.049v-4.66c0-.072-.005-.07.07-.07h.863c.08 0 .075.004.075-.074V8.393c0-.082.006-.076-.08-.076h-3.5c-.064 0-.075-.006-.075.073v1.445c0 .083-.006.077.08.077h.854c.075 0 .07-.004.07.07v4.624c0 .095.008.084-.085.084-.37 0-1.11-.002-1.304 0-.048.001-.06.03-.06.03l-.697 1.519s-.014.025-.008.036c.006.01.013.008.058.008 1.748.003 3.495.002 5.243.002.03-.001.034-.006.035-.033v-1.539zm4.177-3.43c0 .013-.007.023-.02.024-.346.006-.692.004-1.037.004-.014-.002-.022-.01-.022-.024-.005-.434-.007-.869-.01-1.303 0-.072-.006-.071.07-.07l.733-.003c.041 0 .081.002.12.015.093.025.16.107.165.204.006.431.002 1.153.001 1.153zm2.67.244a1.953 1.953 0 0 0-.883-.222h-.18c-.04-.001-.04-.003-.042-.04V10.21c0-.132-.007-.263-.025-.394a1.823 1.823 0 0 0-.153-.53 1.533 1.533 0 0 0-.677-.71 2.167 2.167 0 0 0-1-.258c-.153-.003-.567 0-.72 0-.07 0-.068.004-.068-.065V7.76c0-.031-.01-.041-.046-.039H17.93s-.016 0-.023.007c-.006.006-.008.012-.008.023v.546c-.008.036-.057.015-.082.022h-.95c-.022.002-.028.008-.03.032v1.481c0 .09-.004.082.082.082h.913c.082 0 .072.128.072.128V11.19s.003.117-.06.117h-1.482c-.068 0-.06.082-.06.082v1.445s-.01.068.064.068h1.457c.082 0 .076-.006.076.079v3.225c0 .088-.007.081.082.081h1.43c.09 0 .082.007.082-.08v-3.27c0-.029.006-.035.033-.035l2.323-.003c.098 0 .191.02.28.061a.46.46 0 0 1 .274.407c.008.395.003.79.003 1.185 0 .259-.107.367-.33.367h-1.218c-.023.002-.029.008-.028.033.184.437.374.871.57 1.303a.045.045 0 0 0 .04.026c.17.005.34.002.51.003.15-.002.517.004.666-.01a2.03 2.03 0 0 0 .408-.075c.59-.18.975-.698.976-1.313v-1.981c0-.128-.01-.254-.034-.38 0 .078-.029-.641-.724-.998z" },
    tiktok: { hex: "000000", path: "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" },
    instagram: { hex: "FF0069", path: "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077" },
    pixiv: { hex: "0096FA", path: "M4.94 0A4.953 4.953 0 0 0 0 4.94v14.12A4.953 4.953 0 0 0 4.94 24h14.12A4.953 4.953 0 0 0 24 19.06c-.014 1.355 0-14.12 0-14.12A4.953 4.953 0 0 0 19.06 0Zm1.783 5.465h.904a.37.37 0 0 1 .31.17l.752 1.17a6.172 6.172 0 0 1 10.01 4.834 6.172 6.172 0 0 1-9.394 5.265v2.016a.37.37 0 0 1-.37.367H6.724a.37.37 0 0 1-.37-.367V5.834a.37.37 0 0 1 .37-.37m5.804 2.951a3.222 3.222 0 1 0-.002 6.443 3.222 3.222 0 0 0 .002-6.443" },
    baidu: { hex: "2932E1", path: "M9.154 0C7.71 0 6.54 1.658 6.54 3.707c0 2.051 1.171 3.71 2.615 3.71 1.446 0 2.614-1.659 2.614-3.71C11.768 1.658 10.6 0 9.154 0zm7.025.594C14.86.58 13.347 2.589 13.2 3.927c-.187 1.745.25 3.487 2.179 3.735 1.933.25 3.175-1.806 3.422-3.364.252-1.555-.995-3.364-2.362-3.674a1.218 1.218 0 0 0-.261-.03zM3.582 5.535a2.811 2.811 0 0 0-.156.008c-2.118.19-2.428 3.24-2.428 3.24-.287 1.41.686 4.425 3.297 3.864 2.617-.561 2.262-3.68 2.183-4.362-.125-1.018-1.292-2.773-2.896-2.75zm16.534 1.753c-2.308 0-2.617 2.119-2.617 3.616 0 1.43.121 3.425 2.988 3.362 2.867-.063 2.553-3.238 2.553-3.988 0-.745-.62-2.99-2.924-2.99zm-8.264 2.478c-1.424.014-2.708.925-3.323 1.947-1.118 1.868-2.863 3.05-3.112 3.363-.25.309-3.61 2.116-2.864 5.42.746 3.301 3.365 3.237 3.365 3.237s1.93.19 4.171-.31c2.24-.495 4.17.123 4.17.123s5.233 1.748 6.665-1.616c1.43-3.364-.808-5.109-.808-5.109s-2.99-2.306-4.736-4.798c-1.072-1.665-2.348-2.268-3.528-2.257zm-2.234 3.84l1.542.024v8.197H7.758c-1.47-.291-2.055-1.292-2.13-1.462-.072-.173-.488-.976-.268-2.343.635-2.049 2.447-2.196 2.447-2.196h1.81zm3.964 2.39v3.881c.096.413.612.488.612.488h1.614v-4.343h1.689v5.782h-3.915c-1.517-.39-1.59-1.465-1.59-1.465v-4.317zm-5.458 1.147c-.66.197-.978.708-1.05.928-.076.22-.247.78-.1 1.269.294 1.095 1.248 1.144 1.248 1.144h1.37v-3.34z" },
    taobao: { hex: "E94F20", path: "M21.3099 9.9008c.5285 0 .9584.4284.9584.9589 0 .5276-.4299.958-.9584.958-.5276 0-.9585-.4304-.9585-.958 0-.5305.4309-.959.9585-.959zm2.3899 3.0462h-10.408v-.9595h4.15V9.7591h-2.8869v-.768h2.8868v-.9234h-2.508v.2034h-1.6418V5.3733h1.6418v.3497c.4945-.0607 1.463-.1814 2.5175-.2956v-.8257h1.8522v.6408c.9249-.0807 1.753-.1312 2.211-.1112 1.489.0716 2.4449.2816 2.485 1.273.0356.989-1.4244 1.9043-1.4244 1.9043l-.4509-.4338v.1929h-2.8116v.9233h3.229v.768h-3.229v2.2285h4.3873v.9595zM21.5259 7.299l-.0115-.0115s1.3722-.7595.3427-1.272c-.8633-.43-5.5346.3056-6.9234.6257v.6578h6.5922zM1.8822 6.4166c.5515 0 .9985-.449.9985-1 0-.5531-.447-.9995-.9985-.9995a.9984.9984 0 00-1.001.9995c0 .551.4463 1 1.001 1zm3.4094-.8596c.252-.4364.3717-.7195.3717-.7195l-1.466-.4123S3.6068 6.3546 2.5527 7.253c0 0 1.0195.5897 1.0095.5732a9.6444 9.6444 0 00.782-.8793c.2345-.1017.4585-.198.6794-.2876-.2715.487-.7094 1.219-1.1478 1.6809l.6178.5385s.4198-.4033.8792-.8907h.5246v.8993H3.8557v.7204h2.0416v1.7235c-.025 0-.0521 0-.0782-.002-.224-.0106-.5751-.0476-.7124-.265-.1678-.2636-.044-.7496-.0346-1.0457H3.6608l-.0496.026s-.517 2.3142 1.489 2.2621c1.8793.0521 2.9544-.523 3.4725-.9178l.2064.7645 1.1583-.4825-.785-1.9183-.941.292.1764.6574c-.2415.1809-.518.3157-.8187.4134V9.6076h1.995v-.7204h-1.995v-.8993h2.003v-.72h-3.557c.2565-.3111.4589-.5982.5095-.78L5.9058 6.32c2.6603-.9519 4.1408-.7886 4.1278.773v4.1128s.1568 1.4124-1.461 1.3107l-.8757-.188-.207.8307s3.7822 1.0812 4.0913-1.8246c.3096-2.9058-.0767-4.7576-.0767-4.7576s-.3451-2.6824-6.213-1.02zM.0582 12.1534l1.5867.9905c1.0967-2.3813 1.0265-2.0657 1.302-2.92.2832-.8737.3453-1.54-.1362-2.023-.6172-.6197-.6844-.6773-1.6017-1.3582L.5487 7.8562l1.2164.7576s.8141.4153.4274 1.1903c-.3617.7375-2.1343 2.3493-2.1343 2.3493zm19.94 6.8484s-.0186.523-.6704.523c-.5892 0-.6363-.4113-.6363-.4113-.2485.2996-.6207.4549-1.0696.4549-.7606 0-1.2961-.5135-1.2961-1.2896 0-.786.5576-1.28 1.3983-1.28.3832 0 .725.1462.9258.4037.0066-.0706.0136-.1362.0136-.1968 0-.5622-.3092-.8127-1.01-.8127-.3382 0-.6659.0486-1.0136.1408.1107-.219.1924-.3793.2971-.4574.1202-.0972.4294-.1408.9419-.1408 1.269 0 1.742.4259 1.742 1.4279v1.2024c0 .3161.033.4359.3772.4359zm-1.3272-.745c0-.4815-.2555-.747-.6378-.747-.4043 0-.6668.2825-.6668.7595 0 .467.2775.7615.6533.7615.3882 0 .6513-.275.6513-.774zm5.2706-.501c0 1.1528-.6924 1.8271-1.7786 1.8271-1.0957 0-1.7766-.6743-1.7766-1.8271 0-1.1584.6809-1.8252 1.7766-1.8252 1.0862 0 1.7786.6719 1.7786 1.8252zm-1.0867 0c0-.8693-.237-1.2997-.692-1.2997-.4734 0-.6938.4304-.6938 1.2997 0 .8662.2204 1.299.6939 1.299.467 0 .6919-.4328.6919-1.299zm-7.1313-.0441c0 1.1703-.6534 1.8567-1.5767 1.8567-.4233 0-.8056-.1633-1.0466-.47 0 0-.1082.4264-.6618.4264-.6884 0-.6644-.523-.6644-.523.3868.0165.3758-.2145.3758-.436v-2.8862c0-.3552-.0742-.4795-.4269-.4865.0136-.1072.0777-.5376.6789-.5376.8156 0 .7615.9149.7615.9149v.786c.229-.268.5516-.3942.9905-.3942.9624 0 1.5697.6447 1.5697 1.7495zm-1.0937.0806c0-.8983-.2716-1.3557-.7616-1.3557-.4393 0-.74.3968-.74 1.1047v.3602c0 .7205.3152 1.1168.7631 1.1168.477 0 .7385-.4134.7385-1.226zm-3.2425-.0365c0 1.1528-.688 1.8271-1.7806 1.8271-1.0937 0-1.7726-.6743-1.7726-1.8271 0-1.1584.6789-1.8252 1.7726-1.8252 1.0927 0 1.7806.6719 1.7806 1.8252zm-1.0832 0c0-.8693-.236-1.2997-.6974-1.2997-.467 0-.6874.4304-.6874 1.2997 0 .8662.2205 1.299.6874 1.299.469 0 .6974-.4328.6974-1.299zm-5.9895-2.716c-.268.0782-.7901.0972-1.5516.0972-.925 0-1.5391-.039-1.8543-.039-.5195 0-.7254.1342-.9088.6592.3006-.1017.6729-.1087 1.1353-.1087.3512 0 .4108.0431.4108.2941V18.846c0 .2821.1178.6789.7255.6789.7104 0 .8346-.526.8346-.526-.3552-.007-.4248-.1313-.4248-.4865V15.952c0-.2675.1012-.2795.471-.2795.1252 0 .2094.007.2605.007.545 0 .6883-.1047.9018-.6398zm3.1303 3.962s-.018.523-.6664.523c-.556 0-.6403-.4113-.6403-.4113-.248.2996-.6207.4549-1.0656.4549-.7655 0-1.2996-.5135-1.2996-1.2896 0-.786.557-1.28 1.3993-1.28.3843 0 .7274.1462.9258.4037.0036-.0706.0106-.1362.0106-.1968 0-.5622-.3051-.8127-1.007-.8127-.3382 0-.6669.0486-1.015.1408.1131-.219.1923-.3793.2945-.4574.1293-.0972.4329-.1408.9469-.1408 1.265 0 1.746.4259 1.746 1.4279v1.2024c0 .3161.0276.4359.3708.4359zm-1.3262-.745c0-.4815-.2555-.747-.6378-.747-.4013 0-.6668.2825-.6668.7595 0 .467.279.7615.6513.7615.3893 0 .6533-.275.6533-.774z" }
  };
  /* 本体の BrandGlyph（ui.tsx）と同じ描画: ブランド色で塗り、
     黒いマーク（hex 000000）は currentColor（= var(--text)）。
     アイコンが無いリンク先は本体と同じ Lucide の Globe。 */
  function brandGlyphSvg(icon, size) {
    if (!icon) return globeSvg(size);
    return '<svg class="brand-glyph" role="img" aria-hidden="true" width="' + size + '" height="' + size +
      '" viewBox="0 0 24 24" fill="' + (icon.hex === "000000" ? "currentColor" : "#" + icon.hex) +
      '"><path d="' + icon.path + '"/></svg>';
  }
  function globeSvg(size) {
    return '<svg class="globe-glyph" width="' + size + '" height="' + size +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>';
  }
  /* 本体の brandIconForUrl（ui.tsx）と同じ振り分け */
  function brandIconForUrl(url) {
    var h = "";
    try { h = new URL(url).hostname.replace(/^www\.|^m\./, ""); } catch (e) { return null; }
    if (h.indexOf("weibo") >= 0 || h.indexOf("sinaimg") >= 0) return BRAND_ICONS.weibo;
    if (h.indexOf("baidu") >= 0) return BRAND_ICONS.baidu;
    if (h === "x.com" || h.indexOf("twitter") >= 0) return BRAND_ICONS.x;
    if (h.indexOf("bilibili") >= 0 || h === "b23.tv") return BRAND_ICONS.bilibili;
    if (h.indexOf("youtube") >= 0 || h === "youtu.be") return BRAND_ICONS.youtube;
    if (h.indexOf("instagram") >= 0) return BRAND_ICONS.instagram;
    if (h.indexOf("xiaohongshu") >= 0 || h.indexOf("xhslink") >= 0 || h.indexOf("rednote") >= 0) return BRAND_ICONS.xiaohongshu;
    if (h.indexOf("pixiv") >= 0) return BRAND_ICONS.pixiv;
    if (h.indexOf("taobao") >= 0 || h.indexOf("tmall") >= 0 || h === "tb.cn" || h.endsWith(".tb.cn")) return BRAND_ICONS.taobao;
    if (h.indexOf("tiktok") >= 0) return BRAND_ICONS.tiktok;
    return null;
  }
  /* 本体の RELATED_SERVICE_ORDER / relatedServiceMeta /
     sortedRelated（App.tsx）と同じ: 関連アカウントは中国の
     プラットフォームから先に並べる。 */
  var RELATED_SERVICE_ORDER = [
    { re: /weibo|微博/i, rank: 0, icon: "weibo" },
    { re: /wechat|微信/i, rank: 1, icon: "wechat" },
    { re: /bilibili/i, rank: 2, icon: "bilibili" },
    { re: /小紅書|小红书|xiaohongshu/i, rank: 3, icon: "xiaohongshu" },
    { re: /tiktok|抖音/i, rank: 4, icon: "tiktok" },
    { re: /youtube/i, rank: 5, icon: "youtube" },
    { re: /instagram/i, rank: 6, icon: "instagram" },
    { re: /^x$|twitter/i, rank: 7, icon: "x" },
    { re: /pixiv/i, rank: 8, icon: "pixiv" }
  ];
  function relatedServiceMeta(service) {
    for (var i = 0; i < RELATED_SERVICE_ORDER.length; i++) {
      var s = RELATED_SERVICE_ORDER[i];
      if (s.re.test(service)) return { rank: s.rank, icon: BRAND_ICONS[s.icon] };
    }
    return { rank: 9, icon: null };
  }
  function sortedRelated(a) {
    return (a.related || []).slice().sort(function (x, y) {
      return relatedServiceMeta(x.service).rank - relatedServiceMeta(y.service).rank;
    });
  }
  /* 本体の accountMainLink（App.tsx）と同じ: 行のアイコンと
     氏名のリンク先。Weibo があればそこ、ANIPLEX は映画サイト、
     なければ自サイト・X・YouTube・bilibili・関連アカウントの
     順で最初に URL のあるもの。 */
  function accountMainLink(a) {
    if (/aniplex/i.test(a.name)) return a.url || a.twitterUrl || null;
    var rel = (a.related || []).filter(function (r) { return r.url; })[0];
    return a.weiboUrl || a.url || a.twitterUrl || a.youtubeUrl || a.bilibiliUrl ||
      (rel ? rel.url : null);
  }
  /* 本体の featuredAccountSlot（App.tsx）と同じ: 公式アカウント
     ページに出るのはこの9件だけ（中国側5件→日本側4件）。
     ここに当たらないアカウントはページに出さない（本体で
     「その他のアカウント」セクションは削除済み、2026-12-26）。 */
  function featuredAccountSlot(a) {
    if (a.name === "罗小黑CAT" && a.weiboUrl) return { group: 0, rank: 0 };
    if (/^电影罗小黑战记2?$/.test(a.name)) return { group: 0, rank: 1 };
    if (a.name === "寒木春华HMCH") return { group: 0, rank: 2 };
    if (a.name === "比丢BIU") return { group: 0, rank: 3 };
    if (a.name === "MTJJ木头") return { group: 0, rank: 4 };
    if (/aniplex/i.test(a.name)) return { group: 1, rank: 0 };
    if (a.name === "面白映画") return { group: 1, rank: 1 };
    if (/teamjoy/i.test(a.name)) return { group: 1, rank: 2 };
    if (a.name === "『羅小黒戦記（ロシャオヘイセンキ)』") return { group: 1, rank: 3 };
    return null;
  }

  /* ---------------- トップ ---------------- */
  /* タイル表記は本体（App.tsx の PortalTile）と完全一致させる:
     Characters / Staff / Goods は英語表記（オーナー指示
     2026-12-28、本体のみ英語化され静的版が日本語のまま残って
     いたのを 2027-01-01 に一致）。日本語表記に戻さないこと
     （書き出し仕様「static」「github-parity」）。フッターナビの
     aria-label は本体フッターと同じく日本語のまま。 */
  var TILES = [
    ["Characters", "#/characters", '<path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7s4.72.23 6.5 2.23A9 9 0 0 1 12 5"/><path d="M8 14v.5"/><path d="M16 14v.5"/><path d="M11.25 16.25h1.5L12 17z"/>'],
    ["世界観", "#/world", '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>'],
    ["TimeLine", "#/history", '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>'],
    ["Battle", "#/battles", '<path d="m13 19 6-6"/><path d="M14.5 17.5 3.586 6.586A2 2 0 0 1 3 5.172V3h2.172a2 2 0 0 1 1.414.586L17.5 14.5"/><path d="m14.828 6.172 2.586-2.586A2 2 0 0 1 18.828 3H21v2.172a2 2 0 0 1-.586 1.414l-2.586 2.586"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/><path d="m5 14 4 4"/><path d="m5 21-2-2"/><path d="M7.5 16.5 4 20"/>'],
    ["公式コンテンツ", "#/materials", '<path d="m12.296 3.464 3.02 3.956"/><path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="m6.18 5.276 3.1 3.899"/>'],
    ["公式アカウント", "#/accounts", '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76"/><path d="m16 9-5.5 5.5L8 12"/>'],
    ["Staff", "#/staff", '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>'],
    ["URL", "#/links", '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/>'],
    ["Goods", "#/goods", '<path d="M16 10a4 4 0 0 1-8 0"/><path d="M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/>'],
    ["Event", "#/events", '<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/>'],
    /* Game/Books は本体の GameBooksIcon（コントローラー＋開いた本の
       合体グリフ、オーナー指示 2026-12-29）: タイルの stroke-width
       2.6 を各半分の縮尺で割った太さで本体と同じ見た目にする。
       単独の Gamepad2 に戻さないこと（書き出し仕様）。 */
    ["Game/Books", "#/game", '<g transform="translate(0.2 0.2) scale(0.58)" stroke-width="4.48"><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/><path d="M6 12h4"/><path d="M8 10v4"/><path d="M15 13h.01"/><path d="M18 11h.01"/></g><g transform="translate(11 11) scale(0.55)" stroke-width="4.73"><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3-3 3 3 0 0 0-3 3z"/></g>'],
    ["羅小黒で学ぶ中国語", "#/chinese", '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>']
  ];
  /* 本体の New パネルと同じ選定（getOverview）: FanArt・配信・
     澂笛の解析動画・分割したグッズ子レコードは除き、同じ投稿
     元の資料は1行にまとめて新しい順に5件。グッズ／イベントは
     本体と同じ first-promo 規則（2026-12-29）: グループの
     最初の告知だけを出し、画像はグループの最後の画像（画像の
     ある最新の続報のもの）を使う。 */
  /* 関連づけは手動のみ（オーナー指示、2026-12-30）: 投稿同士は、
     オーナーが「関連グループ」(linkGroup) に同じ値を手で設定した
     場合にだけ結ぶ。アカウント名・タイトルの類似、投稿日の一致、
     期間の一致はどれも根拠にならない（自動判定は廃止。Cotti
     Coffee のイベントのグッズ欄に無関係なグッズ投稿が入った
     報告を受けた変更）。本体の promoPostsRelated と同じ。 */
  function manualLinkKey(m) {
    return String((m && m.linkGroup) || "").trim();
  }
  function manuallyLinked(a, b) {
    var ka = manualLinkKey(a);
    return ka !== "" && ka === manualLinkKey(b);
  }
  function promoClassOf(m) {
    if (isEventMaterial(m)) return "E";
    if (hasType(m, "グッズ")) return "G";
    return null;
  }
  function promoPostsRelated(a, b) {
    var ca = promoClassOf(a);
    if (!ca || ca !== promoClassOf(b)) return false;
    return manuallyLinked(a, b);
  }
  /* プロモグループ = 関連づけ関係の連結成分（本体の
     clusterPromoRows と同じ）。代表は最古の投稿。 */
  var _promoClusters = null;
  function promoClusters() {
    if (_promoClusters) return _promoClusters;
    var items = materials.filter(function (m) { return promoClassOf(m) !== null; });
    var parent = items.map(function (_, i) { return i; });
    var find = function (i) {
      var root = i;
      while (parent[root] !== root) root = parent[root];
      var cur = i;
      while (parent[cur] !== root) { var next = parent[cur]; parent[cur] = root; cur = next; }
      return root;
    };
    for (var i = 0; i < items.length; i++) {
      for (var j = i + 1; j < items.length; j++) {
        if (!promoPostsRelated(items[i], items[j])) continue;
        var ra = find(i), rb = find(j);
        if (ra !== rb) parent[rb] = ra;
      }
    }
    var byRoot = {};
    items.forEach(function (m, i) {
      var root = find(i);
      if (!byRoot[root]) byRoot[root] = [];
      byRoot[root].push(m);
    });
    _promoClusters = Object.keys(byRoot).map(function (k) {
      return byRoot[k].slice().sort(function (a, b) {
        return String(a.postedAt || "9999").localeCompare(String(b.postedAt || "9999")) ||
          String(a.title).localeCompare(String(b.title)) ||
          String(a.id).localeCompare(String(b.id));
      });
    });
    return _promoClusters;
  }
  function promoClusterOf(m) {
    var cs = promoClusters();
    for (var i = 0; i < cs.length; i++) {
      if (cs[i].some(function (x) { return x.id === m.id; })) return cs[i];
    }
    return null;
  }
  function newsMaterials() {
    var promoFirst = {};
    var promoLatestImage = {};
    promoClusters().forEach(function (ms) {
      if (ms[0]) promoFirst[ms[0].id] = 1;
      for (var i = ms.length - 1; i >= 0; i--) {
        if (gatedImageUrl(ms[i])) {
          ms.forEach(function (x) { promoLatestImage[x.id] = ms[i]; });
          break;
        }
      }
    });
    var seen = {};
    var out = [];
    materials.forEach(function (m) {
      if (m.types.indexOf("FanArt") >= 0 || m.types.indexOf("配信") >= 0) return;
      if (String(m.author || "").trim() === "澂笛") return;
      if (/^local-(split|cp33|xgoods)-/.test(m.id)) return;
      if (promoClassOf(m) && !promoFirst[m.id]) return;
      var src = (m.weiboUrl || m.twitterUrl || m.url || m.url2 || m.url3 || "").trim();
      if (src) {
        if (seen[src]) return;
        seen[src] = true;
      }
      var row = m;
      var lender = promoLatestImage[m.id] || null;
      if (lender && lender.id !== m.id) {
        row = {};
        Object.keys(m).forEach(function (k) { row[k] = m[k]; });
        row.imageUrl = lender.imageUrl;
        if (lender.blobImage) row.blobImage = lender.blobImage;
      }
      out.push(row);
    });
    return out.slice(0, 5);
  }
  function renderHome(app) {
    var news = newsMaterials();
    var goods = materials.filter(function (m) { return m.types.indexOf("グッズ") >= 0; })
      .slice().sort(function (a, b) {
        /* 本体 getOverview と同じ: 投稿日の新しい順に最新の5件
           （同日は発売日順、どちらも無いものは後ろ）。 */
        var pa = a.postedAt || "", pb = b.postedAt || "";
        if (pa !== pb) return pb < pa ? -1 : 1;
        var ra = a.releaseAt || "", rb = b.releaseAt || "";
        if (ra !== rb) return rb < ra ? -1 : 1;
        return a.title < b.title ? -1 : a.title > b.title ? 1 : 0;
      }).slice(0, 5);
    var fes = futureEntries();
    var bg = futureBgSrc();
    var html = '<div class="home-panels">';
    html += '<section class="panel grad-tile" aria-label="最新ニュースリスト"><h2>New</h2>';
    if (!news.length) html += '<p style="font-size:14px;color:var(--tile-sub)">' + esc(t("ニュースはまだ登録されていません。")) + "</p>";
    news.forEach(function (m, i) {
      var href = /^local-mtjj-qa-zaonie\d+-/.test(m.id)
        ? "#/zaonie/" + encodeURIComponent(m.id)
        : "#/material/" + encodeURIComponent(m.id) + "?from=new";
      var line = '<a class="news-line" href="' + href + '" aria-label="「' + esc(newsTitleOf(m)) + '」を開く">' +
        '<span class="date">' + esc(fmtYyMmDd(m.postedAt)) + "</span>" +
        (m.imageUrl ? imgTag(m.imageUrl, m.title, "thumb", "thumb") : '<span class="thumb"></span>') +
        '<span class="title">' + esc(newsTitleOf(m)) + "</span></a>";
      html += i === 0 ? '<div class="first-line">' + line + "</div>" : "";
      if (i === 0) html += "<ul>";
      if (i > 0) html += "<li>" + line + "</li>";
    });
    if (news.length) html += "</ul>";
    html += "</section>";
    html += '<div class="future-wrap"><section class="panel grad-tile" aria-label="今後の予定"><h2>Future</h2>';
    if (bg) html += '<img class="future-bg" src="' + esc(bg) + '" alt="" aria-hidden="true" referrerpolicy="no-referrer" onerror="this.remove()">';
    if (!fes.length) html += '<p style="font-size:12px;color:var(--tile-sub)">' + esc(t("直近の予定はありません。")) + "</p>";
    fes.forEach(function (e, i) {
      var href = e.material ? "#/material/" + encodeURIComponent(e.material.id) : "#/list?type=" + encodeURIComponent(e.kind === "term" ? "節気絵" : "季節絵");
      var line = '<a class="future-line" href="' + href + '" aria-label="「' + esc(e.title) + '」を開く">' +
        '<span class="date">' + esc(fmtYyMmDd(e.date)) + "</span>" +
        '<span class="title">' + esc(e.title) + "</span></a>";
      html += i === 0 ? '<div class="first-line">' + line + "</div>" : "";
      if (i === 0) html += "<ul>";
      if (i > 0) html += "<li>" + line + "</li>";
    });
    if (fes.length) html += "</ul>";
    html += "</section>";
    /* 「罗小黑の世界」ボタン（本体と同じ、2026-12-31）: Future 枠の
       外・真下に、枠と同じ幅のピルボタン（左に全体図の丸サムネ
       イル）を置き、クリックで全体図ダイアログを開く。 */
    html += '<div class="world-chart-row"><button type="button" class="world-chart-btn" id="world-chart-open" aria-label="罗小黑の世界を開く">' +
      '<img class="world-chart-thumb" src="assets/luo-xiaohei-world-2026.png" alt="羅小黒の世界 2026Ver 全体図" loading="lazy">罗小黑の世界</button></div></div></div>';
    html += '<div class="portal-grid">' + TILES.map(function (tile) {
      return '<a class="portal-tile grad-tile" href="' + tile[1] + '"><span class="tile-label">' + esc(t(tile[0])) + "</span>" +
        '<svg class="tile-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + tile[2] + "</svg></a>";
    }).join("") + "</div>";
    html += '<section class="card-panel" aria-label="New Goods"><div class="panel-head"><h2>New Goods</h2>' +
      '<a class="more-link" href="#/goods">' + esc(t("グッズ一覧")) + " →</a></div>";
    html += goods.length ? '<div style="margin-top:12px">' + tileGrid(goods, true, "goods") + "</div>"
      : '<p class="sub-note" style="margin-top:8px">' + esc(t("グッズの資料はまだありません。")) + "</p>";
    html += "</section>";
    app.innerHTML = html;
    fixImages(app);
    var wcb = app.querySelector("#world-chart-open");
    if (wcb) wcb.addEventListener("click", openWorldChart);
  }

  /* 「罗小黑の世界」ダイアログ（本体の WorldChartDialog と同じ）:
     オーナーの「羅小黒の世界 2026Ver」全体図を広いダイアログの
     幅いっぱいに表示する。背景・閉じるボタン・Esc で閉じる。 */
  function worldChartKey(e) { if (e.key === "Escape") closeWorldChart(); }
  function closeWorldChart() {
    var old = document.getElementById("world-chart-popup");
    if (old) old.remove();
    document.removeEventListener("keydown", worldChartKey);
  }
  function openWorldChart() {
    closeWorldChart();
    var host = document.createElement("div");
    host.id = "world-chart-popup";
    host.innerHTML = '<button type="button" class="wp-backdrop" data-wc-close aria-label="罗小黑の世界を閉じる"></button>' +
      '<div class="wp-center"><div class="wp-dialog world-dialog" role="dialog" aria-modal="true" aria-label="罗小黑の世界">' +
      '<div class="wp-head"><h3 class="world-dialog-title">罗小黑の世界</h3>' +
      '<button type="button" class="wp-close" data-wc-close>閉じる</button></div>' +
      '<img class="world-dialog-img" src="assets/luo-xiaohei-world-2026.png" alt="羅小黒の世界 2026Ver 全体図">' +
      "</div></div>";
    document.body.appendChild(host);
    host.querySelectorAll("[data-wc-close]").forEach(function (b) {
      b.addEventListener("click", closeWorldChart);
    });
    document.addEventListener("keydown", worldChartKey);
  }

  /* MTJJ Q&A《造孽啊集》全文ページ: New の行は1件の詳細では
     なく、その回（同じ local-mtjj-qa-zaonie<N>- 接頭辞）の
     Q&A 全件を Q&A 順に並べたページへリンクする（本体仕様、
     2026-12-27）。各 Q&A は原文と翻訳を併記する（オーナー
     訂正、2026-12-27: 公開版も基本的に翻訳を含む）。 */
  function renderZaonie(app, id) {
    var anchor = matById[id];
    if (!anchor) { app.innerHTML = backLink("#/", "トップ") + '<p class="empty-note">資料が見つかりませんでした。</p>'; return; }
    var pm = /^local-mtjj-qa-zaonie\d+-/.exec(anchor.id);
    var prefix = pm ? pm[0] : anchor.id;
    var items = materials.filter(function (m) { return m.id.indexOf(prefix) === 0; });
    var orderOf = function (m) {
      var mm = /-(\d+)$/.exec(m.id);
      if (mm) return Number(mm[1]);
      if (/-c\d+$/.test(m.id)) return 9000;
      return 9999;
    };
    items.sort(function (a, b) { return orderOf(a) - orderOf(b); });
    var html = backLink("#/", "トップ") + sectionTitle(cleanXTitle(anchor.title));
    html += '<p class="sub-note">' + esc(fmtDate(anchor.postedAt)) + " ・ 全" + items.length + "件（原文・翻訳全文）</p>";
    html += items.map(function (m, i) {
      return '<div class="poem-box" id="zaonie-item-' + esc(m.id) + '">' +
        '<h3 style="margin:0 0 6px;font-size:16px">Q&amp;A ' + (i + 1) + (m.synopsis ? " — " + esc(m.synopsis) : "") + "</h3>" +
        (m.textNote ? '<div style="white-space:pre-wrap;font-size:14px;line-height:1.8">' + esc(m.textNote) + "</div>" : "") +
        (m.translation ? '<div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--border)"><div style="font-size:12px;font-weight:600;color:var(--dim);margin-bottom:4px">' + esc(t("翻訳")) + '</div><div style="white-space:pre-wrap;font-size:14px;line-height:1.8">' + esc(m.translation) + "</div></div>" : "") +
        "</div>";
    }).join("");
    if (anchor.weiboUrl) {
      html += '<div class="link-row"><a href="' + esc(anchor.weiboUrl) + '" target="_blank" rel="noopener">元の投稿（Weibo）</a></div>';
    }
    app.innerHTML = html;
    fixImages(app);
  }

  /* ---------------- キャラクター ---------------- */
  /* 本体と同じ種族クラスごとのグループ表示（SPECIES_GROUPS の
     並び順）。どのグループにも入らないキャラは最後の「分類なし」
     に出す（本体仕様、2026-12-15）。 */
  var SPECIES_GROUPS = ["妖精", "人間", "神", "仙", "長老", "妖王", "元妖王", "創始者", "聖獣", "動物", "团鼠", "Game", "未分類"];
  /* 本体の CHARACTER_WORK_TABS と同じ（値は保存されている登場値） */
  var CHARACTER_WORK_TABS = [
    { key: "", label: "すべて" },
    { key: "アニメ", label: "TVアニメ版" },
    { key: "劇場版", label: "劇場版1" },
    { key: "劇場版2", label: "劇場版2" },
    { key: "藍渓鎮", label: "藍渓鎮" }
  ];
  /* 身長（本体の HeightChartView と同じ構成）: 身長差がわかる絵
     （タイトルに身長/身高を含み、画像があり、Q&Aと信源を除く
     資料を新しい順に）＋「身長が登録されているキャラクター」。
     棒グラフは本体のような対話グラフではなく、書き出し時に
     生成された画像（assets/height-chart.svg、data.js の
     heightChartImage）を表示する（オーナー指示、2026-12-29:
     身長グラフはGitHubでは画像として渡す）。バーの上の顔
     アイコンごと出すため、画像は <img> ではなくページへ直接
     埋め込む（fillSvgSlots、オーナー指示、2026-12-31）。 */
  function heightIndexHtml() {
    var items = materials.filter(function (m) {
      if (!/身長|身高/.test(m.title)) return false;
      if (m.types.indexOf("Q&A") >= 0) return false;
      if ((m.categories || []).indexOf("信源") >= 0) return false;
      return !!m.imageUrl;
    }).slice().sort(function (a, b) {
      return (b.postedAt || "") < (a.postedAt || "") ? -1 : (b.postedAt || "") > (a.postedAt || "") ? 1 : 0;
    });
    var html = '<section aria-label="身長差がわかる絵"><p class="count-note">身長差がわかる絵 ' + items.length + "件</p>";
    if (!items.length) {
      html += '<p class="empty-note">身長差がわかる絵はまだ登録されていません。</p>';
    } else {
      /* CType タイル・画像のみ（本体 HeightChartView と同じ、
         オーナー指示 2027-01-01）: 各絵は CType の正方形
         （57px）タイルで出し、画像の外にはテキストを一切
         出さない（タイトル・投稿者・日付・登場キャラの
         キャプションは付けない）。タイトルはリンクの
         aria-label / title と画像の alt にだけ残す。クリックで
         その資料のページを開く。70pxタイル＋下部キャプション
         のギャラリー表示（2027-01-01の旧移植）には戻さない
         こと（2027-01-02: 本体の CType 化が静的版に未移植
         だったのを一致させた）。 */
      html += '<div style="display:flex;flex-wrap:wrap;gap:8px">' + items.map(function (m) {
        var href = "#/material/" + encodeURIComponent(m.id);
        var title = cleanXTitle(m.title);
        return '<a href="' + href + '" aria-label="資料「' + esc(title) + '」を開く" title="' + esc(title) + '" style="position:relative;display:block;width:57px;height:57px;overflow:hidden;border-radius:6px;border:1px solid var(--border)">' +
          '<img src="' + esc(m.imageUrl) + '" alt="' + esc(title) + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></a>';
      }).join("") + "</div>";
    }
    html += "</section>";
    var people = 0;
    var formBars = 0;
    characters.forEach(function (c) {
      var fb = (c.forms || []).filter(function (f) { return f.height != null; }).length;
      if (c.height != null || fb > 0) people++;
      formBars += fb;
    });
    html += '<section aria-label="身長が登録されているキャラクター" style="margin-top:28px"><p class="count-note">身長が登録されているキャラクター ' + people + "人" +
      (formBars > 0 ? "（形態の身長 " + formBars + "件を含む）" : "") + "</p>";
    if (D.heightChartImage) {
      /* data-svg-wide: 本体の身長グラフと同じく、表示して
         いる枠の幅に合わせてグラフを広げる（オーナー指示、
         2027-01-01の本体追随。2027-01-02に静的版へ移植）。
         自然幅（バー本数×19px＋余白）が最小幅で、枠がそれ
         より狭い画面では枠内を横スクロールさせる。実際の
         引き伸ばしは fillSvgSlots が行う。 */
      html += '<div data-svg="' + esc(D.heightChartImage) + '" data-svg-wide="1" role="img" aria-label="キャラクター身長グラフ" style="overflow-x:auto;padding-bottom:8px"></div>';
    } else {
      html += '<p class="empty-note">身長グラフの画像はまだ書き出されていません。</p>';
    }
    html += "</section>";
    return html;
  }
  /* 相関図（本体の RelationGraph と同じ構成）: 登録済みの
     師弟関係だけから描く人物階層図。書き出し時に生成された
     画像（assets/relation-chart.svg、data.js の
     relationChartImage）を、顔アイコンとノードのリンクが
     効くようページへ直接埋め込んで表示する（オーナー指示、
     2026-12-31: 相関図はGitHubではSVG画像として渡す）。 */
  function relationIndexHtml() {
    var html = '<section aria-label="師弟関係の階層図"><h3 style="font-size:18px;font-weight:600;margin:0 0 16px">師弟関係</h3>';
    if (D.relationChartImage) {
      html += '<div data-svg="' + esc(D.relationChartImage) + '" role="img" aria-label="師弟関係の相関図" style="overflow-x:auto;padding-bottom:8px"></div>';
    } else {
      html += '<p class="empty-note">登録済みの関係データがまだありません。</p>';
    }
    html += "</section>";
    return html;
  }
  function renderCharacters(app, params) {
    var q = params.get("q") || "";
    var html = topBack() + sectionTitle("キャラクター一覧");
    html += '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:12px">' +
      '<div class="list-search small"><input id="list-q" type="search" placeholder="フリー検索" aria-label="フリー検索：名前・ヨミ・ピンイン・声優・所属で検索" value="' + esc(q) + '"></div>' +
      '<span id="work-tabs"></span>' +
      '<span style="margin-left:auto" id="mode-tabs"></span></div>';
    html += '<p class="count-note" id="list-count"></p><div id="list-grid"></div>';
    app.innerHTML = html;
    var input = app.querySelector("#list-q");
    var grid = app.querySelector("#list-grid");
    var count = app.querySelector("#list-count");
    var workHost = app.querySelector("#work-tabs");
    var modeHost = app.querySelector("#mode-tabs");
    var curWork = "";
    var curMode = "chara";
    workHost.innerHTML = segBar(CHARACTER_WORK_TABS, curWork, "登場作品で切り替え", "data-work");
    modeHost.innerHTML = segBar([
      { key: "chara", label: "キャラ別" },
      { key: "ability", label: "能力別" },
      { key: "height", label: "身長" },
      { key: "relation", label: "相関図" }
    ], curMode, "キャラクターの表示切り替え", "data-mode");
    // 本体と同じく登場資料の多い順（同数は登録順）。
    var appearCount = {};
    materials.forEach(function (m) {
      m.charaNames.forEach(function (n) {
        var c = charByName[n];
        if (c) appearCount[c.id] = (appearCount[c.id] || 0) + 1;
      });
    });
    var ordered = characters.slice().sort(function (a, b) {
      return (appearCount[b.id] || 0) - (appearCount[a.id] || 0);
    });
    var draw = function () {
      if (curMode === "ability") {
        count.textContent = "";
        grid.innerHTML = abilityIndexHtml();
        fixImages(grid);
        bindAbilitySystems(grid);
        return;
      }
      if (curMode === "height") {
        count.textContent = "";
        grid.innerHTML = heightIndexHtml();
        fixImages(grid);
        fillSvgSlots(grid);
        return;
      }
      if (curMode === "relation") {
        count.textContent = "";
        grid.innerHTML = relationIndexHtml();
        fillSvgSlots(grid);
        return;
      }
      var query = input.value.trim().toLowerCase();
      var items = ordered.filter(function (c) {
        if (curWork && c.appearances.indexOf(curWork) < 0) return false;
        if (!query) return true;
        var hay = [charNameParts(c).join(" "), c.nameJp, c.yomi, c.jpYomi, c.pinyin, c.cv, c.affiliation, c.species.join(" "), c.appearances.join(" ")].join(" ").toLowerCase();
        return hay.indexOf(query) >= 0;
      });
      count.textContent = items.length + "件";
      if (!items.length) {
        grid.innerHTML = '<p class="empty-note">条件に合うキャラクターがありません。</p>';
        return;
      }
      var groupedIds = {};
      var out = "";
      SPECIES_GROUPS.forEach(function (label) {
        var members = items.filter(function (c) { return c.species.indexOf(label) >= 0; });
        if (!members.length) return;
        members.forEach(function (c) { groupedIds[c.id] = true; });
        out += '<section class="chara-group" aria-label="' + esc(label) + '"><h3 class="group-title">' + esc(label) +
          ' <span class="group-count">' + members.length + '人</span></h3><div class="chara-grid">' +
          members.map(charaTile).join("") + "</div></section>";
      });
      var ungrouped = items.filter(function (c) { return !groupedIds[c.id]; });
      if (ungrouped.length) {
        out += '<section class="chara-group" aria-label="分類なし"><h3 class="group-title">分類なし' +
          ' <span class="group-count">' + ungrouped.length + '人</span></h3><div class="chara-grid">' +
          ungrouped.map(charaTile).join("") + "</div></section>";
      }
      grid.innerHTML = out;
      fixImages(grid);
    };
    input.addEventListener("input", draw);
    bindSegBar(workHost, "data-work", function (k) { curWork = k; draw(); });
    bindSegBar(modeHost, "data-mode", function (k) { curMode = k; draw(); });
    draw();
  }
  /* 能力別（本体の AbilitySystemsView と同じカタログ表示）:
     六大系ごとにサブタブを切り替え、系の説明・代表者・能力の
     一覧（能力名／説明／使えるキャラクター）を出す。登場
     ラインも本体と同じく、六大系リード・各系リード・各能力
     行に termAppearanceHtml で出す（2026-12-31）。 */
  var abilitySysKey = "";
  function abilityIndexHtml() {
    var catalog = D.worldAbilityCatalog || [];
    if (!catalog.length) return '<p class="empty-note">能力カタログがありません。</p>';
    if (!abilitySysKey || !catalog.some(function (s) { return s.system === abilitySysKey; })) {
      abilitySysKey = catalog[0].system;
    }
    var tabs = catalog.map(function (s) { return { key: s.system, label: s.system + "系" }; });
    var sys = catalog.filter(function (s) { return s.system === abilitySysKey; })[0];
    // 六大系リード（本体の termLead と同じ名前行: 中国名・日本名・
    // ピンイン＋読み上げボタン）
    var html = '<p style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 4px"><span style="font-size:20px;font-weight:600">六大系</span>' +
      ((D.worldTermJp || {})["六大系"] ? '<span style="font-size:14px;color:var(--dim)">' + esc((D.worldTermJp || {})["六大系"]) + "</span>" : "") +
      '<span style="display:inline-flex;align-items:center;gap:2px;font-size:14px;color:var(--dim)">' + esc((D.worldTermPinyin || {})["六大系"] || "") + speakBtn("六大系") + "</span></p>" +
      (glossaryDef("六大系") ? '<p style="font-size:14px;line-height:1.75;margin:0 0 10px">' + esc(glossaryDef("六大系")) + "</p>" : "") +
      termAppearanceHtml("六大系");
    html += segBar(tabs, abilitySysKey, "六大系の切り替え", "data-sys");
    // 系リード（本体の termLead と同じ名前行）
    var term = sys.system + "系";
    html += '<div style="margin-top:14px"><p style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 4px"><span style="font-size:20px;font-weight:600">' + esc(term) + "</span>" +
      ((D.worldTermJp || {})[term] ? '<span style="font-size:14px;color:var(--dim)">' + esc((D.worldTermJp || {})[term]) + "</span>" : "") +
      '<span style="display:inline-flex;align-items:center;gap:2px;font-size:14px;color:var(--dim)">' + esc((D.worldTermPinyin || {})[term] || "") + speakBtn(term) + "</span></p>" +
      '<p style="font-size:14px;line-height:1.75;margin:0 0 6px">' + esc(sys.desc || "") + "</p>" +
      termAppearanceHtml(term);
    if (sys.reps && sys.reps.length) {
      html += '<p style="font-size:13px;color:var(--dim);margin:0 0 10px">代表者：' + sys.reps.map(nameChipHtml).join("、") + "</p>";
    }
    html += '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>能力</th><th>説明</th><th>キャラクター</th></tr></thead><tbody>' +
      sys.entries.map(function (e) {
        var py = abilityPinyinOf(e.name);
        return "<tr><td style=\"font-weight:600;white-space:nowrap\">" + esc(e.name) +
          (py ? ' <span style="font-weight:400;font-size:12px;color:var(--dim)">' + esc(py) + "</span>" + speakBtn(e.name) : "") +
          "</td><td>" + esc(e.desc || "") + termAppearanceHtml(normAttr(e.name)) + "</td><td>" +
          (e.chars || []).map(function (n) { return nameChipHtml(n.replace(/\[[^\]]*\]$/, "")); }).join("、") + "</td></tr>";
      }).join("") + "</tbody></table></div></div>";
    return html;
  }
  function bindAbilitySystems(root) {
    bindSegBar(root, "data-sys", function (k) {
      abilitySysKey = k;
      root.innerHTML = abilityIndexHtml();
      fixImages(root);
      bindAbilitySystems(root);
    });
  }
  function nameChipHtml(display) {
    var c = charByName[display];
    if (!c) return '<span style="color:var(--dim)">' + esc(display) + "</span>";
    return '<a href="#/character/' + encodeURIComponent(c.id) + '" style="font-weight:600;text-decoration:none">' + esc(display) + "</a>";
  }
  function nameListHtml(names) {
    return names.map(function (n) {
      return String(n).split("/").map(function (p) { return nameChipHtml(p.trim()); }).join("/");
    }).join("、");
  }

/* ---------------- キャラクター詳細（本体の CharacterDetailView と同じ構成） ----------------
ヘッダー（顔画像＋CN名＋読み上げボタン、ピンイン＋日本語読みの行、
JP名の行）の下に、プロフィール表（左）と作品／年齢／声優表（右）を
横並びにし、形態・Gameの姿、続いてタブ（登場作品 / 公式資料 /
季節絵 / Event / FanArt / Goods）を出す。顔画像は書き出し側で
本体の characterImage と同じ優先順位に解決済み（imageUrl）。
本体との差は公開版の制約によるものだけ: オーナー専用の
「表で編集」は無く、能力チップと TimeLine 行のポップアップは
出さない（TimeLine は一覧表示のみ）。紹介文は本体と同じく
表示しない（データには残る）。外部リンクボタンの列も本体の
このページには無いので出さない。 */

var CHAR_BIRTHDAYS = { "小黑": "11月1日", "比丢": "2012年6月1日", "皇受": "2月22日"};
var MOVIE1_OFFSET = 415;
var HIDDEN_DISPLAY_NAMES = ["张忠烨", "張忠烨"];
function maskHiddenNames(text) {
var out = String(text);
HIDDEN_DISPLAY_NAMES.forEach(function (n) { out = out.split(n).join("■■■");});
return out;
}
/* 特例（オーナー指示、2026-12-31）: 张忠烨を含む検索語では結果を
   一切表示しない（本体の検索アクションと同じ規則。専用仕様
   「特例：张忠烨の非表示・検索不可」）。 */
var NEVER_SEARCH_TERMS = ["张忠烨", "張忠烨"];
function isNeverSearchQuery(q) {
var s = String(q || "");
return NEVER_SEARCH_TERMS.some(function (t) { return s.indexOf(t) >= 0; });
}
function charNameParts(c) {
/* 本体の characterNamePartsOf と同じ全名リスト: 書き出しデータが
   names（サーバー導出の全名配列）を持つ行はそれを正とし、持たない
   旧データでは name のカンマ区切りから組み立てる（2027-01-01
   parity fix。本体のサマリーは name=主名・names=全名の形で、
   書き出しも同じ形に統一された）。 */
if (c.names && c.names.length) return c.names.slice();
return String(c.name || "").split(/[,、，/]/).map(function (s) { return s.trim();}).filter(Boolean);
}
/* 表示用の主名（本体のサマリー name と同じ: 名前フィールドの
   第1名だけ）。タイル・チップ等の表示箇所は生の name ではなく
   これを使う — 生の複合表記をそのまま出すと名前が複数並んで
   見え、兴帝では非表示名まで一覧に出てしまう（2027-01-01）。 */
function charDisplayName(c) {
return charNameParts(c)[0] || c.name || "";
}

/* 本体の splitAffiliation と同じ: 所属の1値を役職語で分割する */
var AFFILIATION_POSTS = ["一级执行者", "一級執行者", "一级执行人", "一級執行人", "見習執行者", "见习执行者", "総館長", "总馆长", "執行者", "执行者", "館長", "馆长", "長老", "长老", "隊長", "队长", "組長", "组长"];
function splitAffiliation(raw) {
var v = String(raw || "").trim();
if (!v) return { role: null, org: null};
var i, post;
for (i = 0; i < AFFILIATION_POSTS.length; i++) {
if (v === AFFILIATION_POSTS[i]) return { role: AFFILIATION_POSTS[i], org: null};
}
for (i = 0; i < AFFILIATION_POSTS.length; i++) {
post = AFFILIATION_POSTS[i];
if (v.indexOf(post) === 0 && /[\s　]/.test(v.charAt(post.length))) {
var rest = v.slice(post.length).trim();
if (rest) return { role: post, org: rest};
}
}
for (i = 0; i < AFFILIATION_POSTS.length; i++) {
post = AFFILIATION_POSTS[i];
if (v.length > post.length && v.slice(v.length - post.length) === post)
return { role: post, org: v.slice(0, v.length - post.length)};
}
return { role: null, org: v};
}

/* 本体の abilityPairs と同じ: 系と霊属性の複数行フィールドを
能力チップのペアに組む */
var KEI_ORDER = ["御灵", "空间", "生灵", "心灵", "锁御", "造物", "强化"];
function keiRank(k) { var i = KEI_ORDER.indexOf(k); return i < 0? KEI_ORDER.length: i;}
function abilityPairsOf(kei, rei) {
var normalizeKeiName = function (raw) {
return raw.trim().replace(/。$/, "").replace(/系$/, "").replace(/霊/g, "灵").replace(/間/g, "间").trim();
};
var rawReiLines = String(rei || "").split("\n").map(function (s) {
return s.split(/[、,，\s]+/).map(function (t) { return t.trim().replace(/。$/, "");})
.filter(function (t) { return t!== "" && t.length <= 5 &&!/[。！？；;]/.test(t);});
});
var nonEmptyLines = rawReiLines.filter(function (g) { return g.length > 0;});
var rawTokens = String(kei || "").split(/[\n、,，・\s]+/).map(function (t) { return t.trim();}).filter(Boolean);
var allTokensAreSystems = rawTokens.length > 0 && rawTokens.length === nonEmptyLines.length;
var keis = [];
var directAttrs = {};
var looseAttrs = [];
var addDirect = function (k, attr) {
var arr = directAttrs[k] || (directAttrs[k] = []);
if (arr.indexOf(attr) < 0) arr.push(attr);
};
rawTokens.forEach(function (token) {
var combined = /^(.+?)系\s*[-−－—]\s*(.+)$/.exec(token);
if (combined && combined[1] && combined[2]) {
var k0 = normalizeKeiName(combined[1]);
if (k0 && keis.indexOf(k0) < 0) keis.push(k0);
if (k0) addDirect(k0, combined[2].replace(/。$/, "").trim());
return;
}
if (!allTokensAreSystems) {
var glued = /^(.+?)(御灵|空间|生灵|心灵|锁御|造物|强化)系$/.exec(token.trim());
if (glued && glued[1] && glued[2]) {
var prev = keis[keis.length - 1];
if (prev) addDirect(prev, normalizeKeiName(glued[1]));
if (keis.indexOf(glued[2]) < 0) keis.push(glued[2]);
return;
}
}
var k = normalizeKeiName(token);
if (!k) return;
var isSystem = allTokensAreSystems || KEI_ORDER.indexOf(k) >= 0 || token.trim().slice(-1) === "系";
if (isSystem) {
if (keis.indexOf(k) < 0) keis.push(k);
} else if (keis.length > 0) {
addDirect(keis[keis.length - 1], k);
} else {
looseAttrs.push(k);
}
});
var groups = rawReiLines.slice();
while (groups.length > keis.length && (groups[groups.length - 1] || []).length === 0) groups.pop();
var pairs = [];
var pushPair = function (k, r) {
if (!pairs.some(function (p) { return p.kei === k && p.rei === r;})) pairs.push({ kei: k, rei: r});
};
if (keis.length > 1 && groups.length === keis.length) {
var sorted = keis.slice().sort(function (a, b) { return keiRank(a) - keiRank(b);});
var byKei = {};
sorted.forEach(function (k, i) { byKei[k] = groups[i] || [];});
keis.forEach(function (k) {
var attrs = (byKei[k] || []).concat(directAttrs[k] || []).filter(function (v, i, a) { return a.indexOf(v) === i;});
if (!attrs.length) pushPair(k, null);
else attrs.forEach(function (r) { pushPair(k, r);});
});
looseAttrs.forEach(function (r) { pushPair(null, r);});
return pairs;
}
var fewerGroups = groups.length < keis.length;
var gi = 0;
keis.forEach(function (k, i) {
var direct = directAttrs[k] || [];
var fromGroups = [];
if (fewerGroups) {
if (direct.length === 0 && gi < groups.length) { fromGroups = groups[gi] || []; gi += 1;}
} else {
fromGroups = groups[i] || [];
}
var attrs = fromGroups.concat(direct).filter(function (v, idx, a) { return a.indexOf(v) === idx;});
if (!attrs.length) pushPair(k, null);
else attrs.forEach(function (r) { pushPair(k, r);});
});
for (var i2 = fewerGroups? gi: keis.length; i2 < groups.length; i2++) {
(groups[i2] || []).forEach(function (r) { pushPair(keis.length? keis[keis.length - 1]: null, r);});
}
looseAttrs.forEach(function (r) { pushPair(null, r);});
return pairs;
}
/* 本体の AbilityChip と同じ色（系ごとの固定色）とラベル */
var KEI_COLORS = {
"空间": ["#f0e7fa", "#5b2a86", "#d8c3f0"], "御灵": ["#e3f2df", "#27632c", "#bcdcb4"],
"生灵": ["#ddf0ec", "#11604f", "#aed8cd"], "心灵": ["#fbe0ec", "#8a2453", "#f0b7d2"],
"锁御": ["#fbf0d3", "#77550d", "#ecd49b"], "造物": ["#e1eefb", "#1d4e79", "#b9d4ec"],
"强化": ["#fde8e0", "#8a3b16", "#efc3ab"]
};
function abilityChipLabel(kei, rei) {
if ((rei === "灵誓" || rei === "霊誓") && (kei === "生灵" || kei === "心灵" || kei == null))
return "生灵系/心灵系−灵誓";
return kei && rei? kei + "系−" + rei: kei? kei + "系": (rei || "");
}
function abilityChipHtml(c, p) {
var label = abilityChipLabel(p.kei, p.rei);
if (!label) return "";
var colors = (p.kei && KEI_COLORS[p.kei]) || ["#e8ecf2", "#3c4a63", "#c6d0de"];
/* 小黑だけ: 劇場版1で消失した 空间系−领域 は打ち消し＋注記 */
var lost = charNameParts(c)[0] === "小黑" && p.kei === "空间" && (p.rei === "领域" || p.rei === "領域");
var chip = '<span class="ab-chip" style="background:' + colors[0] + ";color:" + colors[1] + ";border-color:" + colors[2] + '">' +
(lost? '<span class="struck">' + esc(label) + "</span>": esc(label)) + "</span>";
if (!lost) return chip;
return '<span class="ab-wrap">' + chip + '<span class="ab-note">劇場版1で消失</span></span>';
}
function abilityChipsOf(c) {
var pairs = abilityPairsOf(c.kei, c.rei);
/* 灵誓は生灵と心灵の両方に立つが、チップは合体表記で1つだけ */
return pairs.filter(function (p, i) {
return (p.rei!== "灵誓" && p.rei!== "霊誓") ||
!pairs.slice(0, i).some(function (q) { return q.rei === "灵誓" || q.rei === "霊誓";});
});
}

/* 本体の parseAge と同じ（上限形「n歳以下」は le: 上限だけをずらす） */
function parseAgeOf(raw) {
if (!raw) return null;
var s = String(raw).replace(/[０-９]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xfee0);}).replace(/歳/g, "").trim();
var range = /^(\d+)\s*[-〜~–ー]\s*(\d+)$/.exec(s);
if (range) {
var lo = Number(range[1]), hi = Number(range[2]);
if (hi < lo) return null;
return { min: lo, max: hi, plus: false, le: false};
}
var plus = /^(\d+)\s*(?:[+＋]|以上)$/.exec(s);
if (plus) return { min: Number(plus[1]), max: null, plus: true, le: false};
var le = /^(\d+)\s*以下$/.exec(s);
if (le) return { min: 0, max: Number(le[1]), plus: false, le: true};
if (/^\d+$/.test(s)) { var n = Number(s); return { min: n, max: n, plus: false, le: false};}
return null;
}

/* 本体の timelineEventsForCharacter と同じマッチ規則 */
var TIMELINE_NAME_VARIANTS = { "玄離": "玄离", "無限": "无限", "小黒": "小黑", "風息": "风息", "葉子": "叶子", "閔翔": "闵翔"};
function normalizeTimelineName(name) { return TIMELINE_NAME_VARIANTS[name] || name;}
function normalizeTimelineText(s) {
var out = String(s || "");
Object.keys(TIMELINE_NAME_VARIANTS).forEach(function (from) {
out = out.split(from).join(TIMELINE_NAME_VARIANTS[from]);
});
return out;
}
var TIMELINE_NAME_EDGE = "[\\s　、。，．・：；！？「」（）『』／…―]";
function timelineTextHasStandaloneName(text, name) {
var escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
return new RegExp("(?:^|" + TIMELINE_NAME_EDGE + ")" + escaped + "(?:" + TIMELINE_NAME_EDGE + "|[がをにへとのではもや]|誕|诞|$)").test(text);
}
function timelineEventsForChar(c) {
var needles = {}, singles = {};
[charNameParts(c)[0], c.nameJp].forEach(function (raw) {
if (!raw) return;
var n = normalizeTimelineName(raw);
if (n.length >= 2) needles[n] = true;
else if (n.length === 1) singles[n] = true;
});
if (needles["李清凝"]) needles["清凝"] = true;
var list = Object.keys(needles), singleList = Object.keys(singles);
if (!list.length &&!singleList.length) return [];
return historyEvents.filter(function (e) {
var texts = [normalizeTimelineText(e.event), normalizeTimelineText(e.eventOriginal || "")];
return texts.some(function (t) {
return list.some(function (n) { return t.indexOf(n) >= 0;}) ||
singleList.some(function (n) { return timelineTextHasStandaloneName(t, n);});
});
});
}
/* 本体の 藍渓鎮 年齢レンジ（TimeLine 由来）と同じ計算 */
function lanxiAgeTextOf(c, tEvents) {
var ageBounds = parseAgeOf(c.age);
if (!ageBounds) return null;
var lo = null, hi = null;
tEvents.forEach(function (e) {
if (e.wuxianAge == null) return;
var fromLanxi = String(e.sourceText || "").indexOf("藍渓鎮") >= 0 ||
(e.revealedIn || []).some(function (r) { return r.work === "lanxi";});
if (!fromLanxi) return;
if (/誕生|生まれる/.test(e.event)) return;
var eLo = ageBounds.min + (e.wuxianAge - (23 + MOVIE1_OFFSET));
var eHi = (ageBounds.max!= null? ageBounds.max: ageBounds.min) + (e.wuxianAge - (23 + MOVIE1_OFFSET));
if (eHi < 0) return;
lo = lo == null? Math.max(0, eLo): Math.min(lo, Math.max(0, eLo));
hi = hi == null? eHi: Math.max(hi, eHi);
});
if (lo == null || hi == null) return null;
if (ageBounds.le) return hi + "以下";
return lo === hi? String(lo): lo + "-" + hi;
}

  /* ---------------- 声優リレーション（本体の voiceGroups / jpVoiceForWork） ---------------- */
  var VOICE_WORK_ORDER = [
    { key: "movie1", label: "劇場版1", tab: "movie1" },
    { key: "tv", label: "TVアニメ版", tab: "tv" },
    { key: "movie2", label: "劇場版2", tab: "movie2" },
    { key: "bangai", label: "番外編漫画", tab: "bangai" }
  ];
  var staffIdByKey = {};
  staff.forEach(function (s) {
    authorKeys(s.name).concat(authorKeys(s.alias)).forEach(function (k) {
      if (!staffIdByKey[k]) staffIdByKey[k] = s.id;
    });
  });
  function canonicalVoiceName(name) {
    var t = String(name || "").trim();
    var stripped = t.replace(/们$/, "");
    return stripped || t;
  }
  function voiceGroupsOf(c) {
    var rows = voices.filter(function (v) { return v.characterId === c.id; });
    return VOICE_WORK_ORDER.map(function (w) {
      var byVoice = {}, order = [];
      rows.forEach(function (v) {
        if (v.work !== w.key) return;
        if (v.origin === "jp") return;
        var key = v.staffId ? "staff:" + v.staffId : "name:" + canonicalVoiceName(v.voiceName);
        var e = byVoice[key];
        if (!e) {
          e = byVoice[key] = { voiceName: v.voiceName, staffId: v.staffId || null, charaNames: [], episodes: [], variants: {} };
          order.push(e);
        }
        e.variants[v.voiceName] = (e.variants[v.voiceName] || 0) + 1;
        if (e.charaNames.indexOf(v.charaName) < 0) e.charaNames.push(v.charaName);
        if (v.episodeNo != null) e.episodes.push({ no: v.episodeNo, materialId: v.materialId });
      });
      order.forEach(function (e) {
        e.episodes.sort(function (a, b) { return a.no - b.no; });
        var spellings = Object.keys(e.variants).map(function (n) { return [n, e.variants[n]]; })
          .sort(function (a, b) { return b[1] - a[1] || a[0].length - b[0].length; });
        var plain = spellings.filter(function (s) { return canonicalVoiceName(s[0]) === s[0]; })[0];
        var best = plain ? plain[0] : (spellings[0] ? spellings[0][0] : null);
        if (best) e.voiceName = canonicalVoiceName(best);
      });
      return { key: w.key, label: w.label, tab: w.tab, entries: order };
    }).filter(function (g) { return g.entries.length > 0; });
  }
  function jpVoiceForWork(c, workKey) {
    if (workKey !== "tv" && workKey !== "movie1" && workKey !== "movie2") return null;
    var jpRow = null;
    for (var i = 0; i < voices.length; i++) {
      var v = voices[i];
      if (v.characterId === c.id && v.work === workKey && v.origin === "jp") { jpRow = v; break; }
    }
    if (jpRow) return { name: jpRow.voiceName, staffId: jpRow.staffId || null };
    var wi = (D.workInfo || {})[workKey];
    var cast = (wi && wi.jpVersion && wi.jpVersion.cast) || [];
    var keys = {};
    var parts = charNameParts(c);
    [c.jpYomi, c.yomi, c.nameJp, parts[0]].concat(parts).forEach(function (n) { if (n) keys[n] = true; });
    for (var j = 0; j < cast.length; j++) {
      if (keys[cast[j].role]) {
        return { name: cast[j].name, staffId: staffIdByKey[String(cast[j].name || "").trim().toLowerCase()] || null };
      }
    }
    return null;
  }
  function voiceNameHtml(v) {
    if (v.staffId && staffById[v.staffId]) {
      return '<a class="voice-link" href="#/staff/' + encodeURIComponent(v.staffId) + '">' + esc(v.name) + "</a>";
    }
    return esc(v.name);
  }
  function voiceCellHtml(sub) {
    if (sub.noVoice) return "";
    if (!sub.cn.length && !sub.jp) return '<span style="color:var(--dim)">-</span>';
    var h = "";
    if (sub.cn.length) {
      h += '<p class="voice-line"><span class="voice-lang">CN</span>' +
        sub.cn.map(voiceNameHtml).join('<span aria-hidden="true">、</span>') + "</p>";
    }
    if (sub.jp) {
      h += '<p class="voice-line"><span class="voice-lang">JP</span>' + voiceNameHtml(sub.jp) + "</p>";
    }
    return h;
  }

  /* ---------------- 登場作品（本体の showcaseRows） ---------------- */
  var WORK_ORDER = ["劇場版", "劇場版2", "アニメ", "藍渓鎮"];
  var WORK_LABEL = { "劇場版": "劇場版1", "劇場版2": "劇場版2", "アニメ": "TVアニメ版", "藍渓鎮": "藍渓鎮" };
  var WORK_CONTENT_LINKS = {
    "劇場版": { tab: "movie1", label: "劇場版1" },
    "劇場版2": { tab: "movie2", label: "劇場版2" },
    "アニメ": { tab: "tv", label: "TVアニメ版" },
    "藍渓鎮": { tab: "lanxi", label: "藍渓鎮" },
    "番外編漫画": { tab: "bangai", label: "番外編漫画" }
  };
  var SUMMARY_HIDDEN_GAMES = { "王者荣耀": 1, "偶像梦幻祭": 1, "香肠派对": 1, "爆炒江湖": 1, "明日方舟": 1, "QQ飞车手游": 1, "剑网3": 1, "ももはな飯店": 1, "奥拉星": 1, "和平精英": 1, "妖灵簿": 1 };
  function isSummaryHiddenGame(nameOrLabel) {
    var base = String(nameOrLabel || "").trim().replace(/[（(][^（）()]*[）)]$/, "").trim();
    if (SUMMARY_HIDDEN_GAMES[base]) return true;
    var unnumbered = base.replace(/[0-9０-９]+$/, "");
    return unnumbered !== base && !!SUMMARY_HIDDEN_GAMES[unnumbered];
  }
  function appearNameSetOf(c) {
    var set = {};
    charNameParts(c).forEach(function (n) { set[n] = true; });
    if (c.nameJp) set[c.nameJp] = true;
    return set;
  }
  function appearsInEpisode(m, nameSet) {
    var names = (m.charaNames || []).concat(voiceCharaByMaterial[m.id] || []);
    return names.some(function (n) { return !!nameSet[String(n).trim().replace(/\[[^\]]*\]$/, "")]; });
  }
  function episodeIconsOf(pool, work, nameSet) {
    var groups = episodeGroups(pool, work).filter(function (g) {
      return g.items.some(function (m) { return appearsInEpisode(m, nameSet); });
    });
    var ordered;
    if (work === "bangai") {
      ordered = groups.slice().sort(function (a, b) {
        var na = episodeNumOf(a.primary, "bangai"), nb = episodeNumOf(b.primary, "bangai");
        return (na == null ? Number.MAX_SAFE_INTEGER : na) - (nb == null ? Number.MAX_SAFE_INTEGER : nb);
      });
    } else {
      ordered = groups.filter(function (g) { return episodeNumOf(g.primary, work) != null; })
        .sort(function (a, b) { return episodeNumOf(a.primary, work) - episodeNumOf(b.primary, work); });
    }
    return ordered.map(function (g) {
      var image = g.items.filter(function (x) { return x.imageUrl; })[0] || g.primary;
      return { m: g.primary, image: image, no: episodeNumOf(g.primary, work) };
    });
  }
  function posterMovieOf(m) {
    if (m.types.indexOf("グッズ") >= 0 || m.types.indexOf("Cafe") >= 0 || m.types.indexOf("設定資料集") >= 0) return null;
    if (m.types.indexOf("ポスター") < 0 && !/ポスター|海报|キービジュアル|キーヴィジュアル|版本ビジュアル/.test(m.title)) return null;
    if (m.types.indexOf("劇場版2") >= 0) return "m2";
    if (m.types.indexOf("劇場版1") >= 0) return "m1";
    if (m.types.indexOf("TVアニメ版") >= 0 || m.types.indexOf("Anime") >= 0 || m.types.indexOf("TV") >= 0) return null;
    var d = m.postedAt || "";
    if (d && d <= "2021-12-31") return "m1";
    if (d && d >= "2025-01-01") return "m2";
    return null;
  }
  function chinesePosterOf(which) {
    var pool = materials.filter(function (m) {
      return posterMovieOf(m) === which && !!m.imageUrl && !/日本|日版/.test(m.title);
    }).sort(function (a, b) { return (a.postedAt || "").localeCompare(b.postedAt || ""); });
    return pool.filter(function (m) { return /最終ポスター|终极海报|主海报/.test(m.title); })[0] || pool[0] || null;
  }
  function showcaseRowsOf(c, vGroups, nameSet) {
    var workNames = [];
    (c.appearances || []).forEach(function (a) {
      String(a).split(/[\n、,，]/).forEach(function (part) {
        var t = part.trim();
        if (t && workNames.indexOf(t) < 0) workNames.push(t);
      });
    });
    workNames.sort(function (x, y) {
      var ix = WORK_ORDER.indexOf(x), iy = WORK_ORDER.indexOf(y);
      return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy);
    });
    var epiPools = {
      /* 本体の useEpisodePools も excludeCommentLinked: true で
         集めるため、commentLinked フラグの行はここでも除く
         （判定は書き出しデータのフラグのみ。contentPool の注記
         参照）。 */
      "アニメ": { work: "tv", pool: materials.filter(function (m) { return (m.types.indexOf("TVアニメ版") >= 0 || m.types.indexOf("TV") >= 0) && !m.commentLinked; }) },
      "藍渓鎮": { work: "lanxi", pool: materials.filter(function (m) { return m.types.indexOf("蓝溪镇") >= 0 && !m.commentLinked; }) },
      "番外編漫画": { work: "bangai", pool: materials.filter(function (m) { return m.types.indexOf("电影番外") >= 0 && !isBangaiExcluded(m) && !m.commentLinked; }) }
    };
    var rows = workNames.filter(function (n) { return !isSummaryHiddenGame(n); }).map(function (name) {
      var link = WORK_CONTENT_LINKS[name] || null;
      var epi = epiPools[name] || null;
      return {
        key: name,
        label: (link && link.label) || WORK_LABEL[name] || name,
        tab: link ? link.tab : null,
        episodes: epi ? episodeIconsOf(epi.pool, epi.work, nameSet) : [],
        episodeWork: epi ? epi.work : null,
        isGame: false
      };
    });
    Object.keys(epiPools).forEach(function (stored) {
      if (rows.some(function (r) { return r.key === stored; })) return;
      var epi = epiPools[stored];
      var episodes = episodeIconsOf(epi.pool, epi.work, nameSet);
      if (!episodes.length) return;
      var link = WORK_CONTENT_LINKS[stored] || null;
      rows.push({ key: stored, label: (link && link.label) || stored, tab: link ? link.tab : null, episodes: episodes, episodeWork: epi.work, isGame: false });
    });
    var VOICE_TO_STORED = { movie1: "劇場版", tv: "アニメ", movie2: "劇場版2", bangai: "番外編漫画" };
    vGroups.forEach(function (g) {
      var stored = VOICE_TO_STORED[g.key];
      if (!stored || rows.some(function (r) { return r.key === stored; })) return;
      rows.push({ key: stored, label: g.label, tab: g.tab, episodes: [], episodeWork: null, isGame: false });
    });
    (c.gameApps || []).forEach(function (ga) {
      if (isSummaryHiddenGame(ga.game) || isSummaryHiddenGame(ga.label)) return;
      var key = "game:" + ga.game;
      if (rows.some(function (r) { return r.key === key || r.key === ga.game || r.label === ga.label; })) return;
      rows.push({ key: key, label: ga.label, tab: null, episodes: [], episodeWork: null, isGame: true });
    });
    var SHOWCASE_RANK = { "藍渓鎮": 0, "劇場版": 1, "劇場版2": 2, "アニメ": 3, "番外編漫画": 4 };
    var isGameRow = function (r) { return r.isGame || /ゲーム|Game|游戏/.test(r.key) || /ゲーム|Game|游戏/.test(r.label); };
    rows.sort(function (a, b) {
      var ga = isGameRow(a) ? 1 : 0, gb = isGameRow(b) ? 1 : 0;
      if (ga !== gb) return ga - gb;
      if (ga && gb) return 0;
      return (SHOWCASE_RANK[a.key] != null ? SHOWCASE_RANK[a.key] : 50) - (SHOWCASE_RANK[b.key] != null ? SHOWCASE_RANK[b.key] : 50);
    });
    return rows;
  }

  /* ---------------- 作品／年齢／声優表（本体の workTableRows） ---------------- */
  function workTableOf(c, vGroups, sRows, tEvents) {
    var ageBounds = parseAgeOf(c.age);
    var shiftedAge = function (d) {
      if (!ageBounds) return null;
      var lo = ageBounds.min + d;
      var hi = (ageBounds.max != null ? ageBounds.max : ageBounds.min) + d;
      if (ageBounds.plus) return lo + "+";
      if (ageBounds.le) return hi + "以下";
      return lo === hi ? String(lo) : lo + "-" + hi;
    };
    var cnVoicesOf = function (workKey) {
      var g = vGroups.filter(function (x) { return x.key === workKey; })[0];
      return g ? g.entries.map(function (e) { return { name: e.voiceName, staffId: e.staffId }; }) : [];
    };
    var isWuxian = charNameParts(c)[0] === "无限";
    var tvSubs = (function () {
      var jp = jpVoiceForWork(c, "tv");
      var TV_JP_LAST_EPISODE = 40;
      var g = vGroups.filter(function (x) { return x.key === "tv"; })[0];
      var entries = g ? g.entries : [];
      var asRef = function (e) { return { name: e.voiceName, staffId: e.staffId }; };
      if (entries.length <= 1 || entries.some(function (e) { return e.episodes.length === 0; })) {
        var coversJpRun = entries.some(function (e) { return e.episodes.length === 0; }) ||
          entries.some(function (e) { return e.episodes.some(function (x) { return x.no <= TV_JP_LAST_EPISODE; }); });
        return [{ range: null, cn: entries.map(asRef), jp: coversJpRun || !isWuxian ? jp : null }];
      }
      var spans = entries.map(function (e) {
        var nos = e.episodes.map(function (x) { return x.no; });
        return { e: e, min: Math.min.apply(null, nos), max: Math.max.apply(null, nos) };
      }).sort(function (a, b) { return a.min - b.min; });
      var sequential = spans.every(function (s, i) { return i === 0 || s.min > spans[i - 1].max; });
      return spans.map(function (s, i) {
        var range;
        if (sequential) {
          var start = i === 0 ? 1 : spans[i - 1].max + 1;
          range = i === spans.length - 1 ? start + "-" : start + "-" + s.max;
        } else {
          range = s.min === s.max ? String(s.min) : s.min + "-" + s.max;
        }
        return { range: range, cn: [asRef(s.e)], jp: !isWuxian || s.min <= TV_JP_LAST_EPISODE ? jp : null };
      });
    })();
    var rows = [];
    var lanxiAge = lanxiAgeTextOf(c, tEvents);
    if (sRows.some(function (r) { return r.key === "藍渓鎮"; }) && lanxiAge != null)
      rows.push({ key: "lanxi", label: "藍渓鎮", age: lanxiAge, subs: [{ range: null, cn: [], jp: null, noVoice: true }] });
    if (sRows.some(function (r) { return r.key === "劇場版"; }) || cnVoicesOf("movie1").length > 0)
      rows.push({ key: "movie1", label: "劇場版1", age: c.age && String(c.age).trim() ? String(c.age).trim() : null, subs: [{ range: null, cn: cnVoicesOf("movie1"), jp: jpVoiceForWork(c, "movie1") }] });
    if (sRows.some(function (r) { return r.key === "劇場版2"; }) || cnVoicesOf("movie2").length > 0)
      rows.push({ key: "movie2", label: "劇場版2", age: shiftedAge(2), subs: [{ range: null, cn: cnVoicesOf("movie2"), jp: jpVoiceForWork(c, "movie2") }] });
    if (sRows.some(function (r) { return r.key === "アニメ"; }) || cnVoicesOf("tv").length > 0)
      rows.push({ key: "tv", label: "TVアニメ版", age: shiftedAge(4), subs: tvSubs });
    return rows;
  }
  function worksTableHtml(rows) {
    if (!rows.length) return "";
    var tableHasRange = rows.some(function (r) { return r.subs.some(function (s) { return s.range != null; }); });
    var showVoiceColumn = rows.some(function (r) { return r.subs.some(function (s) { return !s.noVoice; }); });
    var totalVoiceSubRows = rows.reduce(function (n, r) { return n + r.subs.length; }, 0);
    var firstVoiceSub = rows.length ? rows[0].subs[0] : null;
    var voiceKeyOf = function (sub) {
      return JSON.stringify([sub.cn.map(function (v) { return [v.name, v.staffId]; }), sub.jp ? [sub.jp.name, sub.jp.staffId] : null]);
    };
    var allVoicesSame = totalVoiceSubRows > 1 && firstVoiceSub != null &&
      rows.every(function (r) { return r.subs.every(function (s) { return voiceKeyOf(s) === voiceKeyOf(firstVoiceSub); }); });
    var h = '<table class="char-tbl" aria-label="' + (showVoiceColumn ? "作品ごとの年齢と声優" : "作品ごとの年齢") + '"><thead><tr>' +
      '<th scope="col"' + (tableHasRange ? ' colspan="2"' : "") + '>作品</th><th scope="col">年齢</th>' +
      (showVoiceColumn ? '<th scope="col">声優</th>' : "") + "</tr></thead><tbody>";
    rows.forEach(function (row, rowIdx) {
      var rowHasRange = row.subs.some(function (s) { return s.range != null; });
      row.subs.forEach(function (sub, i) {
        var showVoiceCell = showVoiceColumn && (!allVoicesSame || (rowIdx === 0 && i === 0));
        h += "<tr>";
        if (i === 0) {
          h += '<th scope="row" rowspan="' + row.subs.length + '"' + (tableHasRange && !rowHasRange ? ' colspan="2"' : "") + ">" + esc(row.label) + "</th>";
        }
        if (sub.range != null) h += '<td style="white-space:nowrap">' + esc(sub.range) + "</td>";
        if (i === 0) h += '<td rowspan="' + row.subs.length + '" style="white-space:nowrap">' + esc(row.age || "") + "</td>";
        if (showVoiceCell) {
          h += "<td" + (allVoicesSame ? ' rowspan="' + totalVoiceSubRows + '" style="vertical-align:middle"' : "") + ">" + voiceCellHtml(sub) + "</td>";
        }
        h += "</tr>";
      });
    });
    return h + "</tbody></table>";
  }
  /* 本体のキャラクター詳細と同じ役職補完（オーナー指示
     2026-12-29）: 館長は「会館名 館長」、一級執行者も役職と
     して表示する。所属から取れない場合は世界観の会館一覧
     （館長）・職位（一級執行者）の登録から補う。 */
  function guildRoleSupplement(c) {
    var g = (typeof D !== "undefined" && D.worldGuild) || null;
    if (!g) return { hall: null, firstExec: false };
    var nameKeys = {};
    charNameParts(c).forEach(function (n) { nameKeys[n] = 1; });
    if (c.nameJp) nameKeys[c.nameJp] = 1;
    var matches = function (display) {
      return String(display || "").split("/").some(function (part) {
        return !!nameKeys[part.trim()];
      });
    };
    var hall = null;
    (g.halls || []).forEach(function (h) {
      if (!hall && h.head && matches(h.head)) hall = h.name;
    });
    if (!hall) {
      (g.positions || []).forEach(function (p) {
        if (hall || String(p.label || "").indexOf("館長") !== 0) return;
        (p.pairs || []).forEach(function (pair) {
          if (!hall && matches(pair.name)) hall = pair.note;
        });
      });
    }
    var firstExec = false;
    (g.positions || []).forEach(function (p) {
      if (String(p.label || "").indexOf("一級執行者") !== 0) return;
      (p.names || []).forEach(function (n) {
        if (matches(n)) firstExec = true;
      });
    });
    return { hall: hall, firstExec: firstExec };
  }
  function profileTableHtml(c) {
    var rows = [];
    if (c.species && c.species.length) {
      rows.push({ label: "種族", value: '<span class="chip-flex">' + c.species.map(function (s) { return '<span class="sp-chip">' + esc(s) + "</span>"; }).join("") + "</span>" });
    }
    var birthday = CHAR_BIRTHDAYS[charNameParts(c)[0] || ""];
    if (birthday) rows.push({ label: "生年月日", value: esc(birthday) });
    var aff = splitAffiliation(c.affiliation || "");
    var sup = guildRoleSupplement(c);
    var role = aff.role, org = aff.org;
    if (sup.hall) {
      var hallFull = (/会馆$/.test(sup.hall) || /会館$/.test(sup.hall)) ? sup.hall : sup.hall + "会馆";
      if (!role) {
        role = hallFull + " 館長";
        if (org === hallFull) org = null;
      } else if (role === "館長" || role === "馆长") {
        role = (org || hallFull) + " 館長";
      }
    }
    if (!role && sup.firstExec) role = "一級執行者";
    if (role) rows.push({ label: "役職", value: esc(role) });
    if (org) rows.push({ label: "所属", value: esc(org) });
    if (c.height != null) rows.push({ label: "身長", value: esc(c.height + "cm") });
    var chips = abilityChipsOf(c);
    if (chips.length) {
      rows.push({ label: "能力", value: '<span class="chip-flex">' + chips.map(function (p) { return abilityChipHtml(c, p); }).join("") + "</span>" });
    }
    var parts = charNameParts(c);
    if (parts.length > 1) rows.push({ label: "名前", value: esc(maskHiddenNames(parts.join(", "))) });
    if (!rows.length) return "";
    return '<table class="char-tbl prof" aria-label="プロフィール"><tbody>' + rows.map(function (r) {
      return '<tr><th scope="row">' + esc(r.label) + "</th><td>" + r.value + "</td></tr>";
    }).join("") + "</tbody></table>";
  }

  /* ---------------- 資料プール（本体 getCharacter の振り分けと同じ） ---------------- */
  function materialUidsOf(m) {
    return [m.weiboUrl, m.url, m.url2, m.url3].map(weiboUid).filter(Boolean);
  }
  function materialWeiboUid(m) {
    var us = [m.weiboUrl, m.url, m.url2, m.url3];
    for (var i = 0; i < us.length; i++) { var u = weiboUid(us[i]); if (u) return u; }
    return null;
  }
  var PRINCIPAL_UIDS = { "2019071187": 1, "3175924975": 1, "1260555362": 1 };
  function isCatPost(m) {
    return authorKeys(m.author).indexOf("罗小黑cat") >= 0 || materialUidsOf(m).indexOf("2019071187") >= 0;
  }
  function isPrincipalPost(m) {
    return authorKeys(m.author).some(function (k) {
      return k === "罗小黑cat" || k === "mtjj" || k.indexOf("电影罗小黑战记") === 0;
    }) || materialUidsOf(m).some(function (u) { return !!PRINCIPAL_UIDS[u]; });
  }
  var officialNames = [], officialUids = {};
  accounts.forEach(function (a) {
    if (!a.weiboUrl) return;
    String(a.name || "").split(/[/、,，]/).forEach(function (part) {
      authorKeys(part).forEach(function (k) { if (officialNames.indexOf(k) < 0) officialNames.push(k); });
    });
    var uid = weiboUid(a.weiboUrl);
    if (uid) officialUids[uid] = true;
  });
  function isOfficialWeiboPost(m) {
    var hit = authorKeys(m.author).some(function (k) {
      return officialNames.some(function (n) { return k === n || (n.length >= 4 && k.indexOf(n) === 0); });
    });
    if (hit) return true;
    return materialUidsOf(m).some(function (u) { return !!officialUids[u]; });
  }
  var DESIGN_TAGS = ["罗小黑战记2设计稿", "罗小黑战记设计稿", "罗小黑战记设计手稿"];
  function hasDesignTag(m) {
    if (DESIGN_TAGS.some(function (t) { return m.types.indexOf(t) >= 0; })) return true;
    var text = m.title + "\n" + (m.textNote || "");
    return DESIGN_TAGS.some(function (t) { return text.indexOf(t) >= 0; });
  }
  function isQaTextMaterial(m) {
    return m.types.indexOf("Q&A") >= 0 || m.types.indexOf("インタビュー") >= 0 || m.types.indexOf("小ネタ") >= 0 ||
      m.categories.indexOf("小ネタ") >= 0 ||
      m.title.indexOf("Q&A") >= 0 || m.title.indexOf("インタビュー") >= 0 ||
      m.title.indexOf("訪談") >= 0 || m.title.indexOf("小ネタ") >= 0;
  }
  function isMovieAccountInfo(m) {
    return m.types.indexOf("情報") >= 0 &&
      (authorKeys(m.author).some(function (k) { return k.indexOf("电影罗小黑战记") === 0; }) ||
        materialUidsOf(m).indexOf("3175924975") >= 0);
  }
  /* isEventMaterial は Event ページ側の既存定義（本体の判定と同じ）を
     そのまま使う（このファイルの後方で定義済み） */
  function charPoolsOf(c) {
    var parts = charNameParts(c);
    var names = parts.concat(c.nameJp ? [c.nameJp] : []);
    var linked = materials.filter(function (m) {
      return m.charaNames.some(function (n) { return names.indexOf(n) >= 0; });
    });
    var design = linked.filter(function (m) {
      var superset = m.types.some(function (t) { return t.indexOf("设计稿") >= 0 || t.indexOf("设计手稿") >= 0; }) ||
        m.title.indexOf("设计稿") >= 0 || String(m.textNote || "").indexOf("设计稿") >= 0;
      return superset && hasDesignTag(m) && isOfficialWeiboPost(m);
    }).slice(0, 60);
    var designIds = {};
    design.forEach(function (m) { designIds[m.id] = true; });
    /* 設定図（本体 getCharacter の settingMaterials と同じ）:
       Type「設定図」で、投稿者が公式アカウントのものだけ。
       スタッフ個人の設定図は FanArt 側（2026-12-28ルール）。
       章作者の例外（千代岁安の离岛人物设定图）はサーバー導出
       chapterArtistSettingIds（書き出しデータ）を読むだけにし、
       ここでは再判定しない（規則15。2027-01-01 parity fix:
       静的版に設定図プール自体が無く、本体では AType で出る
       公式設定図がキャラクター詳細に出ていなかった）。 */
    var chapterArtistSetting = {};
    (D.chapterArtistSettingIds || []).forEach(function (id) { chapterArtistSetting[id] = true; });
    var setting = linked.filter(function (m) {
      return m.types.indexOf("設定図") >= 0 &&
        (isOfficialWeiboPost(m) || !!chapterArtistSetting[m.id]);
    }).slice(0, 20);
    var game = linked.filter(function (m) { return m.types.indexOf("众生之门篇") >= 0; }).slice(0, 60);
    var gameIds = {};
    game.forEach(function (m) { gameIds[m.id] = true; });
    var sekki = linked.filter(function (m) { return m.types.indexOf("節気絵") >= 0 && isCatPost(m); }).slice(0, 300);
    var kisetsu = linked.filter(function (m) { return m.types.indexOf("季節絵") >= 0 && isCatPost(m); }).slice(0, 300);
    var other = linked.filter(function (m) {
      if (!isPrincipalPost(m)) return false;
      if (designIds[m.id] || gameIds[m.id]) return false;
      if (isQaTextMaterial(m)) return false;
      if (isMovieAccountInfo(m)) return false;
      if (m.types.indexOf("節気絵") >= 0 || m.types.indexOf("季節絵") >= 0 || m.types.indexOf("グッズ") >= 0 ||
        m.types.indexOf("FanArt") >= 0 || m.types.indexOf("众生之门篇") >= 0) return false;
      return !hasDesignTag(m);
    }).slice(0, 120);
    var qaSuperset = linked.filter(function (m) {
      return m.types.some(function (t) { return t.indexOf("Q&A") >= 0 || t.indexOf("インタビュー") >= 0 || t.indexOf("小ネタ") >= 0; }) ||
        m.categories.indexOf("小ネタ") >= 0 ||
        m.title.indexOf("Q&A") >= 0 || m.title.indexOf("インタビュー") >= 0 || m.title.indexOf("訪談") >= 0 || m.title.indexOf("小ネタ") >= 0 ||
        // 「情報」Type は投稿者を問わず全件（オーナー指示、
        // 2026-12-31: スタッフの画像でも「情報」の場合は
        // 公式資料に表示する。本体 getCharacter と同じ）。
        m.types.indexOf("情報") >= 0 ||
        // 「鹿野那声」(オーナー指定、2026-12-31): Type 声・
        // 劇場版2 のみのため通常の条件では届かないが、鹿野の
        // 公式資料「情報」に表示する（本体 getCharacter と同じ）。
        m.id === "27bd5589-0035-8051-9c9c-cee380ac22f7";
    }).slice(0, 500);
    var qa = qaSuperset.filter(function (m) {
      return isQaTextMaterial(m) || (m.types.indexOf("情報") >= 0 && !designIds[m.id]) ||
        m.id === "27bd5589-0035-8051-9c9c-cee380ac22f7";
    });
    var eventSuperset = linked.filter(function (m) {
      if (m.categories.some(function (cat) { return cat.indexOf("メニュー") >= 0; })) return false;
      return m.types.indexOf("Cafe") >= 0 || m.types.indexOf("イベント") >= 0 || m.types.indexOf("Event") >= 0 || m.types.indexOf("Game") >= 0 ||
        m.title.indexOf("快闪") >= 0 || String(m.textNote || "").indexOf("快闪") >= 0 || m.title.indexOf("ポップアップ") >= 0;
    }).slice(0, 300);
    var eventMats = eventSuperset.filter(isEventMaterial);
    var goods = linked.filter(function (m) { return m.types.indexOf("グッズ") >= 0; });
    var scar = [], apron = [];
    if (parts[0] === "无限") {
      var EPISODE_WORK_TYPES = ["蓝溪镇", "TVアニメ版", "劇場版1", "劇場版2", "番外編漫画"];
      var isEpisodeRow = function (m) { return m.types.some(function (t) { return EPISODE_WORK_TYPES.indexOf(t) >= 0; }); };
      var catCands = linked.filter(function (m) {
        return m.categories.indexOf("傷") >= 0 || m.categories.indexOf("エプロン") >= 0;
      }).slice(0, 300);
      scar = catCands.filter(function (m) { return m.categories.indexOf("傷") >= 0 && !isEpisodeRow(m); });
      apron = catCands.filter(function (m) { return m.categories.indexOf("エプロン") >= 0 && !isEpisodeRow(m); });
    }
    var fanart = linked.slice(0, 120).filter(function (m) {
      return m.types.indexOf("グッズ") < 0 && !gameIds[m.id] && isStaffFanart(m);
    });
    var early = [];
    if (parts[0] === "比丢" || parts[0] === "嘿咻") {
      early = other.filter(function (m) {
        if (!m.postedAt || m.postedAt > "2018-12-31") return false;
        if (!m.imageUrl) return false;
        if (m.types.indexOf("TVアニメ版") >= 0 && /^第\d+话/.test(m.title)) return false;
        var uid = materialWeiboUid(m);
        if (uid === "2019071187" || uid === "1260555362") return true;
        return authorKeys(m.author).some(function (k) { return k === "罗小黑cat" || k === "mtjj" || k === "mtjj木头"; });
      });
    }
    return { linked: linked, design: design, setting: setting, sekki: sekki, kisetsu: kisetsu, other: other, qa: qa, event: eventMats, goods: goods, scar: scar, apron: apron, fanart: fanart, early: early };
  }
  function designGroupsOf(design) {
    var workOf = function (m) {
      return (m.types.indexOf("劇場版2") >= 0 || m.types.indexOf("罗小黑战记2设计稿") >= 0 || m.types.indexOf("罗小黑战记2设计手稿") >= 0) ? "劇場版2" : "劇場版1";
    };
    return ["劇場版1", "劇場版2"].map(function (w) {
      return {
        work: w,
        items: design.filter(function (m) { return workOf(m) === w; })
          .slice().sort(function (a, b) {
            return a.charaNames.length - b.charaNames.length || (b.postedAt || "").localeCompare(a.postedAt || "");
          }).slice(0, 8)
      };
    }).filter(function (g) { return g.items.length > 0; });
  }

  /* ---------------- 情報テーブル（本体の CharacterQaTable） ---------------- */
  function qaPartsOfText(text) {
    var cutNextQ = function (s) { return (s.split(/\sQ[：:（(]/)[0] || s).trim(); };
    if (!text || !String(text).trim()) return { isQa: false, question: "", answer: "" };
    var raw = String(text).replace(/\s+/g, " ").trim().replace(/^【[^】]*】\s*/, "");
    var em = /Q[（(][^）)]*[）)][:：]\s*(.+?)\s*A[（(][^）)]*[）)][:：]\s*(.+)$/.exec(raw);
    if (em && em[1] && em[2]) return { isQa: true, question: em[1].trim(), answer: cutNextQ(em[2]) };
    var am = /Q[:：]\s*(.+?)\s*A[:：]\s*(.+)$/.exec(raw);
    if (am && am[1] && am[2]) return { isQa: true, question: am[1].trim(), answer: cutNextQ(am[2]) };
    var qm = /Q[:：]\s*(.+?)\s([^\s:：]{1,12})[:：]\s*(.+)$/.exec(raw);
    if (qm && qm[1] && qm[3]) return { isQa: true, question: qm[1].trim(), answer: cutNextQ(qm[3]) };
    return { isQa: false, question: "", answer: "" };
  }
  function qaAnswerJpOf(m) {
    if (!m.translation || !String(m.translation).trim()) return { answerer: m.author, answer: "" };
    var cutNextQ = function (s) { return s.split(/\sQ[：:（(]/)[0] || s; };
    var raw = String(m.translation).replace(/\s+/g, " ").trim();
    var am = /A[（(]([^）)]{1,24})[）)][:：]\s*(.+)$/.exec(raw);
    if (am) return { answerer: m.author || am[1] || null, answer: cutNextQ(am[2] || raw) };
    var qm = /Q[:：]\s*(.+?)\s([^\s:：]{1,12})[:：]\s*(.+)$/.exec(raw);
    if (qm) return { answerer: m.author || qm[2] || null, answer: cutNextQ(qm[3] || raw) };
    var statement = raw.replace(/^【[^】]*】\s*/, "");
    return { answerer: m.author, answer: statement || cleanXTitle(m.title) };
  }
  function qaDisplayOf(qaPool, nameSet) {
    var names = Object.keys(nameSet);
    var isMtjjPoster = function (m) {
      return authorKeys(m.author).some(function (k) { return k === "mtjj" || k === "mtjj木头" || k === "木头"; });
    };
    var items = qaPool.filter(function (m) {
      // 「情報」Type の投稿は投稿者を問わず Chara リンク
      // だけで表示する（オーナー指示、2026-12-31: スタッフ
      // の画像でも「情報」の場合は公式資料に表示する。
      // 本体 CharacterDetailView と同じ）。
      if (m.types.indexOf("情報") >= 0) return true;
      var parts = qaPartsOfText(m.translation);
      var haystack = [m.title, parts.question, parts.answer, m.synopsis || "", m.translation || ""].join("\n");
      return names.some(function (n) { return n.length > 0 && haystack.indexOf(n) >= 0; });
    });
    items.sort(function (a, b) {
      return (isMtjjPoster(b) ? 1 : 0) - (isMtjjPoster(a) ? 1 : 0) ||
        (b.postedAt || b.releaseAt || "").localeCompare(a.postedAt || a.releaseAt || "");
    });
    return items;
  }
  function highlightHtml(text, names) {
    var t = maskHiddenNames(String(text || ""));
    var usable = names.filter(function (n) { return n && HIDDEN_DISPLAY_NAMES.indexOf(n) < 0; })
      .filter(function (n, i, a) { return a.indexOf(n) === i; })
      .sort(function (a, b) { return b.length - a.length; });
    var out = esc(t);
    usable.forEach(function (n) {
      var en = esc(n);
      if (en) out = out.split(en).join('<mark class="hl">' + en + "</mark>");
    });
    return out;
  }
  // 本体の CharacterQaTable 相当（2026-12-28 仕様・専用仕様
  // 「『情報』表」）: ヘッダー行は年月日／投稿者／内容の3列
  // （内容は2列分）。Q&A は左にQの日本語・右にAの日本語の
  // 2列、Q&A以外は2列を結合して1列に要約だけを出す。内容
  // セルのクリックで詳細ポップアップ（日本語のみ）。
  function qaTableHtml(items, nameSet) {
    var names = Object.keys(nameSet);
    var h = '<div class="char-tblbox"><table class="char-tbl qa"><thead><tr>' +
      "<th>年月日</th><th>投稿者</th><th colspan=\"2\">内容</th></tr></thead><tbody>";
    items.forEach(function (m) {
      var summary = m.synopsis || (qaAnswerJpOf(m).answer || cleanXTitle(m.title));
      h += "<tr>" + infoRowCellsHtml(m, m.author || "", summary, names, true) + "</tr>";
    });
    return h + "</tbody></table></div>";
  }
  /* 設定図のタイル（本体 CharacterDetailView の設定図セクションと
     同じ）: 各投稿の全画像（メイン＋追加画像）を1枚ずつ AType
     タイルにする。ゲートを通らない資料はタイル自体を出さない
     （本体では summary の画像が落とされ、タイルが立たない）。
     タイルはその資料のページへつなぐ（本体の画像インデックス
     指定は静的版の資料ページに無いため、ページへのリンクが
     静的版の等価形）。 */
  function settingTilesOf(items) {
    var tiles = [];
    items.forEach(function (m) {
      var main = gatedImageUrl(m);
      if (!main) return;
      [main].concat(m.extraImages || []).forEach(function (src, i) {
        tiles.push({ m: m, src: src, img: i });
      });
    });
    return tiles;
  }
  function settingTilesHtml(tiles) {
    return '<div class="tile-grid">' + tiles.map(function (t) {
      var title = cleanXTitle(t.m.title);
      return '<a class="mat-tile" href="#/material/' + encodeURIComponent(t.m.id) + '" aria-label="資料「' + esc(title) + '」を開く">' +
        imgTag(t.src, title, "", "glyph") + "</a>";
    }).join("") + "</div>";
  }

  /* ---------------- 季節絵（本体の SeasonalBlocks） ---------------- */
  var LICHUN = {
    2011: "2011-02-04", 2012: "2012-02-04", 2013: "2013-02-04", 2014: "2014-02-04",
    2015: "2015-02-04", 2016: "2016-02-04", 2017: "2017-02-03", 2018: "2018-02-04",
    2019: "2019-02-04", 2020: "2020-02-04", 2021: "2021-02-03", 2022: "2022-02-04",
    2023: "2023-02-04", 2024: "2024-02-04", 2025: "2025-02-03", 2026: "2026-02-04",
    2027: "2027-02-04"
  };
  function seasonCycleYear(date) {
    var years = Object.keys(LICHUN).map(Number).sort(function (a, b) { return a - b; });
    var cycle = years[0] - 1;
    years.forEach(function (y) { if (date >= LICHUN[y]) cycle = y; });
    return cycle;
  }
  function isJieqiMatrixYear(y) { return y === 2016 || (y >= 2018 && y <= 2026); }
  var SEASON_FESTIVALS = [
    ["春節", /春節|春节|新春/], ["元宵", /元宵|汤圆|湯圓/], ["端午", /端午|粽子/],
    ["七夕", /七夕/], ["中秋", /中秋|月饼|月餅/], ["重陽", /重阳|重陽/],
    ["国慶節", /国庆|国慶/], ["クリスマス", /クリスマス|圣诞|聖誕|Christmas/i],
    ["ハロウィン", /ハロウィン|万圣|萬聖|Halloween/i], ["バレンタイン", /バレンタイン|情人/],
    ["子どもの日", /六一|子どもの日|儿童|兒童/], ["メーデー", /五一|メーデー|劳动|労働/],
    ["元旦", /元旦|新年/]
  ];
  var FESTIVAL_ORDER = ["春節", "元宵", "メーデー", "子どもの日", "端午", "七夕", "中秋", "国慶節", "重陽", "ハロウィン", "クリスマス", "元旦", "バレンタイン"];
  function seasonFestivalOf(m) {
    var hay = m.title + "\n" + m.categories.join("\n");
    for (var i = 0; i < SEASON_FESTIVALS.length; i++) {
      if (SEASON_FESTIVALS[i][1].test(hay)) return SEASON_FESTIVALS[i][0];
    }
    return null;
  }
  function seasonThumbHtml(m) {
    var extra = (m.pictureEra ? "（絵の時代：" + m.pictureEra + "）" : "") + (m.illustrator ? "（絵師：" + m.illustrator + "）" : "");
    var inner = m.imageUrl
      ? '<img src="' + esc(m.imageUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" data-glyph="' + esc(glyphChar(cleanXTitle(m.title))) + '" data-glyphcls="season-glyph">'
      : '<span class="season-glyph" aria-hidden="true">' + esc(glyphChar(cleanXTitle(m.title))) + "</span>";
    return '<a class="season-thumb" href="#/material/' + encodeURIComponent(m.id) + '" aria-label="資料「' + esc(cleanXTitle(m.title)) + '」を開く' + esc(extra) + '" title="' + esc(cleanXTitle(m.title) + extra) + '">' + inner + "</a>";
  }
  function jieqiYearHeadHtml(year, illustrators) {
    /* 本体の JieqiYearHead と同じ（オーナー指示、2027-01-01）:
       マトリクス内には年だけを出し、絵師・テーマは年の
       マウスオーバーで開くツールチップの中にだけ出す
       （コメントも本体のポップアップと同じ内容・順序）。
       表示するものが何も無い年にはツールチップ自体を付けない。 */
    var info = (D.jieqiYearInfo || {})[year];
    var hasTip = illustrators.length > 0 ||
      !!(info && (info.themeJp || info.mtjjCommentJp || info.illustratorCommentJp));
    var h = '<span class="jieqi-head">' + year + "年";
    if (hasTip) {
      var tip = "";
      if (illustrators.length) tip += '<span class="jieqi-tip-line">絵師：' + esc(illustrators.join("・")) + "</span>";
      if (info && info.themeJp) tip += '<span class="jieqi-tip-line">テーマ：' + esc(info.themeJp) + (info.theme && info.theme !== info.themeJp ? "（" + esc(info.theme) + "）" : "") + "</span>";
      if (info && info.mtjjCommentJp) {
        tip += '<span class="jieqi-tip-label">MTJJ木头のコメント</span><span class="jieqi-tip-text">' + esc(info.mtjjCommentJp) + "</span>";
        if (info.mtjjComment) tip += '<span class="jieqi-tip-orig">' + esc(info.mtjjComment) + "</span>";
      }
      if (info && info.illustratorCommentJp) {
        tip += '<span class="jieqi-tip-label">絵師のコメント</span><span class="jieqi-tip-text">' + esc(info.illustratorCommentJp) + "</span>";
        if (info.illustratorComment) tip += '<span class="jieqi-tip-orig">' + esc(info.illustratorComment) + "</span>";
      }
      h += '<span class="jieqi-tip" role="tooltip">' + tip + "</span>";
    }
    return h + "</span>";
  }
  function seasonalBlocksHtml(items) {
    var cells = {}, years = {}, festivalCells = {}, festivalYears = {}, festivalCols = {}, others = [];
    items.forEach(function (m) {
      if (m.categories.indexOf("2018-番外") >= 0) {
        // 2018-番外（オーナー指示、2026-12-31: 2018番外編は2018の
        // 行に表示）: 専用ブロックは作らず、本体の SeasonalBlocks と
        // 同じくメインの節気絵マトリクスの、その絵のサイクル年の行
        // （2018）に入れる。節気名は seasonTermOf、無ければタイトル
        // そのものが節気名のときだけ採用する。読み取れない絵は
        // セルを持たない（本体と同じ）。
        var bTitleTerm = SOLAR_TERMS.indexOf(cleanXTitle(m.title)) >= 0 ? cleanXTitle(m.title) : null;
        var bTerm = seasonTermOf(m) || bTitleTerm;
        if (bTerm && m.postedAt) {
          var by = seasonCycleYear(m.postedAt);
          years[by] = true;
          var bkey = by + "|" + bTerm;
          (cells[bkey] || (cells[bkey] = [])).push(m);
        }
        return;
      }
      var term = seasonTermOf(m);
      if (term && m.postedAt) {
        var cycleYear = seasonCycleYear(m.postedAt);
        if (!isJieqiMatrixYear(cycleYear)) { others.push(m); return; }
        // 2018年の節気図は2017年として表示（オーナー指示、
        // 2026-12-31）: 通常の2018サイクルの節気絵は2017行へ、
        // 2018行は上の 2018-番外 が担う（本体と同じ）。
        var y = cycleYear === 2018 ? 2017 : cycleYear;
        years[y] = true;
        var key = y + "|" + term;
        (cells[key] || (cells[key] = [])).push(m);
        return;
      }
      var fest = term ? null : seasonFestivalOf(m);
      if (fest && m.postedAt) {
        var fy = Number(m.postedAt.slice(0, 4));
        if (isFinite(fy) && fy > 0) {
          festivalYears[fy] = true;
          festivalCols[fest] = true;
          var fk = fy + "|" + fest;
          (festivalCells[fk] || (festivalCells[fk] = [])).push(m);
          return;
        }
      }
      others.push(m);
    });
    var cellHtml = function (cell) {
      if (!cell || !cell.length) return '<div class="season-cells"><span class="season-empty" aria-hidden="true"></span></div>';
      return '<div class="season-cells">' + cell.map(seasonThumbHtml).join("") + "</div>";
    };
    var illustratorsByYear = function (cellMap, yearList) {
      var out = {};
      yearList.forEach(function (y) {
        var names = [];
        SOLAR_TERMS.forEach(function (t) {
          (cellMap[y + "|" + t] || []).forEach(function (m) {
            if (m.illustrator && names.indexOf(m.illustrator) < 0) names.push(m.illustrator);
          });
        });
        out[y] = names;
      });
      return out;
    };
    var matrixHtml = function (cellMap, yearList, illus) {
      var h = '<div class="season-wrap"><table class="season-tbl"><thead><tr><th class="yh">年</th>' +
        SOLAR_TERMS.map(function (t) { return "<th>" + esc(t) + "</th>"; }).join("") + "</tr></thead><tbody>";
      yearList.forEach(function (y) {
        h += "<tr><th>" + jieqiYearHeadHtml(y, illus[y] || []) + "</th>" +
          SOLAR_TERMS.map(function (t) { return "<td>" + cellHtml(cellMap[y + "|" + t]) + "</td>"; }).join("") + "</tr>";
      });
      return h + "</tbody></table></div>";
    };
    var h = "";
    var yearList = Object.keys(years).map(Number).sort(function (a, b) { return b - a; });
    if (yearList.length) {
      h += '<div class="season-block"><h3>●節気絵</h3>' + matrixHtml(cells, yearList, illustratorsByYear(cells, yearList)) + "</div>";
    }
    var festivalYearList = Object.keys(festivalYears).map(Number).sort(function (a, b) { return b - a; });
    var festivalColList = FESTIVAL_ORDER.filter(function (f) { return festivalCols[f]; });
    if (festivalYearList.length) {
      var fh = '<div class="season-block"><h3>●季節絵</h3><div class="season-wrap"><table class="season-tbl"><thead><tr><th class="yh">年</th>' +
        festivalColList.map(function (f) { return "<th>" + esc(f) + "</th>"; }).join("") + "</tr></thead><tbody>";
      festivalYearList.forEach(function (y) {
        fh += '<tr><th><span style="white-space:nowrap">' + y + "年</span></th>" +
          festivalColList.map(function (f) { return "<td>" + cellHtml(festivalCells[y + "|" + f]) + "</td>"; }).join("") + "</tr>";
      });
      h += fh + "</tbody></table></div></div>";
    }
    if (others.length) {
      h += '<div class="season-block"><h3>●そのほか（' + others.length + '件）</h3>' +
        groupMaterialsByYear(others).map(function (g) {
          return '<h5 class="season-year">' + (g.year == null ? "年不明" : g.year + "年") + "<span>" + g.items.length + "件</span></h5>" + crowGrid(g.items);
        }).join("") + "</div>";
    }
    return h;
  }

  /* ---------------- 形態・Gameの姿（本体は画像のある形態だけ、57pxタイル） ---------------- */
  function formsHtml(c, forms, label, withWikiSource) {
    /* 書き出しデータの形態エントリは { label, image }（image は
       assets/img/ のコピー。画像の無い形態は本体と同じく出さない） */
    var withImg = forms.filter(function (f) { return f.image; });
    if (!withImg.length) return "";
    return '<section class="char-sec"><h2 class="char-h2">' + esc(label) + '</h2><div class="form-tiles">' +
      withImg.map(function (f) {
        var alt = charNameParts(c)[0] + "の" + f.label + (withWikiSource ? "（罗小黑百科の画像）" : "");
        return '<figure class="form-tile"><img src="' + esc(f.image) + '" alt="' + esc(alt) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.style.display=\'none\'">' +
          '<figcaption class="flabel">' + esc(f.label) + "</figcaption></figure>";
      }).join("") + "</div></section>";
  }
  /* ---------------- 関係 ---------------- */
  function relationsHtml(c) {
    var rels = (c.relations || []).filter(function (r) { return r.name && r.relation; });
    if (!rels.length) return "";
    return '<section class="char-sec"><h2 class="char-h2">関係</h2><ul class="rel-list">' + rels.map(function (r) {
      var target = charByName[r.name];
      var face = target && target.imageUrl
        ? '<img src="' + esc(target.imageUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" data-glyph="' + esc(glyphChar(r.name)) + '" data-glyphcls="rel-glyph">'
        : '<span class="rel-glyph" aria-hidden="true">' + esc(glyphChar(r.name)) + "</span>";
      var inner = face + '<span class="rel-chip">' + esc(r.relation) + '</span><span class="rel-name">' + esc(r.name) +
        (target && target.nameJp && target.nameJp !== r.name ? '<span class="rel-name jp">' + esc(maskHiddenNames(target.nameJp)) + "</span>" : "") + "</span>";
      if (target) return '<li><a class="rel-row" href="#/character/' + encodeURIComponent(target.id) + '">' + inner + "</a></li>";
      return '<li><span class="rel-row">' + inner + "</span></li>";
    }).join("") + "</ul></section>";
  }
  /* ---------------- TimeLine（本体と同じ一覧。ポップアップは出さない） ---------------- */
  function timelineHtml(events) {
    if (!events.length) return "";
    return '<section class="char-sec"><div><button type="button" class="toggle-head" data-toggle aria-expanded="false" aria-label="TimeLineの表示を切り替える">' +
      '<span class="chev">▶</span>TimeLine（' + events.length + '件）</button>' +
      '<div data-toggle-body hidden><div class="tl-box">' + events.map(function (e) {
        return '<div class="tl-row"><span class="era">' + esc(e.eraLabel) + '</span><span class="ev">' + esc(e.event) + "</span></div>";
      }).join("") + "</div></div></div></section>";
  }
  /* ---------------- 登場作品の一覧（本体の showcase） ---------------- */
  /* ペア行の内側は必ず div で組む（本体の React 構造と同じ:
     li の中に div を挟んでもう1つ li を置く形は、文字列を
     innerHTML で解釈する静的版では HTML パーサが外側の li と
     div を自動で閉じてしまい、余った </div> がタブ本体
     （#char-tab-body）まで閉じる。その結果、登場作品タブの
     残り（話グリッド・関係・TimeLine）がタブ本体の外に漏れ、
     FanArt 等の他タブへ切り替えても公式資料が残って表示され
     続けた（2027-01-01 根本原因。parity-method 規則20）。
     li を返す部品を別の li で包まないこと。 */
  function showcaseItemHtml(row, sRows, posters, inPair) {
    var workLink = row.tab
      ? '<a class="work-link" href="#/materials?tab=' + row.tab + '">' + esc(row.label) + "</a>"
      : '<span class="work-plain">' + esc(row.label) + "</span>";
    var posterKey = row.key === "劇場版" ? "m1" : row.key === "劇場版2" ? "m2" : null;
    var poster = posterKey ? posters[posterKey] : null;
    var body;
    if (poster) {
      body = '<a class="poster-link" href="#/materials?tab=' + row.tab + '" aria-label="' + esc(posterAlt(poster)) + '">' +
        imgTag(poster.imageUrl, cleanXTitle(poster.title), "", "glyph") +
        '<span class="plabel">' + esc(row.label) + "</span></a>";
    } else {
      body = workLink;
    }
    if (row.episodes.length) {
      body += '<div class="ep-icons">' + row.episodes.map(function (ep) {
        var band = ep.no != null ? "第" + ep.no + "話" : cleanXTitle(ep.m.title);
        /* 登場回は本体と同じく各話ページへ（TV は
           #/episode/、藍渓鎮・番外編漫画は #/chapter/。
           2027-01-01 に藍渓鎮・番外編漫画も専用ページ化） */
        var href = row.episodeWork === "tv"
          ? "#/episode/" + encodeURIComponent(ep.m.id)
          : (row.episodeWork === "lanxi" || row.episodeWork === "bangai")
            ? "#/chapter/" + row.episodeWork + "/" + encodeURIComponent(ep.m.id)
            : "#/material/" + encodeURIComponent(ep.m.id);
        return '<a class="mat-tile" href="' + href + '" aria-label="資料「' + esc(cleanXTitle(ep.m.title)) + '」を開く">' +
          imgTag(ep.image.imageUrl, cleanXTitle(ep.m.title), "", "glyph") +
          '<span class="band">' + esc(band) + "</span></a>";
      }).join("") + "</div>";
    }
    return inPair
      ? '<div class="show-row">' + body + "</div>"
      : '<li class="show-row">' + body + "</li>";
  }
  function showcaseHtml(sRows, posters) {
    var pairKeys = { "劇場版": 1, "劇場版2": 1 };
    var hasPair = sRows.some(function (r) { return r.key === "劇場版"; }) && sRows.some(function (r) { return r.key === "劇場版2"; });
    var h = "";
    var i = 0;
    while (i < sRows.length) {
      var row = sRows[i];
      if (hasPair && pairKeys[row.key]) {
        var group = sRows.filter(function (r) { return pairKeys[r.key]; });
        h += '<li class="show-row"><div class="show-pair">' + group.map(function (r) { return showcaseItemHtml(r, sRows, posters, true); }).join("") + "</div></li>";
        while (i < sRows.length && pairKeys[sRows[i].key]) i++;
        continue;
      }
      h += showcaseItemHtml(row, sRows, posters);
      i++;
    }
    return '<ul class="show-list">' + h + "</ul>";
  }
  function posterAlt(m) {
    var base = cleanXTitle(m.title);
    var alt = m.title && m.title !== base ? base + "（" + m.title + "）" : base;
    return m.author ? alt + "（出典：" + m.author + "）" : alt;
  }

  function renderCharacter(app, id) {
    var c = charById[id];
    if (!c) { app.innerHTML = backLink("#/characters", "キャラクター一覧") + '<p class="empty-note">キャラクターが見つかりませんでした。</p>'; return; }
    var primary = charNameParts(c)[0] || c.name;
    var face = c.imageUrl
      ? '<img class="avatar" src="' + esc(c.imageUrl) + '" alt="' + esc(c.imageAlt || primary) + '" loading="lazy" referrerpolicy="no-referrer" data-glyph="' + esc(glyphChar(primary)) + '" data-glyphcls="avatar-glyph">'
      : '<span class="avatar-glyph" aria-hidden="true">' + esc(glyphChar(primary)) + "</span>";
    var jpLine = "";
    /* 本体のヘッダーと同じ (owner spec, 2027-01-02): 日本名が
       中国名と全く同じ字のときは日本名を出さない（日本語読み
       があればそれだけを出す）。 */
    if (c.nameJp && (c.nameJp !== primary || c.jpYomi)) {
      jpLine = '<p class="name-jp"><span class="name-lang">JP</span> ' +
        (c.nameJp !== primary ? esc(maskHiddenNames(c.nameJp)) : "") +
        (c.jpYomi ? ' <span class="name-sub">' + esc(c.jpYomi) + "</span>" : "") + "</p>";
    }
    var sub = "";
    if (c.pinyin || c.yomi) {
      sub = '<p class="name-sub">' + esc([c.pinyin, c.yomi].filter(Boolean).join(" ")) + "</p>";
    }
    var nameSet = appearNameSetOf(c);
    var vGroups = voiceGroupsOf(c);
    var tEvents = timelineEventsForChar(c);
    var pools = charPoolsOf(c);
    var sRows = showcaseRowsOf(c, vGroups, nameSet);
    var wRows = workTableOf(c, vGroups, sRows, tEvents);
    var designGroups = designGroupsOf(pools.design);
    var qaItems = qaDisplayOf(pools.qa, nameSet);
    var posters = { m1: chinesePosterOf("m1"), m2: chinesePosterOf("m2") };
    var seasonalItems = [];
    var seen = {};
    pools.sekki.concat(pools.kisetsu).forEach(function (m) {
      if (!seen[m.id]) { seen[m.id] = true; seasonalItems.push(m); }
    });

    var tabs = [];
    var tojoBody = showcaseHtml(sRows, posters) + relationsHtml(c) + timelineHtml(tEvents);
    if (wRows.length || sRows.length || (c.intro && String(c.intro).trim()) || (c.relations || []).length || tEvents.length)
      tabs.push({ id: "tojo", label: "登場作品", body: tojoBody });
    var officialBody = "";
    if (designGroups.length) {
      officialBody += sectionTitle("設計", pools.design.length + "件") + designGroups.map(function (g) {
        return '<h3 class="group-title">' + esc(g.work) + "</h3>" + tileGrid(g.items);
      }).join("");
    }
    /* 設定図（本体と同じく設計の次に置く。2027-01-01 parity fix:
       静的版にセクション自体が無かった） */
    var settingTiles = settingTilesOf(pools.setting || []);
    if (settingTiles.length) {
      officialBody += sectionTitle("設定図", settingTiles.length + "件") + settingTilesHtml(settingTiles);
    }
    if (qaItems.length) {
      /* 表示形式（本体 CharacterDetailView と同じ、オーナー指示
         2026-12-31）: 公式資料の「情報」では、画像がある資料は
         AType タイルで出し、画像の無い資料だけを情報テーブルに
         残す。画像の有無は本体の materialImage（ゲート適用後）と
         同じ gatedImageUrl で判定する（番外編漫画の兄弟行の
         出し分けと同じ述語）。静的版は全件を表に入れていたため、
         画像がある資料が AType になっていなかった
         （2027-01-01 parity fix）。見出しの件数は本体と同じく
         両方の合計。 */
      var qaImageItems = qaItems.filter(function (m) { return gatedImageUrl(m) != null; });
      var qaTextItems = qaItems.filter(function (m) { return gatedImageUrl(m) == null; });
      officialBody += sectionTitle("情報", qaItems.length + "件");
      if (qaImageItems.length) officialBody += '<div style="margin-bottom:12px">' + tileGrid(qaImageItems) + "</div>";
      if (qaTextItems.length) officialBody += qaTableHtml(qaTextItems, nameSet);
    }
    if (pools.scar.length) officialBody += sectionTitle("傷", pools.scar.length + "件") + tileGrid(pools.scar);
    if (pools.apron.length) officialBody += sectionTitle("エプロン", pools.apron.length + "件") + tileGrid(pools.apron);
    if (pools.early.length) officialBody += sectionTitle("初期の投稿画像", pools.early.length + "件") + tileGrid(pools.early);
    if (designGroups.length || settingTiles.length || qaItems.length || pools.scar.length || pools.apron.length || pools.early.length)
      tabs.push({ id: "official", label: "公式資料", body: officialBody });
    if (pools.sekki.length || pools.kisetsu.length)
      tabs.push({ id: "kisetsu", label: "季節絵", body: seasonalBlocksHtml(seasonalItems) });
    if (pools.event.length)
      tabs.push({ id: "event", label: "Event", body: sectionTitle("Event", pools.event.length + "件") + tileGrid(pools.event) });
    if (pools.fanart.length)
      tabs.push({ id: "fanart", label: "FanArt", body: sectionTitle("FanArt", pools.fanart.length + "件") + tileGrid(pools.fanart) });
    if (pools.goods.length)
      tabs.push({ id: "goods", label: "Goods", body: sectionTitle("Goods", pools.goods.length + "件") + tileGrid(pools.goods) });

    var tables = [profileTableHtml(c), worksTableHtml(wRows)].filter(Boolean)
      .map(function (t) { return '<div class="char-tblbox">' + t + "</div>"; }).join("");
    var h = backLink("#/characters", "キャラクター一覧") +
      '<div class="profile-head">' + face +
      '<div style="min-width:0"><h1 class="char-name"><span class="name-lang">CN</span> <span class="name-main">' + esc(primary) + "</span>" + speakBtn(primary) + "</h1>" + sub + jpLine + "</div></div>" +
      (tables ? '<div class="char-tables">' + tables + "</div>" : "") +
      formsHtml(c, c.forms || [], "形態", true) +
      formsHtml(c, c.gameForms || [], "Gameの姿", false);
    if (tabs.length) {
      h += '<div class="seg-bar" role="group" aria-label="キャラクター詳細タブ">' + tabs.map(function (t, i) {
        return '<button type="button" data-chartab="' + t.id + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' + esc(t.label) + "</button>";
      }).join("") + '</div><div id="char-tab-body">' + tabs[0].body + "</div>";
    }
    /* データが無い場合は表示しない (owner request, 2027-01-02,
       matching the main app): no tabs means no 公式資料 heading
       and no empty-state note. */
    app.innerHTML = h;
    fixImages(app);
    bindToggles(app);
    if (tabs.length) {
      bindSegBar(app, "data-chartab", function (tabId) {
        var t = null;
        tabs.forEach(function (x) { if (x.id === tabId) t = x; });
        if (!t) return;
        var body = document.getElementById("char-tab-body");
        if (!body) return;
        body.innerHTML = t.body;
        fixImages(body);
        bindToggles(body);
      });
    }
  }
  function bindToggles(app) {
    app.querySelectorAll("[data-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var body = btn.parentElement.querySelector("[data-toggle-body]");
        var open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!open));
        btn.querySelector(".chev").textContent = !open ? "▼" : "▶";
        if (body) body.hidden = open;
      });
    });
  }

  /* ---------------- 資料一覧（本体の MaterialsView 相当） ---------------- */
  function materialMatchesQuery(m, query) {
    if (isNeverSearchQuery(query)) return false;
    if (!query) return true;
    var hay = [m.title, m.types.join(" "), m.categories.join(" "), m.charaNames.join(" "),
      m.author || "", m.illustrator || "", m.textNote || "", m.synopsis || ""].join(" ").toLowerCase();
    return hay.indexOf(query) >= 0;
  }
  function renderMaterials(app, params) {
    var type = params.get("type") || "";
    var category = params.get("category") || "";
    var chara = params.get("chara") || "";
    var q = params.get("q") || "";
    var html = topBack() + sectionTitle("資料一覧");
    html += '<p class="sub-note">資料の一覧です。タグ（Type）で絞り込み、キーワード検索ができます。作品別の表示は<a href="#/materials">公式コンテンツ</a>にあります。</p>';
    if (category || chara) {
      html += '<p class="sub-note">絞り込み中：' +
        [category ? "カテゴリ「" + esc(category) + "」" : "", chara ? "キャラクター「" + esc(chara) + "」" : ""].filter(Boolean).join(" ・ ") +
        ' <a href="#/list">解除する</a></p>';
    }
    html += '<div class="list-search"><input id="list-q" type="search" placeholder="タイトル・キャラ・投稿者などで検索" aria-label="資料検索" value="' + esc(q) + '"></div>';
    var typeCounts = {};
    materials.forEach(function (m) { m.types.forEach(function (t) { typeCounts[t] = (typeCounts[t] || 0) + 1; }); });
    var types = Object.keys(typeCounts).sort(function (a, b) { return typeCounts[b] - typeCounts[a]; }).slice(0, 24);
    html += '<div class="filter-row" role="group" aria-label="Typeで絞り込み">' +
      '<button type="button" data-type="" aria-pressed="' + (type === "" ? "true" : "false") + '">すべて</button>' +
      types.map(function (t) {
        return '<button type="button" data-type="' + esc(t) + '" aria-pressed="' + (type === t ? "true" : "false") + '">' + esc(typeLabel(t)) + "（" + typeCounts[t] + "）</button>";
      }).join("") + "</div>";
    html += '<p class="count-note" id="list-count"></p><div id="list-grid"></div>';
    app.innerHTML = html;
    var input = app.querySelector("#list-q");
    var grid = app.querySelector("#list-grid");
    var count = app.querySelector("#list-count");
    var curType = type;
    var draw = function () {
      var query = input.value.trim().toLowerCase();
      var items = materials.filter(function (m) {
        return (!curType || m.types.indexOf(curType) >= 0) &&
          (!category || m.categories.indexOf(category) >= 0) &&
          (!chara || m.charaNames.indexOf(chara) >= 0) &&
          materialMatchesQuery(m, query);
      });
      count.textContent = items.length + "件";
      grid.innerHTML = items.length ? tileGrid(items.slice(0, 600)) : '<p class="empty-note">見つかりませんでした。</p>';
      if (items.length > 600) grid.innerHTML += '<p class="count-note">先頭600件を表示しています。検索で絞り込んでください。</p>';
      fixImages(grid);
    };
    input.addEventListener("input", draw);
    app.querySelectorAll("[data-type]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        curType = btn.getAttribute("data-type") || "";
        app.querySelectorAll("[data-type]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
        draw();
      });
    });
    draw();
  }

  /* ---------------- グッズ詳細（本体の MaterialDetailView の
     グッズ表示を移植、2026-12-27） ----------------
     本体と同じ分岐・構成: X取り込み行は最小レイアウト、それ
     以外は「タイトル＋チップ列＋キャラクターストリップ＋
     2カラム（本文／プロフィール表・リンク・引用元）」。
     リポスト・トーク・Event関連グリッドはサーバー側のリンク
     証拠で計算されるため書き出しデータに無く、出さない。 */
  function chipLink(label, href) {
    var h = 0, s = String(label);
    for (var i = 0; i < s.length; i++) {
      var cp = s.codePointAt(i);
      h = (h * 31 + (cp || 0)) >>> 0;
      if (cp > 0xffff) i++;
    }
    return '<a class="chip cat-' + (h % 8) + '" style="text-decoration:none" href="' + href + '">' + esc(label) + "</a>";
  }
  function historyBackHtml(fallbackHash) {
    return '<a class="back-link" href="' + fallbackHash + '" data-history-back="' + fallbackHash + '">← 戻る</a>';
  }
  /* 本体の GoodsCharaStrip と同じ: タイトル直下に顔タイルで
     キャラクターを示し、未登録のタグはテキストで残す */
  function goodsCharaStripHtml(m) {
    var resolved = [], seenC = {}, unresolved = [];
    (m.charaNames || []).forEach(function (n) {
      var c = charByName[n];
      if (c) { if (!seenC[c.id]) { seenC[c.id] = 1; resolved.push(c); } }
      else unresolved.push(n);
    });
    if (!resolved.length && !unresolved.length) return "";
    var h = '<section aria-label="このグッズのキャラクター" style="margin-top:16px"><h2 class="sect-h">キャラクター</h2>';
    if (resolved.length) h += '<div class="chara-grid" style="margin-top:8px">' + resolved.map(charaTile).join("") + "</div>";
    if (unresolved.length) h += '<p class="unresolved-note">タグ：' + esc(unresolved.join("、")) + "（キャラクターページ未登録）</p>";
    return h + "</section>";
  }
  function hidesOriginalText(types) {
    return types.indexOf("电影番外") >= 0 || types.indexOf("TVアニメ版") >= 0 ||
      types.indexOf("Anime") >= 0 || types.indexOf("TV") >= 0 || types.indexOf("TV版") >= 0;
  }
  function isCommentDerivedText(t) { return !!t && /コメント欄/.test(t); }
  function isIllustratorCommentText(t, illustrator) {
    return !!t && !!illustrator && isCommentDerivedText(t) && String(t).indexOf(illustrator) >= 0;
  }
  /* 本体の SeasonalPoemBlock（lg）と同じ: サイドバーの漢詩 */
  function seasonalPoemBlockHtml(m) {
    if (!(m.poemTitle || m.poemAuthor || m.poemEra || m.poemText || m.poemTranslation)) return "";
    var h = '<div class="side-box" style="padding-bottom:16px"><h4 class="poem-h">漢詩</h4>';
    if (m.poemTitle || m.poemAuthor || m.poemEra) {
      h += '<p class="poem-meta">' + (m.poemTitle ? "『" + esc(m.poemTitle) + "』" : "") +
        (m.poemAuthor ? " " + esc(m.poemAuthor) : "") + (m.poemEra ? "（" + esc(m.poemEra) + "）" : "") + "</p>";
    }
    if (m.poemText) h += '<p class="poem-text2">' + esc(m.poemText) + "</p>";
    if (m.poemTranslation) h += '<h5 class="poem-jp-h">日本語訳</h5><p class="poem-tr2">' + esc(m.poemTranslation) + "</p>";
    var xhsUrl = null;
    [m.url, m.url2, m.url3].forEach(function (u) {
      if (!xhsUrl && u && /xiaohongshu\.com|xhslink\.com|rednote\.com/i.test(u)) xhsUrl = u;
    });
    var quoteLinks = [
      { label: "Weiboの投稿", url: visibleUrl(m.weiboUrl), icon: BRAND_ICONS.weibo },
      { label: "小紅書の投稿", url: xhsUrl, icon: BRAND_ICONS.xiaohongshu }
    ].filter(function (l) { return l.url; });
    if (quoteLinks.length) {
      h += '<div style="margin-top:12px"><p class="quote-src-label">Xでの引用元</p><ul class="quote-src-list">' +
        quoteLinks.map(function (l) { return "<li>" + snsLinksHtml([l]) + "</li>"; }).join("") + "</ul></div>";
    }
    return h + "</div>";
  }
  /* 本体の IllustratorDetailSection のインライン分（行に転記
     された絵師の詳細）と同じ。リンクされた絵師の投稿
     （illustratorPosts）はサーバー計算のため書き出しに無い */
  function illustratorDetailHtml(m) {
    var inlineOriginal = m.illustratorNote ||
      (isIllustratorCommentText(m.textNote, m.illustrator) ? m.textNote : null);
    var inlineJp = m.illustratorNoteJp ||
      (isIllustratorCommentText(m.translation, m.illustrator) ? m.translation : null);
    var inlineUrl = m.illustratorNoteUrl ||
      (inlineOriginal && m.url2 && /weibo\.com/i.test(m.url2) ? m.url2 : null);
    if (!inlineOriginal && !inlineJp) return "";
    var h = '<section style="margin-top:24px" aria-label="絵師による詳細">' + sectionTitle("絵師による詳細");
    if (m.illustrator) h += '<p class="ill-by">絵師：' + staffLinkedTextHtml(m.illustrator) + "</p>";
    h += '<div class="ill-box">';
    if (inlineOriginal) h += '<h3 class="ill-h">' + esc(t("原文")) + '</h3>' + materialTextHtml(inlineOriginal);
    if (inlineJp) h += '<h3 class="ill-h" style="margin-top:12px">日本語訳</h3>' + materialTextHtml(inlineJp);
    if (inlineUrl && visibleUrl(inlineUrl)) {
      h += '<div style="margin-top:12px">' + snsLinksHtml([{ label: "絵師が回答した投稿（Weibo）", url: visibleUrl(inlineUrl), icon: BRAND_ICONS.weibo }]) + "</div>";
    }
    return h + "</div></section>";
  }
  function normalizeEraLabelText(s) {
    return String(s || "").replace(/[\s　]/g, "").replace(/約/g, "").replace(/頃/g, "");
  }
  /* 本体の sekkiCiteOf と同じ */
  function sekkiCiteOf(e) {
    var source = e.sourceText;
    if (!source) return null;
    var segs = String(source).split(/[，、,]/);
    for (var i = 0; i < segs.length; i++) {
      var seg = segs[i];
      if (seg.indexOf("節気絵") < 0) continue;
      var ym = /(\d{4})年/.exec(seg);
      var year = ym ? Number(ym[1]) : null;
      var term = null;
      for (var j = 0; j < SOLAR_TERMS.length; j++) if (seg.indexOf(SOLAR_TERMS[j]) >= 0) { term = SOLAR_TERMS[j]; break; }
      if (!term) for (var v in TERM_VARIANTS) if (seg.indexOf(v) >= 0) { term = TERM_VARIANTS[v]; break; }
      return { year: year, term: term };
    }
    return null;
  }
  /* 資料詳細に TimeLine セクションは置かない（オーナー指示、
     2027-01-01: 詳細ページで TimeLine を表示するのは
     キャラクター詳細のみの仕様。節気絵などの資料詳細では
     表示しない）。本体の SekkiTimelineSection も同日に
     廃止した。絵の日時（pictureDate）は項目表の「日時」行
     で出す。TimeLine ページ（#/history）側から絵への
     リンクは従来どおり（そちらは一覧ページの機能）。 */
  /* 漢詩セクション（本体の本文カラム側・季節絵以外） */
  function poemSectionHtml(m) {
    if (!(m.poemTitle || m.poemAuthor || m.poemEra || m.poemText || m.poemTranslation)) return "";
    var h = '<section class="detail-section"><h2>漢詩</h2>';
    if (m.poemTitle || m.poemAuthor || m.poemEra) {
      h += '<p class="poem-meta" style="margin-top:4px">' + (m.poemTitle ? "『" + esc(m.poemTitle) + "』" : "") +
        (m.poemAuthor ? " " + esc(m.poemAuthor) : "") + (m.poemEra ? "（" + esc(m.poemEra) + "）" : "") + "</p>";
    }
    if (m.poemText) h += '<p class="poem-text2" style="margin-top:8px">' + esc(m.poemText) + "</p>";
    if (m.poemTranslation) h += '<h3 class="poem-jp-h">日本語訳</h3><p class="poem-tr2">' + esc(m.poemTranslation) + "</p>";
    return h + "</section>";
  }
  /* 他の投稿（本体の FollowUpsSection と同じ、オーナー指示
     2026-12-30）: 同じグッズ／イベントグループの他の投稿を
     古い順に並べる。「続報」の見出しも「続報N」のタイトルも
     出さない（オーナー指示 2026-12-30）。登場キャラクター／
     コメントの行は、その投稿に実在する場合だけ出す
     （無いもののラベルは出さない）。 */
  function followUpsHtml(m) {
    if (!promoClassOf(m)) return "";
    var cluster = promoClusterOf(m) || [];
    var sibs = cluster.filter(function (x) {
      return x.id !== m.id && !x.hidden;
    }).sort(function (a, b) {
      return String(a.postedAt || "9999").localeCompare(String(b.postedAt || "9999")) ||
        String(a.title).localeCompare(String(b.title)) ||
        String(a.id).localeCompare(String(b.id));
    });
    if (!sibs.length) return "";
    var rows = sibs.map(function (f, i) {
      var img = gatedImageUrl(f);
      var meta = [fmtDate(f.postedAt), f.author].filter(Boolean).join(" ・ ");
      return '<a class="followup-row" href="#/material/' + encodeURIComponent(f.id) + '">' +
        (img
          ? '<img class="followup-thumb" src="' + esc(img) + '" alt="' + esc(materialAltOf(f)) + '" loading="lazy" referrerpolicy="no-referrer">'
          : '<span class="followup-thumb followup-thumb-empty" aria-hidden="true"></span>') +
        '<span class="followup-main">' +
        (meta ? '<span class="followup-meta">' + esc(meta) + "</span>" : "") +
        (f.charaNames && f.charaNames.length
          ? '<span class="followup-meta">登場キャラクター：' + esc(f.charaNames.join("、")) + "</span>"
          : "") +
        (f.commentCount > 0
          ? '<span class="followup-meta">コメント：' + f.commentCount + "件</span>"
          : "") +
        "</span></a>";
    }).join("");
    return '<section aria-label="同じグッズ・イベントの他の投稿"><div class="followup-list">' + rows + "</div></section>";
  }
  /* 画像ごとのキャラクター（本体の画像別紐づけ、オーナー
     指示 2026-12-30）: その画像に紐づくキャラクターを
     画像の下にチップで出す。紐づけが無い画像には何も
     出さない。 */
  /* 続報グループの一覧表示（仕様「続報の条件」【4】、2026-12-30。
     本体の FollowUpGroupView と同じ）: コメント・投稿リスト・
     テキスト・翻訳は出さず、グループの最新の画像を大きく表示し
     （その右側に、その投稿の投稿日・投稿者・リンクの表も出す）、
     同じグループの画像を AType（.tile-grid = 57px）で投稿日の
     降順に並べる。投稿日は画像の枠外に表示しない（タイルは画像
     のみ）。各画像のクリックで、その投稿の詳細を通常の
     詳細ページのスタイルのポップアップで表示する
     （openFollowupPopup）。「続報」の見出しは出さない。 */
  function renderFollowupGroup(app, m, cluster, from) {
    var members = cluster.slice().sort(function (a, b) {
      return String(b.postedAt || "").localeCompare(String(a.postedAt || "")) ||
        String(a.title).localeCompare(String(b.title)) ||
        String(a.id).localeCompare(String(b.id));
    });
    var backHref = from === "events" ? "#/events" : from === "goods" ? "#/goods" : "#/";
    var backLabel = from === "events" ? "イベント一覧" : from === "goods" ? "グッズ一覧" : "トップ";
    var html = backLink(backHref, backLabel);
    html += '<div class="detail-head"><h1>' + esc(m.title) + "</h1></div>";
    var latest = null, latestImg = null;
    for (var i = 0; i < members.length; i++) {
      var im = gatedImageUrl(members[i]);
      if (im) { latest = members[i]; latestImg = im; break; }
    }
    if (latestImg && latest) {
      /* 最新の画像の右側に、その投稿の投稿日・投稿者・リンクの
         表を出す（仕様「続報の条件」【4】、2026-12-30。本体の
         FollowUpGroupView の QaProfileTable と同じ3項目） */
      var frows = "";
      frows += fieldRow("投稿日", fmtDate(latest.postedAt));
      frows += fieldRow("投稿者", latest.author);
      var flinks = snsLinksHtml([
        { label: "Weibo", url: visibleUrl(latest.weiboUrl), icon: BRAND_ICONS.weibo },
        { label: "X (Twitter)", url: visibleUrl(latest.twitterUrl), icon: BRAND_ICONS.x },
        { label: "リンク", url: visibleUrl(latest.url) },
        { label: "リンク2", url: visibleUrl(latest.url2) },
        { label: "リンク3", url: visibleUrl(latest.url3) }
      ]);
      if (flinks) frows += '<tr><td colspan="2">' + flinks + "</td></tr>";
      html += '<div style="margin-top:12px;display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">' +
        '<div style="flex:1 1 320px;min-width:0"><img class="detail-img" src="' + esc(latestImg) + '" alt="' + esc(materialAltOf(latest)) + '" referrerpolicy="no-referrer" data-glyph="' + esc(glyphChar(latest.title)) + '" data-glyphcls="detail-glyph"></div>' +
        (frows ? '<div style="flex:0 1 300px;width:100%;max-width:340px"><table class="field-table"><tbody>' + frows + "</tbody></table></div>" : "") +
        "</div>";
    }
    html += '<div class="tile-grid" style="margin-top:16px">' + members.map(function (x) {
      var title = cleanXTitle(x.title);
      var img = gatedImageUrl(x);
      var inner = img
        ? imgTag(img, title, "", "glyph")
        : '<span class="glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>";
      return '<a class="mat-tile" href="#/material/' + encodeURIComponent(x.id) + '" data-followup-open="' + esc(x.id) + '" aria-label="' + esc(fmtDate(x.postedAt) || "") + 'の投稿「' + esc(title) + '」の詳細をポップアップで開く">' + inner + "</a>";
    }).join("") + "</div>";
    app.innerHTML = html;
    fixImages(app);
  }
  /* グループの各投稿の詳細ポップアップ（通常の詳細ページの
     スタイル: タイトル・画像・プロフィール表・原文／翻訳の枠・
     引用元。閉じる操作は情報ポップアップと同じ data-info-close）。 */
  function followupDetailHtml(m) {
    var img = gatedImageUrl(m);
    var h = "";
    if (img) h += '<img class="detail-img" src="' + esc(img) + '" alt="' + esc(materialAltOf(m)) + '" referrerpolicy="no-referrer" data-glyph="' + esc(glyphChar(m.title)) + '" data-glyphcls="detail-glyph">';
    var rows = "";
    rows += fieldRow("投稿日", fmtDate(m.postedAt));
    rows += fieldRow("期間", m.period || (m.postedEnd ? fmtDate(m.postedAt) + " 〜 " + fmtDate(m.postedEnd) : null));
    rows += fieldRow("発売日", fmtDate(m.releaseAt));
    rows += fieldRow("投稿者", m.author);
    rows += fieldRow("絵師", m.illustrator);
    rows += fieldRow("価格", m.price != null && m.price > 0 ? Number(m.price).toLocaleString() + " 元" : null);
    rows += fieldRow("日本価格", m.priceJp != null && m.priceJp > 0 ? "¥" + Number(m.priceJp).toLocaleString() : null);
    rows += fieldRow("ISBN", m.isbn);
    rows += fieldRow("販売方法", m.saleMethod);
    /* 出典リンクは本体と同じくプロフィール表の最後の行に
       ブランドアイコンで出す（本体の FollowUpDetailPopup は
       MaterialDetailView そのものを埋め込むため、リンク行を
       含む。2027-01-01 parity fix: このポップアップだけ
       リンク行自体が無かった） */
    var detailLinks = snsLinksHtml([
      { label: "Weibo", url: visibleUrl(m.weiboUrl), icon: BRAND_ICONS.weibo },
      { label: "X (Twitter)", url: visibleUrl(m.twitterUrl), icon: BRAND_ICONS.x },
      { label: "リンク", url: visibleUrl(m.url) },
      { label: "リンク2", url: visibleUrl(m.url2) },
      { label: "リンク3", url: visibleUrl(m.url3) }
    ]);
    if (detailLinks) rows += '<tr><td colspan="2">' + detailLinks + "</td></tr>";
    if (rows) h += '<table class="field-table"><tbody>' + rows + "</tbody></table>";
    if (m.synopsis) h += '<h3 class="group-title">要約</h3><div class="intro-box" style="margin-top:0">' + esc(m.synopsis) + "</div>";
    var original = stripRepostQuoteText(m.textNote);
    var translation = m.translation || null;
    if (original || translation) {
      h += '<div class="tp-boxes' + (original && translation ? " two" : "") + '" style="margin-top:16px">' +
        (original ? '<div class="white-box tp-box"><h3 class="tp-box-h">' + esc(t("原文")) + '</h3>' + materialTextHtml(original) + "</div>" : "") +
        (translation ? '<div class="white-box tp-box"><h3 class="tp-box-h">' + esc(t("翻訳")) + '</h3>' + materialTextHtml(translation) + "</div>" : "") +
        "</div>";
    }
    var quote = quoteBlockHtml(m);
    if (quote) h += '<div style="margin-top:16px">' + quote + "</div>";
    return h;
  }
  function openFollowupPopup(id) {
    var m = matById[id];
    if (!m) return;
    closeInfoPopup();
    var head = [fmtDate(m.postedAt), m.author].filter(Boolean).join("・");
    var host = document.createElement("div");
    host.id = "info-popup";
    host.innerHTML =
      '<button type="button" class="wp-backdrop" data-info-close aria-label="詳細を閉じる"></button>' +
      '<div class="wp-center"><div class="wp-dialog tp-dialog" role="dialog" aria-modal="true" aria-label="資料「' + esc(cleanXTitle(m.title)) + '」の詳細">' +
      '<div class="wp-head"><div style="min-width:0;flex:1"><h3 class="wp-title">' + esc(cleanXTitle(m.title)) + "</h3>" +
      (head ? '<p class="wp-pos">' + esc(head) + "</p>" : "") + "</div>" +
      '<button type="button" class="wp-close" data-info-close>閉じる</button></div>' +
      followupDetailHtml(m) +
      '<p style="margin:16px 0 0"><a class="wp-open" href="#/material/' + encodeURIComponent(m.id) + '" data-info-close>資料ページを開く →</a></p>' +
      "</div></div>";
    document.body.appendChild(host);
    fixImages(host);
  }
  function imageCharaChipsHtml(m, idx) {
    var names = (m.imageCharaNames || [])[idx] || [];
    if (!names.length) return "";
    var chips = names.map(function (n) {
      var c = charByName[n];
      if (!c) return "";
      return '<a class="chip" href="#/character/' + encodeURIComponent(c.id) + '">' + esc(maskHiddenNames(charDisplayName(c))) + "</a>";
    }).join("");
    return chips ? '<p class="chip-row" style="margin-top:6px">' + chips + "</p>" : "";
  }
  /* X取り込み行の最小構成（本体 MaterialDetailView の
     isXImport 分岐）: グッズ詳細（renderGoodsMaterial）と
     汎用の資料詳細（renderMaterial）で共用する。戻り先だけ
     呼び出し側が渡す。 */
  function xImportDetailHtml(m, backHtml) {
    var title = cleanXTitle(m.title);
    var img = gatedImageUrl(m);
    var ownText = stripRepostQuoteText(m.textNote);
    var shownTranslation = m.translation || null;
    var xh = backHtml;
    xh += '<div class="detail-head"><h1>' + esc(title) + "</h1></div>";
    if (img) xh += '<div style="margin-top:16px"><img class="detail-img" data-zoom src="' + esc(img) + '" alt="' + esc(materialAltOf(m)) + '" referrerpolicy="no-referrer" data-glyph="' + esc(glyphChar(title)) + '" data-glyphcls="detail-glyph"></div>';
    if (img) xh += imageCharaChipsHtml(m, 0);
    xh += '<div class="x-link-row">' + snsLinksHtml([
      { label: "X (Twitter)", url: visibleUrl(m.twitterUrl), icon: BRAND_ICONS.x },
      { label: "リンク", url: visibleUrl(m.url) },
      { label: "リンク2", url: visibleUrl(m.url2) }
    ]) + (m.postedAt ? '<span class="x-date">' + esc(fmtDate(m.postedAt)) + "</span>" : "") + "</div>";
    if (shownTranslation) xh += '<section class="detail-section"><h2>' + esc(t("翻訳")) + '</h2>' + materialTextHtml(shownTranslation) + "</section>";
    if (ownText) xh += '<section class="detail-section"><h2>' + esc(t("原文")) + '</h2>' + materialTextHtml(stripXProvenanceText(ownText)) + "</section>";
    var xq = quoteBlockHtml(m);
    if (xq) xh += '<div style="margin-top:20px;max-width:640px">' + xq + "</div>";
    if (m.poemTitle || m.poemAuthor || m.poemEra || m.poemText || m.poemTranslation) xh += poemSectionHtml(m);
    xh += goodsCharaStripHtml(m);
    xh += eventRelatedGridsHtml(m);
    return xh;
  }

  function renderGoodsMaterial(app, m) {
    var title = cleanXTitle(m.title);
    var img = gatedImageUrl(m);
    var isSeasonal = hasType(m, "節気絵") || hasType(m, "季節絵");
    var hideOriginal = hidesOriginalText(m.types);
    var ownText = stripRepostQuoteText(m.textNote);
    var shownTranslation = m.translation || null;
    /* X取り込み行（本体の isXImport 分岐と同じ最小構成。
       総括の例外も本体と同一にする — 2027-01-01 parity fix:
       本体は総括を常に通常の資料詳細形式で出す（オーナー
       指示 2026-12-30）が、静的版の判定には例外が無く、
       総括行が最小構成に落ちる余地があった。分岐の述語は
       例外まで含めて本体と一致させる（規則17）） */
    var isXImport = m.source === "local" && /x\.com\/arrrrrrrr7/i.test(m.twitterUrl || "") && !hasType(m, "総括");
    if (isXImport) {
      app.innerHTML = xImportDetailHtml(m, historyBackHtml("#/goods"));
      fixImages(app);
      return;
    }
    var html = historyBackHtml("#/goods");
    html += '<div class="detail-head"><h1>' + esc(m.title) + "</h1></div>";
    if (m.types.length || m.categories.length) {
      html += '<p class="chip-row">' +
        m.types.map(function (t) { return chipLink(typeLabel(t), "#/list/?type=" + encodeURIComponent(t)); }).join("") +
        m.categories.map(function (t) { return chipLink(t, "#/list/?category=" + encodeURIComponent(t)); }).join("") + "</p>";
    }
    html += goodsCharaStripHtml(m);
    /* プロフィール表（本体の hasProfile と同じ条件・並び） */
    var posted = m.postedAt ? fmtDate(m.postedAt) : "";
    var released = m.releaseAt ? fmtDate(m.releaseAt) : "";
    var priceText = [
      m.price != null && m.price > 0 ? Number(m.price).toLocaleString() + " 元" : null,
      m.priceJp != null && m.priceJp > 0 ? Number(m.priceJp).toLocaleString() + " 円" : null
    ].filter(Boolean).join("／");
    var hasProfile = !!(posted || m.pictureDate || released || m.period || priceText ||
      m.saleMethod || m.isbn || m.author || m.illustrator || m.staffName || m.hana || m.moratta || m.pno != null);
    var rows = "";
    rows += fieldRow("投稿日", posted ? posted + (m.postedEnd ? " 〜 " + fmtDate(m.postedEnd) : "") : null);
    rows += fieldRow("日時", m.pictureDate);
    rows += fieldRow("発売日", released || null);
    rows += fieldRow("期間", m.period);
    rows += fieldRow("価格", priceText || null);
    rows += fieldRow("販売方法", m.saleMethod);
    rows += fieldRow("ISBN", m.isbn);
    if (m.author) rows += "<tr><th>投稿者</th><td>" + (isSeasonal ? staffLinkedTextHtml(m.author) : esc(m.author)) + "</td></tr>";
    if (m.illustrator) rows += "<tr><th>絵師</th><td>" + (isSeasonal ? staffLinkedTextHtml(m.illustrator) : esc(m.illustrator)) + "</td></tr>";
    if (m.staffName) rows += "<tr><th>スタッフ</th><td>" + staffLinkedTextHtml(m.staffName) + "</td></tr>";
    rows += fieldRow("花", m.hana);
    rows += fieldRow("貰った人", m.moratta);
    rows += fieldRow("PNo", m.pno != null ? String(m.pno) : null);
    /* 本文カラム */
    var main = "";
    if (img) {
      main += '<img class="detail-img" src="' + esc(img) + '" alt="' + esc(materialAltOf(m)) + '" referrerpolicy="no-referrer" data-glyph="' + esc(glyphChar(m.title)) + '" data-glyphcls="detail-glyph">';
      main += imageCharaChipsHtml(m, 0);
      /* 画像の下にリンクは出さない（オーナー指示、2026-12-30:
         リンクは右側の項目表／リンクボックスだけに出す） */
    }
    if (m.pictureEra) main += '<section class="detail-section"><h2>絵の時代</h2><p class="body-text">' + esc(m.pictureEra) + "</p></section>";
    if (m.synopsis) main += '<section class="detail-section"><h2>要約</h2><p class="body-text">' + esc(m.synopsis) + "</p></section>";
    if (ownText && !isSeasonal && !hideOriginal) {
      main += '<section class="detail-section"><h2>' + (img ? t("テキスト") : t("原文")) + "</h2>" + materialTextHtml(ownText) + "</section>";
    }
    if (shownTranslation && !(isSeasonal && isCommentDerivedText(shownTranslation))) {
      if (hideOriginal) {
        main += '<section class="detail-section"><h2>' + esc(t("翻訳")) + '</h2><div class="white-box">' + materialTextHtml(shownTranslation) + "</div></section>";
      } else {
        main += '<section class="detail-section"><h2>' + esc(t("翻訳")) + '</h2>' + materialTextHtml(shownTranslation) + "</section>";
      }
    }
    if (!isSeasonal) main += poemSectionHtml(m);
    main += creditsHtml(m);
    /* サイドバー */
    var side = "";
    if (hasProfile && rows) side += '<table class="field-table" style="margin-top:0"><tbody>' + rows + "</tbody></table>";
    if (isSeasonal) side += seasonalPoemBlockHtml(m);
    var linkItems = [
      { label: "Weibo", url: visibleUrl(m.weiboUrl), icon: BRAND_ICONS.weibo },
      { label: "X (Twitter)", url: visibleUrl(m.twitterUrl), icon: BRAND_ICONS.x },
      { label: "リンク", url: visibleUrl(m.url) },
      { label: "リンク2", url: visibleUrl(m.url2) },
      { label: "リンク3", url: visibleUrl(m.url3) }
    ].filter(function (l) { return l.url; });
    if (linkItems.length) {
      side += '<div class="side-box"><h2>リンク</h2><div style="margin-top:8px">' + snsLinksHtml(linkItems) + "</div></div>";
    }
    side += quoteBlockHtml(m);
    html += '<div class="detail-cols"><div>' + main + '</div><div class="detail-side">' + side + "</div></div>";
    if (isSeasonal) html += illustratorDetailHtml(m);
    html += followUpsHtml(m);
    html += eventRelatedGridsHtml(m);
    app.innerHTML = html;
    fixImages(app);
  }

  /* -------- TVアニメ版 各話ページ（本体の EpisodeDetailView、
     統一レイアウトの移植） --------
     本体の各話ページは資料詳細とは別の専用ページで、静的版にも
     同じ専用ページ（#/episode/<資料id>）として存在する
     （2027-01-01新設。それまでは静的版に各話ページ自体が無く、
     話一覧の行が汎用の資料ページへつながっていたため、タイトル・
     プロフィール項目・セクション構成が本体と全く違っていた。
     仕様は page_specs「static」の各話ページ条項）。
     構成は本体の統一レイアウト（2026-12-30）と同一:
     グループタイトル＋日本語タイトル行、チップ行、2カラム
     ［左: グループ統合のメイン画像＋タイトル画像／右: プロ
     フィール表（投稿日・投稿者・本編・リンクアイコン行・原文行）
     ＋スタッフ（クレジット）＋日本語声優］、予告編、あらすじ・
     翻訳（白枠）、登場キャラクター（配音由来・BType）、メモ、
     書誌情報（収録巻）表、山新アテレコ風景、修正箇所、
     リポスト・コメント、前後の話ナビ。関連資料の表は出さない。
     グループ化・統合は本体 EpisodeDetailView と同じ規則
     （開いた行→同番号の兄弟行の順で最初に有る値を採る）。
     原文・山新の話対応・リポスト対応はサーバー導出データ
     （episodeOriginals / episodeAterekko / episodeReposts /
     episodeTranslationLocked / tvPasswordSet）を読みだけし、
     ここでは再判定しない（parity-method 規則15・16）。 */
  function jpVoiceOf(cv) {
    if (!cv) return null;
    var lines = String(cv).split("\n").map(function (s) {
      return s.split("").filter(function (ch) { return ch >= " " && ch !== "\u007f"; }).join("").trim();
    });
    var jp = (lines[1] || "").trim();
    return jp ? jp : null;
  }
  function epOriginalsRowsHtml(n, originals) {
    var h = '<tr><th>原文</th><td><button type="button" class="ep-orig-btn" data-ep-original aria-expanded="false">原文</button></td></tr>';
    originals.forEach(function (s, i) {
      var meta, preCls;
      if (s.language === "原語") {
        /* 本体の原語行と同じ: ファイル名は出さず、行数と
           ダウンロードだけを添える */
        var lines = s.content.split("\n").filter(function (ln) { return ln.trim().length > 0; }).length;
        meta = '<span style="font-size:12px;color:var(--dim)">' + lines + "行</span>";
        preCls = "ep-pre";
      } else {
        meta = '<span style="font-family:monospace;font-size:14px">' + esc(s.fileName) + "</span>" +
          '<span class="ep-lang-chip">' + esc(s.language) + "</span>" +
          '<span style="font-size:12px;color:var(--dim)">' + s.cueCount + "キュー</span>";
        preCls = "ep-pre ep-pre-srt";
      }
      h += '<tr class="ep-orig-body" hidden><td colspan="2">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px">' + meta +
        '<button type="button" class="ep-dl-btn" data-ep-dl="' + esc(String(n)) + ":" + i + '">ダウンロード</button></div>' +
        '<pre class="' + preCls + '">' + esc(s.content) + "</pre></td></tr>";
    });
    return h;
  }
  /* 本体の CreditsList と同じ: 連続する同じ役職を1行にまとめ、
     名前はスタッフアイコン付き・スタッフリンク付きで並べる */
  function epCreditsTableHtml(credits) {
    var groups = [];
    credits.forEach(function (c) {
      var last = groups[groups.length - 1];
      if (last && last.role === c.role) last.names.push(c);
      else groups.push({ role: c.role, roleJp: c.roleJp, names: [c] });
    });
    return '<table class="field-table credits-table" style="margin-top:8px"><tbody>' + groups.map(function (g) {
      var names = g.names.map(function (c) {
        var icon = staffIconByName(c.name);
        var label = (icon ? '<img src="' + esc(icon) + '" alt="" class="ep-credit-icon" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + esc(c.name);
        return c.staffId
          ? '<a href="#/staff/' + encodeURIComponent(c.staffId) + '" class="ep-staff-link">' + label + "</a>"
          : label;
      }).join("　");
      return "<tr><th>" + esc(g.roleJp ? g.role + "（" + g.roleJp + "）" : g.role) + "</th><td>" + names + "</td></tr>";
    }).join("") + "</tbody></table>";
  }
  function renderEpisodeDetail(app, id) {
    var m = matById[id];
    if (!m) { app.innerHTML = backLink("#/materials?tab=tv", "TVアニメ版") + '<p class="empty-note">エピソードが見つかりませんでした。</p>'; return; }
    var pool = contentPool("tv");
    var groups = tvEpisodeGroups(pool);
    var g = null;
    for (var gi2 = 0; gi2 < groups.length; gi2++) {
      if (groups[gi2].members.some(function (x) { return x.id === id; })) { g = groups[gi2]; break; }
    }
    /* 話グループに属さない資料は各話ページにしない（本体でも
       各話ページは話グループのページだけ） */
    if (!g || g.num == null) { renderMaterial(app, id, null); return; }
    var n = g.num;
    /* 統合の順序は本体と同じ: 開いた行→兄弟行（投稿日昇順） */
    var membersAsc = g.members.slice().sort(function (a, b) {
      return (a.postedAt || "").localeCompare(b.postedAt || "") || String(a.title).localeCompare(String(b.title));
    });
    var ordered = [m].concat(membersAsc.filter(function (x) { return x.id !== m.id; }));
    var pick = function (fn) {
      for (var i = 0; i < ordered.length; i++) {
        var v = fn(ordered[i]);
        if (v != null && v !== "") return v;
      }
      return null;
    };
    var groupTitle = tvGroupTitle(g).title;
    var restTitle = groupTitle.replace(/^第\s*\d+(?:\.\d+)?\s*[集话話回]\s*[：:、・／-]?\s*/, "").trim();
    var jpTitle = (D.tvEpisodeTitlesJp || {})[restTitle] || null;
    var duration = (D.tvEpisodeDurations || {})[String(n)];
    var mainImg = null;
    for (var ii = 0; ii < ordered.length; ii++) {
      var gu = gatedImageUrl(ordered[ii]);
      if (gu) { mainImg = gu; break; }
    }
    var mergedCredits = [], creditSeen = {};
    ordered.forEach(function (x) {
      (x.credits || []).forEach(function (c) {
        var k = c.role + "|" + c.name + "|" + (c.staffId || "");
        if (!creditSeen[k]) { creditSeen[k] = 1; mergedCredits.push(c); }
      });
    });
    var voiceNames = [];
    ordered.forEach(function (x) {
      (voiceCharaByMaterial[x.id] || []).forEach(function (nm) {
        if (voiceNames.indexOf(nm) < 0) voiceNames.push(nm);
      });
    });
    var voiceChars = [];
    voiceNames.forEach(function (nm) {
      var c = charByName[nm];
      if (c && voiceChars.indexOf(c) < 0) voiceChars.push(c);
    });
    var synopsis = pick(function (x) { return x.synopsis; });
    var translation = pick(function (x) { return x.translation; });
    var memoText = ordered.map(function (x) { return x.memo; })
      .filter(function (s, i, arr) { return !!s && !!String(s).trim() && arr.indexOf(s) === i; })
      .join("\n\n") || null;
    var postedAt = pick(function (x) { return x.postedAt; });
    var postedEnd = pick(function (x) { return x.postedEnd; });
    var author = pick(function (x) { return x.author; });
    var linksHtml = snsLinksHtml([
      { label: "Weibo", url: visibleUrl(pick(function (x) { return x.weiboUrl; })), icon: BRAND_ICONS.weibo },
      { label: "X (Twitter)", url: visibleUrl(pick(function (x) { return x.twitterUrl; })), icon: BRAND_ICONS.x },
      { label: "リンク", url: visibleUrl(pick(function (x) { return x.url; })) },
      { label: "リンク2", url: visibleUrl(pick(function (x) { return x.url2; })) },
      { label: "リンク3", url: visibleUrl(pick(function (x) { return x.url3; })) }
    ]);
    var originals = (D.episodeOriginals || {})[String(n)] || [];
    var hasProfile = !!(fmtDate(postedAt) || author || duration != null);
    var profileRows = "";
    profileRows += fieldRow("投稿日", postedAt ? fmtDate(postedAt) + (postedEnd ? " 〜 " + fmtDate(postedEnd) : "") : null);
    profileRows += fieldRow("投稿者", author);
    profileRows += fieldRow("本編", duration != null ? String(duration) : null);
    if (linksHtml) profileRows += '<tr><td colspan="2">' + linksHtml + "</td></tr>";
    if (originals.length) profileRows += epOriginalsRowsHtml(n, originals);
    /* 左カラム: メイン画像＋タイトル画像 */
    var leftHtml = "";
    if (mainImg) {
      leftHtml += '<img class="detail-img" src="' + esc(mainImg) + '" alt="' + esc(materialAltOf(m)) +
        '" referrerpolicy="no-referrer" data-glyph="' + esc(glyphChar(m.title)) + '" data-glyphcls="detail-glyph">';
    }
    var titleImgs = episodeTitleImages[String(n)] || [];
    if (titleImgs.length) {
      leftHtml += '<section class="ep-title-sec" aria-label="タイトル画像" style="margin-top:12px"><h2 class="ep-sec-h">タイトル画像</h2><div class="ep-title-imgs">' +
        titleImgs.map(function (src) {
          return '<img class="ep-title-img" src="' + esc(src) + '" alt="第' + n + '話のタイトルカード（Cat.' + n + '）" loading="lazy" referrerpolicy="no-referrer">';
        }).join("") + "</div></section>";
    }
    /* 右カラム: プロフィール表＋クレジット＋日本語声優 */
    var rightHtml = "";
    if (hasProfile || linksHtml) {
      rightHtml += '<table class="field-table" style="margin-top:0"><tbody>' + profileRows + "</tbody></table>";
    }
    if (mergedCredits.length) {
      rightHtml += '<section style="margin-top:16px" aria-label="スタッフ（クレジット）"><h2 class="sect-h">スタッフ（クレジット）</h2>' +
        epCreditsTableHtml(mergedCredits) + "</section>";
    }
    var jpCast = [];
    if (!(n >= 41 && n <= 46)) {
      voiceChars.forEach(function (c) {
        var jp = jpVoiceOf(c.cv);
        if (jp) jpCast.push({ c: c, jp: jp });
      });
    }
    if (jpCast.length) {
      rightHtml += '<section style="margin-top:16px" aria-label="日本語版声優"><h2 class="sect-h"><span aria-hidden="true">🇯🇵</span> 日本語版声優</h2>' +
        '<table class="field-table credits-table" style="margin-top:8px"><tbody>' + jpCast.map(function (x) {
          return "<tr><th>" + esc(x.c.nameJp || x.c.name) + "</th><td>" + staffLinkedTextHtml(x.jp) + "</td></tr>";
        }).join("") + "</tbody></table>" +
        '<p style="margin-top:4px;font-size:12px;color:var(--dim)">日本語吹替版の声優が確認できているキャラクターのみ表示しています。</p></section>';
    }
    var html = backLink("#/materials?tab=tv", "戻る");
    html += '<div class="detail-head"><h1>' + esc(groupTitle) + "</h1></div>";
    if (jpTitle) html += '<p class="ep-jp-title">' + esc(jpTitle) + "</p>";
    html += '<p class="chip-row">' + chipLink("TVアニメ版", "#/materials?tab=tv") +
      '<span class="ep-num-pill">第' + n + "話</span>" +
      m.types.map(function (t) { return chipLink(typeLabel(t), "#/list/?type=" + encodeURIComponent(t)); }).join("") + "</p>";
    html += '<div class="ep-cols"><div>' + leftHtml + '</div><div>' + rightHtml + "</div></div>";
    /* 予告編（本体の episodeRelated + isTrailerMaterial と同じ
       拾い方: 話番号を持たず、その話を名指しする予告だけ） */
    var numOf = function (x) { return isTrailerMaterial(x) ? null : episodeNumber(x.title); };
    var groupIds = {};
    g.members.forEach(function (x) { groupIds[x.id] = 1; });
    var nsEsc = String(n).replace(/\./g, "\\.");
    var relRe1 = new RegExp("第\\s*" + nsEsc + "\\s*[集话話回]");
    var relRe2 = new RegExp("^" + nsEsc + "\\s*話");
    var trailers = pool.filter(function (x) {
      if (groupIds[x.id]) return false;
      if (numOf(x) != null) return false;
      if (!(relRe1.test(x.title) || relRe2.test(String(x.title).trim()))) return false;
      if (!isTrailerMaterial(x)) return false;
      if (x.types.indexOf("劇場版1") >= 0 || x.types.indexOf("劇場版2") >= 0) return false;
      return true;
    });
    if (trailers.length) {
      html += '<section class="detail-section"><h2>予告編</h2><div style="margin-top:8px">' + tileGrid(trailers) + "</div></section>";
    }
    if (synopsis) {
      html += '<section class="detail-section"><h2>あらすじ</h2><div class="white-box"><p class="body-text" style="margin:0">' + esc(synopsis) + "</p></div></section>";
    }
    if (translation) {
      html += '<section class="detail-section"><h2>' + esc(t("翻訳")) + '</h2><div class="white-box">' + materialTextHtml(translation) + "</div></section>";
    } else if ((D.episodeTranslationLocked || {})[String(n)]) {
      /* 第42〜46話のゲート: 静的版では解錠できないため、本体と
         同じ破線枠・見出し・説明文だけを出し、入力欄は置かない
         （仕様「static」各話ページ条項） */
      var gateText = D.tvPasswordSet
        ? "TVアニメ版 第42話〜第46話の翻訳は、専用パスワードを入力すると表示されます。41話の時点の无限の年齢は？数字3文字で答えてね"
        : "パスワードがまだ設定されていないため、現在この翻訳は表示できません。";
      html += '<section class="ep-gate"><h2 class="sect-h">パスワードで保護されています</h2><p>' + esc(gateText) + "</p></section>";
    }
    if (voiceChars.length || voiceNames.length) {
      html += '<section class="detail-section"><h2>登場キャラクター</h2>';
      if (!voiceChars.length) {
        html += '<p class="unresolved-note">配音：' + esc(voiceNames.join("、")) + "（キャラクターページ未登録）</p>";
      } else {
        html += '<div class="chara-grid" style="margin-top:8px">' + voiceChars.map(charaTile).join("") + "</div>";
      }
      html += "</section>";
    }
    if (memoText) {
      html += '<section class="detail-section"><h2>メモ</h2><p class="body-text">' + esc(memoText) + "</p></section>";
    }
    /* 書誌情報（収録巻）: 本体の EpisodeBiblioTable と同じ
       （その話を収録する円盤だけを1行の表で） */
    if (Number.isInteger(n)) {
      var discs = (((D.workInfo || {}).tv) || {}).discs || [];
      var disc = null;
      for (var di = 0; di < discs.length; di++) {
        if (discs[di].webEpisodes && n >= discs[di].webEpisodes[0] && n <= discs[di].webEpisodes[1]) { disc = discs[di]; break; }
      }
      if (disc) {
        var jacketCell = disc.jacket
          ? '<img class="ep-jacket" src="assets/disc-jackets/' + esc(disc.jacket) + '.jpg" alt="' + esc(disc.edition) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">'
          : '<span class="ep-jacket-glyph" role="img" aria-label="' + esc(disc.edition) + '">' + esc(glyphChar(disc.edition)) + "</span>";
        html += '<section class="detail-section" aria-label="書誌情報（収録巻）"><h2>書誌情報（収録巻）</h2>' +
          '<div class="data-table-wrap" style="margin-top:8px"><table class="data-table"><thead><tr><th>ジャケット</th><th>地域・版</th><th>発売日</th><th>レーベル</th><th>価格</th><th>収録（WEB版）</th></tr></thead><tbody>' +
          "<tr><td>" + jacketCell + '</td><td style="font-weight:500">' + esc(disc.region + " " + disc.edition) + '</td>' +
          '<td style="white-space:nowrap">' + esc(disc.release) + "</td>" +
          '<td style="white-space:nowrap">' + esc(disc.label) + "</td>" +
          "<td>" + esc(disc.price || "") + "</td>" +
          '<td style="white-space:nowrap">第' + disc.webEpisodes[0] + "話〜第" + disc.webEpisodes[1] + "話</td></tr>" +
          (disc.spec ? '<tr><td colspan="6" style="color:var(--dim)">' + esc(disc.spec) + "</td></tr>" : "") +
          "</tbody></table></div></section>";
      }
    }
    /* 山新アテレコ風景（サーバー導出 episodeAterekko を読む） */
    var ateIds = (D.episodeAterekko || {})[String(n)] || [];
    var ateItems = ateIds.map(function (x) { return matById[x]; }).filter(Boolean);
    if (ateItems.length) {
      var ateNosById = {};
      Object.keys(D.episodeAterekko || {}).forEach(function (k) {
        (D.episodeAterekko[k] || []).forEach(function (x) {
          (ateNosById[x] = ateNosById[x] || []).push(Number(k));
        });
      });
      html += '<section class="detail-section" aria-label="山新アテレコ風景"><h2>山新アテレコ風景<span class="fix-count">' + ateItems.length + '件</span></h2><ul class="ep-ate-list">' +
        ateItems.map(function (v) {
          var vimg = gatedImageUrl(v);
          var vtitle = cleanXTitle(v.title);
          var extUrl = v.url || v.weiboUrl || v.twitterUrl || null;
          var meta = "";
          if (v.postedAt) meta += "<span>" + esc(fmtDate(v.postedAt)) + "</span>";
          (ateNosById[v.id] || []).forEach(function (en) {
            meta += '<span class="ep-ate-pill">第' + en + "話</span>";
          });
          if (v.charaNames && v.charaNames.length) meta += "<span>" + esc(v.charaNames.join("、")) + "</span>";
          return '<li class="ep-ate-row">' +
            (vimg
              ? '<img class="ep-ate-img" src="' + esc(vimg) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">'
              : '<span class="ep-ate-glyph" aria-hidden="true">' + esc(glyphChar(vtitle)) + "</span>") +
            '<span class="ep-ate-main"><a class="ep-ate-title" href="#/material/' + encodeURIComponent(v.id) + '">' + esc(vtitle) + "</a>" +
            (meta ? '<span class="ep-ate-meta">' + meta + "</span>" : "") + "</span>" +
            (extUrl ? snsLinksHtml([{ label: "リンク", url: visibleUrl(extUrl) }]) : "") +
            "</li>";
        }).join("") + "</ul></section>";
    }
    /* 修正箇所（画像がある話だけ、見出しごと出す） */
    var fixImgs = episodeFixImages[String(n)] || [];
    if (fixImgs.length) {
      html += '<section class="detail-section" aria-label="修正箇所"><h2>修正箇所<span class="fix-count">' + fixImgs.length + '件</span></h2><div class="fix-imgs">' +
        fixImgs.map(function (src, i) {
          return '<figure class="fix-fig"><img data-zoom src="' + esc(src) + '" alt="第' + n + '話の修正箇所（中国版と日本版の比較）' + (i + 1) + '枚目" loading="lazy" referrerpolicy="no-referrer"></figure>';
        }).join("") + "</div></section>";
    }
    /* リポスト・コメント（サーバー導出 episodeReposts を読む。
       本体の TextPostTable（withImages）と同じ表） */
    var repIds = (D.episodeReposts || {})[String(n)] || [];
    var repItems = repIds.map(function (x) { return matById[x]; }).filter(Boolean);
    html += repostTableHtml(repItems);
    /* 前後の話 */
    var numbered = groups.filter(function (x) { return x.num != null; })
      .sort(function (a, b) { return a.num - b.num; });
    var myIdx = numbered.indexOf(g);
    var prevG = myIdx > 0 ? numbered[myIdx - 1] : null;
    var nextG = myIdx >= 0 && myIdx < numbered.length - 1 ? numbered[myIdx + 1] : null;
    if (prevG || nextG) {
      html += '<nav class="ep-nav" aria-label="前後の話">' +
        (prevG
          ? '<a class="ep-nav-btn" href="#/episode/' + encodeURIComponent(prevG.primary.id) + '">← 前の話<span>' + esc(cleanXTitle(prevG.primary.title)) + "</span></a>"
          : "<span></span>") +
        (nextG
          ? '<a class="ep-nav-btn ep-nav-next" href="#/episode/' + encodeURIComponent(nextG.primary.id) + '">次の話 →<span>' + esc(cleanXTitle(nextG.primary.title)) + "</span></a>"
          : "<span></span>") +
        "</nav>";
    }
    app.innerHTML = html;
    fixImages(app);
  }

  /* リポスト・コメントの表（本体の RepostSection /
     TextPostTable（withImages）と同じ）: 各話ページ（TV・
     藍渓鎮・番外編漫画）で共用する。items は呼び出し側が
     サーバー導出（episodeReposts / chapterReposts）から
     引いた資料行そのもの。 */
  function repostTableHtml(items) {
    if (!items.length) return "";
    return '<section class="detail-section"><h2>リポスト・コメント（' + items.length + "件）</h2>" +
      '<div class="data-table-wrap" style="margin-top:8px"><table class="data-table"><thead><tr><th><span class="sr-only">画像</span></th><th>年月日</th><th>投稿者</th><th>日本語のテキスト（紐づかせている親情報について断定している文章のみ）</th></tr></thead><tbody>' +
      items.map(function (x) {
        var rimg = gatedImageUrl(x);
        var text = (x.translation || "").replace(/\s+/g, " ").trim() ||
          (x.textNote || "").replace(/\s+/g, " ").trim() || cleanXTitle(x.title);
        return "<tr>" +
          "<td>" + (rimg ? '<img src="' + esc(rimg) + '" alt="" style="width:57px;height:57px;object-fit:cover;border-radius:6px;display:block" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + "</td>" +
          '<td style="white-space:nowrap">' + esc(fmtDate(x.postedAt) || "") + "</td>" +
          '<td style="white-space:nowrap">' + esc(x.author || "") + "</td>" +
          '<td><button type="button" class="info-cell-btn" data-info-popup="' + esc(x.id) + '" aria-label="資料「' + esc(cleanXTitle(x.title)) + '」の詳細をポップアップで開く"><span class="clamp3">' + esc(text) + "</span></button></td></tr>";
      }).join("") + "</tbody></table></div></section>";
  }

  /* -------- 藍渓鎮・番外編漫画 各話ページ（本体の
     EpisodeDetailView、2027-01-01 新設） --------
     本体では TV・藍渓鎮・番外編漫画の3作品とも同じ専用
     ページ（EpisodeDetailView）で開くが、静的版には TV の
     各話ページしか無く、藍渓鎮の話一覧と番外編漫画の表の
     行は汎用の資料ページ（#/material/）へつながっていた
     ため、構成が本体と全く違っていた（規則16・17）。
     藍渓鎮は TV と同じサンプル形式（見出し＋チップ行、
     2カラム［左: グループ統合のメイン画像／右: プロフィール
     表＋スタッフ（クレジット）］、あらすじ・翻訳は白枠、
     登場キャラクターは BType、メモ、書誌情報（収録巻）、
     リポスト・コメント、前後の話ナビ。関連資料の表は
     出さない）。番外編漫画は本体の非サンプル形式（ラベル行
     ＋見出し、メイン画像、リンクアイコン行、あらすじ・翻訳
     は白枠、登場キャラクター、クレジット、関連資料＝
     同じ話の兄弟行のうち画像のあるものは AType タイル・
     無いものは表、リポスト・コメント、前後の話ナビ）。
     リポスト対応はサーバー導出 chapterReposts（グループの
     代表行 id がキー）を読みだけし、再判定しない。 */
  function lanxiBiblioHtml(n) {
    if (!Number.isInteger(n)) return "";
    var books = D.lanxiBooks || {};
    var find = function (list) {
      return (list || []).filter(function (b) {
        return b.chapters && n >= b.chapters[0] && n <= b.chapters[1];
      })[0] || null;
    };
    var rows = [];
    var cn = find(books.cn);
    if (cn) rows.push({ edition: "cn", label: "中国版", flag: "🇨🇳", book: cn });
    var jp = find(books.jp);
    if (jp) rows.push({ edition: "jp", label: "日本版", flag: "🇯🇵", book: jp });
    if (!rows.length) return "";
    return '<section class="detail-section" aria-label="書誌情報（収録巻）"><h2>書誌情報（収録巻）</h2>' +
      '<div class="data-table-wrap" style="margin-top:8px"><table class="data-table"><thead><tr><th>版</th><th>表紙</th><th>巻</th><th>発売日</th><th>出版社</th><th>ISBN</th><th>価格</th><th>収録話</th></tr></thead><tbody>' +
      rows.map(function (r) {
        var b = r.book;
        var cover = '<img src="assets/lanxi-books/lanxi-' + r.edition + b.volume + '.jpg" alt="『蓝溪镇』' + r.label + " 第" + b.volume + '巻 表紙" style="width:48px;height:66px;object-fit:cover;border-radius:4px;border:1px solid var(--border)" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">';
        return "<tr>" +
          '<td style="white-space:nowrap"><span aria-hidden="true">' + r.flag + "</span> " + r.label + "</td>" +
          "<td>" + (b.url ? '<a href="' + esc(b.url) + '" target="_blank" rel="noopener" aria-label="' + r.label + " " + b.volume + '巻のページを開く">' + cover + "</a>" : cover) + "</td>" +
          '<td style="white-space:nowrap;font-weight:600">' + b.volume + "巻</td>" +
          '<td style="white-space:nowrap">' + esc(b.release || "") + "</td>" +
          "<td>" + esc(b.publisher || "") + "</td>" +
          '<td style="white-space:nowrap">' + (b.isbn ? "ISBN " + esc(b.isbn) : "") + "</td>" +
          '<td style="white-space:nowrap">' + esc(b.price || "") + "</td>" +
          '<td style="white-space:nowrap">' + (b.chapters ? "第" + b.chapters[0] + "話〜第" + b.chapters[1] + "話" : "") + (b.note ? "（" + esc(b.note) + "）" : "") + "</td></tr>";
      }).join("") + "</tbody></table></div></section>";
  }
  function renderChapterDetail(app, id, work) {
    var m = matById[id];
    if (!m) { app.innerHTML = backLink("#/materials?tab=" + work, "戻る") + '<p class="empty-note">エピソードが見つかりませんでした。</p>'; return; }
    var pool = contentPool(work);
    var groups = episodeGroups(pool, work);
    var g = null;
    for (var gi = 0; gi < groups.length; gi++) {
      if (groups[gi].items.some(function (x) { return x.id === id; })) { g = groups[gi]; break; }
    }
    /* 話グループに属さない資料は各話ページにしない */
    if (!g) { renderMaterial(app, id, null); return; }
    var n = g.num;
    var membersAsc = g.items.slice().sort(function (a, b) {
      return (a.postedAt || "").localeCompare(b.postedAt || "") || String(a.title).localeCompare(String(b.title));
    });
    var ordered = [m].concat(membersAsc.filter(function (x) { return x.id !== m.id; }));
    var pick = function (fn) {
      for (var i = 0; i < ordered.length; i++) {
        var v = fn(ordered[i]);
        if (v != null && v !== "") return v;
      }
      return null;
    };
    var groupTitle = cleanXTitle(episodeGroupTitle(g).title);
    var mainImg = null;
    for (var ii = 0; ii < ordered.length; ii++) {
      var gu = gatedImageUrl(ordered[ii]);
      if (gu) { mainImg = gu; break; }
    }
    var mergedCredits = [], creditSeen = {};
    ordered.forEach(function (x) {
      (x.credits || []).forEach(function (c) {
        var k = c.role + "|" + c.name + "|" + (c.staffId || "");
        if (!creditSeen[k]) { creditSeen[k] = 1; mergedCredits.push(c); }
      });
    });
    var charaNames = [];
    ordered.forEach(function (x) {
      (x.charaNames || []).forEach(function (nm) {
        if (charaNames.indexOf(nm) < 0) charaNames.push(nm);
      });
    });
    var chars = [];
    charaNames.forEach(function (nm) {
      var c = charByName[nm];
      if (c && chars.indexOf(c) < 0) chars.push(c);
    });
    var synopsis = pick(function (x) { return x.synopsis; });
    var translation = pick(function (x) { return x.translation; });
    var memoText = ordered.map(function (x) { return x.memo; })
      .filter(function (s, i, arr) { return !!s && !!String(s).trim() && arr.indexOf(s) === i; })
      .join("\n\n") || null;
    var postedAt = pick(function (x) { return x.postedAt; });
    var postedEnd = pick(function (x) { return x.postedEnd; });
    var author = pick(function (x) { return x.author; });
    var linksHtml = snsLinksHtml([
      { label: "Weibo", url: visibleUrl(pick(function (x) { return x.weiboUrl; })), icon: BRAND_ICONS.weibo },
      { label: "X (Twitter)", url: visibleUrl(pick(function (x) { return x.twitterUrl; })), icon: BRAND_ICONS.x },
      { label: "リンク", url: visibleUrl(pick(function (x) { return x.url; })) },
      { label: "リンク2", url: visibleUrl(pick(function (x) { return x.url2; })) },
      { label: "リンク3", url: visibleUrl(pick(function (x) { return x.url3; })) }
    ]);
    var charaHtml = "";
    if (chars.length || charaNames.length) {
      charaHtml = '<section class="detail-section"><h2>登場キャラクター</h2>';
      if (!chars.length) {
        charaHtml += '<p class="unresolved-note">タグ：' + esc(charaNames.join("、")) + "（キャラクターページ未登録）</p>";
      } else {
        charaHtml += '<div class="chara-grid" style="margin-top:8px">' + chars.map(charaTile).join("") + "</div>";
      }
      charaHtml += "</section>";
    }
    var textHtml = "";
    if (synopsis) {
      textHtml += '<section class="detail-section"><h2>あらすじ</h2><div class="white-box"><p class="body-text" style="margin:0">' + esc(synopsis) + "</p></div></section>";
    }
    if (translation) {
      textHtml += '<section class="detail-section"><h2>' + esc(t("翻訳")) + '</h2><div class="white-box">' + materialTextHtml(translation) + "</div></section>";
    }
    var repItems = ((D.chapterReposts || {})[g.primary.id] || []).map(function (x) { return matById[x]; }).filter(Boolean);
    var repostHtml = repostTableHtml(repItems);
    /* 前後の話（グループの代表行の順、本体と同じ） */
    var myIdx = groups.indexOf(g);
    var prevG = myIdx > 0 ? groups[myIdx - 1] : null;
    var nextG = myIdx >= 0 && myIdx < groups.length - 1 ? groups[myIdx + 1] : null;
    var navHtml = "";
    if (prevG || nextG) {
      navHtml = '<nav class="ep-nav" aria-label="前後の話">' +
        (prevG
          ? '<a class="ep-nav-btn" href="#/chapter/' + work + "/" + encodeURIComponent(prevG.primary.id) + '">← 前の話<span>' + esc(cleanXTitle(prevG.primary.title)) + "</span></a>"
          : "<span></span>") +
        (nextG
          ? '<a class="ep-nav-btn ep-nav-next" href="#/chapter/' + work + "/" + encodeURIComponent(nextG.primary.id) + '">次の話 →<span>' + esc(cleanXTitle(nextG.primary.title)) + "</span></a>"
          : "<span></span>") +
        "</nav>";
    }
    var html;
    if (work === "lanxi") {
      /* サンプル形式（本体の isSampleEpisode レイアウト） */
      var profileRows = "";
      profileRows += fieldRow("投稿日", postedAt ? fmtDate(postedAt) + (postedEnd ? " 〜 " + fmtDate(postedEnd) : "") : null);
      profileRows += fieldRow("投稿者", author);
      if (linksHtml) profileRows += '<tr><td colspan="2">' + linksHtml + "</td></tr>";
      var rightHtml = "";
      if (profileRows) rightHtml += '<table class="field-table" style="margin-top:0"><tbody>' + profileRows + "</tbody></table>";
      if (mergedCredits.length) {
        rightHtml += '<section style="margin-top:16px" aria-label="スタッフ（クレジット）"><h2 class="sect-h">スタッフ（クレジット）</h2>' +
          epCreditsTableHtml(mergedCredits) + "</section>";
      }
      html = backLink("#/materials?tab=lanxi", "戻る");
      html += '<div class="detail-head"><h1>' + esc(groupTitle) + "</h1></div>";
      html += '<p class="chip-row">' + chipLink("蓝溪镇", "#/materials?tab=lanxi") +
        (n != null ? '<span class="ep-num-pill">第' + n + "話</span>" : "") +
        m.types.map(function (t) { return chipLink(typeLabel(t), "#/list/?type=" + encodeURIComponent(t)); }).join("") + "</p>";
      html += '<div class="ep-cols"><div>' +
        (mainImg ? '<img class="detail-img" src="' + esc(mainImg) + '" alt="' + esc(materialAltOf(m)) + '" referrerpolicy="no-referrer" data-glyph="' + esc(glyphChar(m.title)) + '" data-glyphcls="detail-glyph">' : "") +
        '</div><div>' + rightHtml + "</div></div>";
      html += textHtml;
      html += charaHtml;
      if (memoText) html += '<section class="detail-section"><h2>メモ</h2><p class="body-text">' + esc(memoText) + "</p></section>";
      if (n != null) html += lanxiBiblioHtml(n);
      html += repostHtml;
      html += navHtml;
    } else {
      /* 番外編漫画の形式（本体の非サンプルレイアウト） */
      html = backLink("#/materials?tab=bangai", "戻る");
      html += '<p class="chip-row"><span class="ep-num-pill">番外編漫画</span>' +
        (n != null ? '<span style="font-family:var(--font-serif);font-size:14px;font-weight:700;color:var(--accent-ink)">第' + n + "話</span>" : "") +
        (postedAt ? '<span style="font-size:12px;color:var(--dim)">' + esc(fmtDate(postedAt)) + "</span>" : "") + "</p>";
      html += '<div class="detail-head"><h1>' + esc(groupTitle) + "</h1></div>";
      if (mainImg) {
        html += '<div style="margin-top:12px"><img class="detail-img" src="' + esc(mainImg) + '" alt="' + esc(materialAltOf(m)) + '" referrerpolicy="no-referrer" data-glyph="' + esc(glyphChar(m.title)) + '" data-glyphcls="detail-glyph"></div>';
      }
      if (linksHtml) html += '<div style="margin-top:12px">' + linksHtml + "</div>";
      html += textHtml;
      html += charaHtml;
      if (mergedCredits.length) {
        html += '<section class="detail-section"><h2>スタッフ（クレジット）</h2>' + epCreditsTableHtml(mergedCredits) + "</section>";
      }
      /* 関連資料: 同じ話の兄弟行（本体の bangai 規則 —
         画像のあるものは AType タイル、無いものは表） */
      var siblings = g.items.filter(function (x) { return x.id !== m.id; });
      var sibImgs = siblings.filter(function (x) { return gatedImageUrl(x); });
      var sibTexts = siblings.filter(function (x) { return !gatedImageUrl(x); });
      if (siblings.length) {
        html += '<section class="detail-section"><h2>関連資料</h2>';
        if (sibImgs.length) html += '<div style="margin-top:8px">' + tileGrid(sibImgs) + "</div>";
        if (sibTexts.length) {
          html += '<div class="data-table-wrap" style="margin-top:8px"><table class="data-table"><thead><tr><th>投稿日</th><th>タイトル</th><th>あらすじ</th></tr></thead><tbody>' +
            sibTexts.map(function (x) {
              return '<tr><td style="white-space:nowrap">' + esc(fmtDate(x.postedAt) || "") + '</td><td><a href="#/material/' + encodeURIComponent(x.id) + '">' + esc(cleanXTitle(x.title)) + "</a></td><td>" + esc(x.synopsis || "") + "</td></tr>";
            }).join("") + "</tbody></table></div>";
        }
        html += "</section>";
      }
      html += repostHtml;
      html += navHtml;
    }
    app.innerHTML = html;
    fixImages(app);
  }

  /* -------- 総括の詳細（本体の SoukatsuDetailView と同じ） --------
     本体では総括タブの行は専用の詳細ページ（標準の資料詳細＋
     戻り先は総括タブ）で開く。静的版も同じルートを持ち、
     資料詳細の本体（renderMaterial）をそのまま使い、戻り先
     だけ総括タブへ合わせる（2027-01-01 新設）。 */
  function renderSoukatsuDetail(app, id) {
    renderMaterial(app, id, null);
    var bl = app.querySelector("a.back-link");
    if (bl) { bl.setAttribute("href", "#/materials?tab=soukatsu"); bl.textContent = "← 戻る"; }
  }

  /* -------- Other 作品の詳細（本体の OtherWorkDetailView と
     同じ、2027-01-01 新設） --------
     本体（2026-12-31〜）: メイン資料の標準資料詳細の下に
     「作品について」（作品名＋簡単な説明）と「登録資料
     （N件）」（その作品のプールの AType タイル）を出す。
     静的版は以前、Other 表の行からメイン資料の資料ページへ
     直接つないでいて、この2セクションが無かった。メイン
     資料が無い作品は本体の簡易レイアウト（タイトル・説明・
     登録資料）で出す。 */
  function renderOtherWork(app, key) {
    var rows = otherWorkRows();
    var row = null;
    rows.forEach(function (r) { if (r.def.key === key) row = r; });
    if (!row) {
      app.innerHTML = backLink("#/materials?tab=other", "Otherへ") + '<p class="empty-note">作品が見つかりませんでした。</p>';
      return;
    }
    var sectionsHtml =
      '<section aria-label="作品について">' + sectionTitle(row.def.title) +
      '<p style="max-width:42rem;font-size:14px;line-height:1.7">' + esc(row.def.description) + "</p></section>" +
      '<section aria-label="登録資料">' + sectionTitle("登録資料（" + row.items.length + "件）") +
      (row.items.length
        ? tileGrid(row.items)
        : '<p class="empty-note">この作品の資料はまだ登録されていません。</p>') +
      "</section>";
    if (row.main) {
      renderMaterial(app, row.main.id, null);
      var bl = app.querySelector("a.back-link");
      if (bl) { bl.setAttribute("href", "#/materials?tab=other"); bl.textContent = "← Otherへ"; }
      app.insertAdjacentHTML("beforeend", sectionsHtml);
      fixImages(app);
      return;
    }
    var html = backLink("#/materials?tab=other", "Otherへ");
    html += '<div class="detail-head"><h1>' + esc(row.def.title) + "</h1></div>";
    html += '<p style="max-width:42rem;font-size:14px;line-height:1.7">' + esc(row.def.description) + "</p>";
    html += '<section aria-label="登録資料">' + sectionTitle("登録資料（" + row.items.length + "件）") +
      (row.items.length
        ? tileGrid(row.items)
        : '<p class="empty-note">この作品の資料はまだ登録されていません。</p>') +
      "</section>";
    app.innerHTML = html;
    fixImages(app);
  }

  function renderMaterial(app, id, params) {
    var m = matById[id];
    if (!m) { app.innerHTML = backLink("#/list", "資料一覧") + '<p class="empty-note">資料が見つかりませんでした。</p>'; return; }
    /* 続報グループの一覧表示（本体と同じ仕様「続報の条件」【4】、
       2026-12-30）: New・Event・Goods の一覧から開かれ (?from=)、
       かつ続報グループ（同じ関連グループ値の投稿が2件以上）に
       属する資料は、グループ形式で表示する。それ以外は通常の
       詳細ページ。 */
    var fromList = params ? params.get("from") : null;
    if (fromList === "new" || fromList === "events" || fromList === "goods") {
      var cluster0 = (promoClusterOf(m) || []).filter(function (x) { return !x.hidden; });
      if (cluster0.length >= 2) { renderFollowupGroup(app, m, cluster0, fromList); return; }
    }
    /* グッズの詳細は本体のグッズ詳細構成（renderGoodsMaterial）。
       ただしグッズお知らせの資料は通常の詳細ページの仕様に
       する（オーナー指示、2027-01-02）: Type「グッズ」を
       併せ持っていても、お知らせはグッズ詳細にしない。
       本体の isGoods 判定と述語を一致させる。 */
    if (hasType(m, "グッズ") && !hasType(m, "グッズお知らせ")) { renderGoodsMaterial(app, m); return; }
    /* X取り込み行は本体の資料詳細でも最小構成（isXImport
       分岐。総括は例外で通常形式）。静的版にも同じ分岐を置く
       （2027-01-01 parity fix: それまではグッズ詳細にだけ
       分岐があり、#/material/ 経由の X 取り込み行が通常
       レイアウトになっていた）。 */
    if (m.source === "local" && /x\.com\/arrrrrrrr7/i.test(m.twitterUrl || "") && !hasType(m, "総括")) {
      app.innerHTML = xImportDetailHtml(m, backLink("#/list", "資料一覧"));
      fixImages(app);
      return;
    }
    var title = cleanXTitle(m.title);
    var html = backLink("#/list", "資料一覧");
    html += '<div class="detail-head"><h1>' + esc(title) + "</h1>" +
      '<p class="name-sub">' + m.types.map(function (t) { return chip(typeLabel(t)); }).join(" ") + " " + m.categories.map(chip).join(" ") + "</p></div>";
    /* TVアニメ版の話の資料は本体では EpisodeView（話ページ）に
       なり、タイトル画像（Cat.N のロゴ画像）が本体画像の右に、
       修正箇所（中国版/日本版の比較シート）が末尾近くに出る。
       書き出しにも同じ2セクションを出す（2026-12-29、仕様
       改訂で追加。それまで話画像は書き出し対象外だった）。 */
    var isTvMaterial = ["TVアニメ版", "Anime", "TV", "TV版"].some(function (t) { return m.types.indexOf(t) >= 0; });
    var epNo = isTvMaterial ? tvEpisodeNoOfTitle(m.title) : null;
    var titleImgs = epNo != null ? (episodeTitleImages[String(epNo)] || []) : [];
    var fixImgs = epNo != null ? (episodeFixImages[String(epNo)] || []) : [];
    if (titleImgs.length) {
      html += '<div class="ep-img-row"><div class="ep-img-main">' +
        (m.imageUrl ? '<img class="detail-img" src="' + esc(m.imageUrl) + '" alt="' + esc(title) + '" referrerpolicy="no-referrer" onerror="this.parentElement.style.display=\'none\'">' : "") +
        '</div><section class="ep-title-sec" aria-label="タイトル画像"><h2 class="ep-sec-h">タイトル画像</h2><div class="ep-title-imgs">' +
        titleImgs.map(function (src) {
          return '<img class="ep-title-img" src="' + esc(src) + '" alt="第' + epNo + '話のタイトルカード（Cat.' + epNo + '）" loading="lazy" referrerpolicy="no-referrer">';
        }).join("") + "</div></section></div>";
    } else if (m.imageUrl && !(m.extraImages && m.extraImages.length)) html += '<div style="margin-top:12px"><img class="detail-img" data-zoom src="' + esc(m.imageUrl) + '" alt="' + esc(title) + '" referrerpolicy="no-referrer" onerror="this.parentElement.style.display=\'none\'"></div>' + imageCharaChipsHtml(m, 0);
    /* 複数画像は小さく横並び（1/3幅のサムネイル、クリックで
       拡大）。本体の画像仕様と同じ（オーナー仕様、
       2027-01-02）。単一画像は従来の大きさで、拡大だけ付く。 */
    if (m.imageUrl && m.extraImages && m.extraImages.length) {
      var stripImgs = [m.imageUrl].concat(m.extraImages);
      html += '<div class="img-strip">' + stripImgs.map(function (src, i) {
        return '<figure class="img-fig"><img class="img-thumb" data-zoom src="' + esc(src) + '" alt="' + esc(title) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.style.display=\'none\'">' + imageCharaChipsHtml(m, i) + "</figure>";
      }).join("") + "</div>";
    }
    var rows = "";
    rows += fieldRow("投稿日", fmtDate(m.postedAt));
    rows += fieldRow("期間", m.period || (m.postedEnd ? fmtDate(m.postedAt) + " 〜 " + fmtDate(m.postedEnd) : null));
    rows += fieldRow("発売日", fmtDate(m.releaseAt));
    rows += fieldRow("投稿者", m.author);
    rows += fieldRow("スタッフ", m.staffName);
    rows += fieldRow("絵師", m.illustrator);
    rows += fieldRow("絵の時代", m.pictureEra);
    rows += fieldRow("日時", m.pictureDate);
    rows += fieldRow("価格", m.price != null ? m.price + " CNY" : null);
    rows += fieldRow("日本価格", m.priceJp != null ? "¥" + Number(m.priceJp).toLocaleString() : null);
    rows += fieldRow("ISBN", m.isbn);
    rows += fieldRow("販売方法", m.saleMethod);
    rows += fieldRow("花", m.hana);
    rows += fieldRow("貰った人", m.moratta);
    /* 出典リンクは本体と同じくプロフィール表の最後の行に
       アイコンのみで出す（本体の SocialIconLinks、2026-12-28 の
       承認レイアウト）。文字ラベルのピルボタン（linkChips）で
       ページ末尾に出す旧形は、本体に無い見た目になるため使わない
       （2026-12-31 の指摘: リンクアイコンがボタンになっていた）。
       表は項目が無くてもリンクがあれば出す（本体の hasProfile ||
       hasLinks と同じ）。 */
    var detailLinks = snsLinksHtml([
      { label: "Weibo", url: visibleUrl(m.weiboUrl), icon: BRAND_ICONS.weibo },
      { label: "X (Twitter)", url: visibleUrl(m.twitterUrl), icon: BRAND_ICONS.x },
      { label: "リンク", url: visibleUrl(m.url) },
      { label: "リンク2", url: visibleUrl(m.url2) },
      { label: "リンク3", url: visibleUrl(m.url3) }
    ]);
    if (detailLinks) rows += '<tr><td colspan="2">' + detailLinks + "</td></tr>";
    if (rows) html += '<table class="field-table"><tbody>' + rows + "</tbody></table>";
    if (m.synopsis) html += '<h3 class="group-title">あらすじ</h3><div class="intro-box" style="margin-top:0">' + esc(m.synopsis) + "</div>";
    if (m.textNote) html += '<h3 class="group-title">テキスト</h3><div class="intro-box" style="margin-top:0">' + esc(m.textNote) + "</div>";
    var raChunks = null;
    if (m.translation && m.id === READ_ALOUD_MATERIAL_ID) {
      /* 学前篇インタビュー資料のみ: 翻訳の上に読み上げ
         プレーヤーを置き、翻訳文は文チャンクの span で描く
         （再生中の文のハイライト用。initReadAloud が結線）。 */
      raChunks = raSplitChunks(m.translation);
      html += '<section data-ra aria-label="翻訳の読み上げ">' +
        '<h3 class="group-title">音声で聞く</h3>' +
        '<div class="ra-bar">' +
          '<button type="button" class="ra-btn" data-ra-play aria-label="翻訳を読み上げる">▶ 読み上げ</button>' +
          '<button type="button" class="ra-btn" data-ra-pause disabled aria-label="読み上げを一時停止または再開する">一時停止</button>' +
          '<button type="button" class="ra-btn" data-ra-stop disabled aria-label="読み上げを停止する">停止</button>' +
          '<span class="ra-status" data-ra-status role="status"></span>' +
        "</div>" +
        '<p class="ra-note">ブラウザ内蔵の音声合成で、下の翻訳文を文ごとに日本語で読み上げます（声は端末の音声設定に依存します）。</p>' +
        "</section>" +
        '<h3 class="group-title">' + esc(t("翻訳")) + '</h3><div class="intro-box" style="margin-top:0">' +
        raChunks.map(function (c, i) {
          return '<span data-ra-chunk="' + i + '">' + esc(c.display) + "</span>";
        }).join("") + "</div>";
    } else if (m.translation) {
      html += '<h3 class="group-title">' + esc(t("翻訳")) + '</h3><div class="intro-box" style="margin-top:0">' + esc(m.translation) + "</div>";
    }
    if (m.quoteText || m.quoteAuthor || m.quoteUrl) {
      html += '<h3 class="group-title">引用元</h3><div class="intro-box" style="margin-top:0">' +
        (m.quoteAuthor ? esc(m.quoteAuthor) : "") +
        (m.quoteDate ? " ・ " + esc(fmtDate(m.quoteDate)) : "") +
        (m.quoteText ? '<div style="margin-top:6px">' + esc(m.quoteText) + "</div>" : "") +
        (m.quoteTextJp && m.quoteTextJp !== m.quoteText ? '<div style="margin-top:6px">' + esc(m.quoteTextJp) + "</div>" : "") +
        (m.quoteUrl ? '<div style="margin-top:6px"><a href="' + esc(m.quoteUrl) + '" target="_blank" rel="noopener">引用元の投稿を開く</a></div>' : "") +
        "</div>";
    }
    if (m.illustratorNote) {
      html += '<h3 class="group-title">絵師による詳細</h3><div class="intro-box" style="margin-top:0">' + esc(m.illustratorNote) +
        (m.illustratorNoteJp && m.illustratorNoteJp !== m.illustratorNote ? '<div style="margin-top:6px">' + esc(m.illustratorNoteJp) + "</div>" : "") +
        (m.illustratorNoteUrl ? '<div style="margin-top:6px"><a href="' + esc(m.illustratorNoteUrl) + '" target="_blank" rel="noopener">絵師が回答した場所を開く</a></div>' : "") +
        "</div>";
    }
    if (m.poemTitle || m.poemText || m.poemTranslation) {
      html += '<div class="poem-box"><h3 style="margin:0 0 6px;font-size:16px">漢詩</h3>';
      if (m.poemTitle) html += '<p style="margin:0 0 4px">『' + esc(m.poemTitle) + "』" +
        (m.poemAuthor ? " " + esc(m.poemAuthor) : "") + (m.poemEra ? "（" + esc(m.poemEra) + "）" : "") + "</p>";
      if (m.poemText) html += '<div class="poem-text">' + esc(m.poemText) + "</div>";
      if (m.poemTranslation) html += '<div class="poem-tr">' + esc(m.poemTranslation) + "</div>";
      html += "</div>";
    }
    if (m.credits && m.credits.length) {
      html += '<h3 class="group-title">制作クレジット</h3><table class="field-table"><tbody>' +
        m.credits.map(function (cr) {
          var name = cr.staffId && staffById[cr.staffId]
            ? '<a href="#/staff/' + encodeURIComponent(cr.staffId) + '">' + esc(cr.name) + "</a>"
            : esc(cr.name);
          return "<tr><th>" + esc(cr.role) + (cr.roleJp ? "（" + esc(cr.roleJp) + "）" : "") + "</th><td>" + name + "</td></tr>";
        }).join("") + "</tbody></table>";
    }
    if (m.charaNames && m.charaNames.length) {
      html += '<h3 class="group-title">登場キャラクター</h3><div style="display:flex;flex-wrap:wrap;gap:6px">' +
        m.charaNames.map(function (n) {
          var c = charByName[n];
          return c ? '<a class="chip" style="text-decoration:none" href="#/character/' + encodeURIComponent(c.id) + '">' + esc(n) + "</a>" : chip(n);
        }).join("") + "</div>";
    }
    /* 本体と同じく登場キャラクターの後に他の投稿と Event 関連グリッド */
    html += followUpsHtml(m);
    html += eventRelatedGridsHtml(m);
    /* 修正箇所（本体の EpisodeFixSection と同じ位置づけ:
       関連セクションの後ろ。件数つき見出し＋約300px幅で横並び） */
    if (fixImgs.length) {
      html += '<section aria-label="修正箇所"><h3 class="group-title">修正箇所<span class="fix-count">' + fixImgs.length + '件</span></h3><div class="fix-imgs">' +
        fixImgs.map(function (src, i) {
          return '<figure class="fix-fig"><img data-zoom src="' + esc(src) + '" alt="第' + epNo + '話の修正箇所（中国版と日本版の比較）' + (i + 1) + '枚目" loading="lazy" referrerpolicy="no-referrer"></figure>';
        }).join("") + "</div></section>";
    }
    /* 出典リンクは上のプロフィール表のアイコン行のみ（本体仕様）。
       ここに文字ピルを足さないこと。 */
    app.innerHTML = html;
    fixImages(app);
    if (raChunks) initReadAloud(app, raChunks);
  }

  /* ---------------- 公式コンテンツ（本体の ContentView） ----------------
     本体と同じ14タブ（作品タブ）。各タブは本体の pool 規則で
     資料を集め、作品ごとに本体と同じサブタブ構成・セクション
     構成で描く（2026-12-27 作り直し: 本体の TvOverview /
     TvStaffTab / MovieWorkSection / LanxiOverviewBlock /
     BangaiCombinedList / SeasonalBlocks / OtherWorksTable /
     SoukatsuTable 等を移植）。詳細ページは本体の専用ページへ
     つなぐ（TV各話ページ #/episode/、藍渓鎮・番外編漫画の
     各話ページ #/chapter/<work>/、総括詳細 #/soukatsu/、
     Other作品詳細 #/other/ — 2027-01-01 に全種別そろえた。
     汎用の資料ページで代用しない。規則16・17）。リポスト・
     コメントはサーバー導出（episodeReposts /
     chapterReposts）がある各話ページでのみ出す。山新アテレコ
     風景の動画判定は、書き出しに含まれない Weibo／小紅書の
     動画 id 集合を使わず、bilibili 判定で近似している。 */

  var CONTENT_TABS = [
    ["tv", "TVアニメ版"], ["movie1", "劇場版1"], ["movie2", "劇場版2"],
    ["movie3", "劇場版3"], ["movie4", "劇場版4"], ["bangai", "番外編漫画"],
    ["lanxi", "藍渓鎮"], ["jiansheng", "剣聖无限"], ["music", "音楽"],
    ["seasonal", "季節絵など"], ["biu", "比丢BIU"], ["other", "Other"],
    ["soukatsu", "総括"], ["kaomoji", "顔文字"]
  ];
  var CONTENT_TAB_VISUALS = {
    tv: "assets/tab-visuals/tv.jpg",
    movie1: "assets/tab-visuals/movie1.jpg",
    movie2: "assets/tab-visuals/movie2.jpg",
    bangai: "assets/tab-visuals/bangai.jpg",
    music: "assets/tab-visuals/music.jpg",
    lanxi: "assets/lanxi-books/lanxi-cn1.jpg",
    seasonal: "assets/jieqi-daxue-2026.jpg",
    biu: "assets/account-icons/bidiu.jpg"
  };

  function hasType(m, t) { return m.types.indexOf(t) >= 0; }
  /* 本体の ContentView のプールはすべて listMaterials の
     excludeCommentLinked: true（連結仕様【2】: 単一レコードにだけ
     コメントリンクで結ばれた資料は作品の表・マトリクスに出さず、
     その1件の詳細ページにだけ出す）で集められる。その判定は
     書き出し時にサーバーが本体と同じ述語
     （singlyCommentLinkedSelect）で計算し、commentLinked
     フラグとしてデータに載せてある。ここではフラグを見るだけ
     にし、独自に再判定しない（2027-01-01: 番外編漫画に
     离岛人物设定图・驾照 の余分な行が出た根本原因の再発防止。
     選定ルールはサーバーで一度だけ判定し、データで渡す）。 */
  function contentPool(key) {
    return contentPoolOf(key).filter(function (m) { return !m.commentLinked; });
  }
  function contentPoolOf(key) {
    switch (key) {
      case "tv": return materials.filter(function (m) {
        // 本体のプールそのまま（TVアニメ版 ∪ TV の2タイプのみ。
        // Anime / TV版 タイプだけの資料は本体のTV画面には出ない
        // — 見出し件数も本体と一致させる。2026-12-27 parity fix）
        return hasType(m, "TVアニメ版") || hasType(m, "TV");
      });
      case "movie1": return materials.filter(function (m) {
        return hasType(m, "劇場版1") || hasType(m, "映画") || hasType(m, "映画1");
      });
      case "movie2": return materials.filter(function (m) {
        return hasType(m, "劇場版2") || hasType(m, "映画2");
      });
      case "movie3": return materials.filter(function (m) {
        return hasType(m, "劇場版3") || hasType(m, "映画3");
      });
      case "movie4": return materials.filter(function (m) {
        return hasType(m, "劇場版4") || hasType(m, "映画4");
      });
      case "bangai": return materials.filter(function (m) {
        return hasType(m, "电影番外") && !isBangaiExcluded(m);
      });
      case "lanxi": return materials.filter(function (m) {
        return hasType(m, "蓝溪镇") || hasType(m, "藍渓鎮");
      });
      case "jiansheng": return materials.filter(function (m) {
        return m.categories.indexOf("剑圣无限") >= 0;
      });
      case "music": return materials.filter(function (m) { return hasType(m, "Music"); });
      case "seasonal": return materials.filter(function (m) {
        return hasType(m, "節気絵") || hasType(m, "季節絵");
      });
      case "biu": return materials.filter(function (m) {
        return String(m.author || "").trim() === "比丢BIU";
      });
      case "soukatsu": return materials.filter(function (m) { return hasType(m, "総括"); });
      default: return [];
    }
  }
  function isBangaiExcluded(m) {
    return m.id === "cat-weibo-B63m3uNFd" ||
      m.title === "罗小黑战记~番外小动画《晚安喵》明天发布喵~喵~[lxhx喵]";
  }

  var KANJI_DIGITS = { "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9 };
  function kanjiNumber(s) {
    if (!s) return null;
    if (/^\d+$/.test(s)) return Number(s);
    var total = 0, cur = 0, seen = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (KANJI_DIGITS[ch] != null) { cur = KANJI_DIGITS[ch]; seen = true; }
      else if (ch === "十") { total += (cur || 1) * 10; cur = 0; seen = true; }
      else if (ch === "百") { total += (cur || 1) * 100; cur = 0; seen = true; }
      else if (ch === "零" || ch === "〇") { seen = true; }
      else return null;
    }
    return seen ? total + cur : null;
  }
  function episodeNumber(title) {
    var t = String(title || "");
    var m = /第\s*(\d+(?:\.\d+)?)\s*[集话話回]/.exec(t);
    if (m) return Number(m[1]);
    m = /^(\d+(?:\.\d+)?)\s*話/.exec(t.trim());
    if (m) return Number(m[1]);
    if (/^\d+(?:\.\d+)?$/.test(t.trim())) return Number(t.trim());
    return null;
  }
  function chapterNumber(title) {
    var m = /第([0-9一二三四五六七八九十百零〇]+)[话話]/.exec(String(title || ""));
    return m ? kanjiNumber(m[1]) : null;
  }
  var CIRCLED = { "①": 1, "②": 2, "③": 3, "④": 4, "⑤": 5, "⑥": 6, "⑦": 7, "⑧": 8, "⑨": 9, "⑩": 10 };
  function bangaiNumber(title) {
    var t = String(title || "");
    for (var i = 0; i < t.length; i++) if (CIRCLED[t[i]] != null) return CIRCLED[t[i]];
    return null;
  }
  function episodeNumOf(m, work) {
    if (work === "lanxi") return chapterNumber(m.title);
    if (work === "bangai") return bangaiNumber(m.title);
    return episodeNumber(m.title);
  }
  /* 本体の bangaiCoreTitle と同じ: 《…》の中身、無ければ
     タイトル全文（前後の空白は除く）。episodeGroups が使う
     ため、IIFE 直下（このファイルの共通スコープ）に置くこと。
     renderHistory の中にだけ同名関数がある状態では、そちらは
     renderHistory のローカルでしか効かず、episodeGroups からは
     ReferenceError になってキャラクター詳細（renderCharacter が
     showcaseRowsOf 経由で episodeGroups を必ず呼ぶ）が丸ごと
     描画できず、キャラタイルをクリックしても一覧から遷移
     できないように見えていた（2027-01-01: キャラクターが
     クリックできない事故の原因。書き出し仕様「static」参照）。 */
  function bangaiCoreTitleOf(title) {
    var inner = /《(.+?)》/.exec(String(title || ""));
    return (inner ? inner[1] : String(title || "")).trim();
  }
  /* 本体の episodeGroups と同じ: 話ごとに1グループ、代表行は
     クレジット有り→キャラ数→投稿日の順で選ぶ */
  function episodeGroups(items, work) {
    var groups = {}, order = [];
    items.forEach(function (m) {
      var num = episodeNumOf(m, work);
      var key;
      if (work === "bangai") {
        /* 本体の episodeGroups と同じく bangaiCoreTitle で
           グループ化する: 《》の無い素のタイトル行（例: 千代岁安の
           驾照）も、番号付き行（⑤《驾照》）と同じコアタイトルで
           1グループになる。以前の「《》が無ければタイトル全文を
           キーにする」規則では別グループになり、余分な行が
           出ていた（2027-01-01 parity fix）。 */
        key = "core:" + bangaiCoreTitleOf(m.title);
      } else if (num != null) key = "n:" + num;
      else key = "solo:" + m.id;
      if (!groups[key]) { groups[key] = { num: num, items: [] }; order.push(key); }
      groups[key].items.push(m);
    });
    var out = order.map(function (k) {
      var g = groups[k];
      var sorted = g.items.slice().sort(function (a, b) {
        var ca = (a.credits || []).length > 0 ? 0 : 1, cb = (b.credits || []).length > 0 ? 0 : 1;
        if (ca !== cb) return ca - cb;
        if (b.charaNames.length !== a.charaNames.length) return b.charaNames.length - a.charaNames.length;
        return (a.postedAt || "") < (b.postedAt || "") ? -1 : 1;
      });
      return { num: g.num, items: sorted, primary: sorted[0] };
    });
    out.sort(function (a, b) {
      if (a.num != null && b.num != null) return a.num - b.num;
      if (a.num != null) return -1;
      if (b.num != null) return 1;
      return 0;
    });
    return out;
  }
  function stripEpisodePrefix(title) {
    return String(title || "")
      .replace(/第\s*\d+(?:\.\d+)?\s*[集话話回]\s*/g, "")
      .replace(/第[0-9一二三四五六七八九十百零〇]+[话話]\s*/g, "")
      .replace(/^\d+(?:\.\d+)?\s*話\s*/, "")
      .trim();
  }
  function episodeGroupTitle(g) {
    // 北斗企鹅の配音組投稿はタイトル候補にしない（本体の
    // episodeGroupTitle と同じ、オーナー指示 2026-12-27:
    // TV第31・32・34・35・36話のタイトルは罗小黑CATの
    // データのものにする）。primary 自身が北斗企鹅の行の
    // ときだけは従来どおりそのタイトルを使う。
    var best = null, bestLen = -1;
    g.items.forEach(function (m) {
      if (/あらすじ|予告/.test(m.title)) return;
      if (m !== g.primary && String(m.author || "").trim().replace(/^@+/, "") === "北斗企鹅") return;
      var rest = stripEpisodePrefix(m.title);
      if (rest.length > bestLen) { bestLen = rest.length; best = m; }
    });
    return best || g.primary;
  }
  function isEpisodeMaterial(m, work) {
    return episodeNumOf(m, work) != null;
  }
  /* 本体の宣伝判定（TV）と同じ */
  function isTvPromoMaterial(m) {
    return hasType(m, "宣伝") || hasType(m, "予告") ||
      m.categories.indexOf("予告") >= 0 || hasType(m, "日本") ||
      /(^|[\s【「])PV/.test(m.title);
  }
  function isTvPosterMaterial(m) {
    return !isEpisodeMaterial(m, "tv") &&
      (hasType(m, "ポスター") || /ポスター|海报|キービジュアル|キーヴィジュアル/.test(m.title));
  }

  /* -------- 共有ヘルパー（本体の部品の移植） -------- */

  function byDateTitleAsc(a, b) {
    return (a.postedAt || "").localeCompare(b.postedAt || "") || String(a.title).localeCompare(String(b.title));
  }
  /* postedAt を yyyymmdd 数値にする（本体の postedNum と
     同じ）。放映/上映プールが初回分の投稿を除くために使う。 */
  function postedNumOf(s) {
    if (!s) return null;
    var m = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s);
    return m ? Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]) : null;
  }
  /* 期間の最初の完全な日付を ISO 文字列で返す（本体の
     periodStartOf と同じ）。 */
  function periodStartOfStr(period) {
    if (!period) return null;
    var jp = /(\d{4})年(\d{1,2})月(\d{1,2})日/.exec(period);
    if (jp) return jp[1] + "-" + ("0" + jp[2]).slice(-2) + "-" + ("0" + jp[3]).slice(-2);
    var iso = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(period);
    if (iso) return iso[1] + "-" + ("0" + iso[2]).slice(-2) + "-" + ("0" + iso[3]).slice(-2);
    return null;
  }
  /* 放映/上映プールの並び順（本体の byActualDateTitle と
     同じ）: 実際の放映/上映日（期間の初日、無ければ投稿日）
     の昇順、同日はタイトル順。 */
  function byActualDateTitleAsc(a, b) {
    var da = postedNumOf(periodStartOfStr(a.period) || a.postedAt) || 0;
    var db = postedNumOf(periodStartOfStr(b.period) || b.postedAt) || 0;
    return da - db || String(a.title).localeCompare(String(b.title));
  }
  function dedupeById(list) {
    var seen = {}, out = [];
    list.forEach(function (m) { if (!seen[m.id]) { seen[m.id] = 1; out.push(m); } });
    return out;
  }
  function fmtDateJp(d) {
    var parts = String(d || "").split("-");
    if (parts.length < 3) return d || "";
    return parts[0] + "年" + Number(parts[1]) + "月" + Number(parts[2]) + "日";
  }

  // スタッフ名の索引（氏名・別名の各部 → スタッフ行）。本体の
  // TvLabelValueTable のスタッフリンク（StaffLinkedText）相当。
  var staffNameIndex = null;
  function staffIndexByName() {
    if (staffNameIndex) return staffNameIndex;
    var map = {};
    staff.forEach(function (s) {
      [s.name].concat(String(s.alias || "").split(/[/、,，]/)).forEach(function (part) {
        var k = String(part || "").trim().replace(/^@+/, "").toLowerCase();
        if (k && !map[k]) map[k] = s;
      });
    });
    staffNameIndex = map;
    return map;
  }
  function staffRowByName(name) {
    if (!name) return null;
    return staffIndexByName()[String(name).trim().replace(/^@+/, "").toLowerCase()] || null;
  }
  function staffLinkedTextHtml(value) {
    var text = String(value || "");
    if (!text) return "";
    var idx = staffIndexByName();
    var spellings = Object.keys(idx).filter(function (k) { return k.length >= 2; })
      .sort(function (a, b) { return b.length - a.length; });
    var lower = text.toLowerCase();
    var out = "", i = 0;
    while (i < text.length) {
      var hit = null, hitAt = -1;
      for (var j = 0; j < spellings.length; j++) {
        var at = lower.indexOf(spellings[j], i);
        if (at >= 0 && (hitAt < 0 || at < hitAt || (at === hitAt && spellings[j].length > hit.length))) { hit = spellings[j]; hitAt = at; }
      }
      if (!hit) { out += esc(text.slice(i)); break; }
      out += esc(text.slice(i, hitAt));
      var shown = text.slice(hitAt, hitAt + hit.length);
      var s = idx[hit];
      out += '<a href="#/staff/' + encodeURIComponent(s.id) + '" aria-label="スタッフ ' + esc(shown) + ' の詳細を開く" style="color:var(--accent-ink);text-decoration:none">' + esc(shown) + "</a>";
      i = hitAt + hit.length;
    }
    return out;
  }

  // 本体の TvLabelValueTable 相当（枠付きパネル＋ラベル/値の表）。
  function lvTableHtml(rows, linkStaff) {
    if (!rows || !rows.length) return "";
    return '<div class="lv-panel"><table class="lv-table"><tbody>' + rows.map(function (r) {
      return '<tr><th scope="row">' + esc(r.label) + "</th><td>" +
        (linkStaff ? staffLinkedTextHtml(r.value) : esc(r.value)) + "</td></tr>";
    }).join("") + "</tbody></table></div>";
  }
  // 本体の DiscRegionTable 相当（sm未満はブロック、sm以上は表）。
  function discRegionTableHtml(discs, firstCol) {
    if (!discs.length) return "";
    var specText = function (d) {
      return [d.spec, d.label ? "発売元：" + d.label : ""].filter(Boolean).join("／");
    };
    /* 封面画像（ジャケット）: 本体の DiscRegionTable と同じく、
       版のジャケット（書き出し時にコピーされる
       assets/disc-jackets/<key>.jpg）を左端に出し、確認できた
       ジャケットが無い版はラベルタイルにする（オーナー指摘、
       2027-01-02: 静的版で円盤情報の画像が非表示だった）。 */
    var jacketHtml = function (d, cls) {
      return d.jacket
        ? '<img class="' + cls + '" src="assets/disc-jackets/' + esc(d.jacket) + '.jpg" alt="' + esc(d.edition) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">'
        : '<span class="' + cls + ' disc-jacket-glyph" role="img" aria-label="' + esc(d.edition) + '">' + esc(glyphChar(d.edition)) + "</span>";
    };
    var blocks = '<div class="disc-blocks">' + discs.map(function (d) {
      return '<div class="disc-block">' + jacketHtml(d, "disc-jacket-sm") + '<div class="disc-block-main"><p class="disc-ed">' + esc(d.edition) + "</p>" +
        '<dl class="disc-dl"><dt>発売日</dt><dd>' + esc(d.release) + "</dd>" +
        (d.price ? "<dt>価格</dt><dd>" + esc(d.price) + "</dd>" : "") + "</dl>" +
        (specText(d) ? '<p class="disc-spec">' + esc(specText(d)) + "</p>" : "") + "</div></div>";
    }).join("") + "</div>";
    var table = '<div class="disc-tblwrap"><table class="data-table"><thead><tr><th>封面画像</th><th>' + esc(firstCol) +
      "</th><th>発売日</th><th>価格</th><th>仕様</th></tr></thead><tbody>" +
      discs.map(function (d) {
        return '<tr><td>' + jacketHtml(d, "disc-jacket") + '</td><td style="font-weight:500">' + esc(d.edition) + '</td><td style="white-space:nowrap">' +
          esc(d.release) + '</td><td style="white-space:nowrap">' + esc(d.price || "") +
          '</td><td style="color:var(--dim)">' + esc(specText(d)) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    return '<div class="disc-frame">' + blocks + table + "</div>";
  }

  function countryFlagOf(name) {
    var map = { "日本": "🇯🇵", "中国": "🇨🇳", "米国": "🇺🇸", "アメリカ": "🇺🇸", "カナダ": "🇨🇦",
      "ドイツ": "🇩🇪", "フランス": "🇫🇷", "スペイン": "🇪🇸", "イタリア": "🇮🇹",
      "イギリス": "🇬🇧", "英国": "🇬🇧", "ベルギー": "🇧🇪", "スイス": "🇨🇭",
      "韓国": "🇰🇷", "ポーランド": "🇵🇱", "メキシコ": "🇲🇽", "台湾": "🇹🇼" };
    return map[name] || null;
  }
  function posterCountryOf(m) {
    if (m.categories.indexOf("日本特典") >= 0) return "jp";
    if (hasType(m, "日本")) return "jp";
    if (/日版|日本版|日本ポスター|日本版本|吹替版/.test(m.title)) return "jp";
    if (/中国での公開時|中国版/.test(m.title)) return "cn";
    var author = String(m.author || "");
    if (author.indexOf("ロシャオヘイセンキ") >= 0 || author.toLowerCase() === "heicat_movie_jp") return "jp";
    if (["罗小黑CAT", "电影罗小黑战记", "电影罗小黑战记2"].indexOf(author) >= 0 || m.weiboUrl) return "cn";
    return materialCountry(m);
  }
  var POSTER_CATEGORY_HEADINGS = [
    { key: "other", label: "ポスター/キーヴィジュアル" },
    { key: "countdown", label: "カウントダウン" },
    { key: "yi", label: "億" },
    { key: "zhu", label: "祝" },
    { key: "chara", label: "キャラ" },
    { key: "tokuten", label: "日本：特典" }
  ];
  function posterCategoryOf(m) {
    // Type-driven (owner request, 2026-12-27), same rules as
    // the main app's posterCategoryOf: the group is read from
    // the material's Types （祝・カウントダウン・億・キャラ・
    // ポスター/キーヴィジュアル), 日本：特典 stays
    // category-driven, unclassified rows fall back to the
    // derived rules.
    if (hasType(m, "祝")) return "zhu";
    if (hasType(m, "カウントダウン")) return "countdown";
    if (hasType(m, "億")) return "yi";
    if (m.categories.indexOf("日本特典") >= 0) return "tokuten";
    if (hasType(m, "キャラ")) return "chara";
    if (hasType(m, "ポスター/キーヴィジュアル")) return "other";
    if (/倒计时|カウントダウン/.test(m.title)) return "countdown";
    if (/亿|億/.test(m.title)) return "yi";
    if (m.categories.indexOf("キャラ") >= 0) return "chara";
    return "other";
  }
  // 本体の MoviePosterGallery 相当（A4比率・高さ60px の小サムネイル）。
  function posterGalleryHtml(items) {
    if (!items.length) return "";
    return '<div class="poster-gallery">' + items.map(function (m) {
      var title = cleanXTitle(m.title);
      var inner = m.imageUrl
        ? imgTag(m.imageUrl, title, "", "poster-glyph")
        : '<span class="poster-glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>";
      return '<a class="poster-tile" href="#/material/' + encodeURIComponent(m.id) +
        '" aria-label="資料「' + esc(title) + '」を開く" title="' + esc(title) + '">' + inner + "</a>";
    }).join("") + "</div>";
  }

  function isWeiboPublished(m) {
    return !!m.weiboUrl || /weibo\.com/.test(m.url || "") || /weibo\.com/.test(m.url2 || "");
  }
  function isTrailerMaterial(m) {
    return (hasType(m, "予告") || m.categories.indexOf("予告") >= 0 || /予告|预告|預告/.test(m.title)) && isWeiboPublished(m);
  }
  function isInterviewMaterial(m) {
    return hasType(m, "インタビュー") || /专访|インタビュー/.test(m.title);
  }
  function isQaOrInterview(m) { return hasType(m, "Q&A") || isInterviewMaterial(m); }
  // 本体の qaAnswerOf 移植。静的版には要約（translationPreview）が
  // 無いため、翻訳全文 → テキスト の順で読む。
  function qaAnswerOf(m) {
    var cutNextQ = function (s) { return s.split(/\sQ[：:（(]/)[0] || s; };
    var sources = [m.translation, m.textNote].filter(function (s) { return s != null && String(s).trim().length > 0; });
    for (var i = 0; i < sources.length; i++) {
      var raw = String(sources[i]).replace(/\s+/g, " ").trim();
      var am = /A[（(]([^）)]{1,24})[）)][:：]\s*(.+)$/.exec(raw);
      if (am) return { answerer: m.author || am[1] || null, answer: cutNextQ(am[2] || raw) };
      var qm = /Q[:：]\s*(.+?)\s([^\s:：]{1,12})[:：]\s*(.+)$/.exec(raw);
      if (qm) return { answerer: m.author || qm[2] || null, answer: cutNextQ(qm[3] || raw) };
    }
    var raw2 = String(m.translation || m.textNote || "").replace(/\s+/g, " ").trim();
    var statement = raw2.replace(/^【[^】]*】\s*/, "");
    return { answerer: m.author, answer: statement || cleanXTitle(m.title) };
  }
  // 本体の MaterialListTable の行セル（2026-12-28 仕様・専用
  // 仕様「『情報』表」）: 年月日／投稿者の2セル＋内容セル。
  // Q&A は左にQの日本語・右にAの日本語の2列（翻訳から分割）、
  // Q&A以外は2列を結合して1列。内容はいずれもその作品・
  // キャラクターに触れている箇所のみ。names を渡すとキャラ
  // クター名をハイライトする（キャラクターページ）。内容セル
  // のクリックで詳細ポップアップを開く（data-info-popup、
  // 委譲ハンドラ側で処理）。
  function infoRowCellsHtml(m, author, singleText, names, japaneseOnly) {
    var btn = function (text) {
      var body = names ? highlightHtml(text, names) : esc(text);
      return '<button type="button" class="info-cell-btn" data-info-popup="' + esc(m.id) + '"' +
        (japaneseOnly ? ' data-info-jp="1"' : "") +
        ' aria-label="資料「' + esc(cleanXTitle(m.title)) + '」の詳細をポップアップで開く">' +
        '<span class="clamp4">' + body + "</span></button>";
    };
    var cells = '<td style="white-space:nowrap">' + esc(fmtDate(m.postedAt || m.releaseAt) || "") +
      '</td><td style="white-space:nowrap">' + esc(author || "") + "</td>";
    var parts = qaPartsOfText(m.translation);
    if (parts.isQa) {
      cells += '<td style="width:50%">' + btn(parts.question) + '</td><td style="width:50%">' + btn(parts.answer) + "</td>";
    } else {
      cells += '<td colspan="2">' + btn(singleText) + "</td>";
    }
    return cells;
  }
  // 本体の MaterialListTable 相当（2026-12-28 仕様）: ヘッダー
  // 行は年月日／投稿者／内容の3列（内容は2列分）。Q&A は Q／A
  // の日本語2列、それ以外は結合1列。クリックで詳細ポップ
  // アップ（本体の TextPostPopup 相当）。
  function materialListTable(items) {
    if (!items.length) return "";
    return '<div class="data-table-wrap"><table class="data-table"><thead><tr>' +
      "<th>年月日</th><th>投稿者</th><th colspan=\"2\">内容</th></tr></thead><tbody>" +
      items.map(function (m) {
        var qa = isQaOrInterview(m) ? qaAnswerOf(m) : null;
        var text = (qa && qa.answer) ||
          (m.translation || "").replace(/\s+/g, " ").trim() ||
          (m.textNote || "").replace(/\s+/g, " ").trim() || cleanXTitle(m.title);
        return "<tr>" + infoRowCellsHtml(m, (qa && qa.answerer) || m.author || "", text, null, false) + "</tr>";
      }).join("") + "</tbody></table></div>";
  }
  /* 情報表の詳細ポップアップ（本体の TextPostPopup 相当）:
     タイトル＋日付・投稿者、原文／翻訳の白枠（日本語のみの
     表では翻訳だけ）、引用元、資料ページへのリンク。番号付き
     Q&A の専用表示（本体の NumberedQaBoxes）は静的版には
     無いため、原文／翻訳の枠で全文を出す。 */
  function closeInfoPopup() {
    var old = document.getElementById("info-popup");
    if (old) old.remove();
  }
  function openInfoPopup(id, japaneseOnly) {
    var m = matById[id];
    if (!m) return;
    closeInfoPopup();
    var original = japaneseOnly ? null : stripRepostQuoteText(m.textNote);
    var translation = m.translation || null;
    var boxes = "";
    if (original || translation) {
      boxes = '<div class="tp-boxes' + (original && translation ? " two" : "") + '">' +
        (original ? '<div class="white-box tp-box"><h3 class="tp-box-h">' + esc(t("原文")) + '</h3>' + materialTextHtml(original) + "</div>" : "") +
        (translation ? '<div class="white-box tp-box"><h3 class="tp-box-h">' + esc(t("翻訳")) + '</h3>' + materialTextHtml(translation) + "</div>" : "") +
        "</div>";
    }
    var head = [fmtDate(m.postedAt), m.author].filter(Boolean).join("・");
    var quote = quoteBlockHtml(m);
    var host = document.createElement("div");
    host.id = "info-popup";
    host.innerHTML =
      '<button type="button" class="wp-backdrop" data-info-close aria-label="詳細を閉じる"></button>' +
      '<div class="wp-center"><div class="wp-dialog tp-dialog" role="dialog" aria-modal="true" aria-label="資料「' + esc(cleanXTitle(m.title)) + '」の詳細">' +
      '<div class="wp-head"><div style="min-width:0;flex:1"><h3 class="wp-title">' + esc(cleanXTitle(m.title)) + "</h3>" +
      (head ? '<p class="wp-pos">' + esc(head) + "</p>" : "") + "</div>" +
      '<button type="button" class="wp-close" data-info-close>閉じる</button></div>' +
      boxes +
      (quote ? '<div style="margin-top:16px">' + quote + "</div>" : "") +
      '<p style="margin:16px 0 0"><a class="wp-open" href="#/material/' + encodeURIComponent(m.id) + '" data-info-close>資料ページを開く →</a></p>' +
      "</div></div>";
    document.body.appendChild(host);
  }
  // 本体の QaInfoTable 相当（MaterialListTable と同じ表示）。
  function qaInfoTableHtml(items) {
    return materialListTable(items);
  }
  // 本体の MaterialTextList 相当（枠付きリスト）。
  function textListHtml(items) {
    if (!items.length) return "";
    return '<ul class="text-rows">' + items.map(function (m) {
      var head = [m.postedAt, m.author].filter(Boolean).join(" ・ ");
      var text = (m.translation || "").replace(/\s+/g, " ").trim() ||
        (m.textNote || "").replace(/\s+/g, " ").trim() || cleanXTitle(m.title);
      return '<li><a href="#/material/' + encodeURIComponent(m.id) +
        '" aria-label="資料「' + esc(cleanXTitle(m.title)) + '」を開く">' +
        (head ? '<span class="tr-head">' + esc(head) + "</span>" : "") +
        '<span class="tr-text">' + esc(text) + "</span></a></li>";
    }).join("") + "</ul>";
  }
  // 本体の OfficialSplit 相当（画像あり→行リスト、テキストのみ→
  // 枠付きリスト、両方ある時だけ小見出しを付ける）。
  function officialSplitHtml(items) {
    if (!items.length) return "";
    var withImage = items.filter(function (m) { return m.imageUrl; });
    var textOnly = items.filter(function (m) { return !m.imageUrl; });
    var both = withImage.length > 0 && textOnly.length > 0;
    var h = "";
    if (withImage.length) h += (both ? '<h5 class="sub-h5">画像のある資料（' + withImage.length + "件）</h5>" : "") + crowGrid(withImage);
    if (textOnly.length) h += (both ? '<h5 class="sub-h5">テキストのみの資料（' + textOnly.length + "件）</h5>" : "") + textListHtml(textOnly);
    return h;
  }

  /* -------- 書誌（本体の BookInfoBlock） -------- */
  function bookKindOf(m) {
    if (hasType(m, "設定資料集") || /設定資料集|设定集|設定集/.test(m.title)) return "setting";
    if (/月号|アニメディア|アニメージュ|PASH|CUT|雑誌|杂志/.test(m.title)) return "magazine";
    return "comics";
  }
  function bookWorkOf(m) {
    if (hasType(m, "劇場版2")) return "m2";
    if (hasType(m, "劇場版1")) return "m1";
    if (hasType(m, "設定資料集")) return "m1";
    if (hasType(m, "蓝溪镇") || hasType(m, "藍渓鎮") || /蓝溪镇|藍渓鎮/.test(m.title)) return "manga";
    if (/大电影/.test(m.title)) return "m1";
    if (m.title === "罗小黑战记" || m.title === "罗小黑战记2") return "tv";
    if (/ぼくらが望む未来|戦記\s*[2２]|战记\s*2/.test(m.title + "\n" + (m.textNote || ""))) return "m2";
    if (bookKindOf(m) === "setting") return "m1";
    if (hasType(m, "TVアニメ版") || hasType(m, "Anime") || hasType(m, "TV")) return "tv";
    if (/罗小黑战记|羅小黒戦記/.test(m.title)) return "tv";
    return null;
  }
  function bookPoolAll() {
    return materials.filter(function (m) { return hasType(m, "本"); });
  }
  function booksForWork(work) {
    return bookPoolAll().filter(function (m) { return bookWorkOf(m) === work; });
  }
  function bookInfoBlockHtml(title, items) {
    if (!items.length) return "";
    var kinds = [["setting", "設定資料集"], ["comics", "コミックス"], ["magazine", "雑誌"]]
      .map(function (k) {
        return { key: k[0], label: k[1], items: items.filter(function (m) { return bookKindOf(m) === k[0]; }) };
      })
      .filter(function (k) { return k.items.length; });
    return '<div style="margin-top:24px"><h3 class="sec-h3">' + esc(title) +
      '<span class="cnt">' + items.length + "件</span></h3>" +
      kinds.map(function (k) {
        var inner = k.key === "setting"
          ? crowGrid(k.items)
          : splitByCountry(k.items).map(function (cg) {
              return countryHeading(cg.country, cg.items.length, true) + crowGrid(cg.items);
            }).join("");
        return '<div style="margin-top:14px"><h4 style="font-size:14px;font-weight:600;margin:0 0 8px">' +
          esc(k.label) + "</h4>" + inner + "</div>";
      }).join("") + "</div>";
  }

  /* -------- 山新アテレコ風景（本体の ShanxinAterekkoGallery） -------- */
  function shanxinVideosApprox() {
    return materials.filter(function (m) {
      var author = String(m.author || "").trim().replace(/^@+/, "");
      if (author !== "山新" && author !== "山新们") return false;
      if (m.id.indexOf("local-shanxin-bilibili-") === 0) return true;
      return [m.url, m.url2, m.url3, m.weiboUrl].some(function (u) {
        return !!u && u.indexOf("bilibili.com/video") >= 0;
      });
    });
  }
  function shanxinWorksOf(m) {
    var works = [];
    if (hasType(m, "劇場版2")) works.push("movie2");
    if (hasType(m, "劇場版1")) works.push("movie1");
    if (hasType(m, "TVアニメ版") || hasType(m, "Anime") || hasType(m, "TV") || hasType(m, "TV版")) works.push("tv");
    if (hasType(m, "蓝溪镇") || hasType(m, "藍渓鎮")) works.push("lanxi");
    return works;
  }
  function aterekkoGalleryHtml(work) {
    var items = shanxinVideosApprox().filter(function (m) { return shanxinWorksOf(m).indexOf(work) >= 0; });
    if (!items.length) return '<p class="empty-note">アテレコ風景はまだありません。</p>';
    return '<p style="font-size:14px;color:var(--dim);margin:0 0 8px">' + items.length + "件</p>" + tileGrid(items);
  }

  /* -------- 声優表（本体の listTvVoices / listWorkVoices 導出） -------- */
  function canonicalVoiceName(name) {
    var t = String(name || "").trim();
    return t.replace(/们$/, "") || t;
  }
  function voiceRowsFor(work) {
    var byChar = {}, order = [];
    voices.filter(function (v) { return v.work === work; }).forEach(function (v) {
      if (!byChar[v.characterId]) { byChar[v.characterId] = []; order.push(v.characterId); }
      byChar[v.characterId].push(v);
    });
    var rows = order.map(function (cid) {
      var c = charById[cid];
      if (!c) return null;
      var list = byChar[cid].slice().sort(function (a, b) {
        return (a.episodeNo == null ? -1 : a.episodeNo) - (b.episodeNo == null ? -1 : b.episodeNo) ||
          String(a.charaName).localeCompare(String(b.charaName)) ||
          String(a.voiceName).localeCompare(String(b.voiceName));
      });
      return { character: c, charaName: String(c.name || "").split(/[,、，/]/)[0], voices: list };
    }).filter(Boolean);
    rows.sort(function (a, b) {
      return (a.character.no == null ? Number.MAX_SAFE_INTEGER : a.character.no) -
        (b.character.no == null ? Number.MAX_SAFE_INTEGER : b.character.no) ||
        String(a.character.name).localeCompare(String(b.character.name));
    });
    return rows;
  }
  function jpKeysOf(c) {
    var keys = {};
    [c.jpYomi, c.yomi, c.nameJp].concat(charNameParts(c)).forEach(function (v) {
      if (v && String(v).trim()) keys[String(v).trim()] = 1;
    });
    return keys;
  }
  function jpCastHit(castList, c) {
    if (!castList) return null;
    var keys = jpKeysOf(c);
    for (var i = 0; i < castList.length; i++) if (keys[castList[i].role]) return castList[i];
    return null;
  }
  function voiceLinkHtml(name, staffId) {
    var s = (staffId && staffById[staffId]) || staffRowByName(name);
    return s
      ? '<a href="#/staff/' + encodeURIComponent(s.id) + '" aria-label="声優 ' + esc(name) +
        'のスタッフ詳細を開く" style="color:var(--accent-ink);text-decoration:none">' + esc(name) + "</a>"
      : esc(name);
  }
  function charaLinkHtml(c, label) {
    return '<a href="#/character/' + encodeURIComponent(c.id) + '" aria-label="キャラクター ' +
      esc(label) + ' のページを開く" style="color:var(--accent-ink);text-decoration:none;font-weight:500">' +
      esc(label) + "</a>";
  }
  // 顔アイコン（リンクなし・丸型。本体の話一覧の並びと同じ）。
  function epFacesHtml(names, cap) {
    var chars = [];
    names.forEach(function (n) {
      var c = charByName[n];
      if (c && chars.indexOf(c) < 0) chars.push(c);
    });
    if (cap) chars = chars.slice(0, cap);
    if (!chars.length) return "";
    return '<span style="display:inline-flex;gap:4px">' + chars.map(function (c) {
      return c.imageUrl
        ? '<img class="face-ic" src="' + esc(c.imageUrl) + '" alt="' + esc(charDisplayName(c)) + '" title="' +
          esc(charDisplayName(c)) + '" loading="lazy" referrerpolicy="no-referrer" data-glyph="' +
          esc(glyphChar(charDisplayName(c))) + '" data-glyphcls="face-ic face-glyph">'
        : '<span class="face-ic face-glyph" role="img" aria-label="' + esc(charDisplayName(c)) + '">' +
          esc(glyphChar(charDisplayName(c))) + "</span>";
    }).join("") + "</span>";
  }

  function sectionTitlePlain(t, count) {
    return '<h2 class="section-title" style="margin-top:0">' + esc(t) +
      (count ? '<span class="st-count">' + esc(count) + "</span>" : "") + '</h2><div class="ink-rule"></div>';
  }
  function bindJumpButtons(root) {
    root.querySelectorAll("[data-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var el = document.getElementById(btn.getAttribute("data-jump"));
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function subTabsHtml(tabs, active) {
    return segBar(tabs.map(function (t) { return { key: t.key, label: t.label }; }), active, "サブタブ", "data-sub");
  }
  function bindJumpButtons(root) {
    root.querySelectorAll("[data-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var el = document.getElementById(btn.getAttribute("data-jump"));
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  /* -------- TVアニメ版（本体の TvOverview / TvStaffTab） -------- */
  var TV_STAFF_LABELS = { "原作・脚本": 1, "監督": 1, "監修": 1, "音楽": 1, "アニメーション制作": 1, "配音": 1, "主な声優": 1 };
  function isOfficialTvEpisodeSource(m) {
    var author = String(m.author || "").trim().replace(/^@+/, "");
    if (author === "山新" || author === "山新们") return false;
    // 北斗企鹅の配音組投稿は話一覧の材料に混ぜない（本体と
    // 同じ、オーナー指示 2026-12-27）。投稿自体は北斗企鹅の
    // ページ等から従来どおり辿れる。
    if (author === "北斗企鹅") return false;
    if (author.toLowerCase() === "heicat_movie_jp") return false;
    if (hasType(m, "日本")) return false;
    return true;
  }
  function isTvPromoMaterial(m) {
    return hasType(m, "宣伝") || hasType(m, "予告") || hasType(m, "日本") ||
      m.categories.indexOf("予告") >= 0 || /(^|[\s【「])PV/.test(m.title);
  }
  function isTvPosterMaterial(m) {
    if (episodeNumOf(m, "tv") != null) return false;
    return hasType(m, "ポスター") || /ポスター|海报|キービジュアル|キーヴィジュアル/.test(m.title);
  }
  function tvOverviewHtml(filings, books, posters) {
    var info = (D.workInfo || {}).tv;
    var h = '<div style="display:grid;gap:24px">';
    if (info) {
      var facts = (info.rows || []).filter(function (r) { return !TV_STAFF_LABELS[r.label]; });
      h += '<section aria-label="作品情報"><h3 class="sec-h3">作品情報（' + esc(info.title) + ")</h3>" +
        (info.synopsis ? '<p style="font-size:14px;line-height:1.9;margin:0 0 8px">' + esc(info.synopsis) + "</p>" : "") +
        (facts.length ? lvTableHtml(facts, true) : "") + "</section>";
      if (posters.length) {
        h += '<section aria-label="ポスター・キービジュアル"><h3 class="sec-h3">ポスター・キービジュアル<span class="cnt">' +
          posters.length + '件</span></h3><div style="display:grid;gap:20px;margin-top:12px">' +
          ["cn", "jp"].map(function (country) {
            var group = posters.filter(function (m) { return posterCountryOf(m) === country; });
            if (!group.length) return "";
            return "<div>" + countryHeading(country, group.length, true) + posterGalleryHtml(group) + "</div>";
          }).join("") + "</div></section>";
      }
      var jpVer = D.tvJpVersion || {};
      var jpStreamRows = (jpVer.broadcast || []).concat(jpVer.streaming || []);
      h += '<section aria-label="配信情報"><h3 class="sec-h3">配信情報</h3><div style="display:grid;gap:20px;margin-top:12px">' +
        (info.releaseTable && info.releaseTable.length ? "<div>" + countryHeading("cn", null, true) + lvTableHtml(info.releaseTable, false) + "</div>" : "") +
        (jpStreamRows.length ? "<div>" + countryHeading("jp", null, true) + lvTableHtml(jpStreamRows, false) + "</div>" : "") +
        "</div></section>";
      var discs = info.discs || [];
      var regions = [];
      discs.forEach(function (d) { if (regions.indexOf(d.region) < 0) regions.push(d.region); });
      if (regions.length) {
        h += '<section aria-label="円盤情報"><h3 class="sec-h3">円盤情報</h3>' + regions.map(function (region) {
          return '<div style="margin-top:12px"><p class="region-label">' + esc(region) + '</p><div style="margin-top:4px">' +
            discRegionTableHtml(discs.filter(function (d) { return d.region === region; }), "巻") + "</div></div>";
        }).join("") + "</section>";
      }
    }
    if (filings.length) {
      h += '<section aria-label="申請情報"><h3 class="sec-h3">申請情報<span class="cnt">' + filings.length +
        '件</span></h3><div style="margin-top:8px">' + tileGrid(filings) + "</div></section>";
    }
    h += bookInfoBlockHtml("書誌", books);
    return h + "</div>";
  }
  function tvVoiceTableHtml() {
    var rows = voiceRowsFor("tv");
    if (!rows.length) return '<p class="empty-note" style="padding:24px 0">声優はまだ登録されていません。</p>';
    var bodyRows = rows.map(function (row) {
      var byVoice = {}, keys = [];
      row.voices.forEach(function (v) {
        if (v.origin === "jp") return;
        var key = v.staffId ? "staff:" + v.staffId : "name:" + canonicalVoiceName(v.voiceName);
        if (!byVoice[key]) { byVoice[key] = { voiceName: v.voiceName, staffId: v.staffId, episodes: [], variants: {} }; keys.push(key); }
        var e = byVoice[key];
        e.variants[v.voiceName] = (e.variants[v.voiceName] || 0) + 1;
        if (v.episodeNo != null) e.episodes.push(v.episodeNo);
      });
      var entries = keys.map(function (k) {
        var e = byVoice[k];
        e.episodes.sort(function (a, b) { return a - b; });
        var spellings = Object.keys(e.variants).sort(function (a, b) {
          return e.variants[b] - e.variants[a] || a.length - b.length;
        });
        var plain = spellings.filter(function (n) { return canonicalVoiceName(n) === n; })[0];
        var best = plain || spellings[0];
        return { name: best ? canonicalVoiceName(best) : e.voiceName, staffId: e.staffId, episodes: e.episodes };
      });
      var subs;
      if (entries.length <= 1 || entries.some(function (e) { return e.episodes.length === 0; })) {
        subs = [{ range: null, cn: entries }];
      } else {
        var spans = entries.map(function (e) {
          return { e: e, min: Math.min.apply(null, e.episodes), max: Math.max.apply(null, e.episodes) };
        }).sort(function (a, b) { return a.min - b.min; });
        var sequential = spans.every(function (s, i) { return i === 0 || s.min > spans[i - 1].max; });
        subs = spans.map(function (s, i) {
          var range;
          if (sequential) {
            var start = i === 0 ? 1 : spans[i - 1].max + 1;
            range = i === spans.length - 1 ? start + "-" : start + "-" + s.max;
          } else range = s.min === s.max ? String(s.min) : s.min + "-" + s.max;
          return { range: range, cn: [s.e] };
        });
      }
      var hit = jpCastHit((D.tvJpVersion || {}).cast, row.character);
      var jpHtml = hit
        ? voiceLinkHtml(hit.name, (staffRowByName(hit.name) || {}).id)
        : '<span style="color:var(--dim)">-</span>';
      return subs.map(function (sub, i) {
        return "<tr>" +
          (i === 0 ? '<td rowspan="' + subs.length + '" style="white-space:nowrap">' + charaLinkHtml(row.character, row.charaName) + "</td>" : "") +
          "<td>" + (sub.range ? '<span style="margin-right:8px;white-space:nowrap;color:var(--dim)">' + esc(sub.range) + "</span>" : "") +
          sub.cn.map(function (v) { return voiceLinkHtml(v.name, v.staffId); }).join("、") + "</td>" +
          (i === 0 ? '<td rowspan="' + subs.length + '" style="white-space:nowrap">' + jpHtml + "</td>" : "") + "</tr>";
      }).join("");
    }).join("");
    return '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>キャラ名</th><th>中国声優</th><th>日本声優</th></tr></thead><tbody>' +
      bodyRows + "</tbody></table></div>";
  }
  function tvStaffHtml() {
    var info = (D.workInfo || {}).tv || {};
    var cnStaff = (info.rows || []).filter(function (r) { return TV_STAFF_LABELS[r.label] && r.label !== "主な声優"; });
    var jpVer = D.tvJpVersion || {};
    return '<div style="display:grid;gap:24px">' +
      '<section aria-label="中国のスタッフ">' + countryHeading("cn", null, true) +
      '<div style="margin-top:8px">' + lvTableHtml(cnStaff, true) + "</div></section>" +
      '<section aria-label="日本のスタッフ">' + countryHeading("jp", null, true) +
      '<div style="margin-top:8px">' + lvTableHtml(jpVer.staff || [], true) + "</div></section>" +
      '<section aria-label="声優"><h3 class="sec-h3">声優</h3>' + tvVoiceTableHtml() + "</section></div>";
  }
  // 本体の EpisodeGuideList(work=tv) そのまま: グループ化・
  // 代表行・タイトル・日付・画像・あらすじ・顔の導出は本体の
  // episodeGroups / episodeGroupTitle / EpisodeGuideList の
  // 規則どおり（予告は話番号を持たずグループに入らない、メン
  // バーはプール順、日付は代表行→メンバーの順にフォール
  // バック、画像は materialImage の優先＝blob コピー→URL）。
  // 行の遷移先は本体と同じく各話ページ（#/episode/、
  // renderEpisodeDetail。2027-01-01 に静的版にも各話ページを
  // 作った。それまでは各話ページ自体が無く、タイトル資料の
  // 資料ページへつないでいたため構成が本体と全く違っていた）。
  function tvDisplayImage(m) { return m.blobImage || m.imageUrl || null; }
  function tvEpisodeGroups(items) {
    var byKey = {}, order = [];
    items.forEach(function (m) {
      var n = isTrailerMaterial(m) ? null : episodeNumber(m.title);
      var key = n == null ? "id:" + m.id : "n:" + n;
      if (!byKey[key]) { byKey[key] = []; order.push(key); }
      byKey[key].push(m);
    });
    return order.map(function (key) {
      var members = byKey[key];
      var primary = members.slice().sort(function (a, b) {
        var ca = (a.credits || []).length > 0 ? 1 : 0, cb = (b.credits || []).length > 0 ? 1 : 0;
        if (cb !== ca) return cb - ca;
        if ((b.charaNames || []).length !== (a.charaNames || []).length)
          return (b.charaNames || []).length - (a.charaNames || []).length;
        return (a.postedAt || "").localeCompare(b.postedAt || "");
      })[0];
      return {
        num: key.indexOf("n:") === 0 ? Number(key.slice(2)) : null,
        primary: primary,
        members: members
      };
    });
  }
  function tvGroupTitle(g) {
    var restOf = function (t) {
      var cleaned = cleanXTitle(t).trim();
      if (/^\d+(?:\.\d+)?$/.test(cleaned)) return "";
      return cleaned
        .replace(/^第\s*\d+(?:\.\d+)?\s*[集话話回]\s*[：:、・／-]?\s*/, "")
        .replace(/^\d+(?:\.\d+)?\s*[話话]\s*/, "")
        .trim();
    };
    var best = g.primary, bestScore = restOf(best.title).length;
    g.members.forEach(function (m) {
      if (m.id === best.id) return;
      if (/あらすじ|予告/.test(m.title)) return;
      var score = restOf(m.title).length;
      if (score > bestScore) { best = m; bestScore = score; }
    });
    return { title: cleanXTitle(best.title), material: best };
  }
  function tvEpisodeTableHtml(items) {
    var groups = tvEpisodeGroups(items).filter(function (g) { return g.num != null; });
    groups.sort(function (a, b) { return a.num - b.num; });
    if (!groups.length) return '<p class="empty-note">話はまだありません。</p>';
    var durations = D.tvEpisodeDurations || {};
    // 弧のキービジュアル（本体の arcVisualOf: この一覧のプール
    // 内から、众生之门篇＝その PV 投稿、学前篇＝「学前篇！明年见」
    // の投稿。画像が無い弧は見出しのみ）。
    var arcVisualOf = function (arc) {
      var m = arc === "zsm"
        ? items.filter(function (x) { return hasType(x, "众生之门篇") && /^PV/.test(x.title.trim()); })[0]
        : items.filter(function (x) { return x.title.indexOf("学前篇！明年见") >= 0; })[0];
      return m && tvDisplayImage(m) ? m : null;
    };
    var arcs = [
      { key: "base", title: null, visual: null, list: groups.filter(function (g) { return g.num < 29; }) },
      { key: "zsm", title: "众生之门篇", visual: arcVisualOf("zsm"), list: groups.filter(function (g) { return g.num >= 29 && g.num < 41; }) },
      { key: "xq", title: "学前篇", visual: arcVisualOf("xq"), list: groups.filter(function (g) { return g.num >= 41; }) }
    ].filter(function (a) { return a.list.length > 0; });
    var rowHtml = function (g) {
      var p = g.primary;
      var titleM = tvGroupTitle(g);
      var imageMember = g.members.filter(function (x) { return tvDisplayImage(x); })[0] || p;
      var img = tvDisplayImage(imageMember);
      var synopsis = (g.members.map(function (x) { return x.synopsis; }).filter(Boolean)[0]) || "";
      var date = fmtDateJp(p.postedAt) ||
        fmtDateJp((g.members.map(function (x) { return x.postedAt; }).filter(Boolean)[0]) || "");
      var names = [];
      g.members.forEach(function (m) { (voiceCharaByMaterial[m.id] || []).forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); }); });
      var dur = durations[String(g.num)];
      return '<tr><td>' + (img ? '<img class="ep-img" src="' + esc(img) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + "</td>" +
        '<td class="ep-date">' + esc(date) + "</td>" +
        '<td class="ep-dur">' + (dur != null ? esc(dur) : "") + "</td>" +
        '<td class="ep-title"><a href="#/episode/' + encodeURIComponent(titleM.material.id) + '">' + esc(titleM.title) + "</a></td>" +
        '<td class="ep-syn"' + (synopsis ? ' title="' + esc(synopsis) + '"' : "") + "><span>" + esc(synopsis) + "</span></td>" +
        '<td>' + epFacesHtml(names, 5) + "</td></tr>";
    };
    var h = "";
    arcs.forEach(function (arc) {
      if (arc.title) {
        h += '<div class="arc-head">' +
          (arc.visual ? '<a href="#/material/' + encodeURIComponent(arc.visual.id) + '" aria-label="「' + esc(cleanXTitle(arc.visual.title)) + '」の資料ページを開く"><img src="' + esc(tvDisplayImage(arc.visual)) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></a>' : "") +
          "<h3>" + esc(arc.title) + "</h3></div>";
      }
      h += '<div class="data-table-wrap"><table class="data-table ep-table"><thead><tr><th>画像</th><th>公開日</th><th>話</th><th>タイトル</th><th>あらすじ</th><th>キャラクター</th></tr></thead><tbody>' +
        arc.list.map(rowHtml).join("") + "</tbody></table></div>";
    });
    return h;
  }
  function drawTvTab(body, pool) {
    var tvAll = pool.slice().sort(function (a, b) {
      var ea = episodeNumber(a.title), eb = episodeNumber(b.title);
      if (ea != null && eb != null) return ea - eb;
      if (ea != null) return -1;
      if (eb != null) return 1;
      return (b.postedAt || "").localeCompare(a.postedAt || "");
    });
    var episodeItems = tvAll.filter(isOfficialTvEpisodeSource);
    var filings = tvAll.filter(function (m) { return hasType(m, "申請情報"); });
    var posters = tvAll.filter(isTvPosterMaterial);
    var books = booksForWork("tv");
    var promoItems = tvAll.filter(isTvPromoMaterial);
    var promoCn = promoItems.filter(function (m) { return materialCountry(m) === "cn"; });
    var promoJp = promoItems.filter(function (m) { return materialCountry(m) === "jp"; });
    // 「情報」プールは本体と同じ Type による正の定義（オーナー
    // 仕様、2026-12-28・専用仕様「TVアニメ版の『情報』」）:
    // Type に「TVアニメ版」を含み、かつ Q&A・インタビュー・
    // 小ネタ・情報 のいずれかの Type を持つ資料だけを表示する。
    // 別名で触れられているだけの資料は対象にしない（旧仕様は
    // 消去）。比丢BIU アカウントの投稿は含めない（従来どおり）。
    var infoTypes = { "Q&A": 1, "インタビュー": 1, "小ネタ": 1, "情報": 1 };
    var infoItems = tvAll.filter(function (m) {
      return hasType(m, "TVアニメ版") &&
        m.types.some(function (t) { return infoTypes[t]; }) &&
        String(m.author || "").trim().replace(/^@+/, "") !== "比丢BIU";
    });
    // Q&A・インタビューとそれ以外は小見出しで分けず、1つの
    // 表にまとめて出す（オーナー指示、2026-12-28: 小見出し
    // 分割の仕様は消去。本体と同じ）。
    var tabs = [{ key: "gaiyo", label: "概要" }];
    tabs.push({ key: "screenings", label: "放映/上映" });
    if (episodeItems.some(function (m) { return episodeNumOf(m, "tv") != null; })) tabs.push({ key: "episodes", label: "話一覧" });
    tabs.push({ key: "staff", label: "Staff" }, { key: "aterekko", label: "アテレコ風景" }, { key: "promo", label: "宣伝" }, { key: "info", label: "情報" });
    var cur = "gaiyo";
    var draw = function () {
      // 見出しは本体の SectionTitle どおり: タイトル左・件数は
      // 見出し行の右端に小さく出す（タイトル直後に付けない）。
      var html = '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px">' +
        '<h2 class="section-title" style="margin-top:0">TVアニメ版</h2>' +
        '<span style="font-size:14px;color:var(--dim);white-space:nowrap">' + tvAll.length + "件</span></div>" +
        '<div class="ink-rule"></div>' + subTabsHtml(tabs, cur) + '<div style="margin-top:14px">';
      if (cur === "gaiyo") {
        html += tvOverviewHtml(filings, books, posters);
        if (!tvAll.length) html += '<p class="empty-note">TVアニメ版の資料はまだありません。</p>';
      } else if (cur === "screenings") html += tvScreeningsHtml();
      else if (cur === "episodes") html += tvEpisodeTableHtml(episodeItems);
      else if (cur === "staff") html += tvStaffHtml();
      else if (cur === "aterekko") html += aterekkoGalleryHtml("tv");
      else if (cur === "promo") {
        html += '<div style="display:grid;gap:24px">' +
          (promoCn.length ? "<div>" + countryHeading("cn", promoCn.length, true) + tileGrid(promoCn) + "</div>" : "") +
          (promoJp.length ? "<div>" + countryHeading("jp", promoJp.length, true) + tileGrid(promoJp) + "</div>" : "") +
          (promoItems.length ? "" : '<p class="empty-note">宣伝はまだありません。</p>') + "</div>";
      } else {
        html += '<div style="display:grid;gap:20px">' +
          (infoItems.length ? materialListTable(infoItems) : '<p class="empty-note">情報はまだありません。</p>') + "</div>";
      }
      html += "</div>";
      body.innerHTML = html;
      fixImages(body);
      bindSegBar(body, "data-sub", function (k) { cur = k; draw(); });
    };
    draw();
  }

  /* -------- 劇場版（本体の MovieWorkSection） -------- */
  function posterMovieOf(m) {
    if (hasType(m, "グッズ") || hasType(m, "Cafe") || hasType(m, "設定資料集")) return null;
    if (!hasType(m, "ポスター") && !/ポスター|海报|キービジュアル|キーヴィジュアル|版本ビジュアル/.test(m.title)) return null;
    if (hasType(m, "劇場版2")) return "m2";
    if (hasType(m, "劇場版1")) return "m1";
    if (hasType(m, "TVアニメ版") || hasType(m, "Anime") || hasType(m, "TV")) return null;
    var d = m.postedAt || "";
    if (d && d <= "2021-12-31") return "m1";
    if (d && d >= "2025-01-01") return "m2";
    return null;
  }
  function movieOf(m) {
    if (hasType(m, "劇場版2")) return "m2";
    if (hasType(m, "劇場版1")) return "m1";
    if (hasType(m, "TVアニメ版") || hasType(m, "Anime") || hasType(m, "TV")) return null;
    if (/戦記\s*2|战记\s*2/.test(m.title + "\n" + (m.textNote || ""))) return "m2";
    if (hasType(m, "予告")) return "m1";
    return null;
  }
  function movieItemCountry(m) {
    if (hasType(m, "海外")) return "other";
    if (m.author === "LMYK") return "jp";
    return materialCountry(m);
  }
  function isMovie1Interview(m) {
    if (hasType(m, "劇場版2")) return false;
    if (m.categories.indexOf("万聖街") >= 0) return false;
    if (/蓝溪镇|藍渓鎮|阿凡达/.test(m.title)) return false;
    var d = m.postedAt || "";
    return d >= "2019-08-01" && d <= "2021-12-31";
  }
  /* 本体の charaAppearsInMovie と同じ判定: キャラクターの
     登場の各パートがこの劇場版を指すか（劇場版2 / 剧场版2 は
     2のみ、2の付かない劇場版 / 剧场版 は1）。 */
  function charaAppearsInMovie(c, which) {
    var hit = false;
    (c.appearances || []).forEach(function (a) {
      String(a).split(/[\n・、,，/\s]+/).forEach(function (part) {
        var p = part.trim();
        if (!p) return;
        if (which === "m2") {
          if (p.indexOf("劇場版2") >= 0 || p.indexOf("剧场版2") >= 0) hit = true;
        } else if (
          (p.indexOf("劇場版") >= 0 || p.indexOf("剧场版") >= 0) &&
          p.indexOf("劇場版2") < 0 && p.indexOf("剧场版2") < 0
        ) {
          hit = true;
        }
      });
    });
    return hit;
  }
  function movieDataFor(key) {
    var typeLabel = key === "movie1" ? "劇場版1" : "劇場版2";
    var which = key === "movie1" ? "m1" : "m2";
    var ofMovie = function (m) { return hasType(m, typeLabel); };
    var posters = materials.filter(function (m) { return posterMovieOf(m) === which && m.imageUrl; }).sort(byDateTitleAsc);
    // The movie's 祝 pictures join the 概要 poster gallery
    // (owner request, 2026-12-27) as the 祝 group under 億 —
    // the 絵 pages show neither 祝 nor カウントダウン.
    materials.filter(function (m) { return hasType(m, "祝") && ofMovie(m) && m.imageUrl; }).forEach(function (m) {
      if (posters.indexOf(m) < 0) posters.push(m);
    });
    posters.sort(byDateTitleAsc);
    var trailers = materials.filter(function (m) {
      return (hasType(m, "予告") || /予告|预告|預告/.test(m.title)) && movieOf(m) === which;
    }).sort(byDateTitleAsc);
    var talkAll = materials.filter(function (m) { return hasType(m, "Q&A") || isInterviewMaterial(m); });
    var movie1Era = function (m) { return (m.postedAt || "") <= "2021-12-31"; };
    var isMtjj = function (m) { return String(m.author || "").replace(/^@/, "").toLowerCase() === "mtjj"; };
    var qaItems;
    if (which === "m1") {
      qaItems = talkAll.filter(function (m) {
        return (hasType(m, "Q&A") && isMtjj(m) && !isInterviewMaterial(m) && movie1Era(m)) ||
          (hasType(m, "Q&A") && !isMtjj(m) && !isInterviewMaterial(m) && /路演|见面会|見面会/.test(m.title) && movie1Era(m)) ||
          (isInterviewMaterial(m) && isMovie1Interview(m));
      });
    } else {
      qaItems = talkAll.filter(function (m) { return hasType(m, "劇場版2"); });
    }
    qaItems = dedupeById(qaItems).sort(byDateTitleAsc);
    var design = materials.filter(function (m) { return hasType(m, which === "m1" ? "罗小黑战记设计手稿" : "罗小黑战记2设计稿"); });
    var designIds = {};
    design.forEach(function (m) { designIds[m.id] = 1; });
    var storyboard = which === "m2" ? materials.filter(function (m) {
      return hasType(m, "劇場版2") && /分镜|絵コンテ/.test(m.title) && !hasType(m, "FanArt") && !designIds[m.id];
    }) : [];
    var art = which === "m2" ? [
      { key: "wanan", label: "晩安", items: materials.filter(function (m) { return hasType(m, "晚安") && m.imageUrl && ofMovie(m); }) },
      { key: "piao", label: "票", items: materials.filter(function (m) { return hasType(m, "票") && ofMovie(m) && m.imageUrl; }) },
      { key: "biaoqing", label: "表情", items: materials.filter(function (m) { return hasType(m, "表情") && ofMovie(m) && m.imageUrl; }) }
    ] : [];
    var promoItems = materials.filter(function (m) {
      return ofMovie(m) && (hasType(m, "宣伝") || hasType(m, "日本")) &&
        !hasType(m, "グッズ") && !hasType(m, "FanArt") && !hasType(m, "配信");
    });
    var promoGroups = ["cn", "jp", "other"].map(function (country) {
      return { country: country, items: promoItems.filter(function (m) { return movieItemCountry(m) === country; }).sort(byDateTitleAsc) };
    }).filter(function (g) { return g.items.length; });
    return {
      info: (D.workInfo || {})[key] || null,
      posters: posters,
      stream: materials.filter(function (m) { return hasType(m, "配信") && ofMovie(m); }),
      overseas: materials.filter(function (m) { return hasType(m, "海外") && (which === "m2" ? hasType(m, "劇場版2") : !hasType(m, "劇場版2")); }),
      trailers: trailers,
      filings: materials.filter(function (m) { return hasType(m, "申請情報") && ofMovie(m); }),
      roadshow: materials.filter(function (m) { return hasType(m, "先行上映") && ofMovie(m); }).sort(byDateTitleAsc),
      books: booksForWork(which),
      design: design,
      storyboard: storyboard,
      authors: materials.filter(function (m) { return hasType(m, "罗小黑战记的作者们") && ofMovie(m); }),
      art: art,
      promoGroups: promoGroups,
      qaItems: qaItems,
      // 「鹿野那声」(オーナー指定、2026-12-31): Type 声・劇場版2
      // のため小ネタ条件では届かないが、劇場版2の「情報」に
      // 表示する（本体 ContentView と同じ。ofMovie が劇場版1
      // 側への混入を防ぐ）。
      koneta: materials.filter(function (m) { return (hasType(m, "小ネタ") || m.id === "27bd5589-0035-8051-9c9c-cee380ac22f7") && ofMovie(m); }),
      fanart: materials.filter(function (m) { return hasType(m, "FanArt") && ofMovie(m); }),
      // 放映/上映タブ用（本体の MovieViewData.broadcasts /
      // screenings と同じ。オーナーの範囲定義、2027-01-02:
      // 最初の放映・上映と配信中のものは含めず、期間経過後
      // にテレビ局・映画館が投稿する再放送・再上映の告知を
      // 集める）。
      broadcasts: materials.filter(function (m) {
        return ofMovie(m) && (hasType(m, "日本") || hasType(m, "news")) && /放送|放映/.test(m.title) && !/配信/.test(m.title) &&
          !hasType(m, "特典") && !hasType(m, "前売券") && !hasType(m, "グッズ") && !hasType(m, "FanArt") && !hasType(m, "祝");
      }).sort(byActualDateTitleAsc),
      screenings: (function () {
        var info = (D.workInfo || {})[key] || {};
        var release = (info.rows || []).filter(function (r) { return r.label === "公開"; })[0];
        var jm = release && release.jp ? /(\d{4})年(\d{1,2})月(\d{1,2})日/.exec(release.jp) : null;
        var jpReleaseNum = jm ? Number(jm[1]) * 10000 + Number(jm[2]) * 100 + Number(jm[3]) : Infinity;
        var pool = materials.filter(function (m) {
          if (!ofMovie(m)) return false;
          if (m.title.indexOf("上映") < 0) return false;
          if (/先行上映|上映劇場のお知らせ|海外上映|配信/.test(m.title)) return false;
          if (["特典", "前売券", "グッズ", "FanArt", "ポスター", "カウントダウン", "先行上映"].some(function (t) { return hasType(m, t); })) return false;
          var n = postedNumOf(m.postedAt);
          return n !== null && n > jpReleaseNum;
        });
        // チネチッタ LIVEZOUND の投稿は作品 Type を持たない
        // が本文で両作の上映を告知しているため、両作に ID
        // 指定で加える（本体 movieDataFor と同じ）。
        var livezound = null;
        for (var i = 0; i < materials.length; i++) {
          if (materials[i].id === "local-x-cinecitta-livezound-20261211") { livezound = materials[i]; break; }
        }
        if (livezound && !pool.some(function (m) { return m.id === livezound.id; })) pool.push(livezound);
        return pool.sort(byActualDateTitleAsc);
      })(),
      beijing: materials.filter(function (m) { return hasType(m, "北京首映") && ofMovie(m); }),
      // 概要の一番下に出す登場キャラクター（本体の
      // MovieCastSection と同じ: 登場がこの劇場版を指す
      // キャラクターを BType で並べる。オーナー指示、
      // 2027-01-02）。
      cast: characters.filter(function (c) { return charaAppearsInMovie(c, which); })
    };
  }
  function movieReleaseTableHtml(info) {
    var release = (info.rows || []).filter(function (r) { return r.label === "公開"; })[0];
    var box = (info.rows || []).filter(function (r) { return r.label === "興行収入"; })[0];
    if (!release && !box) return "";
    var rows = [
      { country: "中国", date: release ? release.value.replace(/（中国）\s*$/, "").trim() : "", box: box ? box.value.replace(/^中国内地：/, "").trim() : "" },
      { country: "日本", date: release ? (release.jp || "") : "", box: box && box.jp ? box.jp.replace(/^日本：/, "").trim() : "" }
    ].filter(function (r) { return r.date || r.box; });
    if (!rows.length) return "";
    return '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>国</th><th>公開日</th><th>興行収入</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td style="white-space:nowrap;font-weight:500"><span aria-hidden="true">' +
          (r.country === "日本" ? "🇯🇵" : "🇨🇳") + "</span> " + r.country + "</td><td>" +
          esc(r.date || "-") + "</td><td>" + esc(r.box || "-") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  function streamNoteRows(text) {
    var rows = [];
    var current = null;
    String(text || "").split(/\n+/).forEach(function (rawLine) {
      var line = rawLine.trim();
      if (!line) return;
      var sm = /^(.{1,40}?)[:：]\s*$/.exec(line);
      if (sm) {
        current = { label: sm[1].trim(), value: "" };
        rows.push(current);
        return;
      }
      if (!current) {
        current = { label: "内容", value: "" };
        rows.push(current);
      }
      current.value += (current.value ? "\n" : "") + line;
    });
    return rows.filter(function (r) { return r.value.trim().length > 0; });
  }
  function movieStreamSectionHtml(stream, overseas) {
    if (!stream.length && !overseas.length) return "";
    var countryOf = function (m) {
      var mm = /配信情報（(.+)）/.exec(m.title);
      return mm ? mm[1] : cleanXTitle(m.title);
    };
    var rank = function (c) { return c === "中国" ? 0 : c === "日本" ? 1 : 2; };
    var sorted = stream.slice().sort(function (a, b) { return rank(countryOf(a)) - rank(countryOf(b)); });
    var h = '<section aria-label="配信情報"><h3 class="sec-h3">配信情報</h3><div style="display:grid;gap:20px;margin-top:12px">';
    sorted.forEach(function (m) {
      var rows = streamNoteRows(m.textNote);
      if (!rows.length) return;
      var flag = countryFlagOf(countryOf(m));
      h += '<div><p style="font-size:14px;font-weight:600;margin:0 0 4px">' +
        (flag ? '<span aria-hidden="true">' + flag + "</span> " : "") + esc(countryOf(m)) + "</p>" +
        lvTableHtml(rows, false) + "</div>";
    });
    if (overseas.length) {
      h += '<div><p style="font-size:14px;font-weight:600;margin:0 0 4px">海外リリース</p>' +
        '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>日付</th><th>タイトル</th><th>投稿者</th></tr></thead><tbody>' +
        overseas.map(function (m) {
          return '<tr><td style="white-space:nowrap">' + esc(fmtDate(m.postedAt)) +
            '</td><td><a href="#/material/' + encodeURIComponent(m.id) +
            '" style="text-decoration:none;font-weight:500;color:var(--accent-ink)">' + esc(cleanXTitle(m.title)) +
            '</a></td><td style="white-space:nowrap">' + esc(m.author || "") + "</td></tr>";
        }).join("") + "</tbody></table></div></div>";
    }
    return h + "</div></section>";
  }
  function movieDiscSectionHtml(info) {
    var discs = (info && info.discs) || [];
    var regions = [];
    discs.forEach(function (d) { if (regions.indexOf(d.region) < 0) regions.push(d.region); });
    if (!regions.length) return "";
    return '<section aria-label="円盤情報"><h3 class="sec-h3">円盤情報</h3>' + regions.map(function (region) {
      var flag = countryFlagOf(region);
      return '<div style="margin-top:12px"><p class="region-label">' +
        (flag ? '<span aria-hidden="true">' + flag + "</span> " : "") + esc(region) +
        '</p><div style="margin-top:4px">' +
        discRegionTableHtml(discs.filter(function (d) { return d.region === region; }), "形態") + "</div></div>";
    }).join("") + "</section>";
  }
  function movieBooksSectionHtml(books) {
    if (!books.length) return "";
    return '<section aria-label="書誌"><h3 class="sec-h3">書誌<span class="cnt">' + books.length +
      '件</span></h3><div style="display:grid;gap:20px;margin-top:12px">' +
      splitByCountry(books).map(function (cg) {
        return "<div>" + countryHeading(cg.country, cg.items.length, true) +
          '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>表紙</th><th>タイトル</th><th>発売日</th></tr></thead><tbody>' +
          cg.items.map(function (m) {
            var title = cleanXTitle(m.title);
            return '<tr><td><a class="book-cover" href="#/material/' + encodeURIComponent(m.id) +
              '" aria-label="資料「' + esc(title) + '」を開く">' +
              (m.imageUrl ? imgTag(m.imageUrl, title, "", "book-glyph")
                : '<span class="book-glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>") + "</a></td>" +
              '<td><a href="#/material/' + encodeURIComponent(m.id) +
              '" style="text-decoration:none;font-weight:500;color:var(--accent-ink)">' + esc(title) + "</a></td>" +
              '<td style="white-space:nowrap">' + esc(fmtDate(m.releaseAt || m.postedAt)) + "</td></tr>";
          }).join("") + "</tbody></table></div></div>";
      }).join("") + "</div></section>";
  }
  function movieRoadshowTableHtml(items) {
    if (!items.length) return "";
    return '<section aria-label="先行上映・路演"><h3 class="sec-h3">先行上映・路演（<span aria-hidden="true">🇨🇳</span>中国）</h3>' +
      '<div class="data-table-wrap" style="margin-top:8px"><table class="data-table"><thead><tr><th>画像</th><th>日付</th><th>場所・内容</th></tr></thead><tbody>' +
      items.map(function (m) {
        return "<tr><td>" + (m.imageUrl ? '<img class="road-img" src="' + esc(m.imageUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + "</td>" +
          '<td style="white-space:nowrap">' + esc(fmtDate(m.postedAt)) + "</td>" +
          '<td><a href="#/material/' + encodeURIComponent(m.id) +
          '" style="text-decoration:none;font-weight:500;color:var(--accent-ink)">' + esc(cleanXTitle(m.title)) + "</a></td></tr>";
      }).join("") + "</tbody></table></div></section>";
  }
  /* 本体の MaterialAnnouncementTable と同じ告知表（日付 /
     タイトル / 投稿者）。放映/上映タブの放映履歴と
     海外リリースで使う。actual=true のとき（放映/上映タブ
     のみ）日付欄は投稿日ではなく実際の放映/上映日（期間が
     あればそれ、無ければ投稿日）を出す（本体の actualDate
     と同じ。オーナー指示、2027-01-02）。 */
  function announcementTableHtml(items, actual) {
    return '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>日付</th><th>タイトル</th><th>投稿者</th></tr></thead><tbody>' +
      items.map(function (m) {
        return '<tr><td style="white-space:nowrap">' + esc(actual && m.period ? m.period : fmtDate(m.postedAt)) +
          '</td><td><a href="#/material/' + encodeURIComponent(m.id) +
          '" style="text-decoration:none;font-weight:500;color:var(--accent-ink)">' + esc(cleanXTitle(m.title)) +
          '</a></td><td style="white-space:nowrap">' + esc(m.author || "") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  /* 本体の MovieBeijingPremiereSection と同じ北京首映の行。
     本体は専用ビュー（北京首映の画像一覧）を開くが、静的版に
     そのビューは無いため、告知投稿の資料ページへつなぐ
     （静的版の既存の欠落と同じ扱い）。 */
  function beijingPremiereSectionHtml(items) {
    var main = items.filter(function (m) { return String(m.weiboUrl || "").endsWith("/PA7c0kXD9"); })[0];
    if (!main) return "";
    return '<section aria-label="北京首映"><h3 class="sec-h3">北京首映（<span aria-hidden="true">🇨🇳</span>中国）</h3>' +
      '<div class="data-table-wrap" style="margin-top:8px"><table class="data-table"><thead><tr><th>画像</th><th>日付</th><th>場所</th></tr></thead><tbody>' +
      "<tr><td>" + (main.imageUrl ? '<img class="road-img" src="' + esc(main.imageUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + "</td>" +
      '<td style="white-space:nowrap">' + esc(fmtDate(main.period || main.postedAt)) + "</td>" +
      '<td><a href="#/material/' + encodeURIComponent(main.id) +
      '" style="text-decoration:none;font-weight:500;color:var(--accent-ink)">北京朝阳公园</a></td></tr>' +
      "</tbody></table></div></section>";
  }
  /* 放映/上映タブの見出しアイコン（オーナー指示、2027-01-02:
     放映履歴にはTV、上映履歴には映画（クラッパーボード）。
     本体の lucide-react Tv / Clapperboard と同じパスデータ）。 */
  var TV_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-4px;margin-right:6px;color:var(--accent)"><path d="m17 2-5 5-5-5"/><rect width="20" height="15" x="2" y="7" rx="2"/></svg>';
  var FILM_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-4px;margin-right:6px;color:var(--accent)"><path d="m12.296 3.464 3.02 3.956"/><path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="m6.18 5.276 3.1 3.899"/></svg>';
  /* 本体の MovieScreeningsTab と同じ放映/上映タブ（劇場版）。
     最初の放映・上映（公開・北京首映・先行上映/路演・海外
     リリース）と配信は含めず、期間経過後の再放送・再上映の
     告知投稿だけを集める（オーナーの範囲定義、2027-01-02）。 */
  function movieScreeningsHtml(data) {
    if (!data.broadcasts.length && !data.screenings.length) return '<p class="empty-note">放映・上映の記録はまだありません。</p>';
    var h = '<div style="display:grid;gap:24px">';
    if (data.broadcasts.length) {
      h += '<section aria-label="放映履歴"><h3 class="sec-h3">' + TV_SVG + '放映履歴<span class="cnt">' + data.broadcasts.length +
        '件</span></h3><div style="margin-top:8px">' + announcementTableHtml(data.broadcasts, true) + "</div></section>";
    }
    if (data.screenings.length) {
      h += '<section aria-label="上映履歴"><h3 class="sec-h3">' + FILM_SVG + '上映履歴<span class="cnt">' + data.screenings.length +
        '件</span></h3><div style="margin-top:8px">' + announcementTableHtml(data.screenings, true) + "</div></section>";
    }
    return h + "</div>";
  }
  /* 本体の TvScreeningsTab と同じ放映/上映タブ（TVアニメ版）。
     最初の放映（2025-10-05 の再編集版・日本放送開始）と
     配信は含めず、それ以降の放送告知だけを集める。現データ
     では該当が無く、空の注記になる（本体と同じ）。 */
  function tvScreeningsHtml() {
    var pool = materials.filter(function (m) {
      return hasType(m, "TVアニメ版") && (hasType(m, "日本") || hasType(m, "news")) && /放送|放映/.test(m.title) && !/配信/.test(m.title) &&
        !hasType(m, "特典") && !hasType(m, "前売券") && !hasType(m, "グッズ") && !hasType(m, "FanArt") &&
        (postedNumOf(m.postedAt) || 0) > 20251005;
    }).sort(byActualDateTitleAsc);
    if (!pool.length) return '<p class="empty-note">放映・上映の記録はまだありません。</p>';
    return '<div style="display:grid;gap:24px"><section aria-label="放映履歴"><h3 class="sec-h3">' + TV_SVG +
      '放映履歴<span class="cnt">' + pool.length + '件</span></h3><div style="margin-top:8px">' +
      announcementTableHtml(pool, true) + "</div></section></div>";
  }
  function movieScriptHtml(info) {
    var script = info.script;
    if (!script) return '<p class="empty-note">台詞・脚本の資料はまだありません。</p>';
    var h = '<div style="display:grid;gap:20px">' + lvTableHtml([{ label: "脚本", value: script.writers }], false);
    if (script.filingSynopsis) {
      h += '<section aria-label="脚本備案梗概"><h3 class="sec-h3" style="margin-bottom:8px">国家电影局 備案梗概（原文）</h3>' +
        '<p style="font-size:14px;line-height:1.9;margin:0">' + esc(script.filingSynopsis) + "</p></section>";
    }
    var linkItems = (script.links || []).map(function (l) { return matById[l.id]; }).filter(Boolean);
    if (linkItems.length) {
      h += '<section aria-label="脚本資料"><h4 style="font-size:14px;font-weight:600;color:var(--dim);margin:0 0 8px">脚本</h4>' +
        officialSplitHtml(linkItems) + "</section>";
    }
    return h + "</div>";
  }
  function movieOverviewHtml(data) {
    var info = data.info;
    var h = '<div style="display:grid;gap:24px">';
    if (info) {
      if (info.synopsis) h += '<p style="font-size:14px;line-height:1.9;margin:0">' + esc(info.synopsis) + "</p>";
      h += '<section aria-label="公開・興行収入"><h3 class="sec-h3">公開・興行収入</h3>' + movieReleaseTableHtml(info) + "</section>";
    }
    if (data.posters.length) {
      ["cn", "jp"].forEach(function (country) {
        var inCountry = data.posters.filter(function (m) { return posterCountryOf(m) === country; });
        if (!inCountry.length) return;
        h += '<section aria-label="' + (country === "cn" ? "中国のポスター・キービジュアル" : "日本のポスター・キービジュアル") + '">' +
          countryHeading(country, inCountry.length, false) +
          '<div style="display:grid;gap:16px">' + POSTER_CATEGORY_HEADINGS.map(function (cat) {
            var group = inCountry.filter(function (m) { return posterCategoryOf(m) === cat.key; });
            if (!group.length) return "";
            return '<div><p style="font-size:14px;font-weight:600;margin:0 0 6px">' + esc(cat.label) +
              '<span class="cnt">' + group.length + '件</span></p>' + posterGalleryHtml(group) + "</div>";
          }).join("") + "</div></section>";
      });
    }
    if (info) {
      var facts = (info.rows || []).filter(function (r) {
        return r.label !== "公開" && r.label !== "興行収入" && r.label !== "主な声優";
      });
      if (facts.length) h += '<section aria-label="作品情報"><h3 class="sec-h3">作品情報</h3>' + lvTableHtml(facts, true) + "</section>";
    }
    h += movieStreamSectionHtml(data.stream, data.overseas);
    if (info) h += movieDiscSectionHtml(info);
    if (data.trailers.length) {
      h += '<section aria-label="予告"><h3 class="sec-h3">予告<span class="cnt">' + data.trailers.length +
        '件</span></h3><div style="margin-top:8px">' + tileGrid(data.trailers) + "</div></section>";
    }
    if (data.filings.length) {
      h += '<section aria-label="申請情報"><h3 class="sec-h3">申請情報<span class="cnt">' + data.filings.length +
        '件</span></h3><div style="margin-top:8px">' + tileGrid(data.filings) + "</div></section>";
    }
    h += movieRoadshowTableHtml(data.roadshow);
    h += movieBooksSectionHtml(data.books);
    if (info && info.script) {
      h += '<section aria-label="原文"><button type="button" class="orig-btn" data-orig aria-expanded="false">原文</button>' +
        '<div data-orig-body hidden style="margin-top:16px">' + movieScriptHtml(info) + "</div></section>";
    }
    // 登場キャラクターは概要の一番下（本体と同じ、オーナー
    // 指示 2027-01-02）。登場するキャラクターが無ければ
    // 見出しごと出さない。
    if (data.cast && data.cast.length) {
      h += '<section aria-label="登場キャラクター"><h3 class="sec-h3">登場キャラクター<span class="cnt">' + data.cast.length +
        '人</span></h3><div class="chara-grid" style="margin-top:8px">' + data.cast.map(charaTile).join("") + "</div></section>";
    }
    return h + "</div>";
  }
  function movieCastTableHtml(key, info) {
    var rows = voiceRowsFor(key);
    if (!rows.length) return '<p class="empty-note">声優はまだ登録されていません。</p>';
    var bodyRows = rows.map(function (row) {
      var cnMap = {}, cnKeys = [], jpRel = null;
      row.voices.forEach(function (v) {
        if (v.origin === "jp") { if (!jpRel) jpRel = { name: v.voiceName, staffId: v.staffId }; return; }
        var k = v.staffId ? "staff:" + v.staffId : "name:" + canonicalVoiceName(v.voiceName);
        if (!cnMap[k]) { cnMap[k] = { name: canonicalVoiceName(v.voiceName), staffId: v.staffId }; cnKeys.push(k); }
      });
      var cn = cnKeys.map(function (k) { return cnMap[k]; });
      var hit = jpCastHit(info && info.jpVersion ? info.jpVersion.cast : null, row.character);
      var jp = hit
        ? { name: hit.name, staffId: (staffRowByName(hit.name) || {}).id || null }
        : jpRel;
      return '<tr><td style="white-space:nowrap">' + charaLinkHtml(row.character, row.charaName) + "</td><td>" +
        (cn.length ? cn.map(function (v) { return voiceLinkHtml(v.name, v.staffId); }).join("、")
          : '<span style="color:var(--dim)">-</span>') +
        '</td><td style="white-space:nowrap">' +
        (jp ? voiceLinkHtml(jp.name, jp.staffId) : '<span style="color:var(--dim)">-</span>') + "</td></tr>";
    }).join("");
    return '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>キャラ名</th><th>中国</th><th>日本</th></tr></thead><tbody>' +
      bodyRows + "</tbody></table></div>";
  }
  // 劇場版1 の MTJJ「映画後」12投稿（本体の MovieMtjjTab 相当）。
  function eigagoShortTitle(title) {
    var t = cleanXTitle(title);
    var mm = /^映画後\d{2}[^\s（(：:]*/.exec(t);
    return mm ? mm[0] : t;
  }
  function mtjjItems() {
    return materials.filter(function (m) {
      return m.postedAt === "2019-11-06" && String(m.author || "").indexOf("MTJJ") >= 0 &&
        /^映画後\d{2}/.test(m.title) && m.title.indexOf(" Q&A") < 0;
    }).sort(function (a, b) { return String(a.title).localeCompare(String(b.title), "ja"); });
  }
  function mtjjPanelHtml(m) {
    if (!m) return "";
    var h = '<div style="min-width:0;flex:1"><h3 style="font-size:20px;font-weight:700;line-height:1.4;margin:0">' +
      esc(cleanXTitle(m.title)) + "</h3>" +
      '<p style="font-size:14px;color:var(--dim);margin:8px 0 0">' + esc(m.author || "") +
      (m.postedAt ? " ・ " + esc(fmtDate(m.postedAt)) : "") +
      (m.weiboUrl ? ' ・ <a href="' + esc(m.weiboUrl) + '" target="_blank" rel="noopener" style="color:var(--accent-ink)">元の投稿（Weibo）</a>' : "") + "</p>" +
      '<div class="mtjj-panes"><figure style="min-width:0;margin:0"><h4 class="sec-h3">元の画像</h4>';
    var imgs = (m.imageUrl ? [m.imageUrl] : []).concat(m.extraImages || []);
    if (imgs.length) {
      h += imgs.map(function (src) {
        return '<img class="mtjj-img" src="' + esc(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onload="if(this.naturalWidth)this.style.width=Math.max(1,Math.round(this.naturalWidth/2))+\'px\'" onerror="this.remove()">';
      }).join("");
    } else h += '<p style="font-size:14px;color:var(--dim);margin:8px 0 0">画像は登録されていません。</p>';
    h += '</figure><section style="min-width:0" aria-label="翻訳"><h4 class="sec-h3">' + esc(t("翻訳")) + '</h4>';
    if (m.translation) h += '<div class="mtjj-tr"><p>' + esc(m.translation) + "</p></div>";
    else h += '<p style="font-size:14px;color:var(--dim);margin:8px 0 0">翻訳は登録されていません。</p>';
    return h + "</section></div></div>";
  }
  function mtjjTabHtml(selId) {
    var items = mtjjItems();
    if (!items.length) return '<p class="empty-note">「映画後」の投稿はまだありません。</p>';
    var active = items.filter(function (m) { return m.id === selId; })[0] || items[0];
    var btn = function (m) {
      return '<button type="button" class="mtjj-btn' + (m.id === active.id ? " on" : "") +
        '" data-mtjj="' + esc(m.id) + '" aria-current="' + (m.id === active.id ? "true" : "false") +
        '" aria-label="「' + esc(cleanXTitle(m.title)) + '」を表示">' + esc(eigagoShortTitle(m.title)) + "</button>";
    };
    return '<div class="mtjj-wrap"><div class="mtjj-side"><div class="mtjj-grid">' + items.map(btn).join("") + "</div>" +
      '<div class="mtjj-table data-table-wrap"><table class="data-table"><thead><tr><th>タイトル</th></tr></thead><tbody>' +
      items.map(function (m) {
        return '<tr' + (m.id === active.id ? ' class="on"' : "") + "><td>" + btn(m) + "</td></tr>";
      }).join("") + "</tbody></table></div></div>" + mtjjPanelHtml(active) + "</div>";
  }
  function drawMovieTab(body, key, pool) {
    if (key === "movie3" || key === "movie4") {
      var label34 = key === "movie3" ? "劇場版3" : "劇場版4";
      var items34 = pool.slice().sort(byDateTitleAsc);
      body.innerHTML = sectionTitlePlain(label34, items34.length + "件") +
        (items34.length ? materialListTable(items34)
          : '<p class="empty-note">' + label34 + "について語られている資料はまだありません。</p>");
      fixImages(body);
      return;
    }
    var data = movieDataFor(key);
    var label2 = key === "movie1" ? "劇場版1" : "劇場版2";
    var tabs = [{ key: "gaiyo", label: "概要" }];
    tabs.push({ key: "screenings", label: "放映/上映" });
    if (data.design.length || data.storyboard.length) tabs.push({ key: "design", label: "設計" });
    if (data.art.some(function (g) { return g.items.length; })) tabs.push({ key: "art", label: "絵" });
    if (key === "movie1") tabs.push({ key: "mtjj", label: "MTJJ" });
    tabs.push({ key: "staff", label: "Staff" }, { key: "cast", label: "Cast" }, { key: "aterekko", label: "アテレコ風景" });
    if (data.promoGroups.length) tabs.push({ key: "promo", label: "宣伝" });
    if (data.qaItems.length || data.koneta.length) tabs.push({ key: "info", label: "情報" });
    if (data.fanart.length) tabs.push({ key: "fanart", label: "FanArt" });
    var cur = "gaiyo";
    var mtjjSel = null;
    var draw = function () {
      if (!tabs.some(function (t) { return t.key === cur; })) cur = "gaiyo";
      var html = sectionTitlePlain(label2) + subTabsHtml(tabs, cur) + '<div style="margin-top:14px">';
      if (cur === "gaiyo") html += movieOverviewHtml(data);
      else if (cur === "screenings") html += movieScreeningsHtml(data);
      else if (cur === "design") {
        html += '<div style="display:grid;gap:24px">' +
          (data.design.length ? '<section aria-label="' + (key === "movie1" ? "罗小黑战记设计手稿" : "罗小黑战记2设计稿") + '"><h3 class="sec-h3">' +
            (key === "movie1" ? "罗小黑战记设计手稿" : "罗小黑战记2设计稿") + '<span class="cnt">' + data.design.length +
            '件</span></h3><div style="margin-top:8px">' + tileGrid(data.design) + "</div></section>" : "") +
          (data.storyboard.length ? '<section aria-label="絵コンテ"><h3 class="sec-h3">絵コンテ<span class="cnt">' +
            data.storyboard.length + '件</span></h3><div style="margin-top:8px">' + officialSplitHtml(data.storyboard) + "</div></section>" : "") +
          "</div>";
      } else if (cur === "art") {
        html += '<div style="display:grid;gap:24px">' + data.art.filter(function (g) { return g.items.length; }).map(function (g) {
          return '<section aria-label="' + esc(g.label) + '"><h3 class="sec-h3">' + esc(g.label) +
            '<span class="cnt">' + g.items.length + '件</span></h3><div style="margin-top:8px">' + tileGrid(g.items) + "</div></section>";
        }).join("") + "</div>";
      } else if (cur === "mtjj") html += mtjjTabHtml(mtjjSel);
      else if (cur === "staff") {
        html += data.authors.length
          ? '<section aria-label="罗小黑战记的作者们"><h3 class="sec-h3">罗小黑战记的作者们<span class="cnt">' +
            data.authors.length + '件</span></h3><div style="margin-top:8px">' + authorsListHtml(data.authors) + "</div></section>"
          : '<p class="empty-note">スタッフ紹介はまだありません。</p>';
      } else if (cur === "cast") {
        html += '<section aria-label="Cast"><h3 class="sec-h3">Cast（声優）</h3>' + movieCastTableHtml(key, data.info) + "</section>";
      } else if (cur === "aterekko") html += aterekkoGalleryHtml(key);
      else if (cur === "promo") {
        html += '<div style="display:grid;gap:24px">' + data.promoGroups.map(function (g) {
          return g.country === "other"
            ? '<div><h3 class="sec-h3">そのほかの国<span class="cnt">' + g.items.length +
              '件</span></h3><div style="margin-top:8px">' + tileGrid(g.items) + "</div></div>"
            : "<div>" + countryHeading(g.country, g.items.length, true) + tileGrid(g.items) + "</div>";
        }).join("") + "</div>";
      } else if (cur === "info") {
        html += '<div style="display:grid;gap:20px">' +
          (data.qaItems.length ? qaInfoTableHtml(data.qaItems) : "") +
          (data.koneta.length ? materialListTable(data.koneta) : "") +
          (!data.qaItems.length && !data.koneta.length ? '<p class="empty-note">情報はまだありません。</p>' : "") + "</div>";
      } else if (cur === "fanart") html += tileGrid(data.fanart);
      html += "</div>";
      body.innerHTML = html;
      fixImages(body);
      bindSegBar(body, "data-sub", function (k) { cur = k; draw(); });
      var origBtn = body.querySelector("[data-orig]");
      if (origBtn) origBtn.addEventListener("click", function () {
        var panel = body.querySelector("[data-orig-body]");
        var open = panel.hasAttribute("hidden");
        if (open) panel.removeAttribute("hidden"); else panel.setAttribute("hidden", "");
        origBtn.setAttribute("aria-expanded", String(open));
      });
      body.querySelectorAll("[data-mtjj]").forEach(function (btn) {
        btn.addEventListener("click", function () { mtjjSel = btn.getAttribute("data-mtjj"); draw(); });
      });
    };
    draw();
  }

  /* -------- 番外編漫画（本体の BangaiCombinedList / BangaiSettingBook） -------- */
  function staffPersonKey(name) {
    var key = String(name || "").trim().replace(/^@+/, "").toLowerCase();
    if (key === "mtjj" || key === "木头" || key === "木頭" || key === "mtjj木头") return "mtjj";
    return key;
  }
  function bangaiDrawingStaff(members) {
    var names = [];
    var push = function (n) {
      var t = String(n || "").trim();
      if (!t) return;
      var key = staffPersonKey(t);
      if (!names.some(function (x) { return staffPersonKey(x) === key; })) names.push(t);
    };
    members.forEach(function (m) {
      (m.credits || []).forEach(function (cr) { if (cr.role === "绘" || cr.role === "绘制") push(cr.name); });
    });
    if (!names.length) members.forEach(function (m) { push(m.illustrator); });
    return names;
  }
  function staffIconByName(name) {
    var icons = D.staffIcons || {};
    var key = String(name || "").trim().replace(/^@+/, "").toLowerCase();
    return icons[key] || null;
  }
  function bangaiTableHtml(items) {
    var groups = episodeGroups(items, "bangai");
    if (!groups.length) return '<p class="empty-note">話はまだありません。</p>';
    return '<div class="data-table-wrap"><table class="data-table ep-table"><thead><tr><th>画像</th><th>投稿日</th><th>タイトル</th><th>あらすじ</th><th>キャラクター</th><th>絵担当者</th></tr></thead><tbody>' +
      groups.map(function (g) {
        var p = g.primary;
        var titleM = episodeGroupTitle(g);
        var title = cleanXTitle(titleM.title);
        var imageMember = g.items.filter(function (x) { return x.imageUrl; })[0] || p;
        var synopsis = (g.items.map(function (x) { return x.synopsis; }).filter(Boolean)[0]) || "";
        var names = [];
        g.items.forEach(function (m) { m.charaNames.forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); }); });
        var faces = names.map(function (n) { return charByName[n]; }).filter(Boolean);
        var drawNames = bangaiDrawingStaff(g.items);
        return '<tr><td>' + (imageMember.imageUrl ? '<img class="ep-img" src="' + esc(imageMember.imageUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + "</td>" +
          '<td class="ep-date">' + esc(fmtDate(p.postedAt)) + "</td>" +
          '<td class="ep-title"><a href="#/chapter/bangai/' + encodeURIComponent(titleM.id) + '">' + esc(title) + "</a></td>" +
          '<td class="ep-syn"' + (synopsis ? ' title="' + esc(synopsis) + '"' : "") + "><span>" + esc(synopsis) + "</span></td>" +
          '<td><span class="ep-faces">' + faces.map(function (c) {
            return '<span class="face-ic face-empty" role="img" aria-label="' + esc(charDisplayName(c)) + '">' +
              (c.imageUrl ? '<img src="' + esc(c.imageUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + "</span>";
          }).join("") + "</span></td>" +
          '<td style="white-space:nowrap;font-size:12px">' + (drawNames.length ? drawNames.map(function (n) {
            var icon = staffIconByName(n);
            return '<span style="display:inline-flex;align-items:center;white-space:nowrap;margin-right:8px">' +
              (icon ? '<img src="' + esc(icon) + '" alt="" style="width:20px;height:20px;border-radius:999px;object-fit:cover;margin-right:2px" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") +
              esc(n) + "</span>";
          }).join("") : "—") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  var BANGAI_SETTING_BOOK_TAOBAO_URL = "https://item.taobao.com/item.htm?abbucket=0&id=784737898490&mi_id=0000z5ITApmDKRyVeTr0OrD01BRm35xCDCmMfoEx7jrHoX0&ns=1&spm=a21xtw.29978516.product_shelf.2.33597fc7IRsvAi&xxc=taobaoSearch";
  function bangaiSettingBookHtml(items) {
    var book = items.filter(function (m) {
      return [m.url, m.url2, m.url3].some(function (u) { return u && u.indexOf("784737898490") >= 0; });
    })[0] || items.filter(function (m) { return hasType(m, "本"); })[0] || null;
    if (!book) return "";
    var priceLabel = [
      book.price != null && book.price > 0 ? book.price.toLocaleString() + " 元" : null,
      book.priceJp != null && book.priceJp > 0 ? book.priceJp.toLocaleString() + " 円" : null
    ].filter(Boolean).join("／");
    var rows = [{ label: "書名", value: cleanXTitle(book.title) }];
    if (book.releaseAt) rows.push({ label: "発売日", value: fmtDate(book.releaseAt) });
    if (priceLabel) rows.push({ label: "価格", value: priceLabel });
    if (book.isbn) rows.push({ label: "ISBN", value: book.isbn });
    if (book.saleMethod) rows.push({ label: "販売方法", value: book.saleMethod });
    return '<div style="margin-top:24px"><h3 class="sec-h3">設定資料集</h3>' +
      '<p style="font-size:14px;color:var(--dim);margin:0 0 8px">番外編漫画は設定資料集の副本です。</p>' +
      '<div class="book-panel"><div style="display:flex;gap:12px;align-items:flex-start">' +
      '<a href="#/material/' + encodeURIComponent(book.id) + '" aria-label="設定資料集「' + esc(cleanXTitle(book.title)) +
      '」の資料ページを開く" style="flex:0 0 auto">' +
      (book.imageUrl ? '<img src="' + esc(book.imageUrl) + '" alt="" style="width:72px;height:72px;border-radius:6px;border:1px solid var(--border);object-fit:cover" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + "</a>" +
      '<dl class="book-dl">' + rows.map(function (r) {
        return "<div><dt>" + esc(r.label) + "</dt><dd>" + esc(r.value) + "</dd></div>";
      }).join("") + "</dl></div>" +
      '<a class="taobao-btn" href="' + BANGAI_SETTING_BOOK_TAOBAO_URL + '" target="_blank" rel="noopener" aria-label="設定資料集のタオバオ商品ページを開く">タオバオで見る</a></div></div>';
  }
  function drawBangaiTab(body, pool) {
    var sorted = pool.slice().sort(function (a, b) {
      var ea = bangaiNumber(a.title), eb = bangaiNumber(b.title);
      if (ea != null && eb != null) return ea - eb;
      if (ea != null) return -1;
      if (eb != null) return 1;
      return (a.postedAt || "").localeCompare(b.postedAt || "");
    });
    var settingItems = bookPoolAll().filter(function (m) { return bookKindOf(m) === "setting"; });
    body.innerHTML =
      '<div class="sec-head-flex"><h2 class="section-title" style="margin-top:0">番外編漫画</h2>' +
      '<a href="#/list?type=' + encodeURIComponent("电影番外") + '" style="font-size:14px;color:var(--accent-ink);text-decoration:none">すべて見る →</a></div>' +
      '<div class="ink-rule"></div>' +
      bangaiTableHtml(sorted) + bangaiSettingBookHtml(settingItems);
    fixImages(body);
  }

  /* -------- 藍渓鎮（本体の LanxiOverviewBlock 等） -------- */
  var CREDIT_ROLE_JP = {
    "编": "編集", "绘": "作画", "助": "アシスタント", "背景": "背景", "底色": "下塗り",
    "上色": "着色", "线稿": "線画", "特别鸣谢": "特別感謝", "特别感谢": "特別感謝",
    "鸣谢": "感謝", "协助": "協力", "嵌字": "文字入れ",
    "分镜原案/角色设计": "絵コンテ原案・キャラクターデザイン", "动物指导": "動物指導",
    "妖怪设计": "妖怪デザイン", "人设": "キャラ設定", "导演": "監督", "编剧": "脚本",
    "监制": "監修", "分镜": "絵コンテ", "作画监督": "作画監督", "原画": "原画",
    "作画": "作画", "演出": "演出", "美术": "美術", "摄影": "撮影", "音响": "音響",
    "音乐": "音楽", "剪辑": "編集", "制片": "プロデューサー", "出品": "出品"
  };
  function lanxiOverviewData(pool) {
    var chapters = pool.filter(function (m) { return chapterNumber(m.title) != null; });
    var byNumber = {};
    chapters.forEach(function (m) {
      var n = chapterNumber(m.title);
      (byNumber[n] || (byNumber[n] = [])).push(m);
    });
    var numbers = Object.keys(byNumber).map(Number).sort(function (a, b) { return a - b; });
    var datesOf = function (n) {
      return (byNumber[n] || []).map(function (m) { return m.postedAt; }).filter(Boolean).sort();
    };
    var firstDates = numbers.length ? datesOf(numbers[0]) : [];
    var lastDates = numbers.length ? datesOf(numbers[numbers.length - 1]) : [];
    var isLead = function (name, staffId) {
      var key = String(name || "").trim().replace(/^@+/, "").toLowerCase();
      if (["木头", "mtjj", "mtjj木头", "孙呱"].indexOf(key) >= 0) return true;
      var row = staffId && staffById[staffId];
      if (row) {
        return [row.name].concat(String(row.alias || "").split(/[/、,，]/)).some(function (p) {
          return ["木头", "mtjj", "mtjj木头", "孙呱"].indexOf(String(p).trim().replace(/^@+/, "").toLowerCase()) >= 0;
        });
      }
      return false;
    };
    var agg = {}, order = [];
    chapters.forEach(function (m) {
      (m.credits || []).forEach(function (cr) {
        var staffId = cr.staffId || (staffRowByName(cr.name) || {}).id || null;
        if (isLead(cr.name, staffId)) return;
        var key = staffId || "name:" + String(cr.name).trim().replace(/^@+/, "").toLowerCase();
        if (!agg[key]) { agg[key] = { name: cr.name, staffId: staffId, roles: [], roleSeen: {}, chapters: {} }; order.push(key); }
        var a = agg[key];
        var roleJp = cr.roleJp || CREDIT_ROLE_JP[cr.role] || cr.role;
        if (!a.roleSeen[roleJp]) { a.roleSeen[roleJp] = 1; a.roles.push(roleJp); }
        a.chapters[m.id] = 1;
      });
    });
    var staffList = order.map(function (k) {
      var a = agg[k];
      return { name: a.name, staffId: a.staffId, roles: a.roles, chapters: Object.keys(a.chapters).length };
    }).sort(function (a, b) {
      return b.chapters - a.chapters || String(a.name).localeCompare(String(b.name), "zh");
    });
    var authors = [{ name: "木头（MTJJ）", role: "原作" }, { name: "孙呱", role: "主筆" }]
      .concat(staffList.map(function (s) { return { name: s.name, role: "スタッフ" }; }));
    return {
      firstChapterDate: firstDates[0] || null,
      lastChapterDate: lastDates[lastDates.length - 1] || null,
      chapterCount: numbers.length,
      staffList: staffList,
      authors: authors
    };
  }
  function lanxiBooksHtml2() {
    var books = D.lanxiBooks;
    if (!books) return "";
    var list = function (listItems, label, edition) {
      if (!listItems || !listItems.length) return "";
      return '<div><h4 style="font-size:14px;font-weight:600;margin:0 0 4px"><span aria-hidden="true">' +
        (edition === "jp" ? "🇯🇵" : "🇨🇳") + "</span> " + esc(label) + "</h4>" +
        '<ul class="lanxi-books">' + listItems.map(function (b) {
          var cover = "assets/lanxi-books/lanxi-" + edition + b.volume + ".jpg";
          var img = '<img class="lanxi-cover" src="' + cover + '" alt="『蓝溪镇』' + esc(label) + " 第" +
            b.volume + '巻 表紙" loading="lazy" onerror="this.remove()">';
          return "<li>" + (b.url
            ? '<a href="' + esc(b.url) + '" target="_blank" rel="noopener" aria-label="' + esc(label) + " " + b.volume + "巻" +
              (b.urlNote ? "（" + esc(b.urlNote) + "）" : "") + 'のページを開く" style="flex:0 0 auto">' + img + "</a>"
            : img) +
            '<div class="lanxi-book-meta"><span style="font-weight:600">' + b.volume + "巻</span><span>" +
            esc(b.release) + "</span><span>" + esc(b.publisher) + '</span><span style="color:var(--dim)">ISBN ' +
            esc(b.isbn) + "</span>" +
            (b.price ? "<span>" + esc(b.price) + "</span>" : "") +
            (b.note ? '<span class="note-chip">' + esc(b.note) + "</span>" : "") +
            (b.urlNote ? '<span class="note-chip">' + esc(b.urlNote) + "</span>" : "") + "</div></li>";
        }).join("") + "</ul></div>";
    };
    return '<div style="margin-top:16px;display:grid;gap:16px"><h4 style="font-size:14px;font-weight:600;margin:0">書誌情報</h4>' +
      list(books.cn, "中国版", "cn") + list(books.jp, "日本版", "jp") + "</div>";
  }
  function episodeNosOfText(m) {
    var nums = [], seen = {};
    var add = function (n) { if (n != null && !seen[n]) { seen[n] = 1; nums.push(n); } };
    var t = String(m.title || "");
    var mm;
    var re1 = /第\s*(\d+)\s*話/g;
    while ((mm = re1.exec(t))) add(parseInt(mm[1], 10));
    var re2 = /蓝溪镇\s*(\d+)/g;
    while ((mm = re2.exec(t))) add(parseInt(mm[1], 10));
    if (!nums.length) {
      var re3 = /(?:^|[\s【「（(])(\d+)\s*話/g;
      while ((mm = re3.exec(t))) add(parseInt(mm[1], 10));
    }
    return nums;
  }
  function lanxiOverviewHtml(pool) {
    var d = lanxiOverviewData(pool);
    var rows = [{ label: "名称", value: "蓝溪镇" }];
    if (d.firstChapterDate && d.lastChapterDate) {
      rows.push({ label: "公開", value: fmtDateJp(d.firstChapterDate) + "〜" + fmtDateJp(d.lastChapterDate) });
    }
    rows.push({ label: "話数", value: "全" + d.chapterCount + "話" });
    var detailByName = {};
    d.staffList.forEach(function (s) { detailByName[s.name] = s; });
    var authorId = function (name) {
      var bare = name.replace(/[（(].*?[）)]/g, "").trim();
      var s = staffRowByName(name) || staffRowByName(bare);
      return s ? s.id : null;
    };
    var h = '<section aria-label="蓝溪镇の概要" class="lanxi-panel"><h3 class="sec-h3">概要（蓝溪镇）</h3>' +
      '<dl class="lanxi-dl">' + rows.map(function (r) {
        return "<div><dt>" + esc(r.label) + "</dt><dd>" + esc(r.value) + "</dd></div>";
      }).join("") + "</dl>" +
      '<div style="margin-top:12px"><h4 style="font-size:14px;font-weight:600;margin:0">作者<span class="cnt">' +
      d.authors.length + "名（各話クレジットより）</span></h4>" +
      '<ul class="lanxi-authors">' + d.authors.map(function (a) {
        var sid = authorId(a.name);
        var detail = detailByName[a.name];
        return '<li><span class="role-chip">' + esc(a.role) + "</span>" +
          (sid
            ? '<a href="#/staff/' + encodeURIComponent(sid) + '" style="font-weight:500;color:var(--accent-ink);text-decoration:underline dotted;text-underline-offset:2px">' + esc(a.name) + "</a>"
            : '<span style="font-weight:500">' + esc(a.name) + "</span>") +
          (detail
            ? '<span style="color:var(--dim)">' + esc(detail.roles.join("・")) + '</span><span style="font-size:12px;color:var(--dim)">' + detail.chapters + "話</span>"
            : "") + "</li>";
      }).join("") + "</ul></div>" +
      lanxiBooksHtml2() + "</section>";
    var ate = shanxinVideosApprox().filter(function (m) { return shanxinWorksOf(m).indexOf("lanxi") >= 0; });
    if (ate.length) {
      h += '<section style="margin-top:24px" aria-label="山新アテレコ風景"><h2 class="sec-h3" style="font-size:16px">山新アテレコ風景<span class="cnt">' +
        ate.length + '件</span></h2><ul class="text-rows">' +
        ate.map(function (m) {
          var eps = episodeNosOfText(m);
          return '<li><a href="#/material/' + encodeURIComponent(m.id) + '" style="display:flex;align-items:center;gap:12px">' +
            (m.imageUrl ? '<img src="' + esc(m.imageUrl) + '" alt="" style="width:57px;height:57px;border-radius:6px;border:1px solid var(--border);object-fit:cover;flex:0 0 auto" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") +
            '<span style="min-width:0;flex:1"><span style="display:block;font-size:14px;font-weight:500;color:var(--accent-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' +
            esc(cleanXTitle(m.title)) + '</span>' +
            '<span style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12px;color:var(--dim);margin-top:2px">' +
            esc(fmtDate(m.postedAt)) +
            eps.map(function (n) { return '<span class="note-chip">第' + n + "話</span>"; }).join("") +
            (m.charaNames && m.charaNames.length ? "<span>" + esc(m.charaNames.join("、")) + "</span>" : "") +
            "</span></span></a></li>";
        }).join("") + "</ul></section>";
    }
    return h;
  }
  function lanxiEpisodeListHtml(pool) {
    var eps = pool.filter(function (m) { return isEpisodeMaterial(m, "lanxi"); });
    var groups = episodeGroups(eps, "lanxi");
    if (!groups.length) return '<p class="empty-note">話はまだありません。</p>';
    var ranges = [[1, "1-20"], [21, "21-40"], [41, "41-60"], [61, "61-80"], [81, "81-100"], [101, "101-120"], [121, "121-"]];
    var btns = ranges.filter(function (r) {
      return groups.some(function (g) { return g.num != null && g.num >= r[0] && (r[0] === 121 || g.num < r[0] + 20); });
    });
    var h = "";
    if (btns.length > 1) {
      h += '<nav style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px" aria-label="藍渓鎮の話数ジャンプ">' + btns.map(function (r) {
        return '<button type="button" class="jump-btn" data-jump="lanxi-ep-' + r[0] + '">' + r[1] + "</button>";
      }).join("") + "</nav>";
    }
    h += '<ul class="ep-list">' + groups.map(function (g) {
      var p = g.primary;
      var titleM = episodeGroupTitle(g);
      var imageMember = g.items.filter(function (x) { return x.imageUrl; })[0] || p;
      var synopsis = (g.items.map(function (x) { return x.synopsis; }).filter(Boolean)[0]) || "";
      var names = [];
      g.items.forEach(function (m) { m.charaNames.forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); }); });
      return "<li" + (g.num != null ? ' id="lanxi-ep-' + g.num + '"' : "") +
        '><a class="ep1-row" href="#/chapter/lanxi/' + encodeURIComponent(titleM.id) +
        '" aria-label="第' + (g.num != null ? g.num : "") + '話「' + esc(cleanXTitle(titleM.title)) + '」を開く">' +
        (imageMember.imageUrl ? '<img class="ep1-img" src="' + esc(imageMember.imageUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") +
        (g.num != null ? '<span class="ep1-num">第' + g.num + "話</span>" : "") +
        '<span class="ep1-title">' + esc(cleanXTitle(titleM.title)) + "</span>" +
        (synopsis ? '<span class="ep1-syn">' + esc(synopsis.length > 20 ? synopsis.slice(0, 20) + "…" : synopsis) + "</span>" : "") +
        '<span class="ep1-faces">' + epFacesHtml(names, 5) + "</span>" +
        '<span class="ep-chev" aria-hidden="true">›</span></a></li>';
    }).join("") + "</ul>";
    return h;
  }
  var LANXI_ANIME_RE = /蓝溪镇动画|蓝溪镇的动画|动画蓝溪镇|蓝溪镇[\s\S]{0,12}动画化|蓝溪镇会出动画|藍渓鎮』?アニメ|蓝溪镇アニメ|藍渓鎮のアニメ/;
  function isLanxiAnimeMaterial(m) {
    return LANXI_ANIME_RE.test(m.title + "\n" + (m.synopsis || "") + "\n" + (m.textNote || ""));
  }
  function drawLanxiTab(body, pool) {
    var mangaAll = pool;
    var lanxiOthers = mangaAll.filter(function (m) {
      return chapterNumber(m.title) == null && !hasType(m, "グッズ") && !hasType(m, "FanArt");
    });
    var qaItems = lanxiOthers.filter(isQaOrInterview);
    var otherRest = lanxiOthers.filter(function (m) { return !isQaOrInterview(m); });
    var mangaShownIds = {};
    mangaAll.forEach(function (m) { mangaShownIds[m.id] = 1; });
    var booksManga = booksForWork("manga").filter(function (m) { return !mangaShownIds[m.id]; });
    var animeItems = mangaAll.filter(function (m) {
      return isLanxiAnimeMaterial(m) && !hasType(m, "グッズ") && !hasType(m, "FanArt");
    });
    var animeQa = animeItems.filter(isQaOrInterview);
    var animeKv = animeItems.filter(function (m) { return m.categories.indexOf("キーヴィジュアル") >= 0; });
    var animeRest = animeItems.filter(function (m) {
      return !isQaOrInterview(m) && m.categories.indexOf("キーヴィジュアル") < 0;
    });
    var fanart = materials.filter(function (m) {
      return hasType(m, "FanArt") && (hasType(m, "蓝溪镇") || hasType(m, "藍渓鎮"));
    });
    var tabs = [{ key: "gaiyo", label: "概要" }];
    if (mangaAll.some(function (m) { return chapterNumber(m.title) != null; })) tabs.push({ key: "episodes", label: "話一覧" });
    if (lanxiOthers.length || booksManga.length) tabs.push({ key: "official", label: "公式資料" });
    if (animeItems.length) tabs.push({ key: "anime", label: "Anime" });
    if (fanart.length) tabs.push({ key: "fanart", label: "FanArt" });
    var cur = "gaiyo";
    var draw = function () {
      if (!tabs.some(function (t) { return t.key === cur; })) cur = "gaiyo";
      var html = '<div class="sec-head-flex"><h2 class="section-title" style="margin-top:0">藍渓鎮</h2>' +
        '<a href="#/list?type=' + encodeURIComponent("蓝溪镇") + '" style="font-size:14px;color:var(--accent-ink);text-decoration:none">すべて見る →</a></div>' +
        '<div class="ink-rule"></div>' + subTabsHtml(tabs, cur) + '<div style="margin-top:14px">';
      if (cur === "gaiyo") {
        html += lanxiOverviewHtml(mangaAll);
        if (!mangaAll.length) html += '<p class="empty-note">藍渓鎮の資料はまだありません。</p>';
      } else if (cur === "episodes") html += lanxiEpisodeListHtml(mangaAll);
      else if (cur === "official") {
        html += '<div style="display:grid;gap:20px">' +
          (otherRest.length ? '<div><h3 class="sec-h3">関連・単行本など<span class="cnt">' + otherRest.length + "件</span></h3>" + materialListTable(otherRest) + "</div>" : "") +
          (qaItems.length ? '<div><h3 class="sec-h3">Q&A・インタビュー<span class="cnt">' + qaItems.length + "件</span></h3>" + qaInfoTableHtml(qaItems) + "</div>" : "") +
          "</div>" + bookInfoBlockHtml("本情報", booksManga);
      } else if (cur === "anime") {
        html += '<div style="display:grid;gap:20px">' +
          (animeKv.length ? '<div><h3 class="sec-h3">キーヴィジュアル<span class="cnt">' + animeKv.length +
            '件</span></h3><div style="display:grid;gap:12px;margin-top:8px">' + animeKv.map(function (m) {
              return '<a class="kv-link" href="#/material/' + encodeURIComponent(m.id) +
                '" aria-label="資料「' + esc(cleanXTitle(m.title)) + '」を開く">' +
                (m.imageUrl ? '<img src="' + esc(m.imageUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + "</a>";
            }).join("") + "</div></div>" : "") +
          (animeQa.length ? '<div><h3 class="sec-h3">Q&A・インタビュー<span class="cnt">' + animeQa.length + "件</span></h3>" + qaInfoTableHtml(animeQa) + "</div>" : "") +
          (animeRest.length ? '<div><h3 class="sec-h3">情報<span class="cnt">' + animeRest.length + "件</span></h3>" + materialListTable(animeRest) + "</div>" : "") +
          (animeItems.length ? "" : '<p class="empty-note">藍渓鎮のアニメに関する資料はまだありません。</p>') + "</div>";
      } else if (cur === "fanart") html += tileGrid(fanart);
      html += "</div>";
      body.innerHTML = html;
      fixImages(body);
      bindJumpButtons(body);
      bindSegBar(body, "data-sub", function (k) { cur = k; draw(); });
    };
    draw();
  }

  /* 剣聖无限タブ（本体と同じ 資料／黒歴史／神圣传说 の3サブタブ） */
  function drawJianshengTab(body, pool) {
    var sorted = pool.slice().sort(byDateTitle);
    var manga = sorted.filter(function (m) { return m.id.indexOf("local-jiansheng-past-") === 0; });
    var docs = sorted.filter(function (m) { return m.id.indexOf("local-jiansheng-past-") !== 0; });
    var tabs = [
      { key: "docs", label: "資料" },
      { key: "manga", label: "黒歴史" },
      { key: "shensheng", label: "神圣传说" }
    ];
    var cur = "docs";
    /* 神圣传说は AType 表示（本体と同じ、オーナー指示
       2026-12-27）: 投稿の17画像を AType タイル（57px 正方形・
       下端ラベル帯）で並べ、タップしたタイルの画像を下に
       フルサイズで表示する。初期選択は先頭の投稿スクショ。 */
    var SHENSHENG_ITEMS = [{ src: "shensheng-head.jpg", label: "MTJJ木头の投稿", caption: "MTJJ木头の投稿（剣聖無限と神聖伝説について）" },
      { src: "shensheng-notice.jpg", label: "閱讀須知", caption: "閱讀須知" }];
    for (var si = 1; si <= 12; si++) SHENSHENG_ITEMS.push({ src: "shensheng-p" + pad2(si) + ".jpg", label: "神圣传说 " + si, caption: "神圣传说 " + si });
    SHENSHENG_ITEMS.push({ src: "shensheng-strip10.jpg", label: "神圣传说 漫画 10", caption: "神圣传说 漫画 10" });
    SHENSHENG_ITEMS.push({ src: "shensheng-strip11.jpg", label: "神圣传说 漫画 11", caption: "神圣传说 漫画 11" });
    SHENSHENG_ITEMS.push({ src: "shensheng-task.jpg", label: "神圣传说 附图", caption: "神圣传说 附图" });
    var shenshengSel = 0;
    var shenshengHtml = function () {
      var tiles = SHENSHENG_ITEMS.map(function (it, i) {
        return '<a class="mat-tile shensheng-tile" href="#" data-shensheng="' + i + '"' + (i === shenshengSel ? ' style="outline:2px solid var(--accent);outline-offset:-2px"' : "") + ' aria-label="神圣传说の画像「' + esc(it.label) + '」を表示">' +
          '<img src="assets/' + it.src + '" alt="' + esc(it.label) + '" loading="lazy" onerror="this.remove()">' +
          '<span class="band">' + esc(it.label) + "</span></a>";
      }).join("");
      var cur2 = SHENSHENG_ITEMS[shenshengSel] || SHENSHENG_ITEMS[0];
      return '<div class="tile-grid">' + tiles + "</div>" +
        '<figure class="map-fig" style="margin-top:16px"><img src="assets/' + cur2.src + '" alt="' + esc(cur2.label) + '" loading="lazy">' +
        "<figcaption>" + esc(cur2.caption) + "</figcaption></figure>";
    };
    var draw = function () {
      var html = sectionTitlePlain("剣聖无限", pool.length + "件") + subTabsHtml(tabs, cur) + '<div style="margin-top:14px">';
      if (cur === "docs") html += docs.length ? materialListTable(docs) : '<p class="empty-note">剣聖无限の資料はまだありません。</p>';
      else if (cur === "manga") html += manga.length ? tileGrid(manga) : '<p class="empty-note">黒歴史の資料はまだありません。</p>';
      else html += shenshengHtml();
      html += "</div>";
      body.innerHTML = html;
      fixImages(body);
      bindSegBar(body, "data-sub", function (k) { cur = k; draw(); });
      body.querySelectorAll("[data-shensheng]").forEach(function (a) {
        a.addEventListener("click", function (ev) {
          ev.preventDefault();
          shenshengSel = Number(a.getAttribute("data-shensheng")) || 0;
          draw();
        });
      });
    };
    draw();
  }
  /* 本体の BiuCellThumb: BIU ページの画像はすべて CType
     （57px 正方形・テキストなし）。複数画像の投稿も1枚目だけ。 */
  function biuThumb(m) {
    var title = cleanXTitle(m.title);
    return '<a class="biu-thumb" href="#/material/' + encodeURIComponent(m.id) + '" aria-label="資料「' + esc(title) + '」を開く" title="' + esc(title) + '">' +
      (m.imageUrl ? imgTag(m.imageUrl, title, "", "glyph") : '<span class="glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>") + "</a>";
  }
  function biuCellStack(list) {
    if (!list.length) return '<span class="biu-empty" aria-hidden="true"></span>';
    return '<div class="biu-cell-stack">' + list.map(biuThumb).join("") + "</div>";
  }
  /* 本体の biuYearList: 年見出し＋CType の年別グリッド（新しい年
     順、年不明は最後）。 */
  function biuYearListHtml(list) {
    var groups = [], byYear = {};
    list.slice().sort(byDateTitle).forEach(function (m) {
      var y = m.postedAt ? Number(String(m.postedAt).slice(0, 4)) : NaN;
      var key = Number.isFinite(y) && y > 0 ? String(y) : "unknown";
      if (!byYear[key]) { byYear[key] = { year: key === "unknown" ? null : y, items: [] }; groups.push(byYear[key]); }
      byYear[key].items.push(m);
    });
    groups.sort(function (a, b) {
      if (a.year == null) return 1;
      if (b.year == null) return -1;
      return b.year - a.year;
    });
    return groups.map(function (g) {
      return '<div style="margin-bottom:10px"><h5 class="biu-year-head">' + (g.year != null ? g.year + "年" : "年不明") + '</h5>' +
        '<div class="biu-grid">' + g.items.map(biuThumb).join("") + "</div></div>";
    }).join("");
  }

  /* 本体の BiuBlocks の移植（2026-12-27）: 振り分け規則は本体と
     同一 — グッズ / FanArt を先に分け、2021年以降の誕生日は
     誕生日表へ、カレンダーは月末の1枚＋オーナー指定の帰属月
     （data.js の biuCalendar 定数: 上書き・追加・2021年の指定日・
     TVポスター除外）に従い、行事（元旦・春節・クリスマス）は
     月表の列に入る。カレンダーに載った画像はそのほかに出ない。
     定数が読めない場合は単純なブロック表示に落とす。 */
  function biuBlocksHtml(pool) {
    var BC = D.biuCalendar || null;
    if (!BC || !BC.columns || !BC.columns.length) {
      var goods0 = pool.filter(function (m) { return hasType(m, "グッズ"); });
      var fanart0 = pool.filter(function (m) { return hasType(m, "FanArt"); });
      var rest0 = pool.filter(function (m) { return !hasType(m, "グッズ") && !hasType(m, "FanArt"); });
      var h0 = "";
      if (rest0.length) h0 += '<h3 class="group-title">●そのほか（グッズ除く）</h3>' + biuYearListHtml(rest0);
      if (fanart0.length) h0 += '<h3 class="group-title">●FanArt</h3>' + crowGrid(fanart0.slice().sort(byDateTitle));
      if (goods0.length) h0 += '<h3 class="group-title">●グッズ</h3>' + biuYearListHtml(goods0);
      return h0;
    }
    var overrides = BC.overrides || {};
    var extras = BC.extras || {};
    var tvPosterIds = {};
    (BC.tvPosterIds || []).forEach(function (id) { tvPosterIds[id] = true; });
    var dates2021 = {};
    (BC.dates2021 || []).forEach(function (d) { dates2021[d] = true; });
    var festivals = (BC.festivals || []).map(function (f) {
      var re = null;
      try { re = new RegExp(f.source, f.flags || ""); } catch (e) { re = null; }
      return { label: f.label, test: re, monthDay: f.monthDay || null };
    });
    var festivalOf = function (m) {
      var hay = m.title + "\n" + (m.categories || []).join("\n") + "\n" + (m.textNote || "");
      for (var i = 0; i < festivals.length; i++) {
        if (festivals[i].test && festivals[i].test.test(hay)) return festivals[i].label;
      }
      if (m.types.indexOf("季節絵") >= 0 && m.postedAt) {
        var md = String(m.postedAt).slice(5, 10);
        for (var j = 0; j < festivals.length; j++) {
          if (festivals[j].monthDay && festivals[j].monthDay === md) return festivals[j].label;
        }
      }
      return null;
    };
    var items = pool.slice().sort(byDateTitle);
    var goods = [], fanart = [], birthdays = [], others = [];
    var monthCandidates = {}, monthYearsSet = {}, overrideCellOf = {};
    var postBid = function (m) {
      var mm = /weibo\.com\/\d+\/([A-Za-z0-9]+)/.exec(m.weiboUrl || "");
      return mm ? mm[1] : null;
    };
    var placeInMonth = function (m, y, mo) {
      monthYearsSet[y] = true;
      var key = y + "|" + mo;
      (monthCandidates[key] || (monthCandidates[key] = [])).push(m);
    };
    items.forEach(function (m) {
      if (tvPosterIds[m.id]) return;
      var year = m.postedAt ? Number(String(m.postedAt).slice(0, 4)) : NaN;
      var hasYear = Number.isFinite(year) && year > 0;
      if (m.types.indexOf("グッズ") >= 0) { goods.push(m); return; }
      if (m.types.indexOf("FanArt") >= 0) { fanart.push(m); return; }
      var override = overrides[postBid(m) || ""];
      if (m.types.indexOf("誕生日") >= 0 && hasYear && year >= 2021) {
        birthdays.push(m);
        if (override) {
          placeInMonth(m, override[0], override[1]);
          overrideCellOf[override[0] + "|" + override[1]] = m;
        }
        return;
      }
      if (override) {
        placeInMonth(m, override[0], override[1]);
        overrideCellOf[override[0] + "|" + override[1]] = m;
        return;
      }
      if (hasYear && year === 2021 && !(m.postedAt && dates2021[m.postedAt])) {
        others.push(m);
        return;
      }
      var month = m.postedAt ? Number(String(m.postedAt).slice(5, 7)) : NaN;
      if (hasYear && year >= 2021 && month >= 1 && month <= 12) {
        placeInMonth(m, year, month);
        return;
      }
      others.push(m);
    });
    var picFileOf = function (m) {
      var src = m.remoteImageUrl || m.imageUrl || "";
      var hits = String(src).match(/([A-Za-z0-9]{16,})\.(?:jpe?g|png|gif)/gi);
      return hits && hits.length ? hits[hits.length - 1].split(".")[0] : null;
    };
    var bidOf = postBid;
    var repostOriginalBid = function (m) {
      var mm = /m\.weibo\.cn\/status\/([A-Za-z0-9]+)/.exec(m.quoteUrl || "") ||
        /m\.weibo\.cn\/status\/([A-Za-z0-9]+)/.exec(m.textNote || "");
      return mm ? mm[1] : null;
    };
    var monthCells = {}, monthLeftovers = {};
    Object.keys(monthCandidates).forEach(function (key) {
      var cell = monthCandidates[key];
      var end = overrideCellOf[key] || cell[0];
      if (!overrideCellOf[key]) {
        cell.forEach(function (m) {
          if (end && (m.postedAt || "") > (end.postedAt || "")) end = m;
        });
      }
      if (!end) return;
      monthCells[key] = [end];
      var year = Number(key.split("|")[0]);
      cell.forEach(function (m) {
        if (m === end) return;
        (monthLeftovers[year] || (monthLeftovers[year] = [])).push(m);
      });
    });
    Object.keys(extras).forEach(function (bid) {
      var ym = extras[bid];
      var leftovers = monthLeftovers[ym[0]];
      if (!leftovers) return;
      var at = -1;
      for (var i = 0; i < leftovers.length; i++) {
        if (postBid(leftovers[i]) === bid) { at = i; break; }
      }
      if (at < 0) return;
      var extra = leftovers.splice(at, 1)[0];
      var key = ym[0] + "|" + ym[1];
      (monthCells[key] || (monthCells[key] = [])).push(extra);
    });
    var repostCells = {};
    Object.keys(monthLeftovers).forEach(function (yearKey) {
      var year = Number(yearKey);
      var leftovers = monthLeftovers[yearKey];
      var shownPics = {}, yearBids = {};
      for (var mo = 1; mo <= 12; mo++) {
        (monthCells[year + "|" + mo] || []).forEach(function (s) {
          var p = picFileOf(s);
          if (p) shownPics[p] = true;
        });
        (monthCandidates[year + "|" + mo] || []).forEach(function (cd) {
          var b = bidOf(cd);
          if (b) yearBids[b] = true;
        });
      }
      leftovers.forEach(function (m) {
        var p = picFileOf(m);
        var orig = repostOriginalBid(m);
        if ((p && shownPics[p]) || (orig && yearBids[orig])) {
          (repostCells[year] || (repostCells[year] = [])).push(m);
        } else {
          others.push(m);
        }
      });
    });
    var monthYearList = Object.keys(monthYearsSet).map(Number).sort(function (a, b) { return b - a; });
    var festivalCells = {}, festivalYearSet = {};
    items.forEach(function (m) {
      if (tvPosterIds[m.id]) return;
      if (!m.postedAt) return;
      var fest = festivalOf(m);
      if (!fest) return;
      var y = Number(String(m.postedAt).slice(0, 4));
      if (!Number.isFinite(y) || y <= 0) return;
      festivalYearSet[y] = true;
      (festivalCells[y + "|" + fest] || (festivalCells[y + "|" + fest] = [])).push(m);
    });
    var calendarYears = monthYearList.slice();
    Object.keys(festivalYearSet).map(Number).forEach(function (y) {
      if (calendarYears.indexOf(y) < 0) calendarYears.push(y);
    });
    calendarYears.sort(function (a, b) { return b - a; });
    var calendarShownIds = {};
    [monthCells, repostCells, festivalCells].forEach(function (map) {
      Object.keys(map).forEach(function (k) {
        map[k].forEach(function (m) { calendarShownIds[m.id] = true; });
      });
    });
    var othersList = others.filter(function (m) { return !calendarShownIds[m.id]; });
    var birthdayByYear = {}, birthdayYears = [];
    birthdays.forEach(function (m) {
      var y = Number(String(m.postedAt || "").slice(0, 4));
      if (!Number.isFinite(y) || y <= 0) return;
      (birthdayByYear[y] || (birthdayByYear[y] = [])).push(m);
    });
    if (birthdays.length) {
      var maxY = Math.max.apply(null, Object.keys(birthdayByYear).map(Number));
      for (var by = 2021; by <= maxY; by++) birthdayYears.push(by);
    }
    var html = "";
    if (calendarYears.length) {
      html += '<h3 class="group-title">●カレンダー</h3><div class="biu-cal-wrap"><table class="biu-cal"><thead><tr>' +
        '<th scope="col" class="biu-year biu-year-head">年</th>' +
        BC.columns.map(function (col) {
          return '<th scope="col">' + (col.kind === "month" ? col.month + "月" : esc(col.label)) + "</th>";
        }).join("") +
        '<th scope="col" style="text-align:left">同じ絵の再投稿</th></tr></thead><tbody>';
      calendarYears.forEach(function (y) {
        html += '<tr><th scope="row" class="biu-year">' + y + "年</th>" +
          BC.columns.map(function (col) {
            var cell = col.kind === "month"
              ? (monthCells[y + "|" + col.month] || [])
              : (festivalCells[y + "|" + col.label] || []);
            return "<td>" + biuCellStack(cell) + "</td>";
          }).join("") +
          "<td>" + ((repostCells[y] || []).length ? biuCellStack(repostCells[y]) : "") + "</td></tr>";
      });
      html += "</tbody></table></div>";
    }
    if (birthdayYears.length) {
      html += '<h3 class="group-title">●誕生日</h3><div class="biu-cal-wrap"><table class="biu-bday"><thead><tr>' +
        '<th scope="col" class="biu-bday-label">誕生日</th>' +
        birthdayYears.map(function (y) { return '<th scope="col">' + y + "年</th>"; }).join("") +
        "</tr></thead><tbody><tr>" +
        '<th scope="row" class="biu-bday-label">6月1日</th>' +
        birthdayYears.map(function (y) {
          return "<td>" + biuCellStack(birthdayByYear[y] || []) + "</td>";
        }).join("") +
        "</tr></tbody></table></div>";
    }
    if (othersList.length) html += '<h3 class="group-title">●そのほか（グッズ除く）</h3>' + biuYearListHtml(othersList);
    if (fanart.length) html += '<h3 class="group-title">●FanArt</h3>' + crowGrid(fanart.slice().sort(byDateTitle));
    if (goods.length) html += '<h3 class="group-title">●グッズ</h3>' + biuYearListHtml(goods);
    return html;
  }

  /* -------- 音楽（本体の Music セクション） -------- */
  function drawMusicTab(body, pool) {
    var h = sectionTitlePlain("音楽", pool.length + "件");
    if (!pool.length) {
      h += '<p class="empty-note">音楽の資料はまだありません。</p>';
    } else {
      h += '<div style="display:grid;gap:24px">' + splitByCountry(pool).map(function (cg) {
        return "<div>" + countryHeading(cg.country, null, false) + '<div style="display:grid;gap:16px">' +
          groupMaterialsByYear(cg.items).map(function (g) {
            return '<div><h4 style="font-size:14px;font-weight:600;margin:0 0 8px">' +
              (g.year != null ? g.year + "年" : "年不明") + '<span class="cnt">' + g.items.length + "件</span></h4>" +
              crowGrid(g.items) + "</div>";
          }).join("") + "</div></div>";
      }).join("") + "</div>";
      var seen = {}, songs = [];
      pool.forEach(function (m) {
        var bvid = null;
        [m.url, m.url2, m.url3].forEach(function (u) {
          if (bvid || !u) return;
          var mm = /bilibili\.com\/video\/(BV[0-9A-Za-z]+)/.exec(u);
          if (mm) bvid = mm[1];
        });
        if (bvid && !seen[bvid]) { seen[bvid] = 1; songs.push({ m: m, bvid: bvid }); }
      });
      if (songs.length) {
        h += '<div style="margin-top:32px"><h3 class="sec-h3">bilibili動画<span class="cnt">' + songs.length +
          '件</span></h3><div class="bili-grid">' + songs.map(function (s) {
            return '<div class="bili-card"><div class="bili-frame"><iframe src="https://player.bilibili.com/player.html?bvid=' +
              s.bvid + '&page=1" title="bilibili動画「' + esc(cleanXTitle(s.m.title)) +
              '」" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" loading="lazy" allowfullscreen></iframe></div>' +
              '<p class="bili-meta"><a href="#/material/' + encodeURIComponent(s.m.id) + '" aria-label="「' +
              esc(cleanXTitle(s.m.title)) + '」の詳細を開く">' + esc(cleanXTitle(s.m.title)) + "</a>" +
              '<a class="bili-open" href="https://www.bilibili.com/video/' + s.bvid +
              '/" target="_blank" rel="noopener">bilibiliで開く</a></p></div>';
          }).join("") + "</div></div>";
      }
    }
    body.innerHTML = h;
    fixImages(body);
  }

  /* -------- 比丢BIU（本体の概要＋公式アカウント＋登場回＋BiuBlocks） -------- */
  var WORK_CONTENT_LINKS = {
    "劇場版": { tab: "movie1", label: "劇場版1" },
    "劇場版2": { tab: "movie2", label: "劇場版2" },
    "アニメ": { tab: "tv", label: "TVアニメ版" },
    "藍渓鎮": { tab: "lanxi", label: "藍渓鎮" },
    "番外編漫画": { tab: "bangai", label: "番外編漫画" }
  };
  function biuAppearancesHtml(c) {
    if (!c) return "";
    var names = {};
    charNameParts(c).concat(c.nameJp ? [c.nameJp] : []).forEach(function (n) {
      var t = String(n || "").trim();
      if (t) names[t] = 1;
    });
    var appears = function (m) {
      return m.charaNames.concat(voiceCharaByMaterial[m.id] || []).some(function (n) {
        return names[String(n).trim().replace(/\[[^\]]*\]$/, "")];
      });
    };
    var rowItems = [];
    [["tv", contentPool("tv")], ["lanxi", contentPool("lanxi")], ["bangai", contentPool("bangai")]].forEach(function (pair) {
      var work = pair[0];
      var items = pair[1].filter(appears);
      var groups = episodeGroups(items, work).filter(function (g) { return work === "bangai" || g.num != null; });
      groups.forEach(function (g) { rowItems.push({ work: work, m: g.primary }); });
    });
    var movieLinks = [];
    (c.appearances || []).forEach(function (a) {
      String(a).split(/[\n、,，]/).forEach(function (part) {
        var link = WORK_CONTENT_LINKS[part.trim()];
        if (link && link.tab.indexOf("movie") === 0 && !movieLinks.some(function (l) { return l.tab === link.tab; })) {
          movieLinks.push(link);
        }
      });
    });
    if (!rowItems.length && !movieLinks.length) return "";
    var h = '<div style="margin-bottom:32px"><h3 class="group-title" style="margin-top:0">●公式コンテンツ（TVアニメ版）登場回</h3>';
    if (rowItems.length) {
      h += '<div class="biu-app-row">' + rowItems.map(function (it) {
        var m = it.m;
        /* 登場回は本体と同じく各話ページへ（TV は
           #/episode/、藍渓鎮・番外編漫画は #/chapter/。
           2027-01-01 に藍渓鎮・番外編漫画も専用ページ化） */
        var href = it.work === "tv"
          ? "#/episode/" + encodeURIComponent(m.id)
          : (it.work === "lanxi" || it.work === "bangai")
            ? "#/chapter/" + it.work + "/" + encodeURIComponent(m.id)
            : "#/material/" + encodeURIComponent(m.id);
        return '<a class="biu-app" href="' + href +
          '" aria-label="資料「' + esc(cleanXTitle(m.title)) + '」を開く" title="' + esc(cleanXTitle(m.title)) + '">' +
          (m.imageUrl ? '<img src="' + esc(m.imageUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + "</a>";
      }).join("") + "</div>";
    } else {
      h += '<div style="display:flex;flex-wrap:wrap;gap:8px">' + movieLinks.map(function (l) {
        return '<a class="work-chip" href="#/materials?tab=' + l.tab + '">' + esc(l.label) + "</a>";
      }).join("") + "</div>";
    }
    return h + "</div>";
  }
  function drawBiuTab(body, poolAll) {
    var pool = poolAll.filter(function (m) { return m.imageUrl; });
    var c = characters.filter(function (x) { return x.name === "比丢" || x.name === "比丟"; })[0] ||
      characters.filter(function (x) { return (x.nameJp || "") === "ビィウ" || x.name.indexOf("比丢") === 0; })[0];
    var html = sectionTitlePlain("比丢BIU", pool.length + "件");
    if (c) {
      html += '<div style="margin-bottom:24px"><h3 class="group-title" style="margin-top:0">●概要</h3>' +
        '<div class="work-frame" style="margin-top:0;display:flex;gap:14px;align-items:flex-start">' +
        '<a href="#/character/' + encodeURIComponent(c.id) + '" aria-label="比丢のキャラクターページを開く">' +
        (c.imageUrl ? '<img src="' + esc(c.imageUrl) + '" alt="" style="width:57px;height:57px;object-fit:cover;object-position:top;border-radius:10px;border:1px solid var(--border)" referrerpolicy="no-referrer" onerror="this.remove()">' : "") + "</a>" +
        '<div style="min-width:0">' +
        (c.species && c.species.length ? '<p style="margin:0;font-size:14px"><span style="font-weight:600">種族：</span>' + esc(c.species.join("・")) + "</p>" : "") +
        "</div></div></div>";
    }
    var acct = accounts.filter(function (a) { return a.name === "比丢BIU"; })[0];
    if (acct) {
      var icon = accountIcon(acct);
      var rel = (acct.related || []).map(function (r) {
        return r.url
          ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.service) + (r.handle ? " " + esc(r.handle) : "") + "</a>"
          : "<span>" + esc(r.service) + (r.handle ? " " + esc(r.handle) : "") + "</span>";
      }).join(" ");
      html += '<div style="margin-bottom:24px"><h3 class="group-title" style="margin-top:0">●公式アカウント</h3>' +
        '<div class="acct-list"><div class="acct-row">' +
        (icon ? imgTag(icon, acct.name, "avatar", "avatar-glyph")
          : '<span class="avatar-glyph" aria-hidden="true">' + esc(glyphChar(acct.name)) + "</span>") +
        '<div style="min-width:0;flex:1"><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center"><strong>' +
        esc(accountDisplayName(acct)) + "</strong>" +
        (acct.role ? chip(acct.role) : "") + (acct.type ? chip(acct.type) : "") + "</div>" +
        (acct.note ? '<div style="font-size:12px;color:var(--dim);margin-top:2px">' + esc(acct.note) + "</div>" : "") +
        /* アカウントのリンクもアイコンのみ（本体の SocialIconLinks
           と同じ）: 文字ピルにしないこと。関連アカウント（rel）は
           本体と同じくサービス名のテキストリンクのまま添える。 */
        '<div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
        snsLinksHtml([
          { label: "リンク", url: acct.url },
          { label: "X (Twitter)", url: acct.twitterUrl, icon: BRAND_ICONS.x },
          { label: "Weibo", url: acct.weiboUrl, icon: BRAND_ICONS.weibo },
          { label: "YouTube", url: acct.youtubeUrl, icon: BRAND_ICONS.youtube },
          { label: "bilibili", url: acct.bilibiliUrl, icon: BRAND_ICONS.bilibili }
        ]) + rel + "</div></div></div></div></div>";
    }
    html += biuAppearancesHtml(c);
    html += pool.length ? biuBlocksHtml(pool) : '<p class="empty-note">画像のある投稿はまだ取り込まれていません。</p>';
    body.innerHTML = html;
    fixImages(body);
  }

  /* -------- Other（本体の OtherWorksTable: 固定3作品） -------- */
  var OTHER_WORK_DEFS = [
    { key: "qingchen", title: "罗小黑的清晨", mainTitle: "罗小黑的清晨", description: "寒木春华（HMCH）の短編。オリンピック映画の一部として作られ、動画はbilibiliに公開されている。" },
    { key: "wansheng", title: "万聖街", mainTitle: "1031万圣街", description: "寒木春华（HMCH）のアニメ。監督は呆尾と小榕。2020年春に放送開始、全48話（第37〜48話は2023年に更新）。Febriにスタッフインタビューが掲載されている。" },
    { key: "liangchen", title: "良辰有梦", mainTitle: "良辰有梦", description: "ポケモンの短編（宝可梦短片）。ポケモン春節コラボで、動画はbilibiliに公開されている。メイン美術は反义侠基尔。" }
  ];
  function otherWorkRows() {
    var qingchenItems = materials.filter(function (m) { return m.title.indexOf("清晨") >= 0; })
      .filter(function (m) { return m.title === "罗小黑的清晨" || m.title === "2022総括"; });
    var wanshengMap = {}, wanshengItems = [];
    materials.forEach(function (m) {
      if (m.categories.indexOf("万聖街") >= 0 && !wanshengMap[m.id]) { wanshengMap[m.id] = 1; wanshengItems.push(m); }
    });
    materials.forEach(function (m) {
      if (wanshengMap[m.id]) return;
      if (["1031万圣街", "予定", "众生之门篇", "MTJJ Q&A（学前篇）"].indexOf(m.title) < 0) return;
      var hay = m.title + "\n" + (m.textNote || "") + "\n" + m.categories.join("\n");
      if (/万圣街|万聖街/.test(hay)) { wanshengMap[m.id] = 1; wanshengItems.push(m); }
    });
    var liangchenItems = materials.filter(function (m) {
      return (m.title + "\n" + (m.textNote || "")).indexOf("良辰有梦") >= 0;
    });
    var byKey = { qingchen: qingchenItems, wansheng: wanshengItems, liangchen: liangchenItems };
    return OTHER_WORK_DEFS.map(function (def) {
      var items = byKey[def.key];
      return { def: def, items: items, main: items.filter(function (m) { return m.title === def.mainTitle; })[0] };
    });
  }
  function otherWorkLinks(main) {
    var links = [];
    if (main.url) links.push({ label: "リンク", url: main.url });
    if (main.url2) links.push({ label: "リンク2", url: main.url2 });
    if (main.url3) links.push({ label: "リンク3", url: main.url3 });
    if (main.weiboUrl && main.weiboUrl !== main.url) links.push({ label: "Weibo", url: main.weiboUrl });
    if (main.twitterUrl) links.push({ label: "X", url: main.twitterUrl });
    return links;
  }
  function drawOtherTab(body) {
    var rows = otherWorkRows();
    var linkHtml = function (main) {
      if (!main) return '<span style="color:var(--dim)">—</span>';
      var links = otherWorkLinks(main);
      /* リンク列は本体の OtherWorksTable と同じくアイコンのみ
         （SocialIconLinks）: 文字ピルにしないこと。 */
      return links.length
        ? snsLinksHtml(links)
        : '<span style="color:var(--dim)">—</span>';
    };
    var html = sectionTitlePlain("Other", rows.length + "作品");
    html += '<div class="other-blocks">' + rows.map(function (row) {
      var main = row.main;
      return '<div class="other-block"><div style="display:flex;gap:12px">' +
        (main && main.imageUrl
          ? '<a href="#/other/' + esc(row.def.key) + '" aria-label="「' + esc(row.def.title) +
            '」の詳細ページを開く" style="flex:0 0 auto"><img src="' + esc(main.imageUrl) +
            '" alt="" style="width:70px;height:auto;border-radius:4px;display:block" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></a>'
          : "") +
        '<div style="min-width:0">' +
        (main
          ? '<a href="#/other/' + esc(row.def.key) + '" aria-label="「' + esc(row.def.title) + '」の詳細ページを開く" style="font-weight:500;color:var(--accent-ink)">' + esc(row.def.title) + "</a>"
          : '<span style="font-weight:500">' + esc(row.def.title) + "</span>") +
        '<p style="font-size:14px;color:var(--dim);margin:2px 0 0">' + esc(main ? (main.postedAt || "—") : "—") + "</p>" +
        '<div style="margin-top:6px">' + linkHtml(main) + "</div></div></div>" +
        (row.def.description ? '<p style="font-size:14px;line-height:1.7;margin:8px 0 0">' + esc(row.def.description) + "</p>" : "") +
        "</div>";
    }).join("") + "</div>";
    html += '<div class="other-tablewrap"><table class="data-table"><thead><tr><th>キービジュアル</th><th>公開日</th><th>タイトル</th><th>リンク</th><th>簡単な説明</th></tr></thead><tbody>' +
      rows.map(function (row) {
        var main = row.main;
        return "<tr><td>" + (main && main.imageUrl
          ? '<a href="#/other/' + esc(row.def.key) + '" aria-label="「' + esc(row.def.title) +
            '」の詳細ページを開く"><img src="' + esc(main.imageUrl) +
            '" alt="" style="width:70px;height:auto;border-radius:4px;display:block" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></a>'
          : '<span style="color:var(--dim)">—</span>') + "</td>" +
          '<td style="white-space:nowrap">' + esc(main ? (main.postedAt || "—") : "—") + "</td>" +
          "<td>" + (main
            ? '<a href="#/other/' + esc(row.def.key) + '" aria-label="「' + esc(row.def.title) + '」の詳細ページを開く" style="font-weight:500;color:var(--accent-ink)">' + esc(row.def.title) + "</a>"
            : '<span style="font-weight:500">' + esc(row.def.title) + "</span>") + "</td>" +
          "<td>" + linkHtml(main) + "</td>" +
          '<td style="min-width:14rem;font-size:14px;line-height:1.7">' + esc(row.def.description) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    body.innerHTML = html;
    fixImages(body);
  }

  /* -------- 総括（本体の SoukatsuTable） -------- */
  function soukatsuTableHtml(items) {
    var sorted = items.slice().sort(function (a, b) { return (b.postedAt || "").localeCompare(a.postedAt || ""); });
    if (!sorted.length) return '<p class="empty-note">総括の資料はまだありません。</p>';
    return '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>投稿日</th><th>投稿アカウント</th><th>要約</th></tr></thead><tbody>' +
      sorted.map(function (m) {
        return '<tr><td style="white-space:nowrap">' + esc(m.postedAt || "—") +
          '</td><td style="white-space:nowrap">' + esc(m.author || "—") + "</td>" +
          '<td style="line-height:1.7"><a href="#/soukatsu/' + encodeURIComponent(m.id) +
          '" aria-label="「' + esc(cleanXTitle(m.title)) + '」の詳細ページを開く" style="font-weight:500;color:var(--accent-ink)">' +
          esc(m.synopsis || cleanXTitle(m.title)) + "</a></td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  /* -------- 公式コンテンツの入口 -------- */
  function renderContent(app, params) {
    var tab = params.get("tab") || "tv";
    if (!CONTENT_TABS.some(function (t) { return t[0] === tab; })) tab = "tv";
    var html = topBack() + sectionTitle("公式コンテンツ");
    html += '<div class="ctab-row" role="group" aria-label="作品タブ">' + CONTENT_TABS.map(function (t) {
      var visual = CONTENT_TAB_VISUALS[t[0]];
      return '<button type="button" class="ctab' + (visual ? " has-visual" : "") + '" data-ctab="' + t[0] + '" aria-pressed="' + (tab === t[0] ? "true" : "false") + '">' +
        (visual ? '<img src="' + esc(visual) + '" alt="" onerror="this.remove()">' : "") + esc(t[1]) + "</button>";
    }).join("") + "</div>";
    html += '<div id="content-body" style="margin-top:14px"></div>';
    app.innerHTML = html;
    var body = app.querySelector("#content-body");
    app.querySelectorAll("[data-ctab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        app.querySelectorAll("[data-ctab]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
        drawContentTab(body, btn.getAttribute("data-ctab"));
      });
    });
    drawContentTab(body, tab);
  }
  function drawContentTab(body, tab) {
    var pool = contentPool(tab);
    var drawPool = function (html) { body.innerHTML = html; fixImages(body); bindJumpButtons(body); };
    if (tab === "kaomoji") {
      var kao = D.kaomoji || [];
      drawPool(sectionTitlePlain("顔文字", kao.length + "件") +
        (kao.length
          ? '<div class="data-table-wrap"><table class="data-table"><colgroup><col style="width:38%"><col></colgroup><thead><tr><th>説明</th><th>顔文字</th></tr></thead><tbody>' +
            kao.map(function (k) {
              return '<tr><td style="vertical-align:top">' + esc(k.label) + '</td><td style="white-space:pre-wrap;overflow-wrap:anywhere;vertical-align:top">' + esc(k.face) + "</td></tr>";
            }).join("") + "</tbody></table></div>"
          : '<p class="empty-note">顔文字データがありません。</p>'));
      return;
    }
    if (tab === "other") { drawOtherTab(body); return; }
    if (tab === "bangai") { drawBangaiTab(body, pool); return; }
    if (tab === "jiansheng") { drawJianshengTab(body, pool); return; }
    if (tab === "music") { drawMusicTab(body, pool); return; }
    if (tab === "soukatsu") {
      drawPool(sectionTitlePlain("総括", pool.length + "件") + soukatsuTableHtml(pool));
      return;
    }
    if (tab === "biu") { drawBiuTab(body, pool); return; }
    if (tab === "seasonal") {
      var isBiuPost = function (m) { return String(m.author || "").trim().replace(/^@+/, "") === "比丢BIU"; };
      var isCatPost = function (m) { return String(m.author || "").trim().replace(/^@+/, "") === "罗小黑CAT"; };
      var shown = pool.filter(function (m) {
        if (m.categories.indexOf("2018-番外") >= 0) return true;
        if (isBiuPost(m)) return false;
        if (hasType(m, "節気絵") && m.postedAt && seasonCycleYear(m.postedAt) === 2018 && !isCatPost(m)) return false;
        return true;
      });
      drawPool(sectionTitlePlain("季節絵など", shown.length + "件") +
        (shown.length ? seasonalBlocksHtml(shown) : '<p class="empty-note">季節絵の資料はまだありません。</p>'));
      return;
    }
    if (tab === "tv") { drawTvTab(body, pool); return; }
    if (tab === "lanxi") { drawLanxiTab(body, pool); return; }
    drawMovieTab(body, tab, pool);
  }


  /* ---------------- 世界観（本体の WorldView と同じ9タブ） ----------------
     本体（client/src/App.tsx の WorldView / AbilitySystemsView /
     WorldPersonPopup / XunliMapCell）の構成・レイアウトをそのまま
     移植したもの: 9タブ（概要・属性/能力・会館・会館外・用語・
     衆生の門・地図・誓言录・聖地巡礼）、折りたたみセクション、
     名称（中国名＋日本名）／ピンイン／説明の用語表、法宝表、
     会館一覧・職位・部門・発展歴程、六大系ページ、聖地巡礼の
     作品別表（場所＝原語名＋日本語読み／住所＝国旗付き／Amap
     地図トグル）。登場リンクは、書き出し時に本体と同じスキャン
     （getTermAppearances）を実行した結果 worldTermAppearances
     にあるものだけを出す（確認できないものは出さない）。
     オーナー専用の編集ボタンは公開版には無い。本体との差は
     公開版の制約によるものだけ: 話リンクは各話専用ページの
     代わりにその話の資料ページへ行き、職位ポップアップの
     「能力」行は書き出しデータに能力詳細が含まれないため出ない。 */
  var WORLD_TABS = [
    { key: "gaiyou", label: "概要" },
    { key: "systems", label: "属性/能力" },
    { key: "kaikan", label: "会館" },
    { key: "kaikangai", label: "会館外" },
    { key: "yougo", label: "用語" },
    { key: "zhongsheng", label: "衆生の門" },
    { key: "chizu", label: "地図" },
    { key: "shiyan", label: "誓言录" },
    { key: "xunli", label: "聖地巡礼" }
  ];
  var worldCurTab = "gaiyou";
  var worldBodyEl = null;
  var worldClosedSecs = {};
  var worldOpenExec = {};
  var worldSysPage = "御灵系";
  var worldXunliOpen = {};
  var worldPerson = null;
  window.addEventListener("hashchange", function () { closeWorldPerson(); });

  function worldTable(cols, rowsHtml, noMin) {
    return '<div class="data-table-wrap"><table class="data-table world-table' + (noMin ? " no-min" : "") + '"><thead><tr>' +
      cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") +
      "</tr></thead><tbody>" + rowsHtml + "</tbody></table></div>";
  }
  /* 本体の section と同じ折りたたみセクション（見出し＋シェブロン
     ＋ink-rule、初期状態は開） */
  function worldSection(key, title, bodyHtml) {
    var closed = !!worldClosedSecs[key];
    return '<section aria-label="' + esc(title) + '">' +
      '<div class="wsec-head"><h2 class="wsec-title"><button type="button" data-wsec="' + esc(key) +
      '" aria-expanded="' + String(!closed) + '" aria-label="' + esc(title) + "を" + (closed ? "開く" : "閉じる") + '">' +
      '<svg class="wsec-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (closed ? '<path d="m9 18 6-6-6-6"/>' : '<path d="m6 9 6 6 6-6"/>') + "</svg>" +
      esc(title) + '</button></h2><div class="ink-rule wsec-rule"></div></div>' +
      (closed ? "" : bodyHtml) + "</section>";
  }
  /* 登場ライン（本体の TermAppearanceLine と同じ: 「登場：」の
     接頭辞は付けず、作品ごとにグループ化し、話はその話の
     資料ページへ、劇場版は作品全体を公式コンテンツの作品
     タブへリンクする。Q&A・インタビュー・指定4アカウントの
     投稿で見つかったヒットは、タイトルのみをラベルにその
     資料ページへリンクする（「資料」の見出しは付けない。
     オーナー指示、2026-12-31）。タイトルが
     TERM_MATERIAL_TITLE_MAX 文字を超える資料ヒットは出さない
     （本体・走査側と同じ上限）。一般語の用語（誕生）は走査
     側で除外されるため、ここには現れない。
     ヒットが5件を超える場合は本体と同じく最初の5件だけを
     出し、末尾の▲ボタンで全件を展開／折りたたみする。
     ヒットが無ければ何も出さない） */
  var TERM_WORK_LABEL = { lanxi: "藍渓鎮", tv: "TV版", movie1: "劇場版1", movie2: "劇場版2", bangai: "番外編漫画", material: "資料" };
  var TERM_MATERIAL_TITLE_MAX = 50;
  var TERM_APP_EXPANDED = {};
  function termAppearanceHtml(term) {
    var hits = (D.worldTermAppearances || {})[term];
    if (!hits || !hits.length) return "";
    hits = hits.filter(function (h) {
      return h.work !== "material" || Array.from(h.title || "").length <= TERM_MATERIAL_TITLE_MAX;
    });
    if (!hits.length) return "";
    var order = [], byWork = {};
    hits.forEach(function (h) {
      if (!byWork[h.work]) { byWork[h.work] = []; order.push(h.work); }
      byWork[h.work].push(h);
    });
    var collapsible = hits.length > 5;
    var expanded = !!TERM_APP_EXPANDED[term];
    var budget = collapsible && !expanded ? 5 : Infinity;
    var parts = [];
    for (var oi = 0; oi < order.length; oi++) {
      if (budget <= 0) break;
      var work = order[oi], hs = byWork[work];
      if (work === "movie1" || work === "movie2") {
        parts.push('<a class="app-link" href="#/materials?tab=' + work + '" aria-label="' + TERM_WORK_LABEL[work] + 'を開く">' + TERM_WORK_LABEL[work] + "</a>");
        budget -= 1;
      } else if (work === "material") {
        var mtake = hs.slice(0, budget);
        parts.push(mtake.map(function (h) {
          return '<a class="app-link" href="#/material/' + encodeURIComponent(h.materialId) + '" aria-label="資料「' +
            esc(h.title || "") + '」を開く">' + esc(h.title || "資料") + "</a>";
        }).join("・"));
        budget -= mtake.length;
      } else {
        var take = hs.slice(0, budget);
        parts.push(esc(TERM_WORK_LABEL[work]) + " " + take.map(function (h) {
          return '<a class="app-link" href="#/material/' + encodeURIComponent(h.materialId) + '" aria-label="' +
            TERM_WORK_LABEL[work] + "第" + h.episode + '話を開く">第' + h.episode + "話</a>";
        }).join("・"));
        budget -= take.length;
      }
    }
    var btn = collapsible
      ? '<button type="button" class="app-expand" data-appexpand="' + esc(term) +
        '" aria-expanded="' + String(expanded) + '" aria-label="' +
        (expanded ? "登場回を閉じる" : "全ての登場回を展開") +
        '"><span aria-hidden="true" style="transform:rotate(' + (expanded ? 180 : 90) + 'deg)">▲</span></button>'
      : "";
    return '<p class="app-line" data-appterm="' + esc(term) + '">' + parts.join("／") + btn + "</p>";
  }
  /* 登場ラインの▲展開ボタン（委譲ハンドラ: 再描画されても
     効くよう document 側で受ける。展開状態は TERM_APP_EXPANDED
     に持ち、クリックされたラインだけを描き直す） */
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    var btn = t && t.closest ? t.closest("[data-appexpand]") : null;
    if (!btn) return;
    var term = btn.getAttribute("data-appexpand") || "";
    if (TERM_APP_EXPANDED[term]) delete TERM_APP_EXPANDED[term];
    else TERM_APP_EXPANDED[term] = true;
    var p = btn.closest("[data-appterm]");
    if (p) {
      var tmp = document.createElement("div");
      tmp.innerHTML = termAppearanceHtml(term);
      if (tmp.firstChild) p.replaceWith(tmp.firstChild);
    }
  });
  /* 手で設定した関連リンクは表示しない（オーナー決定
     2026-12-31、「登場」リンク仕様改訂）: 用語・職能・部門の
     links データは書き出しデータに残っていても描画しない。 */
  function glossaryEntry(term) {
    return (D.worldGlossary || []).filter(function (x) { return x.term === term; })[0] || null;
  }
  function glossaryDef(term) {
    var g = glossaryEntry(term);
    return g ? (g.defs || []).join(" ") : "";
  }
  /* 用語グループ表（本体の termGroupSection と同じ:
     名称＝中国名＋下に日本名／ピンイン＋読み上げ／説明＋登場＋関連） */
  function termRowsHtml(terms) {
    var termJp = D.worldTermJp || {}, termPy = D.worldTermPinyin || {};
    return terms.map(function (t) {
      var appearance = termAppearanceHtml(t.term);
      return "<tr><th class=\"wname\"><span class=\"block600\">" + esc(t.term) + "</span>" +
        (termJp[t.term] !== t.term ? '<span class="blockdim">' + esc(termJp[t.term] || "—") + "</span>" : "") + "</th>" +
        '<td class="nowrap dim"><span class="pyline">' + esc(termPy[t.term] || "") + speakBtn(t.term) + "</span></td>" +
        '<td class="minw">' + (t.defs || []).map(function (d) { return "<p>" + esc(d) + "</p>"; }).join("") +
        appearance + "</td></tr>";
    }).join("");
  }
  function termGroupSectionHtml(tab, group, terms) {
    return worldSection("world-terms-" + tab + "-" + group, group,
      worldTable(["名称", "ピンイン", "説明"], termRowsHtml(terms)));
  }
  /* 本体の termGroupsForTab と同じ（用語タブはどのグループにも
     入らない用語を「その他の用語」に集める） */
  function termGroupsForTab(tab) {
    var out = [];
    (D.worldTermGroups || []).forEach(function (spec) {
      if (spec.tab !== tab) return;
      var terms = spec.terms.map(function (name) { return glossaryEntry(name); }).filter(Boolean);
      if (terms.length) out.push({ group: spec.group, terms: terms });
    });
    if (tab === "yougo") {
      var claimed = {};
      (D.worldTermGroups || []).forEach(function (s) {
        s.terms.forEach(function (n) { claimed[n] = true; });
      });
      var rest = (D.worldGlossary || []).filter(function (t) { return !claimed[t.term]; });
      if (rest.length) out.push({ group: "その他の用語", terms: rest });
    }
    return out;
  }
  function splitLabel(label) {
    var s = String(label || "");
    var m = /^(.*?)（(.+?)）$/.exec(s);
    if (!m) return { jp: "", cn: s, extra: "" };
    var parts = m[2].split("・");
    return { jp: m[1], cn: parts[0], extra: parts.slice(1).join("・") };
  }
  function charOfName(display) {
    var parts = String(display || "").split("/").map(function (s) { return s.trim(); });
    for (var i = 0; i < parts.length; i++) {
      if (charByName[parts[i]]) return charByName[parts[i]];
    }
    return undefined;
  }
  /* 日本語名の下段（本体の jpNameLine と同じ。owner spec,
     2027-01-02: 固有名詞は簡体中文と日本語が全く同じ場合は
     簡体中文のみ表示する）: identical JP form → the sub-line
     is dropped (a registered Japanese reading still shows);
     no JP name on record → the "—" placeholder stays. */
  function jpNameLineHtml(name) {
    var c = charOfName(name);
    var shown = String(name || "").split("/").map(function (s) { return s.trim(); });
    var identical = !!(c && c.nameJp && (c.nameJp === charDisplayName(c) || shown.indexOf(c.nameJp) >= 0));
    if (identical) {
      return c.jpYomi ? '<span class="blockdim">' + esc(c.jpYomi) + "</span>" : "";
    }
    return '<span class="blockdim">' + esc(c ? maskHiddenNames(c.nameJp || c.jpYomi || "") || "—" : "—") + "</span>";
  }
  var OUTSIDE_TREASURE_CATEGORY = D.worldOutsideTreasureCategory || "天星閣の宗門防衛法宝（天星阁护宗法宝）";
  /* 法宝カテゴリ（本体の treasureCategoryBlock と同じ:
     中国名／ピンイン／説明＋登場） */
  function treasureCategoryHtml(cat) {
    var trePy = D.worldTreasurePinyin || {};
    return '<div class="treasure-block"><h3 class="treasure-h">' + esc(cat.category) + "</h3>" +
      worldTable(["中国名", "ピンイン", "説明"], (cat.items || []).map(function (it) {
        var appearance = termAppearanceHtml(it.name);
        return '<tr><th class="wname"><span class="block600">' + esc(it.name) + "</span></th>" +
          '<td class="nowrap dim"><span class="pyline">' + esc(trePy[it.name] || "") + speakBtn(it.name.replace(/（.*?）/g, "")) + "</span></td>" +
          '<td class="minw">' + ((it.notes || []).length ? "<p>" + esc(it.notes.join(" ")) + "</p>" : (appearance ? "" : '<span class="dim">—</span>')) +
          appearance + "</td></tr>";
      }).join("")) + "</div>";
  }

  function renderWorld(app) {
    worldCurTab = "gaiyou";
    worldSysPage = "御灵系";
    var html = topBack() + sectionTitle("世界観");
    html += '<div id="world-tabs"></div><div id="world-body" style="margin-top:14px"></div>';
    app.innerHTML = html;
    var tabsHost = app.querySelector("#world-tabs");
    worldBodyEl = app.querySelector("#world-body");
    tabsHost.innerHTML = segBar(WORLD_TABS, worldCurTab, "世界観のタブ", "data-wtab");
    bindSegBar(tabsHost, "data-wtab", function (k) { worldCurTab = k; drawWorldTab(); });
    drawWorldTab();
  }
  function drawWorldTab() {
    var body = worldBodyEl;
    if (!body) return;
    var tab = worldCurTab, html = "";
    if (tab === "gaiyou") {
      html = termGroupsForTab("gaiyou").map(function (grp) {
        return termGroupSectionHtml("gaiyou", grp.group, grp.terms);
      }).join("") || '<p class="empty-note">用語データがありません。</p>';
    } else if (tab === "systems") {
      html = systemsHtml();
    } else if (tab === "kaikan") {
      html = worldGuildHtml();
    } else if (tab === "kaikangai") {
      html = worldOutsideHtml();
    } else if (tab === "yougo") {
      html = worldYougoHtml();
    } else if (tab === "zhongsheng") {
      html = worldZhongshengHtml();
    } else if (tab === "chizu") {
      // 地図タブは本体（archive-images.ts の WORLD_MAP_* 全3図）と
      // 同じ構成: 漫画の世界地図（全幅）の下に、兴国周辺の地図（左）と
      // 『藍渓鎮』第七十二话の地図場面（右・その話へリンク）を半分ずつ
      // 並べる（オーナー指示、2026-12-26／2026-12-28）。本体に地図が
      // 増えたら書き出し側の図と assets コピー（privileged.ts）も
      // 同時に増やすこと（書き出し仕様「static」）。
      html = '<div class="map-grid">' +
        '<figure class="map-fig"><img src="assets/world-map-manga.png" alt="漫画の世界地図（兴国・流石・龍遊・離島・无限の旅程の注記入り）" loading="lazy" onerror="this.closest(\'figure\').remove()"></figure>' +
        '<div class="map-row">' +
        '<figure class="map-fig"><img src="assets/world-map-xingguo.png" alt="兴国周辺の地図（兴国・流石・龍遊・離島・无限の旅程）" loading="lazy" onerror="this.closest(\'figure\').remove()"></figure>' +
        '<figure class="map-fig"><a href="#/material/19a91827-0e93-4bc7-b1d4-85d26cfdb168" aria-label="『藍渓鎮』第七十二话～寻仙～を開く">' +
        '<img src="assets/world-map-lanxi72.webp" alt="『藍渓鎮』第七十二话～寻仙～の地図の場面" loading="lazy" onerror="this.closest(\'figure\').remove()"></a>' +
        '<figcaption><a class="app-link" href="#/material/19a91827-0e93-4bc7-b1d4-85d26cfdb168">『藍渓鎮』第七十二话～寻仙～</a></figcaption></figure></div></div>';
    } else if (tab === "shiyan") {
      html = worldShiyanHtml();
    } else if (tab === "xunli") {
      html = worldXunliHtml();
    }
    body.innerHTML = html;
    fixImages(body);
    bindSegBar(body, "data-syspage", function (k) { worldSysPage = k; drawWorldTab(); });
    body.querySelectorAll("[data-wsec]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-wsec");
        if (worldClosedSecs[key]) delete worldClosedSecs[key];
        else worldClosedSecs[key] = true;
        drawWorldTab();
      });
    });
    body.querySelectorAll("[data-exec-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-exec-toggle");
        if (worldOpenExec[key]) delete worldOpenExec[key];
        else worldOpenExec[key] = true;
        drawWorldTab();
      });
    });
    body.querySelectorAll("[data-person]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        worldPerson = {
          display: btn.getAttribute("data-person") || "",
          cn: btn.getAttribute("data-poscn") || "",
          jp: btn.getAttribute("data-posjp") || "",
          note: btn.getAttribute("data-note") || ""
        };
        renderWorldPersonPopup();
      });
    });
    body.querySelectorAll("[data-xunli]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var place = btn.getAttribute("data-xunli") || "";
        if (worldXunliOpen[place]) delete worldXunliOpen[place];
        else worldXunliOpen[place] = true;
        drawWorldTab();
      });
    });
    body.querySelectorAll("[data-sysjump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        worldSysPage = btn.getAttribute("data-sysjump");
        drawWorldTab();
      });
    });
  }

  /* ---------------- 会館タブ ---------------- */
  function worldGuildHtml() {
    var g = D.worldGuild;
    if (!g) return '<p class="empty-note">会館データがありません。</p>';
    var html = "";
    // 妖霊会館（本体の会館タブ冒頭と同じ: リード＋法則＋職能＋教育/氷雲城）
    var guildBody = '<div class="work-frame wlead">' + (g.intro || []).map(function (p, i) {
      return '<p style="font-size:15px;line-height:2;margin:0' + (i > 0 ? ";margin-top:12px" : "") + '">' + esc(p) + "</p>";
    }).join("") + "</div>";
    if (g.rules && g.rules.length) {
      guildBody += '<h3 class="wsub-h">会館法則</h3><div class="cards-2">' + g.rules.map(function (r, i) {
        return '<div class="rule-card"><span class="rule-num">' + (i + 1) + '</span><p>' + esc(r) + "</p></div>";
      }).join("") + "</div>";
    }
    if (g.functions && g.functions.length) {
      guildBody += '<h3 class="wsub-h">職能</h3><div class="cards-2">' + g.functions.map(function (f) {
        return '<div class="work-frame" style="margin:0"><h4 style="margin:0 0 6px;font-size:16px;color:var(--accent-ink)">' + esc(f.label) + "</h4>" +
          (f.texts || []).map(function (t) { return '<p style="font-size:14px;line-height:1.9;margin:0">' + esc(t) + "</p>"; }).join("") +
          "</div>";
      }).join("") + "</div>";
    }
    guildBody += '<div class="cards-2" style="margin-top:24px">' +
      '<div class="work-frame" style="margin:0"><h3 style="margin:0 0 6px;font-size:18px">教育</h3>' +
      (g.education || []).map(function (p) { return '<p style="font-size:14px;line-height:1.9;margin:0">' + esc(p) + "</p>"; }).join("") +
      "</div>" +
      '<div class="work-frame" style="margin:0"><h3 style="margin:0 0 6px;font-size:18px">氷雲城</h3>' +
      (g.iceCity || []).map(function (p) { return '<p style="font-size:14px;line-height:1.9;margin:0">' + esc(p) + "</p>"; }).join("") +
      termAppearanceHtml("冰云城") + "</div></div>";
    html += worldSection("world-guild", "妖霊会館", guildBody);
    // 会館一覧
    var hallPy = D.worldHallPinyin || {}, hallJp = D.worldHallJp || {};
    if (g.halls && g.halls.length) {
      html += worldSection("world-halls", "会館一覧（" + g.halls.length + "/84）",
        worldTable(["名称", "ピンイン", "館長", "説明"], g.halls.map(function (h) {
          var noteText = h.note ? h.note.replace(/主会館/g, "総会館") : null;
          var desc = h.main
            ? (noteText ? (noteText.indexOf("総会館") >= 0 ? noteText : "総会館。" + noteText) : "総会館")
            : noteText;
          var hallApp = termAppearanceHtml("会館:" + h.name);
          return '<tr><th class="wname"><span class="block600">' + esc(h.name) + "会馆</span>" +
            '<span class="blockdim">' + esc(hallJp[h.name] ? hallJp[h.name] + "会館" : "—") + "</span></th>" +
            '<td class="nowrap dim"><span class="pyline">' + esc(hallPy[h.name] || "") + speakBtn(h.name + "会馆") + "</span></td>" +
            '<td class="nowrap">' + (h.head
              ? '<span class="block">' + nameChipHtml(h.head) + "</span>" + jpNameLineHtml(h.head)
              : '<span class="dim">—</span>') + "</td>" +
            '<td class="minw">' + (desc ? esc(desc) : (hallApp ? "" : '<span class="dim">—</span>')) + hallApp + "</td></tr>";
        }).join("")));
    }
    // 職位（本体と同じ行結合＋執行者は折りたたみ＋人名はポップアップ）
    var posPy = D.worldPositionPinyin || {};
    if (g.positions && g.positions.length) {
      var rowsHtml = "";
      g.positions.forEach(function (p) {
        var parts = splitLabel(p.label);
        var headCells = function (span) {
          return '<th rowspan="' + span + '" class="wname"><span class="block600">' + esc(parts.cn) + "</span>" +
            (parts.jp !== parts.cn ? '<span class="blockdim">' + esc(parts.jp || "—") + "</span>" : "") + "</th>" +
            '<td rowspan="' + span + '" class="nowrap dim"><span class="pyline">' + esc(posPy[p.label] || "") + speakBtn(parts.cn) + "</span></td>";
        };
        if (p.kind === "text") {
          rowsHtml += "<tr>" + headCells(1) + '<td colspan="2" class="minw">' + esc(p.text || "") + "</td></tr>";
          return;
        }
        var people = p.kind === "pairs"
          ? (p.pairs || []).map(function (pr) { return { name: pr.name, note: pr.note }; })
          : (p.names || []).map(function (n) { return { name: n, note: null }; });
        var isExec = parts.jp.indexOf("執行者") >= 0 || parts.cn.indexOf("执行者") >= 0;
        if (isExec) {
          var isOpen = !!worldOpenExec[p.label];
          rowsHtml += "<tr>" + headCells(isOpen ? people.length + 1 : 1) +
            '<td colspan="2"><button type="button" class="exec-toggle" data-exec-toggle="' + esc(p.label) + '" aria-expanded="' + String(isOpen) + '">' +
            (isOpen ? "▼" : "▶") + " 執行者一覧（" + people.length + "人）</button></td></tr>";
          if (isOpen) {
            people.forEach(function (person) {
              rowsHtml += '<tr><td class="nowrap"><span class="block">' + nameListHtml([person.name]) + "</span>" +
                jpNameLineHtml(person.name) + "</td>" +
                "<td>" + esc(person.note || "") + "</td></tr>";
            });
          }
          return;
        }
        people.forEach(function (person, i) {
          var noteText = person.note ? (parts.cn === "馆长" ? person.note + "会馆" : person.note) : "";
          rowsHtml += "<tr>" + (i === 0 ? headCells(people.length) : "") +
            '<td class="nowrap"><span class="block"><button type="button" class="person-btn" data-person="' + esc(person.name) +
            '" data-poscn="' + esc(parts.cn) + '" data-posjp="' + esc(parts.jp) + '" data-note="' + esc(noteText) +
            '" aria-label="' + esc(person.name) + 'の情報をポップアップで表示">' + esc(person.name) + "</button></span>" +
            jpNameLineHtml(person.name) + "</td>" +
            "<td>" + esc(noteText) + "</td></tr>";
        });
      });
      html += worldSection("world-positions", "職位", worldTable(["職位", "ピンイン", "人名", "備考"], rowsHtml));
    }
    // 部門
    var depPy = D.worldDepartmentPinyin || {};
    if (g.departments && g.departments.length) {
      html += worldSection("world-departments", "部門",
        worldTable(["中国名", "ピンイン", "日本名", "説明"],
          g.departments.map(function (d) {
            var parts = splitLabel(d.label);
            var desc = "";
            if (d.text) desc += '<p style="margin:0">' + esc(d.text) + "</p>";
            if (d.names && d.names.length) desc += '<p style="margin:4px 0 0">メンバー：' + nameListHtml(d.names) + "</p>";
            if (d.subs && d.subs.length) desc += '<p style="margin:4px 0 0" class="dim">下位グループ：' + esc(d.subs.join("、")) + "</p>";
            return '<tr><th class="wname"><span class="block600">' + esc(parts.cn) + "</span></th>" +
              '<td class="nowrap dim"><span class="pyline">' + esc(depPy[d.label] || "") + speakBtn(parts.cn) + "</span></td>" +
              '<td class="nowrap">' + esc(parts.jp) + (parts.extra ? ' <span style="font-size:12px" class="dim">（' + esc(parts.extra) + "）</span>" : "") + "</td>" +
              '<td class="minw">' + desc + "</td></tr>";
          }).join("")));
    }
    // 会館の発展歴程
    if (g.history && g.history.length) {
      html += worldSection("world-history", "会館の発展歴程",
        worldTable(["時期", "出来事"],
          g.history.map(function (h) {
            return '<tr><th class="wname hist-label"><span class="block600">' + esc(h.label) + "</span></th><td>" +
              (h.texts || []).map(function (t) { return '<p style="margin:0">' + esc(t) + "</p>"; }).join("") + "</td></tr>";
          }).join(""), true));
    }
    // 会館タブ末尾の用語グループ（本体と同じ）
    termGroupsForTab("kaikan").forEach(function (grp) {
      html += termGroupSectionHtml("kaikan", grp.group, grp.terms);
    });
    return html;
  }
  /* 職位の人名ポップアップ（本体の WorldPersonPopup と同じ。
     能力行は書き出しデータに能力詳細が無いため出ない） */
  function closeWorldPerson() {
    worldPerson = null;
    var old = document.getElementById("world-popup");
    if (old) old.remove();
  }
  function renderWorldPersonPopup() {
    var p = worldPerson;
    if (!p) return;
    var old = document.getElementById("world-popup");
    if (old) old.remove();
    var c = charOfName(p.display);
    var title = c ? charDisplayName(c) : p.display;
    var rows = [];
    var row = function (label, value) {
      if (value != null && String(value).trim() !== "") rows.push({ label: label, value: String(value) });
    };
    if (c) {
      row("ピンイン", c.pinyin);
      row("日本名", maskHiddenNames(c.nameJp && c.nameJp !== charDisplayName(c) ? c.nameJp : c.jpYomi || ""));
      if (c.species && c.species.length) row("種族", c.species.join("、"));
      row("所属", c.affiliation);
      row("系・霊属性", [c.kei, c.rei].filter(Boolean).join(" / "));
      row("声優メモ", c.cv);
      if (c.height) row("身長", c.height + "cm");
      row("年齢", c.age);
    }
    var speakName = c ? charDisplayName(c) : p.display;
    var html = '<button type="button" class="wp-backdrop" data-wp-close aria-label="ポップアップを閉じる"></button>' +
      '<div class="wp-center"><div class="wp-dialog" role="dialog" aria-modal="true" aria-label="' + esc(title) + 'の情報">' +
      '<div class="wp-head"><div style="min-width:0;flex:1"><h3 class="wp-title">' + esc(title) + speakBtn(speakName) + "</h3>" +
      '<p class="wp-pos">職位：' + esc(p.cn) + (p.jp ? "（" + esc(p.jp) + "）" : "") + (p.note ? " ・ " + esc(p.note) : "") + "</p></div>" +
      '<button type="button" class="wp-close" data-wp-close>閉じる</button></div>' +
      (rows.length ? '<dl class="wp-rows">' + rows.map(function (r) {
        return '<div class="wp-row"><dt>' + esc(r.label) + "</dt><dd>" +
          (r.label === "ピンイン" ? '<span class="pyline">' + esc(r.value) + speakBtn(speakName) + "</span>" : esc(r.value)) + "</dd></div>";
      }).join("") + "</dl>" : "") +
      (c && c.intro ? '<p class="wp-intro">' + esc(c.intro) + "</p>" : "") +
      (!c ? '<p class="wp-note">キャラクターとしては未登録のため、職位の情報のみ表示しています。</p>' : "") +
      (c ? '<p style="margin:16px 0 0"><a class="wp-open" href="#/character/' + encodeURIComponent(c.id) + '" aria-label="' + esc(charDisplayName(c)) + 'のキャラクターページを開く">キャラクターページを開く</a></p>' : "") +
      "</div></div>";
    var host = document.createElement("div");
    host.id = "world-popup";
    host.innerHTML = html;
    document.body.appendChild(host);
    host.querySelectorAll("[data-wp-close]").forEach(function (b) {
      b.addEventListener("click", closeWorldPerson);
    });
  }

  /* ---------------- 会館外タブ ---------------- */
  function worldOutsideHtml() {
    var powers = D.worldOutsidePowers || [];
    var html = worldSection("world-outside", "会館外",
      powers.length ? worldTable(["名称", "ピンイン", "主", "メンバー", "登場話", "説明"],
        powers.map(function (o) {
          return '<tr><th class="wname"><span class="block600">' + esc(o.name) + "</span>" +
            '<span class="blockdim">' + esc(o.jp || "") + "</span></th>" +
            '<td class="nowrap dim"><span class="pyline">' + esc(o.pinyin || "") + speakBtn(o.name) + "</span></td>" +
            '<td class="nowrap">' + (o.holder ? '<span class="block">' + nameChipHtml(o.holder) + "</span>" : '<span class="dim">—</span>') + "</td>" +
            '<td class="minw-sm">' + (o.members && o.members.length ? nameListHtml(o.members) : '<span class="dim">—</span>') + "</td>" +
            '<td class="minw">' + (o.appearances ? esc(o.appearances) : "") + termAppearanceHtml(o.name, true) + "</td>" +
            '<td class="minw">' + esc(o.note || "") + "</td></tr>";
        }).join("")) : '<p class="empty-note">会館外の勢力データがありません。</p>');
    (D.worldTreasures || []).filter(function (c) { return c.category === OUTSIDE_TREASURE_CATEGORY; }).forEach(function (c) {
      html += '<div style="margin-top:32px">' + treasureCategoryHtml(c) + "</div>";
    });
    return html;
  }

  /* ---------------- 用語タブ ---------------- */
  function worldYougoHtml() {
    var html = worldSection("world-treasures", "法宝・法器・灵器",
      (D.worldTreasures || []).filter(function (c) { return c.category !== OUTSIDE_TREASURE_CATEGORY; })
        .map(treasureCategoryHtml).join(""));
    termGroupsForTab("yougo").forEach(function (grp) {
      html += termGroupSectionHtml("yougo", grp.group, grp.terms);
    });
    return html;
  }

  /* ---------------- 属性/能力タブ（本体の AbilitySystemsView） ---------------- */
  var ABILITY_SYSTEM_PAGES = [
    { kei: "御灵", term: "御灵系", label: "御灵系" },
    { kei: "锁御", term: "锁御系", label: "锁御系" },
    { kei: "生灵", term: "生灵系", label: "生灵系" },
    { kei: "造物", term: "造物系", label: "造物系" },
    { kei: "心灵", term: "心灵系", label: "心灵系" },
    { kei: "空间", term: "空间系", label: "空间系" },
    { kei: "强化", term: "强化系", label: "强化系" },
    { kei: null, term: null, label: "その他" }
  ];
  var ABILITY_SYSTEM_SPECIALS = [
    { term: "灵誓", kei: "生灵" },
    { term: "灵誓", kei: "心灵" },
    { term: "领域", kei: "空间" },
    { term: "灵阵", kei: "锁御" },
    { term: "附灵", kei: null }
  ];
  function normAttr(s) { return String(s || "").replace(/癒/g, "愈"); }
  function plainPinyinOf(c) {
    return (c.pinyin || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  function letterOfChar(c) {
    var ch = plainPinyinOf(c).trim().charAt(0).toUpperCase();
    return /^[A-Z]$/.test(ch) ? ch : "#";
  }
  function byLetterCmp(a, b) {
    var la = letterOfChar(a), lb = letterOfChar(b);
    if (la !== lb) {
      if (la === "#") return 1;
      if (lb === "#") return -1;
      return la < lb ? -1 : 1;
    }
    var pa = plainPinyinOf(a), pb = plainPinyinOf(b);
    if (pa !== pb) return pa < pb ? -1 : 1;
    return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
  }
  /* 本体の AbilityChip と同じ（チップの右にピンイン＋読み上げ。
     登録が無い能力にはどちらも出さない） */
  function abilityChipReadingHtml(kei, rei) {
    var label = abilityChipLabel(kei, rei);
    if (!label) return "";
    var colors = (kei && KEI_COLORS[kei]) || ["#e8ecf2", "#3c4a63", "#c6d0de"];
    var chip = '<span class="ab-chip" style="background:' + colors[0] + ";color:" + colors[1] + ";border-color:" + colors[2] + '">' + esc(label) + "</span>";
    var py = rei ? abilityPinyinOf(rei) : "";
    if (!py || !rei) return chip;
    return '<span class="pyline">' + chip + '<span style="font-size:12px;color:var(--dim)">' + esc(py) + "</span>" + speakBtn(rei) + "</span>";
  }
  function charMiniHtml(c) {
    var inner = c.imageUrl
      ? imgTag(c.imageUrl, charDisplayName(c), "char-mini-img", "char-mini-glyph")
      : '<span class="char-mini-glyph" aria-hidden="true">' + esc(glyphChar(charDisplayName(c))) + "</span>";
    return '<a class="char-mini" href="#/character/' + encodeURIComponent(c.id) + '" aria-label="' + esc(charDisplayName(c)) + 'の詳細を開く">' + inner + "</a>";
  }
  function termNameLineHtml(term, large) {
    var termJp = D.worldTermJp || {}, termPy = D.worldTermPinyin || {};
    return '<span class="' + (large ? "term-name-lg" : "term-name") + '">' + esc(term) + "</span>" +
      (termJp[term] && termJp[term] !== term ? '<span style="font-size:14px;color:var(--dim)">' + esc(termJp[term]) + "</span>" : "") +
      '<span class="pyline" style="font-size:14px;color:var(--dim)">' + esc(termPy[term] || "") + speakBtn(term) + "</span>";
  }
  function termLeadHtml(term) {
    var g = glossaryEntry(term);
    if (!g) return "";
    return '<div class="work-frame wlead"><p class="term-line">' + termNameLineHtml(term, true) + "</p>" +
      (g.defs || []).map(function (d) { return '<p style="margin:6px 0 0;font-size:14px;line-height:1.9">' + esc(d) + "</p>"; }).join("") +
      termAppearanceHtml(term, true) + "</div>";
  }
  function sysComposition() {
    var catalog = D.worldAbilityCatalog || [];
    var catInfo = {};
    catalog.forEach(function (sys, si) {
      (sys.entries || []).forEach(function (e, ei) {
        var cover = e.group === "强化系" ? "强化" : sys.system;
        catInfo[cover + "|" + normAttr(e.name)] = { desc: e.desc, order: si * 100 + ei };
      });
    });
    var systemOrder = catalog.map(function (s) { return s.system; }).concat(["强化"]);
    var bySystem = {}, others = [];
    characters.forEach(function (c) {
      var rest = [];
      abilityPairsOf(c.kei, c.rei).forEach(function (p) {
        if (p.kei && systemOrder.indexOf(p.kei) >= 0) {
          var sysMap = bySystem[p.kei] || (bySystem[p.kei] = {});
          var key = p.rei ? normAttr(p.rei) : "";
          var entry = sysMap[key] || (sysMap[key] = { attr: p.rei, chars: [] });
          if (!entry.chars.some(function (x) { return x.id === c.id; })) entry.chars.push(c);
        } else {
          rest.push(p);
        }
      });
      if (rest.length) others.push({ c: c, pairs: rest });
    });
    others.sort(function (a, b) { return byLetterCmp(a.c, b.c); });
    return { catalog: catalog, catInfo: catInfo, bySystem: bySystem, others: others };
  }
  function resolveCatalogChar(raw) {
    var base = String(raw || "").replace(/\[.*?\]$/, "").trim();
    return charByName[base];
  }
  function catalogCharsFor(comp, kei, attr) {
    var sys = comp.catalog.filter(function (s) { return s.system === kei; })[0];
    var entry = sys ? (sys.entries || []).filter(function (e) { return normAttr(e.name) === normAttr(attr); })[0] : null;
    var out = [];
    (entry && entry.chars || []).forEach(function (raw) {
      var c = resolveCatalogChar(raw);
      if (c && !out.some(function (x) { return x.id === c.id; })) out.push(c);
    });
    return out;
  }
  function sysRowsFor(comp, kei) {
    var rows = [];
    if (kei) {
      var sysMap = comp.bySystem[kei];
      var entries = sysMap ? Object.keys(sysMap).map(function (k) { return sysMap[k]; }) : [];
      entries = entries.map(function (e) {
        return { attr: e.attr, chars: e.chars.slice().sort(byLetterCmp) };
      }).sort(function (a, b) {
        if (a.attr == null) return 1;
        if (b.attr == null) return -1;
        var oa = (comp.catInfo[kei + "|" + normAttr(a.attr)] || {}).order;
        var ob = (comp.catInfo[kei + "|" + normAttr(b.attr)] || {}).order;
        oa = oa == null ? Number.MAX_SAFE_INTEGER : oa;
        ob = ob == null ? Number.MAX_SAFE_INTEGER : ob;
        if (oa !== ob) return oa - ob;
        return a.attr < b.attr ? -1 : a.attr > b.attr ? 1 : 0;
      });
      entries.forEach(function (e) {
        rows.push({
          attr: e.attr,
          desc: e.attr ? (comp.catInfo[kei + "|" + normAttr(e.attr)] || {}).desc : undefined,
          chars: e.chars
        });
      });
    }
    ABILITY_SYSTEM_SPECIALS.forEach(function (sp) {
      if (sp.kei !== kei) return;
      var g = glossaryEntry(sp.term);
      var existing = rows.filter(function (r) { return r.attr != null && normAttr(r.attr) === normAttr(sp.term); })[0];
      if (existing) {
        existing.specialTerm = sp.term;
        if (g && g.defs && g.defs[0]) existing.desc = g.defs[0];
        if (kei) {
          catalogCharsFor(comp, kei, sp.term).forEach(function (c) {
            if (!existing.chars.some(function (x) { return x.id === c.id; })) existing.chars.push(c);
          });
        }
      } else {
        rows.push({
          attr: sp.term,
          desc: g && g.defs ? g.defs[0] : undefined,
          chars: kei ? catalogCharsFor(comp, kei, sp.term) : [],
          specialTerm: sp.term
        });
      }
    });
    return rows;
  }
  function sysRowListHtml(kei, rows) {
    if (!rows.length) return '<p class="sys-empty">このページに登録された能力はまだありません。</p>';
    return '<ul class="sys-list">' + rows.map(function (row) {
      return '<li class="sys-row"><div class="sys-row-main">' + abilityChipReadingHtml(kei, row.attr) +
        (row.desc ? '<span class="sys-desc">' + esc(row.desc) + "</span>" : "") +
        row.chars.map(charMiniHtml).join("") + "</div>" +
        (row.attr ? termAppearanceHtml(normAttr(row.attr), true) : "") + "</li>";
    }).join("") + "</ul>";
  }
  function systemsHtml() {
    var comp = sysComposition();
    if (!ABILITY_SYSTEM_PAGES.some(function (p) { return p.label === worldSysPage; })) worldSysPage = "御灵系";
    var html = '<div style="margin-top:24px">' + termLeadHtml("六大系") + "</div>";
    html += '<div style="margin-top:16px">' + segBar(
      ABILITY_SYSTEM_PAGES.map(function (p) { return { key: p.label, label: p.label }; }),
      worldSysPage, "六大系のページ切り替え", "data-syspage") + "</div>";
    var active = ABILITY_SYSTEM_PAGES.filter(function (p) { return p.label === worldSysPage; })[0] || ABILITY_SYSTEM_PAGES[0];
    if (active.term && active.kei) {
      html += '<section aria-label="' + esc(active.term) + '" style="margin-top:16px">' + termLeadHtml(active.term);
      if (active.kei === "生灵") {
        html += '<div style="margin-top:16px"><h4 class="branch-h">分岐</h4><div class="cards-2">' +
          ["治愈系", "强化系"].map(function (term) {
            var g = glossaryEntry(term);
            if (!g) return "";
            return '<div class="work-frame" style="margin:0"><p class="term-line">' + termNameLineHtml(term, false) + "</p>" +
              (g.defs || []).map(function (d) { return '<p style="margin:4px 0 0;font-size:14px;line-height:1.7">' + esc(d) + "</p>"; }).join("") +
              termAppearanceHtml(term, true) +
              (term === "强化系" ? '<p style="margin-top:8px"><button type="button" class="app-link-btn" data-sysjump="强化系" aria-label="強化系のページを開く">強化系のページで見る →</button></p>' : "") +
              "</div>";
          }).join("") + "</div></div>";
      }
      html += sysRowListHtml(active.kei, sysRowsFor(comp, active.kei)) + "</section>";
    } else {
      html += '<section aria-label="その他の能力" style="margin-top:16px">' +
        '<div class="work-frame wlead"><h3 class="other-h">その他</h3>' +
        '<p style="margin:6px 0 0;font-size:14px;line-height:1.9">六つの系のどれにも分類されていない能力です。</p></div>' +
        sysRowListHtml(null, sysRowsFor(comp, null));
      if (comp.others.length) {
        html += '<ul class="others-list">' + comp.others.map(function (o) {
          return "<li>" + charMiniHtml(o.c) + '<span class="chip-flex">' +
            o.pairs.map(function (p) { return abilityChipReadingHtml(p.kei, p.rei); }).join("") + "</span></li>";
        }).join("") + "</ul>";
      }
      html += "</section>";
    }
    return html;
  }

  /* ---------------- 衆生の門タブ ---------------- */
  function zsBlockHtml(b) {
    var html = "";
    (b.paras || []).forEach(function (p, i) {
      html += '<p style="font-size:14px;line-height:1.9;margin:0' + (i > 0 ? ";margin-top:12px" : "") + '">' + esc(p) + "</p>";
    });
    if (b.items && b.items.length) {
      html += '<ul class="zs-items' + ((b.paras || []).length ? " mt" : "") + '">' + b.items.map(function (it) {
        return '<li><span class="zs-dot" aria-hidden="true"></span><span>' + esc(it) + "</span></li>";
      }).join("") + "</ul>";
    }
    if (b.defs && b.defs.length) {
      html += '<dl class="zs-defs' + ((b.paras || []).length || (b.items || []).length ? " mt" : "") + '">' + b.defs.map(function (d, i) {
        var inner = '<dt class="zs-dt">' + esc(d.label) + "</dt>";
        if (d.text) inner += '<dd style="margin:2px 0 0;font-size:14px;line-height:1.9">' + esc(d.text) + "</dd>";
        if (d.items && d.items.length) {
          inner += '<dd style="margin:0"><ul class="zs-items">' + d.items.map(function (it) {
            return '<li><span class="zs-dot" aria-hidden="true"></span><span>' + esc(it) + "</span></li>";
          }).join("") + "</ul></dd>";
        }
        return '<div class="zs-def' + (i > 0 ? " bt" : "") + '">' + inner + "</div>";
      }).join("") + "</dl>";
    }
    return '<div class="work-frame zs-panel">' + html + "</div>";
  }
  function worldZhongshengHtml() {
    var z = D.worldZhongsheng;
    if (!z || !z.sections) return '<p class="empty-note">衆生の門データがありません。</p>';
    var html = '<div class="work-frame wlead"><h2 class="zs-name">' + esc(z.name) +
      '<span class="zs-namezh">' + esc(z.nameZh) + "</span></h2>" +
      '<p style="margin:12px 0 0;font-size:14px;line-height:1.9">同時接続ユーザー数のピーク：<span class="zs-peaknum">' + esc(z.peakUsers) + "</span></p>" +
      '<dl style="margin:8px 0 0">' + (z.creators || []).map(function (c) {
        return '<div class="zs-creator"><dt>' + esc(c.label) + "</dt><dd>" + nameChipHtml(c.name) + "</dd></div>";
      }).join("") + "</dl>" +
      '<div class="zs-types">' + (z.typeLines || []).map(function (t, i) {
        return '<p style="font-size:14px;line-height:1.9;margin:0' + (i > 0 ? ";margin-top:4px" : "") + '">' + esc(t) + "</p>";
      }).join("") + "</div></div>";
    (z.sections || []).forEach(function (s, si) {
      var body = "";
      if (s.paras || s.items || s.defs) body += zsBlockHtml(s);
      (s.subs || []).forEach(function (sub) {
        body += '<div style="margin-top:20px"><h3 class="wsub-h" style="margin-top:0">' + esc(sub.heading) + "</h3>" + zsBlockHtml(sub) + "</div>";
      });
      html += worldSection("world-zs-" + si, s.heading, body);
    });
    return html;
  }

  /* ---------------- 誓言录タブ ---------------- */
  function worldShiyanHtml() {
    var groups = D.worldShiyan || [];
    if (!groups.length) return '<p class="empty-note">誓言录データがありません。</p>';
    var rowHtml = function (it) {
      return '<li class="shiyan-row">' +
        (it.no != null ? '<span class="shiyan-no">' + esc(it.no) + "</span>" : "") +
        '<span style="flex:1;min-width:0">' + esc(it.text || "") + "</span>" +
        (it.note ? '<span class="tchip">' + esc(it.note) + "</span>" : "") + "</li>";
    };
    var html = '<div class="work-frame wlead"><h2 class="zs-name">老君の誓い' +
      '<span class="zs-namezh">老君发过的誓</span></h2></div>';
    groups.forEach(function (e, gi) {
      var body = "";
      (e.eras || []).forEach(function (sub) {
        body += '<div style="margin-bottom:20px"><h3 class="shiyan-subh">' + esc(sub.label) + "</h3>" +
          '<ul class="shiyan-list">' + (sub.items || []).map(rowHtml).join("") + "</ul></div>";
      });
      if (e.items && e.items.length) {
        body += '<ul class="shiyan-list">' + e.items.map(rowHtml).join("") + "</ul>";
      }
      html += worldSection("world-shiyan-" + gi, e.heading, body);
    });
    return html;
  }

  /* ---------------- 聖地巡礼タブ ---------------- */
  var MAP_PIN_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
  function xunliMapCellHtml(p) {
    var open = !!worldXunliOpen[p.place];
    var kw = encodeURIComponent(p.place || "");
    return '<button type="button" class="xunli-btn" data-xunli="' + esc(p.place || "") + '" aria-expanded="' + String(open) +
      '" aria-label="' + esc(p.place) + "のAmap地図を" + (open ? "閉じる" : "表示") + '">' + MAP_PIN_SVG + (open ? "Amap地図を閉じる" : "Amap地図") + "</button>" +
      (open ? '<div class="xunli-map"><iframe src="https://www.amap.com/ssr/embed/search?keyword=' + kw + '&platform=pc" title="' +
        esc(p.place) + 'のAmap地図" width="300" height="190" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
        '<a href="https://uri.amap.com/search?keyword=' + kw + '&src=lxhdb" target="_blank" rel="noopener">Amapで開く</a></div>' : "");
  }
  function worldXunliHtml() {
    var regions = D.worldXunli || [];
    if (!regions.length) return '<p class="empty-note">聖地巡礼データがありません。</p>';
    // 本体と同じく作品ごとに表を分ける（両地区の場所を作品で集約）
    var order = [], byWork = {};
    regions.forEach(function (r) {
      (r.works || []).forEach(function (w) {
        if (!byWork[w.work]) { byWork[w.work] = { workZh: w.workZh, places: [] }; order.push(w.work); }
        (w.places || []).forEach(function (p) { byWork[w.work].places.push(p); });
      });
    });
    return order.map(function (work, wi) {
      var entry = byWork[work];
      return worldSection("world-xunli-work-" + wi, work + "（" + entry.workZh + "）― 取景地" + entry.places.length + "か所",
        worldTable(["場所", "住所", "地図"], entry.places.map(function (p) {
          return "<tr><td>" + esc(p.scene || "") +
            (p.sceneJp && p.sceneJp !== p.scene ? '<div style="font-size:12px;color:var(--dim)">（' + esc(p.sceneJp) + "）</div>" : "") +
            (p.note ? '<div style="font-size:12px;color:var(--dim);margin-top:4px">' + esc(p.note) + "</div>" : "") + "</td>" +
            '<td><span role="img" aria-label="' + esc(p.country || "") + '">' + esc(p.flag || "") + "</span> " + esc(p.place || "") + "</td>" +
            "<td>" + xunliMapCellHtml(p) + "</td></tr>";
        }).join("")));
    }).join("");
  }

  /* ---------------- スタッフ（本体の StaffView / StaffDetailView を移植） ----------------
     一覧・詳細とも本体（App.tsx）の現行構成そのまま: 一覧は
     検索（氏名・別名・組織・職務・紹介・担当キャラ）で絞った
     集合から組織行を取り分け、5カテゴリ＋組織のタブ、組織
     ごとのフレーム（見出し帯＝組織アイコン＋組織名＋人数、
     行はインデント、所属なしは見出しなし）、HMCH は職務順
     ＋MTJJ ピン留め、声優は担当キャラ数降順。行はアイコン
     （57px丸）＋氏名／役職（・区切り）／担当キャラ、右は
     Weibo・X のアイコンリンクだけ。詳細はプロフィールの
     下に 参加作品（年別マトリックス）／北斗企鹅の投稿
     （北斗企鹅工作室の組織行のみ）／#罗小黑战记的作者们#
     （100×100・翻訳は直接表示、トグルなし）／FanArt／
     投稿（年別）。オーナー専用の追加・編集ボタンは公開版
     には出さない。 */
  var STAFF_TABS = [
    { key: "hmch", label: "HMCH" },
    { key: "studio", label: "スタジオ" },
    { key: "voice", label: "声優" },
    { key: "music", label: "音楽" },
    { key: "other", label: "other" },
    { key: "org", label: "組織" }
  ];
  /* 組織ではなく分類ラベルの org 値（本体の STAFF_LABEL_ORGS） */
  var STAFF_LABEL_ORGS = { "声優": 1, "音": 1 };
  /* 本体の orgIconFor と同じ: 組織のオーナー提供ロゴ */
  function orgIconFor(name) {
    return (D.orgIcons || {})[name] || null;
  }
  /* 本体の SocialIconLinks と同じ: URL のあるリンクだけを
     32px の丸ボタン（ブランドグリフ、判定できなければ
     Globe）で並べる */
  function socialIconLinks(links) {
    var items = links.filter(function (l) { return !!l.url; });
    if (!items.length) return "";
    return '<span class="sns-row">' + items.map(function (l) {
      var glyph = brandIconForUrl(l.url);
      return '<a class="sns-link" href="' + esc(l.url) + '" target="_blank" rel="noreferrer" title="' +
        esc(l.label) + '" aria-label="' + esc(l.label) + '">' + brandGlyphSvg(glyph, 14) + "</a>";
    }).join("") + "</span>";
  }
  /* 本体 listStaff の voiceCharacters と同じ: 声優関係
     （character_voices）のうち staffId がこの行を指すもの
     から、キャラクター行の主名（名の第1部）をキャラ No.
     順（同順位は名前順）に重複なく並べたもの */
  var voiceCharsCache = {};
  function voiceCharactersOf(s) {
    if (voiceCharsCache[s.id]) return voiceCharsCache[s.id];
    var seen = {}, arr = [];
    voices.forEach(function (v) {
      if (!v.staffId || v.staffId !== s.id) return;
      var c = charById[v.characterId];
      if (!c) return;
      var primary = String(c.name || "").split(/[,，]/)[0].trim();
      if (!primary || seen[primary]) return;
      seen[primary] = true;
      arr.push({ name: primary, no: c.no });
    });
    arr.sort(function (a, b) {
      var na = a.no == null ? Number.MAX_SAFE_INTEGER : a.no;
      var nb = b.no == null ? Number.MAX_SAFE_INTEGER : b.no;
      return na - nb || a.name.localeCompare(b.name, "ja");
    });
    var out = arr.map(function (x) { return x.name; });
    voiceCharsCache[s.id] = out;
    return out;
  }
  /* 本体の StaffRowView と同じ行: アイコン＋氏名／役職／
     担当キャラが詳細へのリンク、右に Weibo・X のみ */
  function staffRowHtml(s, iconOverride) {
    var av = iconOverride !== undefined ? iconOverride : staffAvatar(s);
    var vc = voiceCharactersOf(s);
    return '<li class="srow">' +
      '<a class="srow-main" href="#/staff/' + encodeURIComponent(s.id) + '" aria-label="' + esc(s.name) + 'の詳細を見る">' +
      (av ? imgTag(av, s.name, "srow-ava", "srow-ava-glyph") : '<span class="srow-ava-glyph" aria-hidden="true">' + esc(glyphChar(s.name)) + "</span>") +
      '<span class="srow-texts"><span class="sname">' + esc(s.name) + "</span>" +
      (s.roles && s.roles.length ? '<span class="srole">' + esc(s.roles.join("・")) + "</span>" : "") +
      (vc.length ? '<span class="srole">担当キャラ：' + esc(vc.join(" / ")) + "</span>" : "") +
      "</span></a>" +
      socialIconLinks([
        { label: "Weibo", url: s.weiboUrl, icon: BRAND_ICONS.weibo },
        { label: "X (Twitter)", url: s.twitterUrl, icon: BRAND_ICONS.x }
      ]) + "</li>";
  }
  function renderStaff(app) {
    var html = topBack() + sectionTitle("スタッフ一覧");
    html += '<div class="list-search"><input id="staff-q" type="search" placeholder="氏名・別名・組織・職務で検索" aria-label="スタッフを検索"></div>';
    html += '<p class="count-note" id="staff-count"></p><div id="staff-tabs"></div><div id="staff-body"></div>';
    app.innerHTML = html;
    var input = app.querySelector("#staff-q");
    var tabsHost = app.querySelector("#staff-tabs");
    var body = app.querySelector("#staff-body");
    var count = app.querySelector("#staff-count");
    var cur = "hmch";
    var byName = function (a, b) { return a.name.localeCompare(b.name, "ja"); };
    var draw = function () {
      var q = input.value.trim().toLowerCase();
      // 本体 listStaff の検索と同じ対象への部分一致
      var filtered = staff.filter(function (s) {
        if (!q) return true;
        var fields = [s.name, s.alias || "", s.org || "", s.intro || "", s.chara || ""];
        for (var i = 0; i < fields.length; i++) {
          if (String(fields[i]).toLowerCase().indexOf(q) >= 0) return true;
        }
        return (s.roles || []).some(function (r) {
          return String(r).toLowerCase().indexOf(q) >= 0;
        });
      });
      // 組織行の判定は本体と同じく、絞られた集合に対して行う
      var orgValues = {};
      filtered.forEach(function (s) {
        var o = String(s.org || "").trim();
        if (o) orgValues[o] = true;
      });
      var orgRows = filtered.filter(function (s) { return isOrgRow(s, orgValues); }).sort(byName);
      var orgIds = {};
      orgRows.forEach(function (s) { orgIds[s.id] = true; });
      var people = filtered.filter(function (s) { return !orgIds[s.id]; });
      var byTab = { hmch: [], studio: [], voice: [], music: [], other: [] };
      people.forEach(function (s) { byTab[staffTabOf(s)].push(s); });
      count.textContent = people.length + "人";
      tabsHost.innerHTML = segBar(STAFF_TABS.map(function (t) {
        var n = t.key === "org" ? orgRows.length : byTab[t.key].length;
        return { key: t.key, label: t.label + "（" + n + "）" };
      }), cur, "カテゴリ別のタブ", "data-stab");
      bindSegBar(tabsHost, "data-stab", function (k) { cur = k; draw(); });
      if (cur === "org") {
        body.innerHTML = orgRows.length
          ? '<ul class="staff-list-frame">' + orgRows.map(function (s) {
              return staffRowHtml(s, orgIconFor(s.name) || staffAvatar(s));
            }).join("") + "</ul>"
          : '<p class="empty-note">条件に合う組織がありません。</p>';
        fixImages(body);
        return;
      }
      var members = byTab[cur];
      if (!members.length) {
        body.innerHTML = '<p class="empty-note">条件に合うスタッフがありません。</p>';
        return;
      }
      var isMtjj = function (s) {
        return staffSpellings(s).some(function (sp) {
          return sp === "mtjj" || sp === "木头" || sp === "木頭";
        });
      };
      var pinFirst = function (list, pred) {
        var pinned = list.filter(pred);
        if (!pinned.length) return list;
        return pinned.concat(list.filter(function (s) { return !pred(s); }));
      };
      var groups = [];
      if (cur === "hmch") {
        // HMCH タブは本体と同じく職務順（監督・執行監督・
        // 絵コンテ・原画→その他は職務名順・職務なしは最後）
        var hmchRoleRank = function (role) {
          var r = String(role || "").trim();
          if (r === "監督" || r === "导演") return 0;
          if (r === "執行監督" || r === "执行导演" || r === "执行監督") return 1;
          if (r === "絵コンテ" || r === "分镜" || r === "分鏡") return 2;
          if (r === "原画") return 3;
          return 4;
        };
        var firstRole = function (s) { return String((s.roles || [])[0] || "").trim(); };
        var sorted = members.slice().sort(function (a, b) {
          var ra = hmchRoleRank(firstRole(a)), rb = hmchRoleRank(firstRole(b));
          if (ra !== rb) return ra - rb;
          if (ra === 4) {
            var ka = firstRole(a) === "" ? "\uffff" : firstRole(a);
            var kb = firstRole(b) === "" ? "\uffff" : firstRole(b);
            var byRole = ka.localeCompare(kb, "ja");
            if (byRole !== 0) return byRole;
          }
          return byName(a, b);
        });
        groups.push({ name: "HMCH", members: pinFirst(sorted, isMtjj) });
      } else {
        var byKey = {}, unaffiliated = [];
        members.forEach(function (s) {
          var o = String(s.org || "").trim();
          var k = (!o || STAFF_LABEL_ORGS[o]) ? null : o;
          if (k === null) unaffiliated.push(s);
          else (byKey[k] || (byKey[k] = [])).push(s);
        });
        var groupKeys = Object.keys(byKey).sort(function (a, b) {
          if (cur === "voice") {
            var pa = a === "北斗企鹅" ? 0 : 1, pb = b === "北斗企鹅" ? 0 : 1;
            if (pa !== pb) return pa - pb;
          }
          return a.localeCompare(b, "ja");
        });
        // 声優タブは本体と同じく担当キャラ数の降順（同数は名前順）
        var memberOrder = cur === "voice"
          ? function (a, b) {
              return voiceCharactersOf(b).length - voiceCharactersOf(a).length || byName(a, b);
            }
          : byName;
        groupKeys.forEach(function (k) {
          var ms = byKey[k].slice().sort(memberOrder);
          if (cur === "voice" && k === "北斗企鹅") {
            ms = pinFirst(ms, function (s) { return s.name === "山新"; });
          }
          ms = pinFirst(ms, isMtjj);
          groups.push({ name: k, members: ms });
        });
        if (unaffiliated.length) {
          groups.push({
            name: null,
            members: pinFirst(unaffiliated.slice().sort(memberOrder), isMtjj)
          });
        }
      }
      var frameHtml = function (g) {
        var head = "";
        if (g.name !== null) {
          var orgRow = null;
          for (var i = 0; i < filtered.length; i++) {
            var cand = filtered[i];
            if (isOrgRow(cand, orgValues) &&
                (cand.name === g.name || cand.name === g.name + "工作室")) { orgRow = cand; break; }
          }
          var icon = orgIconFor(g.name) || (orgRow ? staffAvatar(orgRow) : null);
          var iconHtml = icon
            ? imgTag(icon, g.name, "sfh-ava", "sfh-ava-glyph")
            : '<span class="sfh-ava-glyph" aria-hidden="true">' + esc(glyphChar(g.name)) + "</span>";
          var nameHtml = orgRow
            ? '<a class="sfh-link" href="#/staff/' + encodeURIComponent(orgRow.id) + '" aria-label="' + esc(g.name) + 'の組織詳細を開く">' + iconHtml + '<span class="sfh-name">' + esc(g.name) + "</span></a>"
            : iconHtml + '<span class="sfh-name">' + esc(g.name) + "</span>";
          head = '<h3 class="staff-frame-head">' + nameHtml +
            '<span class="sfh-count">' + g.members.length + "人</span></h3>";
        }
        return '<section class="staff-frame' + (g.name === null ? " no-head" : "") + '">' + head +
          '<ul class="staff-list' + (g.name !== null ? " indented" : "") + '">' +
          g.members.map(function (s) { return staffRowHtml(s); }).join("") + "</ul></section>";
      };
      body.innerHTML = '<div class="staff-frames">' + groups.map(frameHtml).join("") + "</div>" +
        (cur === "other"
          ? '<p class="other-note">HMCH・スタジオ・声優・音楽のどのカテゴリにも当てはまらないスタッフです（所属がデータに登録されていない個人や、配音スタジオの制作スタッフなど）。</p>'
          : "");
      fixImages(body);
    };
    input.addEventListener("input", draw);
    draw();
  }

  /* 本体の tvEpisodeNumberOfTitle と同じ */
  function tvEpisodeNoOfTitle(title) {
    var m = /第\s*(\d+(?:\.\d+)?)\s*[集话話回]/.exec(String(title || "")) ||
      /^(\d+(?:\.\d+)?)\s*話/.exec(String(title || "")) ||
      /^(\d+(?:\.\d+)?)$/.exec(String(title || "").trim());
    if (!m || m[1] == null) return null;
    var n = Number(m[1]);
    return isFinite(n) ? n : null;
  }
  /* 本体 actions.ts の CREDIT_NAME_LINKS（クレジットの
     短いペンネーム→スタッフ行の名前の橋渡し） */
  var CREDIT_NAME_LINKS = {
    "阿根": "阿根战记",
    "顾杰": "顾杰201604",
    "大爽": "hi大爽",
    "毛毛": "爆炒毛毛",
    "小鳄鱼": "伤心小鳄鱼",
    "波波": "波波丨枭枭波",
    "硫酸": "硫酸llllll",
    "柚子": "食肉柚子",
    "基尔": "反义侠基尔",
    "蓝白": "御坂的蓝白",
    "薄荷映像": "薄荷映像mint_iso",
    "池年": "池年年年吃年年",
    "大程": "大程打铁",
    "鸵逼": "驼逼",
    // Episodes 41 / 42 glyph variants whose ending-credit doodle
    // icon is identical to the ep46 credit's icon for the same
    // person (verified on the screenshots): the credit is stored
    // as printed, the link goes to the existing staff row.
    "叁拾": "参拾",
    "嫲嫲": "嬷嬷",
    "阿昼": "阿显",
    "西镜": "西珑",
    "西琥": "西珑",
    // Ep42's ending-song credit prints just 薄荷 for the entity
    // ep46 credited as 薄荷映像 (identical doodle icon).
    "薄荷": "薄荷映像mint_iso",
    // Episodes 19 / 20 print the 山新 group's credit as 山新们
    // (the plural drawing of 山新's characters); the staff row
    // is 山新.
    "山新们": "山新",
    // 劇場版1's ED prints the director credit as MTJJ木头; the
    // staff row is MTJJ (alias 木头）.
    "MTJJ木头": "MTJJ",
    // Owner-confirmed identities (2026-12-14): the credits'
    // bare 车 is 车车 (whose account name is 我嘞个车-, merged
    // into the 车车 row by mergeStaffIdentitiesCore), and the
    // credits' 钱袋 is 千代岁安 (kept as her alias by the same
    // merge record).
    "车": "车车",
    "钱袋": "千代岁安",
    // The Japanese-dub TV ending's 美術協力 credit (the owner's
    // list, 2026-12-15) spells the background artist 吕忆峰; the
    // staff row carries the movie-1 ending credits' spelling
    // 吕屹峰 — the same person (the Cat.1–Cat.3 cards in the same
    // ending video credit him with 背景）.
    "吕忆峰": "吕屹峰",
    // The ending's 録音スタジオ credit names the recording studio
    // in full; the staff row is the company itself.
    "グロービジョン 信濃町スタジオ": "グロービジョン",
    // The ending's 公式サイト制作 credit prints the company as
    // "Kirksville co.,ltd." — staffAuthorKeys splits names on
    // commas, so the full printed form is never a key; the part
    // before the comma is, and it identifies the same row.
    "Kirksville co.,ltd.": "Kirksville co.",
    // Owner-confirmed identities from the 劇場版2 配音表 post of
    // 2025-07-29 (https://www.sina.cn/news/detail/5193890657469791.html,
    // confirmed by the owner on 2026-12-18): the chart prints
    // 「空空：孙一鸣@茗以SUN」 and 「大志/小绿：粟大伟@盒装五花肉」 —
    // the name before the @ is the person, the part after it is
    // their Weibo account name. So 茗以SUN (and Bangumi's short
    // 茗以） is 孙一鸣, and 盒装五花肉 is 粟大伟； both account
    // names are also recorded as aliases on the staff rows by
    // confirmMovie2VoiceIdentitiesCore (staff_merges meta), and
    // these links keep the resolution working even for a credit
    // or post that still prints the account name.
    "茗以SUN": "孙一鸣",
    "茗以": "孙一鸣",
    "盒装五花肉": "粟大伟",
    // 劇場版2's scroll credits print the screenwriter credit as
    // 風息 (2026-12-19 reading); the staff row is 风息神泪.
    "风息": "风息神泪",
    // The 劇場版2 Japanese-version credits (2026-12-19 reading,
    // BV1SQsg6yE4q) print three names without the space / glyph
    // variant the Japanese-dub TV ending's staff rows carry:
    // 西部育 (TV row: 西部 育）, 高須秋 (TV row: 高須 秋） and
    // 松崎由美子 (TV row: 松﨑由美子） — the same people.
    "西部育": "西部 育",
    "高須秋": "高須 秋",
    "松崎由美子": "松﨑由美子",
  };
  /* 本体の staffLinkMap と同じクレジット名→スタッフ解決
     （氏名・別名の各部＋CREDIT_NAME_LINKS の橋渡し） */
  var staffLinkIndex = null;
  function staffLinkId(name) {
    if (!staffLinkIndex) {
      staffLinkIndex = {};
      var byKey = {};
      staff.forEach(function (s) {
        [s.name, s.alias || ""].forEach(function (v) {
          String(v).split(/[/、,，]/).forEach(function (part) {
            var k = normalizeAuthorKey(part);
            if (k && !byKey[k]) byKey[k] = s.id;
          });
        });
      });
      Object.keys(CREDIT_NAME_LINKS).forEach(function (creditKey) {
        var target = staffIndexByName()[normalizeAuthorKey(CREDIT_NAME_LINKS[creditKey])];
        if (target) byKey[normalizeAuthorKey(creditKey)] = target.id;
      });
      staffLinkIndex = byKey;
    }
    if (!name) return null;
    return staffLinkIndex[normalizeAuthorKey(name)] || null;
  }
  /* 本体の getStaffCreditWorks と同じ: このスタッフが
     クレジットされた公式コンテンツ作品を、TV は話数で・
     他はタイトルでまとめ（役職は重複なく合算）、年は同じ
     作品の全行の最古の投稿日から取り、画像は作品の行全体
     から（Muse 側コピーが優先）拾って投稿者の表示ゲートを
     通す。年降順→投稿日昇順→タイトル順 */
  function staffCreditWorks(s) {
    var workKeyOf = function (title, types) {
      var work = (types.indexOf("TVアニメ版") >= 0 || types.indexOf("Anime") >= 0 || types.indexOf("TV") >= 0)
        ? "tv"
        : types.indexOf("蓝溪镇") >= 0 ? "lanxi" : "material";
      var num = work === "tv" ? tvEpisodeNoOfTitle(title) : null;
      return {
        work: work,
        key: work === "tv" && num != null ? "tv:" + num : work + ":" + String(title).trim()
      };
    };
    var earliest = {};
    materials.forEach(function (m) {
      if (!m.postedAt) return;
      var k = workKeyOf(m.title, m.types).key;
      if (!earliest[k] || m.postedAt < earliest[k]) earliest[k] = m.postedAt;
    });
    var groups = {}, order = [];
    materials.forEach(function (m) {
      var credits = m.credits || [];
      if (!credits.length) return;
      var mine = credits.filter(function (cr) {
        return (cr.staffId || staffLinkId(cr.name)) === s.id;
      });
      if (!mine.length) return;
      var wk = workKeyOf(m.title, m.types);
      var roles = [];
      mine.forEach(function (cr) {
        if (!roles.some(function (r) { return r.role === cr.role; })) {
          roles.push({ role: cr.role, roleJp: cr.roleJp != null ? cr.roleJp : null });
        }
      });
      // 書き出しデータでは Muse 側コピーは assets/img/ の
      // 相対パスとして imageUrl に載る（本体の imageBlobKey
      // 相当）。リモート URL は本体の imageUrl 相当
      var isBlob = !!m.imageUrl && String(m.imageUrl).indexOf("assets/img/") === 0;
      var rowBlob = isBlob ? m.imageUrl : null;
      var rowUrl = isBlob ? null : (m.imageUrl || null);
      var g = groups[wk.key];
      if (!g) {
        groups[wk.key] = {
          work: wk.work, rep: m, roles: roles,
          blob: rowBlob, url: rowUrl, imageAuthor: m.author,
          imageTypes: m.types || []
        };
        order.push(wk.key);
        return;
      }
      g = groups[wk.key];
      roles.forEach(function (r) {
        if (!g.roles.some(function (x) { return x.role === r.role; })) g.roles.push(r);
      });
      if (!g.blob && rowBlob) {
        g.blob = rowBlob;
        g.imageAuthor = m.author;
        g.imageTypes = m.types || [];
        if (rowUrl) g.url = rowUrl;
      }
      if (!g.url && rowUrl) {
        g.url = rowUrl;
        if (!g.blob) {
          g.imageAuthor = m.author;
          g.imageTypes = m.types || [];
        }
      }
      // 代表行は本体と同じく Chara が最多→最古の投稿日
      var repChara = (g.rep.charaNames || []).length;
      var myChara = (m.charaNames || []).length;
      if (myChara > repChara ||
          (myChara === repChara && (m.postedAt || "9999") < (g.rep.postedAt || "9999"))) {
        g.rep = m;
      }
    });
    var works = order.map(function (k) {
      var g = groups[k];
      var postedAt = earliest[k] || g.rep.postedAt || null;
      var year = postedAt ? Number(String(postedAt).slice(0, 4)) : null;
      if (year != null && !isFinite(year)) year = null;
      var allowed = materialImageAllowed({ author: g.imageAuthor, types: g.imageTypes || [] });
      return {
        id: g.rep.id,
        title: g.rep.title,
        work: g.work,
        year: year,
        postedAt: postedAt,
        image: allowed ? (g.blob || g.url || null) : null,
        roles: g.roles
      };
    });
    works.sort(function (a, b) {
      var ya = a.year || 0, yb = b.year || 0;
      if (ya !== yb) return yb - ya;
      var pa = a.postedAt || "", pb = b.postedAt || "";
      if (pa !== pb) return pa < pb ? -1 : 1;
      return String(a.title).localeCompare(String(b.title));
    });
    return works;
  }
  /* 本体の listMaterials（author 指定）と同じ: 投稿者
     （author）が、このスタッフの氏名・別名（全体と各部）の
     いずれかに完全一致する資料。並びは書き出し順（投稿日
     降順・タイトル順）＝本体の既定順と同じ */
  function staffOwnPosts(s) {
    var spellings = {};
    staff.forEach(function (x) {
      if (x.name === s.name || (x.alias && x.alias === s.name)) {
        spellings[x.name] = true;
        if (x.alias) {
          spellings[x.alias] = true;
          String(x.alias).split(/[/、,，]/).forEach(function (p) {
            var t = p.trim();
            if (t) spellings[t] = true;
          });
        }
      }
    });
    spellings[s.name] = true;
    return materials.filter(function (m) { return !!spellings[m.author]; });
  }
  /* 本体の StaffDetailView の作者们抽出と同じ: Type が
     罗小黑战记的作者们 の投稿から、この人の紹介投稿を
     （タイトル／スタッフ欄／@メンションで判定し、他の人の
     タイトルで名指しされた投稿は奪わない）、Weibo URL
     （無ければ id）で重複を除いて集める */
  function staffAuthorsPosts(s) {
    var seen = {}, out = [];
    materials.forEach(function (m) {
      if (m.types.indexOf("罗小黑战记的作者们") < 0) return;
      var claimedByOther = staff.some(function (x) {
        return x.id !== s.id && authorsNameMatches(m, x);
      });
      if (!authorsPostAbout(m, s, claimedByOther)) return;
      var key = m.weiboUrl || m.id;
      if (seen[key]) return;
      seen[key] = true;
      out.push(m);
    });
    return out;
  }
  /* 本体の getBeidouPosts と同じ: author が 北斗企鹅 の資料を
     投稿日昇順に並べ、調査データ（D.beidouPosts）の分類・
     紹介声優・作品タブ・話リンクを付け、Chara はキャラクター
     行へ解決する。調査に無い投稿は「そのほか」 */
  var BEIDOU_GROUP_ORDER = [
    { key: "va", label: "声優紹介シリーズ「#罗小黑战记的配音演员们#」" },
    { key: "tv", label: "TVアニメ各話の配音組" },
    { key: "movie2", label: "劇場版2のキャスト紹介" },
    { key: "birthday", label: "誕生日投稿で紹介された役" },
    { key: "other", label: "そのほかの投稿" }
  ];
  var BEIDOU_WORK_LABEL = { movie1: "劇場版1", tv: "TVアニメ版", movie2: "劇場版2" };
  function beidouPosts() {
    var survey = {};
    (D.beidouPosts || []).forEach(function (p) { survey[p.id] = p; });
    return materials.filter(function (m) { return m.author === "北斗企鹅"; })
      .slice()
      .sort(function (a, b) {
        var pa = a.postedAt || "", pb = b.postedAt || "";
        return pa < pb ? -1 : pa > pb ? 1 : 0;
      })
      .map(function (m) {
        var sv = survey[m.id] || null;
        var seen = {}, chars = [];
        (m.charaNames || []).forEach(function (n) {
          var c = charByName[n];
          if (!c || seen[c.id]) return;
          seen[c.id] = true;
          chars.push({
            id: c.id,
            name: String(c.name || "").split(/[,，]/)[0].trim(),
            nameJp: c.nameJp || null
          });
        });
        return {
          m: m,
          group: sv ? sv.group : "other",
          vaName: sv ? sv.vaName : null,
          vaStaffId: sv && sv.vaName ? staffLinkId(sv.vaName) : null,
          workTabs: sv ? (sv.workTabs || []) : [],
          episode: sv && sv.episodeId != null && sv.episodeNo != null && sv.episodeTitle != null
            ? { id: sv.episodeId, no: sv.episodeNo, title: sv.episodeTitle }
            : null,
          characters: chars
        };
      });
  }
  function beidouRowHtml(p) {
    var m = p.m;
    var title = cleanXTitle(m.title);
    var img = gatedImageUrl(m);
    var chips = "";
    p.characters.forEach(function (c) {
      chips += '<a class="bd-chip" href="#/character/' + encodeURIComponent(c.id) + '" aria-label="キャラクター ' + esc(charDisplayName(c)) + 'の詳細を開く">' +
        esc(maskHiddenNames(charDisplayName(c))) + (c.nameJp && c.nameJp !== charDisplayName(c) ? "（" + esc(maskHiddenNames(c.nameJp)) + "）" : "") + "</a>";
    });
    if (p.episode) {
      // 静的版に各話専用ページは無いため、本体の話ページに
      // 相当する位置として、その話の資料ページへリンクする
      chips += '<a class="bd-chip" href="#/material/' + encodeURIComponent(p.episode.id) + '" aria-label="TVアニメ版 第' + p.episode.no + "話「" + esc(p.episode.title) + '」を開く">TVアニメ版 第' + p.episode.no + "話「" + esc(p.episode.title) + "」</a>";
    }
    p.workTabs.filter(function (t) { return !(t === "tv" && p.episode); }).forEach(function (t) {
      chips += '<a class="bd-chip" href="#/materials?tab=' + t + '" aria-label="' + BEIDOU_WORK_LABEL[t] + 'のページを開く">' + BEIDOU_WORK_LABEL[t] + "</a>";
    });
    if (p.vaName != null) {
      chips += p.vaStaffId
        ? '<a class="bd-chip" href="#/staff/' + encodeURIComponent(p.vaStaffId) + '" aria-label="声優 ' + esc(p.vaName) + 'のスタッフ詳細を開く">声優：' + esc(p.vaName) + "</a>"
        : '<span class="bd-chip">声優：' + esc(p.vaName) + "</span>";
    }
    return '<li class="bd-row">' +
      '<a class="bd-thumb" href="#/material/' + encodeURIComponent(m.id) + '" aria-label="' + esc(title) + 'の詳細を開く">' +
      (img ? imgTag(img, title, "", "bd-glyph") : '<span class="bd-glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>") + "</a>" +
      '<div class="bd-body">' +
      '<a class="bd-title" href="#/material/' + encodeURIComponent(m.id) + '">' + esc(title) + "</a>" +
      (m.postedAt ? '<p class="bd-date">' + esc(m.postedAt) + "</p>" : "") +
      (m.textNote ? '<details class="bd-details"><summary>テキストを表示</summary><p class="bd-text">' + esc(m.textNote) + "</p></details>" : "") +
      (chips ? '<p class="bd-chips">' + chips + "</p>" : "") +
      "</div></li>";
  }
  function beidouSectionHtml() {
    var posts = beidouPosts();
    if (!posts.length) return "";
    var html = sectionTitle("北斗企鹅の投稿", posts.length + "件");
    BEIDOU_GROUP_ORDER.forEach(function (g) {
      var items = posts.filter(function (p) { return p.group === g.key; });
      if (!items.length) return;
      html += '<div class="bd-group"><h3 class="bd-group-title">' + esc(g.label) +
        '<span class="bd-count">' + items.length + "件</span></h3>" +
        '<ul class="bd-list">' + items.map(beidouRowHtml).join("") + "</ul></div>";
    });
    return html;
  }
  /* スタッフ詳細のタイル（本体の MaterialCard と同じ帯付き
     サムネイル。画像は本体の表示ゲートを通したもの） */
  function staffTile(m) {
    var title = cleanXTitle(m.title);
    var img = gatedImageUrl(m);
    return '<a class="mat-tile" href="#/material/' + encodeURIComponent(m.id) + '" aria-label="資料 ' + esc(title) + ' のページを開く">' +
      (img ? imgTag(img, title, "", "glyph") : '<span class="glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>") +
      '<span class="band">' + esc(title) + "</span></a>";
  }
  /* ---------------- MTJJ 長文タブ（本体 MtjjLongformTab の
     移植、2027-01-02） ----------------
     本体の MTJJ スタッフ詳細は 参加作品／長文／投稿 の3タブに
     分かれ、長文タブは「日付だけの左メニュー＋選択した項目の
     詳細」で構成される。静的版のスタッフ詳細にはタブ自体が
     無く、長文タブの内容が丸ごと欠けていた（オーナー指摘
     2027-01-01「githubにスタッフ＞MTJJの詳細ページの構造が
     反映されていない」）。項目の選定・並びは本体そのまま:
     日付のある local-changtu-* 投稿、2019-09-15 と 2019-11-06
     の2枠は「映画後」の発表形式（mtjjTabHtml。2019-09-15 の
     中身はオーナー指示で 2019-11-06 と同じ映画後）、
     长图回应「众生之门篇」は参照日 2021-04-25 の枠、
     学前篇Q&A と《造孽あ集》①・②・③・④は Q&A セッション表
     （④はオーナー指示、2027-01-02「《造孽あ集》④も長文に
     する」で追加。同日、長文タブに載る資料は Type に
     「長文」を持つことも定められた）。
     テキストの分割は本体 parseZaonieQaText と同じ規則で、
     書き出しデータの全文テキストから行う（サーバー導出は
     追加しない）。 */
  function parseZaonieQaText(text) {
    var empty = { heading: null, asker: null, question: null, answerer: null, answer: null };
    if (!text) return empty;
    var hm = /^【([^】]{1,80})】/m.exec(text);
    var heading = hm ? hm[1] : null;
    var qm = /Q（([^）]*)）：/.exec(text);
    if (!qm) return { heading: heading, asker: null, question: null, answerer: null, answer: null };
    var asker = (qm[1] || "").trim() || null;
    var rest = text.slice(qm.index + qm[0].length);
    var am = /\nA（([^）]*)）：/.exec(rest);
    if (!am) return { heading: heading, asker: asker, question: rest.trim() || null, answerer: null, answer: null };
    return {
      heading: heading,
      asker: asker,
      question: rest.slice(0, am.index).trim() || null,
      answerer: (am[1] || "").trim() || null,
      answer: rest.slice(am.index + am[0].length).trim() || null
    };
  }
  function mtjjQaRowFromTexts(key, textNote, translation) {
    var orig = parseZaonieQaText(textNote);
    var tran = parseZaonieQaText(translation);
    var heading = orig.heading != null ? orig.heading
      : (tran.heading != null ? tran.heading.replace(/\s*の翻訳$/, "") : null);
    var num = heading ? /Q&A\s*(\d+)/.exec(heading) : null;
    return {
      key: key,
      no: num ? num[1] : (heading === "コメント欄のQ&A" ? "コメント欄" : (heading || "")),
      qJp: tran.question,
      aJp: tran.answer,
      qOrig: orig.question,
      aOrig: orig.answer,
      asker: orig.asker != null ? orig.asker : tran.asker,
      answerer: orig.answerer != null ? orig.answerer : tran.answerer
    };
  }
  function splitNumberedQa(text, marker) {
    var out = {};
    if (!text) return out;
    var parts = String(text).split(marker);
    for (var i = 1; i < parts.length; i += 2) {
      var n = Number(parts[i]);
      if (isFinite(n)) out[n] = (parts[i + 1] || "").trim();
    }
    return out;
  }
  /* 本体の MtjjQaTable と同じ: No／Q（日本語）／A（日本語）の
     3列で、行クリックで原文（Q・A の中国語）をその下に開く */
  function mtjjQaTableHtml(rows) {
    if (!rows.length) return '<p class="lf-empty">Q&Aはまだ登録されていません。</p>';
    var h = '<div class="lf-qa-wrap"><table class="lf-qa"><thead><tr>' +
      '<th class="lf-qa-no">No</th><th class="lf-qa-q">Q</th><th>A</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr class="lf-qa-row" data-lf-qa="' + esc(r.key) + '" aria-expanded="false" title="クリックで原文を表示">' +
        '<td class="lf-qa-no">' + esc(r.no) + "</td>" +
        "<td>" + (r.qJp ? esc(r.qJp) : "—") + "</td>" +
        "<td>" + (r.aJp ? esc(r.aJp) : "—") + "</td></tr>";
      h += '<tr class="lf-qa-orig" data-lf-qa-orig="' + esc(r.key) + '" hidden><td colspan="3">' +
        '<p class="lf-label">' + esc(t("原文")) + '</p>' +
        (r.qOrig ? '<p class="lf-qa-text"><span class="lf-qa-who">Q' + (r.asker ? "（" + esc(r.asker) + "）" : "") + "：</span>" + esc(r.qOrig) + "</p>" : "") +
        (r.aOrig ? '<p class="lf-qa-text"><span class="lf-qa-who">A' + (r.answerer ? "（" + esc(r.answerer) + "）" : "") + "：</span>" + esc(r.aOrig) + "</p>" : "") +
        (!r.qOrig && !r.aOrig ? '<p class="lf-qa-text" style="color:var(--dim)">原文は登録されていません。</p>' : "") +
        "</td></tr>";
    });
    return h + "</tbody></table></div>";
  }
  function mtjjQaSessionHtml(title, postedAt, rows) {
    return '<section aria-label="' + esc(title) + '"><h3 class="lf-sec-title">' + esc(title) +
      (postedAt ? '<span class="lf-sec-meta">' + esc(fmtDateJp(postedAt)) + "</span>" : "") +
      '<span class="lf-sec-meta">' + rows.length + "件</span></h3>" +
      mtjjQaTableHtml(rows) + "</section>";
  }
  function mtjjZaonieHtml(entry) {
    var pm = /^local-mtjj-qa-zaonie\d+-/.exec(entry.anchor.id);
    var prefix = pm ? pm[0] : entry.anchor.id;
    var items = materials.filter(function (m) { return m.id.indexOf(prefix) === 0; });
    var orderOf = function (m) {
      var mm = /-(\d+)$/.exec(m.id);
      if (mm) return Number(mm[1]);
      if (/-c\d+$/.test(m.id)) return 9000;
      return 9999;
    };
    items.sort(function (a, b) { return orderOf(a) - orderOf(b); });
    var rows = items.map(function (m) { return mtjjQaRowFromTexts(m.id, m.textNote, m.translation); });
    return mtjjQaSessionHtml(cleanXTitle(entry.anchor.title), entry.anchor.postedAt, rows);
  }
  function mtjjXueqianHtml(record) {
    var origBlocks = splitNumberedQa(record.textNote, /【Q&A (\d+)】/);
    var tranBlocks = splitNumberedQa(record.translation, /【Q&A (\d+) の翻訳】/);
    var seen = {}, nums = [];
    Object.keys(origBlocks).concat(Object.keys(tranBlocks)).forEach(function (k) {
      if (!seen[k]) { seen[k] = 1; nums.push(Number(k)); }
    });
    nums.sort(function (a, b) { return a - b; });
    var rows = nums.map(function (n) {
      return mtjjQaRowFromTexts(
        "xueqian-" + n,
        origBlocks[n] != null ? "【Q&A " + n + "】\n" + origBlocks[n] : null,
        tranBlocks[n] != null ? "【Q&A " + n + " の翻訳】\n" + tranBlocks[n] : null
      );
    });
    return mtjjQaSessionHtml(cleanXTitle(record.title), record.postedAt, rows);
  }
  /* 本体の MtjjLongformMaterialDetail と同じ: タイトル＋日付、
     長文の画像を全体表示し、原文／翻訳を白枠ボックスで対に
     置く（資料詳細の BilingualTextBoxes と同じ体裁） */
  function bilingualBoxesHtml(original, translation) {
    if (!original && !translation) return "";
    var h = '<div class="tp-boxes' + (original && translation ? " two" : "") + '" style="margin-top:20px">';
    if (original) h += '<div class="white-box tp-box"><h3 class="lf-label">' + esc(t("原文")) + '</h3>' + materialTextHtml(original) + "</div>";
    if (translation) h += '<div class="white-box tp-box"><h3 class="lf-label">' + esc(t("翻訳")) + '</h3>' + materialTextHtml(translation) + "</div>";
    return h + "</div>";
  }
  function mtjjLongformMaterialHtml(m) {
    var title = cleanXTitle(m.title);
    var h = '<section aria-label="' + esc(title) + '"><h3 class="lf-sec-title">' + esc(title) +
      (m.postedAt ? '<span class="lf-sec-meta">' + esc(fmtDateJp(m.postedAt)) + "</span>" : "") + "</h3>";
    var imgs = [];
    var first = gatedImageUrl(m);
    if (first) imgs.push(first);
    (m.extraImages || []).forEach(function (src) { imgs.push(src); });
    if (imgs.length) {
      /* 画像は小さく（詳細ペイン幅の1/3、横並び）。本体
         MtjjLongformMaterialDetail と同じオーナー仕様、
         2027-01-02。 */
      h += '<div class="lf-imgs">' + imgs.map(function (src) {
        return '<img class="lf-img" data-zoom src="' + esc(src) + '" alt="' + esc(title) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">';
      }).join("") + "</div>";
    }
    h += bilingualBoxesHtml(m.textNote, m.translation);
    return h + "</section>";
  }
  function mtjjLongformEntries(posts) {
    var byIdL = {};
    posts.forEach(function (m) { byIdL[m.id] = m; });
    var entries = [];
    posts.forEach(function (m) {
      if (/^local-changtu-\d{4}-\d{2}-\d{2}$/.test(m.id) && m.postedAt)
        entries.push({ key: m.id, date: m.postedAt, kind: "material", m: m });
    });
    entries.push({ key: "changtu-2019-09-15", date: "2019-09-15", kind: "eigago" });
    entries.push({ key: "eigago-2019-11-06", date: "2019-11-06", kind: "eigago" });
    var zhongsheng = byIdL["local-changtu-zhong-sheng-zhi-men-pian"];
    if (zhongsheng) entries.push({ key: zhongsheng.id, date: "2021-04-25", kind: "material", m: zhongsheng });
    var xueqian = byIdL["local-mtjj-qa-xueqian-2026"];
    if (xueqian && xueqian.postedAt)
      entries.push({ key: xueqian.id, date: xueqian.postedAt, kind: "xueqian", m: xueqian });
    [1, 2, 3, 4].forEach(function (n) {
      var anchor = null;
      posts.forEach(function (m) {
        if (!anchor && m.id.indexOf("local-mtjj-qa-zaonie" + n + "-") === 0) anchor = m;
      });
      if (anchor && anchor.postedAt)
        entries.push({ key: "zaonie-" + n, date: anchor.postedAt, kind: "zaonie", anchor: anchor });
    });
    entries.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return entries;
  }
  function mtjjLongformHtml(posts, state) {
    var entries = mtjjLongformEntries(posts);
    var active = null;
    entries.forEach(function (e) { if (e.key === state.key) active = e; });
    if (!active) active = entries[0] || null;
    var h = sectionTitle("長文");
    h += '<div class="lf-wrap"><nav class="lf-menu" aria-label="長文の日付">' +
      entries.map(function (e) {
        var on = !!active && e.key === active.key;
        return '<button type="button" class="lf-date' + (on ? " on" : "") + '" data-lf-date="' + esc(e.key) +
          '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(fmtDateJp(e.date)) + "</button>";
      }).join("") + '</nav><div class="lf-detail">';
    if (active) {
      if (active.kind === "material") h += mtjjLongformMaterialHtml(active.m);
      else if (active.kind === "eigago") h += mtjjTabHtml(state.eigago);
      else if (active.kind === "xueqian") h += mtjjXueqianHtml(active.m);
      else if (active.kind === "zaonie") h += mtjjZaonieHtml(active);
    }
    return h + "</div></div>";
  }
  function bindMtjjLongform(root, state, redraw) {
    root.querySelectorAll("[data-lf-date]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.key = btn.getAttribute("data-lf-date");
        redraw();
      });
    });
    root.querySelectorAll("[data-mtjj]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.eigago = btn.getAttribute("data-mtjj");
        redraw();
      });
    });
    root.querySelectorAll("[data-lf-qa]").forEach(function (row) {
      row.addEventListener("click", function () {
        var orig = root.querySelector('[data-lf-qa-orig="' + row.getAttribute("data-lf-qa") + '"]');
        if (!orig) return;
        var open = row.getAttribute("aria-expanded") === "true";
        row.setAttribute("aria-expanded", String(!open));
        orig.hidden = open;
      });
    });
  }

  function renderStaffDetail(app, id) {
    var s = staffById[id];
    if (!s) {
      app.innerHTML = backLink("#/staff", "戻る") + '<p class="empty-note">スタッフが見つかりませんでした。</p>';
      return;
    }
    var html = backLink("#/staff", "戻る");
    var av = staffAvatar(s);
    html += '<div class="profile-head">' +
      (av ? imgTag(av, s.name, "avatar round", "avatar-glyph round") : '<span class="avatar-glyph round" aria-hidden="true">' + esc(glyphChar(s.name)) + "</span>") +
      '<div style="min-width:0;flex:1"><h2 class="sd-name">' + esc(s.name) +
      (s.alias ? '<span class="sd-alias">' + esc(s.alias) + "</span>" : "") + "</h2>" +
      ((s.org || (s.roles && s.roles.length))
        ? '<p class="sd-line">' + (s.org ? chip(s.org) : "") +
          (s.roles && s.roles.length ? "<span>" + esc(s.roles.join("・")) + "</span>" : "") + "</p>"
        : "") +
      (s.chara ? '<p class="sd-line2">担当キャラ：' + esc(s.chara) + "</p>" : "") +
      '<div class="sd-social">' + socialIconLinks([
        { label: "X (Twitter)", url: s.twitterUrl, icon: BRAND_ICONS.x },
        { label: "Weibo", url: s.weiboUrl, icon: BRAND_ICONS.weibo },
        { label: "bilibili", url: s.bilibiliUrl, icon: BRAND_ICONS.bilibili },
        { label: "Pixiv", url: s.pixivUrl, icon: BRAND_ICONS.pixiv },
        { label: "URL", url: s.url }
      ]) + "</div></div></div>";
    if (s.intro) html += '<div class="intro-box">' + esc(s.intro) + "</div>";
    var isBeidouOrg = s.name === "北斗企鹅工作室";
    // 参加作品（年別マトリックス）
    var worksHtml = "";
    var works = staffCreditWorks(s);
    if (works.length) {
      worksHtml += sectionTitle("参加作品", works.length + "件");
      var byYear = {}, yearOrder = [];
      works.forEach(function (w) {
        var y = w.year || 0;
        if (!byYear[y]) { byYear[y] = []; yearOrder.push(y); }
        byYear[y].push(w);
      });
      var kindLabel = function (w) {
        return w.work === "tv" ? "TVアニメ版" : w.work === "lanxi" ? "藍渓鎮" : "公式コンテンツ";
      };
      worksHtml += '<div class="credit-matrix"><table><tbody>' + yearOrder.map(function (y) {
        var items = byYear[y];
        return '<tr><th scope="row">' + (y > 0 ? y + "年" : "年不明") +
          '<span class="cm-count">' + items.length + "件</span></th>" +
          '<td><div class="credit-tiles">' + items.map(function (w) {
            var title = cleanXTitle(w.title);
            var roleText = w.roles.map(function (r) { return r.roleJp || r.role; }).join("・");
            return '<div class="credit-tile">' +
              '<a class="mat-tile" href="#/material/' + encodeURIComponent(w.id) + '" aria-label="' + esc(title) + "（" + kindLabel(w) + "）を開く" + (roleText ? "：担当 " + esc(roleText) : "") + '">' +
              (w.image ? imgTag(w.image, title, "", "glyph") : '<span class="glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>") +
              '<span class="band">' + esc(title) + "</span></a>" +
              '<p class="credit-kind">' + kindLabel(w) + "</p>" +
              (roleText ? '<p class="credit-roles">' + esc(roleText) + "</p>" : "") + "</div>";
          }).join("") + "</div></td></tr>";
      }).join("") + "</tbody></table></div>";
    }
    var beidouHtml = isBeidouOrg ? beidouSectionHtml() : "";
    // #罗小黑战记的作者们# の紹介投稿（日付→100×100画像の
    // み。枠外の下にテキストは出さない。本体の
    // AuthorsPostList。オーナー指示 2026-12-30）
    var authorsPosts = staffAuthorsPosts(s);
    var authorsHtml = "";
    if (authorsPosts.length) {
      authorsHtml += sectionTitle("#罗小黑战记的作者们#", authorsPosts.length + "件");
      authorsHtml += authorsListHtml(authorsPosts);
    }
    // 情報 (オーナー指示、2026-12-31): MTJJ のページでは
    // 「鹿野那声」（劇場版2で鹿野の哈气を木头が当てた記録）を
    // 情報表（materialListTable）で表示する。本体
    // StaffDetailView と同じ。本人の投稿ではないため投稿
    // プールには混ぜない。
    var isMtjjStaff = s.name === "MTJJ" || s.name === "MTJJ木头" ||
      (s.alias || "").split("/").indexOf("MTJJ木头") >= 0;
    var infoHtml = "";
    if (isMtjjStaff) {
      var kanoInfoItems = materials.filter(function (m) {
        return m.id === "27bd5589-0035-8051-9c9c-cee380ac22f7";
      });
      if (kanoInfoItems.length) {
        infoHtml += sectionTitle("情報", kanoInfoItems.length + "件");
        infoHtml += materialListTable(kanoInfoItems);
      }
    }
    // 自分の投稿: FanArt を抜き出して先に、残りは年別に
    var ownPosts = staffOwnPosts(s);
    var fanart = ownPosts.filter(function (m) { return m.types.indexOf("FanArt") >= 0; });
    var fanartIds = {};
    fanart.forEach(function (m) { fanartIds[m.id] = true; });
    var restPosts = ownPosts.filter(function (m) { return !fanartIds[m.id]; });
    var fanartHtml = "";
    if (fanart.length) {
      fanartHtml += sectionTitle("FanArt", fanart.length + "件");
      fanartHtml += '<div class="tile-grid">' + fanart.map(staffTile).join("") + "</div>";
    }
    var postsHtml = "";
    if (!isBeidouOrg && restPosts.length > 0) {
      postsHtml += sectionTitle("投稿", restPosts.length + "件");
    }
    // 投稿が無い場合のプレースホルダ文は出さない（オーナー
    // 指示 2026-12-30。本体 StaffDetailView と同じ）。
    var byYear2 = {}, years2 = [];
    restPosts.forEach(function (m) {
      var y = m.postedAt ? Number(String(m.postedAt).slice(0, 4)) : 0;
      if (!isFinite(y)) y = 0;
      if (!byYear2[y]) { byYear2[y] = []; years2.push(y); }
      byYear2[y].push(m);
    });
    years2.sort(function (a, b) { return b - a; });
    years2.forEach(function (y) {
      var items = byYear2[y];
      postsHtml += '<section class="year-sec" aria-label="' + (y > 0 ? y + "年の投稿" : "年不明の投稿") + '">' +
        '<h3 class="year-head">' + (y > 0 ? y + "年" : "年不明") +
        '<span class="yh-count">' + items.length + "件</span></h3>" +
        '<div class="tile-grid">' + items.map(staffTile).join("") + "</div></section>";
    });
    if (isMtjjStaff) {
      /* MTJJ だけは本体と同じ3タブ構成（オーナー指示、
         2026-12-28）: 参加作品（マトリクス＋作者们）／長文
         （日付メニュー＋詳細）／投稿（情報・FanArt・年別）。
         初期表示は参加作品。他のスタッフは従来どおり
         1ページに全セクションを並べる（2027-01-02 parity
         fix: それまで静的版は MTJJ も縦積みで、長文タブの
         内容が丸ごと欠けていた）。 */
      var tabBodies = {
        works: worksHtml + authorsHtml,
        posts: infoHtml + fanartHtml + postsHtml
      };
      /* タブの見た目は作品ページのページ切り替えバーと
         同じ seg-bar（本体の SubTabBar 統一に合わせる。
         オーナー指示、2027-01-02）。 */
      html += '<div style="margin-top:20px">' +
        segBar(
          [
            { key: "works", label: "参加作品" },
            { key: "longform", label: "長文" },
            { key: "posts", label: "投稿" }
          ],
          "works",
          "MTJJページ切り替え",
          "data-stafftab"
        ) +
        '</div><div id="staff-tab-body">' + tabBodies.works + "</div>";
      app.innerHTML = html;
      fixImages(app);
      var bodyEl = app.querySelector("#staff-tab-body");
      var lfState = { key: null, eigago: null };
      var drawLongform = function () {
        if (!bodyEl) return;
        bodyEl.innerHTML = mtjjLongformHtml(ownPosts, lfState);
        fixImages(bodyEl);
        bindMtjjLongform(bodyEl, lfState, drawLongform);
      };
      bindSegBar(app, "data-stafftab", function (key) {
        if (!bodyEl) return;
        if (key === "longform") drawLongform();
        else {
          bodyEl.innerHTML = tabBodies[key] || "";
          fixImages(bodyEl);
        }
      });
      return;
    }
    html += worksHtml + beidouHtml + authorsHtml + fanartHtml + postsHtml;
    app.innerHTML = html;
    fixImages(app);
  }
  /* 画像の拡大表示（本体の ImageLightbox と同じ。オーナー
     仕様、2027-01-02）: data-zoom の画像をクリックすると
     オーバーレイで大きく表示し、オーバーレイのクリックか
     Escape で閉じる。 */
  function openLightbox(src, alt) {
    closeLightbox();
    var ov = document.createElement("div");
    ov.className = "lb-overlay";
    ov.id = "lb-overlay";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", alt || "");
    ov.innerHTML = '<div class="lb-box"><div class="lb-head"><button type="button" class="lb-close">閉じる</button></div>' +
      '<img class="lb-img" src="' + esc(src) + '" alt="' + esc(alt || "") + '" referrerpolicy="no-referrer"></div>';
    document.body.appendChild(ov);
  }
  function closeLightbox() {
    var ov = document.getElementById("lb-overlay");
    if (ov) ov.remove();
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeLightbox();
  });
  /* 情報表の詳細ポップアップ（本体の TextPostPopup 相当）。
     クリックは委譲で受ける */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest && t.closest("#lb-overlay")) { closeLightbox(); return; }
    var zi = t.closest("[data-zoom]");
    if (zi) { openLightbox(zi.getAttribute("src"), zi.getAttribute("alt")); return; }
    var fu = t.closest("[data-followup-open]");
    if (fu) {
      e.preventDefault();
      openFollowupPopup(fu.getAttribute("data-followup-open"));
      return;
    }
    var btn = t.closest("[data-info-popup]");
    if (btn) {
      openInfoPopup(btn.getAttribute("data-info-popup"), btn.getAttribute("data-info-jp") === "1");
      return;
    }
    /* 各話ページの原文行: 「原文」ボタンでプロフィール表の中に
       原文を展開する（本体の EpisodeOriginalRows と同じ） */
    var ob = t.closest("[data-ep-original]");
    if (ob) {
      var tbl = ob.closest("table");
      if (tbl) {
        var open = ob.getAttribute("aria-expanded") === "true";
        ob.setAttribute("aria-expanded", String(!open));
        tbl.querySelectorAll(".ep-orig-body").forEach(function (r) { r.hidden = open; });
      }
      return;
    }
    var dl = t.closest("[data-ep-dl]");
    if (dl) {
      var parts = String(dl.getAttribute("data-ep-dl") || "").split(":");
      var subs = (D.episodeOriginals || {})[parts[0]] || [];
      var s = subs[Number(parts[1])];
      if (s) {
        var blob = new Blob([s.content], { type: "text/plain;charset=utf-8" });
        var u = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = u;
        a.download = s.fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(u);
      }
      return;
    }
    if (t.closest("[data-info-close]")) closeInfoPopup();
  });
  /* ---------------- 公式アカウント ----------------
     本体の AccountsView / AccountRowView / HmchPolicySection
     （App.tsx）をそのまま移植したもの。検索欄は本体と同じく
     なく、件数の下に featured の9件だけが枠付きリストで並ぶ
     （中国側→空白行→日本側）。行は アイコン（57px・丸）＋
     氏名（どちらもメインリンク）／プラットフォームの
     ブランドアイコン列／備考。役割・Type のチップとテキスト
     リンクは本体の現行仕様にはない。オーナー専用の表編集・
     関連アカウント編集ボタンは公開版には出さない。 */
  function accountRowHtml(a) {
    var displayName = accountDisplayName(a);
    var mainLink = accountMainLink(a);
    var ownDefs = [
      { label: "X (Twitter)", url: a.twitterUrl, icon: BRAND_ICONS.x },
      { label: "Weibo", url: a.weiboUrl, icon: BRAND_ICONS.weibo },
      { label: "YouTube", url: a.youtubeUrl, icon: BRAND_ICONS.youtube },
      { label: "bilibili", url: a.bilibiliUrl, icon: BRAND_ICONS.bilibili },
      { label: "公式サイト", url: a.url, icon: null }
    ];
    var ownLinks = ownDefs.filter(function (x) { return !!x.url; });
    var ownUrls = {};
    ownLinks.forEach(function (l) { ownUrls[l.url] = true; });
    /* 関連アカウントは同じアイコン列に畳む（本体と同じく、
       自前リンクと URL が重なるものは除く）。URL のない
       ハンドルのみのものはリンクなしのアイコンで出す。 */
    var related = sortedRelated(a).filter(function (r) {
      return !r.url || !ownUrls[r.url];
    });
    var avatar = imgTag(accountIcon(a), displayName, "acct2-ava", "acct2-ava-glyph");
    var avatarHtml = mainLink
      ? '<a class="acct2-ava-link" href="' + esc(mainLink) + '" target="_blank" rel="noreferrer" aria-label="' +
        esc(displayName) + 'のメインページを新しいタブで開く">' + avatar + "</a>"
      : avatar;
    var iconsHtml = ownLinks.map(function (l) {
      var glyph = brandIconForUrl(l.url);
      return '<a class="acct2-ic" href="' + esc(l.url) + '" target="_blank" rel="noreferrer" aria-label="' +
        esc(displayName) + "の" + esc(l.label) + 'を新しいタブで開く" title="' + esc(l.label) + '">' +
        brandGlyphSvg(glyph, 14) + "</a>";
    }).join("");
    iconsHtml += related.map(function (r) {
      var glyph = relatedServiceMeta(r.service).icon;
      var title = r.service + " @" + r.handle;
      var inner = brandGlyphSvg(glyph, 14);
      return r.url
        ? '<a class="acct2-ic" href="' + esc(r.url) + '" target="_blank" rel="noreferrer" aria-label="' +
          esc(displayName) + "の" + esc(r.service) + "（@" + esc(r.handle) + '）を新しいタブで開く" title="' +
          esc(title) + '">' + inner + "</a>"
        : '<span class="acct2-ic" role="img" aria-label="' + esc(title) + '" title="' + esc(title) + '">' +
          inner + "</span>";
    }).join("");
    return '<li class="acct2-row"><div class="acct2-main">' + avatarHtml +
      '<div class="acct2-body"><div class="acct2-line">' +
      '<p class="acct2-name">' + (mainLink
        ? '<a href="' + esc(mainLink) + '" target="_blank" rel="noreferrer">' + esc(displayName) + "</a>"
        : esc(displayName)) + "</p>" +
      '<span class="acct2-icons">' + iconsHtml + "</span></div>" +
      (a.note ? '<p class="acct2-note">' + esc(a.note) + "</p>" : "") +
      "</div></div></li>";
  }

  /* 本体の getHmchPolicyStatements（server actions）と同じ2投稿・
     同じ抜粋範囲を、書き出しデータの テキスト / 翻訳 から
     切り出す（投稿者名が映画公式アカウントでない・抜粋が
     取れない投稿は本体と同じく省く）。 */
  var HMCH_POLICY_POSTS = [
    {
      id: "26ed5589-0035-8010-91ad-c5b55d93a067",
      start: "结束营业后的电影官博君会偶尔转发同人",
      end: "摊宣除外。",
      startJp: "営業終了後の映画公式アカウントは、時々同人作品をリポストします",
      endJp: "（イベントでの頒布宣伝は除外）"
    },
    {
      id: "local-official-viewing-order-doujin-2026",
      start: "结束营业后的官博君会偶尔转发同人",
      end: "用“划走”代替“批评”。",
      startJp: "営業終了後の公式ブログ君は、たまに同人（ファン作品）をリポストします",
      endJp: "「批判」の代わりに「スルー」でお願いします。"
    }
  ];
  function hmchSlice(text, start, end) {
    if (!text) return null;
    var si = text.indexOf(start);
    if (si < 0) return text;
    var ei = text.indexOf(end, si);
    if (ei < 0) return text.slice(si);
    return text.slice(si, ei + end.length);
  }
  function hmchPolicyStatements() {
    var out = [];
    HMCH_POLICY_POSTS.forEach(function (p) {
      var m = matById[p.id];
      if (!m || m.author !== "电影罗小黑战记2") return;
      var excerpt = hmchSlice(m.textNote, p.start, p.end);
      if (!excerpt) return;
      out.push({
        id: m.id,
        postedAt: m.postedAt || null,
        author: m.author || null,
        excerpt: excerpt,
        excerptJp: hmchSlice(m.translation, p.startJp, p.endJp),
        weiboUrl: m.weiboUrl || null
      });
    });
    out.sort(function (x, y) {
      return String(x.postedAt || "").localeCompare(String(y.postedAt || ""));
    });
    return out;
  }
  function hmchCardHtml(s) {
    var head = '<div class="hmch-head">' +
      (s.weiboUrl
        ? '<a class="hmch-ic" href="' + esc(s.weiboUrl) + '" target="_blank" rel="noreferrer" aria-label="Weiboで見る" title="Weiboで見る">' +
          brandGlyphSvg(BRAND_ICONS.weibo, 14) + "</a>"
        : "") +
      '<p class="hmch-meta">' + esc(s.postedAt || "") + "・" + esc(s.author || "") +
      "（映画公式アカウント）の投稿</p></div>";
    var body = s.excerptJp
      ? '<div class="hmch-cols"><p class="hmch-text">' + esc(s.excerpt) +
        '</p><p class="hmch-text-jp">' + esc(s.excerptJp) + "</p></div>"
      : '<p class="hmch-text hmch-text-single">' + esc(s.excerpt) + "</p>";
    return '<article class="hmch-card">' + head + body + "</article>";
  }

  function renderAccounts(app) {
    var html = topBack() + sectionTitle("公式アカウント一覧");
    html += '<p class="acct2-count">' + accounts.length + "件</p>";
    var featured = [];
    accounts.forEach(function (a) {
      var slot = featuredAccountSlot(a);
      if (slot) featured.push({ a: a, slot: slot });
    });
    featured.sort(function (x, y) {
      return x.slot.group - y.slot.group || x.slot.rank - y.slot.rank;
    });
    var cn = featured.filter(function (x) { return x.slot.group === 0; });
    var jp = featured.filter(function (x) { return x.slot.group === 1; });
    if (featured.length) {
      html += '<ul class="acct2-list">' +
        cn.map(function (x) { return accountRowHtml(x.a); }).join("") +
        (cn.length && jp.length ? '<li class="acct2-sep" aria-hidden="true"></li>' : "") +
        jp.map(function (x) { return accountRowHtml(x.a); }).join("") +
        "</ul>";
    }
    if (accounts.length === 0) {
      html += '<p class="empty-note">アカウントが登録されていません。</p>';
    }
    /* 本体の HmchPolicySection: アカウント一覧の下に HMCH 公式の
       二次創作・AI についての発言。既定は2026年の分のみで、
       年ボタンで過去分も表示する（本体と同じ）。 */
    var statements = hmchPolicyStatements();
    var grid = null, toggle = null, drawHmch = null;
    if (statements.length) {
      var current = statements.filter(function (s) {
        return String(s.postedAt || "").indexOf("2026") === 0;
      });
      var older = statements.filter(function (s) {
        return String(s.postedAt || "").indexOf("2026") !== 0;
      });
      var olderYears = [];
      older.forEach(function (s) {
        var y = String(s.postedAt || "").slice(0, 4);
        if (y && olderYears.indexOf(y) < 0) olderYears.push(y);
      });
      olderYears.sort(function (x, y) { return y.localeCompare(x); });
      html += '<section aria-label="二次創作・AIについて（HMCH公式の発言）">' +
        sectionTitle("二次創作・AIについて（HMCH公式の発言）") +
        '<div class="hmch-grid" id="hmch-grid"></div>' +
        (older.length && current.length
          ? '<p class="hmch-toggle-wrap"><button type="button" class="hmch-toggle" id="hmch-toggle" aria-expanded="false"></button></p>'
          : "") +
        "</section>";
      app.innerHTML = html;
      grid = app.querySelector("#hmch-grid");
      toggle = app.querySelector("#hmch-toggle");
      var showOlder = false;
      drawHmch = function () {
        var visible = (showOlder || current.length === 0) ? statements : current;
        if (grid) grid.innerHTML = visible.map(hmchCardHtml).join("");
        if (toggle) {
          toggle.textContent = showOlder
            ? "2026年の資料のみ表示"
            : olderYears.join("・") + "年";
          toggle.setAttribute("aria-expanded", showOlder ? "true" : "false");
          toggle.setAttribute("aria-label", showOlder
            ? "2026年の資料のみ表示する"
            : olderYears.join("・") + "年の資料を表示する");
        }
      };
      if (toggle) {
        toggle.addEventListener("click", function () {
          showOlder = !showOlder;
          drawHmch();
        });
      }
      drawHmch();
    } else {
      app.innerHTML = html;
    }
    fixImages(app);
  }

  /* ---------------- Battle ---------------- */
  function renderBattles(app) {
    var html = topBack() + sectionTitle("Battle一覧");
    html += '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:12px">' +
      '<div class="list-search small"><input id="list-q" type="search" placeholder="無限・小黒・風息・武器・場所で検索" aria-label="Battle検索"></div>' +
      '<span id="battle-tabs"></span></div>';
    html += '<p class="count-note" id="list-count"></p><div id="battle-body"></div>';
    app.innerHTML = html;
    var input = app.querySelector("#list-q");
    var tabsHost = app.querySelector("#battle-tabs");
    var body = app.querySelector("#battle-body");
    var count = app.querySelector("#list-count");
    var facets = [];
    battles.forEach(function (b) { if (b.sakuhin && facets.indexOf(b.sakuhin) < 0) facets.push(b.sakuhin); });
    var cur = "";
    var tabDefs = [{ key: "", label: "すべて" }].concat(facets.map(function (f) { return { key: f, label: workLabel(f) }; }));
    tabsHost.innerHTML = segBar(tabDefs, cur, "作品で切り替え", "data-btab");
    var battleTable = function (rows) {
      var anyHei = rows.some(function (r) { return r.xiaohei; });
      var anyFeng = rows.some(function (r) { return r.fengxi; });
      var anyBuki = rows.some(function (r) { return r.buki; });
      var anyTep = rows.some(function (r) { return r.teppen1 != null || r.teppen2 != null; });
      var anyAshi = rows.some(function (r) { return r.ashiura; });
      var duelCols = 1 + (anyHei ? 1 : 0) + (anyFeng ? 1 : 0);
      var head = '<tr><th colspan="' + duelCols + '" style="text-align:center">対決</th>' +
        (anyBuki ? '<th rowspan="2">武器</th>' : "") +
        (anyTep ? '<th rowspan="2">鉄片右左</th>' : "") +
        (anyAshi ? '<th rowspan="2">足裏</th>' : "") + "</tr>" +
        "<tr><th>無限</th>" + (anyHei ? "<th>小黒</th>" : "") + (anyFeng ? "<th>風息</th>" : "") + "</tr>";
      var bodyRows = rows.map(function (r) {
        return "<tr><td>" + esc(r.title || "") + "</td>" +
          (anyHei ? "<td>" + esc(r.xiaohei || "") + "</td>" : "") +
          (anyFeng ? "<td>" + esc(r.fengxi || "") + "</td>" : "") +
          (anyBuki ? "<td>" + esc(r.buki || "") + "</td>" : "") +
          (anyTep ? "<td>" + esc([r.teppen1, r.teppen2].filter(function (v) { return v != null; }).join(" / ")) + "</td>" : "") +
          (anyAshi ? "<td>" + esc(r.ashiura || "") + "</td>" : "") + "</tr>";
      }).join("");
      return '<div class="data-table-wrap"><table class="data-table"><thead>' + head + "</thead><tbody>" + bodyRows + "</tbody></table></div>";
    };
    var draw = function () {
      var query = input.value.trim().toLowerCase();
      var items = battles.filter(function (b) {
        if (cur && b.sakuhin !== cur) return false;
        if (!query) return true;
        return [b.title, b.xiaohei || "", b.fengxi || "", b.buki || "", b.basho || ""].join(" ").toLowerCase().indexOf(query) >= 0;
      });
      count.textContent = items.length + "件";
      if (!items.length) { body.innerHTML = '<p class="empty-note">対決がありません。</p>'; return; }
      var flat = !!cur;
      var works = [], workMap = {};
      items.forEach(function (b) {
        var w = b.sakuhin || "作品なし";
        if (!workMap[w]) { workMap[w] = []; works.push(w); }
        workMap[w].push(b);
      });
      var placeSection = function (placeRows, place) {
        return '<div style="margin:10px 0 14px"><h4 style="margin:0 0 6px;font-size:14px;font-weight:600">' +
          esc(place) + ' <span style="font-size:12px;color:var(--dim);font-weight:400">' + placeRows.length + "件</span></h4>" +
          battleTable(placeRows) + "</div>";
      };
      var out = works.map(function (w) {
        var rows = workMap[w];
        var places = [], placeMap = {};
        rows.forEach(function (b) {
          var p = b.basho || "場所なし";
          if (!placeMap[p]) { placeMap[p] = []; places.push(p); }
          placeMap[p].push(b);
        });
        var inner = places.map(function (p) { return placeSection(placeMap[p], p); }).join("");
        if (flat) return inner;
        return '<section style="margin-bottom:18px"><h3 class="group-title">' + chip(workLabel(w)) +
          ' <span class="group-count">' + rows.length + "件</span></h3>" + inner + "</section>";
      }).join("");
      out += '<p class="sub-note">' + (flat
        ? "場所ごとに表を表示しています。場所の見出しをタップすると開閉できます。"
        : "作品 → 場所の順にツリー表示しています。作品・場所の見出しをタップすると開閉できます。") +
        "各行が対決の1場面で、「対決」の列に無限・小黒・風息それぞれの動きを並べています。内容のない列は表示しません。</p>";
      body.innerHTML = out;
      fixImages(body);
    };
    input.addEventListener("input", draw);
    bindSegBar(tabsHost, "data-btab", function (k) { cur = k; draw(); });
    draw();
  }

  /* ---------------- 羅小黒で学ぶ中国語 ---------------- */
  function renderChinese(app) {
    var html = topBack() + sectionTitle("羅小黒で学ぶ中国語");
    html += '<p class="sub-note">各行の単語・フレーズの横にあるスピーカーボタンをタップすると、中国語の音声を聞けます。</p>';
    html += '<div class="list-search"><input id="list-q" type="search" placeholder="単語・ピンイン・意味・使用者で検索" aria-label="中国語検索"></div>';
    html += '<p class="count-note" id="list-count"></p><div id="chinese-body"></div>';
    app.innerHTML = html;
    var input = app.querySelector("#list-q");
    var body = app.querySelector("#chinese-body");
    var count = app.querySelector("#list-count");
    var draw = function () {
      var query = input.value.trim().toLowerCase();
      var items = chinese.filter(function (w) {
        if (!query) return true;
        return [w.word, w.pinyin || "", w.meaning || "", (w.users || []).join(" ")].join(" ").toLowerCase().indexOf(query) >= 0;
      });
      count.textContent = items.length + "件";
      if (!items.length) { body.innerHTML = '<p class="empty-note">単語がありません。</p>'; return; }
      var groups = [], gmap = {};
      items.forEach(function (w) {
        var key = (w.from && w.from.length) ? w.from.join("・") : "その他";
        if (!gmap[key]) { gmap[key] = []; groups.push(key); }
        gmap[key].push(w);
      });
      body.innerHTML = groups.map(function (key) {
        var rows = gmap[key];
        return '<section style="margin-bottom:18px"><h3 class="group-title">' + chip(workLabel(key)) +
          ' <span class="group-count">' + rows.length + "件</span></h3>" +
          '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>単語</th><th>ピンイン</th><th>意味</th><th>種類</th><th>使用者</th><th>箇所</th><th>出自</th><th>備考</th></tr></thead><tbody>' +
          rows.map(function (w) {
            return "<tr><td style=\"min-width:10rem;font-weight:500\">" + esc(w.word) + speakBtn(w.word) + "</td>" +
              '<td style="white-space:nowrap">' + esc(w.pinyin || "") + (w.pinyin ? speakBtn(w.word) : "") + "</td><td style=\"min-width:12rem\">" + esc(w.meaning || "") + "</td>" +
              "<td>" + esc(w.kind || "") + "</td><td>" + esc((w.users || []).join("、") || "—") + "</td>" +
              "<td>" + esc(w.place || "") + "</td><td>" + esc((w.from || []).join("、")) + "</td><td>" + esc(w.note || "") + "</td></tr>";
          }).join("") + "</tbody></table></div></section>";
      }).join("");
      /* 読み上げボタン（data-speak）のクリックは末尾の委譲ハンドラが受ける */
    };
    input.addEventListener("input", draw);
    draw();
  }

  /* ---------------- Game（本体の GameView / GameCollabTable /
     GameDetailView を移植、2026-12-27） ----------------
     一覧は本体そのまま: 枠付きの表（画像／Game／コラボ／
     コラボ期間）で、画像とゲーム名のセルはコラボ行数分を
     結合（rowSpan）し、どちらも詳細ページへのリンク。
     中国版・日本語版の両方があるゲームはタイトル横に
     🇨🇳🇯🇵。コラボセルはタイトル（2行まで）＋出典資料の
     公式情報リンク（SocialIconLinks、本体と同じ並び）。
     期間セルは本体の collabPeriodText そのまま: 記録された
     期間から読める開始日〜終了日、無ければ期間テキスト、
     それも無ければ出典資料の投稿年だけ。オーナー専用の
     「表で編集」は公開版に出さない。 */
  function collabPeriodText(c) {
    var fmt = function (iso) { return String(iso).replace(/-/g, "/"); };
    if (c.startDate) {
      return c.endDate ? fmt(c.startDate) + "〜" + fmt(c.endDate) : fmt(c.startDate) + "〜";
    }
    if (c.period) return c.period;
    if (c.sourceYear) return c.sourceYear + "年";
    return "";
  }
  function gameFlagsHtml(g, cls) {
    var both = g.versions && g.versions.indexOf("cn") >= 0 && g.versions.indexOf("jp") >= 0;
    if (!both) return "";
    return '<span class="' + cls + '" role="img" aria-label="中国版と日本語版があります" title="中国版・日本語版あり">🇨🇳🇯🇵</span>';
  }
  /* 本体の GameCollabTable / GameDetailView のリンク列と
     同じ: Weibo は Weibo の、X は X のブランドアイコンを
     明示し、それ以外は URL から判定する（socialIconLinks） */
  function gameLinksHtml(col) {
    if (!col || !col.links || !col.links.length) return "";
    return socialIconLinks(col.links.map(function (l) {
      return {
        label: l.label, url: l.url,
        icon: l.label === "Weibo" ? BRAND_ICONS.weibo
          : (l.label.indexOf("X") === 0 ? BRAND_ICONS.x : undefined)
      };
    }));
  }
  /* 本体の GameBooksTabs と同じ Game / Books 切り替えピル
     （Game ページにも Books ページにも付く）。 */
  var GB_ICONS = {
    game: '<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258A4 4 0 0 0 17.32 5"/>',
    books: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    interviews: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>'
  };
  function gameBooksTabsHtml(current) {
    var tab = function (key, label, href) {
      return '<a class="gb-tab' + (current === key ? " active" : "") + '" role="tab" aria-selected="' +
        (current === key ? "true" : "false") + '" href="' + href + '">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        GB_ICONS[key] + "</svg>" + label + "</a>";
    };
    return '<div class="gb-tabs" role="tablist" aria-label="Game/Booksページ切り替え">' +
      tab("game", "Game", "#/game") + tab("books", "Books", "#/books") +
      tab("interviews", "インタビュー", "#/interviews") + "</div>";
  }
  /* インタビュー（本体の InterviewsView を移植、2027-01-02）:
     Type「インタビュー」の資料（インタビュー・交流会・座談会
     など）を新しい順に 画像・日付・タイトル・投稿者 の表で
     一覧し、行は各資料の詳細ページへリンクする。 */
  function renderInterviews(app) {
    var html = topBack() + gameBooksTabsHtml("interviews") +
      sectionTitle("インタビュー（インタビュー・交流会など）");
    var rows = materials.filter(function (m) {
      return m.types.indexOf("インタビュー") >= 0 && !m.commentLinked;
    });
    if (!rows.length) {
      app.innerHTML = html + '<p class="empty-note">インタビューはまだ登録がありません。</p>';
      return;
    }
    html += '<div class="books-wrap"><table class="tbl books-table" aria-label="インタビュー一覧"><thead><tr>' +
      '<th scope="col">画像</th><th scope="col">日付</th><th scope="col">タイトル</th><th scope="col">投稿者</th>' +
      "</tr></thead><tbody>";
    rows.forEach(function (m) {
      var title = cleanXTitle(m.title);
      html += '<tr><td>' + imgTag(gatedImageUrl(m), title, "book-cover", "book-cover-glyph") + "</td>" +
        '<td class="book-date">' + esc(fmtDate(m.postedAt)) + "</td>" +
        '<th scope="row" class="book-title"><a href="#/material/' + encodeURIComponent(m.id) + '">' +
        esc(title) + "</a></th>" +
        "<td>" + esc(m.author || "") + "</td></tr>";
    });
    html += "</tbody></table></div>";
    app.innerHTML = html;
    fixImages(app);
  }
  function renderGame(app) {
    var html = topBack() + gameBooksTabsHtml("game") + sectionTitle("Game（コラボしたゲーム）");
    if (!games.length) {
      app.innerHTML = html + '<p class="empty-note">コラボしたゲームはまだ登録がありません。</p>';
      return;
    }
    html += '<div class="game-table-wrap"><table class="game-table" aria-label="コラボしたゲーム一覧"><thead><tr><th scope="col">画像</th><th scope="col">Game</th><th scope="col">コラボ</th><th scope="col">コラボ期間</th></tr></thead><tbody>';
    games.forEach(function (g) {
      var collabs = (g.collabs && g.collabs.length) ? g.collabs : [null];
      var detailHref = "#/game/" + encodeURIComponent(g.id);
      var detailLabel = esc(g.title) + "の詳細を見る";
      collabs.forEach(function (col, i) {
        html += "<tr>";
        if (i === 0) {
          html += '<td rowspan="' + collabs.length + '">' +
            '<a class="game-img-link" href="' + detailHref + '" aria-label="' + detailLabel + '">' +
            imgTag(g.imageUrl, g.title, "game-img", "game-img-glyph") + "</a></td>" +
            '<th scope="row" rowspan="' + collabs.length + '" class="game-name-cell">' +
            '<a class="game-name-link" href="' + detailHref + '" aria-label="' + detailLabel + '">' + esc(g.title) + "</a>" +
            gameFlagsHtml(g, "game-flags") + "</th>";
        }
        html += '<td class="game-collab-cell">' + (col
          ? '<span class="collab-title" title="' + esc(col.title) + '">' + esc(col.title) + "</span>" +
            (col.links && col.links.length ? '<div class="game-links">' + gameLinksHtml(col) + "</div>" : "")
          : "—") + "</td>" +
          "<td>" + (col ? esc(collabPeriodText(col)) : "") + "</td></tr>";
      });
    });
    html += "</tbody></table></div>";
    app.innerHTML = html;
    fixImages(app);
  }
  /* ゲーム詳細（本体の GameDetailView と同じ構成）: 戻る
     リンク、キー画像（80px／sm 96px）＋タイトル（国旗付き）
     の見出し、コラボ一覧（件数付き見出し・区切り線入りの
     枠リスト、期間と公式情報リンク）、ゲーム情報の投稿
     （件数付き見出し、AType タイルのグリッド。画像は本体の
     summary と同じゲートを通した relTile）。 */
  function renderGameDetail(app, id) {
    var g = null;
    games.forEach(function (x) { if (x.id === id) g = x; });
    if (!g) {
      app.innerHTML = backLink("#/game", "Game一覧") + '<p class="empty-note">ゲームが見つかりませんでした。</p>';
      return;
    }
    var collabs = g.collabs || [];
    var mats = (g.materialIds || []).map(function (mid) { return matById[mid]; }).filter(Boolean);
    var html = backLink("#/game", "Game一覧へ") +
      '<div class="game-detail-head">' +
      imgTag(g.imageUrl, g.title, "game-detail-img", "game-detail-img-glyph") +
      '<div class="game-detail-titlewrap"><h2 class="game-detail-title">' + esc(g.title) +
      gameFlagsHtml(g, "game-detail-flags") + "</h2></div></div>";
    if (collabs.length) {
      html += '<section aria-label="コラボ">' + sectionTitle("コラボ", collabs.length + "件") +
        '<ul class="game-collab-list">' + collabs.map(function (c) {
          var period = collabPeriodText(c);
          var links = gameLinksHtml(c);
          return "<li><p class=\"game-collab-name\">" + esc(c.title) + "</p>" +
            ((period || links)
              ? '<div class="game-collab-meta">' +
                (period ? '<span class="game-collab-period">' + esc(period) + "</span>" : "") +
                links + "</div>"
              : "") + "</li>";
        }).join("") + "</ul></section>";
    }
    html += '<section aria-label="ゲーム情報の投稿">' + sectionTitle("ゲーム情報の投稿", mats.length + "件") +
      (mats.length ? relGrid(mats)
        : '<p class="empty-note">このゲームの投稿はまだ登録がありません。</p>') +
      "</section>";
    app.innerHTML = html;
    fixImages(app);
  }

  /* ---------------- Books（本体の BooksView / BooksTable を
     移植、2026-12-29） ----------------
     本体に Books ページができた（2026-12-28）のに書き出しに
     無かったため、仕様改訂（全ページ種別を網羅）に沿って追加。
     構成は本体そのまま: 戻るリンク、Game/Books タブ、見出し
     「Books（書誌）」、出版国グループ（日本 / 中国）ごとに
     表紙画像・出版年月日・題名・著者/出版社 の表。行のシェブ
     ロンで残りの登録項目（ISBN・雑誌コード・ISSN・版/巻号・
     ページ数・判型）と備考、販売ページ・お知らせ/出典ページ・
     資料ページのリンクが開く。表紙は本体の指定どおり半分の
     サイズ（高さ32px、広い画面で40px）。オーナー専用の
     「表で編集」は公開版に出さない。 */
  function bookDateText(v) {
    if (!v) return "";
    var full = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (full) return full[1] + "年" + full[2] + "月" + full[3] + "日";
    var month = /^(\d{4})-(\d{2})$/.exec(v);
    if (month) return month[1] + "年" + month[2] + "月";
    return v;
  }
  var BOOK_COUNTRY_GROUPS = [
    { key: "jp", label: "日本" },
    { key: "cn", label: "中国" }
  ];
  function booksTableHtml(rows) {
    var h = '<div class="books-wrap"><table class="tbl books-table" aria-label="書誌一覧"><thead><tr>' +
      '<th scope="col">表紙画像</th><th scope="col">出版年月日</th><th scope="col">題名</th><th scope="col">著者/出版社</th>' +
      '<th scope="col"><span class="sr-only">詳細</span></th></tr></thead><tbody>';
    rows.forEach(function (b) {
      var details = [
        ["ISBN", b.isbn], ["雑誌コード", b.magazineCode], ["ISSN", b.issn],
        ["版・巻号", b.editionVolume], ["ページ数", b.pages], ["判型", b.size],
        ["価格", b.price]
      ].filter(function (d) { return d[1]; });
      h += "<tr>" +
        "<td>" + imgTag(b.coverUrl, b.title, "book-cover", "book-cover-glyph") + "</td>" +
        '<td class="book-date">' + esc(bookDateText(b.publishedAt)) + "</td>" +
        '<th scope="row" class="book-title">' + esc(b.title) + "</th>" +
        "<td>" + (b.author ? "<div>" + esc(b.author) + "</div>" : "") +
        (b.publisher ? '<div class="book-publisher">' + esc(b.publisher) + "</div>" : "") + "</td>" +
        '<td><button type="button" class="book-toggle" data-book-toggle="' + esc(b.id) + '" aria-expanded="false" aria-label="' +
        esc(b.title) + 'の詳細を開く">' +
        '<svg class="book-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
        "</button></td></tr>";
      h += '<tr class="book-detail-row" data-book-detail="' + esc(b.id) + '" hidden><td colspan="5">';
      if (details.length) {
        h += '<dl class="book-dl">' + details.map(function (d) {
          return "<div><dt>" + esc(d[0]) + "</dt><dd>" + esc(d[1]) + "</dd></div>";
        }).join("") + "</dl>";
      }
      if (b.note) h += '<p class="book-note">' + esc(b.note) + "</p>";
      var links = "";
      if (b.saleUrl) links += '<a href="' + esc(b.saleUrl) + '" target="_blank" rel="noreferrer">販売ページ</a>';
      if (b.infoUrl) links += '<a href="' + esc(b.infoUrl) + '" target="_blank" rel="noreferrer">お知らせ・出典ページ</a>';
      if (b.sourceMaterialId) links += '<a href="#/material/' + encodeURIComponent(b.sourceMaterialId) + '">資料ページ</a>';
      if (links) h += '<div class="book-links">' + links + "</div>";
      h += "</td></tr>";
    });
    return h + "</tbody></table></div>";
  }
  function renderBooks(app) {
    var html = topBack() + gameBooksTabsHtml("books") + sectionTitle("Books（書誌）");
    if (!books.length) {
      app.innerHTML = html + '<p class="empty-note">書誌はまだ登録がありません。</p>';
      return;
    }
    BOOK_COUNTRY_GROUPS.forEach(function (g) {
      var rows = books.filter(function (b) { return b.country === g.key; });
      if (!rows.length) return;
      html += '<section class="books-group" aria-label="' + g.label + 'で出版された書誌"><h3 class="books-group-h">' +
        g.label + "</h3>" + booksTableHtml(rows) + "</section>";
    });
    app.innerHTML = html;
    fixImages(app);
    app.querySelectorAll("[data-book-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var row = app.querySelector('[data-book-detail="' + btn.getAttribute("data-book-toggle") + '"]');
        if (!row) return;
        var open = row.hasAttribute("hidden");
        if (open) row.removeAttribute("hidden"); else row.setAttribute("hidden", "");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.classList.toggle("open", open);
      });
    });
  }

  /* ---------------- グッズ（本体の GoodsView を移植、2026-12-27） ----------------
     構成は本体そのまま: タイトル行の右に「お知らせ」ピル、
     フリー検索＋3タブ（タグ検索／作品別／キャラクター別、
     チェックボックスのポップアップ）、左に Shop メニュー
     （公式2店はアイコン＋名前の枠行、その他はアイコンのみ、
     選択中ショップの詳細パネル）、右に発売年別のグッズ
     （年見出しは開閉トグル）。絞り込みの意味は本体の
     listMaterials と同じ（グループ内 OR・グループ間 AND、
     ショップは maker 関係ルール、並びは発売日降順）。
     オーナー専用の Shopを編集 は公開版に出さない。 */
  var GOODS_WORK_TYPES = {
    "TV版": ["TV", "Anime", "TV版", "TVアニメ版"],
    "映画1": ["劇場版1"],
    "映画2": ["劇場版2"],
    "蓝溪镇": ["蓝溪镇"]
  };
  var GOODS_WORKS = ["TV版", "映画1", "映画2", "蓝溪镇"];
  function firstHttpUrl(text) {
    if (!text) return null;
    var mm = /https?:\/\/[^\s"'<>]+/.exec(String(text));
    return mm ? mm[0] : null;
  }
  function shopUrlKeyOf(url) {
    if (!url) return null;
    try {
      var u = new URL(url);
      var seg = u.pathname.split("/").filter(Boolean)[0];
      return seg ? u.hostname + "/" + seg : u.hostname;
    } catch (e) { return null; }
  }
  var MAKER_KEY_DENYLIST = { "罗小黑": 1, "罗小黑战记": 1, "蓝溪镇": 1, "小黑": 1, "潮玩": 1, "bilibili": 1 };
  var MAKER_NAME_SUFFIXES = ["官方旗舰店", "旗舰店", "官方微博", "官方店", "专营店"];
  /* 本体の makerNameKeys と同じ */
  function makerNameKeys(mk) {
    var keys = {}, out = [];
    var add = function (raw) {
      var k = String(raw).trim().toLowerCase();
      if (k.length >= 2 && !MAKER_KEY_DENYLIST[k] && !keys[k]) { keys[k] = 1; out.push(k); }
    };
    add(mk.name);
    var runs = String(mk.name).match(/[A-Za-z][A-Za-z0-9]*|[一-鿿]+/g) || [];
    runs.forEach(function (run) {
      if (/^[A-Za-z]/.test(run)) { if (run.length >= 3) add(run); return; }
      add(run);
      var stripped = run;
      for (var i = 0; i < MAKER_NAME_SUFFIXES.length; i++) {
        var suf = MAKER_NAME_SUFFIXES[i];
        if (stripped.length > suf.length && stripped.slice(-suf.length) === suf) {
          stripped = stripped.slice(0, -suf.length);
          break;
        }
      }
      if (stripped !== run) add(stripped);
    });
    return out;
  }
  function makerInfoOf(mk) {
    return { keys: makerNameKeys(mk), urlKey: shopUrlKeyOf(firstHttpUrl(mk.taobaoUrl)) };
  }
  /* 本体の maker フィルタと同じ関係判定 */
  function materialMatchesMaker(m, info) {
    if (!info.keys.length && !info.urlKey) return false;
    var title = String(m.title || "").toLowerCase();
    var note = String(m.textNote || "").toLowerCase();
    for (var i = 0; i < info.keys.length; i++) {
      if (title.indexOf(info.keys[i]) >= 0 || note.indexOf(info.keys[i]) >= 0) return true;
    }
    if (info.urlKey) {
      if ((m.url && m.url.indexOf(info.urlKey) >= 0) || (m.url2 && m.url2.indexOf(info.urlKey) >= 0)) return true;
    }
    return false;
  }
  /* 本体の listMaterials の release 並びと同じ */
  function byReleaseDesc(a, b) {
    var da = a.releaseAt || a.postedAt || null;
    var db = b.releaseAt || b.postedAt || null;
    if (da == null && db == null) return a.title < b.title ? -1 : a.title > b.title ? 1 : 0;
    if (da == null) return 1;
    if (db == null) return -1;
    if (da !== db) return da < db ? 1 : -1;
    return a.title < b.title ? -1 : a.title > b.title ? 1 : 0;
  }
  function byPostedDesc(a, b) {
    var da = a.postedAt || null, db = b.postedAt || null;
    if (da == null && db == null) return a.title < b.title ? -1 : a.title > b.title ? 1 : 0;
    if (da == null) return 1;
    if (db == null) return -1;
    if (da !== db) return da < db ? 1 : -1;
    return a.title < b.title ? -1 : a.title > b.title ? 1 : 0;
  }
  /* 本体のフリー検索（listMaterials の query 条件）と同じ */
  function goodsMatchesQuery(m, query) {
    if (!query) return true;
    var q = query.toLowerCase();
    var fields = [m.title, m.textNote || "", m.translation || "", (m.charaNames || []).join(" "),
      m.author || "", m.illustrator || "", m.staffName || "", m.isbn || ""];
    return fields.some(function (f) { return String(f).toLowerCase().indexOf(q) >= 0; });
  }
  function shopIconSrc(mk) {
    var bundled = (D.shopIcons || {})[mk.name];
    return bundled || mk.imageUrl || null;
  }
  function shopIconHtml(mk) {
    var src = shopIconSrc(mk);
    return '<span class="gshop-icon">' +
      (src ? imgTag(src, mk.name, "", "glyph") : '<span class="glyph" aria-hidden="true">' + esc(glyphChar(mk.name)) + "</span>") +
      "</span>";
  }
  function xhsBadgeHtml(mk) {
    var url = firstHttpUrl(mk.xiaohongshuUrl);
    if (!url) return "";
    return '<a class="xhs-badge" href="' + esc(url) + '" target="_blank" rel="noopener" data-xhs-badge ' +
      'aria-label="' + esc(mk.name) + 'の小紅書ページを開く" title="小紅書">書</a>';
  }
  var BAG_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:22px;height:22px"><path d="M16 10a4 4 0 0 1-8 0"/><path d="M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/></svg>';

  function renderGoods(app, params) {
    params = params || new URLSearchParams();
    var state = {
      query: "",
      maker: params.get("maker") || "",
      tab: null,
      tags: [],
      works: [],
      charas: [],
      notice: false,
      closedYears: {}
    };
    var scrollYear = Number(params.get("year") || 0) || 0;
    var allGoods = materials.filter(function (m) { return hasType(m, "グッズ"); });
    /* タブのチェックボックス一覧（本体の scoped facets と同じ:
       グッズ集合内での出現数降順） */
    var facetOf = function (pick, limit) {
      var counts = {};
      allGoods.forEach(function (m) {
        pick(m).forEach(function (v) { counts[v] = (counts[v] || 0) + 1; });
      });
      return Object.keys(counts).map(function (name) { return { name: name, count: counts[name] }; })
        .sort(function (a, b) { return b.count - a.count || (a.name < b.name ? -1 : 1); }).slice(0, limit);
    };
    var tagFacets = facetOf(function (m) { return m.categories || []; }, 60);
    var charaFacets = facetOf(function (m) { return m.charaNames || []; }, 80);
    var makerInfoByName = {};
    makers.forEach(function (mk) { makerInfoByName[mk.name] = makerInfoOf(mk); });
    var featuredMakers = ["罗小黑的小黑店", "罗小黑旗舰店"].map(function (name) {
      return makers.filter(function (mk) { return mk.name === name; })[0] || null;
    }).filter(Boolean);
    var featuredNames = {};
    featuredMakers.forEach(function (mk) { featuredNames[mk.name] = 1; });
    var iconRank = function (name) { return name.indexOf("阿狸") >= 0 ? 0 : name.indexOf("青木") >= 0 ? 1 : 2; };
    var iconMakers = makers.filter(function (mk) { return !featuredNames[mk.name]; })
      .slice().sort(function (a, b) { return iconRank(a.name) - iconRank(b.name); });
    var notices = materials.filter(function (m) { return hasType(m, "グッズお知らせ"); }).slice().sort(byPostedDesc);

    var html = topBack() +
      '<div class="title-row"><h2 class="section-title" style="margin-top:0">グッズ</h2>' +
      '<button type="button" id="goods-notice-btn" class="notice-btn" aria-pressed="false">お知らせ</button></div>' +
      '<div class="ink-rule"></div>' +
      '<div class="goods-search">' +
      '<div class="goods-search-row">' +
      '<label class="sr-only" for="goods-q">フリー検索：グッズを検索</label>' +
      '<input id="goods-q" type="search" placeholder="フリー検索" aria-label="フリー検索：タイトル・メモで検索">' +
      '<div class="goods-tabs" role="tablist" aria-label="グッズの検索・絞り込み">' +
      [["tags", "タグ検索"], ["works", "作品別"], ["charas", "キャラクター別"]].map(function (t) {
        return '<button type="button" role="tab" class="goods-tab" data-gtab="' + t[0] + '" aria-selected="false" aria-expanded="false" aria-haspopup="dialog">' +
          t[1] + '<span class="gtab-count" data-gtab-count="' + t[0] + '"></span></button>';
      }).join("") +
      "</div></div>" +
      '<div id="goods-popup"></div>' +
      '<div id="goods-chips"></div>' +
      "</div>" +
      '<div id="goods-main"></div>';
    app.innerHTML = html;

    var input = app.querySelector("#goods-q");
    var popup = app.querySelector("#goods-popup");
    var chipsHost = app.querySelector("#goods-chips");
    var main = app.querySelector("#goods-main");
    var noticeBtn = app.querySelector("#goods-notice-btn");

    var toggleIn = function (list, v) {
      var i = list.indexOf(v);
      if (i >= 0) list.splice(i, 1); else list.push(v);
    };
    var tabLabels = { tags: "タグ検索", works: "作品別", charas: "キャラクター別" };
    var drawPopup = function () {
      app.querySelectorAll("[data-gtab]").forEach(function (btn) {
        var key = btn.getAttribute("data-gtab");
        var open = state.tab === key;
        btn.setAttribute("aria-selected", String(open));
        btn.setAttribute("aria-expanded", String(open));
        btn.classList.toggle("active", open);
        var sel = key === "tags" ? state.tags : key === "works" ? state.works : state.charas;
        var cnt = app.querySelector('[data-gtab-count="' + key + '"]');
        if (cnt) cnt.textContent = sel.length ? "（" + sel.length + "）" : "";
      });
      if (!state.tab) { popup.innerHTML = ""; return; }
      var body = "";
      if (state.tab === "tags") {
        body = tagFacets.length ? '<div class="check-grid">' + tagFacets.map(function (f) {
          return '<label><input type="checkbox" data-gcheck="tags" value="' + esc(f.name) + '"' + (state.tags.indexOf(f.name) >= 0 ? " checked" : "") + "><span>" + esc(f.name) + "</span></label>";
        }).join("") + "</div>" : '<p class="sub-note">タグのあるグッズはまだありません。</p>';
      } else if (state.tab === "works") {
        body = '<div class="check-grid">' + GOODS_WORKS.map(function (w) {
          return '<label><input type="checkbox" data-gcheck="works" value="' + esc(w) + '"' + (state.works.indexOf(w) >= 0 ? " checked" : "") + "><span>" + esc(workLabel(w)) + "</span></label>";
        }).join("") + "</div>";
      } else {
        body = charaFacets.length ? '<div class="check-grid">' + charaFacets.map(function (f) {
          return '<label><input type="checkbox" data-gcheck="charas" value="' + esc(f.name) + '"' + (state.charas.indexOf(f.name) >= 0 ? " checked" : "") + "><span>" + esc(f.name) + "</span></label>";
        }).join("") + "</div>" : '<p class="sub-note">キャラクターのあるグッズはまだありません。</p>';
      }
      popup.innerHTML = '<div class="filter-popup" role="dialog" aria-label="' + esc(tabLabels[state.tab]) + '">' +
        '<div class="popup-head"><p>' + esc(tabLabels[state.tab]) + '</p>' +
        '<button type="button" class="popup-close" id="goods-popup-close">閉じる</button></div>' + body + "</div>";
      popup.querySelector("#goods-popup-close").addEventListener("click", function () {
        state.tab = null; drawPopup();
      });
      popup.querySelectorAll("[data-gcheck]").forEach(function (box) {
        box.addEventListener("change", function () {
          var group = box.getAttribute("data-gcheck");
          var list = group === "tags" ? state.tags : group === "works" ? state.works : state.charas;
          toggleIn(list, box.value);
          drawChips(); drawMain(); drawPopup();
        });
      });
    };
    var drawChips = function () {
      var chips = [];
      state.tags.forEach(function (t) { chips.push({ group: "tags", value: t, label: "タグ：" + t }); });
      state.works.forEach(function (w) { chips.push({ group: "works", value: w, label: "作品：" + w }); });
      state.charas.forEach(function (c) { chips.push({ group: "charas", value: c, label: "キャラ：" + c }); });
      if (!chips.length) { chipsHost.innerHTML = ""; return; }
      chipsHost.innerHTML = '<div class="filter-chips">' + chips.map(function (c, i) {
        return '<span class="filter-chip">' + esc(c.label) +
          '<button type="button" data-chip="' + i + '" aria-label="' + esc(c.label) + 'の絞り込みを解除">✕</button></span>';
      }).join("") + '<button type="button" class="clear-filters" id="goods-clear">絞り込みをすべて解除</button></div>';
      chipsHost.querySelectorAll("[data-chip]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var c = chips[Number(btn.getAttribute("data-chip"))];
          var list = c.group === "tags" ? state.tags : c.group === "works" ? state.works : state.charas;
          toggleIn(list, c.value);
          drawChips(); drawMain(); drawPopup();
        });
      });
      chipsHost.querySelector("#goods-clear").addEventListener("click", function () {
        state.tags = []; state.works = []; state.charas = [];
        drawChips(); drawMain(); drawPopup();
      });
    };
    var filteredGoods = function () {
      var info = state.maker ? makerInfoByName[state.maker] : null;
      var workTypes = [];
      state.works.forEach(function (w) { (GOODS_WORK_TYPES[w] || []).forEach(function (t) { if (workTypes.indexOf(t) < 0) workTypes.push(t); }); });
      return allGoods.filter(function (m) {
        if (!goodsMatchesQuery(m, state.query.trim())) return false;
        if (state.tags.length && !state.tags.some(function (t) { return (m.categories || []).indexOf(t) >= 0; })) return false;
        if (state.charas.length && !state.charas.some(function (c) { return (m.charaNames || []).indexOf(c) >= 0; })) return false;
        if (workTypes.length && !workTypes.some(function (t) { return m.types.indexOf(t) >= 0; })) return false;
        if (state.maker && !(info && materialMatchesMaker(m, info))) return false;
        return true;
      }).slice().sort(byReleaseDesc);
    };
    var shopAsideHtml = function () {
      var h = '<aside aria-label="Shop"><h3 class="shop-h">Shop</h3>';
      if (!makers.length) return h + '<p class="sub-note">Shopの登録がありません。</p></aside>';
      h += '<ul class="gshop-featured">' + featuredMakers.map(function (mk) {
        var shopUrl = firstHttpUrl(mk.taobaoUrl);
        var selected = state.maker === mk.name;
        var icon = shopIconHtml(mk);
        var nameCls = "gshop-name" + (selected ? " selected" : "");
        return '<li class="gshop-frame' + (selected ? " selected" : "") + '"' + (mk.textNote ? ' title="' + esc(mk.textNote) + '"' : "") + '>' +
          '<span class="gshop-iconwrap">' +
          (shopUrl ? '<a href="' + esc(shopUrl) + '" target="_blank" rel="noopener" aria-label="' + esc(mk.name) + 'のTaobaoショップを新しいタブで開く">' + icon + "</a>" : icon) +
          xhsBadgeHtml(mk) + "</span>" +
          (shopUrl ? '<a class="' + nameCls + '" href="' + esc(shopUrl) + '" target="_blank" rel="noopener" aria-label="' + esc(mk.name) + 'のTaobaoショップを新しいタブで開く">' + esc(mk.name) + "</a>"
            : '<span class="' + nameCls + '">' + esc(mk.name) + "</span>") +
          "</li>";
      }).join("") + "</ul>";
      h += '<div class="gshop-grid">';
      var allSel = state.maker === "";
      h += '<button type="button" class="gshop-btn' + (allSel ? " selected" : "") + '" data-maker="" aria-pressed="' + allSel + '" aria-label="すべてのショップ" title="すべてのショップ">' +
        '<span class="gshop-icon gshop-bag' + (allSel ? " selected" : "") + '">' + BAG_SVG + "</span></button>";
      iconMakers.forEach(function (mk) {
        var shopUrl = firstHttpUrl(mk.taobaoUrl);
        var selected = state.maker === mk.name;
        var icon = shopIconHtml(mk);
        var title = mk.textNote ? ' title="' + esc(mk.textNote) + '"' : "";
        if (shopUrl) {
          h += '<span class="gshop-cell"><a class="gshop-btn' + (selected ? " selected" : "") + '" href="' + esc(shopUrl) + '" target="_blank" rel="noopener"' + title +
            ' aria-label="' + esc(mk.name) + 'のTaobaoショップを新しいタブで開く">' + icon + "</a>" + xhsBadgeHtml(mk) + "</span>";
        } else {
          h += '<span class="gshop-cell"><button type="button" class="gshop-btn' + (selected ? " selected" : "") + '" data-maker="' + esc(mk.name) + '" aria-pressed="' + selected + '" aria-label="' + esc(mk.name) + '"' + title + ">" + icon + "</button>" + xhsBadgeHtml(mk) + "</span>";
        }
      });
      h += "</div>";
      var sel = makers.filter(function (mk) { return mk.name === state.maker; })[0] || null;
      if (sel) {
        h += '<div class="gshop-detail"><div class="gshop-detail-head">' + shopIconHtml(sel) +
          '<p class="gshop-detail-name">' + esc(sel.name) + "</p></div>" +
          '<div style="margin-top:8px">' + snsLinksHtml([
            { label: "Taobao/Tmall ショップ", url: firstHttpUrl(sel.taobaoUrl), icon: BRAND_ICONS.taobao },
            { label: "小紅書", url: sel.xiaohongshuUrl, icon: BRAND_ICONS.xiaohongshu },
            { label: "X (Twitter)", url: sel.twitterUrl, icon: BRAND_ICONS.x },
            { label: "Weibo", url: sel.weiboUrl, icon: BRAND_ICONS.weibo }
          ]) + "</div>" +
          ((sel.categories && sel.categories.length) || sel.qq
            ? '<p class="gshop-meta">' + (sel.categories || []).map(chip).join(" ") + (sel.qq ? '<span>QQ：' + esc(sel.qq) + "</span>" : "") + "</p>"
            : "") +
          (sel.textNote ? '<p class="gshop-note">' + esc(sel.textNote) + "</p>" : "") +
          "</div>";
      }
      return h + "</aside>";
    };
    var drawMain = function () {
      noticeBtn.setAttribute("aria-pressed", String(state.notice));
      noticeBtn.classList.toggle("active", state.notice);
      if (state.notice) {
        main.innerHTML = '<section aria-label="グッズお知らせ一覧"><p class="count-note" style="margin-top:0">' +
          notices.length.toLocaleString() + "件（投稿日の新しい順）</p>" +
          (notices.length ? '<div class="tile-grid">' + notices.map(noticeTile).join("") + "</div>"
            : '<p class="empty-note">グッズお知らせはまだありません。</p>') + "</section>";
        fixImages(main);
        return;
      }
      var items = filteredGoods();
      var groups = [], byYear = {};
      items.forEach(function (m) {
        var d = m.releaseAt || m.postedAt;
        var y = d ? String(d).slice(0, 4) : "";
        if (!byYear[y]) { byYear[y] = { year: y, items: [] }; groups.push(byYear[y]); }
        byYear[y].items.push(m);
      });
      var h = '<div class="goods-layout">' + shopAsideHtml() + "<div>" +
        '<p class="count-note" style="margin-top:0">' + items.length.toLocaleString() + "件（発売日の新しい順）" +
        (state.maker ? "・" + esc(state.maker) : "") + "</p>" +
        '<div class="grid" style="display:grid;gap:20px">';
      groups.forEach(function (g) {
        var key = g.year || "unknown";
        var open = !state.closedYears[key];
        h += '<section' + (g.year ? ' id="goods-year-' + esc(g.year) + '"' : "") + ' aria-label="' + (g.year ? g.year + "年のグッズ" : "発売日不明のグッズ") + '">' +
          '<h3 style="margin:0"><button type="button" class="year-head" data-year-toggle="' + esc(key) + '" aria-expanded="' + open + '" aria-label="' +
          (g.year ? g.year + "年" : "発売日不明") + "のグッズを" + (open ? "閉じる" : "開く") + '">' +
          '<span class="chev" aria-hidden="true">' + (open ? "▾" : "▸") + "</span>" +
          '<span class="year-label">' + (g.year ? g.year + "年" : "発売日不明") + "</span>" +
          '<span class="year-count">' + g.items.length + "件</span></button></h3>" +
          (open ? '<div class="tile-grid" style="margin-top:8px">' + g.items.map(function (m) { return goodsTile(m, "goods"); }).join("") + "</div>" : "") +
          "</section>";
      });
      h += "</div>";
      if (!items.length) h += '<p class="empty-note">条件に合うグッズがありません。</p>';
      h += "</div></div>";
      main.innerHTML = h;
      fixImages(main);
      main.querySelectorAll("[data-year-toggle]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-year-toggle");
          if (state.closedYears[key]) delete state.closedYears[key];
          else state.closedYears[key] = 1;
          drawMain();
        });
      });
      main.querySelectorAll("[data-maker]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var name = btn.getAttribute("data-maker") || "";
          state.maker = state.maker === name ? "" : name;
          drawMain();
        });
      });
      if (scrollYear) {
        var el2 = document.getElementById("goods-year-" + scrollYear);
        if (el2) { el2.scrollIntoView({ block: "start" }); scrollYear = 0; }
      }
    };
    input.addEventListener("input", function () { state.query = input.value; drawMain(); });
    app.querySelectorAll("[data-gtab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-gtab");
        state.tab = state.tab === key ? null : key;
        drawPopup();
      });
    });
    noticeBtn.addEventListener("click", function () { state.notice = !state.notice; drawMain(); });
    drawPopup();
    drawMain();
  }

  /* ---------------- Event（本体の EventsView / EventRelatedGrids の移植、2026-12-27） ----------------
     本体と同じ構成: フリー検索＋タグ別／作品別／キャラクター別の
     チェックボックスポップアップ＋年プルダウンの検索行、選択中
     フィルタのチップ行、濃い青ピルのセグメントバー（すべて／
     Cafe／Popup／Fes）、件数、年別セクションの表（画像＝AType・
     開催国・開催期間・タイトル・詳細1行）。Game コラボは本体の
     Event ページには出ない（Game ページのみ）ので、isGameEvent
     の資料は一覧から除く。オーナー専用の編集ボタンは出さない。 */
  var EVENT_KINDS = ["cafe", "popup", "fes"];
  var EVENT_KIND_LABEL = { cafe: "Cafe", popup: "Popup", game: "Game", fes: "Fes" };
  var EVENT_KIND_SUB = {
    cafe: "コラボカフェ", popup: "期間限定テーマショップ",
    game: "ゲームコラボ", fes: "芸術祭など"
  };
  var EVENT_KIND_ICON = {
    cafe: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/></svg>',
    popup: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2 2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/></svg>',
    fes: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M5 3v4"/><path d="M3 5h4"/></svg>'
  };
  var FES_WORDS = /芸術祭|艺术节|插画|フェスティバル|フェス|美術展|展示会|展覧会|首展|游园会|遊園会|嘉年华|カーニバル/;
  function isGameEvent(m) {
    if (!hasType(m, "Game")) return false;
    if (!/罗小黑|羅小黒|蓝溪镇|藍渓鎮/.test(m.title)) return false;
    return /联动|聯動|コラボ|×|ｘ/.test(m.title) || /\bx\b/i.test(m.title);
  }
  function isEventMaterial(m) {
    if (m.categories.indexOf("メニュー") >= 0) return false;
    return hasType(m, "Cafe") || hasType(m, "イベント") || hasType(m, "Event") ||
      isGameEvent(m) || m.title.indexOf("快闪") >= 0 || (m.textNote || "").indexOf("快闪") >= 0 ||
      m.title.indexOf("ポップアップ") >= 0;
  }
  function eventKind(m) {
    if (m.title.indexOf("快闪") >= 0 || (m.textNote || "").indexOf("快闪") >= 0 ||
        m.title.indexOf("ポップアップ") >= 0 || /pop[-]?up/i.test(m.title)) return "popup";
    if (isGameEvent(m)) return "game";
    if (FES_WORDS.test(m.title) || (m.author && FES_WORDS.test(m.author))) return "fes";
    if (hasType(m, "Cafe")) return "cafe";
    return (hasType(m, "イベント") || hasType(m, "Event")) ? "fes" : "cafe";
  }
  /* 本体の eventCountry と同じ: 投稿群を古い順に読み、簡体字
     専用字があれば中国、無ければタイトルの日本語専用字・カナで
     日本。判定材料が無ければ materialCountry に落とす。 */
  var SIMPLIFIED_CN_CHAR = /[么这们个为对时实现应该还进过达运远边让认语话说谁读车马龙门开关闪题罗战蓝镇馆灵节气术团圆场听厅启东乐书买乱云产亲亿仅从仑仓仪乡习义举乌发传观广图单县药问间阅队阳阴阶际陆陈险]/;
  var JP_KANJI_CHAR = /[戦絵気桜竜沢渋駅円売読発広図単県楽薬観関悪産対応実]/;
  var KANA_CHAR = /[\u3040-\u30ff]/;
  function eventCountry(posts, rep) {
    var ordered = posts.slice().sort(function (a, b) {
      return String(a.postedAt || "").localeCompare(String(b.postedAt || ""));
    });
    for (var i = 0; i < ordered.length; i++) {
      var p = ordered[i];
      var note = p.textNote || "";
      if (SIMPLIFIED_CN_CHAR.test(p.title) || SIMPLIFIED_CN_CHAR.test(note)) return "cn";
      if (JP_KANJI_CHAR.test(p.title) || KANA_CHAR.test(p.title)) return "jp";
    }
    return materialCountry(rep);
  }
  /* 本体の eventPeriod と同じ: 期間フィールド→投稿日時の範囲→
     テキスト内の日付範囲→投稿日 */
  function eventPeriod(m) {
    if (m.period) return m.period;
    var start = fmtDate(m.postedAt);
    var end = fmtDate(m.postedEnd);
    if (start && end && m.postedEnd !== m.postedAt) return start + "〜" + end;
    if (m.textNote) {
      var r = /(\d{4}\/\d{1,2}\/\d{1,2}\s*[-–〜~]\s*\d{4}\/\d{1,2}\/\d{1,2})/.exec(m.textNote) ||
        /(\d{1,2}\.\d{1,2}\s*[-–〜~一]\s*\d{1,2}\.\d{1,2})/.exec(m.textNote);
      if (r) return r[1].replace(/\s+/g, "");
    }
    return start || null;
  }
  var PLACE_HINT = /(城|店|广场|中心|区|市|楼|層|层|ホテル|カフェ|モール|スクエア|ランド|パーク|会馆|贸易中心|貿易中心)/;
  function eventPlace(m) {
    var note = m.textNote || "";
    var addr = /\s*([^\n]+)/.exec(note);
    if (addr) return addr[1].trim();
    var firstLine = note.split("\n").map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 0; })[0];
    if (firstLine && firstLine.length <= 40 && PLACE_HINT.test(firstLine) &&
        !/\d{4}\/\d{1,2}\/\d{1,2}/.test(firstLine)) return firstLine;
    var venue = /(大悦城|莲荷里|保利世界贸易中心|ホテルニューオータニ|ステラマップカフェ|ソフマップ)/.exec(m.title);
    if (venue) return venue[1];
    return null;
  }
  var EVENT_CITIES = [
    "北京", "上海", "广州", "深圳", "成都", "重庆", "长沙", "武汉",
    "杭州", "南京", "西安", "天津", "苏州", "厦门", "福州", "昆明",
    "大连", "青岛", "宁波", "无锡", "合肥", "郑州", "长春", "沈阳",
    "济南", "南昌", "贵阳", "南宁", "海口", "兰州", "哈尔滨", "东莞",
    "佛山", "東京", "大阪", "名古屋", "福岡", "札幌", "京都", "横浜"
  ];
  function citiesIn(text) {
    var found = [];
    EVENT_CITIES.forEach(function (c) {
      var at = text.indexOf(c);
      if (at >= 0) found.push({ name: c, at: at });
    });
    return found.sort(function (a, b) { return a.at - b.at; }).map(function (f) { return f.name; });
  }
  /* 本体の eventPlaceDisplay と同じ（検索の対象文字列に使う） */
  function eventPlaceDisplay(posts) {
    var i, p, cs;
    for (i = 0; i < posts.length; i++) {
      p = posts[i];
      var note = p.textNote || "";
      var opened = /(?:开设城市|開催都市|対象都市)[:：]?\s*([^。\n]+)/.exec(note);
      if (opened) {
        cs = citiesIn(opened[1]);
        if (cs.length >= 2) return cs.join("/");
      }
      var shopLine = /^([^\n]*店(?:\/[^\n]*店)+)/m.exec(note);
      if (shopLine) {
        cs = citiesIn(shopLine[1]);
        if (cs.length >= 2) return cs.join("/");
      }
    }
    for (i = 0; i < posts.length; i++) {
      cs = citiesIn(posts[i].title);
      if (cs.length >= 2) return cs.join("/");
    }
    for (i = 0; i < posts.length; i++) {
      var v = eventPlace(posts[i]);
      if (v) return v;
    }
    for (i = 0; i < posts.length; i++) {
      cs = citiesIn(posts[i].title);
      if (cs.length === 1) return cs[0];
    }
    return null;
  }
  /* 本体の eventWorks と同じ: 投稿群の Type とタイトルから作品集合 */
  function eventWorks(posts) {
    var works = [];
    var add = function (w) { if (works.indexOf(w) < 0) works.push(w); };
    posts.forEach(function (p) {
      if (hasType(p, "蓝溪镇") || /(藍渓鎮|蓝溪镇)/.test(p.title)) add("蓝溪镇");
      if (hasType(p, "劇場版2") || /(戦記2|罗小黑战记2|羅小黒戦記2|ぼくらが望む未来)/.test(p.title)) add("映画2");
      if (hasType(p, "劇場版1")) add("映画1");
      if (hasType(p, "TV") || hasType(p, "TVアニメ版") || hasType(p, "Anime") || hasType(p, "TV版")) add("TV版");
    });
    return works;
  }
  /* 本体の menuItemKind と同じ: メニュー行のフード／ドリンク判定 */
  function menuItemKind(m) {
    var hay = m.id + " " + (m.imageUrl || "");
    if (/-food-|\/food\//i.test(hay)) return "food";
    if (/-drink-|\/drink\//i.test(hay)) return "drink";
    if (/-latte-|\/latte\//i.test(hay)) return "drink";
    var stem = /(?:\/|%2f)([a-z])\d+\.(?:png|jpg)/i.exec(m.imageUrl || "");
    var letter = stem ? stem[1].toLowerCase() : null;
    if (letter === "f") return "food";
    if (letter === "d" || letter === "l") return "drink";
    if (/(ドリンク|特饮|特飲|ラテ)/.test(m.title)) return "drink";
    return null;
  }
  /* 本体の RelatedMaterialGrid と同じタイル（画像は本体の
     summary と同じゲートを通したものだけを出す） */
  function relTile(m) {
    var title = cleanXTitle(m.title);
    var img = gatedImageUrl(m);
    var inner = img
      ? imgTag(img, title, "", "glyph")
      : '<span class="glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>";
    return '<a class="mat-tile" href="#/material/' + encodeURIComponent(m.id) + '" aria-label="「' + esc(title) + '」を開く">' +
      inner + '<span class="band">' + esc(title) + "</span></a>";
  }
  function relGrid(items) {
    return '<div class="tile-grid">' + items.map(relTile).join("") + "</div>";
  }
  /* 本体の EventRelatedGrids と同じ: イベント資料の詳細ページに、
     同じイベント（手動で関連づけた投稿群）の外観・内観・
     メニュー（フード／ドリンク／その他）・グッズを出す。
     きょうだい判定は本体と同じ（リンク共有か、手動の関連づけ）。
     本体は Cafe／メニュー／快闪／グッズの pool から引くので、
     候補もその範囲に限る。記録の無いセクションは出さない。 */
  function eventRelatedGridsHtml(m) {
    if (!isEventMaterial(m)) return "";
    var poolOk = function (x) {
      return hasType(x, "Cafe") || x.categories.indexOf("メニュー") >= 0 || hasType(x, "グッズ") ||
        x.title.indexOf("快闪") >= 0 || (x.textNote || "").indexOf("快闪") >= 0;
    };
    var anchors = (promoClusterOf(m) || [m]).filter(function (x) {
      return poolOk(x) && isEventMaterial(x);
    });
    if (!anchors.some(function (x) { return x.id === m.id; })) anchors.push(m);
    var anchorIds = {}, anchorLinks = {};
    anchors.forEach(function (a) {
      anchorIds[a.id] = 1;
      [a.url, a.url2, a.url3].forEach(function (u) { if (u) anchorLinks[u] = 1; });
    });
    /* きょうだいは、投稿とのリンク共有か、手動の関連づけ
       （関連グループの値が同じ）で結ぶ。タイトルやアカウント名の
       類似、投稿日の一致では結ばない（オーナー規則、2026-12-30:
       関連づけは手動のみ）。 */
    var siblings = materials.filter(function (x) {
      return poolOk(x) && !anchorIds[x.id] && !isEventMaterial(x) &&
        ([x.url, x.url2, x.url3].some(function (u) { return u != null && !!anchorLinks[u]; }) ||
         anchors.some(function (a) { return manuallyLinked(a, x); }));
    });
    var exterior = siblings.filter(function (x) { return x.categories.indexOf("外観") >= 0; });
    var interior = siblings.filter(function (x) { return x.categories.indexOf("内観") >= 0; });
    var venueIds = {};
    exterior.concat(interior).forEach(function (x) { venueIds[x.id] = 1; });
    var menuItems = siblings.filter(function (x) {
      return !venueIds[x.id] && (x.categories.indexOf("メニュー") >= 0 || x.types.indexOf("飲食") >= 0);
    });
    var foodItems = menuItems.filter(function (x) { return menuItemKind(x) === "food"; });
    var drinkItems = menuItems.filter(function (x) { return menuItemKind(x) === "drink"; });
    var otherMenuItems = menuItems.filter(function (x) { return menuItemKind(x) == null; });
    var goodsItems = siblings.filter(function (x) {
      return !venueIds[x.id] && menuItems.indexOf(x) < 0 && x.types.indexOf("グッズ") >= 0;
    });
    if (!exterior.length && !interior.length && !menuItems.length && !goodsItems.length) return "";
    var h = "";
    if (exterior.length) h += sectionTitle("現地の外観") + relGrid(exterior);
    if (interior.length) h += sectionTitle("現地の内観") + relGrid(interior);
    if (foodItems.length) h += sectionTitle("フードメニュー") + relGrid(foodItems);
    if (drinkItems.length) h += sectionTitle("ドリンクメニュー") + relGrid(drinkItems);
    if (otherMenuItems.length) h += sectionTitle("メニュー") + relGrid(otherMenuItems);
    if (goodsItems.length) h += sectionTitle("グッズ") + relGrid(goodsItems);
    return h;
  }
  /* 本体の EventsView のグループ化と同じ: 手動で関連づけた
     （関連グループの値が同じ）投稿を束ね、代表は最古の投稿
     （表示するデータ）のまま画像だけ画像のある最新の投稿の
     ものを使う（オーナー指示 2026-12-29）。投稿終了は
     グループ内の最新。
     キャラクター別の件数は投稿＋関連（メニュー／飲食／
     グッズのきょうだい）で数える。 */
  function buildEventGroups() {
    var byTitle = {}, order = [];
    promoClusters().forEach(function (members) {
      var posts = members.filter(function (m) { return isEventMaterial(m) && !isGameEvent(m); });
      if (!posts.length) return;
      var key = posts[0].id;
      byTitle[key] = posts;
      order.push(key);
    });
    var groups = [];
    var charaCounts = {};
    order.forEach(function (key) {
      var posts = byTitle[key];
      var sorted = posts.slice().sort(function (a, b) {
        return String(a.postedAt || "").localeCompare(String(b.postedAt || ""));
      });
      var first = sorted[0];
      if (!first) return;
      var base = first;
      var imagedPosts = sorted.filter(function (x) { return !!gatedImageUrl(x); });
      var lastImaged = imagedPosts[imagedPosts.length - 1];
      if (lastImaged && lastImaged !== first) {
        base = {};
        Object.keys(first).forEach(function (k) { base[k] = first[k]; });
        base.imageUrl = lastImaged.imageUrl;
        if (lastImaged.blobImage) base.blobImage = lastImaged.blobImage;
      }
      var end = null;
      posts.forEach(function (x) { if (x.postedEnd && (!end || x.postedEnd > end)) end = x.postedEnd; });
      var rep = base;
      if (end && end !== base.postedEnd) {
        rep = {};
        Object.keys(base).forEach(function (k) { rep[k] = base[k]; });
        rep.postedEnd = end;
      }
      var related = materials.filter(function (x) {
        return !isEventMaterial(x) &&
          (x.categories.indexOf("メニュー") >= 0 || x.types.indexOf("飲食") >= 0 || x.types.indexOf("グッズ") >= 0) &&
          posts.some(function (p) {
            return (p.url != null && x.url === p.url) ||
              manuallyLinked(p, x);
          });
      });
      var charas = [];
      posts.concat(related).forEach(function (x) {
        (x.charaNames || []).forEach(function (c) {
          if (charas.indexOf(c) < 0) charas.push(c);
          charaCounts[c] = (charaCounts[c] || 0) + 1;
        });
      });
      groups.push({
        key: key, rep: rep, kind: eventKind(rep), country: eventCountry(posts, rep),
        year: rep.postedAt ? Number(String(rep.postedAt).slice(0, 4)) : 0,
        period: eventPeriod(rep), place: eventPlaceDisplay(posts),
        works: eventWorks(posts), charas: charas
      });
    });
    var charaFacets = Object.keys(charaCounts).map(function (name) {
      return { name: name, count: charaCounts[name] };
    }).sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });
    return { groups: groups, charaFacets: charaFacets };
  }
  function eventThumbHtml(rep) {
    var title = cleanXTitle(rep.title);
    var src = gatedImageUrl(rep);
    if (!src) return '<span class="event-thumb-glyph" aria-hidden="true">' + esc(glyphChar(title)) + "</span>";
    return '<img class="event-thumb" src="' + esc(src) + '" alt="' + esc(materialAltOf(rep)) +
      '" loading="lazy" referrerpolicy="no-referrer" data-glyph="' + esc(glyphChar(title)) +
      '" data-glyphcls="event-thumb-glyph">';
  }
  function renderEvents(app) {
    var built = buildEventGroups();
    var groups = built.groups;
    var charaFacets = built.charaFacets;
    var state = { query: "", tab: null, kinds: [], works: [], charas: [], year: 0 };
    var allYears = [];
    groups.forEach(function (g) { if (g.year > 0 && allYears.indexOf(g.year) < 0) allYears.push(g.year); });
    allYears.sort(function (a, b) { return b - a; });

    var html = topBack() + sectionTitle("Event") +
      '<div class="event-search">' +
      '<div class="event-search-row">' +
      '<label class="sr-only" for="event-q">フリー検索：イベントを検索</label>' +
      '<input id="event-q" type="search" placeholder="フリー検索" aria-label="フリー検索：イベント名・場所で検索">' +
      '<div class="goods-tabs" role="tablist" aria-label="イベントの検索・絞り込み">' +
      [["tags", "タグ別"], ["works", "作品別"], ["charas", "キャラクター別"]].map(function (t) {
        return '<button type="button" role="tab" class="goods-tab" data-etab="' + t[0] + '" aria-selected="false" aria-expanded="false" aria-haspopup="dialog">' +
          t[1] + '<span class="gtab-count" data-etab-count="' + t[0] + '"></span></button>';
      }).join("") +
      "</div>" +
      '<select id="event-year" aria-label="年で絞り込み">' +
      '<option value="0">年：すべて</option>' +
      allYears.map(function (y) { return '<option value="' + y + '">' + y + "年</option>"; }).join("") +
      "</select>" +
      "</div>" +
      '<div id="event-popup"></div>' +
      '<div id="event-chips"></div>' +
      "</div>" +
      '<div id="event-seg" style="margin-bottom:16px"></div>' +
      '<div id="event-main"></div>';
    app.innerHTML = html;

    var input = app.querySelector("#event-q");
    var yearSel = app.querySelector("#event-year");
    var popup = app.querySelector("#event-popup");
    var chipsHost = app.querySelector("#event-chips");
    var segHost = app.querySelector("#event-seg");
    var main = app.querySelector("#event-main");

    var toggleIn = function (list, v) {
      var i = list.indexOf(v);
      if (i >= 0) list.splice(i, 1); else list.push(v);
    };
    var tabLabels = { tags: "タグ別", works: "作品別", charas: "キャラクター別" };
    var drawPopup = function () {
      app.querySelectorAll("[data-etab]").forEach(function (btn) {
        var key = btn.getAttribute("data-etab");
        var open = state.tab === key;
        btn.setAttribute("aria-selected", String(open));
        btn.setAttribute("aria-expanded", String(open));
        btn.classList.toggle("active", open);
        var sel = key === "tags" ? state.kinds : key === "works" ? state.works : state.charas;
        var cnt = app.querySelector('[data-etab-count="' + key + '"]');
        if (cnt) cnt.textContent = sel.length ? "（" + sel.length + "）" : "";
      });
      if (!state.tab) { popup.innerHTML = ""; return; }
      var body = "";
      if (state.tab === "tags") {
        body = '<div class="check-grid cols4">' + EVENT_KINDS.map(function (k) {
          return '<label><input type="checkbox" data-echeck="tags" value="' + esc(k) + '"' +
            (state.kinds.indexOf(k) >= 0 ? " checked" : "") + "><span>" +
            esc(EVENT_KIND_LABEL[k] + "（" + EVENT_KIND_SUB[k] + "）") + "</span></label>";
        }).join("") + "</div>";
      } else if (state.tab === "works") {
        body = '<div class="check-grid cols4">' + GOODS_WORKS.map(function (w) {
          return '<label><input type="checkbox" data-echeck="works" value="' + esc(w) + '"' +
            (state.works.indexOf(w) >= 0 ? " checked" : "") + "><span>" + esc(workLabel(w)) + "</span></label>";
        }).join("") + "</div>";
      } else {
        body = charaFacets.length ? '<div class="check-grid">' + charaFacets.map(function (f) {
          return '<label><input type="checkbox" data-echeck="charas" value="' + esc(f.name) + '"' +
            (state.charas.indexOf(f.name) >= 0 ? " checked" : "") + "><span>" + esc(f.name) + "</span></label>";
        }).join("") + "</div>" : '<p class="sub-note">キャラクターのあるイベントはまだありません。</p>';
      }
      popup.innerHTML = '<div class="filter-popup" role="dialog" aria-label="' + esc(tabLabels[state.tab]) + '">' +
        '<div class="popup-head"><p>' + esc(tabLabels[state.tab]) + '</p>' +
        '<button type="button" class="popup-close" id="event-popup-close">閉じる</button></div>' + body + "</div>";
      popup.querySelector("#event-popup-close").addEventListener("click", function () {
        state.tab = null; drawPopup();
      });
      popup.querySelectorAll("[data-echeck]").forEach(function (box) {
        box.addEventListener("change", function () {
          var group = box.getAttribute("data-echeck");
          var list = group === "tags" ? state.kinds : group === "works" ? state.works : state.charas;
          toggleIn(list, box.value);
          drawChips(); drawSeg(); drawMain(); drawPopup();
        });
      });
    };
    var drawChips = function () {
      var chips = [];
      if (state.year !== 0) chips.push({ group: "year", value: String(state.year), label: "年：" + state.year + "年" });
      state.kinds.forEach(function (k) { chips.push({ group: "tags", value: k, label: "タグ：" + EVENT_KIND_LABEL[k] }); });
      state.works.forEach(function (w) { chips.push({ group: "works", value: w, label: "作品：" + w }); });
      state.charas.forEach(function (c) { chips.push({ group: "charas", value: c, label: "キャラクター：" + c }); });
      if (!chips.length) { chipsHost.innerHTML = ""; return; }
      chipsHost.innerHTML = '<div class="filter-chips">' + chips.map(function (c, i) {
        return '<span class="filter-chip">' + esc(c.label) +
          '<button type="button" data-echip="' + i + '" aria-label="' + esc(c.label) + 'の絞り込みを解除">✕</button></span>';
      }).join("") + '<button type="button" class="clear-chip-btn" id="event-clear">すべて解除</button></div>';
      chipsHost.querySelectorAll("[data-echip]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var c = chips[Number(btn.getAttribute("data-echip"))];
          if (c.group === "year") state.year = 0;
          else {
            var list = c.group === "tags" ? state.kinds : c.group === "works" ? state.works : state.charas;
            toggleIn(list, c.value);
          }
          if (c.group === "year") yearSel.value = "0";
          drawChips(); drawSeg(); drawMain(); drawPopup();
        });
      });
      chipsHost.querySelector("#event-clear").addEventListener("click", function () {
        state.kinds = []; state.works = []; state.charas = []; state.year = 0;
        yearSel.value = "0";
        drawChips(); drawSeg(); drawMain(); drawPopup();
      });
    };
    var drawSeg = function () {
      var tabs = [{ key: "all", label: "すべて" }].concat(EVENT_KINDS.map(function (k) {
        return { key: k, label: EVENT_KIND_LABEL[k], icon: EVENT_KIND_ICON[k] };
      }));
      var active = state.kinds.length === 0 ? "all" : state.kinds.length === 1 ? state.kinds[0] : "";
      segHost.innerHTML = segBar(tabs, active, "カテゴリ切り替え", "data-ekind");
      segHost.querySelectorAll("[data-ekind]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-ekind");
          if (key === "all") state.kinds = [];
          else if (state.kinds.length === 1 && state.kinds[0] === key) state.kinds = [];
          else state.kinds = [key];
          drawChips(); drawSeg(); drawMain(); drawPopup();
        });
      });
    };
    var drawMain = function () {
      var q = state.query.trim().toLowerCase();
      var filtered = groups.filter(function (g) {
        if (state.year !== 0 && g.year !== state.year) return false;
        if (state.kinds.length > 0 && state.kinds.indexOf(g.kind) < 0) return false;
        if (state.works.length > 0 && !state.works.some(function (w) { return g.works.indexOf(w) >= 0; })) return false;
        if (state.charas.length > 0 && !state.charas.some(function (c) { return g.charas.indexOf(c) >= 0; })) return false;
        if (q) {
          var hay = (cleanXTitle(g.rep.title) + " " + (g.place || "") + " " + (g.period || "")).toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });
      var byYear = {}, yearOrder = [];
      filtered.forEach(function (g) {
        var k = String(g.year);
        if (!byYear[k]) { byYear[k] = []; yearOrder.push(g.year); }
        byYear[k].push(g);
      });
      yearOrder.sort(function (a, b) { return b - a; });
      var h = '<p class="count-note" style="margin-top:0">' + filtered.length + "件のイベント</p>";
      yearOrder.forEach(function (year) {
        var items = byYear[String(year)].slice().sort(function (a, b) {
          return String(b.rep.postedAt || "").localeCompare(String(a.rep.postedAt || ""));
        });
        h += '<section class="event-year" aria-label="' + (year > 0 ? year + "年のイベント" : "年不明のイベント") + '">' +
          '<h3 class="event-year-h">' + (year > 0 ? year + "年" : "年不明") + "</h3>" +
          '<div class="event-table-wrap"><table class="event-table">' +
          '<colgroup><col style="width:4.0625rem"><col style="width:3.25rem"><col style="width:5rem"><col><col style="width:20%"></colgroup>' +
          "<thead><tr><th scope=\"col\">画像</th><th scope=\"col\">開催国</th><th scope=\"col\">開催期間</th><th scope=\"col\">タイトル</th><th scope=\"col\">詳細</th></tr></thead><tbody>" +
          items.map(function (g) {
            var title = cleanXTitle(g.rep.title);
            var detail = (g.rep.textNote || "").replace(/\s+/g, " ").trim();
            return "<tr>" +
              '<td><a class="event-imglink" href="#/material/' + encodeURIComponent(g.rep.id) + '?from=events" aria-label="イベント「' + esc(title) + '」を開く">' + eventThumbHtml(g.rep) + "</a></td>" +
              '<td class="event-country"><span aria-hidden="true">' + (g.country === "jp" ? "🇯🇵" : "🇨🇳") + "</span> " + (g.country === "jp" ? "日本" : "中国") + "</td>" +
              '<td class="event-period">' + esc(g.period || "—") + "</td>" +
              '<td><a class="event-title" href="#/material/' + encodeURIComponent(g.rep.id) + '?from=events" aria-label="イベント「' + esc(title) + '」を開く">' + esc(title) + "</a></td>" +
              '<td class="event-detail">' + (detail ? '<span class="clamp1">' + esc(detail) + "</span>" : "—") + "</td>" +
              "</tr>";
          }).join("") + "</tbody></table></div></section>";
      });
      if (!filtered.length) {
        h += '<p class="event-empty">' + (groups.length === 0 ? "イベントはまだありません。" : "条件に合うイベントはありません。") + "</p>";
      }
      main.innerHTML = h;
      fixImages(main);
    };
    input.addEventListener("input", function () { state.query = input.value; drawMain(); });
    yearSel.addEventListener("change", function () {
      state.year = Number(yearSel.value) || 0;
      drawChips(); drawMain();
    });
    app.querySelectorAll("[data-etab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-etab");
        state.tab = state.tab === key ? null : key;
        drawPopup();
      });
    });
    drawPopup();
    drawSeg();
    drawMain();
  }

  /* ---------------- Food（本体の FoodView の分類と同じ） ---------------- */
  function foodWork(m) {
    if (hasType(m, "劇場版2")) return "劇場版2";
    if (hasType(m, "劇場版1")) return "映画（第1作）";
    if (hasType(m, "蓝溪镇") || hasType(m, "藍渓鎮")) return "蓝溪镇";
    if (hasType(m, "TVアニメ版") || hasType(m, "Anime") || hasType(m, "TV")) return "TV版";
    if (/藍渓鎮|蓝溪镇/.test(m.title)) return "蓝溪镇";
    if (m.charaNames.some(function (n) { return ["老君", "清凝", "玄离"].indexOf(n) >= 0; })) return "蓝溪镇";
    if (m.charaNames.some(function (n) { return ["风息", "洛竹", "天虎", "虚淮"].indexOf(n) >= 0; })) return "映画（第1作）";
    return "羅小黒戦記";
  }
  function renderFood(app) {
    var html = topBack() + sectionTitle("Food");
    var items = materials.filter(function (m) {
      return hasType(m, "飲食") && !hasType(m, "Cafe") && m.categories.indexOf("メニュー") < 0;
    });
    var order = ["TV版", "映画（第1作）", "劇場版2", "蓝溪镇", "羅小黒戦記"];
    html += order.map(function (w) {
      var rows = items.filter(function (m) { return foodWork(m) === w; });
      if (!rows.length) return "";
      return '<section style="margin-bottom:18px"><h3 class="group-title">' + esc(workLabel(w)) +
        ' <span class="group-count">' + rows.length + "件</span></h3>" +
        '<div class="food-grid">' + rows.map(function (m) {
          return '<a class="food-card" href="#/material/' + encodeURIComponent(m.id) + '">' +
            (m.imageUrl ? '<img src="' + esc(m.imageUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") +
            '<span class="food-body"><span class="food-title">' + esc(cleanXTitle(m.title)) + "</span>" +
            (m.textNote ? '<span class="food-note">' + esc(m.textNote) + "</span>" : "") + "</span></a>";
        }).join("") + "</div></section>";
    }).join("") || '<p class="empty-note">飲食の資料がありません。</p>';
    app.innerHTML = html;
    fixImages(app);
  }

/* ---------------- TimeLine（本体の HistoryView の移植） ----------------
構成は本体どおり: 検索窓1つ（フリー検索＋キャラクター候補の
ドロップダウン＋選択中チップ）、左端の定規（背骨＋目盛り）と
スクロール連動の黑咻マーカー（本体の絵・27px・ホップ／瞬き／
スクロール中は横向き、吹き出しに現在の時代名）、時代グループ
見出し＋1行1レコード（記録アイコンは画像1件のみ、優先順位は
藍渓鎮→劇場版（中国ポスター）→TVアニメ→番外編漫画→節気絵→
季節絵→誕生日絵→設定資料集）、行タップで詳細ポップアップ
（年齢表は年齢の分かるキャラクターだけを出す）。引用元テキスト
は本体どおり表示しない（リンク解決のデータとしてだけ使う）。
オーナー専用コントロール（追加・表で編集・Excel・各行の編集）は
公開版に出さない。 */
function renderHistory(app) {
var REVEALED_WORKS = {
lanxi: { label: "藍渓鎮", tab: "lanxi"},
tv: { label: "TVアニメ版", tab: "tv"},
movie1: { label: "劇場版1", tab: "movie1"},
movie2: { label: "劇場版2", tab: "movie2"},
movie3: { label: "劇場版3", tab: "movie3"},
movie4: { label: "劇場版4", tab: "movie4"},
bangai: { label: "番外編漫画", tab: "bangai"}
};
var ERA_WORKS = ["映画1", "映画2", "TV版", "蓝溪镇"];
/* 本体の TIMELINE_AGE_BASE と同じ（年齢表の基礎キャラクター） */
var AGE_BASE = [
{ names: ["小黑"], label: "小黑"},
{ names: ["无限"], label: "无限"},
{ names: ["鹿野"], label: "鹿野"},
{ names: ["老君"], label: "老君"},
{ names: ["清凝", "李清凝"], label: "清凝"},
{ names: ["玄离"], label: "玄離／阿根"},
{ names: ["风息"], label: "風息"},
{ names: ["虚淮"], label: "虚淮"},
{ names: ["洛竹"], label: "洛竹"},
{ names: ["天虎"], label: "天虎"}
];

/* ---- 資料プールと索引（本体 HistoryView の取得プールと同じ） ---- */
function poolByType(t) { return materials.filter(function (m) { return hasType(m, t);});}
var lanxiPool = poolByType("蓝溪镇");
var jieqiPoolAll = poolByType("節気絵");
var kisetsuPoolAll = poolByType("季節絵");
var birthdayPool = poolByType("誕生日");
var settingPoolAll = poolByType("設定資料集");
var tvPoolAll = poolByType("TVアニメ版").concat(poolByType("TV"));
var bangaiPoolAll = poolByType("电影番外");
function preferImage(map, n, m) {
var prev = map[n];
if (!prev || (gatedImageUrl(prev) == null && gatedImageUrl(m)!= null)) map[n] = m;
}
var chapterMatByNum = {}, tvMatByNum = {}, bangaiMatByNum = {};
lanxiPool.forEach(function (m) { var n = chapterNumber(m.title); if (n!= null) preferImage(chapterMatByNum, n, m);});
tvPoolAll.forEach(function (m) {
if (isTrailerMaterial(m)) return;
var n = episodeNumber(m.title);
if (n!= null) preferImage(tvMatByNum, n, m);
});
bangaiPoolAll.forEach(function (m) { var n = episodeNumOf(m, "bangai"); if (n!= null) preferImage(bangaiMatByNum, n, m);});
/* 劇場版の中国ポスター（本体 chinesePosterOf と同じ選び方） */
function chinesePosterOf(which) {
var pool = materials.filter(function (m) {
return posterMovieOf(m) === which && gatedImageUrl(m)!= null &&!/日本|日版/.test(m.title);
}).sort(function (a, b) { return (a.postedAt || "").localeCompare(b.postedAt || "");});
return pool.filter(function (m) { return /最終ポスター|终极海报|主海报/.test(m.title);})[0] || pool[0] || null;
}
var moviePosters = { movie1: chinesePosterOf("m1"), movie2: chinesePosterOf("m2")};
/* 本体の settingBookOf と同じ */
function settingBookOfE(pool) {
return pool.filter(function (m) {
return [m.url, m.url2, m.url3].some(function (u) { return u && u.indexOf("784737898490") >= 0;});
})[0] || pool.filter(function (m) { return hasType(m, "本");})[0] || null;
}
var settingBook = settingBookOfE(settingPoolAll);

/* ---- 判明した話リンク（本体 revealedLinksOf / sourceLinksOf /
historyLinksOf と同じ。藍渓鎮が常に先頭） ---- */
function chapterRefsOf(chapter) {
var nums = [], re = /第([0-9一二三四五六七八九十百零]+)[話话]/g, m;
while ((m = re.exec(chapter))!== null) {
var n = kanjiNumber(m[1]);
if (n!= null && nums.indexOf(n) < 0) nums.push(n);
}
return nums;
}
function revealedLinksOfE(e) {
var stored = [];
(e.revealedIn || []).forEach(function (l) {
if (REVEALED_WORKS[l.work]) stored.push({ work: l.work, episodes: (l.episodes || []).slice()});
});
if (stored.length) return stored;
var nums = e.chapter? chapterRefsOf(e.chapter): [];
return nums.length? [{ work: "lanxi", episodes: nums}]: [];
}
function sourceLinksOfE(e) {
var source = e.sourceText;
if (!source) return [];
var links = [];
var push = function (work, episodes) {
var existing = null;
links.forEach(function (l) { if (l.work === work) existing = l;});
if (existing) episodes.forEach(function (n) { if (existing.episodes.indexOf(n) < 0) existing.episodes.push(n);});
else links.push({ work: work, episodes: episodes.slice()});
};
String(source).split(/[，、,]/).forEach(function (seg) {
var nums = [], m;
var re = /第?(\d+)[話话]/g;
while ((m = re.exec(seg))!== null) {
var n = Number(m[1]);
if (isFinite(n) && nums.indexOf(n) < 0) nums.push(n);
}
if (/藍渓鎮|蓝溪镇/.test(seg)) push("lanxi", nums);
else if (/TV|アニメ/.test(seg)) push("tv", nums);
var mre = /(?:劇場版|映画)([1-4])/g;
while ((m = mre.exec(seg))!== null) push("movie" + m[1], []);
});
return links;
}
function historyLinksOfE(e) {
var stored = revealedLinksOfE(e);
var links = stored.length? stored: sourceLinksOfE(e);
return links.slice().sort(function (a, b) {
return (a.work === "lanxi"? 0: 1) - (b.work === "lanxi"? 0: 1);
});
}
function citesSettingBookE(e) {
return!!e.sourceText && /設定資料集|设定资料集|設定集|设定集/.test(e.sourceText);
}
/* 本体の sekkiPictureForCite と同じ */
function sekkiPictureForCiteE(cite, pool) {
if (cite.year == null || cite.term == null) return null;
return pool.filter(function (m) {
return m.postedAt!= null && seasonTermOf(m) === cite.term && seasonCycleYear(m.postedAt) === cite.year;
})[0] || null;
}
function chapterSubtitleOf(title) {
return String(title || "").replace(/^第[0-9一二三四五六七八九十百零]+[话話]/, "").replace(/[～~]/g, " ").trim();
}
function bangaiCoreTitleOf(title) {
var inner = /《(.+?)》/.exec(String(title || ""));
return (inner? inner[1]: String(title || "")).trim();
}

/* ---- 記録アイコン（本体 HistoryRecordIcon と同じ: 画像は1件のみ） ---- */
function recordIconHtml(e) {
var links = historyLinksOfE(e);
var eraWork = null;
ERA_WORKS.forEach(function (w) { if (eraWork == null && e.eraLabel.indexOf(w) >= 0) eraWork = w;});
var sekkiCite = sekkiCiteOf(e);
var settingCite = citesSettingBookE(e);
function withImage(m) { return m!= null && gatedImageUrl(m)!= null? m: null;}
var thumbMat = null, episodeOverlay = null;
function pickEpisodes(byNum, nums) {
for (var i = 0; i < nums.length; i++) {
var hit = withImage(byNum[nums[i]]);
if (hit) return hit;
}
return null;
}
var lanxiLink = null, tvLink = null, bangaiLink = null;
links.forEach(function (l) {
if (l.work === "lanxi") lanxiLink = l;
if (l.work === "tv") tvLink = l;
if (l.work === "bangai") bangaiLink = l;
});
// 1. 『蓝溪镇』の話（第●●話の帯付き）
if (lanxiLink && lanxiLink.episodes.length) {
var hit1 = pickEpisodes(chapterMatByNum, lanxiLink.episodes);
if (hit1) {
thumbMat = hit1;
episodeOverlay = lanxiLink.episodes.map(function (n) { return "第" + n + "話";}).join("・");
}
}
// 2. 劇場版（中国ポスター）
if (!thumbMat) {
["movie1", "movie2"].forEach(function (work) {
if (thumbMat) return;
if (!links.some(function (l) { return l.work === work;})) return;
var poster = withImage(moviePosters[work]);
if (poster) thumbMat = poster;
});
}
// 3. TVアニメ→番外編漫画の話
if (!thumbMat) {
[["tv", tvLink, tvMatByNum], ["bangai", bangaiLink, bangaiMatByNum]].forEach(function (trio) {
if (thumbMat) return;
var link = trio[1], byNum = trio[2];
if (!link ||!link.episodes.length) return;
var hit = pickEpisodes(byNum, link.episodes);
if (hit) {
thumbMat = hit;
episodeOverlay = link.episodes.map(function (n) { return "第" + n + "話";}).join("・");
}
});
}
function eraMatch(pool) {
if (eraWork == null) return null;
return pool.filter(function (m) {
return m.pictureEra!= null && m.pictureEra.indexOf(eraWork) >= 0 && gatedImageUrl(m)!= null;
})[0] || null;
}
function dateMatch(pool) {
return pool.filter(function (m) {
return m.pictureDate!= null &&
normalizeEraLabelText(m.pictureDate) === normalizeEraLabelText(e.eraLabel) &&
gatedImageUrl(m)!= null;
})[0] || null;
}
// 4. 節気絵（日時→引用元の絵→絵の時代）
if (!thumbMat) {
thumbMat = dateMatch(jieqiPoolAll) ||
(sekkiCite? withImage(sekkiPictureForCiteE(sekkiCite, jieqiPoolAll)): null) ||
eraMatch(jieqiPoolAll);
}
// 5. 季節絵→誕生日絵
if (!thumbMat) thumbMat = dateMatch(kisetsuPoolAll) || eraMatch(kisetsuPoolAll);
if (!thumbMat) thumbMat = dateMatch(birthdayPool) || eraMatch(birthdayPool);
// 6. 設定資料集の表紙
if (!thumbMat && settingCite) thumbMat = withImage(settingBook);
if (thumbMat) {
return '<a class="htl-icon" href="#/material/' + encodeURIComponent(thumbMat.id) + '" aria-label="資料「' + esc(cleanXTitle(thumbMat.title)) + '」を開く">' +
imgTag(gatedImageUrl(thumbMat), cleanXTitle(thumbMat.title), "htl-icon-img", "htl-icon-glyph") +
(episodeOverlay? '<span class="htl-overlay">' + esc(episodeOverlay) + "</span>": "") + "</a>";
}
var firstLink = links[0] || null;
var iconWorkLabel = firstLink
? (REVEALED_WORKS[firstLink.work]? REVEALED_WORKS[firstLink.work].label: null)
: eraWork? workLabel(eraWork): sekkiCite? "節気絵": settingCite? "設定資料集": null;
if (iconWorkLabel) {
var href = firstLink && firstLink.work === "lanxi"? "#/list?type=" + encodeURIComponent("蓝溪镇")
: firstLink? "#/materials?tab=" + REVEALED_WORKS[firstLink.work].tab
: sekkiCite? "#/list?type=" + encodeURIComponent("節気絵")
: settingCite? "#/list?type=" + encodeURIComponent("設定資料集")
: "#/materials";
return '<a class="htl-icon-label" href="' + href + '" aria-label="' + esc(iconWorkLabel) + 'を開く"><span>' + esc(iconWorkLabel) + "</span></a>";
}
return '<span class="htl-icon-blank" aria-hidden="true"></span>';
}

/* ---- 年齢表（本体 HistoryEventPopup の年齢計算と同じ） ---- */
function eraElapsedOf(yearsBefore) {
if (yearsBefore == null) return null;
if (yearsBefore > 0) return -yearsBefore;
if (yearsBefore === 0) return 0;
return -yearsBefore - 1;
}
var birthElapsedByName = {}, deathElapsedByName = {};
historyEvents.forEach(function (ev) {
var el = eraElapsedOf(ev.yearsBefore);
if (el == null) return;
var birth = /^(.+?)(?:が生まれる|[\s　]*誕生)/.exec(ev.event || "");
if (birth && birth[1]) {
var bname = normalizeTimelineName(birth[1].trim());
if (!(bname in birthElapsedByName)) birthElapsedByName[bname] = el;
}
if (/亡くな|犠牲にな/.test(ev.event || "")) {
var subj = /^(.{1,8}?)が/.exec(ev.event || "");
if (subj && subj[1]) {
var dname = normalizeTimelineName(subj[1]);
if (!(dname in deathElapsedByName)) deathElapsedByName[dname] = el;
}
}
});
function noteAgesOf(note) {
var map = {};
if (!note) return map;
String(note).split(/[／\/]/).forEach(function (part) {
var m = /^(.+?)(\d+(?:〜\d+)?歳(?:以上|以下)?)$/.exec(part.trim());
if (m) map[normalizeTimelineName(m[1])] = m[2];
});
return map;
}
function ageDisplayOf(a) {
if (a.le && a.max != null) return a.max + "歳以下";
if (a.plus || a.max == null) return a.min + "歳以上";
if (a.max === a.min) return a.min + "歳";
return a.min + "〜" + a.max + "歳";
}
/* 戻り値: { kind: "ok", text} | { kind: "hidden"} | { kind: "unknown"} */
function timelineAgeFor(charName, charAge, entry, entryElapsed) {
var death = deathElapsedByName[charName];
if (entryElapsed!= null && death!= null && entryElapsed > death) return { kind: "hidden"};
var noted = noteAgesOf(entry.note)[charName];
if (noted) return { kind: "ok", text: noted};
if (entryElapsed == null) return { kind: "unknown"};
var birth = birthElapsedByName[charName];
if (birth!= null) {
if (entryElapsed < birth) return { kind: "hidden"};
if (entryElapsed === birth) return { kind: "ok", text: "0歳"};
}
var parsed = parseAgeOf(charAge);
if (parsed) {
var shifted = {
min: parsed.min + entryElapsed - (MOVIE1_OFFSET - 1),
max: parsed.max == null? null: parsed.max + entryElapsed - (MOVIE1_OFFSET - 1),
plus: parsed.plus,
le: parsed.le
};
if ((shifted.max!= null? shifted.max: shifted.min) < 0) return { kind: "hidden"};
if (shifted.min < 0) shifted = { min: 0, max: shifted.max, plus: shifted.plus, le: shifted.le};
return { kind: "ok", text: ageDisplayOf(shifted)};
}
if (birth!= null) return { kind: "ok", text: (entryElapsed - birth) + "歳"};
return { kind: "unknown"};
}
function resolveChar(name) {
return characters.filter(function (c) {
return charNameParts(c)[0] === name || c.nameJp === name || (name === "清凝" && charNameParts(c)[0] === "李清凝");
})[0] || null;
}

/* ---- 詳細ポップアップ（本体 HistoryEventPopup と同じ項目） ---- */
var modal = null;
function closePopup() {
if (modal) modal.innerHTML = "";
document.removeEventListener("keydown", onPopupKey);
}
function onPopupKey(ev) { if (ev.key === "Escape") closePopup();}
function relRowHtml(m, label, fallbackText, fallbackHref) {
var href = m? "#/material/" + encodeURIComponent(m.id): fallbackHref;
var thumb = m
? imgTag(gatedImageUrl(m), cleanXTitle(m.title), "htl-rel-img", "htl-rel-glyph")
: '<span class="htl-rel-tile" aria-hidden="true">' + esc(fallbackText) + "</span>";
return '<a class="htl-rel" href="' + href + '" aria-label="' + esc(label) + 'を開く">' + thumb +
'<span class="htl-rel-label">' + esc(label) + "</span></a>";
}
function openPopup(e) {
var links = historyLinksOfE(e);
var lanxiLink = null, tvLink = null, bangaiLink = null;
links.forEach(function (l) {
if (l.work === "lanxi") lanxiLink = l;
if (l.work === "tv") tvLink = l;
if (l.work === "bangai") bangaiLink = l;
});
var chapterNums = lanxiLink? lanxiLink.episodes: [];
var chapterMats = chapterNums.map(function (n) {
var matches = lanxiPool.filter(function (mm) { return chapterNumber(mm.title) === n;});
return { n: n, m: matches.filter(function (mm) { return gatedImageUrl(mm)!= null;})[0] || matches[0] || null};
});
var tvMats = (tvLink? tvLink.episodes: []).map(function (n) {
return { n: n, m: tvPoolAll.filter(function (mm) { return!isTrailerMaterial(mm) && episodeNumber(mm.title) === n;})[0] || null};
});
var bangaiMats = (bangaiLink? bangaiLink.episodes: []).map(function (n) {
return { n: n, m: bangaiPoolAll.filter(function (mm) { return episodeNumOf(mm, "bangai") === n;})[0] || null};
});
var eraWork = null;
ERA_WORKS.forEach(function (w) { if (eraWork == null && e.eraLabel.indexOf(w) >= 0) eraWork = w;});
var sekkiCite = sekkiCiteOf(e);
var jieqiForPopup = eraWork!= null || sekkiCite!= null? jieqiPoolAll: [];
var kisetsuForPopup = eraWork!= null? kisetsuPoolAll: [];
var sekkiMat = sekkiCite? sekkiPictureForCiteE(sekkiCite, jieqiForPopup): null;
var settingCite = citesSettingBookE(e);
var eraPictures = jieqiForPopup.concat(kisetsuForPopup).filter(function (m) {
return (eraWork!= null && m.pictureEra!= null && m.pictureEra.indexOf(eraWork) >= 0) ||
(m.pictureDate!= null && normalizeEraLabelText(m.pictureDate) === normalizeEraLabelText(e.eraLabel));
}).sort(function (a, b) { return (a.postedAt || "").localeCompare(b.postedAt || "");});
/* 年齢表: 年齢が分かるキャラクターだけ（不明・未生・没は出さない） */
var entryElapsed = eraElapsedOf(e.yearsBefore);
var ageRows = [], seenKeys = {};
function pushAgeRow(label, charName) {
var c = resolveChar(charName);
var key = c? "c:" + c.id: "n:" + charName;
if (seenKeys[key]) return;
seenKeys[key] = 1;
var age = timelineAgeFor(c? charNameParts(c)[0]: normalizeTimelineName(charName), c? c.age: null, e, entryElapsed);
if (age.kind!== "ok") return;
ageRows.push({ label: label, charId: c? c.id: null, text: age.text});
}
AGE_BASE.forEach(function (base) {
var c = null;
base.names.forEach(function (n) { if (!c) c = resolveChar(n);});
pushAgeRow(base.label, c? charNameParts(c)[0]: base.names[0]);
});
var linkedWorkLabel = null;
if (links.length) {
var labels = [];
var pushCast = function (mats) {
mats.forEach(function (x) {
(x.m? (x.m.charaNames || []): []).forEach(function (nm) { pushAgeRow(nm, nm);});
});
};
var pushMovieCast = function (appearanceKey) {
characters.forEach(function (c) {
var apps = [];
(c.appearances || []).forEach(function (a) {
String(a).split("\n").forEach(function (p) { apps.push(p.trim());});
});
if (apps.indexOf(appearanceKey) >= 0) pushAgeRow(charNameParts(c)[0], charNameParts(c)[0]);
});
};
links.forEach(function (link) {
var opt = REVEALED_WORKS[link.work];
if (!opt) return;
labels.push(link.work === "lanxi"? "『藍渓鎮』": "「" + opt.label + "」");
if (link.work === "lanxi") pushCast(chapterMats);
else if (link.work === "tv") pushCast(tvMats);
else if (link.work === "bangai") pushCast(bangaiMats);
else if (link.work === "movie1") pushMovieCast("劇場版");
else if (link.work === "movie2") pushMovieCast("劇場版2");
});
linkedWorkLabel = labels.join("・");
} else if (eraWork!= null) {
linkedWorkLabel = eraWork === "蓝溪镇"? "『藍渓鎮』": "「" + workLabel(eraWork) + "」";
var appearanceKey = eraWork === "映画1"? "劇場版": eraWork === "映画2"? "劇場版2": eraWork === "TV版"? "アニメ": "藍渓鎮";
characters.forEach(function (c) {
var apps = [];
(c.appearances || []).forEach(function (a) {
String(a).split("\n").forEach(function (p) { apps.push(p.trim());});
});
if (apps.indexOf(appearanceKey) >= 0) pushAgeRow(charNameParts(c)[0], charNameParts(c)[0]);
});
}
var h = '<div class="modal-backdrop" id="tl-backdrop">' +
'<div class="htl-card" role="dialog" aria-modal="true" aria-label="' + esc(e.eraLabel) + 'の出来事の詳細">' +
'<div class="htl-pop-head"><h3 class="htl-pop-era">' + esc(e.eraLabel) + "</h3>" +
'<button type="button" class="htl-close" id="tl-pop-close">閉じる</button></div>';
if (e.tournament) h += '<div><span class="htl-chip-tournament">第' + esc(e.tournament) + "回大会</span></div>";
h += '<p class="htl-pop-event">・' + esc(e.event || "") + "</p>";
if (ageRows.length) {
h += '<div class="htl-pop-sec"><p class="htl-pop-h">その時代の年齢' +
(linkedWorkLabel? '<span class="htl-age-note">（' + esc(linkedWorkLabel) + "の登場キャラクターを含む）</span>": "") + "</p>" +
'<div class="htl-age-tbl"><table><tbody>' + ageRows.map(function (row) {
return "<tr><td class=\"htl-age-name\">" + (row.charId
? '<a href="#/character/' + encodeURIComponent(row.charId) + '" aria-label="キャラクター「' + esc(row.label) + '」を開く">' + esc(row.label) + "</a>"
: esc(row.label)) + '</td><td class="htl-age-val">' + esc(row.text) + "</td></tr>";
}).join("") + "</tbody></table></div></div>";
}
if (!links.length && e.chapter) {
h += '<p class="htl-chapter-line"><span class="htl-pop-h" style="margin-right:4px">判明した話</span>' + esc(e.chapter) + "</p>";
}
if (links.length) {
h += '<div class="htl-pop-sec">' + (e.sourceText? "": '<p class="htl-pop-h">判明した話</p>') + '<div class="htl-rel-list">';
links.forEach(function (link) {
var opt = REVEALED_WORKS[link.work];
if (!opt) return;
if (link.work === "lanxi" && chapterNums.length) {
chapterMats.forEach(function (x) {
var sub = x.m? chapterSubtitleOf(x.m.title): "";
h += relRowHtml(x.m, "『藍渓鎮』第" + x.n + "話" + (sub? "「" + sub + "」": ""), "蓝溪镇", "#/list?type=" + encodeURIComponent("蓝溪镇"));
});
} else if (link.work === "tv" && link.episodes.length) {
tvMats.forEach(function (x) {
h += relRowHtml(x.m, "TVアニメ版 第" + x.n + "話", "TV版", "#/materials?tab=tv");
});
} else if (link.work === "bangai" && link.episodes.length) {
bangaiMats.forEach(function (x) {
var core = x.m? bangaiCoreTitleOf(x.m.title): "";
h += relRowHtml(x.m, "番外編漫画 第" + x.n + "話" + (core? "《" + core + "》": ""), "番外編", "#/materials?tab=bangai");
});
} else {
h += relRowHtml(null, opt.label, opt.label, "#/materials?tab=" + opt.tab);
}
});
h += "</div></div>";
}
if (sekkiCite) {
h += '<div class="htl-pop-sec"><p class="htl-pop-h">引用元の節気絵</p><div class="htl-rel-list">' +
relRowHtml(sekkiMat,
sekkiMat? "節気絵「" + cleanXTitle(sekkiMat.title) + "」" + (sekkiCite.year? "（" + sekkiCite.year + "年）": ""): "節気絵",
"節気絵", "#/list?type=" + encodeURIComponent("節気絵")) + "</div></div>";
}
if (settingCite) {
h += '<div class="htl-pop-sec"><p class="htl-pop-h">引用元の設定資料集</p><div style="margin-top:6px">';
if (settingBook) {
var priceLabel = [
settingBook.price!= null && settingBook.price > 0? settingBook.price.toLocaleString() + " 元": null,
settingBook.priceJp!= null && settingBook.priceJp > 0? settingBook.priceJp.toLocaleString() + " 円": null
].filter(Boolean).join("／");
var brows = [{ label: "書名", value: cleanXTitle(settingBook.title)}];
if (settingBook.releaseAt) brows.push({ label: "発売日", value: fmtDate(settingBook.releaseAt)});
if (priceLabel) brows.push({ label: "価格", value: priceLabel});
if (settingBook.isbn) brows.push({ label: "ISBN", value: settingBook.isbn});
if (settingBook.saleMethod) brows.push({ label: "販売方法", value: settingBook.saleMethod});
var isTaobaoBook = [settingBook.url, settingBook.url2, settingBook.url3].some(function (u) { return u && u.indexOf("784737898490") >= 0;});
h += '<div class="book-panel"><div style="display:flex;gap:12px;align-items:flex-start">' +
'<a href="#/material/' + encodeURIComponent(settingBook.id) + '" aria-label="設定資料集「' + esc(cleanXTitle(settingBook.title)) + '」の資料ページを開く" style="flex:0 0 auto">' +
imgTag(gatedImageUrl(settingBook), cleanXTitle(settingBook.title), "htl-book-img", "htl-book-glyph") + "</a>" +
'<dl class="book-dl">' + brows.map(function (r) {
return "<div><dt>" + esc(r.label) + "</dt><dd>" + esc(r.value) + "</dd></div>";
}).join("") + "</dl></div>" +
(isTaobaoBook? '<a class="taobao-btn" href="' + BANGAI_SETTING_BOOK_TAOBAO_URL + '" target="_blank" rel="noopener" aria-label="設定資料集のタオバオ商品ページを開く">タオバオで見る</a>': "") + "</div>";
} else {
h += '<div class="htl-rel-list">' + relRowHtml(null, "設定資料集", "設定資料集", "#/list?type=" + encodeURIComponent("設定資料集")) + "</div>";
}
h += "</div></div>";
}
if (eraPictures.length) {
h += '<div class="htl-pop-sec"><p class="htl-pop-h">この時代を描いた絵</p><div class="htl-rel-list">' +
eraPictures.map(function (m) {
var kindLabel = hasType(m, "季節絵")? "季節絵": "節気絵";
var year = (m.postedAt || "").slice(0, 4);
var label = /^\d{4}$/.test(year)? year + "年" + kindLabel: kindLabel + "「" + cleanXTitle(m.title) + "」";
return relRowHtml(m, label, kindLabel, "#/material/" + encodeURIComponent(m.id));
}).join("") + "</div></div>";
}
if (e.detail && e.detail.trim()) {
h += '<div class="htl-detail"><p class="htl-pop-h">詳細</p><p class="htl-detail-text">' + esc(e.detail) + "</p></div>";
}
h += "</div></div>";
modal.innerHTML = h;
fixImages(modal);
modal.querySelector("#tl-pop-close").addEventListener("click", closePopup);
modal.querySelector("#tl-backdrop").addEventListener("click", function (ev) {
if (ev.target === ev.currentTarget) closePopup();
});
document.addEventListener("keydown", onPopupKey);
}

/* ---- 検索（本体 HistoryView の1つの検索窓と同じ規則） ---- */
var state = { text: "", charaId: null, open: false};
function charaMatchFields(c) {
var fields = charNameParts(c).slice();
[c.nameJp, c.yomi, c.jpYomi, c.pinyin].forEach(function (f) { if (f) fields.push(f);});
return fields;
}
function charaMatchesQuery(c, q) {
return charaMatchFields(c).some(function (f) {
return f!== "" && normalizeTimelineText(f).toLowerCase().indexOf(q) >= 0;
});
}
/* 本体の timelineEventsForCharacter と同じ（1文字名は独立した
単語として立つ場合だけ） */
var TL_EDGE = "[\\s　、。，．・：；！？「」（）『』／…―]";
function tlTextHasStandaloneName(text, name) {
var escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
return new RegExp("(?:^|" + TL_EDGE + ")" + escaped + "(?:" + TL_EDGE + "|[がをにへとのではもや]|誕|诞|$)").test(text);
}
function tlEventsForName(name, nameJp) {
var needles = {}, singles = {};
[name, nameJp].forEach(function (raw) {
if (!raw) return;
var n = normalizeTimelineName(raw);
if (n.length >= 2) needles[n] = 1;
else if (n.length === 1) singles[n] = 1;
});
if (needles["李清凝"]) needles["清凝"] = 1;
var list = Object.keys(needles), singleList = Object.keys(singles);
if (!list.length &&!singleList.length) return [];
return historyEvents.filter(function (e) {
var texts = [normalizeTimelineText(e.event || ""), normalizeTimelineText(e.eventOriginal || "")];
return texts.some(function (t) {
return list.some(function (n) { return t.indexOf(n) >= 0;}) ||
singleList.some(function (n) { return tlTextHasStandaloneName(t, n);});
});
});
}
function selectedChara() {
return characters.filter(function (c) { return c.id === state.charaId;})[0] || null;
}
function visibleEvents() {
var sel = selectedChara();
if (sel) {
var ids = {};
charNameParts(sel).forEach(function (n) {
tlEventsForName(n, sel.nameJp).forEach(function (e) { ids[e.id] = 1;});
});
return historyEvents.filter(function (e) { return ids[e.id];});
}
var q = normalizeTimelineText(state.text.trim()).toLowerCase();
if (!q) return historyEvents;
if (isNeverSearchQuery(state.text)) return [];
var ids2 = {};
historyEvents.forEach(function (e) {
var fields = [e.eraLabel, e.eraOriginal || "", e.event || "", e.eventOriginal || "", e.sourceText || "", e.note || "", e.detail || "", e.chapter || ""];
if (fields.some(function (f) { return normalizeTimelineText(f).toLowerCase().indexOf(q) >= 0;})) ids2[e.id] = 1;
});
characters.forEach(function (c) {
if (!charaMatchesQuery(c, q)) return;
charNameParts(c).forEach(function (n) {
tlEventsForName(n, c.nameJp).forEach(function (e) { ids2[e.id] = 1;});
});
});
return historyEvents.filter(function (e) { return ids2[e.id];});
}
function suggestions() {
var q = normalizeTimelineText(state.text.trim()).toLowerCase();
if (!state.open ||!q || isNeverSearchQuery(state.text)) return null;
return characters.filter(function (c) { return charaMatchesQuery(c, q);}).slice(0, 12);
}

/* ---- 黑咻マーカー（本体のスクロール連動そのまま） ---- */
var markerState = null;
function teardownMarker() {
if (!markerState) return;
window.removeEventListener("scroll", markerState.onScroll);
window.removeEventListener("resize", markerState.onScroll);
if (markerState.poller) clearInterval(markerState.poller);
if (markerState.settleTimer) clearTimeout(markerState.settleTimer);
if (markerState.raf) cancelAnimationFrame(markerState.raf);
markerState = null;
}
function installMarker(rail, marker, bubble) {
teardownMarker();
var groupEls = Array.prototype.slice.call(rail.querySelectorAll("[data-era-label]"));
var curEra = "";
var st = { raf: 0, settleTimer: null, poller: null, onScroll: null};
function update() {
if (!document.contains(rail)) { teardownMarker(); return;}
var rect = rail.getBoundingClientRect();
var total = rail.offsetHeight;
if (total <= 0) return;
var travelled = Math.min(Math.max(window.innerHeight * 0.5 - rect.top, 0), total);
var maxY = Math.max(total - 40, 0);
var y = (travelled / total) * maxY;
marker.style.transform = "translateY(" + y.toFixed(1) + "px)";
var label = groupEls.length? groupEls[0].getAttribute("data-era-label"): "";
groupEls.forEach(function (g) { if (g.offsetTop <= y + 24) label = g.getAttribute("data-era-label");});
if (label && label!== curEra) { curEra = label; bubble.textContent = label;}
}
st.onScroll = function () {
update();
marker.classList.add("heixiu-scrolling");
if (!st.raf) st.raf = requestAnimationFrame(function () { st.raf = 0; update();});
if (st.settleTimer) clearTimeout(st.settleTimer);
st.settleTimer = setTimeout(function () {
marker.classList.remove("heixiu-scrolling");
update();
}, 160);
};
st.poller = setInterval(update, 300);
markerState = st;
window.addEventListener("scroll", st.onScroll, { passive: true});
window.addEventListener("resize", st.onScroll);
update();
}

/* ---- 描画 ---- */
app.innerHTML = topBack() + sectionTitle("TimeLine") +
'<div class="htl-search">' +
'<label class="sr-only" for="timeline-search">検索：TimeLineを絞り込む</label>' +
'<input id="timeline-search" type="search" placeholder="フリー検索" aria-label="フリー検索：キャラクター・出来事・日時・引用元などで探す" maxlength="100">' +
'<div id="tl-suggest"></div></div>' +
'<div id="tl-note"></div><div id="tl-body"></div><div id="tl-modal"></div>';
var input = app.querySelector("#timeline-search");
var suggestHost = app.querySelector("#tl-suggest");
var noteHost = app.querySelector("#tl-note");
var bodyHost = app.querySelector("#tl-body");
modal = app.querySelector("#tl-modal");

function drawSuggest() {
var sugs = suggestions();
if (!state.open || state.text.trim() === "") { suggestHost.innerHTML = ""; return;}
var inner = "";
if (sugs && sugs.length) {
inner = sugs.map(function (c) {
var parts = charNameParts(c);
var primary = parts[0] || c.name;
return '<li><button type="button" class="htl-sug" data-sug="' + esc(c.id) + '" aria-label="' + esc(primary) + 'でTimeLineを絞り込む">' +
imgTag(c.imageUrl, primary, "htl-sug-face", "htl-sug-face htl-sug-glyph") +
'<span style="min-width:0"><span class="htl-sug-name">' + esc(primary) +
(c.nameJp && c.nameJp !== primary ? '<span class="htl-sug-jp">' + esc(maskHiddenNames(c.nameJp)) + "</span>" : "") + "</span>" +
(parts.length > 1? '<span class="htl-sug-alias">' + esc(maskHiddenNames(parts.slice(1).join("、"))) + "</span>": "") +
"</span></button></li>";
}).join("");
} else {
inner = '<li class="htl-sug-note">「' + esc(state.text.trim()) + '」に合うキャラクター候補はありません。項目の本文で検索しています。</li>';
}
suggestHost.innerHTML = '<button type="button" class="htl-backdrop" aria-label="キャラクター候補を閉じる" id="tl-sug-close"></button>' +
'<ul class="htl-suggest" aria-label="キャラクター候補">' + inner + "</ul>";
fixImages(suggestHost);
suggestHost.querySelector("#tl-sug-close").addEventListener("click", function () {
state.open = false;
drawSuggest();
});
suggestHost.querySelectorAll("[data-sug]").forEach(function (btn) {
btn.addEventListener("click", function () {
var c = characters.filter(function (x) { return x.id === btn.getAttribute("data-sug");})[0];
if (!c) return;
state.charaId = c.id;
state.text = charNameParts(c)[0] || c.name;
input.value = state.text;
state.open = false;
drawAll();
});
});
}
function drawNote() {
var sel = selectedChara();
var vis = visibleEvents();
if (sel) {
var primary = charNameParts(sel)[0] || sel.name;
noteHost.innerHTML = '<span class="htl-chip">' +
(sel.imageUrl? '<img src="' + esc(sel.imageUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">': "") +
esc(primary) + "が登場する項目：" + vis.length + "件" +
'<button type="button" id="tl-chip-clear" aria-label="' + esc(primary) + 'の絞り込みを解除">✕</button></span>';
noteHost.querySelector("#tl-chip-clear").addEventListener("click", function () {
state.charaId = null;
state.text = "";
input.value = "";
state.open = false;
drawAll();
});
} else if (state.text.trim()!== "") {
noteHost.innerHTML = '<p class="htl-count">「' + esc(state.text.trim()) + "」を含む項目：" + vis.length + "件</p>";
} else {
noteHost.innerHTML = "";
}
}
function drawBody() {
teardownMarker();
var vis = visibleEvents();
if (!historyEvents.length) {
bodyHost.innerHTML = '<p class="htl-empty">TimeLineの項目はまだ登録されていません。</p>';
return;
}
if (!vis.length) {
var sel = selectedChara();
bodyHost.innerHTML = '<p class="htl-empty">' + (sel
? esc(charNameParts(sel)[0] || sel.name) + "が登場するTimeLineの項目はありません。"
: "「" + esc(state.text.trim()) + "」に合うTimeLineの項目はありません。") + "</p>";
return;
}
/* 本体と同じく eraLabel|yearsBefore|note で連続行をグループ化 */
var groups = [];
vis.forEach(function (e) {
var key = (e.eraLabel || "") + "|" + (e.yearsBefore == null? "": e.yearsBefore) + "|" + (e.note || "");
var last = groups[groups.length - 1];
if (last && last.key === key) last.items.push(e);
else groups.push({ key: key, head: e, items: [e]});
});
bodyHost.innerHTML = '<div class="htl-rail" id="tl-rail">' +
'<div class="htl-spine" aria-hidden="true"></div>' +
'<div class="ruler-ticks htl-ticks" aria-hidden="true"></div>' +
'<div class="htl-marker" id="tl-marker" aria-hidden="true">' +
'<div class="htl-bubble" id="tl-bubble">' + esc(groups[0].head.eraLabel || "") + "</div>" +
'<div class="heixiu-hop"><span class="htl-cat">' +
'<img class="heixiu-img heixiu-front" src="assets/heixiu-front.png" alt="">' +
'<img class="heixiu-img heixiu-closed" src="assets/heixiu-closed.png" alt="">' +
'<img class="heixiu-img heixiu-side" src="assets/heixiu-side.png" alt="">' +
"</span></div>" +
'<div class="heixiu-shadow htl-shadow"></div></div>' +
'<ol class="htl-list">' + groups.map(function (g) {
return '<li class="htl-group" data-era-label="' + esc(g.head.eraLabel || "") + '">' +
'<h3 class="htl-era">' + esc(g.head.eraLabel || "") + "</h3>" +
'<ul class="htl-items">' + g.items.map(function (item) {
return '<li class="htl-line">' + recordIconHtml(item) +
'<div style="min-width:0;flex:1"><button type="button" class="htl-ev" data-ev="' + esc(item.id) + '" aria-label="「' + esc(item.event || "") + '」の詳細を表示">' + esc(item.event || "") + "</button>" +
(item.tournament? '<div class="htl-line-meta"><span class="htl-chip-tournament" style="margin-top:0">第' + esc(item.tournament) + "回大会</span></div>": "") +
"</div></li>";
}).join("") + "</ul></li>";
}).join("") + "</ol></div>";
fixImages(bodyHost);
bodyHost.querySelectorAll("[data-ev]").forEach(function (btn) {
btn.addEventListener("click", function () {
var ev = historyEvents.filter(function (x) { return x.id === btn.getAttribute("data-ev");})[0];
if (ev) openPopup(ev);
});
});
installMarker(bodyHost.querySelector("#tl-rail"), bodyHost.querySelector("#tl-marker"), bodyHost.querySelector("#tl-bubble"));
}
function drawAll() { drawSuggest(); drawNote(); drawBody();}
input.addEventListener("input", function () {
state.text = input.value;
state.charaId = null;
state.open = true;
drawAll();
});
input.addEventListener("focus", function () {
state.open = true;
drawSuggest();
});
drawAll();
}

  /* ---------------- URL（本体の LinksView と同じ構成） ----------------
     セグメントピルバー（解析／Fan／情報系／炎上、スクロール連動で
     塗りピルが移動し、タップでそのセクションへスクロール）の下に
     各セクションを縦に並べる。各行は本体の SiteList と同じ:
     40pxの丸アイコン（ブランドグリフ、無ければ Compass）＋
     サイト名（中国語名を添える）＋説明で、ホスト名・URL文字列は
     表示しない（本体の showHost=false と同じ）。档案室は WeChat
     ミニプログラム行（バンドルアイコン画像＋パス＋コピー案内、
     タップでパスをコピー）。炎上の Weibo 行と腾讯新闻行は、
     本体 LinksView が bundled リストから URL で付け直すのと同じ
     detail をここでも URL から付け直し、外部へ直接飛ばず
     アプリ内の詳細ページを開く。オーナー専用の編集コントロール
     （サイトを追加／表で編集／各行の編集）は
     公開版には出さない。 */
  var ENJYOU_WEIBO_URL = "https://weibo.com/7625966714/OkONuA7mB?refer_flag=1001030103_";
  var ENJYOU_TENCENT_URL = "https://news.qq.com/rain/a/20240624A01JIP00";
  /* 本体の ANALYSIS_ENTRY_DEFAULT と同じ（書き出しデータに
     analysisEntry のオーナー編集があればそちらを優先し、
     空欄の項目はこの既定へ戻す——本体の LinksView と同じ） */
  var ANALYSIS_ENTRY_DEFAULT = {
    title: "显微镜下的罗小黑",
    subtitle: "澂笛の解析動画",
    description: "拾言録の運営者・澂笛がbilibiliで公開している羅小黒の解析動画を、学前篇／TVアニメ版／劇場版／蓝溪镇などのタブで一覧できます。"
  };
  /* 本体の Lucide アイコン（Compass は SiteList のプレース
     ホルダ、stroke-width 1.6・20px。ChevronRight / ExternalLink /
     Copy は 16px・stroke-width 2） */
  function compassSvg() {
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>';
  }
  function chevronRightSvg() {
    return '<svg class="links-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
  }
  function externalLinkSvg() {
    return '<svg class="links-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
  }
  function copySvg() {
    return '<svg class="links-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
  }
  /* 本体の SiteList の1行（WeChat 行は WechatSiteItem） */
  function siteRowHtml(s) {
    var detail = s.url === ENJYOU_WEIBO_URL ? "enjyou-weibo"
      : s.url === ENJYOU_TENCENT_URL ? "enjyou-tencent" : null;
    var nameHtml = '<span class="links-name' + (detail ? " links-name-full" : "") + '">' + esc(s.name) +
      (s.nameCn ? '<span class="links-namecn">' + esc(s.nameCn) + "</span>" : "") + "</span>";
    var descHtml = s.description
      ? '<span class="links-desc">' + esc(s.description) + "</span>" : "";
    if (s.wechatPath) {
      /* アイコンは本体と同じくサイト名から bundled を付け直す
         （bundled リストでアイコンを持つのは档案室のみ） */
      var wxIcon = s.name === "档案室"
        ? '<img class="links-wx-img" src="assets/danganshi-icon.jpg" alt="">'
        : '<span class="links-ic">' + compassSvg() + "</span>";
      return '<li><button type="button" class="links-row" data-wx-copy="' + esc(s.wechatPath) +
        '" aria-label="' + esc(s.name) + 'のミニプログラムパスをコピーする">' +
        wxIcon + '<span class="links-body">' + nameHtml + descHtml +
        '<span class="links-path">' + esc(s.wechatPath) + "</span>" +
        '<span class="links-note" data-wx-note>WeChatで開くミニプログラム（タップでパスをコピー）</span></span>' +
        copySvg() + "</button></li>";
    }
    var glyph = s.url ? brandIconForUrl(s.url) : null;
    var ic = '<span class="links-ic">' + (glyph ? brandGlyphSvg(glyph, 20) : compassSvg()) + "</span>";
    var body = ic + '<span class="links-body">' + nameHtml + descHtml + "</span>";
    if (detail) {
      return '<li><a class="links-row" href="#/' + detail + '" aria-label="' + esc(s.name) + 'の詳細を開く">' +
        body + chevronRightSvg() + "</a></li>";
    }
    if (s.url) {
      return '<li><a class="links-row" href="' + esc(s.url) + '" target="_blank" rel="noopener" aria-label="' +
        esc(s.name) + "（" + esc(s.host || "") + '）を新しいタブで開く">' +
        body + externalLinkSvg() + "</a></li>";
    }
    return '<li><span class="links-row">' + body + "</span></li>";
  }
  function siteListHtml(rows) {
    return '<ul class="links-list">' + rows.map(siteRowHtml).join("") + "</ul>";
  }
  function renderLinks(app) {
    var sites = D.chinaSites || [];
    var ov = D.analysisEntry || {};
    var entry = {
      title: (ov.title && String(ov.title).trim()) || ANALYSIS_ENTRY_DEFAULT.title,
      subtitle: (ov.subtitle && String(ov.subtitle).trim()) || ANALYSIS_ENTRY_DEFAULT.subtitle,
      description: (ov.description && String(ov.description).trim()) || ANALYSIS_ENTRY_DEFAULT.description
    };
    var fan = sites.filter(function (s) { return s.group === "fan"; });
    var info = sites.filter(function (s) { return s.group === "info"; });
    var enj = sites.filter(function (s) { return s.group === "enjyou"; });
    var tabs = [
      { key: "china-sites-analysis", label: "解析" },
      { key: "china-sites-fan", label: "Fan" },
      { key: "china-sites-info", label: "情報系" }
    ];
    if (enj.length) tabs.push({ key: "china-sites-enjyou", label: "炎上" });
    var html = topBack() + sectionTitle("URL");
    html += '<div class="seg-bar" id="links-jump" role="group" aria-label="セクションへのジャンプ" style="margin-bottom:8px">' +
      tabs.map(function (t) {
        return '<button type="button" data-links-jump="' + t.key + '" aria-pressed="' +
          (t.key === "china-sites-analysis" ? "true" : "false") + '">' + esc(t.label) + "</button>";
      }).join("") + "</div>";
    /* 解析は2行（本体 LinksView と同じ、2026-12-31）: 澂笛行
       （オーナー編集があればその文面）と风华黄泉行で、各行が
       その投稿者の一覧（#/chengdi と #/chengdi/fenghua）を開く。
       风华黄泉行も本体と同じくオーナー編集があればその文面を
       優先し、空欄の項目は既定へ戻す */
    var fov = D.analysisEntryFenghua || {};
    var fenghuaEntry = {
      title: (fov.title && String(fov.title).trim()) || "罗小黑战记彩蛋收集",
      subtitle: (fov.subtitle && String(fov.subtitle).trim()) || "风华黄泉の解析動画",
      description: (fov.description && String(fov.description).trim()) || "bilibili投稿者「风华黄泉」が公開している羅小黒戦記の解析動画を、作品・シリーズ別のタブで一覧できます。各話や劇場版に隠れた彩蛋（イースターエッグ）を集める「彩蛋收集」シリーズが中心です。"
    };
    html += '<section class="links-sec" id="china-sites-analysis" aria-label="解析">' +
      sectionTitle("解析") +
      '<ul class="links-list"><li><a class="links-row" href="#/chengdi" aria-label="' +
      esc(entry.title) + "（" + esc(entry.subtitle) + '）の一覧を開く">' +
      '<span class="links-ic">' + brandGlyphSvg(BRAND_ICONS.bilibili, 20) + "</span>" +
      '<span class="links-body"><span class="links-name">' + esc(entry.title) +
      (entry.subtitle ? '<span class="links-namecn">' + esc(entry.subtitle) + "</span>" : "") + "</span>" +
      '<span class="links-desc">' + esc(entry.description) + "</span></span>" +
      chevronRightSvg() + "</a></li>" +
      '<li><a class="links-row" href="#/chengdi/fenghua" aria-label="' +
      esc(fenghuaEntry.title) + "（" + esc(fenghuaEntry.subtitle) + '）の一覧を開く">' +
      '<span class="links-ic">' + brandGlyphSvg(BRAND_ICONS.bilibili, 20) + "</span>" +
      '<span class="links-body"><span class="links-name">' + esc(fenghuaEntry.title) +
      '<span class="links-namecn">' + esc(fenghuaEntry.subtitle) + "</span></span>" +
      '<span class="links-desc">' + esc(fenghuaEntry.description) + "</span></span>" +
      chevronRightSvg() + "</a></li></ul></section>";
    html += '<section class="links-sec" id="china-sites-fan" aria-label="Fan">' +
      sectionTitle("Fan") + siteListHtml(fan) + "</section>";
    html += '<section class="links-sec" id="china-sites-info" aria-label="情報系">' +
      sectionTitle("情報系") + siteListHtml(info) + "</section>";
    if (enj.length) {
      html += '<section class="links-sec" id="china-sites-enjyou" aria-label="炎上">' +
        sectionTitle("炎上") + siteListHtml(enj) + "</section>";
    }
    app.innerHTML = html;
    fixImages(app);
    /* WeChat 行: タップでパスをコピーし、案内文を2秒間
       「コピーしました」に切り替える（本体 WechatSiteItem と同じ） */
    app.querySelectorAll("[data-wx-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var note = btn.querySelector("[data-wx-note]");
        var done = function () {
          if (!note) return;
          note.textContent = "コピーしました。WeChatに貼り付けて開いてください。";
          window.setTimeout(function () {
            note.textContent = "WeChatで開くミニプログラム（タップでパスをコピー）";
          }, 2000);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(btn.getAttribute("data-wx-copy") || "").then(done, function () {});
        }
      });
    });
    /* ジャンプバー: タップでセクションへスムーズスクロール、
       スクロール位置に連動して塗りピルが移動する（本体の
       scroll spy と同じ、上端120px判定）。バーが画面から
       外れたら（別ページへ遷移）リスナーを外す。 */
    var bar = app.querySelector("#links-jump");
    if (bar) {
      var setActive = function (key) {
        bar.querySelectorAll("[data-links-jump]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.getAttribute("data-links-jump") === key));
        });
      };
      bar.querySelectorAll("[data-links-jump]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-links-jump");
          setActive(id);
          var el = document.getElementById(id);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
      var spy = function () {
        if (!document.contains(bar)) {
          window.removeEventListener("scroll", spy);
          return;
        }
        var current = tabs[0].key;
        tabs.forEach(function (t) {
          var el = document.getElementById(t.key);
          if (el && el.getBoundingClientRect().top <= 120) current = t.key;
        });
        setActive(current);
      };
      window.addEventListener("scroll", spy, { passive: true });
      spy();
    }
  }

  /* ---------------- 解析動画（澂笛・风华黄泉、本体の ChengdiVideosView と同じ） ---------------- */
  function renderChengdi(app, initialPoster) {
    var tabs = D.chengdiTabs || [];
    var allVideos = D.chengdiVideos || [];
    var html = topBack() + '<div id="cd-head"></div>';
    if (!allVideos.length) {
      app.innerHTML = html + '<p class="empty-note">動画データがありません。</p>';
      return;
    }
    html += '<div id="cd-posters" class="filter-row" role="tablist" aria-label="投稿者別のタブ"></div><div id="cd-intro"></div>';
    html += '<div id="cd-tabs" class="filter-row" role="tablist" aria-label="作品・シリーズ別のタブ"></div><div id="cd-body"></div>';
    /* ページ下部の注記は置かない（2027-01-01 parity fix）:
       以前ここに調査経緯・サムネイル未取得などの説明文が
       あったが、本体 ChengdiVideosView には無い文章で、
       詳細ページの不一致になっていた。本体に無い文章を
       静的版の詳細ページへ足さない（規則17）。 */
    app.innerHTML = html;
    var head = app.querySelector("#cd-head");
    var intro = app.querySelector("#cd-intro");
    var postersHost = app.querySelector("#cd-posters");
    var tabsHost = app.querySelector("#cd-tabs");
    var body = app.querySelector("#cd-body");
    var curPoster = initialPoster === "fenghua" ? "fenghua" : "chengdi";
    var cur = "all";
    var POSTERS = [
      { key: "chengdi", label: "澂笛" },
      { key: "fenghua", label: "风华黄泉" },
    ];
    var posterVideos = function () {
      return allVideos.filter(function (v) { return (v.poster || "chengdi") === curPoster; });
    };
    var posterCount = function (key) {
      return allVideos.filter(function (v) { return (v.poster || "chengdi") === key; }).length;
    };
    var countFor = function (key) {
      var videos = posterVideos();
      return key === "all" ? videos.length : videos.filter(function (v) { return v.tab === key; }).length;
    };
    var drawHead = function () {
      /* 導入文は本体 ChengdiVideosView の文面そのままにする
         （2027-01-01 parity fix）: 以前は澂笛側に「現在N件を
         収録しています。投稿は全105件あり…」の一文が足されて
         いて、本体に無い文章が出ていた。スペースへのリンクは
         本体と同じ bilibili グリフ＋外部リンクアイコン付きの
         ピルにする。 */
      if (curPoster === "fenghua") {
        head.innerHTML = sectionTitle("风华黄泉の解析動画");
        intro.innerHTML = '<p style="font-size:14px;line-height:1.9">bilibili投稿者「风华黄泉」が公開している羅小黒戦記の解析動画の一覧です。各話や劇場版に隠れた彩蛋（イースターエッグ）を集める「彩蛋收集」シリーズが中心です。リンクのある動画は、タイトルをタップするとbilibiliの動画ページを新しいタブで開きます。</p>' +
          '<p><a class="cd-space-link" href="https://space.bilibili.com/181960" target="_blank" rel="noopener" aria-label="风华黄泉のbilibiliスペースを新しいタブで開く">' + brandGlyphSvg(BRAND_ICONS.bilibili, 16) + "<span>风华黄泉のbilibiliスペース</span>" + externalLinkSvg() + "</a></p>";
      } else {
        head.innerHTML = sectionTitle("澂笛の解析動画");
        intro.innerHTML = '<p style="font-size:14px;line-height:1.9">bilibili投稿者「澂笛」（拾言録の運営者）が公開している羅小黒戦記の解析動画の一覧です。顕微鏡のように細部を読み解く「显微镜系列」などで知られています。リンクのある動画は、タイトルをタップするとbilibiliの動画ページを新しいタブで開きます。</p>' +
          '<p><a class="cd-space-link" href="https://space.bilibili.com/25396635" target="_blank" rel="noopener" aria-label="澂笛のbilibiliスペースを新しいタブで開く">' + brandGlyphSvg(BRAND_ICONS.bilibili, 16) + "<span>澂笛のbilibiliスペース（動画は全105件）</span>" + externalLinkSvg() + "</a></p>";
      }
    };
    var drawPosters = function () {
      postersHost.innerHTML = POSTERS.map(function (p) {
        return '<button type="button" role="tab" data-cdposter="' + esc(p.key) + '" aria-selected="' + (curPoster === p.key ? "true" : "false") + '">' + esc(p.label) + "（" + posterCount(p.key) + "）</button>";
      }).join("");
      postersHost.querySelectorAll("[data-cdposter]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          curPoster = btn.getAttribute("data-cdposter");
          cur = "all";
          drawHead();
          drawPosters();
          drawTabs();
          draw();
        });
      });
    };
    var drawTabs = function () {
      tabsHost.innerHTML = tabs.map(function (t) {
        return '<button type="button" role="tab" data-cdtab="' + esc(t.key) + '" aria-selected="' + (cur === t.key ? "true" : "false") + '">' + esc(t.label) + "（" + countFor(t.key) + "）</button>";
      }).join("");
      tabsHost.querySelectorAll("[data-cdtab]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          cur = btn.getAttribute("data-cdtab");
          tabsHost.querySelectorAll("[data-cdtab]").forEach(function (b) { b.setAttribute("aria-selected", String(b === btn)); });
          draw();
        });
      });
    };
    var draw = function () {
      var rows = posterVideos().filter(function (v) { return cur === "all" || v.tab === cur; });
      body.innerHTML = rows.length ? '<ul class="cd-list">' + rows.map(function (v) {
        var meta = [v.date ? (v.date.length === 7 ? v.date.replace("-", "年") + "月" : v.date.replace(/-/g, "/")) : null, v.duration, v.views].filter(Boolean).join(" ・ ");
        /* 行の構成は本体 ChengdiVideosView と同じ（2027-01-01
           parity fix）: サムネイル枠は Lucide Play の SVG
           （「▶」の文字グリフではない）、シリーズチップは
           640px 未満では出さず、リンクのある行には右端に
           外部リンクアイコンを出す。 */
        var inner = '<span class="cd-thumb" aria-hidden="true">' +
          '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"/></svg>' +
          (v.duration ? '<span class="cd-dur">' + esc(v.duration) + "</span>" : "") + "</span>" +
          '<span style="min-width:0;flex:1"><span style="display:block;font-size:14px;font-weight:600;line-height:1.6">' + esc(v.title) + "</span>" +
          (meta ? '<span style="display:block;font-size:12px;color:var(--dim);margin-top:2px">' + esc(meta) + "</span>" : "") +
          (v.note ? '<span style="display:block;font-size:12px;line-height:1.6;color:var(--dim);margin-top:2px">' + esc(v.note) + "</span>" : "") + "</span>" +
          (v.series ? '<span class="cd-series">' + chip(v.series) + "</span>" : "") +
          (v.url ? '<span class="cd-ext">' + externalLinkSvg() + "</span>" : '<span class="cd-nolink">個別リンク未取得</span>');
        return "<li>" + (v.url
          ? '<a href="' + esc(v.url) + '" target="_blank" rel="noopener" aria-label="' + esc(v.title) + 'をbilibiliで開く">' + inner + "</a>"
          : "<div>" + inner + "</div>") + "</li>";
      }).join("") + "</ul>" : '<p class="empty-note">動画がありません。</p>';
      fixImages(body);
    };
    drawHead();
    drawPosters();
    drawTabs();
    draw();
  }

  /* ---------------- 炎上（Weibo投稿の詳細、本体の EnjyouWeiboDetailView と同じ） ----------------
     本体と同じ詳細レイアウト（オーナー仕様、2026-12-31）:
     タイトル、左＝元投稿のスクリーンショット（ウインドウの
     半分程度の枠で切り取り表示、タップで大きく開く）、
     右＝項目表（掲載元／掲載日／リンクはアイコンのみ）、
     下＝原文（左）・翻訳（右）を段落ごとに対応させた全文
     併記（枠付き白背景、段落間の罫線なし）。
     2027-01-01 parity fix: 以前の静的版は「投稿が読み取れ
     なかった」時期の要約形式（要約＋経緯3節、スクリーン
     ショット無し、掲載日は「2024年6月」）のまま残っていて、
     2026-12-31 に本体が全文併記へ作り替えた後も更新されて
     いなかった。原文・翻訳は本体 enjyou-weibo.tsx の
     ORIGINAL / TRANSLATION そのまま（段落単位で対応）。
     スクリーンショットは書き出しでコピーされる
     assets/enjyou-weibo-post.jpg を使う。 */
  var ENJYOU_WEIBO_ORIGINAL = [
    "#MTJJ##mtjj 弃养##罗小黑作者弃养原型黑猫##MTJJ木头[超话]# MTJJ木头超话",
    "看了几天微博，真没想到造谣已经到了这种地步 那我就把小黑原型和MTJJ的故事完完整整讲一遍吧:",
    "小黑原型是木头在09年12月份捡回家的野猫“见图1和2”",
    "带回家后因为小黑野性很大白天躲在床下晚上才出来吃东西，然后还一直挠窗户和门一直叫唤想出去以至于木头他们被附近邻居投诉到物业那里去了，也对木头他们造成了不小的困扰",
    "后来呢木头没法就把窗户打开让他出去(木头家是顶楼有开放阳台就是动画里小白家的楼顶) 小黑就白天跑出去晚上回家吃饭",
    "小黑还会跑到邻居家里去偷东西(因为阳台和邻居家是能互通的）后来突然有一天小黑回家后木头发现它眼睛上有淤青怀疑可能是被人打了......见图3",
    "木头家里也是有一只母猫原住民的叫“罗宾”是木头合租室友的猫。他们之前的微博经常发小黑和罗宾的日常",
    "小黑长大了点后就和罗宾交配并生下了四只小猫 见图4 还有很多小黑和罗宾的日常漫画，感兴趣的可以找我要",
    "后来木头发现它始终不愿意呆在人类家里，在顶楼跑出去又很危险 考虑很久后决定放他回归大自然。就在10年7月2日放回到当场捡到他的地方，也并不是网传的冬天 而且当时已经是大猫猫了!见图5、6、7",
    "木头真的是很尊重生命的!!!小黑在家呆了8个月",
    "再说一遍不是遗弃!不是遗弃!7月2号正值盛夏也不是冬天!也不是小奶猫!木头是觉得他不愿意被人类圈养才放他自由的，木头也很愧疚当时没有那么多养猫的经验!不送给别人也是因为他养了8个月都还要跑寄养到别家也是一样的",
    "送走小黑后木头也很牵挂和担心它，以此有了灵感开始制作《罗小黑战记TV》1 2集都是把自己写作小白的视角对小黑，没有投资没有搭档 一个人一帧一帧画出来的纯为爱发电。电影的主题也是木头心目中对小黑最好的结局!见图3",
    "自此小黑和MTJJ的故事结束",
    "小黑的三只后代都被领养了，木头和他室友也很早就开始关注流浪动物 帮他们找领养 见后续图",
    "写到这里我一个十几年没流过泪的男子汉眼泪也打转了，从很早就开始关注木头和他们工作室 真的是一帮很有爱很温柔善良的一帮人",
    "现在网传的各种负面舆论除了木头早年间因为网络环境原因确实说过荤段子和一些发言不当以外其他都是曲解和造谣，我这里有整理证据后续会发",
    "包括但不限于:“寒木春华靠诉讼赚钱”“作品里攻击粉丝”“精日”“辱红军”“辱女”“抄袭”“圈钱”“弃养”“控告同行”等等，难道真的没人觉得给一个人扣那么多帽子是不合理的吗？",
    "我不晓得那些人断章取义攻击罗小黑和木头带偏路人的是什么想法和动机，但我会永远支持这些有温度的人和作品![心][心][心]",
    "有什么疑问和质疑请理性的发在评论区，我会一一解答。请不要骂人以及发有攻击性的言论!否则我会拉黑"
  ];
  var ENJYOU_WEIBO_TRANSLATION = [
    "#MTJJ##mtjj 遺棄##羅小黒の作者がモデルの黒猫を遺棄##MTJJ木头［超話］# MTJJ木头スーパートピック",
    "数日間Weiboを見ていて、デマがここまでの段階に達しているとは本当に思いませんでした。それなら、小黒の原型（モデル）とMTJJの物語を、余すところなく全部話しましょう：",
    "小黒の原型は、木头が09年12月に拾って家に連れ帰った野良猫です「図1と2参照」",
    "家に連れ帰った後、小黒は野性がとても強く、昼間はベッドの下に隠れて夜になってやっと出てきて物を食べ、そのうえずっと窓やドアを引っかいて、外に出たいと鳴き続けました。そのため木头たちは近所の住人から管理会社に苦情を入れられるほどになり、木头たちにも少なからぬ困惑をもたらしました",
    "その後、木头はどうしようもなく窓を開けて外に出してやりました（木头の家は最上階で、開放的なバルコニーがあります。アニメで小白の家の屋上なのがそれです）。小黒は昼間は外へ走り出て、夜に家に帰ってご飯を食べるようになりました",
    "小黒は隣の家に走って行って物を盗むこともありました（バルコニーと隣の家は行き来できるため）。その後、ある日突然、小黒が家に帰った後、木头はその目の上にあざがあるのに気づき、誰かに殴られたのではないかと疑いました……図3参照",
    "木头の家にはもともと住んでいるメス猫も一匹いて、「罗宾」といい、木头のルームメイトの猫です。彼らの以前のWeiboでは、小黒と罗宾の日常がよく投稿されていました",
    "小黒が少し大きくなると罗宾と交配し、4匹の子猫が生まれました。図4参照。小黒と罗宾の日常漫画もたくさんあります。興味のある方は私に声をかけてください",
    "その後、木头は、小黒がどうしても人間の家にいたがらないこと、最上階から走り出るのはとても危険なことに気づきました。長く考えた末、自然に帰してやることに決めました。10年7月2日、当時拾った場所に放してやりました。ネットで言われているような冬ではなく、そのときすでに大きな猫でした！図5、6、7参照",
    "木头は本当に生命を尊重する人です！！！小黒は家に8か月いました",
    "もう一度言います。遺棄ではありません！遺棄ではありません！7月2日は真夏の盛りで、冬でもありません！ミルク飲みの子猫でもありません！木头は、小黒が人間に飼われることを望んでいないと考えたからこそ自由にしてやったのです。木头も、当時は猫を飼う経験がそれほど多くなかったことを申し訳なく思っています！他人に譲らなかったのも、8か月飼ってもまだ逃げようとするのだから、よその家に預けても同じことになるからです",
    "小黒を送り出した後も、木头はとても気にかけて心配していました。そこから着想を得て『罗小黑战记TV』の制作を始めました。第1話と第2話はどちらも、自分を小白の視点で書いて小黒と向き合ったもので、投資もパートナーもなく、一人で1コマずつ描いた、純粋に愛だけで作った作品です。映画のテーマも、木头の心の中で小黒にとって最良の結末です！図3参照",
    "ここに、小黒とMTJJの物語は終わります",
    "小黒の子孫3匹はみな里親にもらわれました。木头とルームメイトもずっと前から野良動物に関心を持ち、里親探しを手伝ってきました。続きの図参照",
    "ここまで書いてきて、十数年涙を流したことのない男の私も目に涙がにじんできました。ずっと前から木头とそのスタジオに注目してきましたが、本当に愛があって、とても温かく善良な人たちです",
    "いまネットで広まっているさまざまな否定的な世論は、木头が若い頃に当時のネット環境のせいで確かに下ネタを言ったり、一部発言が不適切だったりしたことを除けば、他はすべて曲解とデマです。私はここに証拠を整理していて、後ほど投稿します",
    "「寒木春华は訴訟で稼いでいる」「作品の中でファンを攻撃している」「精日（日本びいき）」「紅軍を侮辱」「女性を侮辱」「盗作」「金儲け」「遺棄」「同業者を訴える」などを含みますが、これらに限りません。一人の人間にこれほど多くのレッテルを貼ることが不合理だと思う人はいないのでしょうか？",
    "あの人たちが、文脈を切り取って羅小黒と木头を攻撃し、通りすがりの人をミスリードする考えや動機が何なのか私には分かりませんが、私はこれからもずっと、温かみのある人たちと作品を応援します！［心］［心］［心］",
    "疑問や質疑があれば、理性的にコメント欄に投稿してください。一つひとつお答えします。罵倒したり攻撃的な言論を投稿したりしないでください！さもなければブロックします"
  ];
  function renderEnjyou(app) {
    var html = backLink("#/links", "URLページへ");
    html += '<h2 class="enj-title">2024年6月　小黑のモデルになった猫について</h2>';
    html += '<div class="enj-top"><figure>' +
      '<a class="enj-shotframe" href="assets/enjyou-weibo-post.jpg" target="_blank" rel="noopener" aria-label="元投稿のスクリーンショットを新しいタブで大きく開く">' +
      '<img src="assets/enjyou-weibo-post.jpg" alt="Weibo投稿「2024年6月　小黑のモデルになった猫について」（愿世界少些恶意、2024年6月26日）のスクリーンショット" loading="lazy"></a></figure>' +
      '<table class="field-table"><tbody>' +
      '<tr><th scope="row">掲載元</th><td>Weibo</td></tr>' +
      '<tr><th scope="row">掲載日</th><td>2024年6月26日</td></tr>' +
      '<tr><th scope="row">リンク</th><td><a href="https://weibo.com/7625966714/OkONuA7mB" target="_blank" rel="noopener" aria-label="Weiboで元投稿を新しいタブで開く" style="display:inline-flex;color:var(--accent-ink)">' + externalLinkSvg() + "</a></td></tr>" +
      "</tbody></table></div>";
    html += '<div class="enj-pair-head" aria-hidden="true"><h3>' + esc(t("原文")) + '</h3><h3>' + esc(t("翻訳")) + '</h3></div>';
    html += '<section aria-label="原文と翻訳"><div class="white-box enj-pairs">' +
      ENJYOU_WEIBO_TRANSLATION.map(function (tr, i) {
        var o = ENJYOU_WEIBO_ORIGINAL[i] || "";
        return '<div class="enj-pair">' +
          '<div><span class="enj-cell-label">原文</span><p class="enj-tr-p" style="margin-top:0">' + esc(o) + "</p></div>" +
          '<div><span class="enj-cell-label">翻訳</span><p class="enj-tr-p" style="margin-top:0">' + esc(tr) + "</p></div>" +
          "</div>";
      }).join("") +
      "</div></section>";
    app.innerHTML = html;
    fixImages(app);
  }

  /* ---------------- 炎上（腾讯新闻記事の詳細、本体の EnjyouTencentDetailView と同じ） ----------------
     本体と同じ詳細レイアウト（オーナー仕様、2026-12-31）:
     元記事のスクリーンショット（assets/enjyou-tencent-article.jpg、
     本体が bundled するのと同じファイルの書き出しコピー）を
     ウインドウの半分程度の枠で切り取り表示し、右に掲載元／
     掲載日／リンクの表。下に左＝原文・右＝翻訳を段落ごとに
     並べる。原文・翻訳文は本体 enjyou-tencent.tsx の
     ORIGINAL / TRANSLATION そのまま。 */
  var ENJYOU_TENCENT_TRANSLATION = [
    { k: "title", t: "「黒悟空」が女性蔑視と指弾されるまでの顛末｜国産の光がボイコットに遭い、羅小黒も巻き込まれる" },
    { k: "p", t: "ポリティカル・コレクトネスは、映画・テレビの世界から、アニメやゲームの領域へと広がってきた。" },
    { k: "p", t: "最近、この騒動に巻き込まれたのは、まだ世に出ておらず予約段階にある、注目の中国製ゲーム――『黒神話：悟空』（以下「黒悟空」）である。" },
    { k: "p", t: "「黒悟空」は「ゲーム科学（Game Science）」が制作するPCゲームで、「国産3Aの光」とみなされている。何年も開発が続き、その間に数々の実演映像が公開され、一部のメディアは試遊にも招かれた。ゲーム業界とプレイヤーのあいだで強い影響力を持っている。" },
    { k: "p", t: "6月8日、「黒悟空」は順次予約を開始し、8月20日に正式リリースすると発表した。発売されるや、各プラットフォームのランキング首位を占めた。" },
    { k: "p", t: "同時に、「黒悟空」は論争の渦にも巻き込まれた。この論争は「ポリティカル・コレクトネス」「ジェンダー問題」に関わり、海外と国内の二つの地域で同時進行した。" },
    { k: "p", t: "6月8日、世界最大規模のゲーム・エンターテインメントメディアIGNのフランス支部が、悟空の設定に疑問を呈するツイートを投稿した。「金箍棒を耳の中に入れるのは、ちょっと危険じゃない？　これは綿棒じゃないよ！」" },
    { k: "p", t: "これを見た中国のネットユーザーは、おそらく皆「黒人疑問符顔」（困惑を表すミーム）になったことだろう。ネタなのか、本気なのか？" },
    { k: "p", t: "このツイートが投稿されるや、ネットユーザーから一斉に嘲笑された。中国のプレイヤーの中には、まず『西遊記』を読んでから評価しろと言う者もいた。また、様々な場面で孫悟空が耳から金箍棒を取り出す画像を作って、皮肉るプレイヤーもいた。" },
    { k: "p", t: "まもなく、IGNフランスはこのツイートを削除し、謝罪声明を発表した。" },
    { k: "p", t: "1週間後、IGNは「黒悟空」に対して、より“脅威”となる指弾を持ち出した――女性への侮辱である。" },
    { k: "p", t: "6月17日、IGN公式サイトは「黒悟空」のプレビュー評（試遊の感想）を発表した。全体としては、ゲーム全体への評価は肯定的だった。しかし文章の末尾に、声明『昨年の私たちの報道について』が添えられていた。声明の中で、記事の著者Rebekah Valentineは、昨年、ゲーム科学の複数の主要クリエイターが「辱女」（女性を貶めること）をしたと指弾する深層調査を書いたが、ゲーム科学は一切回答しなかったと述べた。声明の最後ではさらに、試遊映像の中に女性人物が一人もいないことを批判した（後にプレイヤーが言うには、メディアに試遊させたのは「黒風山」の場面で、周知のとおり原作に女性キャラクターはいない）。" },
    { k: "p", t: "この声明が言及した「調査報道」とは、2023年11月にIGNが発表した『〈黒神話：悟空〉開発者の性差別の歴史はいかに「西遊」を複雑にしてきたか』という記事である。この記事は、ゲーム科学の主要クリエイターである馮驥、楊奇らの初期のインターネット上の発言を分析し、彼らに「性差別」の問題があると指弾し、「自身と中国のテクノロジー業界の性差別に直面しなければならない」と呼びかけた。" },
    { k: "p", t: "では、IGNの昨年のこの深層調査記事には、何が書かれていたのか？" },
    { k: "p", t: "著者によれば、この注目のゲームの背後には、性差別の指弾にまみれたスタジオがある。その証拠として、同社の核心メンバー（創業者の馮驥、美術総監の楊奇らを含む）が微博（Weibo）上で極めて露骨な性的ほのめかしを含む内容を投稿し、一部のプレイヤー――その多くは女性――の強い反発を招いたことが挙げられる。" },
    { k: "p", t: "さらに、ゲーム科学が2015年に制作した求人ポスターも、同社に根深い性差別文化が存在することを示しているという。IGNは中国ゲーム業界に詳しい数人の女性に取材したが、その多くはゲーム科学のプレイヤーからの強い反発を恐れて匿名を希望した。" },
    { k: "p", t: "「多くの女性プレイヤーの目には、ゲーム科学の評判は非常に悪い」と、現在海外に住むゲームデザイナーのJen（仮名）はIGN記者に語った。「私は彼らの献身と仕事ぶりを称賛しています。彼らのゲームに大きな期待を寄せていました。2021年頃にニュースで彼らの女性蔑視発言を見るまでは。」" },
    { k: "caption", t: "「黒悟空」に登場する女性キャラクター。" },
    { k: "p", t: "2020年8月、『黒神話：悟空』の実演映像が公開されて間もなく、馮驥は微博に、この大いに話題になった映像への感想を書いた。投稿は主に映像制作の質の低さへの自省だったが、性的なほのめかしに満ちた数句も伴っていた。別のコメントでは彼はこう言った。「何度か見ていたら濡れてしまった……股間の圧力がすごい！」" },
    { k: "p", t: "IGNの著者は、こうした粗俗な表現の仕方と性差別文化は「ゲーム科学の他の部門にも広がっているようであり、スタジオ設立以前からそうだった」と考える。2015年、ゲーム科学は挑発的な画像を使った求人ポスターを数枚発表した。あるポスターには女性の後ろ姿が映され、広告には「同僚を騙すな」と書かれ、同じ広告の中で「炮友」（セックスフレンド）もオフィスの福利厚生としてほのめかされていた。3枚目のポスターはダンベルを目玉とし、広告コピーはさらに辛辣で、「デブは失せろ」だった。" },
    { k: "p", t: "そして早くも2013年、美術総監兼共同創業者の楊奇は微博を投稿し、女性プレイヤーと男性プレイヤー向けのゲームが生理的差異によっていかに全く異なるかを大いにからかった。楊奇は投稿の中で、男が「夢の中で重機関銃を持って政府に発砲する」とき、女が夢見てやまないのは友達に羨ましがられるバッグだ、と指摘した。投稿の結びでは、ストッキングとガーターベルトを履いて出勤し、菊花茶を淹れ、机の上に加湿器を置いてこそ、「柔らかく女性的なもの」が作れるとほのめかした。" },
    { k: "p", t: "記事の末尾で著者は、ゲーム科学の性差別の背景は、『西遊記』の主題と鮮やかな対比をなすようだと言う――小説の中では、女性的な観世音菩薩が西天取経の成否に極めて重要な役割を果たしている。しかし中国ゲーム業界では、男性が主導する環境の中で、「女性は尊重されない……この感覚がどれほど絶望的か、言い表すことができない」と、ある匿名の女性プレイヤーはIGNに語った。" },
    { k: "p", t: "昨年11月、IGNのこの深層調査が発表された後、大きな注目は集まらなかった。今年6月になり、「黒悟空」の予約開始とともにIGNが旧事を蒸し返し、たちまち大きな世論を巻き起こした。" },
    { k: "p", t: "IGNによる「黒神話」の主要クリエイターが「女性を差別した疑い」という説に、多くの支持者プレイヤーが大いに不満を抱き、次々に反論した。中でも、かつて『ディアブロ2』の核心的制作者だったGrummzの発言が最も拡散した。彼はX（ツイッター）で連続投稿し、IGNの調査報道を抨撃した。" },
    { k: "p", t: "Grummzは、IGNの記事の中では、ゲーム科学の核心メンバーのブログ記事の翻訳に、誤導的な内容が大量に含まれていると考えた。彼は、これらの翻訳は原意から大きくかけ離れており、しかも意図的であり、実質的にこの報道は「黒悟空」を故意に貶めるものだと強調した。" },
    { k: "p", t: "同時に、カナダにあるゲーム業界コンサルティング会社スイート・ベイビー（Sweet Baby Inc、略称SBI）が、かつて「黒悟空」に対して「多様化」の指導（性差別などと指弾されるのを避けるため）を行うよう求め、報酬として700万ドルを受け取ろうとしたが、ゲーム科学に拒否された、という噂もあった。" },
    { k: "p", t: "一部のネットユーザーは、IGNがゲーム科学の性差別を指弾した報道は、もしかするとSBIと合流した結果ではないかと疑った。" },
    { k: "p", t: "しかし、IGNの上記報道の記者は、SBIと協力してゲーム科学を「恐喝」したことを否定した。「彼らはIGNとSweet Baby Incがゲーム科学から700万ドルを恐喝していると考えている。ある中国のテックブロガーがそう言ったことがツイッターに翻訳されたというだけで、実に滑稽だ。」" },
    { k: "p", t: "また、別のゲームアナリストZhugeEXは投稿してデマを否定した。「『黒神話：悟空』に関する噂は明らかに真実ではない。情報源はランダムなSNS投稿にすぎず、企業やメディアの報道ではない。さらに、その情報を発信したユーザーの証拠の多くは、ツイッター上の同じ一群のユーザーから来ている。」" },
    { k: "p", t: "しかしSBIは以前からゲーム界で悪名が高く、「ポリティカル・コレクトネス」の名目でゲーム会社と協力し、業界規範を制定しようとしてきた（関連するゲーム作品にLGBTQIA+の要素を加えるよう促す）。これについて、イーロン・マスクは今年3月に同社を業界の毒だと怒って非難した。「Sweet Baby Incはゲーム業界の邪悪な元凶だ。彼らのすることはすべてゲームを台無しにし、他人をボイコットしようとする。」" },
    { k: "p", t: "IGNの関連する指弾とSBIの報酬要求行為が広く流布された後、かえってプレイヤーの熱意を刺激し、次々に「黒悟空」を予約購入して支持した――中国のプレイヤーだけでなく、他国のネットユーザーもいた。IGNの報道は、かえって世界のプレイヤーをより結束させたと言える。" },
    { k: "p", t: "海外で論争が沸騰するなか、当然、国内も世論が沸き立った。" },
    { k: "p", t: "発売以来、「黒悟空」の豆瓣（Douban）評価は大量の1つ星の低評価に見舞われた。理由の多くは「主要クリエイターが女性を尊重しない」だった。" },
    { k: "p", t: "そしてSNSプラットフォーム上で、「黒悟空」への批判で最も代表的だったのは、著名アニメ『羅小黒戦記』の番外作品『藍渓鎮』の主筆・孫呱から来た。その後数日で、『羅小黒』の主創でありアニメ映画監督のMTJJ――すなわち孫呱のボス――も渦中に引きずり込まれた。" },
    { k: "p", t: "6月11日、孫呱はあるネットユーザーと言い争う中で、『〈黒神話〉主創チーム「ゲーム科学」の性差別論争事件の整理』という文章を転載し、「発売前に手段を選ばずホワイトウォッシュする姿勢は本当に魅力的だ」と言った。" },
    { k: "p", t: "その後、ネットユーザーが、以前孫呱も「エロ絵」を描いていたことを見つけ、なぜこれは「性差別」に当たらないのかと質疑した。孫呱は否定せず、反問した。「女がエロ絵を描いたら、あらゆる気持ち悪い男のセクハラを受け入れなければならないの？」" },
    { k: "p", t: "孫呱の言論は少なくない女性ネットユーザーの支持を得て、「黒神話」へのボイコットを声高に唱えた。しかしベテランプレイヤーは納得せず、反撃を始め、アニメサイトに行って「羅小黒」関連作品に低評価をつけた。" },
    { k: "p", t: "続いて、一部の大物インフルエンサー（大V）が、孫呱のボスである「羅小黒」作者のMTJJに表に出て発言し、この従業員を管理するよう求めた。" },
    { k: "p", t: "6月18日、MTJJは微博で長文を発表し、孫呱の論争に回答した――核心の意味は、孫呱は個人の行為であり、会社や作品とは無関係だということだった。彼は言った。「彼女は公式の立場を代表しているのか？　彼女の微博の固定投稿を見てみろ。彼女は自分自身だけを代表している。あの人の物の言い方はもともとこういう荒っぽさで、私は実は皆が彼女をフォローすることを勧めない。作品だけを見る人はフォロー解除してもいい。彼女は会社で毎日私をバカ呼ばわりする人で、公式の立場を代表するどころか、私は皆が彼女を言い負かして、私の憂さを晴らしてくれることさえ望んでいる。」" },
    { k: "p", t: "「黒悟空」について語る際、MTJJは支持と期待を明確に表明したが、同時に、ゲーム科学の主要クリエイターが過去の不適切な言論に直視し対処できるとも考えた。これについて、外界はMTJJが孫呱側に立っていると解釈した。" },
    { k: "p", t: "続いて、ネットユーザーが、MTJJにも以前似たような女性蔑視発言があったことを掘り起こした。ある微博で、彼は著名な漫画家・幕斯とチャットする中で「君は本当に長持ちするジューシーな娘だ」と言い、それ以外にも、先烈（革命の犠牲者）を敬わないネタさえあった。" },
    { k: "p", t: "こうして、孫呱は「ダブルスタンダード（二重基準）」だと質疑された（ネットユーザーには「有名なダブスタ」と呼ぶ者もいた）。そこで、ネットユーザーたちは次々に孫呱に自分のボスMTJJをボイコットするよう求めた。" },
    { k: "p", t: "3日後、6月21日、MTJJは圧力に耐えきれず、投稿を削除し、謝罪した。彼は、自分は「確かに徹底的に間違っていた」、「理不尽な衝動的行為に満ちて」自分がよく知らない領域で「非常に不適切な」言論を発表したと述べた。そして孫呱も反省を表明した。「私は口が滑った。皆さんに申し訳ない。これからは口を閉ざして自分を反省します。」" },
    { k: "p", t: "こうして、事件全体は荒唐無稽な方向へ滑っていった。ネットユーザーは、これを「魔法で魔法を撃ち合う」と形容した。" },
    { k: "p", t: "確かに、もし「黒神話」が主要クリエイターの過去の言論のためにボイコットに遭うのなら、「羅小黒」シリーズの作者も同等に扱われなければならないし、似たような言論のある他のクリエイターも、皆「代償を払う」必要がある。そうでなければ、厚此薄彼（一方を厚く、他方を薄く扱う不公平）の感は免れない。" },
    { k: "p", t: "あるネットユーザーは一語で核心を突いた。どんな人が「発掘（考古）」に耐えられるというのか？　もし顕微鏡で（クリエイターの人格を考慮して）検査すれば、多くの優れた作品に問題があるかもしれず、一部の古典も含めて、皆ゴミ箱に掃き入れなければならない。" },
    { k: "p", t: "女性意識の台頭は、有色人種が権利を求めるのと同様に、「生まれながらに平等」という普遍的価値の重要な一環であり、文明社会の基本的合意と言え、支持しなければならない――これは言うまでもない。しかし文化の領域では、最大公約数は、公序良俗を守ることを前提とした「創作の自由」であるべきで、もし一味に「正しさ」を求めれば、導かれる結果は美しいものではないかもしれない。" },
    { k: "p", t: "最近広く流布している一枚の図を思い出し、これで結びとする――" },
    { k: "credit", t: "執筆｜Jana" },
    { k: "credit", t: "企画｜文娱春秋編集部" }
  ];
  /* 記事の原文（中国語。本文 enjyou-tencent.tsx の ORIGINAL
     そのまま。翻訳と段落単位で対応する） */
  var ENJYOU_TENCENT_ORIGINAL = [
    { k: "title", t: "“黑悟空”被指辱女始末｜国产之光遭抵制，罗小黑卷入" },
    { k: "p", t: "政治正确，从影视圈，蔓延到了动漫、游戏领域。" },
    { k: "p", t: "最近，卷入这一风波的，是还没面世、仅处于预售阶段、众所瞩目的中国游戏——《黑神话：悟空》（以下简称“黑悟空”）。" },
    { k: "p", t: "“黑悟空”是“游戏科学”制作的一款端游，被视为“国产3A之光”，开发N年，其间放出不少演示视频片段，也邀请部分媒体试玩过，在游戏行业及玩家中，有着强大号召力。" },
    { k: "p", t: "6月8日，“黑悟空”陆续启动预售，并宣布于8月20日正式上线。一经发售，即占领各平台榜首位置。" },
    { k: "p", t: "与此同时，“黑悟空”也陷入争议漩涡。这种争议涉及到“政治正确”“性别议题”，更在国外和国内两个区域同时进行。" },
    { k: "p", t: "6月8日，全球规模最大的游戏娱乐媒体IGN法国分部，发了一条推文，针对悟空的设定提出质疑，推文说，“把金箍棒放在耳朵里，是不是有点冒险？这不是棉签！”" },
    { k: "p", t: "但凡看到的中国网友，可能都是“黑人问号脸”。玩梗？还是认真的？" },
    { k: "p", t: "这条推文一经发出，立刻得到网友们的群嘲。有中国玩家说，先去读读《西游记》再来评价。也有玩家制作了一张孙悟空在各个场景下从耳朵里掏出金箍棒的图片，以示嘲讽。" },
    { k: "p", t: "很快，IGN法国就把这条推文删除了，并发布了道歉声明。" },
    { k: "p", t: "一周后，IGN针对“黑悟空”提出了一个更具“威胁”的指控——侮辱女性。" },
    { k: "p", t: "6月17日，IGN官方网站发布了“黑悟空”的前瞻评述（对试玩的感受），总体而言，对于游戏整体的评价上，给予了肯定。但，在文章末尾，却附带了一个声明《关于去年我们的报道》。声明中，文章作者Rebekah Valentine称去年撰写过一篇深度调查，指责游戏科学多名主创“辱女”（贬低女性），但游戏科学未做出任何回应。声明最后，还批评试玩片段中没有任何女性人物（后来有玩家称，给媒体试玩的是“黑风山”片段，众所周知，原作里就没有女性角色）。" },
    { k: "p", t: "这则声明提到的“调查报道”，是指2023年11月IGN发布的《〈黑神话：悟空〉开发商的性别歧视史如何使“西游”变得复杂化》一文。该文对游戏科学主要创作人员冯骥、杨奇等人的早期互联网言论进行了分析，指控他们存在“性别歧视”的问题，呼吁“必须面对自身以及中国科技行业的性别歧视”。" },
    { k: "p", t: "所以，IGN去年这篇深度调查文章里，都写了些什么？" },
    { k: "p", t: "作者称，在这款令人瞩目的游戏背后，是一个饱受性别歧视指控的工作室。证据在于，该公司核心成员（包括创始人冯骥、美术总监杨奇等人）曾在微博上发布过极为露骨的性暗示内容，引起了一些玩家的强烈反对，其中许多人是女性。" },
    { k: "p", t: "此外，游戏科学于2015年制作的招聘海报也表明，该公司也存在根深蒂固的性别歧视文化。IGN采访了几位熟悉中国游戏行业的女性，其中许多人要求匿名，因为担心遭到游戏科学玩家的强烈反对。" },
    { k: "p", t: "“在许多女性玩家眼中，游戏科学的声誉非常差，”目前居住在境外的游戏设计师Jen（化名），向IGN记者说道，“我钦佩他们的奉献精神和工作。我对他们的游戏抱有很高的期望，直到2021年左右我在新闻中看到了他们的厌女言论。”" },
    { k: "caption", t: "“黑悟空”里的女性角色。" },
    { k: "p", t: "2020年8月，《黑神话：悟空》的演示视频发布后不久，冯骥在微博上写下了他对这段爆红视频的看法。帖子主要是对视频制作质量不佳的自我批评，但也伴随着几句充满性暗示的话语。在另一条评论里，他说，“看了几次之后我就湿了……裤裆里的压力好大！”" },
    { k: "p", t: "IGN作者认为，这些粗俗的表达方式和性别歧视文化“似乎也延伸到了游戏科学的其他部门，甚至在工作室成立之前就已如此”。2015年，游戏科学发布了几张带有挑逗性图片的招聘海报，在一张海报中，展示了一名女性的背影，广告上写着“不要欺骗你的同事”，在同一则广告中，“炮友”也被暗示为办公室福利。第三张海报以哑铃为特色，广告语则更加尖锐，广告语是“胖子死开”。" },
    { k: "p", t: "而早在2013年，美术总监兼联合创始人杨奇还发表了一条微博，大肆调侃为女性和男性玩家制作的游戏是如何因生理差异而完全不同的。杨奇在帖子中指出，当男人“在梦中拿着重机枪向政府开枪时，女人梦寐以求的却是让朋友羡慕的包包”。在帖子的结尾，他暗示需要穿上丝袜和吊带去上班，泡菊花茶，在桌子上放一台加湿器，才能做出“柔软而女性化的东西”。" },
    { k: "p", t: "在文章末尾，作者说，游戏科学的性别歧视背景，似乎与《西游记》的主题形成鲜明对比——在小说里，女性化的观世音菩萨对于西天取经能否成功有着举足轻重的作用。但在中国游戏行业，在以男性主导者为主的环境下，“女性不被尊重……我无法形容这种感觉有多么绝望。”一位匿名女性玩家对IGN说。" },
    { k: "p", t: "去年11月，IGN这篇深度调查发布后，没有引发较高关注度，到了今年6月，随着“黑悟空”预售，IGN旧事重提，旋即掀起滔天舆论。" },
    { k: "p", t: "IGN对“黑神话”主创涉嫌“歧视女性”的说法，令不少拥趸玩家大为不满，纷纷予以驳斥。其中，以前《暗黑破坏神2》核心制作人Grummz的言论最为出圈。他在X（推特）上连续发文，抨击了IGN的调查报道。" },
    { k: "p", t: "Grummz认为，IGN文章里，对游戏科学核心人员博文的翻译，含有大量误导性内容。他强调，这些翻译与原意相去甚远，且是有意为之，实质上，这篇报道是在故意抹黑“黑悟空”。" },
    { k: "p", t: "与此同时，也有一些传言称，位于加拿大的游戏行业咨询公司甜心宝贝（Sweet Baby Inc 简称SBI）曾经要求对“黑悟空”进行“多元化”指导（以避免被指控性别歧视等事由），并收取700万美元作为报酬，但遭到游戏科学的拒绝。" },
    { k: "p", t: "有网友怀疑，IGN指控游戏科学性别歧视的报道，或许是和SBI合流的结果。" },
    { k: "p", t: "不过，IGN上述报道的记者否认与SBI合作“敲诈”游戏科学，“他们认为IGN和Sweet Baby Inc正在敲诈游戏科学700万美元，只因为某个中国科技博主说了这样的话被翻译到推特上，真是可笑。”" },
    { k: "p", t: "而另一名游戏分析师ZhugeEX发文辟谣：“关于《黑神话：悟空》的传闻显然不是真的。消息源只是随机的社交媒体帖子，而不是公司或媒体报道。此外，发布该消息的用户很多证据都是来自推特上的同一批用户。”" },
    { k: "p", t: "但SBI一直以来在游戏圈里都名声在外，以“政治正确”的名义与游戏公司合作，试图来制定行业规范（督促相关游戏作品加入LGBTQIA+元素）。对此，埃隆·马斯克今年3月就曾怒斥这家公司是业界毒瘤：“Sweet Baby Inc就是游戏行业的邪恶祸根。他们所做的一切都让游戏变得糟糕并试图抵制其他人。”" },
    { k: "p", t: "在IGN的相关指控以及SBI的索酬行为被广泛流传后，反而激发了玩家热情，纷纷预购“黑悟空”予以支持——不仅是中国玩家，还有其他国家的网友。可以说，IGN的报道，反而让世界玩家更为凝聚。" },
    { k: "p", t: "国外争议一片，当然，国内也是舆论滔天。" },
    { k: "p", t: "自发售以来，“黑悟空”豆瓣评分随之遭遇了大量的一星差评，理由多为“主创不尊重女性”。" },
    { k: "p", t: "而在社交媒体平台上，对“黑悟空”批评最具代表性的，来自知名动漫《罗小黑战记》的番外作品《蓝溪镇》主笔孙呱。随后几天，又将《罗小黑》的主创及动画电影导演MTJJ——也就是孙呱的老板——拖进了漩涡。" },
    { k: "p", t: "6月11日，孙呱在与一位网友对线时，转了一篇《关于<黑神话>主创团队“游戏科学”性别歧视争议事件梳理》，并说“发售前不顾一切洗白的姿态真的很迷人”。" },
    { k: "p", t: "之后，有网友发现，以前孙呱也画过“涩图”，他们质疑，为什么这样不算“性别歧视”？孙呱没否认，反问，“是不是女人画了涩图就要接受一切恶心男的XSR了?”" },
    { k: "p", t: "孙呱的言论，得到了不少女性网友的支持，并发声抵制“黑神话”。但资深玩家却不买单，开始反制，也去动漫网站给“罗小黑”相关作品打低分。" },
    { k: "p", t: "随后，一些大V要求孙呱的老板、“罗小黑”作者MTJJ出面发声，希望他管束一下自己的这位员工。" },
    { k: "p", t: "6月18日，MTJJ在微博发表长文，回应孙呱争议——核心意思是，孙呱是个人行为，与公司和作品无关。他说，“她代表官方立场么？你去看她微博置顶。她只代表她自己，她这个人说话就是这么冲，我其实是不建议你们关注她的，只看作品的其实可以取关。她是个天天在公司骂我傻X的人，别说代表官方立场，我都希望你们能骂赢她，为我出出气。”" },
    { k: "p", t: "在谈及“黑悟空”时，MTJJ明确表示支持和期待，但同时也认为游戏科学主创能够正视并处理过去的不当言论。对此，外界解读MTJJ是站在孙呱这一边的。" },
    { k: "p", t: "随后，有网友扒出MTJJ以前也有过类似辱女言论，在一条微博里，他跟知名漫画家幕斯聊天时说“你真是个持久而多汁的姑娘”，除此之外，甚至还有对先烈不敬的段子。" },
    { k: "p", t: "因而，孙呱被质疑“双标”（有网友称其是“驰名双标”）。于是，网友纷纷要求孙呱抵制自己的老板MTJJ。" },
    { k: "p", t: "三天后，6月21日，MTJJ没顶住压力，删文，并道歉。他说，自己“确实错得很彻底”，“充满不理智的冲动行为”在自己不熟悉的领域“发表了非常不恰当的”言论。而孙呱也表达了反思：“我乱说话，我对不起大家，从此闭麦自我反省。”" },
    { k: "p", t: "至此，整个事件，滑向了荒诞。有网友形容，这是“用魔法对轰魔法”。" },
    { k: "p", t: "的确，如果“黑神话”因为主创过往言论遭遇抵制，那么，“罗小黑”系列作者也得被同等对待，而其他有类似言论的创作者，都需要“付出代价”。否则，难免显得厚此薄彼。" },
    { k: "p", t: "有网友一语道破：什么样的人能经得住“考古”呢？假如用显微镜检视（考虑到创作者人品），很多优秀作品可能都有问题，包括一些经典，都得扫进垃圾堆。" },
    { k: "p", t: "女性意识崛起，和有色人种追求权益一样，属于“生而平等”这一普世价值的重要一环，算是文明社会的基本共识，必须支持——这没话说。但在文化领域，最大公约数理应是在恪守公序良俗的前提下“创作自由”，如果一味“正确”，导向的结果或许并不美好。" },
    { k: "p", t: "想起最近流传甚广的一张图，以此作结——" },
    { k: "credit", t: "撰稿 | Jana" },
    { k: "credit", t: "策划 | 文娱春秋编辑部" }
  ];
  function renderEnjyouTencent(app) {
    var title = "“黑悟空”被指辱女始末｜国产之光遭抵制，罗小黑卷入";
    var html = backLink("#/links", "URLページへ");
    html += '<h2 class="enj-title">' + esc(title) + "</h2>";
    /* 本体と同じ詳細レイアウト（オーナー仕様、2026-12-31）:
       左に元記事のスクリーンショット（ウインドウの半分程度
       の大きさの枠で切り取り表示。全てが見えなくてよい。
       タップで新しいタブに大きく開く）、右に掲載元／掲載日
       ／リンクの表。下は左＝原文・右＝翻訳を段落ごとに並べる */
    html += '<div class="enj-top"><figure>' +
      '<a class="enj-shotframe" href="assets/enjyou-tencent-article.jpg" target="_blank" rel="noopener" aria-label="元記事のスクリーンショットを新しいタブで大きく開く">' +
      '<img src="assets/enjyou-tencent-article.jpg" alt="腾讯新闻の記事「' + esc(title) + '」のスクリーンショット（記事全文）" loading="lazy"></a></figure>' +
      '<table class="field-table"><tbody>' +
      '<tr><th scope="row">掲載元</th><td>腾讯新闻（文娱春秋）</td></tr>' +
      '<tr><th scope="row">掲載日</th><td>2024年6月24日</td></tr>' +
      /* リンク行は本体と同じくアイコンのみ（2027-01-01
         parity fix: 以前は「腾讯新闻で元記事を開く」の文字
         リンクになっていて、本体のアイコンのみ表示と違った） */
      '<tr><th scope="row">リンク</th><td><a href="' + ENJYOU_TENCENT_URL + '" target="_blank" rel="noopener" aria-label="腾讯新闻で元記事を新しいタブで開く" style="display:inline-flex;color:var(--accent-ink)">' + externalLinkSvg() + "</a></td></tr>" +
      "</tbody></table></div>";
    html += '<div class="enj-pair-head" aria-hidden="true"><h3>' + esc(t("原文")) + '</h3><h3>' + esc(t("翻訳")) + '</h3></div>';
    html += '<section aria-label="原文と翻訳"><div class="white-box enj-pairs">' +
      ENJYOU_TENCENT_TRANSLATION.map(function (b, i) {
        var o = ENJYOU_TENCENT_ORIGINAL[i] || { k: "p", t: "" };
        var cell = function (blk, label) {
          var inner = blk.k === "title"
            ? '<p class="enj-tr-title">' + esc(blk.t) + "</p>"
            : blk.k === "p"
              ? '<p class="enj-tr-p" style="margin-top:0">' + esc(blk.t) + "</p>"
              : '<p class="enj-tr-cap" style="margin-top:0">' + esc(blk.t) + "</p>";
          return '<div><span class="enj-cell-label">' + label + "</span>" + inner + "</div>";
        };
        return '<div class="enj-pair">' + cell(o, "原文") + cell(b, "翻訳") + "</div>";
      }).join("") +
      "</div></section>";
    app.innerHTML = html;
    fixImages(app);
  }

  /* ---------------- 検索結果 ---------------- */
  function renderSearch(app, q) {
    var query = (q || "").trim().toLowerCase();
    var html = topBack() + sectionTitle("検索結果", query ? "「" + maskHiddenNames(query) + "」" : "");
    if (!query) {
      app.innerHTML = html + '<p class="empty-note">検索キーワードがありません。</p>';
      return;
    }
    if (isNeverSearchQuery(query)) {
      app.innerHTML = topBack() + sectionTitle("検索結果", "「" + maskHiddenNames(query) + "」") + '<p class="empty-note">見つかりませんでした。</p>';
      return;
    }
    var chars = characters.filter(function (c) {
      return [charNameParts(c).join(" "), c.nameJp || "", c.yomi || "", c.jpYomi || "", c.pinyin || "", c.cv || ""].join(" ").toLowerCase().indexOf(query) >= 0;
    });
    var mats = materials.filter(function (m) { return materialMatchesQuery(m, query); });
    var stfs = staff.filter(function (s) {
      return [s.name, s.alias || "", s.org || ""].join(" ").toLowerCase().indexOf(query) >= 0;
    });
    if (chars.length) html += '<h3 class="group-title">キャラクター</h3><div class="chara-grid">' + chars.map(charaTile).join("") + "</div>";
    if (stfs.length) {
      html += '<h3 class="group-title">スタッフ</h3><div class="acct-list">' + stfs.map(function (s) {
        return '<div class="acct-row"><a href="#/staff/' + encodeURIComponent(s.id) + '" style="font-weight:600;text-decoration:none">' + esc(s.name) + "</a>" +
          (s.org ? '<span style="font-size:12px;color:var(--dim)">' + esc(s.org) + "</span>" : "") + "</div>";
      }).join("") + "</div>";
    }
    html += '<h3 class="group-title">資料（' + mats.length + '件）</h3>' +
      (mats.length ? tileGrid(mats.slice(0, 300)) : '<p class="empty-note">資料は見つかりませんでした。</p>');
    if (!chars.length && !stfs.length && !mats.length) {
      html = topBack() + sectionTitle("検索結果", "「" + maskHiddenNames(query) + "」") + '<p class="empty-note">見つかりませんでした。</p>';
    }
    app.innerHTML = html;
    fixImages(app);
  }

  /* ---------------- ヘッダー検索（本体の帯上検索と同じ） ---------------- */
  function initHeaderSearch() {
    var form = document.getElementById("search-form");
    var input = document.getElementById("search-input");
    if (form && input) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var q = input.value.trim();
        if (q) location.hash = "#/search/" + encodeURIComponent(q);
      });
    }
    var popup = document.getElementById("search-popup");
    var tabs = document.querySelectorAll("[data-search-tab]");
    if (!popup || !tabs.length) return;
    var close = function () {
      popup.hidden = true;
      tabs.forEach(function (t) { t.setAttribute("aria-expanded", "false"); });
    };
    var open = function (kind) {
      var html = "";
      if (kind === "tags") {
        var counts = {};
        materials.forEach(function (m) { m.types.forEach(function (t) { counts[t] = (counts[t] || 0) + 1; }); });
        html = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).map(function (t) {
          return '<a class="pop-item" href="#/list?type=' + encodeURIComponent(t) + '">' + esc(typeLabel(t)) + "（" + counts[t] + "）</a>";
        }).join("");
      } else if (kind === "works") {
        html = CONTENT_TABS.filter(function (t) { return t[0] !== "kaomoji"; }).map(function (t) {
          return '<a class="pop-item" href="#/materials?tab=' + t[0] + '">' + esc(t[1]) + "</a>";
        }).join("");
      } else {
        html = characters.slice(0, 60).map(function (c) {
          return '<a class="pop-item" href="#/character/' + encodeURIComponent(c.id) + '">' + esc(maskHiddenNames(charDisplayName(c))) + (c.nameJp && c.nameJp !== charDisplayName(c) ? "（" + esc(maskHiddenNames(c.nameJp)) + "）" : "") + "</a>";
        }).join("");
      }
      popup.innerHTML = html || '<p class="sub-note">項目がありません。</p>';
      popup.hidden = false;
      popup.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", close); });
    };
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var kind = tab.getAttribute("data-search-tab");
        var wasOpen = tab.getAttribute("aria-expanded") === "true";
        close();
        if (!wasOpen) { tab.setAttribute("aria-expanded", "true"); open(kind); }
      });
    });
    document.addEventListener("click", function (e) {
      if (!popup.hidden && !popup.contains(e.target) &&
          !Array.prototype.some.call(tabs, function (t) { return t.contains(e.target); })) close();
    });
  }
  function initExportedAt() {
    var el = document.getElementById("exported-at");
    if (el && D.exportedAt) el.textContent = "書き出し日時：" + D.exportedAt;
  }

  /* 「← 戻る」（data-history-back）は本体の back() と同じく
     直前の画面へ戻る。履歴が無い場合は href の一覧へ進む。 */
  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-history-back]") : null;
    if (!el) return;
    if (window.history.length > 1) {
      e.preventDefault();
      window.history.back();
    }
  });

  /* 小紅書バッジ（data-xhs-badge）は本体の XiaohongshuBadge と
     同じくスマホ幅でのみ遷移し、アイコン側の動作は発火しない */
  document.addEventListener("click", function (e) {
    var badge = e.target && e.target.closest ? e.target.closest("[data-xhs-badge]") : null;
    if (!badge) return;
    e.stopPropagation();
    if (!window.matchMedia("(max-width: 767px)").matches) e.preventDefault();
  });

  /* 読み上げボタン（data-speak）のクリックは委譲で受ける:
     どの画面のボタンでも、本体と同じく中国語（zh-CN）・速度0.85で
     読み上げる。音声合成が使えない環境では何もしない。 */
  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("[data-speak]") : null;
    if (!btn) return;
    var text = btn.getAttribute("data-speak") || "";
    if (!text || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "zh-CN";
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    } catch (err) { /* 音声合成が使えない環境では何もしない */ }
  });

  /* ---------------- ルーター ---------------- */
  function route() {
    var app = document.getElementById("app");
    if (!app) return;
    /* 画面を離れたらインタビュー翻訳の読み上げは止める */
    if (raResetHook) { var hook = raResetHook; raResetHook = null; hook(); }
    var hash = location.hash || "#/";
    var parts = hash.replace(/^#\/?/, "").split("/");
    var head = parts[0] || "";
    var rest = parts.slice(1).join("/");
    var qIndex = rest.indexOf("?");
    var params = new URLSearchParams(qIndex >= 0 ? rest.slice(qIndex + 1) : (hash.indexOf("?") >= 0 ? hash.slice(hash.indexOf("?") + 1) : ""));
    var idPart = qIndex >= 0 ? rest.slice(0, qIndex) : rest;
    var id = "";
    try { id = decodeURIComponent(idPart); } catch (e) { id = idPart; }
    window.scrollTo(0, 0);
    switch (head) {
      case "": renderHome(app); break;
      case "characters": renderCharacters(app, params); break;
      case "character": renderCharacter(app, id); break;
      case "materials": renderContent(app, params); break;
      case "list": renderMaterials(app, params); break;
      case "material": renderMaterial(app, id, params); break;
      case "episode": renderEpisodeDetail(app, id); break;
      case "chapter": { var cparts = id.split("/"); renderChapterDetail(app, cparts.slice(1).join("/"), cparts[0]); break; }
      case "soukatsu": renderSoukatsuDetail(app, id); break;
      case "other": renderOtherWork(app, id); break;
      case "zaonie": renderZaonie(app, id); break;
      case "game": if (id) renderGameDetail(app, id); else renderGame(app); break;
      case "books": renderBooks(app); break;
      case "interviews": renderInterviews(app); break;
      case "episodes": renderContent(app, new URLSearchParams("tab=tv")); break;
      case "goods": renderGoods(app, params); break;
      case "events": renderEvents(app); break;
      case "food": renderFood(app); break;
      case "staff": if (id) renderStaffDetail(app, id); else renderStaff(app); break;
      case "accounts": renderAccounts(app); break;
      case "battles": renderBattles(app); break;
      case "chinese": renderChinese(app); break;
      case "history": renderHistory(app); break;
      case "world": renderWorld(app); break;
      case "links": renderLinks(app); break;
      case "enjyou-weibo": renderEnjyou(app); break;
      case "enjyou-tencent": renderEnjyouTencent(app); break;
      case "chengdi": renderChengdi(app, id); break;
      case "search": renderSearch(app, id); break;
      default: renderHome(app);
    }
  }
  window.addEventListener("hashchange", route);
  function init() { initHeaderSearch(); initExportedAt(); initLangSwitcher(); applyChromeLang(); route(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
