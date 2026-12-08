# 강호기록 AI — 실행 안내

이 프로젝트는 **로컬에서 실행하는 AI 연동 웹게임**입니다. 브라우저에 API 키를 넣지 않고 Node.js 서버의 환경변수로 보관합니다.

## 필요한 것
- PC 또는 노트북
- Node.js 18 이상
- OpenAI API 키 및 API 사용 결제 설정
- 인터넷 연결

ChatGPT 구독과 API 사용료는 별개입니다. API 호출량에 따라 별도 비용이 발생할 수 있습니다.

## Windows 실행
1. Node.js 18 이상 설치: https://nodejs.org/
2. 이 폴더에서 터미널(명령 프롬프트 또는 PowerShell)을 엽니다.
3. API 키를 현재 터미널 세션에 설정합니다.

PowerShell:
```powershell
$env:OPENAI_API_KEY="여기에_본인_API_키"
$env:OPENAI_MODEL="gpt-6.2-astra"
node server.js
```

명령 프롬프트:
```cmd
set OPENAI_API_KEY=여기에_본인_API_키
set OPENAI_MODEL=gpt-6.2-astra
node server.js
```

4. 브라우저에서 http://localhost:3000 을 엽니다.
5. 행동을 입력하거나 선택지를 누르면 AI가 다음 장면을 생성합니다.

## macOS / Linux
```bash
export OPENAI_API_KEY="여기에_본인_API_키"
export OPENAI_MODEL="gpt-6.2-astra"
node server.js
```
그 다음 http://localhost:3000 을 엽니다.

## 저장
- 진행 데이터는 브라우저의 localStorage에 자동 저장됩니다.
- `세이브 백업` 버튼으로 JSON 백업을 내려받을 수 있습니다.
- 브라우저 데이터 삭제 전 백업을 권장합니다.

## 보안
- API 키를 HTML, JavaScript, 저장파일, 공개 저장소에 넣지 마세요.
- 이 서버는 기본적으로 로컬 컴퓨터에서만 사용하도록 설계한 프로토타입입니다.
- 인터넷에 공개 배포하려면 로그인, 요청 제한, 서버 측 비밀 저장소, 비용 한도 및 악용 방지 기능을 추가해야 합니다.
- API 키를 잃어버리거나 노출한 경우 즉시 폐기하고 새 키를 만드세요.

## 현재 구현 범위
- OpenAI Responses API를 통한 AI 서사 생성
- 현재 상태와 최근 연대기를 AI에 전달
- AI가 반환한 날짜, 나이, 능력치, 기술, 관계, 소지품, 세력 메모 반영
- 선택지 및 자연어 자유 행동
- 로컬 자동 저장 및 JSON 백업/복원

AI는 서사와 상태 변화를 생성하므로 결과에 변동성이 있습니다. 중요한 진행은 세이브 백업을 자주 만들어 두세요.
