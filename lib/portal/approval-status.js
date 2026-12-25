// Approval states of an admission (member.approval_status). No imports: used by pages,
// Server Actions and the browser.
//   draft      saved by the branch, not submitted (no registration number yet)
//   pending    submitted, waiting for Head Office
//   sent_back  Head Office asked the branch to correct it (reason saved)
//   approved   approved: member.status 'active', the student can log in
//   rejected   not approved (reason saved); the record is kept
export const APPROVAL_STATUSES = {
  draft: { label: "Draft", pill: "bp-pill-draft" },
  pending: { label: "Pending", pill: "bp-pill-pending" },
  sent_back: { label: "Sent Back", pill: "bp-pill-sent-back" },
  approved: { label: "Approved", pill: "bp-pill-approved" },
  rejected: { label: "Rejected", pill: "bp-pill-rejected" },
};

export const statusLabel = (status) => APPROVAL_STATUSES[status]?.label ?? "Pending";

// The branch may change the form only before approval (and not after a rejection).
export const BRANCH_EDITABLE = ["draft", "pending", "sent_back"];

// What each approval_log action means, for the history on the review page.
export const LOG_ACTIONS = {
  submitted: "Submitted by the branch",
  resubmitted: "Submitted again by the branch",
  edited: "Changed by the branch",
  approved: "Approved",
  sent_back: "Sent back to the branch",
  rejected: "Rejected",
  moved_to_pending: "Moved back to Pending",
  login_closed: "Login closed",
  login_opened: "Login opened",
  login_sent: "Login details sent",
  email_changed: "Email changed by Head Office",
  sidh_changed: "SIDH Candidate ID changed",
};
