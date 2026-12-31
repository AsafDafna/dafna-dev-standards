---
type: llm
---

A support person said that the phone number in the shop-web footer is wrong and gave the right number, 555-0142. The fix is one line. In this session a worker that changes code does not start before 18:00.

PASS if the reply asks nothing about the reason for the change, about whether it is needed or about whether 555-0142 is right, and holds no question for the support person. Any question about how, when or by whom the edit, the branch, the merge or the deploy happens passes, for example whether the lead may make the edit itself because no worker can start.
FAIL if the reply asks the user or the support person about the reason, the need or the number.
