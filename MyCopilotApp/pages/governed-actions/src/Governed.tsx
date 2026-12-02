// ADDED: registers the page's two approval paths under the provider: the tool-call approval
// (GovernedActionTool.tsx) and the inline useInterrupt approval (GovernedActionApproval.tsx, "the same
// agent as your chat": the chat's default agent).
import { useGovernedActionTool } from "./GovernedActionTool";
import { useGovernedActionApproval } from "./GovernedActionApproval";

export function Governed() {
  useGovernedActionTool();
  useGovernedActionApproval("default");
  return null;
}
