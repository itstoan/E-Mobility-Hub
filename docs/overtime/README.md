# Tài liệu triển khai: Vehicle Images, Campus Map & A* Pathfinding

Tài liệu này tổng hợp toàn bộ các thay đổi đã thực hiện ở mức MVP cho 3 hạng mục: **Ảnh phương tiện (Vehicle Images)**, **Bản đồ khu vực ĐHQG-HCM (Leaflet + OpenStreetMap)** và **Thuật toán tìm đường ngắn nhất A\***.

Các vấn đề tạm thời và hạng mục cần hoàn thiện tiếp được ghi nhận tại [open-issues.md](./open-issues.md).

---

## 1. Ảnh phương tiện (Vehicle Images)

### Tài nguyên & Component đã thêm
* `src/assets/vehicles/`: Lưu trữ 5 ảnh phương tiện mẫu (`ev-01.jpg`, `ev-02.jpg`, `ev-03.jpg`, `ev-04.jpg`, `ev-05.png`).
* `src/assets/vehicles/index.ts`: Khai báo `VEHICLE_IMAGE_MAP` ánh xạ theo mã xe (`EV-01` đến `EV-05`) kèm hàm `getVehicleImageAsset(vehicleId)` có cơ chế fallback theo hash cho các ID xe mới.
* `src/components/ui/VehicleImage.tsx`: Component hiển thị ảnh phương tiện dùng chung (tự chọn `object-contain` trên nền trắng hoặc `object-cover` tùy ảnh) và được export qua `src/components/ui/index.ts`.

### Các màn hình đã thay thế placeholder `"Vehicle Image"`
* `src/features/mobility-hub/pages/ExploreHubsPage.tsx` (mục *Recently Viewed* và danh sách kết quả tìm kiếm *Shared Electric Vehicles*).
* `src/features/mobility-hub/pages/VehicleDetailsPage.tsx` (khung ảnh chi tiết xe).
* `src/features/reservations/pages/VehicleReservePage.tsx` (danh sách xe thay thế khi xe đang chọn không khả dụng).
* `src/features/reservations/pages/MyReservationsPage.tsx` (thẻ thông tin xe đang đặt trước và danh sách xe thay thế khi báo cáo sự cố trước chuyến đi).

---

## 2. Bản đồ thực tế khu vực ĐHQG-HCM (Leaflet + OpenStreetMap)

### Thư viện đã cài đặt
* `leaflet` và `@types/leaflet` (cập nhật trong `package.json` và `package-lock.json`).

### Dữ liệu bản đồ tạm thời
* `src/data/mock/campusMapData.ts`:
  * `VNU_HCM_CENTER`, `VNU_HCM_DEFAULT_ZOOM`: Tâm bản đồ mặc định tại khu đô thị ĐHQG-HCM.
  * `HUB_MAP_LOCATIONS`: Tọa độ tạm thời cho 3 Mobility Hub (`HUB-A`, `HUB-B`, `HUB-C`).
  * `PRESET_START_LOCATIONS`: 5 điểm xuất phát mẫu trong khuôn viên ĐHQG-HCM (Thư viện Trung tâm, Ga Metro ĐHQG, ĐH Khoa học Tự nhiên, ĐH Quốc tế, KTX Khu A).
  * `getVehicleMapPosition(vehicle, indexWithinHub)`: Tính vị trí hiển thị cho từng xe tại Hub (offset nhỏ để không chồng marker) và vị trí giả lập trên đường cho xe đang ở trạng thái `in_use` (`currentHubId === null`).

### Component bản đồ & tích hợp theo vai trò
* `src/components/map/CampusMobilityMap.tsx`:
  * Hiển thị nền bản đồ OpenStreetMap qua Leaflet.
  * Hiển thị marker các Mobility Hub / trạm sạc (phân biệt Online, Disconnected, At-Risk) và marker các phương tiện theo trạng thái (`available`, `reserved`, `in_use`, `unavailable` / khác).
  * Có nút bật/tắt lớp scooter (`Show/Hide Scooters`) và lớp đồ thị đường nội khu (`Show/Hide Road Graph`).
  * Popup tương tác trên từng Hub và từng xe.
* Tích hợp cho **Student**: `src/features/mobility-hub/pages/ExploreHubsPage.tsx` (`mode="student"`), cho phép xem chi tiết xe (`View Vehicle Details →`) hoặc chọn Hub làm đích tìm đường (`Find Shortest Path Here (A*)`).
* Tích hợp cho **System Operator**: `src/features/monitoring/pages/MonitorNetworkPage.tsx` (`mode="operator"`), hiển thị tổng quan không gian mạng lưới Hub, cảnh báo rủi ro (`hubRisks`) và điều hướng sang trang chi tiết Hub (`View Hub Details →`).

---

## 3. Thuật toán tìm đường ngắn nhất A* (A-Star)

### Cài đặt thuật toán & đồ thị
* `src/utils/astar.ts`:
  * `haversineMeters(a, b)`: Tính khoảng cách đường chim bay theo mét giữa hai tọa độ `(lat, lng)`, dùng làm trọng số cạnh `g(n)` và hàm heuristic `h(n)` (admissible heuristic).
  * `findShortestPathAStar(graph, startNodeId, goalNodeId)`: Tìm đường đi ngắn nhất giữa 2 nút trên đồ thị vô hướng có trọng số.
  * `findNearestGraphNode(graph, position)`: Tìm nút giao gần nhất với một tọa độ bất kỳ.
  * `findShortestPathFromPosition(graph, startPosition, goalNodeId)`: Tính đường đi ngắn nhất từ một tọa độ bất kỳ đến nút đích (nối từ vị trí xuất phát tới nút đồ thị gần nhất rồi chạy A*).
* `src/data/mock/campusMapData.ts`:
  * `VNU_HCM_CAMPUS_GRAPH`: Đồ thị đường nội khu ĐHQG-HCM gồm 14 nút giao/địa điểm (`N-HUB-A`, `N-HUB-B`, `N-HUB-C`, `N-LIBRARY`, `N-CREATIVE-SQ`, `N-IU`, `N-HCMUS`, v.v.) và 22 cạnh kết nối.

### Trải nghiệm người dùng trên bản đồ (Student Mode)
* **Chọn điểm xuất phát**: Chọn từ danh sách địa điểm mặc định (`PRESET_START_LOCATIONS`), lấy vị trí hiện tại qua trình duyệt (**Use My GPS**), hoặc bật **Pick Start Point on Map** để click chọn một vị trí bất kỳ trên bản đồ.
* **Chọn điểm đích**: Chọn Hub đích từ dropdown hoặc bấm trực tiếp từ popup của Hub.
* **Hiển thị kết quả**: Vẽ tuyến đường ngắn nhất bằng polyline trên bản đồ (kèm đoạn nét đứt nối từ điểm xuất phát tùy ý vào nút giao gần nhất nếu có), hiển thị lộ trình các nút đi qua, tổng quãng đường (`m` / `km`) và thời gian đi bộ / đi e-scooter ước tính.

---

## 4. Kiểm thử & Xác minh

* **Unit tests (`npx vitest run`)**: 7/7 file test đạt `30/30` test case passed, trong đó có 4 test case mới cho thuật toán A* tại `tests/unit/astar.test.ts`.
* **Lint (`npx eslint ...`)**: 0 lỗi, 0 cảnh báo trên toàn bộ các file thêm mới và chỉnh sửa.
* **Build (`npm run build` — `tsc -b && vite build`)**: Biên dịch TypeScript và đóng gói Vite thành công.
