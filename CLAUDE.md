# 프로젝트 개요

현장에서 간편하게 사용하는 투표 서비스

## 기술 스택

- React, Vite, TypeScript
- React Router, TanStack Query
- Tailwind CSS
- Vitest, React Testing Library
- ESLint, Prettier

## 빌드/테스트 명령어

- `npm run dev` -- 개발 서버 실행
- `npm run build` -- 프로덕션 빌드
- `npm run test` -- 단위/컴포넌트 테스트 실행
- `npm run lint` -- ESLint 검사
- `npm run format` -- Prettier 포맷 자동 적용

## 코드 규칙

- 컴포넌트와 훅은 TypeScript로 작성하고, `any` 사용을 피한다.
- 컴포넌트 파일명은 PascalCase, 훅/유틸 파일명은 camelCase로 작성한다.
- 화면 단위 컴포넌트는 `src/pages/`, API 호출 로직과 타입은 `src/api/`, 순수 유틸리티(토큰 저장 등)는 `src/lib/`에 둔다.
- 서버 요청은 `src/api/`의 함수로만 하고, 컴포넌트에서 직접 `fetch`를 호출하지 않는다.
- 스타일은 Tailwind 유틸리티 클래스로 작성하고, 별도 CSS 파일을 만들지 않는다.
- ESLint/Prettier 규칙을 통과해야 커밋할 수 있다.

## 커밋

- 한국어로 작성하고 `<prefix>: <내용>` 형식을 쓴다.
- prefix: feat, fix, refactor, test, docs, chore
- 제목은 50자 이내, 명사형으로 끝낸다.
- 한 커밋에는 한 가지 변경만 담는다.

## PR

- 한국어로 작성하고 `<내용>` 형식을 쓴다.
- 제목은 50자 이내, 명사형으로 끝낸다.
- 본문은 요약, 변경 내용만 작성한다.
- 변경 내용에 맞는 라벨을 하나 단다. (라벨: chore, docs, feat, fix, refactor)

## 브랜치

- 영어로 작성하고 `<prefix>/<기능>` 형식을 쓴다.
- prefix: feat, fix, refactor, test, docs, chore
