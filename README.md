# 함께가는연대 배포용 패키지

이 패키지는 **함께가는연대 운영형 사이트**를 실제 서버에 바로 올릴 수 있도록 정리한 배포용 프로젝트입니다.

- 프론트엔드: 메인 사이트, 광고 배너, 공지사항, 게시판, 상담접수 화면
- 백엔드: Express 서버, 상담 접수 API, 관리자 로그인 API, 광고/공지/게시판/사이트정보 수정 API
- 관리자 계정 기본값: `admin` / `admin123`
- 데이터 저장: `data/*.json`
- 메일 전송: SMTP 정보 입력 시 상담 접수 메일 발송 가능

---

## 1) 폴더 구조

```text
hamkke-site/
├─ public/
│  ├─ assets/
│  │  └─ logo.png
│  ├─ index.html
│  ├─ admin.html
│  ├─ styles.css
│  ├─ app.js
│  └─ admin.js
├─ data/
│  ├─ content.json
│  ├─ notices.json
│  ├─ posts.json
│  ├─ ads.json
│  └─ submissions.json
├─ package.json
├─ package-lock.json
├─ server.js
├─ .env.example
├─ .env.production.example
├─ Dockerfile
├─ docker-compose.yml
├─ ecosystem.config.cjs
├─ nginx.example.conf
├─ deploy.sh
└─ README.md
```

---

## 2) 서버 요구사항

### 일반 Node 서버 배포
- Ubuntu 22.04 이상 또는 비슷한 Linux 서버
- Node.js 20 이상
- npm 10 이상
- Nginx (권장)
- 도메인 연결 시 SSL 인증서 (Let's Encrypt 권장)

### Docker 배포
- Docker
- Docker Compose

---

## 3) 빠른 실행 방법

### 방법 A. VPS / 리눅스 서버에 직접 실행

```bash
unzip 함께가는연대_배포용패키지.zip
cd hamkke-site
cp .env.production.example .env
npm install
npm start
```

기본 실행 주소:
- `http://서버IP:3000`

헬스체크:
- `http://서버IP:3000/health`

---

## 4) 백그라운드 실행 방법

### 방법 A. PM2 사용

```bash
npm install -g pm2
cd hamkke-site
cp .env.production.example .env
npm install
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

### 방법 B. deploy.sh 사용

```bash
cd hamkke-site
cp .env.production.example .env
chmod +x deploy.sh
./deploy.sh
```

로그 보기:

```bash
tail -f server.log
```

---

## 5) Docker 배포 방법

### 1단계. 환경파일 준비

```bash
cd hamkke-site
cp .env.production.example .env
```

### 2단계. 컨테이너 실행

```bash
docker compose up -d --build
```

### 3단계. 확인

```bash
curl http://127.0.0.1:3000/health
```

중지:

```bash
docker compose down
```

---

## 6) 서버 업로드 방법

### 방법 A. FTP/SFTP 업로드
1. 서버에 `hamkke-site` 폴더 전체 업로드
2. 서버 터미널 접속
3. 아래 명령 실행

```bash
cd /업로드경로/hamkke-site
cp .env.production.example .env
npm install
npm start
```

### 방법 B. SCP 업로드

로컬 PC에서:

```bash
scp -r hamkke-site user@your-server:/home/user/
```

서버 접속 후:

```bash
ssh user@your-server
cd /home/user/hamkke-site
cp .env.production.example .env
npm install
pm2 start ecosystem.config.cjs
```

### 방법 C. Git 배포

```bash
git clone <저장소주소>
cd hamkke-site
cp .env.production.example .env
npm install
pm2 start ecosystem.config.cjs
```

---

## 7) Nginx 연결 방법

`nginx.example.conf` 파일 내용을 참고해서 서버 설정에 넣습니다.

예시 흐름:

```bash
sudo cp nginx.example.conf /etc/nginx/sites-available/hamkke-site
sudo ln -s /etc/nginx/sites-available/hamkke-site /etc/nginx/sites-enabled/hamkke-site
sudo nginx -t
sudo systemctl reload nginx
```

SSL 적용 예시:

```bash
sudo apt-get update
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d fairsupport.kr -d www.fairsupport.kr
```

---

## 8) 환경변수 설정

`.env` 파일 예시:

```env
PORT=3000
NODE_ENV=production
ADMIN_ID=admin
ADMIN_PASSWORD=admin123
CONTACT_TO=withunity@naver.com
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password
SMTP_FROM="함께가는연대 <no-reply@fairsupport.kr>"
```

### 중요 항목
- `ADMIN_ID`: 관리자 로그인 아이디
- `ADMIN_PASSWORD`: 관리자 로그인 비밀번호
- `CONTACT_TO`: 상담 접수 수신 이메일
- `SMTP_*`: 메일 발송 설정

---

## 9) 관리자 접속 방법

관리자 페이지:
- `/admin.html`

기본 계정:
- 아이디: `admin`
- 비밀번호: `admin123`

관리자에서 수정 가능한 항목:
- 사이트명
- 슬로건
- 메인 제목/소개문구
- 단체소개 문구
- 주요활동 문구
- 대응절차 문구
- 연락처 / 이메일 / 후원계좌
- 도메인 정보
- 광고 배너 추가 / 수정 / 삭제
- 공지사항
- 게시판
- 상담 접수 목록 확인

---

## 10) 데이터 저장 위치

사이트 내용은 아래 JSON 파일에 저장됩니다.

- `data/content.json`: 사이트 기본 정보
- `data/notices.json`: 공지사항
- `data/posts.json`: 게시판
- `data/submissions.json`: 상담 접수 데이터

운영 서버에서는 **반드시 `data/` 폴더를 백업**하세요.

백업 예시:

```bash
cp -r data data_backup_$(date +%F)
```

---

## 11) 포트 및 방화벽

서버에서 3000 포트를 직접 열거나, 보통은 Nginx가 80/443으로 받고 Node는 3000 내부포트로만 사용합니다.

UFW 예시:

```bash
sudo ufw allow 80
sudo ufw allow 443
sudo ufw allow 22
```

---

## 12) 배포 후 점검 체크리스트

- [ ] `.env` 파일 생성 완료
- [ ] `ADMIN_ID`, `ADMIN_PASSWORD` 확인 완료
- [ ] `npm install` 완료
- [ ] `npm start` 또는 `pm2 start ecosystem.config.cjs` 실행 완료
- [ ] `/health` 정상 응답 확인
- [ ] `/admin.html` 로그인 확인
- [ ] 상담접수 폼 저장 확인
- [ ] SMTP 설정 후 메일 발송 확인
- [ ] Nginx 및 SSL 적용 확인

---

## 13) 추천 운영 방식

실제 운영은 아래 조합을 권장합니다.

- Node.js + PM2
- Nginx Reverse Proxy
- Let's Encrypt SSL
- `data/` 폴더 주기 백업

---

## 14) 참고

배포 직후 가장 먼저 바꾸는 것을 권장하는 항목:

1. 관리자 비밀번호 변경
2. SMTP 실계정 입력
3. CONTACT_TO 실제 수신 메일로 변경
4. 도메인 DNS 연결
5. SSL 인증서 적용

