#!/bin/bash
# تشغيل منسّق الورديات الذكي محليًا وفتحه في المتصفح.
cd "$(dirname "$0")" || exit 1

PORT=4173

# إذا كان الخادم يعمل بالفعل، افتح التطبيق مباشرة.
if curl -s -o /dev/null --max-time 1 "http://localhost:$PORT/"; then
  open "http://localhost:$PORT/"
  echo "التطبيق يعمل بالفعل: http://localhost:$PORT/"
  exit 0
fi

# ابحث عن منفذ حر.
while lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; do
  PORT=$((PORT + 1))
done

URL="http://localhost:$PORT/"

if [ ! -f "index.html" ]; then
  echo "لم يتم العثور على index.html. تأكد أن هذا الملف بجانب index.html."
  read -r -n 1 -p "اضغط أي مفتاح للإغلاق…"
  exit 1
fi

echo "جارٍ تشغيل منسّق الورديات الذكي…"
echo "الرابط: $URL"
echo "أغلق هذه النافذة لإيقاف التطبيق."
echo

# افتح المتصفح بعد لحظة من تشغيل الخادم.
( sleep 1.2; open "$URL" ) &

if command -v ruby >/dev/null 2>&1; then
  exec ruby -run -e httpd . -p "$PORT"
elif command -v python3 >/dev/null 2>&1; then
  exec python3 -m http.server "$PORT"
else
  echo "يتطلب التشغيل وجود Ruby أو Python 3 على الجهاز."
  read -r -n 1 -p "اضغط أي مفتاح للإغلاق…"
fi
