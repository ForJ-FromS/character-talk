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
3. 설정에서 내 Claude API 키와 캐릭터를 넣어요.

대화, 설정, API 키는 주소가 아니라 **각자 기기의 브라우저 안**에 저장돼요.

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
