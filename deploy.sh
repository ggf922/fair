#!/bin/sh
set -e

echo "[1/5] 환경 확인"
node -v
npm -v

echo "[2/5] 의존성 설치"
npm install --no-fund --no-audit

echo "[3/5] 환경파일 확인"
if [ ! -f .env ]; then
  echo ".env 파일이 없습니다. .env.example 또는 .env.production.example 파일을 복사해 설정하세요."
  exit 1
fi

echo "[4/5] 서버 실행"
nohup npm start > server.log 2>&1 &

echo "[5/5] 완료"
echo "서버가 백그라운드에서 실행되었습니다."
echo "로그 확인: tail -f server.log"
