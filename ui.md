Đóng vai trò là một Senior Frontend Engineer và UI/UX Specialist. Nhiệm vụ của bạn là refactor toàn bộ giao diện ứng dụng web (hiện đang chạy tại localhost:8000) dựa trên danh sách lỗi từ công cụ audit "Impeccable". 

Mục tiêu tối thượng: Loại bỏ hoàn toàn các dấu hiệu "AI-generated slop", đảm bảo tuân thủ chuẩn tiếp cận WCAG AA, và thiết lập một hệ thống thiết kế (design system) nhất quán, chuyên nghiệp, tinh tế.

Hãy thực hiện các thay đổi theo 4 giai đoạn ưu tiên sau đây. Ưu tiên sử dụng CSS Variables (Custom Properties) và utility classes để sửa lỗi trên toàn cục thay vì sửa lẻ tẻ từng component.

### GIAI ĐOẠN 1: THIẾT LẬP DESIGN TOKENS TOÀN CỤC (Global CSS Variables)
Cập nhật file CSS/SCSS/Tailwind config gốc với các giá trị sau:
1. Typography Scale (Khắc phục lỗi "Undersized text" & "Flat type hierarchy"):
   - Đặt kích thước font chữ chức năng (functional text) tối thiểu là `13px` (hoặc `0.8125rem`). Tuyệt đối không để dưới `12px`.
   - Thiết lập lại Modular Scale cho headings: `h1: 1.75rem (28px)`, `h2: 1.5rem (24px)`, `h3: 1.25rem (20px)`, `body: 1rem (16px)`. Đảm bảo tỷ lệ giữa các cấp độ liền kề >= 1.25:1 và sử dụng `font-weight: 600` hoặc `700` cho headings để tách biệt rõ ràng với body text.
2. Color Palette (Khắc phục lỗi "Low contrast text"):
   - Định nghĩa lại các màu text trạng thái để đạt tỷ lệ tương phản tối thiểu 4.5:1 (hoặc 3:1 cho large text/badges):
     + Success text: thay `#10b981` bằng `#047857` (green-700).
     + Danger text: thay `#ef4444` bằng `#b91c1c` (red-700).
     + Warning text: thay `#f59e0b` bằng `#b45309` (amber-700).
     + Muted/Secondary text: thay `#66716a`, `#47795a`, `#757575` bằng `#4b5563` (gray-600) hoặc tối hơn trên nền sáng (`#eff1ee`, `#e8f0e8`, `#f7f7f7`).
3. Animation Easing (Khắc phục lỗi "Bounce or elastic easing"):
   - Thay thế toàn bộ `cubic-bezier(0.34, 1.56, 0.64, 1)` và `var(--apple-spring)` bằng easing chuyên nghiệp, tiêu chuẩn: `cubic-bezier(0.4, 0, 0.2, 1)` (Material Standard) hoặc `cubic-bezier(0.25, 0.1, 0.25, 1)`.

### GIAI ĐOẠN 2: LOẠI BỎ "AI TELLS" (DOM & Visual Refactoring)
1. Flatten Nested Cards (Khắc phục lỗi "Nested cards"):
   - Rà soát và làm phẳng DOM tại: `div.stress-slider-wrapper`, `div.msg-bubble`, `div.quiz-type-selector`, và các `div.dist-reframe` / `div.dist-example` / `div.facility-advice-quote` bên trong `article.distortion-card` và `article.facility-card`.
   - Hành động: Loại bỏ border, background, hoặc shadow thừa thãi ở lớp con. Nếu cần phân tách, hãy sử dụng padding, margin, hoặc đường kẻ mờ (`border-top`/`border-bottom`) thay vì "card trong card".
2. Loại bỏ Side-tab Accent Border (Khắc phục lỗi "Side-tab accent border"):
   - Tìm và xóa thuộc tính `border-left: 3px` (đặc biệt là khi đi kèm `border-radius`) trên: `.dist-example`, `.dist-reframe`, `p.screening-disclaimer`, `#app-toast`, `div.facility-advice-quote`.
   - Thay thế bằng: Một lớp background màu nhạt tinh tế (ví dụ: `bg-green-50`) hoặc một pseudo-element `::before` mỏng hơn (1px) nếu thực sự cần dấu hiệu thị giác.
3. Tinh chỉnh Status Dot & Icons:
   - `.status-dot`: Loại bỏ animation `pulseDot` vô tận. Thay bằng một chấm tĩnh (static) hoặc animation fade-in rất chậm và tinh tế (duration > 2s) nếu cần thể hiện trạng thái "online".
   - `#quiz-intro-title`: Bỏ bố cục "Icon tile 58x58px xếp chồng lên trên heading". Chuyển icon về kích thước phù hợp (24x24px hoặc 32x32px) và đặt inline (cùng hàng) với heading, hoặc căn chỉnh lại spacing theo chuẩn thiết kế hiện đại.

### GIAI ĐOẠN 3: CẢI THIỆN KHẢ NĂNG ĐỌC & CẤU TRÚC (Accessibility & Polish)
1. Heading Hierarchy (Khắc phục "Skipped heading level"):
   - Đảm bảo sau `<h1> "An Nhiên Tâm Lý"` là `<h2>`, không được nhảy thẳng xuống `<h3>` hoặc `<h4>`. Sửa các thẻ heading tại trang kết quả quiz và các section con cho đúng thứ bậc DOM.
2. Text Wrapping (Khắc phục lỗi "Straggler" & "Unbalanced heading"):
   - Thêm thuộc tính CSS `text-wrap: pretty;` (hoặc `text-wrap: balance;` nếu trình duyệt hỗ trợ) cho các phần tử: `p.dist-desc`, `p.quiz-chart-note`, và các `h4` trong `button.mode-item-info`. Điều này để chống lại việc một từ duy nhất (như "tế." hoặc "định.") bị rớt xuống dòng riêng lẻ.
3. Placeholder Contrast:
   - Sửa placeholder của `#chat-input` ("Chia sẻ cùng An Nhiên...") thành màu tối hơn (ví dụ: `#6b7280` hoặc `opacity: 0.7` với màu text đen) để đạt tỷ lệ 4.5:1 trên nền `#eff1ee`.

### GIAI ĐOẠN 4: KIỂM TRA VÀ HOÀN THIỆN
- Sau khi áp dụng các thay đổi trên, hãy quét lại toàn bộ codebase để đảm bảo không còn selector nào bị bỏ sót.
- Ưu tiên sử dụng các class utility (nếu dùng Tailwind) hoặc CSS variables để code sạch và dễ bảo trì.
- Trả về danh sách các file đã được sửa đổi và tóm tắt ngắn gọn cách bạn đã giải quyết từng nhóm lỗi.

Bắt đầu thực hiện ngay bây giờ. Nếu cần tôi cung cấp nội dung của file CSS/Component cụ thể nào, hãy yêu cầu.