# QuakeCourier · Sistem Diseminasi Informasi Gempa

**Bahasa Indonesia** · [English](README.md) · [**Buka demo interaktif**](https://umarptk.github.io/quakecourier/) · [Pengujian](test.js)

Bagaimana jika gempa kedua masuk saat operator sedang mengonfirmasi buletin pertama? Coba cara QuakeCourier menjaga kecocokan peta, pesan dan tujuan, termasuk saat bukti pengiriman hilang.

![Simulasi Receiver dengan peta rekaan dan status tiga tujuan](preview.png)

## Menjalankan demo lokal

Unduh atau klona repositori ini. Buka `index.html` di browser modern dan biarkan semua berkas dalam satu folder. Demo berjalan tanpa instalasi, akun, atau jaringan. Tampilan berkas GitHub hanya memperlihatkan kode. Pilih **ID** untuk bahasa Indonesia. Berganti bahasa mempertahankan sesi. Muat ulang halaman untuk mengosongkan kedua simulasi.

## Coba tiga skenario gangguan

| Skenario | Langkah | Hasil yang diharapkan |
| --- | --- | --- |
| Event berurutan | Pilih **Tinjau A + B**, lalu **Simulasi event** dan **Konfirmasi simulasi**. | SIM-005 tetap terpilih. Alarm visual SIM-006 masih aktif. Setelah **Stop semua alarm**, SIM-006 tetap belum dikirim. |
| Bukti penerimaan (ACK) hilang | Pilih **Ulangi**. Centang **Simulasi kehilangan bukti**, tinjau A + B dan konfirmasi. Pilih **Simulasi ACK susulan**. | Status A berubah dari Periksa menjadi Terverifikasi tanpa kirim ulang. B tetap terverifikasi. Hanya C yang masih bisa dipilih. |
| Gangguan QC sementara | Di **Lab QC**, tekan **Proses antrean** dua kali, **Maju 30 detik**, lalu proses lagi. | Tugas 1 diproses bersama tugas 8. Tugas 7 menunggu sementara tugas lain selesai. Antrean kosong setelah percobaan kedua. |

## Rancangan sistem

```mermaid
flowchart LR
  A[Listener] --> B[Peta dan buletin]
  A --> Q[Antrean QC]
  B --> R[Receiver]
  R -. Transfer ACK .-> B
  R --> P[Tinjauan operator]
  P --> D[Proses pengiriman]
  D --> G[Grup]
  G -. Bukti .-> V[Status per tujuan]
  V --> R
```

Sistem asli memakai Python, Qt, SQLite, GMT, Selenium dan layanan Linux yang dikelola systemd. Diagram menyederhanakan satu alur pengiriman. Demo browser memakai JavaScript dan Canvas untuk memperagakan keputusan di Receiver dan antrean kendali mutu (QC) yang terpisah.

- **Identitas dan waktu.** Daftar menampilkan sepuluh event terbaru. Saat peninjauan, sistem mengunci event dan tujuan yang memenuhi syarat. Konfirmasi memeriksa keduanya lagi. Satu langkah tambahan ini melindungi pekerjaan operator saat banyak event masuk.
- **Bukti pengiriman.** ACK transfer menunjukkan data sampai ke Receiver. Pengiriman ke grup membutuhkan bukti tersendiri untuk setiap tujuan. Jika bukti hilang, sistem menahan kirim ulang otomatis. Proses bisa lebih lama, tetapi risiko duplikasi berkurang.
- **Pembagian giliran dan pemulihan.** Satu dari empat slot disediakan untuk tugas siap yang paling lama menunggu. Kapasitas untuk event baru berkurang satu slot. Jeda percobaan ulang memberi waktu bagi tugas lain. Antrean kosong hanya salah satu syarat rollback.

## Pengujian dan batasan

Jalankan `node --test test.js` dengan Node.js 22 atau lebih baru untuk menguji model tanpa paket tambahan. [model.js](model.js) mengatur perubahan status, [app.js](app.js) mengatur antarmuka dua bahasa dan [terrain.js](terrain.js) menggambar relief sintetis.

Dalam simulasi offline terdahulu yang terpisah, 608 event sintetis mendapat giliran dalam 152 kelompok. Pemeriksaan kedua mendeteksi pekerjaan baru saat persiapan rollback. Uji pemulihan mempertahankan 20 revisi dari 10 event. Demo delapan tugas memperagakan kebijakan tersebut. Pengujian di repo ini tidak mengulang simulasi besar maupun mengukur kinerja produksi.

Lokasi, grup, waktu dan isi buletin seluruhnya rekaan. Alarm hanya visual. Status tersimpan di memori selama sesi halaman. Demo tidak menerima data langsung, mengirim pesan, memposting ke website atau menyimpan data permanen. Kode operasional, peta resmi, kredensial, identitas internal, log dan basis data dikecualikan. Proyek edukasi ini tidak dapat menerbitkan peringatan gempa.
