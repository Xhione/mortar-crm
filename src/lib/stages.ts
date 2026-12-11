export type Stage = "LEAD" | "ESTIMATING" | "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CLOSED" | "LOST";
export type Role = "OWNER" | "OFFICE" | "CREW";

/** Columns of the jobs board, in order. LOST jobs are hidden from the board. */
export const BOARD: Stage[] = ["LEAD", "ESTIMATING", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "CLOSED"];

export const STAGE_LABEL: Record<Stage, string> = {
  LEAD: "New lead",
  ESTIMATING: "Estimating",
  SCHEDULED: "Scheduled",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CLOSED: "Paid & closed",
  LOST: "Lost",
};

export const STAGE_HINT: Record<Stage, string> = {
  LEAD: "Asked for a price",
  ESTIMATING: "Quote being written or waiting for the client",
  SCHEDULED: "Quote accepted, dates booked",
  IN_PROGRESS: "Crew on site",
  COMPLETED: "Work done, final invoice out",
  CLOSED: "Everything paid",
  LOST: "Client said no",
};

/** Tailwind classes for the stage pill */
export const STAGE_TONE: Record<Stage, string> = {
  LEAD: "bg-[#eef1ff] text-[#2453ff]",
  ESTIMATING: "bg-[#fff4e0] text-[#a86400]",
  SCHEDULED: "bg-[#efe9ff] text-[#6b3fd6]",
  IN_PROGRESS: "bg-[#ffece3] text-[#d9480f]",
  COMPLETED: "bg-[#e6f6ec] text-[#127a3a]",
  CLOSED: "bg-[#ecebe6] text-[#4b4f59]",
  LOST: "bg-[#fdecec] text-[#c4342b]",
};

/** Which stage moves a crew member may make on their own job. Office and owner can move freely. */
export function canMove(role: Role, from: Stage, to: Stage) {
  if (from === to) return false;
  if (role !== "CREW") return true;
  return (from === "SCHEDULED" && to === "IN_PROGRESS") || (from === "IN_PROGRESS" && to === "COMPLETED");
}

export const seesMoney = (role: Role) => role !== "CREW";
export const managesPriceBook = (role: Role) => role === "OWNER";
