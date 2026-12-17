# Shopee Affiliate Image Extractor

Browser extension untuk mengekstrak data produk beserta gambar dari **Shopee Affiliate Dashboard** secara otomatis, lengkap dengan link komisi affiliate.

Mendukung:
- Indonesia: `https://affiliate.shopee.co.id/*` (termasuk `/offer/product_offer`)
- Singapore: `https://affiliate.shopee.sg/*` (termasuk `/offer/product_offer`)

---

## Fitur

- Auto-centang checkbox semua produk di setiap halaman
- Ekstrak gambar langsung dari DOM halaman
- Konversi format gambar (WebP -> JPG/PNG) via CDN Shopee
- Navigasi otomatis ke halaman berikutnya
- Generate affiliate link massal (support label ID/EN: "Buat Link Massal" / "Get Batch Link")
- Export data ke JSON berisi gambar, nama, harga, penjualan, komisi, dan link affiliate
- Progress real-time dengan status dan progress bar
- Draggable panel yang bisa dipindahkan di layar
- Stop kapan saja jika proses terlalu lama

---

## Cara Pakai

1. Install extension ini ke browser (Chrome/Edge) via `manifest.json` (Load unpacked).
2. Buka halaman Shopee Affiliate Product Offer:
   - ID: [affiliate.shopee.co.id/offer/product_offer](https://affiliate.shopee.co.id/offer/product_offer)
   - SG: [affiliate.shopee.sg/offer/product_offer](https://affiliate.shopee.sg/offer/product_offer)
3. Panel floating muncul di kanan atas layar.
4. Atur **target jumlah produk** (default 40, max 100) dan **format gambar** (JPG/PNG/WebP, default JPG).
5. Klik tombol **Start**. Extension akan:
   - Centang semua checkbox
   - Ekstrak gambar & data tiap halaman
   - Pindah ke halaman berikutnya otomatis
   - Di halaman terakhir, klik tombol mass link ("Buat Link Massal" / "Get Batch Link") untuk dapatkan link komisi
   - Download file `shopee_products.json` secara otomatis

---

## Output JSON

```json
{
  "extracted_at": "2026-10-08T09:55:48Z",
  "total_products": 40,
  "with_affiliate_link": 40,
  "csv_rows": 40,
  "missing_links": [],
  "image_format": "jpg",
  "pages_scraped": 2,
  "products": [
    {
      "product_id": "123456789",
      "nama_produk": "Contoh Product",
      "harga": "Rp 99.000 / $9.90",
      "penjualan": "1rb+",
      "komisi": "10% (Rp 9.900)",
      "images": ["https://...image1.jpg"],
      "link_produk": "https://shopee...",
      "link_komisi": "https://s.shopee..."
    }
  ]
}
```

---

## Konfigurasi

| Opsi | Deskripsi |
|------|-----------|
| `manifest_version` | Manifest V3 (Chrome/Edge) |
| `matches` | `https://affiliate.shopee.co.id/*` dan `https://affiliate.shopee.sg/*` |
| `run_at` | `document_start` (inject.js) / `document_idle` (content.js) |

---

## Catatan

- Pastikan sudah login ke akun Shopee Affiliate sebelum running.
- Jangan terlalu memaksa kecepatan, biarkan halaman selesai load.
- Jika tombol mass link tidak muncul, cek ulang struktur/label tombol di halaman (ID/SG bisa berbeda).
- Untuk region Shopee lain, perlu tambah domain di `manifest.json` dan sesuaikan label/header CSV bila berbeda.

---

## Teknologi

- Vanilla JavaScript (tanpa dependency)
- Manifest V3 (Chrome Web Extension)
- HTML/CSS untuk floating panel

---

## License

Dibuat untuk kebutuhan personal automation. Gunakan dengan tanggung jawab.
