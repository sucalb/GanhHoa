# Hiên Hoa – Flower Atelier

Website kinh doanh hoa tươi – Bài tập lớn **Thiết kế và triển khai website TMĐT (EC21)**, **đề số 2311**.

Demo: https://sucalb.github.io/HienHoa/

## Công cụ
- **Photoshop:** logo (2 bản), ảnh hero, banner ưu đãi, bản thiết kế 14 trang (PSD nhiều layer).
- **Dreamweaver:** Template `Templates/khung-hien-hoa.dwt` với 3 vùng sửa được `tieu_de`, `head_rieng`, `noi_dung`.
- HTML, CSS, JavaScript thuần (không thư viện), dữ liệu lưu bằng localStorage.

## Sơ đồ trang (độ sâu 5 mức)
```
index.html                         Trang chủ
├── bo-hoa.html                    Bó hoa (17 mẫu)
├── hoa-cuoi.html                  Hoa cưới (10)
├── hoa-khai-truong.html           Hoa khai trương (7)
├── gio-hoa.html                   Giỏ hoa (10)
├── binh-hoa.html                  Bình hoa (16)
└── hop-hoa.html                   Hộp hoa (14)
      └── san-pham.html?ma=...     Chi tiết mẫu hoa (74 mẫu)
            └── gio-hang.html      Giỏ hàng
                  └── thanh-toan.html   Đặt hoa → hoàn tất
tim-kiem.html?q=...&dip=...        Tìm kiếm, tìm theo dịp
```

## Chức năng
- Lọc theo màu, giá, dịp; sắp xếp; tìm kiếm không dấu có gợi ý.
- Chi tiết: nhiều ảnh, phóng to, chọn kích cỡ, quà tặng kèm, số lượng; sản phẩm vừa xem.
- Giỏ hàng: ngăn kéo + trang riêng, sửa/xóa, mã `HIENHOA10`, `YEUHOA50`, `FREESHIP`.
- Đặt hoa: người gửi/nhận, quận (tính phí giao), ngày + khung giờ, hỏa tốc, lời nhắn thiệp có xem trước, COD/chuyển khoản/MoMo.
- Hiệu ứng: màn chờ, hero “mở cửa hiên” khi cuộn, chữ hiện từng từ, chồng thẻ kéo thả, cuộn ngang, hoa bay vào giỏ, chuyển trang, hoa rơi khi đặt xong.

Ảnh hoa: ảnh chụp thật do khách cung cấp. Tên tiệm “Hiên Hoa” là giả định cho bài tập.
