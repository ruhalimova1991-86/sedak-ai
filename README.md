# Sedak AI — Starter v0.1.0

Sedak AI loyihasining birinchi ishlaydigan web-chat poydevori.

## Talablar
- Node.js 22 yoki undan yangi LTS versiyasi
- npm

## O‘rnatish (Windows Git Bash)
```bash
npm install
cp .env.example .env
```

`.env` faylida AI provayderingiz bergan kalitni va model nomini kiriting:
```env
PORT=3001
AI_BASE_URL=https://api.openai.com/v1
AI_API_KEY=your_secret_key
AI_MODEL=your_model_name
```

Kalitni hech qachon `src/` ichiga yozmang va GitHub'ga yubormang.

## Ishga tushirish
```bash
npm run dev
```
- Web: http://localhost:5173
- API health: http://localhost:3001/api/health

## Hozirgi imkoniyatlar
- React asosidagi chat interfeysi
- Yangi suhbatni boshlash
- Xabar yuborish va javobni ko‘rsatish
- Server tomonida AI API chaqiruvi
- API kalitini frontenddan yashirish
- Minimal health endpoint

## Keyingi bosqichlar
1. AI provider adapterlari va model router
2. PostgreSQL foydalanuvchi/chat tarixi
3. Login va xavfsizlik
4. Fayl va rasm tahlili
5. Web qidiruv va vositalar
6. Ovozli rejim va agentlar
7. O‘z modelimizni moslashtirish

Bu starter ChatGPT'ning barcha imkoniyatlariga hozirning o‘zida ega emas. U kengaytirish uchun xavfsizroq poydevor beradi.
