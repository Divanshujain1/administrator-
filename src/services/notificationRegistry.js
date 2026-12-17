const entry = (category, priority, title, body, link = "/notifications", ttl = null) => ({ category, priority, title, body, link, ttl });
export const notificationRegistry = Object.freeze({
  join_request_received: entry("match", "high", "Join request received.", "A player wants to join your match.", "/play/{matchId}"),
  join_request_accepted: entry("match", "high", "Match request accepted.", "You are in.", "/play/{matchId}"),
  join_request_declined: entry("match", "normal", "Match request declined.", "Your request was declined.", "/play/{matchId}"),
  match_slots_filling: entry("match", "normal", "Match filling up.", "A few spots remain.", "/play/{matchId}"),
  match_locked: entry("match", "high", "Squad complete.", "The match is full.", "/play/{matchId}"),
  deposit_refunded: entry("payment", "normal", "Deposit refunded.", "Your deposit was returned.", "/play/{matchId}"),
  match_reminder_18h: entry("reminder", "normal", "Match tomorrow.", "Your match starts tomorrow.", "/play/{matchId}"),
  match_reminder_2h: entry("reminder", "high", "Match soon.", "Your match starts soon.", "/play/{matchId}"),
  no_show_penalty: entry("safety", "normal", "Attendance updated.", "Your attendance record was updated.", "/play/{matchId}"),
  group_merge_offer: entry("merge", "high", "Group merge offer.", "A group merge offer is waiting.", "/communities?mergeRequestId={mergeRequestId}", 3600000),
  group_merge_accepted: entry("merge", "normal", "Merge accepted.", "The group merge was accepted.", "/communities?mergeRequestId={mergeRequestId}"),
  group_merge_declined: entry("merge", "normal", "Merge declined.", "The group merge was declined.", "/communities?mergeRequestId={mergeRequestId}"),
  group_merge_expired: entry("merge", "normal", "Merge offer expired.", "The group merge offer expired.", "/communities?mergeRequestId={mergeRequestId}"),
  group_merge_completed: entry("group", "normal", "Groups merged.", "The group merge is complete.", "/groups/{groupId}"),
  panic_acknowledged: entry("safety", "high", "Emergency acknowledged.", "Your emergency was acknowledged.", "/notifications"),
  rating_prompt: entry("match", "normal", "Rate your match.", "Share feedback about your match.", "/play/{matchId}"),
  refund_failed: entry("payment", "high", "Refund failed.", "Please check your payment details.", "/play/{matchId}"),
  match_updated: entry("match", "normal", "Match updated.", "Match details have changed.", "/play/{matchId}"),
  group_member_added: entry("group", "normal", "Group updated.", "A member was added.", "/groups/{groupId}"),
  benched: entry("match", "normal", "Squad updated.", "Your match position changed.", "/play/{matchId}"),
  bench_invited: entry("match", "high", "Bench invitation.", "You have a match invitation.", "/play/{matchId}", 3600000),
  invite_accepted: entry("match", "normal", "Invitation accepted.", "A player accepted the invitation.", "/play/{matchId}"),
  invite_declined: entry("match", "normal", "Invitation declined.", "A player declined the invitation.", "/play/{matchId}"),
  session_changed: entry("group", "normal", "Session updated.", "A group session changed.", "/groups/{groupId}"),
  session_cancelled: entry("group", "normal", "Session cancelled.", "A group session was cancelled.", "/groups/{groupId}"),
  join_request_withdrawn: entry("match", "normal", "Request withdrawn.", "A player withdrew their request.", "/play/{matchId}"),
  connection_request: entry("social", "high", "Connection request.", "Someone wants to connect with you.", "/discover"),
  connection_accepted: entry("social", "normal", "Connection accepted.", "You are connected.", "/discover"),
  match_join_request: entry("match", "high", "Join request received.", "A player wants to join your match.", "/play/{matchId}"),
  match_request_accepted: entry("match", "high", "Join request accepted.", "Your request was accepted.", "/play/{matchId}"),
  match_request_rejected: entry("match", "normal", "Join request declined.", "Your request was declined.", "/play/{matchId}"),
  match_full: entry("match", "high", "Match full.", "All match spots are filled.", "/play/{matchId}"),
  match_cancelled: entry("match", "normal", "Match cancelled.", "A match you joined was cancelled.", "/play/{matchId}"),
  merge_request: entry("merge", "high", "Group merge request.", "A group requested a merge.", "/communities?mergeRequestId={mergeRequestId}", 3600000),
  merge_request_accepted: entry("merge", "normal", "Merge request accepted.", "Your merge request was accepted.", "/communities?mergeRequestId={mergeRequestId}"),
  merge_request_declined: entry("merge", "normal", "Merge request declined.", "Your merge request was declined.", "/communities?mergeRequestId={mergeRequestId}"),
  event_registration_paid: entry("payment", "normal", "Registration payment received.", "A participant paid for your event.", "/events"),
  play_call_received: entry("match", "high", "New Play Call.", "Someone wants to play with you.", "/play-calls"),
  play_call_accepted: entry("match", "normal", "Play Call accepted.", "Your Play Call was accepted.", "/play-calls"),
  play_call_declined: entry("match", "normal", "Play Call declined.", "Your Play Call was declined.", "/play-calls"),
  group_joined_via_invite: entry("group", "normal", "You joined a group.", "Check your inbox for the group chat.", "/groups/{groupId}"),
  group_merge_proposal: entry("merge", "high", "Community merger proposal.", "A group leader proposed merging communities you administer.", "/communities?mergeRequestId={mergeRequestId}", 3600000),
  group_merge_approved: entry("merge", "normal", "Community merger completed.", "The community merger is complete.", "/communities?mergeRequestId={mergeRequestId}"),
  group_merge_rejected: entry("merge", "normal", "Community merger declined.", "The community merger proposal was declined.", "/communities?mergeRequestId={mergeRequestId}"),
  group_session_scheduled: entry("group", "normal", "Group session scheduled.", "A group session was scheduled.", "/groups/{groupId}"),
  group_session_updated: entry("group", "normal", "Group session updated.", "A group session changed.", "/groups/{groupId}"),
  group_session_cancelled: entry("group", "normal", "Group session cancelled.", "A group session was cancelled.", "/groups/{groupId}"),
  message_received: entry("messages", "normal", "New message.", "You received a new message.", "/chat?conversation={conversationId}"),
});

export const buildNotificationDeepLink = (type, data = {}) => {
  const definition = notificationRegistry[type];
  if (!definition) throw new TypeError(`Unknown notification type: ${type}`);
  const path = definition.link.replace(/\{([A-Za-z]+)\}/g, (_match, key) => encodeURIComponent(String(data[key] ?? "")));
  if (!path.startsWith("/") || path.startsWith("//") || /^[a-z]+:/i.test(path)) throw new TypeError("Invalid notification deep link");
  return path;
};
