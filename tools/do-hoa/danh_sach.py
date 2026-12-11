# Danh sách 100 món đồ (giữ id cũ i1..i70 + đặc biệt để không hỏng save). Spec 003.
# o: id, tier(c r e l), slot, tên Việt, chữ Hán, mô tả nữ (tiếng Anh cho máy vẽ), [mô tả nam nếu khác, tên Việt nam]
# slot: top bot dress shoe hat face neck hand back lip | d = đồ bày sạp
I = []
def o(id, r, s, vi, zh, f, m=None, vim=None):
    I.append(dict(id=id, r=r, s=s, vi=vi, zh=zh, f=f, m=m or f, vim=vim))

# Thường (c) mặc
o('i1','c','top','Áo phông trắng','白T恤','a plain white cotton t-shirt with short sleeves')
o('i2','c','top','Sơ mi công sở','衬衫','a light blue office button-up shirt with long sleeves, tucked in')
o('i3','c','bot','Quần jean','牛仔裤','classic blue denim jeans, full length')
o('i4','c','bot','Váy hoa nhí','碎花裙','a knee-length cream skirt with tiny red floral print','beige cotton shorts with tiny floral print','Quần short hoa nhí')
o('i5','c','top','Áo khoác dạ','大衣','a long camel wool overcoat, open front, over a plain cream sweater')
o('i6','c','top','Áo blouse hồng','衬衫','a soft dusty pink blouse with puff short sleeves','a dusty pink linen short-sleeve shirt','Sơ mi hồng')
o('i7','c','neck','Khăn len','围巾','a chunky knitted red wool scarf wrapped around the neck')
o('i8','c','hand','Găng tay len','手套','knitted cream wool gloves on both hands')
o('i9','c','shoe','Tất kẻ sọc','袜子','red and cream striped knee socks')
o('i10','c','shoe','Giày thể thao','运动鞋','white canvas sneakers')
o('i11','c','shoe','Dép quai hậu','凉鞋','simple brown leather strap sandals')
o('i12','c','hat','Mũ lưỡi trai','帽子','a dark green baseball cap')
o('i13','c','hat','Mũ rơm','草帽','a wide-brim woven straw sun hat with a red ribbon')
o('i14','c','back','Balo đi chợ','背包','a small brown canvas backpack, straps visible on both shoulders')
o('i15','c','hand','Túi xách tay','手提包','a small tan leather handbag held in the right hand')
o('i16','c','hand','Ví nhỏ','钱包','a small red coin purse held in the left hand')
o('i17','c','face','Kính râm','墨镜','round dark sunglasses on the eyes')
o('i18','c','hat','Nơ buộc tóc','蝴蝶结','a big red satin hair bow on top of the head','a red bandana headband','Khăn buộc đầu')
# Thường (c) bày sạp
for id, vi, zh, d in [
    ('i19','Đèn lồng nhỏ','小灯笼','a small round red paper lantern with gold tassel'),
    ('i20','Bao lì xì treo','红包','a string of red lucky money envelopes hanging'),
    ('i21','Chuông gió','风铃','a bamboo and brass wind chime'),
    ('i22','Cờ cá chép','鲤鱼旗','a colorful carp streamer flag'),
    ('i23','Cành hoa đào','桃花','a branch of pink peach blossoms in a clay vase'),
    ('i24','Bình hướng dương','向日葵','sunflowers in a glazed jar'),
    ('i25','Cỏ bốn lá','四叶草','a small potted four-leaf clover plant'),
    ('i26','Chùm bóng bay','气球','a bunch of red and cream balloons'),
    ('i27','Gấu bông','泰迪熊','a soft brown teddy bear'),
    ('i28','Tranh vẽ treo tường','挂画','a small framed ink painting of mountains'),
    ('i29','Nến thơm','香薰蜡烛','a scented candle in a glass jar, lit'),
    ('i30','Bóng đèn vàng','灯泡','a vintage warm glowing filament light bulb hanging on a cord'),
    ('i31','Chuông cửa','门铃','a brass shop door bell on a curled bracket'),
    ('i32','Đài cát-sét','收音机','a retro cassette radio'),
    ('i33','Cuộn chỉ màu','线团','a wooden tray of colorful thread spools'),
    ('i34','Túi giấy in tên sạp','购物袋','a kraft paper shopping bag with a red handle, blank label'),
    ('i35','Đèn dầu','油灯','an old brass oil lamp, lit'),
    ('i36','Giỏ mây','藤篮','a woven rattan basket with folded clothes')]:
    o(id, 'c', 'd', vi, zh, d)
