
CAP NHAT V2.0.6
- Them danh sach lop co dinh: nhap/paste nhieu ten hoc sinh, sau do nhap diem truc tiep tren bang diem.
- Them ngay lam bai, trang thai vang, da/chua lam bu cho tung hoc sinh.
- Excel bang diem co them ngay lam bai va trang thai.
- Static sheet khi xuat truong/khoi/lop duoc chia ro theo khoi, lop, bai lam, hoc ky, ky nang; cot ho ten va tong diem dat ben phai de de doc.

GRADING APP - SQLITE CLEAN VERSION

CACH CHAY LOCAL
1) Giai nen thu muc app
2) Neu may da cai Node.js: bam Start-Grading-App.bat
   - Lan chay dau tien file .bat se tu chay npm install de cai sql.js
   - Neu muon chay thu cong: npm install, sau do node script.js
3) Mo trinh duyet vao: http://127.0.0.1:3000

DU LIEU DUOC LUU O DAU?
- Du lieu that KHONG nam trong repo app nua.
- Server luu du lieu vao SQLite database tai:
  C:\Users\<ten-user>\Documents\GradingAppData\grading-app.sqlite

Trong thu muc nay server tu tao:
- grading-app.sqlite
- backups\auto
- backups\daily
- backups\monthly
- backups\manual

VI SAO DUNG SQLITE?
- Du lieu dung chung tren cung mot may, khong phu thuoc Chrome/Brave/Edge
- Khong can deploy database online
- Phu hop dong goi app local/offline
- Giam rui ro push nham data hoc sinh len GitHub

GITHUB / GITIGNORE
- Repo chi nen push source code.
- Khong push data that.
- File .gitignore da chan:
  node_modules/
  data/
  backups/
  *.sqlite
  *.sqlite-shm
  *.sqlite-wal
  *.db
  *.xlsx
  *.zip
  *.exe

DATA TEMPLATE
- Thu muc data-template chi chua file mau rong de tham khao.
- Ban app nay khong tao truong/lop/hoc sinh/part mac dinh.

BAT DAU TEST TU DAU
- Lan dau mo app se trong.
- Ban tu tao: Truong -> Khoi -> Lop -> Hoc ky -> Bai lam -> Ky nang -> Part -> Nhap diem.
- Moi bai lam chi ton tai trong dung hoc ky duoc chon.
- Moi bai lam co danh sach ky nang va cau hinh part rieng; bai khac/hoc ky khac la du lieu rieng.
- Khi tao lop, app KHONG tu tao Reading/Part mau nua.

BACKUP / RESTORE
- Auto backup: tao truoc khi ghi data chinh, giu 100 ban gan nhat
- Daily backup: giu 30 ngay gan nhat
- Monthly backup: giu 12 thang gan nhat
- Manual backup: tao bang nut Backup / Restore trong app
- Soft delete: data bi xoa duoc dua vao trash de co the restore linh hoat
- Restore full: thay toan bo SQLite database bang backup da chon, va tao them mot backup hien tai truoc khi restore

IMPORT / EXPORT EXCEL
- Bam Nhap Excel de import mot hoac nhieu file .xlsx cung luc
- Chon loai file trong dropdown Xuat Excel, sau do bam nut Xuat Excel de export; giao dien khong con nhieu nut xuat rieng le
- Khi xuat, app chi hoi 1 option: co/khong co sheet Static. Da bo toan bo option mat khau.
- Co the xuat: ky nang dang chon, lop dang chon, khoi dang chon, truong dang chon, tat ca du lieu.
- Ten file export co them ten truong, ten bai lam va hoc ky de de phan biet.
- Bang diem export khong lap lai Truong/Khoi/Lop/Ky nang/Ten bai lam/Hoc ky o tung dong; cac thong tin nay duoc dua len heading lon o dau moi bang.
- Dong heading bai lam hien thi gon: Bai lam: <ten bai> - Hoc ky: I/II.
- File export co dong metadata an de app nhan biet chinh xac hoc ky khi import; neu metadata an khong co, app fallback doc tu dong heading "Bai lam: ... - Hoc ky: I/II".
- File export co cot an noi bo de luu so cau dung va cau hinh part. Nguoi dung khong thay cot nay khi mo Excel, nhung khi import lai app se khoi phuc duoc cot "Part dung" tren web.
- Sheet Static gom thong ke bang diem, bang xep hang hoc sinh, tong hop nhom diem va bieu do, duoc chia theo tung ky nang de de doc khi xuat ca lop/khoi/truong.
- Nut Xuat tong ket ho tro: Tong ket HK I, Tong ket HK II, Tong ket ca nam. Cong thuc trung binh hien tai la trung binh cong; co comment trong app.js tai calculateAverageForSummary() de tuy chinh cong thuc neu can.
- File tong ket cung co option them/khong them sheet Static.

CAP NHAT v2.0.5
- Import Excel ho tro chon nhieu file .xlsx cung luc.
- Neu file Excel khong co metadata an, app uu tien doc dong heading "Bai lam: ... - Hoc ky: I/II" de xac dinh hoc ky khi import.
- Khu vuc xuat Excel da gom thanh 1 dropdown + 1 nut Xuat Excel cho gon va de dung hon.

LUU Y
- GitHub Pages khong tu chay duoc server local. Muon dung SQLite local thi can chay Start-Grading-App.bat hoac node script.js tren may nguoi dung.
- Neu khong chay server, app co the fallback tam vao localStorage cua trinh duyet, nhung khong dong bo Chrome/Brave.

DEV MODE
- Chay binh thuong: npm start -> http://127.0.0.1:3000
- Chay dev auto reload/restart: npm run dev -> http://127.0.0.1:3001
- package.json da co san nodemon, browser-sync va concurrently.

CAP NHAT v2.0.7
- Nhap Excel co the bam nut hoac keo tha file .xlsx vao nut Nhap / Keo tha Excel.
- Danh sach lop co dinh co the nhap bang Excel.
- Ngay lam bai duoc quan ly chung trong Thong tin bai lam, khong nhap lap lai tung hoc sinh.
- Them He so diem cho bai lam; he so dung cho tinh tong ket, khong thay doi diem da nhap.
- Danh sach diem co che do xem theo tung bai, tong ket hoc ky, tong ket ca nam.
- Bang diem danh sach lop co nut Sua tung dong; diem tu dong autosave sau khi nhap, khong can nut Luu tung dong.


RESPONSIVE DESKTOP / LAPTOP
- Tu ban 2.0.9, giao dien tu scale theo kich thuoc man hinh PC/laptop.
- Man hinh lon: font, card, spacing va bang diem tu dong rong/to hon.
- Man hinh laptop nho: spacing va cot trai tu dong gon lai de van giu layout 2 cot khi du khong gian.
- Khong tap trung toi uu dien thoai; mobile chi giu fallback co ban.
