export function todayLeaderboard(friends = []) {
  return friends
    .map((friend) => {
      const counts = Object.fromEntries(
        ["help", "steal", "insects", "weeds"].map((kind) => [
          kind,
          friend.today?.[kind]?.plots || 0,
        ]),
      );
      return {
        ...friend,
        counts,
        total: Object.values(counts).reduce((sum, count) => sum + count, 0),
      };
    })
    .filter((friend) => friend.total > 0)
    .sort(
      (a, b) =>
        b.total - a.total ||
        (a.remark || a.name || "").localeCompare(
          b.remark || b.name || "",
          "zh-CN",
        ) ||
        a.id - b.id,
    );
}

export function friendHasHints(friend) {
  return (
    (friend?.stealable_plots || 0) +
      (friend?.dry_plots || 0) +
      (friend?.weed_plots || 0) +
      (friend?.bug_plots || 0) >
    0
  );
}

export function filterFriends(
  friends = [],
  query = "",
  mode = "all",
  selectedIds = new Set(),
) {
  const needle = String(query || "").trim().toLowerCase();
  return friends.filter((friend) => {
    if (needle) {
      const remark = String(friend.remark || "").toLowerCase();
      const name = String(friend.name || "").toLowerCase();
      if (!remark.includes(needle) && !name.includes(needle)) return false;
    }
    if (mode === "active" && !friendHasHints(friend)) return false;
    if (mode === "selected" && !selectedIds.has(friend.id)) return false;
    return true;
  });
}
