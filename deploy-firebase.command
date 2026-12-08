#!/bin/bash
# ينشر التطبيق وقواعد Firestore على مشروع Firebase.
# يحتاج تسجيل دخول Google لصاحب المشروع (يفتح المتصفح مرة واحدة).
cd "$(dirname "$0")" || exit 1

PROJECT="shiftsapp-7c881"
NODE_VERSION="v20.19.0"
TOOLS_DIR="$PWD/.tools"
NODE_DIR="$TOOLS_DIR/node"
FB_DIR="$TOOLS_DIR/firebase"

pause() { read -r -n 1 -p "اضغط أي مفتاح للإغلاق…"; echo; }

echo "═══════════════════════════════════════════"
echo "  نشر منسّق الورديات على Firebase"
echo "  المشروع: $PROJECT"
echo "═══════════════════════════════════════════"
echo

if [ ! -f "index.html" ]; then
  echo "خطأ: شغّل هذا الملف من داخل مجلد التطبيق (بجانب index.html)."
  pause; exit 1
fi

# 1) Node محمول محليًا إن لم يكن مثبتًا على الجهاز.
if ! command -v node >/dev/null 2>&1; then
  if [ ! -x "$NODE_DIR/bin/node" ]; then
    case "$(uname -m)" in
      arm64) NODE_ARCH="darwin-arm64" ;;
      *)     NODE_ARCH="darwin-x64" ;;
    esac
    echo "⏳ تنزيل Node المحمول (مرة واحدة فقط)…"
    mkdir -p "$TOOLS_DIR"
    if ! curl -fL --progress-bar "https://nodejs.org/dist/$NODE_VERSION/node-$NODE_VERSION-$NODE_ARCH.tar.gz" -o "$TOOLS_DIR/node.tar.gz"; then
      echo "تعذّر تنزيل Node. تحقق من اتصال الإنترنت."
      pause; exit 1
    fi
    tar -xzf "$TOOLS_DIR/node.tar.gz" -C "$TOOLS_DIR" || { echo "تعذّر فك الضغط."; pause; exit 1; }
    rm -rf "$NODE_DIR"
    mv "$TOOLS_DIR/node-$NODE_VERSION-$NODE_ARCH" "$NODE_DIR"
    rm -f "$TOOLS_DIR/node.tar.gz"
  fi
  export PATH="$NODE_DIR/bin:$PATH"
fi

echo "✓ Node: $("$NODE_DIR/bin/node" -v 2>/dev/null || node -v)"

# 2) Firebase CLI محليًا.
FIREBASE="$FB_DIR/node_modules/.bin/firebase"
if [ ! -x "$FIREBASE" ]; then
  echo "⏳ تثبيت Firebase CLI محليًا (مرة واحدة فقط)…"
  mkdir -p "$FB_DIR"
  ( cd "$FB_DIR" \
    && npm init -y >/dev/null 2>&1 \
    && npm install --no-audit --no-fund --loglevel=error firebase-tools@13 ) \
    || { echo "تعذّر تثبيت Firebase CLI."; pause; exit 1; }
fi

# 3) تسجيل الدخول.
echo
echo "🔐 سيفتح المتصفح لتسجيل الدخول بحساب Google المالك للمشروع."
if ! "$FIREBASE" login --reauth; then
  echo "تعذّر تسجيل الدخول."
  pause; exit 1
fi

# 4) نشر قواعد Firestore.
echo
echo "⏳ نشر قواعد Firestore الآمنة…"
if ! "$FIREBASE" deploy --only firestore:rules --project "$PROJECT" --non-interactive; then
  echo "⚠️ تعذّر نشر القواعد. تأكد أن Firestore مُنشأ في المشروع."
fi

# 5) نشر التطبيق على Hosting.
echo
echo "⏳ نشر التطبيق على Firebase Hosting…"
if ! "$FIREBASE" deploy --only hosting --project "$PROJECT" --non-interactive; then
  echo "تعذّر النشر على Hosting."
  pause; exit 1
fi

echo
echo "═══════════════════════════════════════════"
echo "✅ تم النشر بنجاح"
echo "   الرابط: https://$PROJECT.web.app"
echo
echo "الخطوة الأخيرة (إن أردت المزامنة بين الأجهزة):"
echo "فعّل Google من: https://console.firebase.google.com/project/$PROJECT/authentication/providers"
echo "═══════════════════════════════════════════"
open "https://$PROJECT.web.app"
pause
