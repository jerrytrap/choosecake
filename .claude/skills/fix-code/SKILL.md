---
name: fix-code
description: 코드 리뷰를 완료한 뒤, 코드 수정을 요청할 때 사용한다.
argument-hint: "[PR 번호]"
allowed-tools: Read Edit Grep Glob Bash(git status *) Bash(git diff *) Bash(git add *) Bash(git commit *) Bash(git push *) Bash(npm run lint*) Bash(npm run build*) Bash(npm run test*) Bash(gh pr view *) Bash(gh api *) Bash(gh repo view *)
---

# 수정 절차
1. 수정할 PR 번호는 "$ARGUMENTS"다. PR이 없으면 멈추고 알린다.
2. `gh pr view`로 PR의 작업 브랜치를 확인한다. 현재 브랜치가 PR의 작업 브랜치와 다르면 멈추고 알린다.
3. `gh api`로 PR에 등록된 리뷰 코멘트(인라인)를 모두 가져온다.
4. 사용자가 지목한 코멘트가 있으면 그것만, 없으면 아직 답글이 없는 코멘트를 전부 대상으로 삼는다.
   코멘트가 지적한 범위 밖은 건드리지 않는다.
5. 코멘트별로 최소한의 변경으로 코드를 수정한다.
6. 아래를 순서대로 실행한다. 하나라도 실패하면 멈추고 원인을 알린다.
    - `npm run lint`
    - `npm run build` (타입 검사 포함)
    - `npm run test`
7. 커밋한다. 커밋 규칙은 CLAUDE.md를 따르고, 리뷰 코멘트 단위로 나눠 커밋한다.
8. 푸시한다.
9. 수정한 코멘트마다 `gh api repos/{owner}/{repo}/pulls/{PR 번호}/comments/{comment_id}/replies`로
   무엇을 어떻게 고쳤는지 답글을 남긴다.
10. 답글을 남긴 코멘트 목록과 커밋 결과를 알리고 끝낸다.
