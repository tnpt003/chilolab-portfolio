---
title: Desktop Pet
slug: pet-desktop
locale: vi
description: Một chú mèo nhỏ sống ngay trên desktop Windows của bạn. Bế, vuốt ve, cho ăn, thay đồ cho mèo. Bạn cũng có thể dắt mèo đi đánh slime. App tự cập nhật khi có bản mới.
kind: pet
order: 1
stack: ['C#', 'WPF', '.NET 10', 'Python']
downloadNote: 'Bộ cài chưa được ký số, nên trình duyệt và Windows có thể cảnh báo lúc tải và lúc chạy. Bấm Keep rồi Run anyway như các bước cài đặt. Không cần quyền admin.'
install:
  - icon: download
    title: 'Tải bộ cài'
    text: 'Bấm nút **Tải Desktop Pet bản mới nhất cho Windows** để tải `PetComputer-win-Setup.exe`. Muốn chạy không cần cài thì chọn bản Portable (.zip).'
  - icon: archive
    title: 'Giữ file lại'
    text: 'Nếu trình duyệt báo file ít người tải, bấm **Keep** (Chrome) hoặc **… → Keep → Show more → Keep anyway** (Edge).'
    shot: keep
  - icon: shield
    title: 'Chạy bộ cài'
    text: 'Mở file vừa tải. Nếu Windows báo "Windows protected your PC", bấm **More info → Run anyway**.'
    shot: smartscreen
  - icon: cat
    title: 'Gặp Chilo'
    text: 'Mèo tự mở ra trên desktop. App tự cập nhật, nên có bản mới cũng không cần tải lại.'
preview:
  image: ../../../assets/pet-desktop/pet-battle-hub.png
  alt: Giao diện chọn chế độ phiêu lưu và chiến đấu trong Desktop Pet.
video: /media/pet-promo.mp4
videoPoster: ../../../assets/pet-desktop/pet-video-poster.png
gallery:
  - image: ../../../assets/pet-desktop/gallery/fishing.png
    alt: Mèo Chilo ngồi câu cá bên hồ nhỏ ở góc desktop.
  - image: ../../../assets/pet-desktop/gallery/cooking.png
    alt: Mèo Chilo nấu ăn bên nồi đang sôi trên bếp lửa.
  - image: ../../../assets/pet-desktop/gallery/portal.png
    alt: Cổng dịch chuyển màu tím hiện bên cạnh mèo, có nhãn Click to enter.
  - image: ../../../assets/pet-desktop/gallery/chapter-map.png
    alt: Bản đồ Chương 1 The Slime Invasion với năm màn chơi, đang chọn màn Break through.
  - image: ../../../assets/pet-desktop/gallery/battle.png
    alt: Mèo Chilo được nhấc khỏi mặt đất trong lúc slime tràn lên từ đáy màn hình.
  - image: ../../../assets/pet-desktop/gallery/victory.png
    alt: Bảng chiến thắng sau khi hạ Slime King, kèm thời gian, số slime đã hạ và các nâng cấp của lượt chơi.
---

Desktop Pet đưa chú mèo Chilo lên desktop Windows của bạn. Mèo tự đi dạo, câu cá, nấu ăn ngay trên màn hình. Bạn có thể nhấc mèo lên, kéo thả, vuốt ve, cho ăn, chơi cùng mèo, và đổi ngoại hình, phụ kiện cho mèo.

## Chế độ chiến đấu

Chế độ chiến đấu là phần thêm, chơi hay không tùy bạn: desktop biến thành nơi phiêu lưu với slime, kỹ năng và trang bị. Không đánh nhau thì mèo vẫn ở đó làm bạn với bạn trên desktop.

## Công nghệ

Mình viết Desktop Pet bằng C# / WPF trên .NET 10, kèm một dịch vụ hành vi bằng Python (không bắt buộc). Chuyển động, tương tác, hoạt ảnh và chiến đấu đều chạy bằng C#, nên dịch vụ Python có tắt thì mèo vẫn hoạt động bình thường.

## Yêu cầu hệ thống

App cần Windows 10 hoặc 11 bản 64-bit (x64), không cần quyền admin. App miễn phí, có tiếng Anh, tiếng Việt và tiếng Nhật. Bản phát hành nằm ở [repo GitHub công khai](https://github.com/tnpt003/Pet-Computer); repo này chỉ có bản phát hành, không có mã nguồn.

## Video

Mình đăng video ngắn về Chilo và quá trình làm app trên [kênh YouTube ChiloLab](https://www.youtube.com/@chilolab).
