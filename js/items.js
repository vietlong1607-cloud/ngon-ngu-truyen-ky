// Tủ đồ + vòng quay. Đồ quý cho thêm tệ mỗi khách (anh Long chốt 3A), không món nào làm bài dễ hơn. Không nạp tiền thật.
// t: 'o' trang phục, 'd' đồ trang trí sạp. r: c Thường, r Hiếm, e Sử thi, l Huyền thoại (spec 001).
// Chỉ dùng emoji Unicode ≤ 12 (máy cũ không hiện ô vuông, sổ lỗi A13).
const L = (r, t, s) => s.split('|').map((x) => { const [e, n] = x.split('~'); return { r, t, e, n }; });
export const ITEMS = [
  ...L('c', 'o', '👕~Áo phông trắng|👔~Sơ mi công sở|👖~Quần jean|👗~Váy hoa nhí|🧥~Áo khoác dạ|👚~Áo blouse hồng|🧣~Khăn len|🧤~Găng tay len|🧦~Tất kẻ sọc|👟~Giày thể thao|👡~Dép quai hậu|🧢~Mũ lưỡi trai|👒~Mũ rơm|🎒~Balo đi chợ|👜~Túi xách tay|👛~Ví nhỏ|🕶️~Kính râm|🎀~Nơ buộc tóc'),
  ...L('c', 'd', '🏮~Đèn lồng nhỏ|🧧~Bao lì xì treo|🎐~Chuông gió|🎏~Cờ cá chép|🌸~Cành hoa đào|🌻~Bình hướng dương|🍀~Cỏ bốn lá|🎈~Chùm bóng bay|🧸~Gấu bông|🎨~Tranh vẽ treo tường|🕯️~Nến thơm|💡~Bóng đèn vàng|🔔~Chuông cửa|📻~Đài cát-sét|🧵~Cuộn chỉ màu|🛍️~Túi giấy in tên sạp|🪔~Đèn dầu|🧺~Giỏ mây'),
  ...L('r', 'o', '👘~Áo kimono hoa|🥻~Áo dài lụa|🥼~Blazer trắng|👠~Giày cao gót đỏ|👢~Bốt da|💍~Nhẫn bạc|💄~Son đỏ|⌚~Đồng hồ vàng|🎩~Mũ phớt'),
  ...L('r', 'd', '🎎~Búp bê đôi|🎋~Cây ước nguyện|🧿~Bùa xanh may mắn|💐~Bó hoa tươi|🏵️~Hoa hồng vàng|🎊~Pháo giấy|📺~TV quảng cáo|🌺~Giàn hoa dâm bụt|🐠~Bể cá vàng'),
  ...L('e', 'o', '👑~Vương miện ngọc|💎~Trang sức kim cương|🌟~Áo đính sao'),
  ...L('e', 'd', '🐉~Rồng vàng trước sạp|🦄~Kỳ lân may mắn|🎆~Pháo hoa khai trương'),
  ...L('l', 'o', '🐦~Sườn xám thêu phượng chỉ vàng|🌂~Ô lụa Quảng Châu cán ngà'),
  ...L('l', 'd', '🦁~Cặp sư tử múa lân trước sạp|🏯~Mái ngói lưu ly cho sạp'),
].map((x, i) => ({ id: 'i' + (i + 1), ...x }));
// Đồ đặc biệt: không quay ra, chỉ nhận bằng học
export const SPECIAL = [
  { id: 'sFirst', r: 'r', t: 'o', e: '🎽', n: 'Áo đồng phục sạp', how: 'Ngày 2: mở tủ đồ' },
  { id: 'sFrame', r: 'r', t: 'd', e: '🖼️', n: 'Khung ảnh hồ sơ', how: 'Chuỗi 7 ngày' },
  { id: 'sNight', r: 'e', t: 'o', e: '🌙', n: 'Bộ áo chợ đêm', how: 'Chuỗi 30 ngày' },
  { id: 'sGold', r: 'l', t: 'd', e: '🏆', n: 'Biển hiệu sạp bằng vàng', how: 'Chuỗi 100 ngày' },
  { id: 'sLamp', r: 'r', t: 'd', e: '🔦', n: 'Đèn ca đêm', how: 'Bán 5 ca Chợ đêm' },
];
export const ALL_ITEMS = [...ITEMS, ...SPECIAL];
export const TIERS = ['c', 'r', 'e', 'l'];
export const RATE = { c: 78, r: 18, e: 3.5, l: 0.5 }; // phần trăm, ghi công khai
export const PITY = { r: 10, e: 40, l: 120 }; // lượt 10 chắc Hiếm, 40 chắc Sử thi, 120 chắc Huyền thoại
export const RNAME = { c: 'Thường', r: 'Hiếm', e: 'Sử thi', l: 'Huyền thoại' };
export const SHARD = { c: 1, r: 3, e: 10, l: 25 }; // trùng đồ đổi ra mảnh
// Vì sao khác đồ thường: hiện ở thẻ chi tiết khi chạm vào món
export const RWHY = {
  c: { mat: 'Hàng phổ thông, chợ nào cũng có', look: 'Viền gỗ trơn, không ánh', get: 'Hay ra nhất (78% lượt quay), đổi 10 mảnh được', perk: 'Không thêm thưởng' },
  r: { mat: 'Hàng tuyển, làm kỹ hơn đồ chợ', look: 'Viền ngọc, góc đính một hạt ngọc', get: '18% lượt quay, lượt thứ 10 chắc chắn ra', perk: '+2 tệ mỗi khách khi đang mặc hoặc bày' },
  e: { mat: 'Làm tay tỉ mỉ, cả chợ ít người có', look: 'Viền sơn mài đỏ hai lớp, lấp lánh chậm', get: '3,5% lượt quay, lượt thứ 40 chắc chắn ra', perk: '+5 tệ mỗi khách khi đang mặc hoặc bày' },
  l: { mat: 'Hàng hiếm nhất chợ, cả khu chỉ vài món', look: 'Khung đồng ánh kim chạy qua, sao lấp lánh', get: '0,5% lượt quay, lượt thứ 120 chắc chắn ra', perk: '+10 tệ mỗi khách và thêm 1 khách quen ghé sạp' },
};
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