# Hiếm (r) mặc
o('i37','r','dress','Áo kimono hoa','和服','a floral silk kimono with a wide obi belt','a dark indigo men\'s kimono with haori jacket','Áo kimono chàm')
o('i38','r','dress','Áo dài lụa','奥黛','a flowing jade green silk Vietnamese ao dai with white silk trousers','a men\'s brocade ao dai in deep blue with white trousers')
o('i39','r','top','Blazer trắng','西装外套','a tailored white blazer over a black top')
o('i40','r','shoe','Giày cao gót đỏ','高跟鞋','glossy red high heel pumps','glossy red leather loafers','Giày da đỏ')
o('i41','r','shoe','Bốt da','靴子','brown leather knee-high boots','brown leather ankle boots')
o('i42','r','hand','Vòng tay bạc','手镯','a wide engraved silver cuff bracelet on the right wrist, arms stay exactly in place')
o('i43','r','lip','Son đỏ','口红','bright red lipstick on the lips, nothing else changed','a thin red silk necktie over the grey t-shirt','Cà vạt đỏ')
o('i44','r','hand','Đồng hồ vàng','金表','a gold wristwatch on the left wrist')
o('i45','r','hat','Mũ phớt','礼帽','a black felt fedora hat')
for id, vi, zh, d in [
    ('i46','Búp bê đôi','娃娃','a pair of traditional porcelain dolls in silk clothes'),
    ('i47','Cây ước nguyện','许愿树','a small wishing tree with red ribbons and wooden tags'),
    ('i48','Bùa xanh may mắn','护身符','a blue evil-eye glass charm hanging with beads'),
    ('i49','Bó hoa tươi','花束','a fresh bouquet of roses wrapped in kraft paper'),
    ('i50','Hoa hồng vàng','黄玫瑰','yellow roses in a tall ceramic vase'),
    ('i51','Pháo giấy','鞭炮','a long string of red paper firecrackers decoration'),
    ('i52','TV quảng cáo','电视','a small retro wooden TV set'),
    ('i53','Giàn hoa dâm bụt','扶桑花','a trellis of red hibiscus flowers in a planter'),
    ('i54','Bể cá vàng','金鱼缸','a round glass goldfish bowl with two goldfish')]:
    o(id, 'r', 'd', vi, zh, d)
# Sử thi (e)
o('i55','e','hat','Vương miện ngọc','玉冠','an ornate jade and gold crown with hanging pearls','an ornate jade and gold hair crown for a man')
o('i56','e','neck','Trang sức kim cương','钻石项链','a sparkling diamond necklace and matching earrings','a heavy gold chain with a diamond pendant')
o('i57','e','top','Áo đính sao','星星外套','a midnight blue velvet jacket embroidered with gold and silver stars')
for id, vi, zh, d in [
    ('i58','Rồng vàng trước sạp','金龙','a carved golden dragon statue on a lacquered stand'),
    ('i59','Kỳ lân may mắn','麒麟','an ornate qilin statue in bronze and jade'),
    ('i60','Pháo hoa khai trương','烟花','a festive grand-opening fireworks cannon with sparkles')]:
    o(id, 'e', 'd', vi, zh, d)
# Huyền thoại (l)
o('i61','l','dress','Sườn xám thêu phượng chỉ vàng','凤凰旗袍','a deep red silk qipao densely embroidered with a golden phoenix in gold thread, tiny pearls and glass beads','a long black silk changshan robe densely embroidered with a golden dragon in gold thread','Trường sam thêu rồng chỉ vàng')
o('i62','l','hand','Ô lụa Quảng Châu cán ngà','丝绸伞','an open red silk parasol with painted peonies and an ivory handle, held over the shoulder')
o('i63','l','d','Cặp sư tử múa lân trước sạp','舞狮','a pair of lion dance heads in red and gold with fur trim')
o('i64','l','d','Mái ngói lưu ly cho sạp','琉璃瓦','a section of glossy golden glazed liuli roof tiles with dragon ridge ornament')
# Đặc biệt
o('sFirst','r','top','Áo đồng phục sạp','工作服','a cream work apron with a red trim over a plain cream shirt')
o('sFrame','r','d','Khung ảnh hồ sơ','相框','an ornate carved wooden photo frame, empty')
o('sNight','e','dress','Bộ áo chợ đêm','夜市套装','a dark indigo silk tunic and trousers with glowing lantern embroidery')
o('sGold','l','d','Biển hiệu sạp bằng vàng','金招牌','a wide horizontal gilded wooden shop signboard hanging from two chains, carved gold border, plain red lacquer center panel, red ribbons')
o('sLamp','r','d','Đèn ca đêm','夜灯','a brass night watch lantern with a warm flame')
# 30 món mới
for a in [
    ('i71','c','top','Áo len cổ lọ','毛衣','a cream ribbed turtleneck sweater'),
    ('i72','c','bot','Quần âu đen','西裤','black straight-leg dress trousers'),
    ('i73','c','bot','Chân váy xếp ly','百褶裙','a navy pleated midi skirt','khaki chino shorts','Quần short kaki'),
    ('i74','c','top','Áo hoodie xám','卫衣','a heather grey hoodie'),
    ('i75','c','top','Sơ mi kẻ caro','格子衬衫','a red and cream checked flannel shirt'),
    ('i76','c','bot','Quần short bò','短裤','light blue denim shorts'),
    ('i77','c','shoe','Giày búp bê','平底鞋','black ballet flats','black leather loafers','Giày lười'),
    ('i78','c','hat','Mũ len','毛线帽','a mustard knitted beanie'),
    ('i79','c','hat','Kẹp tóc ngọc trai','发夹','a pearl hair clip on the side of the head','a thin black headphone band','Tai nghe chụp'),
    ('i80','c','top','Áo bà ba trắng','白色奥黛衫','a white Vietnamese ba ba blouse with round neck'),
]: o(*a)
for id, vi, zh, d in [('i81','Cây kim tiền','发财树','a lucky money tree in a red pot'), ('i82','Mèo thần tài','招财猫','a white lucky cat with a waving paw'), ('i83','Gương đứng','落地镜','a tall standing wooden mirror')]:
    o(id, 'c', 'd', vi, zh, d)
