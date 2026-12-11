// Tủ đồ + vòng quay. Đồ quý cho thêm tệ mỗi khách (anh Long chốt 3A), không món nào làm bài dễ hơn. Không nạp tiền thật.
// spec 003: danh sách món sinh từ tools/do-hoa/danh_sach.py (qua xuat.py → do-hoa.js), ảnh vẽ thay emoji.
// t: 'o' mặc lên người (ô s), 'd' đồ bày sạp. r: c Thường, r Hiếm, e Sử thi, l Huyền thoại.
import { DH } from './do-hoa.js?v=21';
const V = new URL(import.meta.url).search; // A53
export const ICO = (id, cls = 'ico') => `<img class="${cls}" src="img/do/${id}.webp${V}" alt="" loading="lazy" draggable="false" onerror="this.style.visibility='hidden'">`;
const HOW = { sFirst: 'Ngày 2: mở tủ đồ', sFrame: 'Chuỗi 7 ngày', sNight: 'Chuỗi 30 ngày', sGold: 'Chuỗi 100 ngày', sLamp: 'Bán 5 ca Chợ đêm' };
export const ALL_ITEMS = DH.items.map((x) => ({ ...x, t: x.s === 'd' ? 'd' : 'o', e: ICO(x.id), ...(HOW[x.id] ? { how: HOW[x.id] } : {}) }));
export const ITEMS = ALL_ITEMS.filter((x) => !x.how);
export const SPECIAL = ALL_ITEMS.filter((x) => x.how);
export const TIERS = ['c', 'r', 'e', 'l'];
export const RATE = { c: 78, r: 18, e: 3.5, l: 0.5 }; // phần trăm, ghi công khai
export const PITY = { r: 10, e: 40, l: 120 }; // lượt 10 chắc Hiếm, 40 chắc Sử thi, 120 chắc Huyền thoại
export const RNAME = { c: 'Thường', r: 'Hiếm', e: 'Sử thi', l: 'Huyền thoại' };
export const RZH = { c: '普通', r: '稀有', e: '史诗', l: '传说' };
export const SHARD = { c: 1, r: 3, e: 10, l: 25 }; // trùng đồ đổi ra mảnh
// Vì sao khác đồ thường: hiện ở thẻ chi tiết khi chạm vào món
export const RWHY = {
  c: { mat: 'Hàng phổ thông, chợ nào cũng có', look: 'Đường may đơn giản, viền gỗ trơn', get: 'Hay ra nhất (78% lượt quay), đổi 10 mảnh được', perk: 'Không thêm thưởng' },
  r: { mat: 'Hàng tuyển, vải đẹp, làm kỹ hơn đồ chợ', look: 'Có viền trang trí, khung ngọc', get: '18% lượt quay, lượt thứ 10 chắc chắn ra', perk: '+2 tệ mỗi khách khi đang mặc hoặc bày' },
  e: { mat: 'Làm tay tỉ mỉ, cả chợ ít người có', look: 'Thêu dày, chi tiết bóng, khung sơn mài đỏ', get: '3,5% lượt quay, lượt thứ 40 chắc chắn ra', perk: '+5 tệ mỗi khách khi đang mặc hoặc bày' },
  l: { mat: 'Hàng hiếm nhất chợ, cả khu chỉ vài món', look: 'Thêu chỉ vàng, đính đá, men lưu ly, khung đồng ánh kim', get: '0,5% lượt quay, lượt thứ 120 chắc chắn ra', perk: '+10 tệ mỗi khách và thêm 1 khách quen ghé sạp' },
};
// Quà hằng ngày (vòng 7 ngày, bỏ 1 ngày không về ngày 1)
export const GIFTS = [
  { k: 'coin', n: 50, e: ICO('g-coin'), t: '50 tệ' },
  { k: 'tk', n: 1, e: ICO('g-tk'), t: '1 vé quay' },
  { k: 'coin', n: 80, e: ICO('g-coin'), t: '80 tệ' },
  { k: 'frz', n: 1, e: ICO('g-frz'), t: '1 phiếu nghỉ' },
  { k: 'tk', n: 2, e: ICO('g-tk'), t: '2 vé quay' },
  { k: 'coin', n: 120, e: ICO('g-coin'), t: '120 tệ' },
  { k: 'rare', n: 1, e: ICO('i37'), t: 'Áo hiếm' },
];
// 5 bậc thân với A Long: chỉ tăng nhờ học
export const BOND = [
  { n: 'Người lạ', need: 'Ngày đầu', unlock: 'Chỉ nói chuyện buôn bán' },
  { n: 'Bạn hàng', need: 'Đủ 3 ngày học', unlock: 'Mỗi tối A Long nhắn cho chị' },
  { n: 'Đối tác', need: 'Đọc đạt 100 câu', unlock: 'Kể chuyện đời, dẫn đi xưởng' },
  { n: 'Bạn thân', need: 'Qua HSK 2', unlock: 'Đi ăn đêm, chụp ảnh chung' },
  { n: 'Tri kỷ', need: 'Qua HSK 3', unlock: 'Chương truyện riêng, bộ áo đôi' },
];
