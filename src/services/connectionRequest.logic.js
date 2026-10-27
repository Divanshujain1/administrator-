/**
 * Pure decision for what a swipe should produce, given the current relationship
 * facts between the actor and the target. No database access; fully unit-testable.
 *
 * Priority encodes "Super Like > Like > Pass": any positive action (like/superlike)
 * toward someone who already wants to connect produces an instant connection.
 *
 * @param {object} f
 * @param {"like"|"pass"|"superlike"} f.direction
 * @param {boolean} f.alreadyConnected
 * @param {boolean} f.targetRequestedMe
 * @param {boolean} f.targetLikesMe
 * @param {null|"pending"|"accepted"|"declined"} f.myExistingRequestStatus
 * @returns {{ outcome: "already_connected"|"recorded"|"accept_incoming"|"mutual_match"|"new_request" }}
 */
export const decideSwipeOutcome = ({
  direction,
  alreadyConnected,
  targetRequestedMe,
  targetLikesMe,
  myExistingRequestStatus,
}) => {
  if (alreadyConnected) return { outcome: "already_connected" };
  if (direction === "pass") return { outcome: "recorded" };

  // A like or superlike can accept an incoming request or create a mutual match.
  if (targetRequestedMe) return { outcome: "accept_incoming" };
  if (targetLikesMe) return { outcome: "mutual_match" };

  // A superlike creates a new request, including after a previously declined one.
  if (direction === "superlike") {
    return { outcome: "new_request" };
  }

  return { outcome: "recorded" };
};
