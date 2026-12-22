# 프로젝트 개요

현장에서 간편하게 사용하는 투표 서비스

## 기술 스택

- React, Vite, TypeScript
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
- 하나의 컴포넌트는 하나의 책임만 갖도록 하고, 관련 파일(컴포넌트, 스타일, 테스트)은 같은 디렉터리에 둔다.
- API 요청 로직은 컴포넌트에서 분리해 별도 훅이나 모듈로 둔다.
- ESLint/Prettier 규칙을 통과해야 커밋할 수 있다.

## 커밋, PR

- 한국어로 작성하고 `<prefix>: <내용>` 형식을 쓴다.
- prefix: feat, fix, refactor, test, docs, chore
- 제목은 50자 이내, 명사형으로 끝낸다.
- 한 커밋에는 한 가지 변경만 담는다.

## 브랜치

- 영어로 작성하고 `<prefix>/<기능>` 형식을 쓴다.
- prefix: feat, fix, refactor, test, docs, chore
