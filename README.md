# 보석상 길드 — 설치·배포 안내

이메일로 로그인해서 친구와 방 코드로 대전하고, 빈자리는 AI가 채우는 보석 보드게임이에요.
빌드 과정이 없어서 이 폴더를 그대로 Vercel에 올리면 끝나요.

## 폴더 구성

| 파일 | 하는 일 |
|---|---|
| `index.html` | 화면 전체(디자인 포함) |
| `js/engine.js` | 게임 규칙과 AI |
| `js/app.js` | 로그인, 방 만들기·참가, 실시간 동기화, 전적 |
| `js/firebase-config.js` | **내 Firebase 프로젝트 값을 붙여 넣는 곳** (3단계) |
| `firestore.rules` | Firestore 보안 규칙 (2단계에서 콘솔에 붙여 넣음) |
| `cards/`, `nobles/`, `tokens/` | 카드 90장, 귀족 10장, 토큰 6종 이미지 |

---

## 1단계. Firebase 프로젝트 새로 만들기

1. 브라우저에서 https://console.firebase.google.com 에 들어가요 (스터디 인증 앱 때 쓴 Google 계정 그대로).
2. **프로젝트 추가**(또는 "프로젝트 만들기")를 눌러요.
3. 프로젝트 이름에 `gem-guild`를 입력하고 **계속**을 눌러요.
4. "이 프로젝트에서 Google 애널리틱스 사용 설정" 스위치를 **끄고**, **프로젝트 만들기**를 눌러요.
5. "새 프로젝트가 준비되었습니다"가 나오면 **계속**을 눌러요.

## 2단계. 로그인 기능과 데이터베이스 켜기

### 2-1. 이메일 로그인 켜기
1. 왼쪽 메뉴에서 **빌드 → Authentication**을 눌러요.
2. **시작하기**를 눌러요.
3. **로그인 방법** 탭에서 **이메일/비밀번호**를 눌러요.
4. 맨 위 **사용 설정** 스위치만 켜요 (아래 "이메일 링크"는 끈 채로).
5. **저장**을 눌러요.

### 2-2. Firestore 데이터베이스 만들기
1. 왼쪽 메뉴에서 **빌드 → Firestore Database**를 눌러요.
2. **데이터베이스 만들기**를 눌러요.
3. 위치는 **asia-northeast3 (Seoul)** 을 고르고 **다음**을 눌러요. (위치는 나중에 못 바꿔요.)
4. **프로덕션 모드에서 시작**을 고르고 **만들기**를 눌러요.

### 2-3. 보안 규칙 붙여 넣기
1. Firestore Database 화면 위쪽의 **규칙** 탭을 눌러요.
2. 편집기 안의 내용을 **전부 지워요** (Mac: `Cmd + A` 누른 뒤 `Delete`).
3. 이 폴더의 `firestore.rules` 파일을 텍스트 편집기(또는 VS Code)로 열어서 **전체를 복사**해 편집기에 붙여 넣어요.
4. **게시**를 눌러요.

## 3단계. 웹 앱 등록하고 설정값 붙여 넣기

1. 왼쪽 위 **프로젝트 개요** 옆의 **톱니바퀴 → 프로젝트 설정**을 눌러요.
2. **일반** 탭 맨 아래 "내 앱"에서 **`</>`** (웹) 아이콘을 눌러요.
3. 앱 닉네임에 `gem-guild-web`을 입력해요. **"Firebase 호스팅도 설정합니다"는 체크하지 마세요.** **앱 등록**을 눌러요.
4. 화면에 이런 코드가 나와요:
   ```js
   const firebaseConfig = {
     apiKey: "AIza...",
     authDomain: "gem-guild-xxxx.firebaseapp.com",
     projectId: "gem-guild-xxxx",
     storageBucket: "gem-guild-xxxx.appspot.com",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abcd..."
   };
   ```
5. 이 폴더의 `js/firebase-config.js`를 열어서 `"여기에_apiKey"` 같은 자리 6개를 위의 값으로 **하나씩 바꿔요**. 따옴표는 그대로 두고 안의 글자만 바꿔요. 다 바꾼 파일은 이런 모양이에요:
   ```js
   export const firebaseConfig = {
     apiKey: "AIza...",
     authDomain: "gem-guild-xxxx.firebaseapp.com",
     projectId: "gem-guild-xxxx",
     storageBucket: "gem-guild-xxxx.appspot.com",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abcd..."
   };
   ```
6. 저장해요. Firebase 화면에서는 **콘솔로 이동**을 눌러 닫으면 돼요.

> 이 값들은 웹에 공개돼도 괜찮은 값이에요. 실제 보호는 2-3단계의 보안 규칙이 해요.

## 4단계. 내 컴퓨터에서 먼저 확인하기

이 게임은 파일을 더블클릭해서 열면 동작하지 않아요(브라우저 보안 때문). 간단한 서버로 열어야 해요.

