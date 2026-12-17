# Focumori • Hoàn thiện artwork và thao tác trên Android

Bạn đang làm trực tiếp trong nhatquang05-qz/focumori. Tiếp tục MVP offline-first đã có, ưu tiên sửa các lỗi hình ảnh và tương tác đang chặn nghiệm thu. Thực hiện thay đổi, kiểm thử và báo kết quả trong cùng lượt. Chưa làm AdMob.

## 1. Kiểm tra trước khi sửa

- Đọc AGENTS.md nếu có, git status, branch và diff. Bản app đã đối chiếu nằm ở dev, có src/constants/balancing.ts, src/features/collection/plant-assets.ts và assets/focumori/index.ts. Nếu main chỉ có Expo starter, dùng dev trong worktree riêng, bảo toàn mọi thay đổi local. Không reset hay chạy reset-project.
- Giải nén Focumori-Artboard.zip ở thư mục tạm nếu chưa giải nén. Chỉ chép assets/focumori/artboard vào đúng đường dẫn tương ứng ở gốc repo. Nếu đã có thư mục này thì đối chiếu trước khi ghi. Preview.png là ảnh kiểm kê, không import vào app. Đối chiếu artboard gốc đính kèm nếu có.
- Giữ nguyên toàn bộ branding, logo, icon ứng dụng và nhận diện Mori. Giữ Expo Router, Zustand, SQLite, lịch sử, backup, dữ liệu người dùng, ID, quy tắc thưởng, âm thanh và thông báo. Không thay đổi schema hay thêm dependency nếu không cần.

## 2. Nối artwork vào ứng dụng

- Đọc assets/focumori/artboard/index.ts và manifest.json. Có 168 PNG, trong đó 165 ảnh tách nền và 3 nền dọc. bounds là [x,y,rộng,cao] tính bằng px. Import gardenArt từ './artboard' trong assets/focumori/index.ts. Với 127 existingKey khác null, thay giá trị require cũ bằng gardenArt tương ứng sau khi đối chiếu ngữ nghĩa. Duy trì API focumoriAssets và các khóa chưa có ảnh thay thế. Tránh khai báo khóa trùng. Dùng require tĩnh của Metro.
- Kiểm tra 20 loài × 4 giai đoạn theo FULL_PLANT_CATALOG_SPECS và toàn bộ 14 item trong GARDEN_ITEM_CATALOG_SPECS qua plant-assets.ts. Dùng cùng nguồn ảnh cho shop, kho, sổ thực vật, preview và vườn. Cây có canvas 336 × 304, căn giữa đáy cách mép dưới 8 px. Giữ cùng kích thước canvas qua các giai đoạn để mầm nhỏ hơn cây lớn. Không tự crop theo alpha từng cây.
- 41 khóa bổ sung dùng trực tiếp từ gardenArt. Dùng mascot_walk_01/02/03 theo chuỗi 1–2–3–2 khi di chuyển. Dùng idle, focus đọc sách, growing tưới cây, sleep, break và celebrate theo trạng thái. Không trộn các bộ nét khác nhau trong một chu kỳ. Không kéo giãn Mori. Tôn trọng giảm chuyển động.
- Dùng nhóm garden_tiles và garden_environment làm cảnh. Stump, dock, sign, rock_flowers chỉ là trang trí bổ sung, không thêm vật phẩm mua bán. Với ô isometric, căn mặt phẳng trên theo lưới thật, bù cạnh dày và lề alpha. Kiểm tra khe hở, không lặp hoa súng ở mọi ô nước hay vẽ khối nổi trên toàn bộ nền cỏ.
- Dùng backgrounds_day, sunset, night dạng cover. Ảnh nền 508 × 1024, tránh zoom nền theo camera. Ảnh vật thể dùng contain, giữ tỉ lệ. Tính số pixel thực theo PixelRatio, ưu tiên giới hạn zoom trước khi mờ rõ. Icon khoảng 24–32 dp, Mori khoảng 72–104 dp tùy thiết bị. Không phóng ảnh nhỏ làm nền lớn.
- Trong src/components/game-ui, dùng ui_controls_timer cho vòng đồng hồ, floral/paper cho popup và notebook cho sổ. Với khung co giãn dùng chia 9 vùng để bảo toàn góc. Dùng green/gold/cream/wood cho nút, play/pause/stop/expand cho điều khiển, track/fill cho tiến độ bằng clipping, shop_sign và awning cho cửa hàng. Chữ, số, giá, thời gian và nhãn VI/EN là Text thật. Dùng icon PNG cho điều hướng, quà, công cụ và thao tác. Không thay hình minh họa bằng emoji hay khối hình học. Không làm mất chức năng hiện có.

