export const assertMatchCanBeEdited = ({ status, hasStarted }) => {
  if (!['open', 'full'].includes(status)) throw new Error("MATCH_NOT_EDITABLE");
  if (hasStarted) throw new Error("MATCH_ALREADY_STARTED");
};

export const assertMatchCapacity = (maxPlayers, currentPlayers) => {
  const capacity = Number(maxPlayers);
  if (!Number.isSafeInteger(capacity) || capacity < 1) throw new Error("INVALID_MAX_PLAYERS");
  if (capacity < Number(currentPlayers)) throw new Error("CAPACITY_BELOW_CURRENT_ROSTER");
  return capacity;
};

export const assertMatchPriceChangeAllowed = ({ hasActivePayment, hasActiveJoinRequest }) => {
  if (hasActivePayment || hasActiveJoinRequest) throw new Error("MATCH_PRICE_LOCKED");
};
