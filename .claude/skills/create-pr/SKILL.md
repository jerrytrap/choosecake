---
name: create-pr
description: 현재 브랜치에서 작업하던 내용을 바탕으로 PR을 생성한다. PR을 생성할 땐 꼭 이 스킬을 사용한다.
argument-hint: "[합쳐질 브랜치, 예: main]"
disable-model-invocation: true
allowed-tools: Read Grep Bash(git status *) Bash(git diff *) Bash(git log *) Bash(git switch *) Bash(git push *) Bash(npm run *) Bash(npm test*) Bash(gh pr *) Skill(review-code *)
---

합쳐질 브랜치는 "$ARGUMENTS"다. 비어 있으면 저장소의 기본 브랜치를 쓴다.

1. 커밋되지 않은 변경이 있으면 멈추고 확인을 요청한다.
2. 현재 브랜치가 합쳐질 브랜치라면 새 브랜치를 만든다.
3. 아래를 순서대로 실행한다. 하나라도 실패하면 멈추고 원인을 알린다.
    - `npm run lint`
    - `npm run build` (타입 검사 포함)
    - package.json에 test 스크립트가 있으면 `npm test -- --run`
4. 푸시하고 `gh pr create --base <합쳐질 브랜치>`로 PR을 만든다.
    - 제목과 본문은 CLAUDE.md의 규칙을 따른다.
5. PR 번호를 넘겨 review-code 스킬을 실행한다. 단, 문서나 정적 자산(이미지 등)만 수정했다면 코드 리뷰는 진행하지 않는다.
   코멘트 등록(인라인)까지 그 스킬이 처리하므로 여기서 따로 남기지 않는다.
6. PR 링크와 리뷰 요약을 알려주고 끝낸다. 코드는 수정하지 않는다.