## 3. Sửa các màn hình và tương tác

1. Splash giữ logo cũ trên đồng cỏ sáng, tiến độ theo bootstrap thật. Màn tập trung có vòng gỗ, thời gian lớn, mầm cây, Mori đọc sách và nút bắt đầu. Khi chạy, ưu tiên thời gian và cây. Kiểm tra đủ 6 chế độ có sẵn, kể cả Stopwatch, cùng trạng thái sẵn sàng, chạy, tạm dừng, tiếp tục, nghỉ ngắn/dài, kết thúc sớm, hoàn tất, nhận thưởng. Fullscreen ẩn tab và HUD phụ, có lối thoát rõ, xử lý Android Back. Thoát fullscreen không dừng phiên. Background rồi mở lại phải đúng thời gian, không nhân đôi thưởng hay thông báo.
2. Vườn mở ở mức thấy trọn khu đang sử dụng, chừa HUD và safe area. Tách camera khỏi tọa độ lưu. Pinch giữ điểm dưới tâm hai ngón, pan có giới hạn theo kích thước vườn và viewport, nút +/− và về giữa. Dùng chung phép biến đổi thuận/nghịch cho render, hit test và kéo thả. Không reset camera khi chọn cây, đóng popup hoặc cập nhật store. Culling ngoài viewport và tránh setState toàn màn mỗi frame.
3. Chọn trong kho → hiện bóng xem trước → kéo và bắt ô → báo hợp lệ hoặc lý do bị chặn → xác nhận hoặc hủy. Chạm cây đã đặt để xem/di chuyển/cất. Khi di chuyển bỏ qua chính footprint cũ, chặn trùng, ngoài biên và ô khóa. Không ghi DB trong lúc kéo. Hủy/Back giữ vị trí cũ. Lưu thành công mới cập nhật kho. Hai ngón thao tác camera không vô tình đặt cây. Sắp lớp theo chân vật thể. Thử sát bốn góc ở nhiều mức zoom.
4. Sổ thực vật dạng sổ giấy, shop có mái hiên, kho dùng cùng ô vật phẩm. Lọc theo nhóm thực vật và trạng thái sở hữu/trồng tương ứng dữ liệu hiện có. Giữ tìm kiếm và trạng thái rỗng. Bỏ nhãn, màu, bộ lọc rarity RPG khỏi UI, giữ dữ liệu tương thích. Đồng bộ thống kê, hồ sơ, nhiệm vụ, cài đặt, phần thưởng và thanh tab theo cùng phong cách. Không thêm tiền tệ chỉ vì có hình minh họa.
5. Dùng PopupProvider hiện có, mỗi lúc một popup. Không Alert mặc định. Nội dung dài cuộn, nút xác nhận/hủy luôn với tới được, khóa nhấn lặp, chặn thao tác xuyên nền. Kiểm tra bàn phím, Back, chữ lớn, vùng chạm tối thiểu 48 dp, tương phản cả ngày lẫn đêm.

## 4. Nghiệm thu

- Bổ sung test cho ánh xạ 80 ảnh cây và 14 item, round-trip tọa độ khi pan/zoom, collision, hủy di chuyển và chống nhận thưởng hai lần.
- Chạy npm run lint, npm run typecheck, npm test, npx expo-doctor, npx expo export --platform android --output-dir .tmp/focumori-export. Kiểm tra git diff --check, không đưa output build vào commit.
- Nếu có thiết bị hoặc emulator, kiểm tra màn nhỏ và lớn, chụp lại Focus, Fullscreen, Garden đang kéo cây, Shop, Collection và popup. Thử bật lại app khi offline và kiểm tra dữ liệu. Ghi rõ bước chưa chạy và lỗi thực tế. Không tuyên bố đã kiểm tra máy thật khi chưa có.
- Báo file đã sửa, test và ảnh trước/sau nếu có. Chỉ stage file liên quan. Khi được phép commit/push, commit "feat: integrate Focumori artwork and refine focus and garden interactions" rồi push nhánh làm việc, không force push hoặc merge main.
