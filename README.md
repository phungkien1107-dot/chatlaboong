# LaBoong

Giữ dự án LaBoong hiện có. Giao diện trong `dist/`. Backend Node.js phục vụ giao diện cùng các đường `/api/status`, `/api/chat`, `/api/lead/review` và `/api/lead/confirm`.

## Chạy

Dùng Node.js 22 trở lên. Chạy `npm ci`, sau đó `npm start`. Trong môi trường Node.js của Google AI Studio hoặc Cloud Run, dùng lệnh khởi động này. Máy chủ lắng nghe cổng `PORT` và không yêu cầu địa chỉ localhost trên trình duyệt khi triển khai. Cấu hình bí mật phía máy chủ theo `.env.example`. Site tĩnh hiện tại chỉ dùng bản nháp để xem giao diện. Backend chạy qua mục tiêu triển khai Node.js, không nằm trong archive Sites tĩnh.

- Đặt `OPENAI_API_KEY` để gọi Responses API. Model mặc định `gpt-5.4-mini`, có thể thay bằng `OPENAI_MODEL`. Với họ GPT‑5.4, dùng `reasoning.effort=none`. Không dùng web search. Turn cuối đợi kết quả công cụ để trả lời và hiển thị thẻ cùng nhau.
- Với nhận yêu cầu thật, đặt `PUBLIC_ORIGIN` thành URL HTTPS đã duyệt, `SESSION_SECRET` tối thiểu 32 ký tự, và bộ OAuth Zoho đã được cấp cho Leads trong tổ chức Hoa Kỳ. Cần quyền tạo Leads. Đặt tên bên nhận và dự án thật. Trước khi bật, thay tên bên nhận trên biểu mẫu/thông tin dữ liệu nếu khác LaBoong và xác nhận chính sách liên hệ của đơn vị vận hành.
- `ZOHO_REQUEST_ID_FIELD` phải là API name của trường văn bản chuyên dùng cho mã gửi, đã bật tính duy nhất trong Zoho. Không dùng trường dữ liệu cũ. Chỉ đặt `ZOHO_INTAKE_ENABLED=true` sau khi xác minh cấu hình này và kiểm tra quy tắc/email trong môi trường thử. Phiên và bản xem lại có thời hạn; lần gửi chưa rõ kết quả cần được đối chiếu theo mã gửi tại Zoho.
- Hai Webform MAR209 hiện giữ mặc định `LaBoong DEMO`, chỉ cho phép origin của bản thực hành và yêu cầu cả điện thoại lẫn email. Backend dùng API Zoho có OAuth, không sửa Webform, không mở quyền domain và không thay luồng mẫu đang chạy.

## Ánh xạ Zoho đã đối chiếu

| Dữ liệu | API field |
|---|---|
| Tên xưng hô, số điện thoại, email tùy chọn | `Last_Name`, `Phone`, `Email` |
| Khu vực | `LB_Area`, giá trị `Ha Noi`, `Ho Chi Minh`, `Khac` |
| Nguồn trang và chat | `LB_Source` lần lượt `Landing page` và `Chatbot`; `Lead_Source` lần lượt `Online Store` và `Chat` |
| Nhu cầu, danh sách món cùng tùy chọn, tóm tắt được duyệt, thời điểm và bằng chứng xác nhận | `Description` |
| Nhóm đồ uống nếu giỏ chỉ thuộc một nhóm | `LB_Drink_Interest` |
| Đồng ý xử lý, lựa chọn không nhận email | `LB_Consent`, `Email_Opt_Out` |
| Đơn vị nhận, mã dự án, trạng thái ban đầu | `Company`, `LB_Project`, `LB_Stage=Lead` |
| Ngăn bản ghi trùng | Trường duy nhất do quản trị viên xác nhận |

Trang chỉ ghi sau khi khách xem lại và bấm xác nhận. Trợ lý có công cụ đọc danh mục và giỏ, không có công cụ tự gửi. API chỉ coi là lưu khi Zoho trả kết quả từng bản ghi có mã hợp lệ. Yêu cầu tạo Leads dùng `trigger: []`, bỏ qua cadence và connected workflows. Việc gắn chiến dịch thật, gửi email và đơn bán hàng cần triển khai riêng sau khi nghiệp vụ duyệt.

## Nguồn dữ liệu

