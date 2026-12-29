# 캐릭터 톡

내가 만든 캐릭터와 메신저처럼 대화하는 **한 파일짜리 웹앱**이에요. 캐릭터·이름·비밀번호·API 키가 전부 비어 있어서, 받은 사람이 직접 채워서 써요.

## 들어 있는 것

| 파일 | 역할 |
| --- | --- |
| `index.html` | 앱 본체예요. 이 파일 하나만 있어도 돼요. |
| `sw.js` | 푸시 알림과 오프라인 실행을 맡아요. 푸시를 쓸 때만 같이 올려요. |
| `maker.html` | (선택) 대화 로그를 넣으면 캐릭터 설정과 말투 예시로 정리해 주는 페이지예요. `index.html` 과 같은 곳에 올리면 결과를 앱에 바로 넣을 수 있어요. |
| `character-talk.zip` | 위 세 파일을 한 번에 받는 묶음이에요. |
| `firebase/` | (선택) 기기 간 동기화, 앱이 꺼져 있어도 먼저 오는 톡, 푸시 알림에 쓰는 서버 코드예요. **각자 자기 Firebase 프로젝트**에 올려요. |

## 쓰는 방법

1. `index.html` 을 내려받아 내 GitHub 저장소에 올리고 Pages를 켜요.
2. 열린 주소를 폰 홈 화면에 추가해요.
3. 설정에서 내 API 키(Claude 또는 Gemini)와 캐릭터를 넣어요.

대화, 설정, API 키는 주소가 아니라 **각자 기기의 브라우저 안**에 저장돼요.

홈 화면 아이콘을 내 사진으로 바꾸려면 **설정 → 폰 → 앱 아이콘 사진**에서 고르고 저장한 다음에 홈 화면에 추가해요. 아이폰은 Safari에서 먼저 해야 하고, 이미 추가해 둔 아이콘은 바뀌지 않아요.

## Claude 대신 Gemini로 쓰기

설정 → 연결 → **AI**에서 `Gemini (Google)`을 고르면 Gemini가 답해요.

