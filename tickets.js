export const statuses = ["Open", "In progress", "Resolved"];
export const priorities = ["Low", "Medium", "High", "Urgent"];
export const categories = [
  "Network",
  "Hardware",
  "Software",
  "Access",
  "Other",
];

export function validate(input = {}, previous) {
  const data = {};
  for (const [key, max] of Object.entries({
    title: 100,
    requester: 60,
    description: 1500,
    owner: 60,
    resolution: 500,
  })) {
    const value = input?.[key] ?? "";
    if (typeof value !== "string" || value.trim().length > max)
      throw Error("Invalid " + key + " (maximum " + max + " characters)");
    data[key] = value.trim();
    if (!data[key] && !["owner", "resolution"].includes(key))
      throw Error("Please enter " + key);
  }
  for (const [key, choices] of Object.entries({
    category: categories,
    priority: priorities,
    status: statuses,
  })) {
    if (!choices.includes(input[key])) throw Error("Invalid " + key);
    data[key] = input[key];
  }
  if (!previous && data.status !== "Open")
    throw Error("New tickets must be open");
  if (data.status !== "Open" && !data.owner)
    throw Error("Assign a technician first");
  if (data.status === "Resolved" && !data.resolution)
    throw Error("Describe the fix before resolving");
  const now = new Date().toISOString();
  const history = previous?.history ?? [];
  const changed =
    !previous ||
    previous.status !== data.status ||
    previous.owner !== data.owner ||
    previous.resolution !== data.resolution;
  return {
    ...data,
    updated: now,
    version: (previous?.version ?? 0) + 1,
    history: changed
      ? [
          ...history,
          {
            at: now,
            status: data.status,
            owner: data.owner,
            resolution: data.resolution,
          },
        ]
      : history,
  };
}
