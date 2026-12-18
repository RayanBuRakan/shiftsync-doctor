# shiftsync-push — خادم إشعارات Web Push

Cloudflare Worker يستقبل اشتراك Push من التطبيق ويحفظ خطة الورديات القادمة في KV، ثم يرسل التذكيرات عبر Cron كل دقيقة حتى لو كان التطبيق مغلقاً.

## المسارات

| المسار | الطريقة | الوصف |
| --- | --- | --- |
| `/health` | GET | فحص الحالة |
| `/api/subscribe` | POST | حفظ/تحديث الاشتراك وخطة الورديات (مفتاح الجهاز + PushSubscription + schedule) |
| `/api/unsubscribe` | POST | حذف الاشتراك |
| `/api/test` | POST | إرسال إشعار تجريبي فوري |
| `/api/status?key=...` | GET | حالة الاشتراك المحفوظ |

## الإعداد

- `VAPID_PUBLIC_KEY` و`VAPID_SUBJECT` و`APP_URL`: متغيرات في `wrangler.toml`.
- `VAPID_PRIVATE_KEY`: سر Worker يُرفع بـ `npx wrangler secret put VAPID_PRIVATE_KEY` (لا يُحفظ في المستودع).
- `PUSH_KV`: namespace في Cloudflare KV.
- Cron: `* * * * *`.

## النشر

```bash
npm install -g wrangler   # أو استخدم npx wrangler
wrangler deploy
```

## الاختبار محلياً

الواجهة البرمجية تعمل على Web Crypto فقط. يمكن اختبار التشفير والتوقيع والجدولة في Node 24 عبر استيراد `src/index.js` مباشرة (بدون شبكة).