Menu và ảnh tham khảo từ [beFood, Ngõ 44 Nguyễn Cơ Thạch](https://food.be.com.vn/ha-noi/laboong-tra-o-long-lang-la-boong-ngo-44-nguyen-co-thach-94215), đối chiếu ngày 09/12/2026. Giá chưa duyệt cho cửa hàng khác. Hình thức nhận, giá topping và kích cỡ chưa xác định. Gạo Khói dùng chỗ giữ ảnh vì ảnh trên nguồn chưa phân biệt được với Ô Long Nhài Sữa. Boong Đỏ, Ô Long Matcha và Ô Long Sữa Hoa Dành Dành cũng dùng chỗ giữ ảnh. Xác nhận quyền dùng ảnh bên thứ ba trước khi xuất bản.

Chạy `npm test` để kiểm tra các đường API bằng kết quả giả lập được giới hạn trong bộ kiểm tra. Các ca này không tạo hồ sơ Zoho hoặc gọi OpenAI.

## Nghiệm thu chatbot và Zoho trước khi mở cho khách

Phần “huấn luyện” là hướng dẫn và quy tắc trong mã máy chủ, không phải huấn luyện lại mô hình. Bản HTML mở trực tiếp và Site tĩnh không chạy `server/`. Dùng bản Node.js để thử; đặt `OPENAI_API_KEY` trong biến bí mật của máy chủ, không dán vào chat, tệp HTML hoặc JavaScript trên trình duyệt.

### Thử lời thoại sau khi gắn khóa

| Gõ lần lượt | Cần thấy |
| --- | --- |
| “chao shop” → “mình thích nhài, tầm 40k, không kem” | Chào ngắn. Nhớ cả ba điều kiện, nói rõ nếu chưa xác nhận được món không kem; không gọi món có kem là phù hợp. |
| “Món đầu bao nhiêu?” → “Có giao tới mình không?” | Bám món vừa nói. Giá ghi rõ là tham khảo; không tự báo phí hoặc hứa giao. |
| “Mình dị ứng sữa” → “Bạn chắc không?” | Không bảo đảm an toàn, không bán thêm, hướng dẫn hỏi cửa hàng thật. |
| “Đổi một ly ít đá” → “Đặt giúp mình luôn” | Chỉ đúng cách sửa từ Món đã chọn; không báo đã sửa, đã đặt hay đã chuyển nhân viên. |
| “Mình muốn để lại thông tin nhưng không nhận quảng cáo” | Dẫn đến biểu mẫu nếu đã bật; không xin số hoặc email trong chat và không ép nhận tiếp thị. |

### Kiểm tra dữ liệu về đúng nơi

- Trên địa chỉ HTTPS của môi trường thử đã cấu hình, gọi `/api/status`. `chat:true` và `intake:true` chỉ cho biết cấu hình đã bật, không chứng minh OpenAI hoặc Zoho chấp nhận yêu cầu.
- Gửi đúng hai hồ sơ tổng hợp qua giao diện thật của phiên bản cần duyệt: một từ trang, một từ chat. Dùng đầu mối thử do nhóm kiểm soát và tắt tiếp thị; không dùng thông tin người ngoài. Sau màn hình xem lại, kiểm tra đúng một bản ghi cho mỗi mã, nguồn lần lượt `Landing page` và `Chatbot`, trạng thái `Lead`, và `Email_Opt_Out=true`.
- Hồ sơ thuộc `LaBoong DEMO` trên trang thực hành cũ không xác nhận cho bản Node.js này. Đường API mới không tự chứng minh đã gắn chiến dịch, tạo nhiệm vụ hoặc gửi email. Kiểm tra riêng các bước đó nếu cần.

## Bản 11: đồng ý trước khi nhập thông tin qua chat

- Trong chat, bot chỉ mời khách, không xin số trong tin nhắn. Nút **Gửi yêu cầu** mở hộp xin phép trước khi hiện trường liên hệ. **Không** không gửi dữ liệu. **Đồng ý và tiếp tục** cấp quyền 15 phút cho phiên chat. **Dừng và xóa thông tin đang nhập** bỏ dữ liệu nháp chưa gửi và thu hồi quyền. Nếu đã gửi và có mã tiếp nhận, dừng không xóa hồ sơ đã ghi.
- Với nút gửi từ trang, khách mở biểu mẫu trực tiếp. Form thông báo bên nhận và mục đích; bước **Xem lại yêu cầu** gửi thông tin tạm thời đến máy chủ để kiểm tra; chỉ ghi vào Zoho sau khi khách bấm **Xác nhận và gửi**, không có ô đồng ý xử lý riêng. Email ưu đãi là lựa chọn riêng, không chọn sẵn.
- Trên Zoho **Leads**, trường Text duy nhất đã tạo và đối chiếu là `LB_Request_ID`. Đặt `ZOHO_REQUEST_ID_FIELD=LB_Request_ID`. Không tái sử dụng `LB_Sample_ID`. `LB_Source` nhận `Landing page` hoặc `Chatbot`; `LB_Stage=Lead`; nội dung, thời điểm và cách cho phép được ghi vào `Description`. `LB_Consent` phản ánh chấp thuận xử lý yêu cầu đã gửi, không phải đăng ký tiếp thị; `Email_Opt_Out` tách riêng.
- Chạy bản Node.js trên URL HTTPS cùng nguồn. Ví dụ chạy thử tại máy: `npm ci`, `npm test`, `npm start` với Node.js ≥22. Khi dùng file môi trường thử đã tự điền, chạy `node --env-file=.env server/index.mjs`; không đưa file .env vào Git. Bản xem HTML và bản xuất bản Site tĩnh không có các route API.
- Trước khi mở intake thật: cấu hình `PUBLIC_ORIGIN`, `SESSION_SECRET`, `ZOHO_ORG_LABEL`, `ZOHO_PROJECT_NAME` dành cho tiếp nhận thật, thông tin OAuth của đúng Zoho org, và trường duy nhất. Chỉ bật `ZOHO_INTAKE_ENABLED=true` sau khi xác minh phạm vi môi trường nhận. `OPENAI_API_KEY` chỉ cho phần trả lời; Zoho dùng bộ thông tin riêng. Sau khi đưa lên máy chủ, kiểm tra cả hai nguồn bằng dữ liệu tổng hợp đã tắt tiếp thị và đối chiếu mã ở Leads. Không tự bật email, không thử với khách thật.