for a in [
    ('i84','r','dress','Đầm suông lụa ngọc','丝绸连衣裙','a jade green silk slip midi dress','a jade green silk short-sleeve shirt with linen trousers','Bộ lụa ngọc'),
    ('i85','r','top','Áo khoác da','皮夹克','a dark brown leather biker jacket'),
    ('i86','r','bot','Quần ống rộng lụa','阔腿裤','flowing cream silk wide-leg trousers'),
    ('i87','r','shoe','Giày thêu hoa','绣花鞋','red velvet embroidered flower shoes','black embroidered cloth shoes'),
    ('i88','r','face','Khuyên tai ngọc','耳环','jade drop earrings','a small jade stud earring and round gold glasses','Kính gọng vàng'),
    ('i89','r','hand','Túi mây đan','藤编包','a round woven rattan bag held in the hand'),
    ('i90','r','hand','Quạt giấy','折扇','a closed painted paper folding fan with a red tassel tucked into the waistband at the left hip, arms stay exactly in place'),
]: o(*a)
for id, vi, zh, d in [('i91','Giá gỗ trưng áo','衣架','a carved dark wooden clothes rack with brass hooks'), ('i92','Đèn kéo quân','走马灯','a spinning paper lantern with horse silhouettes, glowing'), ('i93','Máy may cổ','缝纫机','an antique black and gold sewing machine on a wooden table')]:
    o(id, 'r', 'd', vi, zh, d)
for a in [
    ('i94','e','back','Áo choàng nhung đỏ','斗篷','a deep red velvet cape with gold clasp and embroidered hem'),
    ('i95','e','dress','Váy dạ hội đính cườm','晚礼服','a floor-length champagne evening gown covered in beads','a black velvet tuxedo with gold embroidery','Vest nhung thêu vàng'),
    ('i96','e','shoe','Hài thêu rồng phượng','龙凤鞋','red silk shoes embroidered with a gold dragon and phoenix'),
]: o(*a)
for id, vi, zh, d in [('i97','Tủ kính trưng đồ hiệu','展柜','a glass display cabinet with brass frame and folded silk clothes'), ('i98','Đèn lồng cung đình','宫灯','an ornate hexagonal palace lantern with red silk tassels and painted panels')]:
    o(id, 'e', 'd', vi, zh, d)
o('i99','l','hat','Phượng quan','凤冠','an imperial phoenix crown of gold filigree with kingfisher blue, pearls and dangling beads','an imperial golden headpiece with a jade dragon','Kim quan rồng ngọc')
o('i100','l','back','Áo choàng lông công','孔雀披风','a flowing cape of iridescent peacock feathers edged with gold embroidery')
o('i101','l','d','Bình phong sơn mài','漆器屏风','a four-panel red and black lacquer folding screen with gold painted cranes')

# Ảnh cho quà hằng ngày (không phải món đồ)
G = [('g-coin', 'a small red cloth pouch overflowing with old round brass coins with square holes'),
     ('g-tk', 'a single red paper raffle ticket with a gold border and a torn stub edge, blank, no text'),
     ('g-frz', 'a soft cream silk pillow with a red tassel'),
     ('g-gift', 'a wrapped red gift box with a gold silk ribbon bow')]

TIER = {
    'c': 'simple everyday quality',
    'r': 'finely made with nice fabric and a subtle decorative trim',
    'e': 'luxurious, handcrafted, rich embroidery and glossy details',
    'l': 'a legendary masterpiece: dense gold thread embroidery, glassy glaze, tiny gems that catch the light, extremely intricate',
}
