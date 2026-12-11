#!/usr/bin/env bash
# 출시 서명 키(업로드 키)를 내 PC에서 한 번 만든다. 원스토어·구글플레이에 같은 키를 쓴다.
# 필요: JDK의 keytool(안드로이드 스튜디오 jbr/bin 안에도 있음).
# 비밀번호는 keytool 이 직접 묻는다. 이 스크립트는 비밀번호를 저장하지 않는다.
# 사용: bash tools/make-upload-key.sh [저장 폴더, 기본 ~/hapil-release-keys]
set -euo pipefail
dir="${1:-$HOME/hapil-release-keys}"
alias_name="hapil-upload"
mkdir -p "$dir"
ks="$dir/hapil-upload.jks"
if [ -e "$ks" ]; then echo "이미 있습니다: $ks (덮어쓰지 않습니다)"; exit 1; fi
keytool -genkeypair -v -keystore "$ks" -alias "$alias_name" -keyalg RSA -keysize 4096 -validity 10000 \
  -dname "CN=Mongse Archive, O=Mongse Archive, C=KR"
base64 < "$ks" | tr -d '\n' > "$dir/hapil-upload.jks.b64"
echo
echo "만든 키: $ks"
echo "Secrets 용 base64: $dir/hapil-upload.jks.b64"
echo "1) 두 파일과 비밀번호를 클라우드(Google Drive 비공개 폴더 등)와 USB에 따로 백업하세요. 잃으면 같은 앱으로 업데이트를 못 올립니다."
echo "2) GitHub 저장소 Settings → Secrets and variables → Actions 에 넣기:"
echo "   HAPIL_UPLOAD_KEYSTORE_B64 = $dir/hapil-upload.jks.b64 내용"
echo "   HAPIL_KEYSTORE_PASSWORD   = 키스토어 비밀번호"
echo "   HAPIL_KEY_ALIAS           = $alias_name"
echo "   HAPIL_KEY_PASSWORD        = 키 비밀번호(위와 같게 했으면 같은 값)"
echo "   (gh CLI: gh secret set HAPIL_UPLOAD_KEYSTORE_B64 < \"$dir/hapil-upload.jks.b64\")"
