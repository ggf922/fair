# GitHub 업로드용 구조 안내

이 프로젝트는 GitHub 저장소에 바로 업로드할 수 있도록 정리되어 있습니다.

## 권장 저장소 이름
- `hamkke-site`
- `fairsupport-site`
- `hamkkegoing-unity-site`

## 업로드 대상 구조
```text
hamkke-site/
├─ public/
├─ data/
├─ package.json
├─ package-lock.json
├─ server.js
├─ README.md
├─ .gitignore
├─ .env.example
├─ .env.production.example
├─ Dockerfile
├─ docker-compose.yml
├─ ecosystem.config.cjs
├─ nginx.example.conf
└─ deploy.sh
```

## GitHub 업로드 시 포함하지 않는 항목
- `.env`
- `node_modules/`
- `server.log`
- 배포 ZIP 파일

위 항목은 `.gitignore` 로 제외되도록 구성되어 있습니다.

## 업로드 순서 예시
```bash
git init
git add .
git commit -m "Initial deploy package for hamkke-site"
git branch -M main
git remote add origin <YOUR_GITHUB_REPOSITORY_URL>
git push -u origin main
```

## 운영 전 권장 사항
- GitHub에는 `.env` 를 올리지 말 것
- 관리자 비밀번호는 운영 서버에서 변경할 것
- SMTP 실계정은 서버 환경변수 또는 `.env` 로만 관리할 것