1. **터미널**을 열어요 (Spotlight에서 `터미널` 검색).
2. 아래 명령을 입력해요. 폴더 위치가 다르면 경로만 바꿔요.
   ```bash
   cd ~/Downloads/gem-guild
   python3 -m http.server 8000
   ```
3. 브라우저 주소창에 `http://localhost:8000` 을 입력해요.
4. **회원가입** 탭에서 이메일·비밀번호(6자 이상)·닉네임을 넣고 가입해 봐요.
5. 시크릿 창을 하나 더 열어 다른 이메일로 가입한 뒤, 첫 창에서 **방 만들기** → 둘째 창에서 코드 입력 → **참가**로 둘이 되는지 확인해요.
6. 확인이 끝나면 터미널에서 `Ctrl + C`를 눌러 서버를 꺼요.

## 5단계. GitHub에 올리기

1. https://github.com/new 에서 Repository name에 `gem-guild`를 넣고 **Public**을 고른 뒤 **Create repository**를 눌러요. (README 추가 같은 체크박스는 전부 끈 채로)
2. 터미널에서 아래를 **한 줄씩** 입력해요. 마지막 줄의 `CaptainKyung`은 내 GitHub 아이디예요.
   ```bash
   cd ~/Downloads/gem-guild
   git init
   git add .
   git commit -m "보석상 길드 첫 버전"
   git branch -M main
   git remote add origin https://github.com/CaptainKyung/gem-guild.git
   git push -u origin main
   ```
3. GitHub 페이지를 새로고침해서 파일들이 올라갔는지 확인해요.

## 6단계. Vercel에 배포하기

1. https://vercel.com 에 들어가서 (스터디 인증 앱 때 쓴 계정으로) 로그인해요.
2. **Add New… → Project**를 눌러요.
3. 목록에서 `gem-guild` 옆의 **Import**를 눌러요.
4. **Framework Preset**은 **Other**로 두고, Build Command·Output Directory는 **비워 둬요**.
5. **Deploy**를 눌러요. 1분쯤 뒤 `https://gem-guild-xxxx.vercel.app` 같은 주소가 생겨요.

## 7단계. Firebase에 내 사이트 주소 등록하기

1. Firebase 콘솔 → **Authentication → 설정** 탭 → **승인된 도메인**을 눌러요.
2. **도메인 추가**를 누르고 6단계에서 받은 주소를 `https://` 없이 넣어요 (예: `gem-guild-xxxx.vercel.app`).
3. **추가**를 눌러요.

이제 그 주소를 친구에게 보내면 돼요. 친구는 가입하고, 방 코드를 입력하면 같은 테이블에 앉아요.

---

## 고칠 때

파일을 고친 뒤 터미널에서 아래 세 줄을 입력하면 Vercel이 자동으로 다시 배포해요.
```bash
git add .
git commit -m "수정 내용"
git push
```

## 동작 방식 한눈에

- **방**: Firestore의 `rooms/{방코드}` 문서 하나에 게임 전체 상태가 들어 있고, 모두가 이 문서를 실시간으로 구독해요. 수를 둘 때는 트랜잭션으로 "읽고 → 규칙 확인 → 쓰기"를 한 번에 해서 두 사람이 동시에 눌러도 꼬이지 않아요.
- **방장이 나가도 계속**: 게임 상태가 서버에 있어서 누가 새로고침해도 이어져요. AI 차례는 지금 접속해 있는 사람 중 자리 번호가 가장 앞선 사람의 브라우저가 대신 진행해요.
- **연결 끊김**: 각자 15초마다 접속 신호를 보내요. 45초 넘게 신호가 없으면 그 자리를 AI(보통)가 이어받고, 같은 계정으로 다시 들어오면 자동으로 자리를 되찾아요.
- **관전**: 이미 시작된 방의 코드를 입력하면 관전으로 들어가요.
- **전적**: 판이 끝나면 각자의 승·판 수가 한 번씩 기록돼요.

## 알아 둘 점

- **비용**: Firebase 무료 요금제(Spark)로 충분해요. 한 판에 문서 쓰기가 수백 번 정도라 하루 무료 한도(쓰기 2만 회)에 한참 못 미쳐요.
- **공정성**: 규칙 검사를 각자의 브라우저에서 해요. 개발자 도구를 쓸 줄 아는 사람은 덱 순서를 보거나 상태를 조작할 수 있어요. 친구끼리 하기엔 문제없지만, 모르는 사람과 순위를 겨루는 용도라면 나중에 서버 검증(Cloud Functions)이 필요해요.
- **공개 범위**: Vercel 주소를 아는 사람은 누구나 가입할 수 있어요. 카드 디자인 배치가 원작 보드게임과 비슷하니, 친구끼리 쓰는 걸 권해요.