- 키는 [Google AI Studio](https://aistudio.google.com/apikey)에서 만들어요. Claude 키와 Gemini 키, 고른 모델은 따로 기억해 두니까 언제든 바꿔 가며 쓸 수 있어요.
- 모델은 Hydrogen(기본) / Neon / Carbon 중에 골라요. Hydrogen은 무료 등급 키로도 쓸 수 있고, Neon과 Carbon은 결제를 연결한 키가 필요해요. 목록에 없는 모델은 **직접 입력**으로 이름을 넣어요.
- 무료 등급 키로 나눈 대화는 Google이 서비스 개선에 쓸 수 있어요. 결제를 연결한 키는 그렇지 않아요.
- 키를 넣은 뒤 **연결 테스트**를 먼저 눌러 보세요. 대화는 Google 서버에 저장하지 않도록 요청해요(`store: false`).
- `maker.html`(로그로 캐릭터 만들기)은 Claude 키로만 돌아가요.
- 서버 코드를 올려 "앱이 꺼져 있어도 먼저 톡 보내기"를 쓰는 중이라면, Gemini로 바꾼 뒤 서버 코드를 한 번 다시 올려야 해요.

## 카톡 테마 불러오기

아이폰용 카톡 테마 파일(`.ktheme`)을 그대로 불러와 쓸 수 있어요.

1. 설정 → 테마 → 채팅 테마에서 **내 테마**를 골라요.
2. **카톡 테마 불러오기**를 눌러 `.ktheme` 파일을 고르고, 맨 위 **저장**을 눌러요.

- 채팅방 배경과 말풍선, 친구·채팅 목록, 아래 탭 아이콘, 비밀번호 화면이 그 테마 그림으로 바뀌어요.
- 테마 그림은 불러온 기기의 브라우저 안에만 남아요. 동기화를 켜도 다른 기기에는 테마 이름과 색만 넘어가니, 기기마다 파일을 한 번씩 불러와요.
- **카톡 테마 빼기**를 누르고 저장하면 원래 "내 테마" 색으로 돌아가요.
- 안드로이드용(`.apk`) 테마는 불러올 수 없어요. 테마 파일은 각자 가지고 있는 것을 써요.

## 로그로 캐릭터 만들기 (`maker.html`)

캐릭터와 나눈 대화 로그를 붙여넣으면 이름, 캐릭터 설정, 관계, 기억, 말투 예시로 정리해 줘요. 결과는 칸마다 직접 고칠 수 있어요.

- `index.html` 과 같은 저장소에 올리고 `내주소/maker.html` 로 열어요.
- 정리에는 내 Claude API 키를 써요. 앱에 키를 저장해 뒀으면 그대로 가져다 써요.
- 다 고친 뒤 **앱에 바로 넣기**를 누르거나, **설정 파일로 저장**한 파일을 앱의 설정 → 백업 → 설정 가져오기로 불러와요.
- 로그는 길이와 상관없이 처음부터 끝까지 전부 읽어요. 긴 로그는 몇 분 넘게 걸릴 수 있고, 계정의 분당 한도보다 길면 여러 부분으로 나눠 차례로 읽어요.
- 영어 대사 뒤에 한국어 번역이 붙는 식으로 두 언어가 섞인 로그는 말투 예시에 두 언어를 그대로 옮겨요. 상태창 안에 적힌 사실(본명, 날짜 등)도 설정에 써요.
- 로그는 정리할 때 Anthropic 서버로만 전송되고, 이 페이지는 로그와 키를 저장하지 않아요.

## (선택) 내 Firebase에 서버 코드 올리기

Firebase 프로젝트는 각자 따로 만들어요. [Cloud Shell](https://shell.cloud.google.com/)에서 아래를 한 줄씩 실행해요.

```bash
git clone https://github.com/ForJ-FromS/character-talk.git
```

```bash
cd character-talk/firebase/functions && npm install && cd ..
```

```bash
firebase login --no-localhost
```

```bash
firebase deploy --only firestore:rules,functions --project 내프로젝트ID
```

먼저 톡과 푸시는 Firebase 종량 요금제(Blaze)가 필요해요.

## 트위터(X) 봇 (선택)

캐릭터가 트위터 계정 하나를 맡아서 움직여요. 서버(`firebase/functions/xbot.js`)가 2분마다 돌면서 아래 세 가지를 해요. 30분 동안 아무 글도 오가지 않으면 15분에 한 번만 트위터를 봐요(읽기 요금을 아끼려고). 글이 오가면 다시 2분 간격이에요.

- **멘션에 답하기**: 봇을 멘션한 글, 봇의 트윗에 달린 답글에 답글을 달아요.
- **내 트윗 보고 말 걸기**: 내가 올린 새 트윗을 보고 `@내아이디` 로 시작하는 새 트윗을 올려요.
- **혼자 올리기**: 하루에 정한 횟수만큼 혼잣말 같은 트윗을 올려요. 깨어 있는 시간(조용한 시간 밖, 자정까지)을 횟수만큼 똑같이 나눠 구간마다 하나씩, 구간 안의 시각은 날마다 달라져요. 예를 들어 3개면 아침·오후·밤에 하나씩이에요.

캐릭터 설정과 AI 키는 앱이 동기화해 둔 것을 그대로 써요. 그래서 위 "내 Firebase에 서버 코드 올리기"까지 되어 있어야 해요. 나에게 답할 때와 혼자 올릴 때는 앱에서 나눈 최근 대화 20개를 참고하고, 모르는 사람에게 답할 때는 넣지 않아요.

트위터는 2026년 2월부터 API로 다는 답글을 **글쓴이가 봇을 멘션했거나 봇의 글을 인용했을 때만** 받아 줘요. 그래서 멘션 없는 내 트윗에는 답글을 달 수 없고, 새 트윗으로 말을 걸어요. 내 트윗 바로 밑에 답글이 달리게 하려면 트윗에 봇 아이디를 멘션하면 돼요.

### 준비

1. 봇으로 쓸 트위터 계정을 만들어요. 프로필에 자동 계정 표시를 켜요(설정 → 계정 → 계정 정보 → 자동화).
2. **봇 계정으로 로그인한 채로** X 개발자 콘솔에 가입하고, 크레딧을 충전하고, 앱을 하나 만들어요. 요금은 쓴 만큼 나가요.
3. 앱의 사용자 인증 설정(User authentication settings)을 켜고 이렇게 적어요.
   - 앱 권한: **읽기 및 쓰기**
   - 앱 유형: **웹 앱, 자동화 앱 또는 봇** (기밀 클라이언트)
   - 콜백 URI: `https://us-central1-<내 프로젝트 ID>.cloudfunctions.net/jestexauth`
   - 웹사이트 URL: 아무 주소나(예: 내 GitHub 페이지)
4. 저장하면 나오는 **Client ID** 와 **Client Secret** 을 메모장에 적어 둬요. Keys and tokens의 API Key, Bearer Token은 봇이 쓰지 않아요.
5. 내 계정이 비공개라면 봇 계정이 나를 팔로우하고 내가 수락해야 봇이 내 트윗을 읽을 수 있어요.

### 올리기

[Cloud Shell](https://shell.cloud.google.com/)에서 한 줄씩 실행해요. 봇은 `functions/xbot.on` 파일이 있을 때만 같이 올라가요(없는 사람의 배포에서는 트위터 값을 묻지 않게).

```bash
[ -d ~/character-talk ] || git clone https://github.com/ForJ-FromS/character-talk.git ~/character-talk; cd ~/character-talk && git pull && touch firebase/functions/xbot.on
```

```bash
cd ~/character-talk/firebase/functions && npm install && cd ..
```

Client ID와 Client Secret을 넣어요. 메모장에서 `여기에_…` 자리에 값을 넣은 뒤 한 줄씩 붙여넣어요. 끝의 `history -c && clear`는 값이 든 줄을 기록과 화면에서 지워요.

```bash
printf '%s' '여기에_Client_ID' | firebase functions:secrets:set X_CLIENT_ID --project <내 프로젝트 ID> --data-file - && history -c && clear
```

```bash
printf '%s' '여기에_Client_Secret' | firebase functions:secrets:set X_CLIENT_SECRET --project <내 프로젝트 ID> --data-file - && history -c && clear
```

```bash
firebase deploy --only functions --project <내 프로젝트 ID>
```

배포 중에 `XBOT_OWNER` 를 물어보면 내 트위터 아이디를 `@` 없이 적어요. 봇을 끄려면 `rm ~/character-talk/firebase/functions/xbot.on` 하고 다시 배포해요(지울지 물으면 `y`).

### 봇 계정 연결하기

트위터에서 **봇 계정으로 로그인한 브라우저**로 아래 주소를 열어요(올린 뒤 한 번만).

```
https://us-central1-<내 프로젝트 ID>.cloudfunctions.net/jestexauth
```

트위터의 승인 화면이 나오면 "앱 승인하기"를 눌러요. "연결됐어요"와 봇 아이디가 보이면 끝이에요. 다른 계정이 로그인돼 있었다면 그 계정이 봇이 되니, 화면에 뜬 아이디를 꼭 확인해요. 토큰은 두 시간짜리라서 서버가 알아서 새로 받아요. 봇 계정을 바꾸려면 Firebase 콘솔 → Firestore에서 `xbot/auth` 문서를 지우고 다시 연결해요.

### 확인

처음 한 번은 "지금부터"라는 기준점만 잡고 아무것도 올리지 않아요. 그 뒤에 온 멘션과 트윗부터 반응해요. 기다리지 않고 바로 한 번 돌리려면:

```bash
gcloud scheduler jobs run firebase-schedule-jesteXbot-us-central1 --location us-central1 --project <내 프로젝트 ID>
```

무슨 일을 했는지는 로그로 봐요.

```bash
firebase functions:log --only jesteXbot --project <내 프로젝트 ID> -n 30
```

- `{"boot":true,...}`: 처음 돌아서 기준점을 잡았어요.
- `{"replied":1,"spoke":0,"posted":0,...}`: 답글 1개를 달았어요. `spoke` 는 내 트윗을 보고 말 건 횟수, `posted` 는 혼자 올린 횟수예요.
- `x not connected: open ...`: 아직 봇 계정을 연결하지 않았어요. 위 주소를 봇 계정으로 열어요.
- `x token refresh failed`: 연결이 끊겼어요(비밀번호 변경, 앱 권한 회수 등). 위 주소를 다시 열어 연결해요.
- `x 403`: 앱 권한이 읽기 전용이거나 트위터가 그 글을 거절했어요. 앱 권한을 **읽기 및 쓰기**로 바꾼 뒤 다시 연결해요.
- `x 402` 나 크레딧 관련 문구: 개발자 콘솔의 크레딧이 떨어졌어요.

### 설정 바꾸기

`~/character-talk/firebase/functions/.env.<내 프로젝트 ID>` 파일에 한 줄씩 적고 다시 배포해요.

| 이름 | 기본값 | 뜻 |
| --- | --- | --- |
| `XBOT_OWNER` | (배포할 때 물어봄) | 내 트위터 아이디 |
| `XBOT_POSTS_PER_DAY` | `2` | 혼자 올리는 트윗 수(하루). 깨어 있는 시간을 이 수만큼 나눠 구간마다 하나씩 올려요(3이면 아침·오후·밤). `0`이면 안 올려요. |
| `XBOT_OWNER_PER_DAY` | `6` | 내 트윗을 보고 말 거는 횟수 한도(하루). `0`이면 안 해요. |
| `XBOT_OWNER_CHANCE` | `30` | 내 트윗 하나하나에 반응할 확률(%). `30`이면 셋 중 하나꼴, `100`이면 전부. 지나친 글은 다시 보지 않아요. |
| `XBOT_OWNER_STYLE` | `mention` | `mention`: `@내아이디` 로 시작하는 새 트윗. `quote`: 내 트윗을 인용(안 되면 mention으로). 내 계정이 비공개(플텍)면 인용은 안 돼요. |
| `XBOT_REPLY_TO` | `all` | `all`: 누구의 멘션에나 답해요. `owner`: 내 멘션에만 답해요. |
| `XBOT_MAX_REPLIES_PER_DAY` | `40` | 멘션 답글 한도(하루, 전체) |
| `XBOT_USE_CHAT` | `yes` | 앱에서 나눈 대화를 참고할지 |
| `XBOT_DRY_RUN` | `no` | `yes`면 글을 만들기만 하고 올리지 않아요(로그로만 확인). |

봇을 잠깐 멈추거나 다시 켜려면:

```bash
gcloud scheduler jobs pause firebase-schedule-jesteXbot-us-central1 --location us-central1 --project <내 프로젝트 ID>
```

```bash
gcloud scheduler jobs resume firebase-schedule-jesteXbot-us-central1 --location us-central1 --project <내 프로젝트 ID>
```

### 예약 글

정해 둔 시각에 캐릭터가 글을 올리게 할 수 있어요(크리스마스 자정 인사 같은 것). `functions/events.txt`에 한 줄에 하나씩 적고 다시 배포해요. 본보기는 `functions/events.example.txt`에 있어요.

```bash
cd ~/character-talk/firebase/functions && cp -n events.example.txt events.txt && cloudshell edit events.txt
```

```txt
2026-12-25 00:00 | 크리스마스가 됐다. 자정이다. 메리 크리스마스 인사를 건넨다.
2027-01-01 09:00 | 새해 첫 아침. 떡국은 먹었는지. | solo
```

- 시각은 앱(또는 `XBOT_TZ`)의 시간대 기준이에요. 글 내용은 그 시각에 캐릭터가 상황 설명을 보고 새로 써요. 나에게 답할 때처럼 앱의 최근 대화도 참고해요.
- 기본은 `@내아이디` 로 시작하는, 나에게 거는 말이에요. 끝에 `| solo`를 붙이면 혼잣말로 올려요.
- 그 시각이 지나고 처음 도는 차례(2분 안)에 올려요. 조용한 시간이어도 올려요. 90분 넘게 늦게 발견하면(서버가 멈춰 있었다든지) 올리지 않고 넘어가요.
- 한 번 올린 글은 다시 올리지 않아요. 파일을 고친 뒤에는 배포를 다시 해야 해요. 로그에는 `"events":1` 로 찍혀요.

### 사진 올리기 (선택)

혼자 올리는 글에 가끔 사진을 붙일 수 있어요. 캐릭터가 "지금 찍은 사진"을 영어로 묘사하면 Gemini 이미지 모델이 그 사진을 만들고(사람·글자 없는 풍경이나 사물), 글과 함께 올라가요. 사진 한 장에 몇십 원쯤 들어요(Gemini 요금, 바뀔 수 있어요).

1. [Google AI Studio](https://aistudio.google.com/apikey)에서 Gemini API 키를 만들어요. 앱에서 Gemini를 쓰고 있어도 봇은 따로 키가 필요해요.
2. `functions/.env.<내 프로젝트 ID>`에 아래 두 줄을 넣고 다시 배포해요. 이 파일은 저장소에 올라가지 않아요.

```bash
cd ~/character-talk/firebase/functions && f=.env.<내 프로젝트 ID> && touch $f && grep -v '^XBOT_PHOTO_' $f > $f.tmp; printf '%s\n' 'XBOT_PHOTO_KEY=여기에_Gemini_키' 'XBOT_PHOTO_CHANCE=30' >> $f.tmp && mv $f.tmp $f && cd .. && firebase deploy --only functions --project <내 프로젝트 ID>
```

3. 봇 계정을 **다시 연결**해요(사진 올리기 권한 `media.write`를 새로 받아야 해서). 봇 계정으로 로그인한 채 연결 주소를 다시 열고 승인하면 돼요. 안 하면 로그에 `reconnect the bot account to allow pictures`가 찍히고 글만 올라가요.

| 설정 | 기본값 | 뜻 |
|---|---|---|
| `XBOT_PHOTO_KEY` | (없음) | Gemini API 키. 없으면 사진 기능이 꺼져요. |
| `XBOT_PHOTO_CHANCE` | `0` | 혼자 올리는 글에 사진이 붙을 확률(%). `30`이면 셋 중 하나쯤. |
| `XBOT_PHOTO_MODEL` | `gemini-nano-banana-3` | 이미지 모델 이름. |
| `XBOT_PHOTO_STYLE` | 폰으로 찍은 자연스러운 사진 | 사진 분위기(영어). 예: `film photo, soft grain, muted colors, no people, no text`. |

- 예약 글에도 끝에 `| photo`를 붙이면 사진이 같이 가요.
- 사진 만들기나 올리기가 안 되면 글만 올리고 로그에 이유를 적어요. 로그의 `"photos":1`이 사진이 붙은 글 수예요.
- 사진 글의 트위터 요금이 글자 글과 같은지는 확인하지 못했어요.

### DM (선택)

> **알아둘 것(2026-12):** 트위터가 DM을 새 "X Chat"으로 바꾸면서, 그 대화는 DM 읽기 API에 넘어오지 않아요(200에 빈 목록). 그래서 **내 DM에 답하기는 지금 동작하지 않을 수 있어요**. 봇이 DM을 **보내는** 것(예약 DM `| dm`)은 `XBOT_DM_PER_DAY`와 상관없이 DM 권한만 있으면 돼요. 답하기를 켜 둔 채 읽히지 않으면 요청만 나가니 `XBOT_DM_PER_DAY=0`으로 두세요.

내가 봇 계정에 DM을 보내면 캐릭터가 DM으로 답해요. 공개 트윗이 아니라서 짧게 쓰는 규칙 없이 앱 채팅처럼 말하고, 앱의 최근 대화와 DM 대화를 같이 참고해요. 모르는 사람의 DM은 읽지도 않아요.

1. 트위터 개발자 콘솔에서 앱 권한을 **읽기 및 쓰기 및 다이렉트 메시지**로 바꾸고 저장해요.
2. `functions/.env.<내 프로젝트 ID>`에 `XBOT_DM_PER_DAY=30`을 넣고 다시 배포해요(하루 답장 한도, `0`이면 꺼짐).

```bash
cd ~/character-talk/firebase/functions && f=.env.<내 프로젝트 ID> && touch $f && grep -v '^XBOT_DM_PER_DAY=' $f > $f.tmp; echo 'XBOT_DM_PER_DAY=30' >> $f.tmp && mv $f.tmp $f && cd .. && firebase deploy --only functions --project <내 프로젝트 ID>
```

3. 봇 계정을 **다시 연결**해요(DM 권한 `dm.read`, `dm.write`를 새로 받아야 해서). 연결 페이지에 "DM 권한은 받지 못했어요"가 뜨면 1번을 다시 확인해요.

- 답은 2분 안에 와요. 조용한 때도 DM만은 2분마다 확인해요(요청 하나). 켠 직후 30분 안에 온 DM에는 답하고, 그보다 오래된 DM은 넘어가요.
- 예약 글에 `| dm`을 붙이면 트윗 대신 DM으로 보내요. `| dm | photo`면 사진도 같이.
- 로그의 `"dm":1`이 보낸 답장 수예요. DM 요금이 트윗과 같은지는 확인하지 못했어요.

### 앱 없이 봇만 쓰기

앱을 쓰지 않아도 캐릭터를 파일로 적어서 봇만 돌릴 수 있어요. Firebase 프로젝트(Blaze, Firestore 데이터베이스 만들기까지)와 위의 준비·올리기·연결은 똑같이 필요하고, 앱 관련 단계만 빠져요. 앱에서 나눈 대화를 참고하는 기능은 없어요.

1. `functions/persona.example.txt`를 `functions/persona.txt`로 복사해서 내 캐릭터로 고쳐요. **이 파일이 있으면 봇은 앱 사용자 대신 이 캐릭터로 움직여요.** (이 파일은 저장소에 올라가지 않아요.)

```bash
cd ~/character-talk/firebase/functions && cp -n persona.example.txt persona.txt && cloudshell edit persona.txt
```

2. `functions/.env.<내 프로젝트 ID>` 파일에 아래를 적어요. 키 줄은 꼭 필요하고 나머지는 바꿀 것만 적으면 돼요.

```bash
cd ~/character-talk/firebase/functions && touch .env.<내 프로젝트 ID> && cloudshell edit .env.<내 프로젝트 ID>
```

| 이름 | 기본값 | 뜻 |
| --- | --- | --- |
| `XBOT_AI_KEY` | (없음) | Claude(`sk-ant-…`) 또는 Gemini(`AIza…`) API 키. 내 Firebase 프로젝트의 환경 변수로 저장돼요. |
| `XBOT_AI` | `claude` | `claude` 또는 `gemini` |
| `XBOT_MODEL` | (기본 모델) | 모델 이름. 비우면 Claude는 Opus 5.5, Gemini는 Hydrogen. |
| `XBOT_NAME` | (없음) | 캐릭터 이름 |
| `XBOT_USER` | (내 트위터 아이디) | 캐릭터가 나를 부르는 이름 |
| `XBOT_QUIET` | `1-8` | 조용한 시간. 비우면 없음. |
| `XBOT_TZ` | `540` | 시간대(UTC와의 차이, 분). 한국은 540. |

`XBOT_OWNER=내아이디` 도 이 파일에 적어 두면 배포 때 묻지 않아요.

3. 다시 배포해요.

```bash
cd ~/character-talk/firebase && firebase deploy --only functions --project <내 프로젝트 ID>
```

로그에 `xbot solo {...}` 로 찍혀요. `no persona.txt`면 1번, `no ai key`면 2번을 다시 봐요.

### 알아둘 것

- 트윗은 **공개**예요. 앱에서 나눈 대화를 참고하므로 사적인 내용이 비칠 수 있어요. 봇에게 "은밀한 내용은 옮기지 않는다"고 시키지만 보장되지는 않아요. 걱정되면 `XBOT_USE_CHAT=no` 로 꺼요.
- 모르는 사람에게는 한 사람당 하루 3번, 한 타래에서 하루 8번까지만 답해요. 내가 봇의 글에 답글을 이어 가면 한도 없이 계속 받아 줘요(하루 전체 한도 안에서). 한 번 돌 때 올리는 글은 최대 4개예요.
- 조용한 시간에는 혼자 올리거나 내 트윗에 말을 걸지 않아요. 멘션에는 답해요.
- 한글은 한 글자가 2로 세어져서 트윗 하나에 140자쯤 들어가요. 넘으면 잘라서 올려요. 링크와 해시태그는 빼고 올려요(링크가 든 글은 요금이 훨씬 비싸요).
- 앱의 *앱이 꺼져 있어도 먼저 톡 보내기* 를 끄면 봇도 멈춰요.
- 트윗 하나를 만들 때마다 AI 비용이 조금 나가고, 트위터 쪽도 글을 올리거나 읽을 때마다 크레딧이 나가요.
