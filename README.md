# Ngôn Ngữ Truyền Kỳ — app học ngoại ngữ kiểu game cày

App web chạy trên điện thoại (PWA, cài được lên màn hình chính), không cần đăng nhập, tiến độ lưu trong máy (localStorage).

- Bản đồ 3D (Three.js): mỗi ngày là một hòn đảo (ải), chặng nào xong có trùm nhỏ, ngày cuối là **Trùm cuối = thi thử**.
- Mỗi **thế giới** = một cấp (HSK 1, HSK 2…). Mỗi thế giới chọn **độ khó phó bản**: số ngày ghi trong dữ liệu từng cấp (HSK 1 mới: 14 / 21 / 30 ngày; Công xưởng 1: 7 / 14 / 21 ngày). Lịch học tự chia từ dữ liệu theo số ngày đã chọn.
- Học: thẻ từ (chữ, phiên âm, nghĩa Việt, giọng mẫu), thanh điệu, nghe chọn, xếp câu, điền chỗ trống, luyện nói có chấm điểm, ôn cách quãng (6 hộp nhớ), nhiệm vụ ngày, XP, combo, cấp, chuỗi ngày.
- Chấm phát âm: nhận dạng giọng của Chrome (zh-CN) → đổi ra pinyin → so từng âm và thanh. Không có nhận dạng thì đo cao độ giọng để đoán thanh (chạy không cần mạng).

## Chạy thử trên máy

```
python -m http.server 8812 --directory .
```
Mở http://localhost:8812. Micro chỉ chạy trên `localhost` hoặc `https`.

## Cấu trúc

```
index.html, sw.js, manifest.webmanifest
css/app.css
js/app.js       màn hình + bài học + thi
js/store.js     lưu tiến độ, XP, nhiệm vụ, ôn cách quãng, chia lịch theo số ngày
js/speech.js    giọng mẫu, nhận dạng giọng, chấm điểm, đo cao độ
js/world3d.js   bản đồ 3D
data/index.json danh sách ngôn ngữ + thế giới
data/zh-hsk1.json  dữ liệu HSK 1 (sinh bằng tools/build-data.mjs)
tools/          file nguồn dễ sửa + script sinh dữ liệu
vendor/         three.js, pinyin-pro (kèm giấy phép MIT)
```

## Thêm cấp mới / ngôn ngữ mới = thêm file dữ liệu

1. Tạo `data/<mã>.json` theo cấu trúc dưới (ví dụ `zh-hsk2.json`, `en-a1.json`).
2. Trong `data/index.json`, ở dòng cấp tương ứng trong `courses`: đặt `"file": "zh-hsk2.json"` và **xoá** `"soon": true` (cờ này khoá nút chọn).
3. Thêm tên file mới vào danh sách `CORE` trong `sw.js` để dùng được khi mất mạng.

Không phải sửa code. Ngôn ngữ không có thanh điệu (tiếng Anh): đặt `script.tones: false`, bỏ `toneIntro`; phần chấm nói sẽ so theo từ (nhánh này có trong code nhưng chưa chạy thử với dữ liệu thật). Lưu ý khi làm tiếng Anh: dòng hướng dẫn cài giọng ở màn Hồ sơ đang viết cho tiếng Trung.

### data/index.json

```json
{ "schema": 1,
  "languages": [
    { "lang": "zh", "name": "Tiếng Trung", "flag": "🇨🇳",
      "courses": [
        { "id": "zh-hsk1", "file": "zh-hsk1.json", "title": "HSK 1", "world": "Làng Khởi Đầu", "words": 150 },
        { "id": "zh-hsk2", "file": null, "title": "HSK 2", "world": "Rừng Trúc", "words": 150, "soon": true }
      ] } ] }
```
`id` phải trùng `id` trong file dữ liệu.

### data/<mã>.json

