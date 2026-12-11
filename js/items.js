// Tủ đồ + vòng quay. Đồ chỉ để đẹp, không món nào làm bài dễ hơn. Không nạp tiền thật.
// t: 'o' trang phục của chị, 'd' đồ trang trí sạp. r: c thường, r hiếm, e quý.
// Chỉ dùng emoji Unicode ≤ 12 (máy cũ không hiện ô vuông, sổ lỗi A13).
const L = (r, t, s) => s.split('|').map((x) => { const [e, n] = x.split('~'); return { r, t, e, n }; });
export const ITEMS = [
  ...L('c', 'o', '👕~Áo phông trắng|👔~Sơ mi công sở|👖~Quần jean|👗~Váy hoa nhí|🧥~Áo khoác dạ|👚~Áo blouse hồng|🧣~Khăn len|🧤~Găng tay len|🧦~Tất kẻ sọc|👟~Giày thể thao|👡~Dép quai hậu|🧢~Mũ lưỡi trai|👒~Mũ rơm|🎒~Balo đi chợ|👜~Túi xách tay|👛~Ví nhỏ|🕶️~Kính râm|🎀~Nơ buộc tóc'),
  ...L('c', 'd', '🏮~Đèn lồng nhỏ|🧧~Bao lì xì treo|🎐~Chuông gió|🎏~Cờ cá chép|🌸~Cành hoa đào|🌻~Bình hướng dương|🍀~Cỏ bốn lá|🎈~Chùm bóng bay|🧸~Gấu bông|🎨~Tranh vẽ treo tường|🕯️~Nến thơm|💡~Bóng đèn vàng|🔔~Chuông cửa|📻~Đài cát-sét|🧵~Cuộn chỉ màu|🛍️~Túi giấy in tên sạp|🪔~Đèn dầu|🧺~Giỏ mây'),
  ...L('r', 'o', '👘~Áo kimono hoa|🥻~Áo dài lụa|🥼~Blazer trắng|👠~Giày cao gót đỏ|👢~Bốt da|💍~Nhẫn bạc|💄~Son đỏ|⌚~Đồng hồ vàng|🎩~Mũ phớt'),
  ...L('r', 'd', '🎎~Búp bê đôi|🎋~Cây ước nguyện|🧿~Bùa xanh may mắn|💐~Bó hoa tươi|🏵️~Hoa hồng vàng|🎊~Pháo giấy|📺~TV quảng cáo|🌺~Giàn hoa dâm bụt|🐠~Bể cá vàng'),
  ...L('e', 'o', '👑~Vương miện ngọc|💎~Trang sức kim cương|🌟~Áo đính sao'),
  ...L('e', 'd', '🐉~Rồng vàng trước sạp|🦄~Kỳ lân may mắn|🎆~Pháo hoa khai trương'),
].map((x, i) => ({ id: 'i' + (i + 1), ...x }));
// Đồ đặc biệt: không quay ra, chỉ nhận bằng học
export const SPECIAL = [
  { id: 'sFirst', r: 'r', t: 'o', e: '🎽', n: 'Áo đồng phục sạp', how: 'Ngày 2: mở tủ đồ' },
  { id: 'sFrame', r: 'r', t: 'd', e: '🖼️', n: 'Khung ảnh hồ sơ', how: 'Chuỗi 7 ngày' },
  { id: 'sNight', r: 'e', t: 'o', e: '🌙', n: 'Bộ áo chợ đêm', how: 'Chuỗi 30 ngày' },
  { id: 'sGold', r: 'e', t: 'd', e: '🏆', n: 'Biển hiệu sạp bằng vàng', how: 'Chuỗi 100 ngày' },
  { id: 'sLamp', r: 'r', t: 'd', e: '🔦', n: 'Đèn ca đêm', how: 'Bán 5 ca Chợ đêm' },
];
export const ALL_ITEMS = [...ITEMS, ...SPECIAL];
export const RATE = { c: 80, r: 17, e: 3 }; // phần trăm, ghi công khai
export const PITY = { r: 10, e: 40 }; // lượt thứ 10 chắc hiếm, lượt 40 chắc quý
export const RNAME = { c: 'Thường', r: 'Hiếm', e: 'Quý' };
// Quà hằng ngày (vòng 7 ngày, bỏ 1 ngày không về ngày 1)
export const GIFTS = [
  { k: 'coin', n: 50, e: '💰', t: '50 tệ' },
  { k: 'tk', n: 1, e: '🎟️', t: '1 vé quay' },
  { k: 'coin', n: 80, e: '💰', t: '80 tệ' },
  { k: 'frz', n: 1, e: '🛌', t: '1 phiếu nghỉ' },
  { k: 'tk', n: 2, e: '🎟️', t: '2 vé quay' },
  { k: 'coin', n: 120, e: '💰', t: '120 tệ' },
  { k: 'rare', n: 1, e: '👘', t: 'Áo hiếm' },
];
// 5 bậc thân với A Long: chỉ tăng nhờ học
export const BOND = [
  { n: 'Người lạ', need: 'Ngày đầu', unlock: 'Chỉ nói chuyện buôn bán' },
  { n: 'Bạn hàng', need: 'Đủ 3 ngày học', unlock: 'Mỗi tối A Long nhắn cho chị' },
  { n: 'Đối tác', need: 'Đọc đạt 100 câu', unlock: 'Kể chuyện đời, dẫn đi xưởng' },
  { n: 'Bạn thân', need: 'Qua HSK 2', unlock: 'Đi ăn đêm, chụp ảnh chung' },
  { n: 'Tri kỷ', need: 'Qua HSK 3', unlock: 'Chương truyện riêng, bộ áo đôi' },
];
