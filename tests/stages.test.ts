import { describe, expect, it } from "vitest";
import { canMove, managesPriceBook, seesMoney } from "@/lib/stages";
import { invoiceState, mainQuote } from "@/lib/queries";
import { inputDate, parseInputDate, weekStart, workingDays } from "@/lib/dates";

describe("roles", () => {
  it("lets office and owner move jobs freely", () => {
    expect(canMove("OFFICE", "LEAD", "CLOSED")).toBe(true);
    expect(canMove("OWNER", "IN_PROGRESS", "LOST")).toBe(true);
    expect(canMove("OWNER", "LEAD", "LEAD")).toBe(false);
  });
  it("lets crew only start and finish their jobs", () => {
    expect(canMove("CREW", "SCHEDULED", "IN_PROGRESS")).toBe(true);
    expect(canMove("CREW", "IN_PROGRESS", "COMPLETED")).toBe(true);
    expect(canMove("CREW", "COMPLETED", "CLOSED")).toBe(false);
    expect(canMove("CREW", "LEAD", "SCHEDULED")).toBe(false);
    expect(canMove("CREW", "IN_PROGRESS", "SCHEDULED")).toBe(false);
  });
  it("hides money from crew and the price book from the office", () => {
    expect(seesMoney("CREW")).toBe(false);
    expect(seesMoney("OFFICE")).toBe(true);
    expect(managesPriceBook("OFFICE")).toBe(false);
    expect(managesPriceBook("OWNER")).toBe(true);
  });
});

describe("quotes and invoices", () => {
  const d = (s: string) => new Date(`${s}T00:00:00Z`);
  it("picks the accepted quote, else the newest", () => {
    expect(mainQuote([{ status: "DECLINED", createdAt: d("2026-01-01") }, { status: "ACCEPTED", createdAt: d("2025-12-01") }])?.status).toBe("ACCEPTED");
    expect(mainQuote([{ status: "DRAFT", createdAt: d("2026-01-02"), id: 2 }, { status: "SENT", createdAt: d("2026-01-01"), id: 1 }])?.id).toBe(2);
    expect(mainQuote([])).toBeUndefined();
  });
  it("marks sent invoices past their due date as overdue", () => {
    const today = d("2026-03-10");
    expect(invoiceState({ status: "SENT", dueDate: d("2026-03-09") }, today)).toBe("OVERDUE");
    expect(invoiceState({ status: "SENT", dueDate: d("2026-03-10") }, today)).toBe("SENT");
    expect(invoiceState({ status: "PAID", dueDate: d("2026-01-01") }, today)).toBe("PAID");
  });
});

describe("dates", () => {
  it("round-trips date inputs in UTC", () => {
    expect(inputDate(parseInputDate("2026-12-11"))).toBe("2026-12-11");
    expect(parseInputDate("12/11/2026")).toBeNull();
    expect(parseInputDate("2026-02-31")).toBeNull();
  });
  it("finds Monday and counts working days", () => {
    expect(inputDate(weekStart(new Date("2026-12-13T12:00:00Z")))).toBe("2026-12-07"); // Sunday → Monday before
    expect(workingDays(new Date("2026-12-11T00:00:00Z"), new Date("2026-12-15T00:00:00Z"))).toBe(3); // Fri, Mon, Tue
  });
});
