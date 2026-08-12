# Project Progress

## 현재 상태
- React + TypeScript + Vite 기반으로 실행 가능한 로컬 시험 공부 플래너다.
- 한 화면에서 과목별 공부 계획을 날짜 범위 카드로 보여 주며, 날짜 영역은 가로 스크롤되고 과목 열은 sticky로 고정된다.
- 과목, 계획, 시험 기간과 시험 이름은 브라우저 localStorage에 자동 저장된다.
- 타임라인 전체 스케일과 주요 텍스트 크기를 약 10~15% 키운 가독성 개선이 적용되어 있다.

## 완료된 기능
- 과목 추가와 과목별 시험일 등록
- 과목명 더블클릭 inline 수정(Enter·blur 저장, Escape 취소)과 localStorage 반영
- 과목명을 4px 이상 드래그해 타임라인 바깥에 놓는 drag-to-delete 및 계획 drag와 독립된 상태 관리
- 과목 drag 시 원래 셀에 subtle dashed ghost를 남기고 동일 크기의 중앙 정렬 preview가 포인터 이동을 따라가도록 개선
- 과목명·ghost·drag preview를 subject cell 정중앙에 정렬하고 왼쪽 cell 전체를 4px threshold drag handle로 확장
- 과목 삭제 시 dusty red drag 피드백 뒤 subtle backdrop과 compact mac-style centered confirmation dialog 표시
- 연결 계획 개수를 포함한 삭제 문구와 취소·삭제 버튼, Escape 및 backdrop 클릭 취소 지원
- 삭제 dialog backdrop을 neutral black 22%로 강화하고 확인 문구에는 계획 수만 표시(시험 정보는 삭제 동작에 유지)
- 과목 hover 수정·삭제 아이콘 제거
- 공부 계획 추가·수정·삭제 및 완료/미완료 토글
- 계획 시작일·종료일 지정과 여러 날짜에 걸친 단일 카드 표시
- 같은 과목에서 겹치는 계획의 자동 층 배치와 빈 층 재사용
- 계획 카드 드래그 이동과 좌우 리사이즈를 통한 기간 조정
- drag·resize 종료 직후 이어지는 타임라인 click 1회를 억제해 의도하지 않은 inline 생성 방지
- 계획 카드 더블클릭 시 타입·제목을 직접 수정하는 inline edit와 Enter 저장·Escape 취소·유효한 blur 저장
- 기존 공부 계획 수정 모달 제거
- 이동 drag 중 타임라인 외곽 28px 밖에 놓을 때만 삭제되는 drag-to-delete
- 삭제 가능 상태에서만 주변 배경 dim·카드 warning tone·pointer 근접 안내를 표시하고 하단 고정 삭제 박스 제거
- 삭제 영역을 dusty brick 배경으로 표시하고 pointer를 따라가는 22px outline 휴지통 아이콘으로 안내
- 빈 날짜 칸 클릭 시 기본 2일짜리 계획을 만드는 인라인 생성(마지막 날짜는 1일 예외 처리)
- 인라인 생성 카드 안에서 계획 종류를 선택하고 제목을 입력하는 compact 편집 UI
- 인라인 계획 종류 선택을 minimal custom dropdown으로 구현
- 선택된 타입 행과 나머지 5개 옵션을 하나의 세로 control로 연결하고 선택값 중복 표시 제거
- custom 타입 메뉴의 ArrowUp·ArrowDown·Enter·Escape·Tab 키보드 접근성과 내부 포커스 유지
- inline 생성·수정 타입 선택부를 내용 기반 compact 폭으로 조정하고 11px stroke SVG chevron 적용
- 생성 예정 기간과 동일한 2일 폭의 ghost preview 및 inline editor
- 시험 이름과 타임라인 기간 인라인 수정
- 날짜 헤더의 TODAY 표시와 오늘 세로선
- 과목별 시험일 마커 표시
- localStorage 자동 저장·복원과 손상 데이터 fallback
- 날짜 칸 120px, 과목 열 168px, 날짜 헤더 61px로 타임라인 확대
- 날짜·요일·TODAY·과목명·계획 카드 텍스트 확대
- 시험일 마커를 굵은 tick과 중성 배경 라벨로 개선
- 반응형 좁은 화면 레이아웃

## 현재 작업 중
- 없음

## 다음 추천 작업
1. 타임라인 가장자리로 카드를 드래그할 때 자동 가로 스크롤 지원
2. 오늘 진행 중인 계획을 모아 보는 작은 패널 또는 과목별 진행률 추가
3. 좁은 화면에서 과목 관리 동선과 카드 조작 경험 개선

## 주의할 점 / 알려진 문제
- 설정한 타임라인 기간 밖의 계획과 시험일은 삭제되지 않지만 화면에는 표시되지 않는다.
- 데이터는 현재 브라우저와 기기에만 저장되며 다른 환경과 동기화되지 않는다.
- 카드 드래그·리사이즈 중 타임라인 가장자리 자동 스크롤은 아직 지원하지 않는다.
- 2026-08-12 기준 `npm.cmd run build`와 `npm.cmd run lint`가 통과했다.
- 현재 작업 환경의 브라우저 런타임 초기화 충돌(`Cannot redefine property: process`)로 강화된 backdrop과 삭제 문구 화면은 자동 브라우저 검증하지 못했다.

## 주요 파일
- `src/App.tsx`: 앱 상태, 과목·계획 CRUD, 인라인 편집, 드래그·리사이즈, 동적 타임라인 렌더링
- `src/App.css`: 날짜 그리드, sticky 과목 열, 계획 카드, 시험일 마커와 반응형 스타일
- `src/planLayout.ts`: 겹치는 계획의 자동 층 배치 로직
- `src/plannerStorage.ts`: localStorage 저장·복원과 fallback 처리
- `src/index.css`: 전역 스타일
- `package.json`: 실행, 빌드, 린트 설정
