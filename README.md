# Grand Sudoku Studio

Sudoku 1–2 người chơi, 5 mức độ khó, ghi nháp, hoàn tác, gợi ý và lịch sử. Bản web máy tính giữ bàn Three.js và các chủ đề gốc. Android dùng bàn cảm ứng 9×9 và bố cục thích ứng theo chiều màn hình, ưu tiên thao tác trực tiếp trên Galaxy Tab S10 FE.

## Chạy bản web

Cài Node.js 22 và npm, sau đó chạy:

```sh
npm install
npm run dev
```

Mở địa chỉ Vite hiển thị. Dùng `npm run lint`, `npm test` và `npm run build` để kiểm tra. Kiểm thử giao diện cần `npx playwright install chromium` rồi `npm run test:ui`.

## Tải APK từ GitHub Actions

1. Mở tab **Actions → Android build**, chọn lần chạy thành công trên nhánh `feat/android-app`.
2. Trong **Artifacts**, tải **grand-sudoku-android**, giải nén và lấy `app-debug.apk`.
3. Chép APK lên Tab S10 FE, mở tệp và cho phép cài ứng dụng từ nguồn này khi Android hỏi. Sau khi cài có thể tắt lại quyền này.

Có thể cài bằng ADB khi máy đã được cấp quyền gỡ lỗi:

```sh
adb devices
adb -s DEVICE_SERIAL install -r app-debug.apk
```

Mặc định GitHub Actions dùng khóa debug tạm thời, vì vậy các lần dựng có thể có chữ ký khác nhau. Để cập nhật đè và giữ dữ liệu, quản trị viên có thể cấu hình các GitHub Actions secrets `ANDROID_DEBUG_KEYSTORE_BASE64`, `ANDROID_DEBUG_STORE_PASSWORD`, `ANDROID_DEBUG_KEY_PASSWORD` và `ANDROID_DEBUG_KEY_ALIAS` cho một khóa debug riêng được bảo vệ. Không đưa khóa hoặc mật khẩu vào repository. Nếu chữ ký khác, Android sẽ từ chối cài đè. Gỡ ứng dụng sẽ xóa dữ liệu trên máy.

## Build Android trên máy cá nhân

Cài Node.js 22, JDK 21, Android Studio và Android SDK theo phiên bản trong `android/variables.gradle`. Mở thư mục `android` bằng Android Studio, đồng bộ Gradle và chọn thiết bị để chạy. Hoặc dùng dòng lệnh:

```sh
npm install
npm run android:sync
cd android
./gradlew assembleDebug
./gradlew bundleRelease
```

Trên Windows dùng `gradlew.bat`. APK nằm trong `android/app/build/outputs/apk/debug/`. AAB release chưa ký nằm trong `android/app/build/outputs/bundle/release/`. Để phát hành, cấu hình khóa release riêng trong Android Studio hoặc Gradle và giữ bí mật thông tin ký.

Thư mục `android` chứa dự án Capacitor dựa trên mẫu Android Capacitor 8.0.0. Sau khi thay đổi mã web, chạy lại `npm run android:sync`. Actions xuất thêm `npm-lockfile` để đối chiếu phiên bản phụ thuộc. Có thể dùng lockfile đó với `npm ci` nếu đã đưa vào repository.

## Sử dụng offline

Ứng dụng đóng gói tài nguyên và font. Ván đang chơi, lịch sử, kỷ lục và tùy chọn được lưu trên thiết bị. Khi chuyển ứng dụng, bộ đếm dừng và ván ở trạng thái tạm dừng. Nút Back đóng bảng đang mở, sau đó tạm dừng hoặc về trang chính. Tạo ván mới từ trang chính sẽ thay thế ván đang lưu.

Bàn cảm ứng dùng giao diện phẳng để thao tác chính xác. Bản web máy tính vẫn có chế độ 3D và các điều khiển gốc.
