#!/usr/bin/env bash
# Assemble from committed files in an isolated directory. No signing secrets,
# store upload, database migration, push or release action is performed.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
: "${STAGING_SUPABASE_URL:?Set STAGING_SUPABASE_URL for the sandbox project}"
: "${STAGING_SUPABASE_PUBLISHABLE_KEY:?Set the staging publishable key}"
: "${ANDROID_HOME:?Set ANDROID_HOME to your installed Android SDK}"
java -version
test -d node_modules || { echo "Run pnpm install --frozen-lockfile first"; exit 1; }
root="$PWD"
build="$(mktemp -d "$root/dist-qa-android.XXXXXX")"
git archive HEAD | tar -xf - -C "$build"
ln -s "$root/node_modules" "$build/node_modules"
cd "$build"
export CI=1 EXPO_NO_TELEMETRY=1 EXPO_NO_DOTENV=1 EXPO_PUBLIC_ANALYTICS_ENABLED=false
export EXPO_PUBLIC_SUPABASE_URL="$STAGING_SUPABASE_URL"
export EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$STAGING_SUPABASE_PUBLISHABLE_KEY"
node - <<'JS'
const fs=require('node:fs');
const config=require('./app.json');
config.expo.android.package='com.dong.mobile.qa';
config.expo.name='دنگودونگ آزمایشی';
fs.writeFileSync('app.json',JSON.stringify(config,null,2));
JS
node node_modules/expo/bin/cli prebuild --no-install --platform android
cd android
grep -q 'signingConfig signingConfigs.debug' app/build.gradle
./gradlew --no-daemon :app:assembleRelease
printf 'Internal QA only, Expo debug signing key, bundled JS\n%s\n' "$PWD/app/build/outputs/apk/release/app-release.apk"
