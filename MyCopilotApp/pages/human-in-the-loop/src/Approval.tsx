// ADDED: "Call useMeetingApproval() in a component under CopilotKitProvider."
import { useMeetingApproval } from "./MeetingApproval";

export function Approval() {
  useMeetingApproval();
  return null;
}