| Trường | Ý nghĩa |
|---|---|
| `schema` | số phiên bản cấu trúc (1) |
| `id`, `lang`, `langName`, `level`, `title`, `world`, `subtitle`, `source` | tên, nguồn dữ liệu |
| `speech` | `{ "tts": "zh-CN", "asr": "zh-CN" }` mã giọng đọc và nhận dạng |
| `script` | `{ "romanName": "pinyin", "tones": true }` |
| `modes` | các độ khó: `{ days, name, stars, hours, xp, note }` (xp = hệ số nhân XP) |
| `toneIntro` | (tuỳ chọn) bài nhập môn thanh điệu: `tones[]`, `drill[]` |
| `units[]` | chặng theo chủ đề: `{ id, title, icon, color, desc, words:[id], grammar:[id] }` — thứ tự học |
| `words[]` | `{ id, unit, text, roman:[âm tiết], tones:[0-4], mean, emoji, pic?, ex:{text, roman:[], mean} }` — `pic: true` nếu emoji vẽ được nghĩa (dùng cho câu hỏi "nghe chọn hình") |
| `grammar[]` | `{ id, unit, title, pattern, explain, ex:[[câu, nghĩa]], drills:[...] }` |
| drill xếp câu | `{ "type": "order", "tokens": [{ "text", "roman" }], "mean" }` (đúng thứ tự) |
| drill điền | `{ "type": "fill", "text": "我___中国人", "options": [], "answer", "roman", "mean" }` |
| `exam` | `{ title, minutes, total, pass, sections:[{ kind, count, title }] }` — kind: `listen-emoji`, `listen-text`, `listen-sentence`, `listen-sentence-text`, `emoji-text`, `text-mean`, `grammar-fill`, `sentence-mean` |

### Sinh dữ liệu HSK

`tools/zh-hsk1-tu.txt`: mỗi dòng `chặng|chữ|pin yin|nghĩa|emoji|câu ví dụ|nghĩa câu`.
`tools/zh-hsk1-nguphap.json`: ngữ pháp. Chạy:

```
set PINYIN_PRO=<đường dẫn node_modules/pinyin-pro>
node tools/build-data.mjs
```

Script kiểm đủ số từ, số âm tiết khớp pinyin, rồi ghi `data/zh-hsk1.json`. Làm HSK 2: chép 2 file nguồn, đổi tên, sửa đường dẫn trong script.

## Nguồn

- HSK 1 theo đại cương mới nhất: 《中文水平考试 HSK考试大纲》, 中外语言交流合作中心 / CTI, phát hành 11/2025, áp dụng 7/2026; HSK 1–6 thi theo đề mới từ 13/12/2026. Cấp 1 = 300 từ, 246 chữ đọc. PDF: https://hsk.cn-bj.ufileos.com/3.0/%E6%96%B0%E7%89%88HSK%E8%80%83%E8%AF%95%E5%A4%A7%E7%BA%B21219.pdf
- Danh sách đã đối 2 nguồn (PDF chính thức + studycli.org, khớp 300/300): 	ools/hsk1-chinh-thuc.tsv. Ngữ pháp theo mục 语法 cấp 1 của đại cương (38 điểm trong app).
- Đề thi thử theo đề mẫu chính thức HSK 3.0 cấp 1 (40 câu: nghe 20, đọc 20, ~40 phút). Điểm chuẩn đề mới chưa công bố; app tính đạt từ 60%.
- Giáo trình đi kèm: 《新HSK教程1》 (New HSK Course 1), FLTRP, 2026, ISBN 9787521367744.
- Soạn HSK 1: sửa 	ools/zh-hsk1-draft.txt rồi chạy 	ools/ghep-hsk1-moi.mjs (lấy pinyin chính thức, báo chữ ngoài cấp 1 trong câu mẫu), sau đó 	ools/build-data.mjs (chặn nếu lệch danh sách chính thức).
- Cách thi HSK 1: 40 câu (20 nghe, 20 đọc), 200 điểm, đạt 120, khoảng 40 phút.
- Cơ chế giữ chân học áp dụng: chuỗi ngày (Duolingo), ôn cách quãng hộp Leitner (Anki), nhiệm vụ ngày + rương, XP/cấp/combo kiểu game cày, bản đồ ải + trùm (SuperChinese/HelloChinese chia bài theo chủ đề), chấm phát âm ngay sau khi nói.
