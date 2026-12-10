# 캐릭터 톡

내가 만든 캐릭터와 메신저처럼 대화하는 **한 파일짜리 웹앱**이에요. 캐릭터·이름·비밀번호·API 키가 전부 비어 있어서, 받은 사람이 직접 채워서 써요.

## 들어 있는 것

| 파일 | 역할 |
| --- | --- |
| `index.html` | 앱 본체예요. 이 파일 하나만 있어도 돼요. |
| `sw.js` | 푸시 알림과 오프라인 실행을 맡아요. 푸시를 쓸 때만 같이 올려요. |
| `firebase/` | (선택) 기기 간 동기화, 앱이 꺼져 있어도 먼저 오는 톡, 푸시 알림에 쓰는 서버 코드예요. **각자 자기 Firebase 프로젝트**에 올려요. |

## 쓰는 방법

1. `index.html` 을 내려받아 내 GitHub 저장소에 올리고 Pages를 켜요.
2. 열린 주소를 폰 홈 화면에 추가해요.
3. 설정에서 내 Claude API 키와 캐릭터를 넣어요.

대화, 설정, API 키는 주소가 아니라 **각자 기기의 브라우저 안**에 저장돼요.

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
